import sys, subprocess, numpy as np, re
src, sil_txt, out = sys.argv[1:4]
SR=48000
raw=subprocess.run(["ffmpeg","-v","error","-i",src,"-f","f32le","-ac","1","-ar",str(SR),"-"],capture_output=True).stdout
a=np.frombuffer(raw,np.float32).copy()
sil=[tuple(map(float,re.findall(r"[\d.]+",l)[:2])) for l in open(sil_txt) if l.strip()]
keep=[]; t=0.0
for s,e in sil:
    d=e-s
    if s<0.01:   # leading silence
        t=max(e-0.12,0); continue
    if d>=0.9: target=0.38      # sentence break
    elif d>=0.5: target=0.26
    else: target=min(d,0.2)
    k1=target*0.55; k2=target-k1
    keep.append((t,s+k1)); t=e-k2
keep.append((t,len(a)/SR))
fade=int(0.008*SR); parts=[]
for s,e in keep:
    seg=a[int(s*SR):int(e*SR)].copy()
    if len(seg)>2*fade:
        seg[:fade]*=np.linspace(0,1,fade); seg[-fade:]*=np.linspace(1,0,fade)
    parts.append(seg)
b=np.concatenate(parts)
open(out+".map","w").write("\n".join(f"{s:.3f} {e:.3f}" for s,e in keep))
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","1","-i","-",out],input=b.astype(np.float32).tobytes(),check=True)
print(f"{len(a)/SR:.2f}s -> {len(b)/SR:.2f}s")
