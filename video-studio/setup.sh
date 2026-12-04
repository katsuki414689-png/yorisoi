#!/usr/bin/env bash
# 動画スタジオの準備：ffmpeg・Pillow の確認と、字幕用フォント（Noto Sans CJK JP Black／SIL OFL・商用利用可）の取得
set -euo pipefail
cd "$(dirname "$0")"
command -v ffmpeg >/dev/null || { echo "ffmpeg が必要です（apt-get install -y ffmpeg）"; exit 1; }
python3 -c "import PIL" 2>/dev/null || pip install --quiet pillow
mkdir -p fonts media output
if [ ! -f fonts/NotoSansCJK-Black.ttc ]; then
  tmp=$(mktemp -d)
  (cd "$tmp" && apt-get download fonts-noto-cjk-extra >/dev/null 2>&1 || { apt-get update -qq && apt-get download fonts-noto-cjk-extra; })
  dpkg-deb -x "$tmp"/fonts-noto-cjk-extra_*.deb "$tmp/x"
  cp "$tmp/x/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc" fonts/
  rm -rf "$tmp"
fi
echo "準備OK: $(ls fonts)"
