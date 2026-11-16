# 08. TikTok / Instagram 公式API・公式機能の利用条件と取得可否

> 本ページは 2026年11月時点の公開情報（公式ドキュメントの検索結果・既知の仕様）に基づく整理です。
> SNSのAPI仕様は頻繁に変わるため、**各段階の実装着手時に公式ドキュメントで再確認** し、本表を更新します。
> 「要確認」は、実装前に実機・公式ドキュメントで必ず確かめる項目です。

## 1. 自社アカウントの投稿

| 項目 | TikTok | Instagram |
|---|---|---|
| アカウント種別 | ビジネスアカウント推奨（商用音源の制約あり） | プロアカウント（ビジネス）必須（API利用のため） |
| 公式の予約投稿 | **TikTok Studio（Web版）** で予約可能（最大10日先程度・要確認） | **Instagramアプリの予約投稿** または **Meta Business Suite** で予約可能 |
| APIでの自動投稿 | Content Posting API。**未審査のアプリは非公開（自分のみ）投稿に制限** され、公開アカウントへの投稿はエラーになる。一般公開での投稿には **TikTokの審査（監査）** が必要 | Content Publishing API でリール投稿が可能。動画は **公開URL** から取得される（R2の一時URLで対応可）。投稿数に24時間あたりの上限あり（公式ドキュメント内でも50件・100件の記載があり、`content_publishing_limit` で確認する） |
| 本システムの方針 | **公式の予約投稿機能を使う**（第6段階でも審査要件のため後回し） | 当面は公式予約。**第6段階でAPI自動投稿を検討**（公開前承認を必ず挟む） |

## 2. 自社アカウントの実績（分析）

| 指標 | TikTok | Instagram | 取得できない場合 |
|---|---|---|---|
| 再生数 | ○ Display API（`video.list`：再生・いいね・コメント・シェア数） | ○ Insights API（views） | 手動入力 |
| いいね数 | ○ | ○ | — |
| コメント数 | ○ | ○ | — |
| 保存数 | △ 公開APIでの取得は要確認 | ○ Insights（saved） | 手動入力（アプリのインサイトを見て入力） |
| シェア数 | ○ | ○ | — |
| プロフィールアクセス | × Display APIでは不可（ビジネス向けAPIは要確認） | △ アカウント単位のインサイト（APIバージョンで変動・要確認） | 手動入力（週1） |
| フォロワー増加 | ○ ユーザー情報（follower_count）の差分 | ○ followers_count の差分 | — |
| 平均視聴時間・完全視聴率 | × 要確認 | △ 要確認 | 手動入力（任意） |
| 問い合わせ・見学・求人応募 | × SNSでは取得不可 | × | **本システムの問い合わせ記録**（フォーム・電話受付入力） |

- APIの利用にはTikTok for Developers／Meta for Developers での **アプリ登録・ログイン連携（OAuth）** が必要。いずれも無料。
- 第5段階はまず **手動入力（週1回・5分）で開始** し、API連携は後から追加する（API設定待ちで分析が止まらないように）。

## 3. 競合リサーチ

| 項目 | TikTok | Instagram |
|---|---|---|
| 動画の発見 | **手動**（アプリで検索して気になる動画のURLを登録） | **手動** |
| 公式に自動取得できる情報 | **oEmbed**（公開・認証不要）：タイトル（キャプション）、投稿者名、サムネイル、埋め込みHTML | **Business Discovery API**（自社のプロアカウント経由）：他のビジネス/クリエイターアカウントのフォロワー数・投稿数、投稿ごとのいいね数・コメント数・キャプション・投稿日時・種類など（再生数は取得できない想定・要確認）／ oEmbed（Metaアプリのトークンが必要） |
| 他社動画の再生数 | × 公式APIでは不可（研究者向けResearch APIは対象外の想定） | × 不可の想定 | 
| 冒頭3秒・字幕・カメラワーク・カット・BGM・構成・訴求 | × APIでは不可 → **観察シートで手動入力** | × 同左 |
| 投稿頻度 | × → 手動（直近30日の投稿数を数えて入力） | ○ Business Discoveryの投稿日時から算出可能 |
| 禁止事項 | スクレイピング・自動巡回・動画のダウンロード／転載 | 同左 |

### 画面での表示ルール

各数値の横に出所を表示：

- 🟢 **API**：公式APIで自動取得
- 🟡 **手動**：人が画面を見て入力
- 🔵 **推定**：AIまたは計算による推定値（例：問い合わせ貢献度の按分）

## 4. CapCut（PC版）

| 項目 | 状況 | 本システムの扱い |
|---|---|---|
| 編集の公開API | 確認できない | **前提にしない** |
| 自動操作（RPA等） | 規約・安定性のリスク | 行わない |
| 字幕ファイル（SRT）の読み込み | PC版の字幕機能で読み込める想定 | **第4段階で実機確認**。不可ならコピペ用テキストに切替 |
| プロジェクトの複製（マスタープロジェクト方式） | 想定 | **第4段階で実機確認** |
| 自動字幕（音声認識） | 有料版のみの場合あり | 使わなくて済むよう、システムがSRTを出す |
| 素材のクラウド保存 | アカウント連携で保存される場合あり | **児童が写る素材はクラウド保存しない設定** で編集（要確認） |

## 5. 参考情報源

- TikTok for Developers：Content Posting API（Get Started / Direct Post リファレンス）
  - https://developers.tiktok.com/doc/content-posting-api-get-started
  - https://developers.tiktok.com/doc/content-posting-api-reference-direct-post
- Meta for Developers：Instagram Platform Content Publishing / IG User Content Publishing Limit
  - https://developers.facebook.com/docs/instagram-platform/content-publishing/
  - https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/content_publishing_limit
- 補足：上記公式ページは本設計時の作業環境から直接閲覧できなかったため、検索結果の要約と既知の仕様で整理しています。実装時に公式ページを直接確認します。
