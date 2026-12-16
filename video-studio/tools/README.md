# 音声まわりの道具

## 文字起こし（tools/transcribe.py）
faster-whisper small を使う。huggingface はつながらないため、npm のパッケージからモデルを組み立てる。

```bash
pip install faster-whisper
mkdir -p /tmp/wm && cd /tmp/wm
for i in 0 1 2 3; do npm pack @skillninja/shortmovie-telop-model-p$i@1.0.0; tar xzf skillninja-shortmovie-telop-model-p$i-1.0.0.tgz && mv package p$i; done
mkdir -p /tmp/whisper-small && cp p0/{tokenizer.json,vocabulary.json,config.json,preprocessor_config.json} /tmp/whisper-small/
cat p0/model.bin.part0 p1/model.bin.part1 p2/model.bin.part2 p3/model.bin.part3 > /tmp/whisper-small/model.bin
sha256sum /tmp/whisper-small/model.bin   # p0/model.sha256 と同じか確認
python3 tools/transcribe.py /tmp/whisper-small media/声.m4a out.json
```

## アフレコの間を詰める（tools/tighten_vo.py）
1. `ffmpeg -i 声.m4a -af silencedetect=noise=-35dB:d=0.35 -f null - 2>&1 | grep -o "silence_[a-z]*: [0-9.]*" | paste - - - | awk '{print $2"-"$4}' > sil.txt`
2. 文字起こし（words入りJSON）を先に作り、`python3 tools/tighten_vo.py 声.m4a sil.txt 文字起こし.json tight.wav 0.5 1.12 0.2`（文の間・速さ・読点の間）
   - 文の切れ目＝0.5秒（ユーザー指定 2026-12-16。短い間は無音を足して0.5秒にする）、読点＝最大0.25秒
   - 文の切れ目の判定がずれる所は、スクリプト内の強制リスト（秒）に足す
   - 1.12 は、あとでかける atempo の値（工事の経過 第1回の最終版は 1.02・読点0.2秒・2文削除で60秒ちょうど。1.12は「早足で聞き取りにくい」と言われた）（間が速さで縮む分を先に補う）
3. 聞き取りやすくする処理（2026-12-14 の工事の経過 第1回で使った設定）：
   `ffmpeg -i tight.wav -af "highpass=f=80,afftdn=nf=-30,atempo=1.02,equalizer=f=3000:width_type=o:w=1.5:g=3,equalizer=f=250:width_type=o:w=1:g=-2,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2,loudnorm=I=-14:TP=-1.5:LRA=7" -ar 48000 -c:a aac -b:a 192k vo.m4a`
