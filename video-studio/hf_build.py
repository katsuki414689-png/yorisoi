#!/usr/bin/env python3
"""LINKかちがわ 動画スタジオ：編集指示（JSON）を HyperFrames のプロジェクトに変換して動画にする。

使い方:
    python3 video-studio/hf_build.py video-studio/specs/<編集指示>.json [--no-render]

render.py（ffmpeg＋字幕）と同じ編集指示を使い、HyperFrames（HTML→動画）で書き出す。
文字は Chrome で描くので、縁取り・影・箱・動きを Web の見た目どおりに作れる。

出力:
    output/<名前>_hf/          HyperFrames プロジェクト（index.html・素材・フォント）
    <編集指示の output>.mp4     完成動画（音声トラック付き・位置情報なし）
    .srt / _cuts.csv / _sheet.jpg   render.py と同じ
"""
import argparse
import csv
import html
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from render import TONEMAP, auto_size, caption_y, is_hdr, load_json, run, srt_ts  # noqa: E402

HF = HERE / "hf"
ENV = {**os.environ, "HYPERFRAMES_NO_TELEMETRY": "1", "DO_NOT_TRACK": "1"}


def color(name, tpl):
    return tpl["colors"].get(name, name)


def lines_html(text, cls=None):
    parts = [html.escape(line) for line in text.split("\n")]
    if cls:
        return "<br>".join(f'<span class="{cls}">{p}</span>' for p in parts)
    return "<br>".join(parts)


def clip_style(c, spec):
    """zoom（素材の一部を拡大）と look（全体の色味）を CSS にする。render.py の zoom_vf / look_vf と同じ見た目"""
    css = []
    if c.get("zoom"):
        k, fx, fy = c["zoom"]
        css.append(f"transform:scale({k});transform-origin:{fx * 100:.0f}% {fy * 100:.0f}%")
    lk = spec.get("look")
    if lk:
        css.append(f"filter:saturate({lk.get('saturation', 1)}) contrast({lk.get('contrast', 1)}) "
                   f"brightness({1 + lk.get('brightness', 0)})")
    return f' style="{";".join(css)}"' if css else ""


