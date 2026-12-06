#!/usr/bin/env python3
"""LINKかちがわ 動画スタジオ：編集指示（JSON）から縦型動画を作る。

使い方:
    python3 video-studio/render.py video-studio/specs/<編集指示>.json [--capcut-pack]

出力（編集指示の output と同じ場所）:
    <名前>.mp4            完成動画（字幕焼き込み・位置情報なし）
    <名前>.srt            字幕ファイル（CapCut等への取り込み用）
    <名前>_cuts.csv       カットと字幕の秒数表
    <名前>_sheet.jpg      0.5秒ごとの一覧画像（レビュー用）
    <名前>_capcut/        --capcut-pack 指定時：カットごとに切り出した素材（字幕なし）
"""
import argparse
import csv
import json
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
FONT_DIR = HERE / "fonts"
TONEMAP = ("zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,"
           "zscale=t=bt709:m=bt709:r=tv,format=yuv420p,eq=brightness=0.06:contrast=1.08:saturation=1.05")


def load_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit("ffmpeg error:\n" + r.stderr[-3000:])
    return r.stdout


def is_hdr(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=color_transfer", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True).stdout.strip()
    return out in ("arib-std-b67", "smpte2084")


def ass_color(hex_or_name, colors):
    h = colors.get(hex_or_name, hex_or_name).lstrip("#")
    return f"&H00{h[4:6]}{h[2:4]}{h[0:2]}".upper()


def text_units(s):
    return sum(0.62 if ord(c) < 128 else 1.0 for c in s)


def auto_size(text, tpl):
    a = tpl["caption"]["auto_size"]
    width = tpl["canvas"]["width"]
    longest = max(text_units(line) for line in text.split("\n"))
    size = a["width_ratio"] * width / (a["glyph_ratio"] * max(longest, 1))
    return int(max(a["min"], min(a["max"], size)))


def ts(t):
    t = max(0.0, t)
    return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


def srt_ts(t):
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def zoom_vf(cl):
    """クリップの "zoom": [倍率, 横の位置0〜1, 縦の位置0〜1]。素材の一部を拡大して切り取る"""
    z = cl.get("zoom")
    if not z:
        return ""
    k, fx, fy = z
    return f"crop=iw/{k}:ih/{k}:(iw-iw/{k})*{fx}:(ih-ih/{k})*{fy},"


def look_vf(spec):
    """編集指示の "look": {"saturation", "contrast", "brightness", "vignette"}。動画全体の色味"""
    lk = spec.get("look")
    if not lk:
        return ""
    f = f",eq=saturation={lk.get('saturation', 1)}:contrast={lk.get('contrast', 1)}:brightness={lk.get('brightness', 0)}"
    return f + (",vignette=PI/4.5" if lk.get("vignette") else "")


def caption_y(cap, tpl):
    pos = cap.get("pos", tpl["caption"]["default_position"])
    return pos if isinstance(pos, (int, float)) else tpl["caption"]["positions"][pos]


def build_ass(spec, tpl, body, total):
    c = tpl["colors"]
    font = tpl["font"]["name"]
    cap = tpl["caption"]
    W, H = tpl["canvas"]["width"], tpl["canvas"]["height"]
    st = ["Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
          "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
          "Alignment, MarginL, MarginR, MarginV, Encoding"]

    def style(name, size, fill, outline_col, outline_w, shadow=0, box=None, align=5):
        border = 3 if box else 1
        oc = ass_color(box, c) if box else ass_color(outline_col, c)
        back = ass_color(box, c) if box else "&H80000000"
        st.append(f"Style: {name},{font},{size},{ass_color(fill, c)},&H00FFFFFF,{oc},{back},0,0,0,0,"
                  f"100,100,0,0,{border},{outline_w},{shadow},{align},20,20,0,1")

    style("Cap", 120, cap["fill"], cap["outline"]["color"], cap["outline"]["width"])
    if cap.get("back_outline"):
        b = cap["back_outline"]
        style("CapBack", 120, b["color"], b["color"], b["width"], b.get("shadow", 0))
    for name, o in tpl["overlay_styles"].items():
        style(f"O_{name}", o["size"], o["text"], o.get("outline", o.get("box", "white")),
              o.get("padding", o.get("outline_width", 0)), 0, o.get("box"), o.get("align", 5))
    e = tpl["end_card"]
    style("EndTitle", e["title"]["size"], e["title"]["color"], e["title"]["color"], 0)
    style("EndLine", e["line"]["size"], e["line"]["color"], e["line"]["color"], 0)
    style("EndCta", e["cta"]["size"], e["cta"]["text"], e["cta"]["box"], 18, 0, e["cta"]["box"])

    ev = ["Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    for cp in spec.get("captions", []):
        text = cp["text"]
        size = cp.get("size") or auto_size(text, tpl)
        y = caption_y(cp, tpl)
        color = cp.get("color", "white")
        pop = r"\fad(100,0)\fscx75\fscy75\t(0,160,\fscx100\fscy100)" if cap.get("pop") else ""
        fill = "" if color == "white" else rf"\c{ass_color(color, c)}"
        body_text = text.replace("\n", r"\N")
        tag = rf"{{\an5\pos({W // 2},{y})\fs{size}{pop}"
        if cap.get("back_outline"):
            ev.append(f"Dialogue: 0,{ts(cp['start'])},{ts(cp['end'])},CapBack,,0,0,0,,{tag}}}{body_text}")
        ev.append(f"Dialogue: 1,{ts(cp['start'])},{ts(cp['end'])},Cap,,0,0,0,,{tag}{fill}}}{body_text}")
    for ov in spec.get("overlays", []):
        x, y = ov["pos"]
        end = ov.get("end", body)
        ev.append(f"Dialogue: 2,{ts(ov['start'])},{ts(end)},O_{ov['style']},,0,0,0,,"
                  rf"{{\pos({x},{y})}}" + ov["text"].replace("\n", r"\N"))
    card = spec.get("end_card")
    if card:
        fade = r"\fad(200,0)"
        ev.append(f"Dialogue: 3,{ts(body)},{ts(total)},EndTitle,,0,0,0,,{{\\pos({W // 2},{e['title']['y']}){fade}}}"
                  + card.get("title", e["title"]["text"]))
        if card.get("line"):
            ev.append(f"Dialogue: 3,{ts(body)},{ts(total)},EndLine,,0,0,0,,{{\\pos({W // 2},{e['line']['y']}){fade}}}"
                      + card["line"])
        if card.get("cta"):
            ev.append(f"Dialogue: 3,{ts(body)},{ts(total)},EndCta,,0,0,0,,{{\\pos({W // 2},{e['cta']['y']}){fade}}}"
                      + card["cta"])
    head = (f"[Script Info]\nScriptType: v4.00+\nPlayResX: {W}\nPlayResY: {H}\nWrapStyle: 2\n"
            "ScaledBorderAndShadow: yes\n\n[V4+ Styles]\n")
    return head + "\n".join(st) + "\n\n[Events]\n" + "\n".join(ev) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("spec")
    ap.add_argument("--capcut-pack", action="store_true", help="CapCut仕上げ用にカットごとの素材も書き出す")
    args = ap.parse_args()

    spec_path = Path(args.spec).resolve()
    spec = load_json(spec_path)
    base = spec_path.parent
    tpl = load_json((base / spec["template"]).resolve())
    W, H, FPS = tpl["canvas"]["width"], tpl["canvas"]["height"], tpl["canvas"]["fps"]
    if not (FONT_DIR / tpl["font"]["file"]).exists():
        sys.exit(f"フォントがありません: {FONT_DIR / tpl['font']['file']}（setup.sh を実行してください）")

    out = (base / spec["output"]).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    work = out.parent / f".{out.stem}_work"
    shutil.rmtree(work, ignore_errors=True)
    work.mkdir()

    sources = {k: (base / v).resolve() for k, v in spec["sources"].items()}
    for k, p in sources.items():
        if not p.exists():
            sys.exit(f"素材が見つかりません: {k} -> {p}")
    hdr = {k: is_hdr(p) for k, p in sources.items()}

    parts, t, cut_rows = [], 0.0, []
    for i, cl in enumerate(spec["clips"]):
        src = sources[cl["src"]]
        vf = (TONEMAP + "," if hdr[cl["src"]] else "") + zoom_vf(cl) + \
            f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS},setsar=1" + look_vf(spec) + ",format=yuv420p"
        p = work / f"seg{i:03d}.mp4"
        run(["ffmpeg", "-v", "error", "-y", "-ss", str(cl["in"]), "-t", str(cl["dur"]), "-i", str(src),
             "-vf", vf, "-an", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-c:v", "libx264", "-preset", "medium", "-crf", "18", str(p)])
        parts.append(p)
        cut_rows.append([i + 1, round(t, 2), cl["dur"], cl["src"], cl["in"]])
        t += cl["dur"]
    body = round(t, 3)
    card = spec.get("end_card")
    total = body + (card.get("duration", 1.6) if card else 0)
    if card:
        p = work / "endcard.mp4"
        bg = tpl["colors"][tpl["end_card"]["background"]].lstrip("#")
        run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i",
             f"color=c=0x{bg}:s={W}x{H}:r={FPS}:d={card.get('duration', 1.6)}",
             "-vf", "fade=in:st=0:d=0.25:color=white,format=yuv420p", "-c:v", "libx264", "-crf", "18", str(p)])
        parts.append(p)
    (work / "list.txt").write_text("".join(f"file '{p}'\n" for p in parts))
    ass = work / "captions.ass"
    ass.write_text(build_ass(spec, tpl, body, total), encoding="utf-8")

    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(work / "list.txt")]
    bgm = spec.get("bgm")
    if bgm:
        cmd += ["-stream_loop", "-1", "-i", str((base / bgm["file"]).resolve())]
        afilter = ["-af", f"volume={bgm.get('volume', 0.25)},afade=t=out:st={max(total - 1, 0)}:d=1"]
    else:
        cmd += ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
        afilter = []
    cmd += ["-vf", f"ass={ass}:fontsdir={FONT_DIR}", "-map", "0:v", "-map", "1:a", *afilter,
            "-t", f"{total:.3f}", "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-profile:v", "high",
            "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-b:a", "128k",
            "-map_metadata", "-1", "-movflags", "+faststart", str(out)]
    run(cmd)

    caps = spec.get("captions", [])
    with open(out.with_suffix(".srt"), "w", encoding="utf-8") as f:
        for i, cp in enumerate(caps, 1):
            f.write(f"{i}\n{srt_ts(cp['start'])} --> {srt_ts(cp['end'])}\n{cp['text']}\n\n")
    with open(out.parent / f"{out.stem}_cuts.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["カット", "開始(秒)", "長さ(秒)", "素材", "素材の開始(秒)"])
        w.writerows(cut_rows)
        w.writerow([])
        w.writerow(["字幕", "開始(秒)", "終了(秒)", "文字", "色", "位置"])
        for i, cp in enumerate(caps, 1):
            w.writerow([i, cp["start"], cp["end"], cp["text"].replace("\n", " / "), cp.get("color", "white"),
                        cp.get("pos", tpl["caption"]["default_position"])])
    rows = max(1, -(-int(total * 2) // 10))
    run(["ffmpeg", "-v", "error", "-y", "-i", str(out), "-vf", f"fps=2,scale=180:320,tile=10x{rows}:padding=2",
         "-frames:v", "1", str(out.parent / f"{out.stem}_sheet.jpg")])

    if args.capcut_pack:
        pack = out.parent / f"{out.stem}_capcut"
        shutil.rmtree(pack, ignore_errors=True)
        pack.mkdir()
        for i, p in enumerate(parts[: len(spec["clips"])], 1):
            shutil.copy(p, pack / f"{i:02d}_{spec['clips'][i - 1]['src']}.mp4")
        shutil.copy(out.with_suffix(".srt"), pack / "captions.srt")
        (pack / "README.txt").write_text(
            "CapCutで仕上げる場合：\n1. 01〜の動画を番号順にタイムラインへ並べる（すでに秒数どおりに切ってあります）\n"
            "2. captions.srt を字幕として読み込む\n3. 字幕のフォント・色・位置はテンプレートに合わせる\n", encoding="utf-8")
    shutil.rmtree(work, ignore_errors=True)
    print(f"OK: {out}  ({total:.2f}秒, カット{len(spec['clips'])}, 字幕{len(caps)})")


if __name__ == "__main__":
    main()
