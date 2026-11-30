# 第三者資材・素材の移行確認（2026-12-01）

状態：技術的なファイル同梱・版照合の記録。公開判断や法的適合性の包括保証ではない。元β0.35.0に含まれる権利表示を保持する。今回Pages公開/デプロイは行っていない。

## ライブラリと同梱表示

| 資材 | 固定版・根拠 | 同梱表示・移行処理 | 確認状態 |
|---|---|---|---|
| Leaflet JS/CSS/画像 | JS先頭の1.9.4と版固定配布URL | BSD-2-Clause。dist/vendor/leaflet/LICENSEを保持。欠落した5PNGはleaflet@1.9.4の原配布から補完。SHA-256/取得元/寸法はLEAFLET-ASSET-PROVENANCE.json | 版・PNG形式/寸法・配布元・必要表示の実在を確認。アプリでの実表示は別途受入 |
| PDF.js | pdfjs-dist 6.4.299、元package/pnpm lock | Apache-2.0、dist/vendor/import/NOTICES.txtを保持。pdf-wasm/LICENSE_*とstandard_fonts/LICENSE_*を別々に保持 | ファイル実在・元固定版を確認。Type1/CMap/WASMの遅延要求は別途HTTP受入 |
| 標準PDFフォント | 元pdfjs-dist内standard_fonts | Foxit/LiberationのLICENSE_FOXIT・LICENSE_LIBERATIONを保持。個々の条件は同梱本文を正本とする | ファイル実在確認。以前の抽出器で欠落していた10PFB/8LICENSEの抽出はbuild-pages側で修正する |
| Tesseract.js/コア | 7.0.0/7.0.0、元依存環境 | Apache-2.0と圧縮配布物のLICENSE.txt、NOTICES.txtを保持。WASMを含む | 日本語OCRのNode実行成功。ブラウザ/スマホの起動・取消は別途受入 |
| 日本語/英語OCRデータ | @tesseract.js-data/jpn・eng 1.0.0、4.0.0_best_int | MIT、NOTICES.txtに元packageの条件を保持。jpn/eng.traineddata.gz両方を含む | 原同梱辞書を維持。モデルの内容/学習データの独立権利監査は未実施 |
| Mammoth | 1.13.0、元依存環境 | BSD-2-Clause、NOTICES.txtを保持 | Nodeで日本語Word抽出成功 |
| SPARQL/Comunica依存 | 元ソースの固定依存・sparql-notices.txt | バンドルを配る場合は全依存の表示を同梱。第1弾でエンジンを本番統合した扱いにしない | notices実在のみ確認。今後のA統合時にバンドル/版/表示を再照合 |
| PDF説明書用Noto/Source系フォント | dist/downloads/NotoSansJP-OFL.txt | SIL OFL1.1の著作権・Reserved Font Name条件を保持 | 同梱条件の実在を確認。文書内埋込状態/原フォントの照合は別途 |
| アプリコード | root/dist LICENSE、元ソース | 元MIT表示を保持。元作者・クレジットを消さない | 元表示の保持を確認。第三者資材までMITと一括表示しない |
| 固定横浜市予算CSV/LOD | 取得版・公式URL・ハッシュ | アプリコードと別の出典/データ利用条件を保持。発行URIだけを判定台帳に従い移行 | データの法的確認は決定版の公開ゲートで別途。元出典の包括書換え不可 |

## プロジェクト独自画像・動画・図版

元dist/videosには52ファイルある。継承したプロジェクト素材であり、「第三者ライブラリの同梱条件が揃った」ことから、映像・画像・音声・出演者・商標等の再配布許諾まで確認済みとは推定しない。今回それぞれの制作者/権利者の契約・原資料は提示されていないため、**権利確認は未検証**。公開前に責任者が、作成者/利用素材/配布許可/必要表示/停止機能を案内しないかを確認する。確認できない必須素材があれば公開ゲートを開けない。

画像/動画そのものを不要として一括削除はしない。停止機能の操作を案内する教材は別途Sites専用と明示し、静的版の操作導線から外す。動画ダウンロード機能を追加しない。

## 今回の資材修正と試験

