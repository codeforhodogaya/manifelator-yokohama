# 公開記録 2026-12-07（第2回：LODチャレンジ2026強化）

- 承認：2026-12-07、ユーザーが候補版の本番反映を承認（AFFA作戦の統合判定に基づく実装）。
- 内容：
  - 横浜市オープンデータ「年齢（各歳）、行政区、男女別人口／令和7年」（CC BY）を年齢帯別に集計した静的JSON（dist/data/yokohama-population-by-ward.json）と集計モジュール（dist/population.js）を追加。政策エディタで対象地域の人口（総人口・0〜14歳・65歳以上）を出典付きで表示。
  - 選挙情報（選挙名・選挙区・所属）を手元保存用JSON-LDと公開用出力（JSON-LD／Turtle）に追加。公開用はフォームの任意入力（プロフィールから自動転記しない）。
  - 語彙ページに electionName／electoralDistrict の定義を追加。READMEにライセンス節（コードMIT／出力・公開データ CC BY 4.0／横浜市データは市の条件で出典表示）を追加。
- 検証：新規テスト3件成功、実行可能な既存テスト全成功（release-gate含む）。DOM系テストは依存未導入環境のため未実行（実機確認は公開後受入で実施）。
- docs/RELEASE-RECORD.json は変更していない。dist/version.json は releasedOn=2026-12-07 のまま（同日の第1回公開と同日）。
