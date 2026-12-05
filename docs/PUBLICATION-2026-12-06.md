# 2026-12-06 候補版の本番反映（SPARQL案A組込み＋トップアイコン再設計）

公開対象：Manifelator YOKOHAMA-SHIGI 0.35.1-static.1（候補版を本番Pagesへ反映）。
公開指示：Sさん。根拠は2026-12-06朝の明示指示「候補版を本番Pagesに反映して」（選択肢への回答で確定）。

## 反映内容

- SPARQLデモを暫定案B（事前計算の固定表示）から案Aの実物へ差し替え：Comunica 5.4.1＋独立Web Workerで、同梱サンプル（32三つ組）に対してブラウザ内SPARQL実行。dist/sparql-demo に engine.mjs、worker.mjs、client.mjs、metrics.mjs、demo.css、input.json、fallback/ を追加し、index.html と metadata.json を更新（mode は A-browser-worker-candidate、decisionDue は 2026-12-09 のまま）。
- トップページのアイコンまわりをスマートフォン向けに再設計：スマホのホームでは共通5項目ナビ等を省き、主要6機能をラベル付きタイルの2列×3段に集約（dist/app.js の entryPage、dist/styles.css のホーム用規則）。PC表示は従来どおり。
- dist/open-data.js：データ再利用画面から sparql-demo への導線の更新。
- dist/version.json：releasedOn を 2026-12-06 に更新。releaseReady=true、acceptanceComplete=false、公開後受入3項目（physicalDevices、sparqlDecision、productionAcceptance）は pending のまま維持。

## 検証（反映前）

- 候補版ZIP 6本の sha256 が配布マニフェスト（DOWNLOADS／DOWNLOADS-top-icon）と全件一致することを実測で確認。
- 全展開ファイル数：SPARQL案A版 2,217件、アイコン再設計版 2,227件（申告どおり）。
- 自動試験：SPARQL案A版 134件、アイコン再設計版 142件、いずれも成功・失敗0件（各報告書）。
- レイアウト実証（Cloud Chrome計測、実機ではない）：360px幅で2列・ボタン150.5×84px・間隔12px・ラベル欠けなし。

## 公開後受入（引き続き pending）

- 実機試験（iPhone Safari ほか）：未実施。本番URLで実施する。
- SPARQL案A/B最終判断：2026-12-09。Cloud Chrome参考値でウォーム検索最大値が最大1.5秒基準を超過した記録があり、実機計測をもって判断する。合格扱いにしない。
- 本番受入：公開後に本番HTTPSで確認する。

過去の公開記録（docs/PUBLICATION-2026-12-01.md、docs/RELEASE-RECORD.json）は当時の記録として保持する。本反映は Sさんの明示指示に基づくもので、受入完了を意味しない。