def build(spec_path, render_video=True):
    spec = load_json(spec_path)
    base = spec_path.parent
    tpl = load_json((base / spec["template"]).resolve())
    hf = tpl["hf"]
    W, H, FPS = tpl["canvas"]["width"], tpl["canvas"]["height"], tpl["canvas"]["fps"]
    glyph = tpl["caption"]["auto_size"]["glyph_ratio"]
    out = (base / spec["output"]).resolve()
    proj = out.parent / f"{out.stem.removesuffix('_hf')}_hf"
    shutil.rmtree(proj, ignore_errors=True)
    (proj / "assets" / "fonts" / "files").mkdir(parents=True)

    # 素材：HDRを補正し、縦1080×1920・30fps・H.264の扱いやすい形に変換
    used = sorted({c["src"] for c in spec["clips"]})
    for key in used:
        src = (base / spec["sources"][key]).resolve()
        vf = (TONEMAP + "," if is_hdr(src) else "") + \
            f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS},setsar=1,format=yuv420p"
        run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-vf", vf, "-an", "-map_metadata", "-1", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", 
             "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-g", str(FPS // 2), str(proj / "assets" / f"{key}.mp4")])

    # フォント（npm の @fontsource から、指定の太さだけ）と GSAP をプロジェクト内に置く（ネット接続なしで描ける）
    fpkg = HF / "node_modules" / "@fontsource" / hf["font_package"]
    css = (fpkg / f"{hf['font_weight']}.css").read_text(encoding="utf-8")
    css = re.sub(r",\s*url\(\./files/[^)]+\.woff\)\s*format\('woff'\)", "", css)  # .woff2 だけを使う
    (proj / "assets" / "fonts" / "font.css").write_text(css, encoding="utf-8")
    for f in (fpkg / "files").glob(f"*-{hf['font_weight']}-normal.woff2"):
        shutil.copy(f, proj / "assets" / "fonts" / "files" / f.name)
    shutil.copy(HF / "node_modules" / "gsap" / "dist" / "gsap.min.js", proj / "assets" / "gsap.min.js")

    body = round(sum(c["dur"] for c in spec["clips"]), 3)
    card = spec.get("end_card")
    total = round(body + (card.get("duration", 1.6) if card else 0), 3)

    els, anim, t = [], [], 0.0
    for i, c in enumerate(spec["clips"]):
        els.append(f'<video id="v{i}" class="clip media" src="assets/{c["src"]}.mp4" data-start="{t:.3f}" '
                   f'data-duration="{c["dur"]}" data-media-start="{c["in"]}"{clip_style(c, spec)} muted playsinline></video>')
        t += c["dur"]
    cap = hf["caption"]
    if (spec.get("look") or {}).get("vignette"):
        els.append(f'<div class="clip vignette" data-start="0" data-duration="{body}"></div>')
    for i, cp in enumerate(spec.get("captions", [])):
        size = cp.get("size") or auto_size(cp["text"], tpl)
        px = round(size * glyph)
        y = caption_y(cp, tpl)
        name = cp.get("color", "white")
        fill = color(name, tpl)
        stroke = color(cap.get("stroke_for", {}).get(name, cap["stroke"]), tpl)
        style = f"top:{y}px;font-size:{px}px;color:{fill};-webkit-text-stroke:{cap['stroke_width']}px {stroke}"
        els.append(f'<div id="c{i}" class="clip cap" data-start="{cp["start"]}" '
                   f'data-duration="{round(cp["end"] - cp["start"], 3)}" style="{style}">'
                   f'<div class="inner">{lines_html(cp["text"])}</div></div>')
        if cap.get("pop"):
            anim.append(f'tl.fromTo("#c{i} .inner",{{scale:0.75,opacity:0}},{{scale:1,opacity:1,duration:0.16,'
                        f'ease:"back.out(2)"}},{cp["start"]});')
    for i, ov in enumerate(spec.get("overlays", [])):
        x, y = ov["pos"]
        end = ov.get("end", body)
        cls = ov["style"]
        align = hf["classes"][cls].get("anchor", "center")
        tx = {"center": "-50%", "right": "-100%", "left": "0"}[align]
        els.append(f'<div id="o{i}" class="clip ov" data-start="{ov["start"]}" data-duration="{round(end - ov["start"], 3)}" '
                   f'style="left:{x}px;top:{y}px;transform:translate({tx},-50%);text-align:{align}">'
                   f'{lines_html(ov["text"], cls)}</div>')
    if card:
        e = tpl["end_card"]
        bg = color(e["background"], tpl)
        parts = [f'<div class="end-title" style="top:{e["title"]["y"]}px;font-size:{round(e["title"]["size"] * glyph)}px;'
                 f'color:{color(e["title"]["color"], tpl)}">{html.escape(card.get("title", e["title"]["text"]))}</div>']
        if card.get("line"):
            parts.append(f'<div class="end-line" style="top:{e["line"]["y"]}px;font-size:{round(e["line"]["size"] * glyph)}px;'
                         f'color:{color(e["line"]["color"], tpl)}">{html.escape(card["line"])}</div>')
        if card.get("cta"):
            parts.append(f'<div class="end-line" style="top:{e["cta"]["y"]}px"><span class="end-cta" '
                         f'style="font-size:{round(e["cta"]["size"] * glyph)}px;color:{color(e["cta"]["text"], tpl)};'
                         f'background:{color(e["cta"]["box"], tpl)}">{html.escape(card["cta"])}</span></div>')
        els.append(f'<div id="endcard" class="clip endcard" data-start="{body}" data-duration="{round(total - body, 3)}" '
                   f'style="background:{bg}">{"".join(parts)}</div>')
        anim.append(f'tl.fromTo("#endcard",{{opacity:0}},{{opacity:1,duration:0.25}},{body});')

    classes = "\n".join(f".{k} {{{v['css']}}}" for k, v in hf["classes"].items())
    page = f"""<!doctype html>
<html lang="ja" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width={W}, height={H}" />
<link rel="stylesheet" href="assets/fonts/font.css" />
<script src="assets/gsap.min.js"></script>
<style>
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
html, body {{ width: {W}px; height: {H}px; overflow: hidden; background: #000; }}
#root {{ position: relative; width: {W}px; height: {H}px; font-family: '{hf["font_family"]}', sans-serif;
  font-weight: {hf["font_weight"]}; }}
.media {{ position: absolute; inset: 0; width: {W}px; height: {H}px; object-fit: cover; z-index: 0; }}
.cap {{ position: absolute; left: 0; width: {W}px; transform: translateY(-50%); text-align: center; z-index: 10;
  line-height: {cap.get("line_height", 1.12)}; paint-order: stroke fill; text-shadow: {cap["shadow"]}; padding: 0 30px; }}
.cap .inner {{ display: inline-block; }}
.ov {{ position: absolute; z-index: 20; white-space: nowrap; line-height: 1.25; }}
.endcard {{ position: absolute; inset: 0; z-index: 5; }}
.vignette {{ position: absolute; inset: 0; z-index: 1; box-shadow: inset 0 0 260px 60px rgba(0,0,0,.55); }}
.end-title, .end-line {{ position: absolute; left: 0; width: {W}px; transform: translateY(-50%); text-align: center; }}
.end-cta {{ display: inline-block; padding: 10px 26px; border-radius: 10px; }}
{classes}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{total}" data-width="{W}" data-height="{H}">
{chr(10).join(els)}
</div>
<script>
window.__timelines = window.__timelines || {{}};
const tl = gsap.timeline({{ paused: true }});
{chr(10).join(anim)}
tl.set({{}}, {{}}, {total});
window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body>
</html>
"""
    (proj / "index.html").write_text(page, encoding="utf-8")
    (proj / "meta.json").write_text(json.dumps({"id": out.stem, "name": spec.get("title", out.stem)},
                                               ensure_ascii=False), encoding="utf-8")
    hf_bin = str(HF / "node_modules" / ".bin" / "hyperframes")
    lint = subprocess.run([hf_bin, "lint", str(proj)], capture_output=True, text=True, env=ENV)
    print(lint.stdout[-1500:] or lint.stderr[-1500:])
    if not render_video:
        return
    raw = proj / "render_raw.mp4"
    r = subprocess.run([hf_bin, "render", "-o", str(raw), "--quiet"], cwd=proj, capture_output=True, text=True, env=ENV)
    if r.returncode != 0 or not raw.exists():
        sys.exit("HyperFrames render error:\n" + (r.stderr or r.stdout)[-3000:])

    # 仕上げ：30fps・H.264・音声トラック付き・メタデータ削除
    # 音声は編集指示の "audio": {"file", "start"(元ファイルの何秒目から), "volume"}。なければ無音
    aud = spec.get("audio")
    if aud:
        ain = ["-ss", str(aud.get("start", 0)), "-i", str((base / aud["file"]).resolve())]
        af = ["-af", f"volume={aud.get('volume', 1.0)},apad,afade=t=out:st={max(total - 0.3, 0):.3f}:d=0.3"]
    else:
        ain, af = ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"], []
    run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), *ain,
         "-map", "0:v", "-map", "1:a", *af, "-t", f"{total:.3f}", "-c:v", "libx264", "-preset", "slow", "-crf", "19",
         "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-b:a", "128k", "-map_metadata", "-1",
         "-movflags", "+faststart", str(out)])
    raw.unlink()
    caps = spec.get("captions", [])
    with open(out.with_suffix(".srt"), "w", encoding="utf-8") as f:
        for i, cp in enumerate(caps, 1):
            f.write(f"{i}\n{srt_ts(cp['start'])} --> {srt_ts(cp['end'])}\n{cp['text']}\n\n")
    with open(out.parent / f"{out.stem}_cuts.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["カット", "開始(秒)", "長さ(秒)", "素材", "素材の開始(秒)"])
        t = 0.0
        for i, c in enumerate(spec["clips"], 1):
            w.writerow([i, round(t, 2), c["dur"], c["src"], c["in"]])
            t += c["dur"]
        w.writerow([])
        w.writerow(["字幕", "開始(秒)", "終了(秒)", "文字", "色"])
        for i, cp in enumerate(caps, 1):
            w.writerow([i, cp["start"], cp["end"], cp["text"].replace("\n", " / "), cp.get("color", "white")])
    rows = max(1, -(-int(total * 2) // 10))
    run(["ffmpeg", "-v", "error", "-y", "-i", str(out), "-vf", f"fps=2,scale=180:320,tile=10x{rows}:padding=2",
         "-frames:v", "1", str(out.parent / f"{out.stem}_sheet.jpg")])
    print(f"OK (HyperFrames): {out}  ({total:.2f}秒, カット{len(spec['clips'])}, 字幕{len(caps)})")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("spec")
    ap.add_argument("--no-render", action="store_true", help="プロジェクトだけ作って書き出さない（プレビュー用）")
    a = ap.parse_args()
    build(Path(a.spec).resolve(), not a.no_render)
