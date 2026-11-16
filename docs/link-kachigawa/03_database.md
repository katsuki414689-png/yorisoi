# 03. データベース設計（Cloudflare D1 / SQLite）

## 1. 方針

- 日時はUTCのISO文字列で保存し、画面で日本時間（Asia/Tokyo）表示。日付のみの項目は `YYYY-MM-DD`。
- IDは文字列（ULID）。論理削除は `deleted_at`。
- 選択肢は `TEXT` + アプリ側の列挙型で管理（SQLiteにENUMがないため）。
- **児童の実名は保存しない**（仮名コードのみ）。
- 各数値データに「出所（source）」列を持たせ、API取得／手動入力／AI推定を区別。

## 2. ER図（概要）

```mermaid
erDiagram
  weekly_plans ||--o{ content_plans : "7本"
  content_plans ||--o{ plan_scenes : "構成"
  content_plans ||--o| edit_instructions : "CapCut指示"
  content_plans ||--o{ posts : "TikTok/IG"
  weekly_plans ||--o{ shoot_items : "撮影リスト"
  shoot_items ||--o{ assets : "撮影素材"
  content_plans ||--o{ plan_assets : ""
  assets ||--o{ plan_assets : ""
  assets ||--o{ asset_subjects : "写っている人"
  consent_subjects ||--o{ asset_subjects : ""
  consent_subjects ||--o{ consents : "同意履歴"
  posts ||--o{ post_metrics : "日次実績"
  inquiries }o--o{ posts : "inquiry_attributions"
  competitor_accounts ||--o{ competitor_videos : ""
  ai_runs ||--o{ content_plans : "生成元"
```

## 3. テーブル定義

### 3.1 設定・台帳

#### `settings`（設定：キー・バリュー）
| 列 | 型 | 説明 |
|---|---|---|
| key | TEXT PK | 例：`opening_date`, `ratio_a`, `ratio_b`, `ratio_c`, `post_time_a`, `ai_model`, `ai_monthly_budget_usd`, `stock_min` |
| value | TEXT | JSON文字列可 |
| updated_by / updated_at | TEXT | 変更者・日時 |

初期値：`opening_date=2027-02-01`、`ratio_a=40, ratio_b=30, ratio_c=30`、`post_time_a=20:30, post_time_b=12:15, post_time_c=19:00`（初期仮説・分析で見直し）、`stock_min=3`

#### `reception_flags`（受付状態フラグ）
| 列 | 型 | 説明 |
|---|---|---|
| key | TEXT PK | `inquiry`（相談・問い合わせ）, `visit`（見学）, `trial`（体験）, `recruit`（求人）, `designation`（指定取得） |
| status | TEXT | `not_started` / `open` / `closed` |
| started_on | TEXT | 開始日 |
| cta_text | TEXT | この状態で使ってよいCTA文言（承認者が確定） |

#### `facility_facts`（事実台帳）★AIが使ってよい事実
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| category | TEXT | `basic`（名称・所在地の公開範囲・開所日）, `service`（対象・定員・営業日時・送迎・プログラム）, `fee`（利用者負担）, `facility`（設備・広さ）, `recruit`（職種・雇用形態・給与・勤務時間・休日・資格）, `staff`（体制）, `philosophy`（理念・想い） |
| label | TEXT | 例：「定員」「送迎範囲」「児童指導員 時給」 |
| value | TEXT | 例：「10名」 |
| public_ok | INTEGER | SNSで公開してよいか（0/1） |
| status | TEXT | `confirmed`（確認済み）/ `pending`（未確定）/ `obsolete`（廃止） |
| source | TEXT | 根拠（運営規程・求人票・図面など） |
| confirmed_by / confirmed_at | TEXT | 確認者・日時（管理者のみ確定可） |
| valid_until | TEXT | 有効期限（求人条件など） |

#### `forbidden_phrases`（禁止・注意表現）
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| pattern | TEXT | 例：「必ず」「絶対」「治る」「No.1」「受付中」 |
| level | TEXT | `block`（公開不可）/ `warn`（要確認） |
| condition | TEXT | 例：`reception_flags.visit != open` のときのみ |
| reason | TEXT | |

### 3.2 同意台帳

#### `consent_subjects`（写る可能性のある人）
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| kind | TEXT | `staff`（職員）/ `child`（児童）/ `guardian`（保護者）/ `other`（業者・来訪者） |
| display_code | TEXT | 児童は仮名コード（例：C-03）。職員は表示名（例：「さとう先生」） |
| note | TEXT | 識別のための非個人情報メモ |
| active | INTEGER | |

#### `consents`（同意の履歴）
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| subject_id | TEXT FK | |
| scope_sns | INTEGER | SNS掲載可 |
| scope_face | TEXT | `ok`（顔出し可）/ `back_only`（後ろ姿・手元のみ）/ `ng` |
| scope_voice | INTEGER | 声の使用可 |
| scope_name | TEXT | `full` / `first_name` / `ng` |
| consented_on | TEXT | 同意日 |
| valid_until | TEXT | 有効期限（例：1年） |
| withdrawn_on | TEXT | 撤回日（入ると以後すべて公開不可） |
| document_location | TEXT | 同意書の保管場所（例：「事務所キャビネットA」）※書類画像は保存しない |
| recorded_by | TEXT | |

