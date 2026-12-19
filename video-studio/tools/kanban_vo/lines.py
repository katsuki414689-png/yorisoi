import subprocess,re,numpy as np,json,sys
SR=48000; D="/home/user/yorisoi/video-studio/media/kanban/vo/"
BRK={5:[(4.0,6.7)],6:[(4.0,5.7)],9:[(3.1,6.3)]}
out={}
for i in range(4,10):
    f=f"{D}raw_{i}.m4a"
    a=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f,"-f","f32le","-ac","1","-ar",str(SR),"-"],capture_output=True).stdout,np.float32).copy()
    log=subprocess.run(["ffmpeg","-i",f,"-af","silencedetect=noise=-38dB:d=0.2","-f","null","-"],capture_output=True,text=True).stderr
    st=[float(x) for x in re.findall(r"silence_start: ([\d.]+)",log)]; en=[float(x) for x in re.findall(r"silence_end: ([\d.]+)",log)]
    T=len(a)/SR
    if len(en)<len(st): en.append(T)
    sil=list(zip(st,en))
    # speech start/end
    s0=sil[0][1] if sil and sil[0][0]<0.05 else 0.0
    if i==7: s0=1.33
    e0=sil[-1][0] if sil and sil[-1][1]>=T-0.05 else T
    inner=[(s,e) for s,e in sil if s>s0+0.01 and e<e0-0.01]
    keep=[]
    parts=[]; t=max(s0-0.15,0); info=[]
    for s,e in inner:
        brk=any(s>=bs-0.3 and e<=be+0.3 for bs,be in BRK.get(i,[]))
        tgt=0.5 if brk else min(e-s,0.25)
        parts.append(a[int(t*SR):int((s+tgt*0.5)*SR)]); keep.append((t,s+tgt*0.5)); t=e-tgt*0.5
        info.append(f"{s:.2f}-{e:.2f}{'B' if brk else 'c'}")
    parts.append(a[int(t*SR):int(min(e0+0.15,T)*SR)]); keep.append((t,min(e0+0.15,T)))
    b=np.concatenate(parts)
    np.save(f"{D}line_{i}.npy",b); out[i]={"dur":len(b)/SR,"keep":keep}
    print(i,f"{T:.2f}->{len(b)/SR:.2f}"," ".join(info))
json.dump(out,open(D+"lines.json","w"))
