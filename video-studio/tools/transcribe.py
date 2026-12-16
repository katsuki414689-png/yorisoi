import sys, json, subprocess, numpy as np
from faster_whisper import WhisperModel
md, audio, out = sys.argv[1:4]
raw = subprocess.run(["ffmpeg","-v","error","-i",audio,"-f","s16le","-ac","1","-ar","16000","-"],capture_output=True).stdout
a = np.frombuffer(raw, np.int16).astype(np.float32)/32768
m = WhisperModel(md, device="cpu", compute_type="int8")
segs,_ = m.transcribe(a, language="ja", word_timestamps=True, initial_prompt="LINKかちがわ。放課後等デイサービス。元調理場、ネイビー、LED、養生、テレビ、トイレ。")
res=[]
for s in segs:
    res.append({"start":s.start,"end":s.end,"text":s.text,"words":[[w.start,w.end,w.word] for w in s.words]})
    print(f"{s.start:6.2f}-{s.end:6.2f} {s.text}")
json.dump(res,open(out,"w"),ensure_ascii=False,indent=1)
