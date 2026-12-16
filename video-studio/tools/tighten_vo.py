import sys, subprocess, numpy as np, re, json
src, sil_txt, words_json, out, brk, tempo = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5]), float(sys.argv[6])
COMMA = float(sys.argv[7]) if len(sys.argv)>7 else 0.25
DROP=[tuple(map(float,x.split('-'))) for x in sys.argv[8].split(',')] if len(sys.argv)>8 and sys.argv[8] else []
SR=48000
raw=subprocess.run(["ffmpeg","-v","error","-i",src,"-f","f32le","-ac","1","-ar",str(SR),"-"],capture_output=True).stdout
a=np.frombuffer(raw,np.float32).copy()
sil=[tuple(map(float,re.findall(r"[\d.]+",l)[:2])) for l in open(sil_txt) if l.strip()]
m=[]                       # merge silences split by tiny blips
for s,e in sil:
    if m and s-m[-1][1]<0.25: m[-1]=(m[-1][0],e)
    else: m.append((s,e))
# speech to drop: merge it with the silences around it into one sentence break
for ds,de in DROP:
    near=[x for x in m if x[1]>=ds-0.6 and x[0]<=de+0.6]
    m=[x for x in m if x not in near]
    lo=min([ds]+[x[0] for x in near]); hi=max([de]+[x[1] for x in near])
    m.append((lo,hi)); m.sort()
FORCED=[lo for lo,hi in m if any(lo<=ds and hi>=de for ds,de in DROP)]
segs=json.load(open(words_json))
ends=[]                    # times where a sentence ends
for sg in segs:
    for w in sg["words"]:
        if w[2].strip().endswith(("。","！","?","？")): ends.append(w[1])
    ends.append(sg["end"])
keep=[]; t=0.0; log=[]
for s,e in m:
    d=e-s
    if s<0.01: t=max(e-0.12,0); continue
    is_break = (any(s-0.45<=x<=e+0.1 for x in ends) and d>=0.3) or any(abs(s-x)<0.05 for x in (8.72,60.39,50.07)) or s in FORCED
    target = brk*tempo if is_break else min(d,COMMA)
    if target>d:   # pause too short: keep it whole and add silence
        keep.append((t,e)); keep.append(("pad",target-d)); t=e
    else:
        k1=target*0.55; keep.append((t,s+k1)); t=e-(target-k1)
    log.append(f"{s:.2f}-{e:.2f} {'BREAK' if is_break else 'comma'} {d:.2f}->{target:.2f}")
keep.append((t,len(a)/SR))
fade=int(0.008*SR); parts=[]
for s,e in keep:
    if s=="pad": parts.append(np.zeros(int(e*SR),np.float32)); continue
    seg=a[int(s*SR):int(e*SR)].copy()
    if len(seg)>2*fade: seg[:fade]*=np.linspace(0,1,fade); seg[-fade:]*=np.linspace(1,0,fade)
    parts.append(seg)
b=np.concatenate(parts)
json.dump(keep,open(out+".map.json","w"))
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","1","-i","-",out],input=b.astype(np.float32).tobytes(),check=True)
print("\n".join(log)); print(f"{len(a)/SR:.2f}s -> {len(b)/SR:.2f}s (before tempo)")