### 3.3 企画・撮影・素材

#### `weekly_plans`（週次の企画セット）
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| week_start | TEXT | 月曜日の日付（UNIQUE） |
| ratio_snapshot | TEXT(JSON) | 生成時の割合・繰越 `{a:3,b:2,c:2,carry:{a:0.2,...}}` |
| shoot_date | TEXT | 撮影予定日 |
| status | TEXT | `draft` / `approved` / `shooting` / `editing` / `done` |
| ai_run_id | TEXT FK | |

#### `content_plans`（企画＝動画1本）
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| weekly_plan_id | TEXT FK | |
| code | TEXT | 動画番号（例：V-0045）。問い合わせ時の照合に使用 |
| category | TEXT | `A` / `B` / `C` |
| is_stock | INTEGER | ストック動画（日付を問わず出せる） |
| planned_date | TEXT | 投稿予定日 |
| target | TEXT | ターゲット |
| purpose | TEXT | 動画の目的 |
| viewer_pain | TEXT | 視聴者の悩み |
| appeal | TEXT | 伝えたい魅力 |
| title | TEXT | タイトル |
| hook_text | TEXT | 冒頭3秒のキャッチコピー |
| structure | TEXT(JSON) | 構成の要約 |
| required_footage | TEXT(JSON) | 撮影素材（shoot_itemsへの参照） |
| subtitles | TEXT(JSON) | 字幕案 |
| narration | TEXT | ナレーション |
| caption_tiktok | TEXT | 投稿文（TikTok） |
| caption_instagram | TEXT | 投稿文（Instagram） |
| hashtags | TEXT(JSON) | |
| cta | TEXT | 問い合わせへの誘導方法 |
| theme_tags | TEXT(JSON) | 重複チェック用（例：`["送迎","1日の流れ"]`） |
| length_sec | INTEGER | 想定尺 |
| countdown_days | INTEGER | カウントダウン数値（開業日変更時に再計算） |
| needs_confirmation | TEXT(JSON) | 残っている［要確認］項目 |
| status | TEXT | `draft` → `approved` → `shot` → `edited` → `checked` → `scheduled` → `posted` / `rejected` |
| reviewer_comment | TEXT | 修正依頼コメント |
| ai_run_id | TEXT FK | |

#### `plan_scenes`（AI動画構成：シーン）
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| plan_id | TEXT FK | |
| seq | INTEGER | 順番 |
| start_sec / end_sec | REAL | |
| asset_id | TEXT FK NULL | 使用素材 |
| visual | TEXT | 映像の説明 |
| subtitle | TEXT | 字幕 |
| narration | TEXT | |
| effect | TEXT | 演出・効果音 |

#### `shoot_items`（撮影リスト）
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| weekly_plan_id | TEXT FK | |
| seq | INTEGER | 撮影順（場所ごとに並ぶ） |
| location | TEXT | 例：外観、プレイルーム、入口 |
| subject | TEXT | 何を撮るか |
| time_of_day | TEXT | 撮影時間帯（例：10〜11時・順光） |
| angle | TEXT | 角度（例：胸の高さ・やや下から） |
| orientation | TEXT | `vertical`（原則）/ `horizontal` |
| camera_move | TEXT | 例：固定3秒→ゆっくり右へ |
| duration_sec | INTEGER | 必要秒数（余白込み） |
| cautions | TEXT | 注意点・写してはいけないもの |
| used_by_plans | TEXT(JSON) | この素材を使う企画ID群 |
| status | TEXT | `todo` / `done` / `retake` |

#### `assets`（素材）
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| kind | TEXT | `video` / `photo` / `final`（完成動画） / `audio` |
| r2_key | TEXT | 保存先キー |
| thumb_key | TEXT | サムネイル |
| size_bytes / duration_sec / width / height | | |
| shot_on | TEXT | 撮影日 |
| location | TEXT | 撮影場所 |
| description | TEXT | 素材の内容 |
| tags | TEXT(JSON) | |
| shoot_item_id | TEXT FK NULL | |
| has_people | INTEGER | 人が写っているか |
| publish_status | TEXT | `ok` / `ng` / `pending`（自動判定＋手動上書き） |
| publish_reason | TEXT | 判定理由 |
| used | INTEGER | 使用済み |
| archived_at | TEXT | 元データ削除・退避日 |
| uploaded_by / uploaded_at | | |

#### `asset_subjects`（素材に写っている人）
| asset_id | subject_id | appearance（`face`/`back`/`hands`/`voice`） |

#### `plan_assets`（企画と素材の紐付け）
| plan_id | asset_id | role（`main`/`broll`/`final`） |

#### `edit_instructions`（CapCut編集指示）
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| plan_id | TEXT FK UNIQUE | |
| template_id | TEXT FK | 使用するマスタープロジェクト |
| steps | TEXT(JSON) | 番号付き手順 `[{no, action, detail, check}]` |
| subtitle_style | TEXT(JSON) | フォント・サイズ・色・位置・アニメ |
| bgm | TEXT(JSON) | 方向性・候補・音量 |
| export | TEXT(JSON) | 解像度・fps・形式 |
| srt | TEXT | SRT本文 |

