# 採用動画（システム紹介）の部品の作り方

- `mk.py`：アイコンのイラスト（利用希望表・送迎表・業務日誌・療育ゲーム）とプロフィール画面の HTML を作る
  `python3 mk.py ../../hf/node_modules/@fontsource/noto-sans-jp`
- `ring.html`（福利厚生の黄色い丸）・`arrow.html`（矢印）は透明背景で撮る
- HTML → PNG は Playwright（1080×1920、arrow 300×220、ring 560×560、omitBackground）
- PNG → mp4（ゆっくり拡大）・福利厚生の丸の位置・矢印の動きは 引き継ぎメモ.md の「採用動画」を参照