- import-reader.jsの評価時に読込元スクリプトURLを取得し、PDF/OCR資材はそのディレクトリを起点にする。screen-guide等の下層document.baseURIへ移動してもvendor/importが二重にならない。API接続・保存キー・原出典・取消ロジックは変更していない。
- LeafletのCSSが参照するlayers.png・layers-2x.png・marker-icon.pngに加え、JSのRetina/影で使用するmarker-icon-2x.png・marker-shadow.pngを補完。元1.9.4 JS/CSSは改変していない。
- `node --test tests/import-reader.test.cjs tests/import-engines.test.mjs`：9件成功、失敗0。Word/PDF本文と日本語OCRのエンジン実行を含む。OCRの標準エラーに言語データの診断が出たがテストは成功し「政策」を認識した。これを実ブラウザ・スマホの合格と扱わない。
- 下層ページVM試験：document.currentScriptが失われた後でも、Word JSとOCR worker/core/langのURLが/manifelator-yokohama/vendor/import/配下になることを確認。エンジンはモックでありHTTP/実ブラウザの証拠ではない。

## 権利表示ファイルの実在一覧

下表は元資材のバイト列の記録。抽出後_siteとの照合はbuild-pagesの受入で行う。

| ファイル | bytes | SHA-256 |
|---|---:|---|
| `dist/LICENSE` | 1522 | `ed2778f69eb95eb3da76d4396dcfb05ca9282dae069834630d1526935b367ad6` |
| `dist/downloads/NotoSansJP-OFL.txt` | 4388 | `1c05c68c34f9708415aada51f17e1b0092d2cea709bf4a94cd38114f9e73d7d9` |
| `dist/sparql-notices.txt` | 279407 | `32c9546759cf5870b4f3613904763e83855727260968edae41a675d85c6f1b26` |
| `dist/vendor/import/NOTICES.txt` | 34514 | `9c0cdbceb5a96fad215509427b49c52bdaea3754e943912c15c10e6a5e5fe15b` |
| `dist/vendor/import/cmaps/LICENSE` | 2080 | `aa92ab5a472974865a96fd4a4e9c13bb41bf6fe1b309cb6b8da48bc9e19839a2` |
| `dist/vendor/import/pdf-wasm/LICENSE_JBIG2` | 12862 | `9e66b7f1b934a28b37f3bc4dac97915de1674271e79a0a88182a18ed9731b4d1` |
| `dist/vendor/import/pdf-wasm/LICENSE_OPENJPEG` | 2112 | `a6af136f3e15038a666b61f376612a07d9a4e48cb7c01adbf3e33b3f14ab49b6` |
| `dist/vendor/import/pdf-wasm/LICENSE_PDFJS_JBIG2` | 555 | `aad3cce09842e00e9e11ad5e8fef8cc02fbc3a3768fe2f007443b9cee37aaee5` |
| `dist/vendor/import/pdf-wasm/LICENSE_PDFJS_OPENJPEG` | 1285 | `717fc62da03292dbb4dd0c8280bd4ce7bb8550dcf31d772bc93455fb50313425` |
| `dist/vendor/import/pdf-wasm/LICENSE_PDFJS_QCMS` | 1036 | `508a77d2e7b51d98adeed32648ad124b7b30241a8e70b2e72c99f92d8e5874d1` |
| `dist/vendor/import/pdf-wasm/LICENSE_QCMS` | 1121 | `36d847ae882f6574ebc72f56a4f354e4f104fde4a584373496482e97d52d31bc` |
| `dist/vendor/import/standard_fonts/LICENSE_FOXIT` | 1553 | `b578cdd2345840ada550bd12519533812320d5f1d21cf4c1c7e1b1b0a31c98b7` |
| `dist/vendor/import/standard_fonts/LICENSE_LIBERATION` | 22154 | `d2c4d5b3e115a519cb58eb691aa64538397e2611f9ebe801392cf9667997e7dc` |
| `dist/vendor/import/tesseract.min.js.LICENSE.txt` | 149 | `cdf963ced7d25a0f98901a547647b4d6e2dbe0197fd78c87a059a87b0e542fe2` |
| `dist/vendor/import/worker.min.js.LICENSE.txt` | 466 | `45f54171aeaa1d10c0c1a66f374b7bba1f02472b1487fbe892eec04f840002ac` |
| `dist/vendor/leaflet/LICENSE` | 1395 | `53e8dc25862014e4324741ca18fbe3611e11d42ef69f59f86ea8c5389647d4cb` |