#### `edit_templates`（CapCutマスター定義）
| id | name | description | subtitle_style | colors | end_card | notes |

### 3.4 投稿・実績

#### `posts`（SNSごとの投稿）
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| plan_id | TEXT FK | |
| platform | TEXT | `tiktok` / `instagram` |
| scheduled_at | TEXT | 予定日時 |
| status | TEXT | `not_scheduled` / `scheduled`（公式予約済み）/ `posted` / `failed` / `deleted` |
| method | TEXT | `native_schedule`（公式予約）/ `manual` / `api` |
| post_url | TEXT | 投稿URL |
| platform_media_id | TEXT | API連携時のID |
| checked_by / checked_at | TEXT | 公開前チェック承認者 |
| checklist | TEXT(JSON) | チェック結果 |

#### `post_metrics`（実績スナップショット）
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| post_id | TEXT FK | |
| measured_on | TEXT | 計測日（投稿後1日・3日・7日・28日など） |
| views / likes / comments / saves / shares | INTEGER NULL | |
| profile_visits / follows | INTEGER NULL | |
| avg_watch_sec / full_watch_rate | REAL NULL | |
| source | TEXT | `api` / `manual` |

#### `account_metrics`（アカウント単位・週次）
| platform | measured_on | followers | profile_visits | source |

#### `inquiries`（問い合わせ・見学・応募）
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| kind | TEXT | `inquiry`（利用相談）/ `visit`（見学予約）/ `trial`（体験）/ `job_apply`（求人応募） |
| received_at | TEXT | |
| channel | TEXT | `form` / `phone` / `line` / `dm` / `email` / `walk_in` |
| src_param | TEXT | フォームURLの `src`（tiktok / instagram 等） |
| heard_from | TEXT | 申告：どこで知ったか |
| video_mention | TEXT | 申告：見た動画（自由記述） |
| contact_name / contact_info | TEXT | **フォーム経由のみ・暗号化保存**、対応完了後一定期間で削除 |
| outcome | TEXT | `open` / `visited` / `contracted` / `interviewed` / `hired` / `lost` |
| memo | TEXT | |

#### `inquiry_attributions`（貢献度）
| inquiry_id | post_id | weight（0〜1） | basis（`declared`＝申告で確定 / `estimated`＝推定） |

### 3.5 競合リサーチ

#### `competitor_accounts`
| id | platform | handle | url | business_type（放デイ/児発/保育/福祉） | area | follower_count | follower_source | memo |

#### `competitor_videos`
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| account_id | TEXT FK | |
| url | TEXT UNIQUE | 手動登録 |
| purpose | TEXT | `recruit` / `facility` / `staff` / `opening` / `daily` / `program` |
| title / thumbnail_url / posted_at | TEXT | oEmbed・API で取得（取得できた場合） |
| views / likes / comments | INTEGER NULL | |
| metrics_source | TEXT(JSON) | 項目ごとの出所 `{"likes":"api","views":"manual"}` |
| length_sec | INTEGER | 手動 |
| hook_type | TEXT | 冒頭3秒の型（選択式） |
| hook_text | TEXT | 冒頭の文言（手動メモ） |
| subtitle_style / camera_work / cut_count / bgm_type / story_type / appeal_target / cta_type | TEXT | 観察シート（選択式） |
| notes | TEXT | 気づき |
| registered_by / registered_at | TEXT | |

#### `research_reports`
| id | period | summary | patterns(JSON) | ai_run_id |

### 3.6 AI・運用ログ

#### `ai_runs`
| 列 | 型 | 説明 |
|---|---|---|
| id | TEXT PK | |
| kind | TEXT | `weekly_plan` / `structure` / `regenerate` / `analysis` / `research` |
| model | TEXT | |
| input_tokens / output_tokens / cache_read_tokens | INTEGER | |
| cost_usd | REAL | 概算 |
| status | TEXT | `ok` / `error` / `manual`（手動コピペモード） |
| prompt_hash | TEXT | 再現用 |
| created_at | TEXT | |

#### `learning_notes`（AIの学習メモ：翌週の企画に反映）
| id | week_start | insight | evidence(JSON) | adopted（人が採用したか） |

#### `audit_logs`
| id | actor | action | target | detail | created_at |
（同意・事実台帳・公開前チェック・設定変更は必ず記録）

## 4. 容量見積もり

| データ | 1年あたり | 備考 |
|---|---|---|
| D1（テキスト） | 数十MB | 無料枠5GBに対し十分小さい |
| R2 完成動画 | 約 365本 × 30MB ≒ 11GB | 1080p・30秒 |
| R2 元素材 | 週 約0.5〜1GB | **60日ローテーション** で常時 4〜8GB 程度 |

→ 運用ルール（元素材60日アーカイブ）を入れると、初年度は **R2無料枠10GB前後**。超過分は 1GBあたり月$0.015（約2円）程度（[06](06_cost.md)）。
