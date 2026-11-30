# 第1弾成果物のGitHub登録記録

対象：codeforhodogaya/manifelator-yokohama、migration/pages-static。元mainは930f4040ee6fc5ace2961938c7a0a629636b9ae0。mainを更新せず、新ブランチに成果物を追加する。Pages設定・デプロイ・workflow起動は行わない。公開ゲートは未解除。

## ファイル数

6つの通常ZIPの実展開数は2,173件。前回の2,172件はDELIVERY-INVENTORY.jsonに載るファイル数で、一覧自身1件を数えていなかった。2,172件のサイズ/SHA-256は全件一致、ZIPのパス重複/展開漏れなし。報告書と決定版は既にdocs/PHASE1-REPORT.mdとdocs/STATIC-DECISIONS.mdに同じ内容で含まれるが、依頼された正式名のコピーもdocs/へ2件追加した。

登録後のブランチ全体は2,182件の予定。内訳：元main7件＋元位置に追加2,166件＋競合候補別置4件＋正式名文書2件＋この登録記録/JSON/差分patch3件。新規追加は2,175件。成果物の各ファイルは同じバイト列を保ち、4競合だけ下表の別位置で保持した。ファイル数の増加は登録用の文書・保存場所によるもので、アプリ機能追加ではない。

## 既存準備キットとの競合

| 元位置（既存を保持） | 成果物側を保存した位置 | 差分 |
|---|---|---|
| .gitignore | migration/phase1-conflicts/.gitignore | 下記patch参照 |
| README.md | migration/phase1-conflicts/README.md | 下記patch参照 |
| docs/PAGES-HANDOFF.md | migration/phase1-conflicts/docs/PAGES-HANDOFF.md | 下記patch参照 |
| scripts/build-pages.mjs | migration/phase1-conflicts/scripts/build-pages.mjs | 下記patch参照 |

差分全体：[PHASE1-CONFLICTS.patch](PHASE1-CONFLICTS.patch)。ハッシュと機械可読内訳：[PHASE1-REGISTRATION.json](PHASE1-REGISTRATION.json)。既存.github/workflows/pages.yml、docs/MIGRATION-PLAN.md、docs/READINESS.jsonは成果物と一致し、変更なし。

.gitignore候補はdist全体の無視を取り除く変更、README候補は静的版手順の追記、PAGES-HANDOFF候補は実装第1弾の状況追記、build-pages候補は静的版/資材の抽出と公開停止ゲートの変更。今回の指示に従い、元位置には採用していない。

## 動作確認の扱い

既存を保持した結果、ルートのscripts/build-pages.mjsは元0.35.0用ガードのまま。ルートpackage.jsonが静的版0.35.1-static.1であるため、そのままのnpm test/抽出は版の不一致で停止する。これは既存準備キットを上書きしない登録条件による保留であり、登録後の配置で92試験を再実行して成功したとは扱わない。既存ビルドスクリプトも--releaseで公開を停止する。公開設定とworkflowは変更しない。

元成果物の完全な検証用配置を復元する場合は、新しい空ディレクトリにリポジトリのファイルをコピーし、上表4候補を元位置へ戻してDELIVERY-INVENTORY.jsonに基づきハッシュ照合する。既存リポジトリに上書きする工程は今回実施しない。元β0.35.0のレビュー済み部分を復元する別手順はscripts/reconstruct-reviewed-source.mjsとIMPORT-PROVENANCE.jsonに保全されている。

## 提出文書

- [Manifelator-0.35.1-static.1-Phase1-Report.md](Manifelator-0.35.1-static.1-Phase1-Report.md)
- [Manifelator-Static-Decisions-2026-12-01.md](Manifelator-Static-Decisions-2026-12-01.md)

この記録は登録用スナップショットの説明。実際のリモートブランチ・コミットSHA・ファイル数・main不変の確認結果は登録後の報告で示す。実機試験・権利確認・SPARQL案A/B判断・本番受入の残件は変更しない。
