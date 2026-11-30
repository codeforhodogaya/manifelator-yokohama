# GitHub公開連携の設定（β0.28.1）

## GitHubに送るLOD構造

選択済みの政策をサーバー側の許可項目で検証した後、公開用メタデータだけを追加します。保存先はまだ未指定です。

- マニフェストは `schema:Dataset` / `dcat:Dataset`、配布情報は `dcat:Distribution`。JSON-LD・Turtle・CSVの取得URLと利用条件を機械可読で記述。
- 政策URIを維持し、`dct:isPartOf`、`dct:creator`、`dct:license`、`dct:spatial`、`dct:subject`、`dct:references` で関係を明示。
- JSON-LDとTurtleは同じグラフ。CSVは政策一覧であり、配布メタデータはRDF側を参照。HTMLにも同じJSON-LDを埋め込み、機械可読ファイルへのalternateリンクを配置。
- `readiness.json` に1〜5つ星の必要条件と、政策別の外部URI不足・出典を記録。生成済みと公開後の未検証を分離。外部URIを自動推定したり、`owl:sameAs` で同一性を断定したりしません。

承認後に匿名でHTML・データ・政策URIを取得し、外部URIの意味と機械可読性を確認してください。GitHub PagesはAcceptによる任意の形式切替を行わないため、JSON-LD/Turtleの明示URLを使います。公開先未設定のため実GitHub/Pages確認は未検証です。

標準： https://www.w3.org/DesignIssues/LinkedData / https://www.w3.org/TR/vocab-dcat-3/

公開先は未指定です。初期状態では送信せず、通常の政策作成・手元への出力を継続できます。

## 利用者の手順

1. 政策を保存して「データと体験」を開く。
2. 公開する政策を選び、公開用の作成者名・CCの利用条件・予算表示・任意の外部URIを確認する。
3. GitHub欄の「公開内容を確認」を押す。公開先は運営設定から取得するので手入力しない。
4. **公開申請時点でファイルはGitHub上で公開され、履歴にも残る**ことを確認し、同意して送信する。
5. 運営者がGitHubのプルリクエストを確認・承認する。承認後もPagesへの反映とデータの取得は別途確認する。
6. 更新は既存の政策を編集して再申請する。利用者ごとの公開先と政策IDを維持する。前の申請が未終了の間は追加申請しない。

GitHubアカウントは利用者に要求しません。このサイトへのログインをサーバー側で確認します。プロフィール・メール・ログインID・バックアップ・活動記録は送信しません。ただし選んだ政策の本文や公開名に書いた情報はそのまま出ます。

## 運営者が後から設定する項目

- 公開専用のGitHubリポジトリ。READMEなどを入れて初期コミットを作る。
- GitHub Pagesの公開元を **既定ブランチ /docs** に設定する。必要ならdocs/index.htmlを運営者が準備する。
- GitHub Appを作成し、対象リポジトリだけにインストールする。Repository permissionsはContents: Read and write、Pull requests: Read and write、Pages: Read-only、Metadata: Read-only。ユーザー認証・Webhookはこの版では不要。
- GitHub Appの秘密鍵を発行し、次の値をサーバーの環境設定へ登録する。

| 項目 | 値 |
|---|---|
| GITHUB_REPOSITORY | owner/repository（URLではなく名称） |
| GITHUB_PAGES_BASE_URL | GitHub Pagesが表示する実際のHTTPS公開URL。末尾/を含む |
| GITHUB_APP_ID | App ID |
| GITHUB_INSTALLATION_ID | 対象リポジトリへのinstallation ID |
| GITHUB_APP_PRIVATE_KEY | GitHub AppのPEM秘密鍵。PKCS#1/PKCS#8に対応 |

秘密鍵はサーバーのシークレットとして登録し、画面、ブラウザ、Git、静的ファイルに置かない。手元の.envを使う場合もGitに追加しない。公開先と接続情報が揃うまで送信は無効。

申請先はサーバーで固定し、ブラウザからのリポジトリ指定や保存パスは受け付けない。利用者ごとのランダムな公開IDをDBに保存し、docs/manifests/<公開ID>/ の6ファイルだけをGitHub Appで変更する。登録した公開URL・リポジトリを後から変えた場合、URIを黙って変えず申請を停止する。移転が必要なら運営者が恒久URLとリダイレクトを設計する。

## 送るファイル

index.html / data.jsonld / data.ttl / policies.csv / readiness.json / README.md。
公開用フィールドだけをサーバーで再検査して生成し、他の利用者のフォルダーやアプリ本体は変更しない。新しいブランチとプルリクエストを作り、既定ブランチを直接書き換えない。公開用の本文はGitHub上でも読めるので、承認前を非公開の審査期間とは扱わない。

## 確認と復旧

- テスト用政策1件で公開申請し、運営者が差分を確認して承認する。
- PagesのURLをログインしていないブラウザで開き、HTML・JSON-LD・Turtle・CSVを取得する。
- 1回更新して公開先と #policy- 以下のIDが変わらないことを確認する。
- 別利用者の申請では別フォルダーになることを確認する。
- 申請の再送は同じrequest IDなら既存の結果を返す。処理中や短時間の連続申請は拒否する。
- 通信失敗時は、成功したと表示しない。「状況を更新」とGitHub側でブランチ・申請を確認する。ブランチが作られ申請だけ失敗した場合は、追加送信を止めて「運営者が確認する送信済みファイル」を表示する。運営者がそのブランチから申請を作成した後、「状況を更新」で既存の申請を見つけて復旧する。処理中のまま10分以上経過した場合も同じ確認を行う。放棄する場合はブランチの有無と申請がないことを確認し、運営者が該当DB行のactive_requestを解除してから再試行する。障害時に公開先が未設定なら送信しない。
- 承認済みは、閲覧ページの反映完了・5つ星LOD達成の認証ではない。意味のある外部リンクと公開後の取得を確認する。

この版の実GitHubへの送信は未検証（公開先・接続情報を未設定）。ローカル検証ではGitHub APIを模擬し、生成ファイル、利用者隔離、権限・同意、原案保持、重複・競合、秘密情報の非露出を確認する。

参考：GitHub DocsのGitHub App認証、Git trees、Git references、Pull requests、GitHub Pagesの公開元設定。
