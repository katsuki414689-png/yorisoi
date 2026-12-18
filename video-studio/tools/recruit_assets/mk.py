import sys
FONT=sys.argv[1]
head=f'''<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="file://{FONT}/700.css"><link rel="stylesheet" href="file://{FONT}/900.css">
<style>*{{margin:0;padding:0;box-sizing:border-box}}body{{width:1080px;height:1920px;font-family:'Noto Sans JP';background:linear-gradient(180deg,#EEF8FD 0%,#CDEBF9 100%);position:relative;overflow:hidden}}
.dev{{position:absolute;left:140px;top:640px;width:800px;height:1060px;background:#fff;border:18px solid #16466E;border-radius:60px;box-shadow:0 30px 60px rgba(22,70,110,.25)}}
.bar{{height:110px;background:#29A8E0;border-radius:40px 40px 0 0;color:#fff;font-weight:900;font-size:52px;display:flex;align-items:center;justify-content:center}}
.ph{{position:absolute;left:50px;right:50px;top:160px;bottom:60px;border:6px dashed #9BD3EE;border-radius:30px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px}}
.note{{font-weight:700;font-size:40px;color:#5B8FB5}}
.circ{{position:absolute;border-radius:50%;background:#fff;opacity:.55}}
</style></head><body><div class="circ" style="width:420px;height:420px;left:-120px;top:120px"></div><div class="circ" style="width:300px;height:300px;right:-80px;top:1650px"></div>'''
icons={
'riyo':'<svg width="360" height="300" viewBox="0 0 360 300"><rect x="10" y="30" width="340" height="260" rx="24" fill="#EEF8FD" stroke="#29A8E0" stroke-width="10"/><rect x="10" y="30" width="340" height="60" rx="24" fill="#29A8E0"/><circle cx="90" cy="30" r="14" fill="#16466E"/><circle cx="270" cy="30" r="14" fill="#16466E"/>'+''.join(f'<rect x="{40+r*58}" y="{110+c*58}" width="44" height="44" rx="8" fill="{"#29A8E0" if (r*3+c)%4==0 else "#fff"}" stroke="#9BD3EE" stroke-width="4"/>' for r in range(5) for c in range(3))+'</svg>',
'sogei':'<svg width="380" height="300" viewBox="0 0 380 300"><rect x="30" y="70" width="300" height="150" rx="40" fill="#29A8E0"/><rect x="60" y="95" width="80" height="60" rx="12" fill="#EEF8FD"/><rect x="155" y="95" width="80" height="60" rx="12" fill="#EEF8FD"/><rect x="250" y="95" width="60" height="60" rx="12" fill="#EEF8FD"/><circle cx="100" cy="225" r="34" fill="#16466E"/><circle cx="270" cy="225" r="34" fill="#16466E"/><circle cx="100" cy="225" r="12" fill="#fff"/><circle cx="270" cy="225" r="12" fill="#fff"/><path d="M20 285 H360" stroke="#9BD3EE" stroke-width="10" stroke-dasharray="30 20"/></svg>',
'nisshi':'<svg width="320" height="320" viewBox="0 0 320 320"><rect x="50" y="20" width="220" height="280" rx="20" fill="#EEF8FD" stroke="#29A8E0" stroke-width="10"/><rect x="50" y="20" width="40" height="280" rx="10" fill="#29A8E0"/>'+''.join(f'<rect x="115" y="{70+i*48}" width="{130 if i%2 else 110}" height="14" rx="7" fill="#9BD3EE"/>' for i in range(5))+'<path d="M230 230 l60 -60 l20 20 l-60 60 z" fill="#16466E"/></svg>',
'game':'<svg width="380" height="300" viewBox="0 0 380 300"><rect x="20" y="40" width="340" height="220" rx="30" fill="#16466E"/><rect x="45" y="65" width="290" height="170" rx="16" fill="#EEF8FD"/><circle cx="120" cy="150" r="40" fill="#29A8E0"/><rect x="185" y="110" width="70" height="70" rx="12" fill="#FFD84D"/><path d="M290 180 l-35 -60 l-35 60 z" fill="#7FD0F2"/></svg>',
}
items=[('riyo','利用希望表'),('sogei','送迎表'),('nisshi','業務日誌'),('game','療育ゲーム')]
for k,t in items:
    open(f'{k}.html','w').write(head+f'<div class="dev"><div class="bar">{t}</div><div class="ph" style="border:none"><div style="transform:scale(1.9)">{icons[k]}</div></div><div class="note" style="position:absolute;right:40px;bottom:26px;font-size:30px">※イメージ</div></div></body></html>')
# profile mock
prof=head+'''<div class="dev" style="top:600px;height:1140px"><div style="padding:70px 60px">
<div style="display:flex;align-items:center;gap:40px"><div style="width:190px;height:190px;border-radius:50%;background:#29A8E0;color:#fff;font-weight:900;font-size:50px;display:flex;align-items:center;justify-content:center">LINK</div>
<div><div style="font-weight:900;font-size:60px;color:#16466E">LINKかちがわ</div><div style="margin-top:18px;display:flex;gap:16px"><div style="width:150px;height:22px;border-radius:11px;background:#D8ECF6"></div><div style="width:110px;height:22px;border-radius:11px;background:#D8ECF6"></div></div></div></div>
<div style="margin-top:60px"><div style="width:560px;height:24px;border-radius:12px;background:#D8ECF6"></div><div style="margin-top:22px;width:480px;height:24px;border-radius:12px;background:#D8ECF6"></div><div style="margin-top:22px;width:520px;height:24px;border-radius:12px;background:#D8ECF6"></div></div>
<div id="link" style="margin-top:50px;display:inline-flex;align-items:center;gap:20px;padding:22px 34px;border-radius:24px;background:#EEF8FD;border:6px solid #29A8E0;font-weight:900;font-size:50px;color:#29A8E0">
<svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#29A8E0" stroke-width="2.6" stroke-linecap="round"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>リンク</div>
<div style="margin-top:70px;display:grid;grid-template-columns:repeat(3,1fr);gap:14px">'''+''.join('<div style="height:170px;border-radius:16px;background:#D8ECF6"></div>' for _ in range(6))+'''</div></div></div></body></html>'''
open('profile.html','w').write(prof)
open('arrow.html','w').write('''<!doctype html><html><body style="margin:0;background:transparent"><svg width="300" height="220" viewBox="0 0 300 220"><path d="M290 80 H120 V20 L10 110 L120 200 V140 H290 Z" fill="#FFD84D" stroke="#16466E" stroke-width="14" stroke-linejoin="round"/></svg></body></html>''')
