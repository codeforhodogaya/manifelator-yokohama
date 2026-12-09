# 2026-12-09 SPARQLデモ文言修正の本番反映

公開対象：Manifelator YOKOHAMA-SHIGI 0.35.1-static.1、SPARQLデモ（dist/sparql-demo）の表示文言のみ。
公開指示：Sさん。根拠は2026-12-09の明示指示「機械翻訳っぽい言い回しの修正をChatGPTに指示して」および検品のうえ公開フローまで進めることへの承認。SPARQL案Aは同日のiPhone実機計測（結果描画まで1002.0ms、Worker 278.0ms）をもって確定済み。

## 反映内容

- dist/sparql-demo/index.html：冒頭表示を「案A（ブラウザ内SPARQL）確定版。架空のサンプルデータ（トリプル32件）…」へ更新、「三つ組」→「トリプル」統一、「版・資材ハッシュ」→「版／データのハッシュ」、「メモリー」→「メモリ」統一ほか、計15件の文言変更。
- dist/sparql-demo/fallback/index.html：同趣旨4件（案A採用確定の明記を含む）。
- dist/sparql-demo/client.mjs：計測保存後の案内文1件のみ変更（ロジック不変）。
- dist/sparql-demo/metadata.json：artifacts.index.html／artifacts.client.mjs のSHA256のみ更新（版名・mode・releaseReady=false・decisionDue等は不変）。
- docs/SPARQL-COPY-2026-12-09-Report.md、migration/sparql-copy-2026-12-09.patch を追加（候補版同梱物）。

## 検証（反映前）

- 候補版ZIP6本と報告書のSHA256が配布台帳DOWNLOADS-sparql-copy.jsonと全件一致。展開ファイル数2,261件（申告どおり）。
- 候補版と土台（USAGE-TEST-FIXES候補版）の全件差分は台帳sparql-copy-changes.tsvの16件と完全一致し、想定外の差分なし。
- 本リポジトリmain（f6d9c508）の上記4ファイルは土台版とバイト一致（SHA256で確認）しており、本反映は候補版の差分パッチと正確に対応する。
- 候補版同梱の README.md／pages-reports／DELIVERY-INVENTORY.json は、2026-12-07のLOD強化コミット（f6d9c508）で本リポジトリ側が先行更新しているため、本反映には含めない（候補版で上書きするとライセンス節等が巻き戻る）。台帳類の再生成は後続工程とする。
- 変更後文言20件の反映をgrepで確認。sparql-demo公開UIに「三つ組」「資材ハッシュ」「メモリー」の残存なし。

## 公開後の状態

- releaseReady=false、公開ゲート・受入項目の扱いは従来どおり維持（本反映は文言修正であり、受入完了を意味しない）。
