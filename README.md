# 2026-12-01 公開承認の更新

Sさんの決定により公開を承認。実機・SPARQL最終判断・本番受入は公開後の未完了として追跡します。[公開記録](docs/PUBLICATION-2026-12-01.md)を参照。以下には公開前の履歴を含みます。

# manifelator-yokohama

Manifelator YOKOHAMA-SHIGI **0.35.1-static.1／GitHub Pages候補版**。
元β0.35.0からの移行候補。第1弾の登録後、第2弾で準備キットとの4競合を統合しています。反映先はmigration/pages-staticのみで、mainへの反映・デプロイは行っていません。基準パス `/manifelator-yokohama/`。

- 確定仕様：[docs/STATIC-DECISIONS.md](docs/STATIC-DECISIONS.md)
- 第2弾の統合・再検証：[docs/PHASE2-REPORT.md](docs/PHASE2-REPORT.md)
- 第1弾の実装・検証：[docs/PHASE1-REPORT.md](docs/PHASE1-REPORT.md)
- 元のSites版READMEは[docs/README-sites-0.35.0.md](docs/README-sites-0.35.0.md)に保全。
- 取り込み時の全ファイルハッシュ：[IMPORT-PROVENANCE.json](IMPORT-PROVENANCE.json)。元コミット `fc424b9dcd6b245617e7164d8cf8dc52b6965fdb`。

## 抽出・再生成・検証

配布済みdistと全アセットが揃っていれば、抽出のみは依存インストールなしで実行できます。Node 22以上で:

```sh
node scripts/build-pages.mjs
```

`_site/` と `pages-reports/files.json・files.tsv・readiness.json` が出ます。_siteをさらに同名フォルダーで包まないでください。サブパス配信のホスト側で `/manifelator-yokohama/` に割り当てます。

編集後に固定データ・図解・URI・SPARQL固定例まで再生成する場合、固定lockfileの依存を用意して:

```sh
pnpm install --frozen-lockfile
npm run pages:prepare
npm test
```

既存の`npm run build`は保全されたSites Worker用です。Pagesのビルドには使用しません。今回の検証環境はNode24.22.3、既存の固定依存。別の環境での新規インストールとActions実行は未検証です。

`npm test`は静的版に適用する選択済み試験です。第1弾の実績は92件で、第2弾の再実行結果はPHASE2-REPORT.mdを参照してください。元のサーバー用試験は削除せず`test:sites-legacy`、元DOM全画面試験は`test:dom:sites-legacy`として保全しています。停止仕様への書換え前の試験を静的版の合格実績には数えません。

## 提供範囲

政策の作成・試算・端末内保存/バックアップ・復元・ファイル/PDF/OCR取込・本人地図・出力・自前AIへの手動受渡しを維持。URL本文自動取得、共有台帳、市民投稿/審査、共有保存/対話、共通地図、GitHub公開連携、サーバーSPARQLを停止しています。新しい共通台帳/共通地図デモはありません。

固定SPARQL例は現在**案Bの事前計算表示**。案AのWeb Worker統合/実機性能判定は後続です。下書きは自動で公開・クラウド同期されません。背景地図・明示的に開く出典は外部通信があります。

## 公開ゲート

`node scripts/build-pages.mjs --release` は意図して停止します。候補版は公開承認済みではありません。実機試験、SPARQL採否、動画/図版の再配布条件、本番HTTPS URLの受入などを残しています。workflowは既存準備キットのままで、自動公開は有効にしていません。

旧SitesのURI転送は保証しません。URI対応表は移行記録で、全件owl:sameAsを意味しません。原出典/未知URIは保持します。公開用LOD ZIP保存だけではWeb公開されません。

## 統合と履歴

準備キットのリポジトリ名見出しを保持し、第1弾の手順・機能範囲・公開ゲートを統合しました。`migration/phase1-conflicts/` の4ファイルは比較用の原本として変更せず残します。現在の実行対象はルートの統合済みファイルです。旧Sites用README・旧準備キットの履歴・第1弾報告はそれぞれ保持し、当時の状態と現在の状態を区別しています。

## ライセンス

- アプリケーションのソースコード：MIT License（`LICENSE`）。
- アプリが出力・公開するデータ（マニフェストのJSON-LD／Turtle／CSV等の公開用データ）：**CC BY 4.0**（表示）。利用条件は出力時に `dct:license` としても明示されます。
- 取り込み済みの横浜市オープンデータ（主要事業一覧、区別・年齢帯別人口など）：横浜市の利用条件に従い出典を表示します。各データセットのライセンスはCC BYです。出典・取得日はアプリ内の各データのメタデータに記載します。
