# 2026-12-01 公開承認と受入の分離

公開対象：Manifelator YOKOHAMA-SHIGI 0.35.1-static.1。
公開承認者：Sさん。根拠は本チャットの2026-12-01の指示。

## 公開ゲート

scripts/release-gate.mjsがdocs/RELEASE-RECORD.jsonを検証する。欠落・JSON不正・状態／日付／根拠未記入・版不一致・根拠ファイル欠落／ハッシュ不一致・未完了項目の合格扱いは停止。build-pages.mjs --releaseはこの結果に従う。workflowには依存インストール不要のゲート試験を追加した。releaseReadyは公開承認、acceptanceCompleteは受入完了を表し、意味を分ける。

| 項目 | 状態 | 根拠 |
|---|---|---|
| 静的化 | verified | 第2弾抽出／スキャン記録 |
| 自動テスト | verified | 既存92件・追加ゲート33件成功 |
| ブラウザ受入 | verified | 第2弾Cloud Chrome操作・DOM試験。実機ではない |
| メディア権利 | owner-confirmed | 2026-12-01のSさん本人による確認申告 |
| 依存ライセンス・予算データ出典 | owner-confirmed | Sさん側の実物確認申告 |
| 実機試験 | deferred-post-publication / pending | Sさんの2026-12-01決定。実機合格ではない |
| SPARQL案A/B最終判断 | deferred-post-publication / pending | 同上。現行固定例を維持 |
| 本番受入 | deferred-post-publication / pending | 同上。.nojekyllの本番確認を含む |

メディア申告の動画数は21本、既存dist内MP4実ファイルは26本であり、同一件数とは扱わない。Sさんの権利確認完了と公開再開指示を根拠として記録するもので、AIが26本を個別に権利保証したものではない。従来からの未表示動画も元ソース内に保持されている。

## 変更ファイル

- scripts/build-pages.mjs：無条件停止から公開記録の判定へ変更。
- scripts/release-gate.mjs：公開記録、根拠、日付、未完了追跡の検証。
- tests/release-gate.test.mjs：欠落、改変、誤った合格扱い等の33試験。
- docs/RELEASE-RECORD.json：日付・根拠・承認者・公開後未完了項目。
- dist/version.json：channel=static、releaseReady=true、releasedOn=2026-12-01、acceptanceComplete=false。
- package.json：test:release-gate追加。版名・依存変更なし。
- .github/workflows/pages.yml：公開ゲート試験の追加。dispatch deploy=trueかつmainのみで公開する条件は保持。
- pages-reports/files.json / files.tsv / readiness.json：version.json更新に伴うハッシュと公開判定の再生成。
- pages-reports/publication-tests.log / publication-gate-tests.log：今回の試験証跡。
- この公開説明文書、README.md、docs/PAGES-HANDOFF.md：現在の承認状態を追記。過去の報告は当時の記録として保持。

ローカルで--release通過を確認。API/root/旧Sites参照件数は0/437/2で維持。アプリ本体の変更は版メタデータのみ。公開URLの実際の表示・版名・時刻とマージ／Actions結果は、実行後のチャット報告で示す。本番受入を実施前に合格扱いにしない。
