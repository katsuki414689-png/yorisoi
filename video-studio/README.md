# LINKかちがわ 動画スタジオ

Claudeに指示するだけで縦型のSNS動画（TikTok・Instagramリール）を作り、
**自動チェック → Claudeのレビュー担当 → 管理者の公開前チェック** の3段階で確認する仕組みです。

## 仕組み（今の編集環境）

動画は、Claudeの作業環境（クラウド上のLinux）で作ります。書き出し方は2通りあり、同じ編集指示（JSON）を使えます。

| 書き出し方 | コマンド | 向いている動画 |
|---|---|---|
| **HyperFrames**（HeyGenのオープンソース。HTMLとChromeで描いて動画にする） | `hf_build.py` | 縁取り・影・箱・動きなど、文字のデザインを作り込む動画（標準） |
| ffmpeg＋字幕 | `render.py` | 素早く下書きを確認したいとき（HyperFramesより数倍速い） |

HyperFramesは `hf/` に、バージョンを固定して入れています（hyperframes 0.9.71・gsap 3.15.1・
@fontsource/noto-sans-jp 5.3.1。いずれも公開から2週間以上たった版）。
初回は `cd video-studio/hf && npm ci` で入ります。HyperFramesの利用状況の送信は止めています。

### フォント
参考にした「70日後にオープンするラーメン屋」の字幕は、ゼロの縦長の形・数字の形・かなの形の比較から、
**Noto Sans JP Black（源ノ角ゴシック Heavy と同じデザイン）に最も近い**と判断しました（推定）。
SIL Open Font Licenseで、商用利用もできます。npm（@fontsource）から取得しています。
候補として M PLUS 1p・Zen Kaku Gothic New・Murecho・M PLUS 1・Zen Maru Gothic も並べて比べました。
CapCut専用のフォントは外部から取得できないため、CapCutで作る場合はCapCut内で一番近いものを選びます。

```
撮影素材（スマホ） ─▶ チャットに添付
                          │
Claudeが編集指示を書く ─▶ specs/○○.json（素材・秒数・字幕・色）
                          │
render.py ─▶ 完成動画(.mp4)・字幕(.srt)・秒数表(.csv)・一覧画像(.jpg)
                          │                └─(任意) CapCut仕上げ用の素材セット
review.py ─▶ 自動チェック（形式・位置情報・字幕のはみ出し・禁止表現・受付状態）
                          │
レビュー担当（Claudeのサブエージェント video-reviewer）─▶ 目で見る確認・合否
                          │
管理者の公開前チェック ─▶ SNSで予約投稿
```

## 使い方

### 準備（初回だけ）
```bash
./video-studio/setup.sh        # 字幕用フォント（Noto Sans CJK JP Black・商用利用可）を取得
```
撮影素材は `video-studio/media/` に置きます（リポジトリには入りません）。

### 1. Claudeへの指示の例
- 「`media/` の素材で、第1週③『放課後等デイサービスって何？』を台本どおりに作って」
- 「①の2カット目を1秒短くして、字幕を黄色にして」
- 「CapCutで仕上げたいので、素材セットも出して」

Claudeは `specs/` に編集指示（JSON）を書き、次の2つを実行します。

```bash
python3 video-studio/hf_build.py video-studio/specs/<名前>.json      # HyperFramesで書き出し（標準）
python3 video-studio/render.py video-studio/specs/<名前>.json [--capcut-pack]   # 下書き・CapCut用素材
python3 video-studio/review.py video-studio/specs/<名前>.json        # 自動チェック
```

`hf_build.py` は `output/<名前>_hf/` にHyperFramesのプロジェクト（index.html）も残します。
HyperFramesのデスクトップアプリやプレビューで開いて、手で微調整することもできます。

### 書き出し時間の目安
HyperFramesはChromeで1コマずつ描くため、20秒の動画で数分かかります。
iPhoneのHDR動画は先にSDR（通常の色）に変換し、色の情報も通常の色として書き込みます。
HDRのままだと、HyperFramesが重いHDR用の処理に切り替わり、大幅に遅くなります。

### 2. レビュー体制（3段階）
| 段階 | 誰が | 何を見るか | 止まる条件 |
|---|---|---|---|
| 1. 自動チェック | `review.py` | 書き出し形式、長さ、位置情報、字幕のはみ出し・安全エリア・表示時間、［要確認］の残り、禁止表現、受付状態、真っ黒・止まった画面 | FAILが1つでもある |
| 2. レビュー担当 | Claude（`.claude/agents/video-reviewer.md`） | 一覧画像を見て、顔・名札・書類・場所の特定、事実との一致、伝わり方、ブランド | 「不可」「要修正」 |
| 3. 公開前チェック | 管理者 | 完成動画を通しで見て最終判断 | 管理者が承認しない |

レビュー担当は、動画を作ったClaudeとは別の担当として動き、ファイルは変更せずに修正点だけを返します。
Claude Codeでは「video-reviewerで①をレビューして」と頼むと起動します。

### 3. 事実台帳と受付状態
`facts.json` の `reception` を、受付を始めたら `open` に変えます。
`not_started` のあいだは「見学受付中」などの言葉が自動チェックで止まります。
禁止表現は `review_rules.json` で追加・変更できます。

## CapCutとの関係（2026年12月時点の調査）

| 方法 | 状況 | Claudeから使えるか |
|---|---|---|
| CapCut公式プラグイン | ChatGPT向けに提供開始（米国から順次。主にデスクトップアプリ） | **使えない**（公式はChatGPT向けのみ） |
| 有志が作ったCapCut用MCPサーバー（CapCutAPI／VectCutAPIなど） | CapCutの「下書きファイル」を作り、CapCutで開いて仕上げる方式。非公式 | パソコン上で動かせば可能。ただし非公式なので、導入前に中身の安全確認が必要 |
| この動画スタジオ ＋ CapCut仕上げ用素材セット | 本リポジトリで稼働中 | **使える**（`--capcut-pack` で秒数どおりに切った素材と字幕ファイルを出力） |

CapCutで細かく仕上げたい場合は `--capcut-pack` の素材セットを使います。
有志のMCPサーバーは、Windowsパソコンをこのセッションにつなぎ、安全確認をしてから導入を検討します。

## テンプレート
| ファイル | 用途 |
|---|---|
| `templates/link_brand.json` | LINKかちがわの投稿用（オレンジ系・ブランド標準） |
| `templates/test_reference_style.json` | **非公開テスト専用**。参考アカウントの見た目の再現。投稿には使わない |

## 補足
- 投稿用のBGMは、権利の関係でファイルに入れず、SNSアプリの商用音源から付けます。
