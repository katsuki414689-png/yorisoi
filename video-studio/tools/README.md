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
2. `python3 tools/tighten_vo.py 声.m4a sil.txt tight.wav`（文の切れ目は約0.38秒、読点は約0.2〜0.26秒に詰める）
3. 聞き取りやすくする処理（2026-12-14 の工事の経過 第1回で使った設定）：
   `ffmpeg -i tight.wav -af "highpass=f=80,afftdn=nf=-28,atempo=1.07,equalizer=f=3000:width_type=o:w=1.5:g=3,equalizer=f=250:width_type=o:w=1:g=-2,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2,loudnorm=I=-14:TP=-1.5:LRA=7" -ar 48000 -c:a aac -b:a 192k vo.m4a`
