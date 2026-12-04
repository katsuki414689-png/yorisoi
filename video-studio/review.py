#!/usr/bin/env python3
"""LINKかちがわ 動画スタジオ：完成動画の自動チェック（レビュー第1段階）。

使い方:
    python3 video-studio/review.py video-studio/specs/<編集指示>.json

編集指示の output にある動画を調べ、<名前>_review.md を書き出す。
FAIL が1つでもあれば終了コード 1（そのまま公開前チェックに進めない）。
目で見る確認（顔・名札・書類など）は、この後 Claude のレビュー担当と管理者が行う。
"""
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import ImageFont

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from render import auto_size, caption_y, load_json  # noqa: E402


def ffprobe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(path)],
                         capture_output=True, text=True).stdout
    return json.loads(out)


def detect(path, vf, key):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-vf", vf, "-an", "-f", "null", "-"],
                       capture_output=True, text=True)
    return [line for line in r.stderr.splitlines() if key in line]


def main():
    spec_path = Path(sys.argv[1]).resolve()
    spec = load_json(spec_path)
    base = spec_path.parent
    tpl = load_json((base / spec["template"]).resolve())
    rules = load_json(HERE / "review_rules.json")
    facts = load_json(HERE / "facts.json")
    video = (base / spec["output"]).resolve()
    W, H, FPS = tpl["canvas"]["width"], tpl["canvas"]["height"], tpl["canvas"]["fps"]
    results = []

    def add(level, item, detail):
        results.append((level, item, detail))

    if not video.exists():
        sys.exit(f"動画がありません: {video}（先に render.py を実行してください）")
    info = ffprobe(video)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = [s for s in info["streams"] if s["codec_type"] == "audio"]
    dur = float(info["format"]["duration"])
    num, den = map(int, v["avg_frame_rate"].split("/"))
    fps = num / den if den else 0

    # 1. 書き出し形式
    ok = v["width"] == W and v["height"] == H and abs(fps - FPS) < 0.5 and v["codec_name"] == "h264"
    add("PASS" if ok else "FAIL", "書き出し形式",
        f"{v['width']}×{v['height']}・{fps:.0f}fps・{v['codec_name']}（基準 {W}×{H}・{FPS}fps・h264）")
    add("PASS" if a else "FAIL", "音声トラック", "あり" if a else "なし（SNSで音源を付けられない場合がある）")

    # 2. 長さ
    body = sum(c["dur"] for c in spec["clips"])
    expected = body + (spec["end_card"].get("duration", 1.6) if spec.get("end_card") else 0)
    rv = tpl.get("review", {})
    lo, hi = rv.get("min_duration", 10), rv.get("max_duration", 60)
    level = "PASS" if lo <= dur <= hi else "WARN"
    add(level, "動画の長さ", f"{dur:.2f}秒（目安 {lo}〜{hi}秒）")
    add("PASS" if abs(dur - expected) < 0.3 else "FAIL", "編集指示との一致", f"指示 {expected:.2f}秒 / 実際 {dur:.2f}秒")

    # 3. 位置情報などのメタデータ
    tags = {k.lower(): val for k, val in info["format"].get("tags", {}).items()}
    loc = [k for k in tags if "location" in k or "gps" in k]
    add("FAIL" if loc else "PASS", "位置情報の削除", "残っている: " + ", ".join(loc) if loc else "なし")

    # 4. 字幕：はみ出し・安全エリア・読む速さ
    font = HERE / "fonts" / tpl["font"]["file"]
    probe_font = ImageFont.truetype(str(font), 1000)
    asc, desc = probe_font.getmetrics()
    em_ratio = 1000 / (asc + desc)  # 字幕の指定サイズ → 実際の文字サイズ
    safe_w = W * rules["caption_max_width_ratio"]
    y_lo, y_hi = H * rules["caption_safe_top_ratio"], H * rules["caption_safe_bottom_ratio"]
    over, unsafe, fast, short = [], [], [], []
    for i, cp in enumerate(spec.get("captions", []), 1):
        size = cp.get("size") or auto_size(cp["text"], tpl)
        f = ImageFont.truetype(str(font), max(1, int(size * em_ratio)))
        lines = cp["text"].split("\n")
        widest = max(f.getlength(line) for line in lines)
        if widest > safe_w:
            over.append(f"#{i}「{cp['text'].replace(chr(10), ' ')}」幅{widest:.0f}px")
        y = caption_y(cp, tpl)
        block = len(lines) * size * 0.9
        if y - block / 2 < y_lo or y + block / 2 > y_hi:
            unsafe.append(f"#{i} y={y}")
        d = cp["end"] - cp["start"]
        chars = len(cp["text"].replace("\n", ""))
        if d < rules["caption_min_seconds"]:
            short.append(f"#{i} {d:.2f}秒")
        elif chars / d > rules["caption_max_chars_per_second"]:
            fast.append(f"#{i} {chars / d:.1f}字/秒")
    add("FAIL" if over else "PASS", "字幕のはみ出し", "、".join(over) or "すべて画面幅の内側")
    add("FAIL" if unsafe else "PASS", "字幕の安全エリア（SNSのボタンと重ならない）", "、".join(unsafe) or "すべて範囲内")
    add("WARN" if short else "PASS", "字幕の表示時間", "短すぎ: " + "、".join(short) if short else "問題なし")
    add("WARN" if fast else "PASS", "字幕の読む速さ", "速すぎ: " + "、".join(fast) if fast else "問題なし")

    # 5. 文言：要確認の残り・禁止表現・受付状態
    texts = [cp["text"] for cp in spec.get("captions", [])] + [o["text"] for o in spec.get("overlays", [])]
    if spec.get("end_card"):
        texts += [spec["end_card"].get(k, "") for k in ("title", "line", "cta")]
    texts += [spec.get("caption_tiktok", ""), spec.get("caption_instagram", "")]
    alltext = "\n".join(texts)
    pending = re.findall(r"［要確認[^］]*］|\[要確認[^\]]*\]", alltext)
    add("FAIL" if pending else "PASS", "［要確認］の残り", "、".join(pending) or "なし")
    hits_block, hits_warn = [], []
    for r in rules["forbidden_phrases"]:
        if r["pattern"] in alltext:
            cond = r.get("unless_reception_open")
            if cond and facts["reception"].get(cond) == "open":
                continue
            (hits_block if r["level"] == "block" else hits_warn).append(f"「{r['pattern']}」{r['reason']}")
    add("FAIL" if hits_block else "PASS", "禁止表現", "、".join(hits_block) or "なし")
    if hits_warn:
        add("WARN", "注意表現", "、".join(hits_warn))
    claims = [c for c in rules["claims_to_confirm"] if c in alltext]
    if claims:
        add("WARN", "事実台帳で確認が必要な言葉", "、".join(claims) + "（facts.json の確認済みの内容と合っているか）")

    # 6. 映像：真っ黒・止まった画面
    black = detect(video, "blackdetect=d=0.3:pix_th=0.10", "black_start")
    add("WARN" if black else "PASS", "真っ黒な画面", f"{len(black)}か所" if black else "なし")
    frozen = [x for x in detect(video, "freezedetect=n=0.003:d=1.5", "freeze_start")]
    if spec.get("end_card"):
        frozen = [x for x in frozen if float(x.split("freeze_start:")[-1].strip()) < body - 0.5]
    add("WARN" if frozen else "PASS", "止まった画面（1.5秒以上）", f"{len(frozen)}か所" if frozen else "なし")

    # 7. 音
    if not spec.get("bgm"):
        add("INFO", "BGM", "なし（投稿時にSNSの商用音源から追加する）")

    # レポート
    order = {"FAIL": 0, "WARN": 1, "INFO": 2, "PASS": 3}
    results.sort(key=lambda r: order[r[0]])
    n_fail = sum(r[0] == "FAIL" for r in results)
    n_warn = sum(r[0] == "WARN" for r in results)
    verdict = "要修正（FAILあり）" if n_fail else ("確認して進める（WARNあり）" if n_warn else "自動チェック合格")
    sheet = video.parent / f"{video.stem}_sheet.jpg"
    md = [f"# 自動チェック結果：{video.name}", "", f"- 判定：**{verdict}**（FAIL {n_fail} / WARN {n_warn}）",
          f"- 一覧画像：{sheet}", "- 次の段階：Claudeのレビュー担当（目で見る確認）→ 管理者の公開前チェック", "",
          "| 結果 | 項目 | 内容 |", "| --- | --- | --- |"]
    md += [f"| {lv} | {item} | {detail} |" for lv, item, detail in results]
    report = video.parent / f"{video.stem}_review.md"
    report.write_text("\n".join(md) + "\n", encoding="utf-8")
    print("\n".join(md))
    sys.exit(1 if n_fail else 0)


if __name__ == "__main__":
    main()
