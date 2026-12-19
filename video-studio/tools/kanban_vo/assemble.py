import json,numpy as np,subprocess
SR=48000; D="/home/user/yorisoi/video-studio/media/kanban/vo/"; VS="/home/user/yorisoi/video-studio/"
L=json.load(open(D+"lines.json"))
def mp(i,r):  # raw time -> processed offset
    off=0
    for a,b in L[str(i)]["keep"]:
        if r<=b: return off+max(r-a,0)
        off+=b-a
    return off
dur=lambda i:L[str(i)]["dur"]
# --- scene layout
t=0; place={}
place[4]=0.35; d_before=round(place[4]+dur(4)+0.45,2)
t=d_before; place[5]=t+0.3
clean_total=place[5]+dur(5)+0.4-t
d_cleanp=round(max(2.0,clean_total-3.75-2.5),2); t+=3.75+d_cleanp+2.5
ins=t; place[6]=ins+0.3
vc_start=ins+2.0+7.7; place[7]=vc_start+0.6
t=vc_start+6.95
place[8]=t+0.3; d_close=round(dur(8)+0.75,2); close_start=t; t+=d_close
place[9]=t+0.3; s2=place[9]+mp(9,6.19-0.25)  # second sentence start
d_front=round(s2-0.25-t,2); front_start=t; t+=d_front
d_full=round(place[9]+dur(9)+0.45-t,2); full_start=t; t+=d_full
body=round(t,2); total=body+2.0
print("before",d_before,"cleanp",d_cleanp,"front",d_front,"full",d_full,"body",body)
# --- audio
buf=np.zeros(int((total+0.2)*SR),np.float32)
for i,p in place.items():
    b=np.load(f"{D}line_{i}.npy"); k=int(p*SR); buf[k:k+len(b)]+=b
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","1","-i","-","-af",
 "highpass=f=80,afftdn=nf=-30,equalizer=f=3000:width_type=o:w=1.5:g=3,equalizer=f=250:width_type=o:w=1:g=-2,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2,loudnorm=I=-14:TP=-1.5:LRA=7",
 "-ar","48000","-c:a","aac","-b:a","192k",VS+"media/vo_2026-12-18_kanban.m4a"],input=buf.tobytes(),check=True)
# --- captions
P=lambda i,r: round(place[i]+mp(i,r),2)
caps=[(P(4,0.8)-0.05,"今日は、入口の看板を\n取りつけます",400),
 (P(5,0.85)-0.05,"看板をつける前に\nまずはお掃除から",400),
 (P(5,6.52-0.25)-0.05,"子どもたちを\n迎える場所なので",400),
 (P(5,8.83-0.12)-0.05,"すみずみまで\nていねいに",400),
 (P(6,1.4)-0.05,"いよいよ取りつけ！",1180),
 (P(6,5.59-0.25)-0.05,"位置をひとつずつ\n合わせながら…",1180),
 (P(7,1.2)-0.05,"少しずつ、LINKの\n文字が見えてきました",1180),
 (P(8,1.4)-0.05,"LINKかちがわの\n看板、完成！",400),
 (P(9,0.5)-0.05,"「ただいま」と\n帰ってきたくなる場所に",400),
 (P(9,6.19-0.25)-0.05,"2027年2月\nオープン予定です",400)]
caps=[(max(round(a,2),0),tx,y) for a,tx,y in caps]; caps[0]=(0.0,)+caps[0][1:]
ends=[caps[k+1][0] for k in range(len(caps)-1)]+[body]
# 2nd caption should start at clean scene start at latest
p="specs/2026-12-18_看板の取りつけ.json"; s=json.load(open(VS+p))
dd={"p_before":d_before,"c_cleanp":d_cleanp,"p_close":d_close,"p_front":d_front,"p_full":d_full}
for c in s["clips"]:
    if c["src"] in dd: c["dur"]=dd[c["src"]]
s["captions"]=[{"start":a,"end":round(e,2),"text":tx,"pos":y} for (a,tx,y),e in zip(caps,ends)]
s["audio"]={"file":"../media/vo_2026-12-18_kanban.m4a","start":0,"volume":1.0}
s["narration_note"]="アフレコ案A（2026-12-19 収録6本）。各文の頭と終わりの無音を切り、文の間0.5秒・読点0.25秒。速さは元のまま（1.0倍）。"
json.dump(s,open(VS+p,"w"),ensure_ascii=False,indent=2)
for c in s["captions"]: print(c["start"],c["end"],c["text"].replace("\n",""))
json.dump({"place":place,"ins":ins,"vc":vc_start},open(D+"place.json","w"))
