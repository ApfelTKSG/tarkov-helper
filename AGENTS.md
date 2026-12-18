<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Git運用

- commit・作業ブランチへのpush・ブランチ作成・統合のタイミングは、ユーザーから委任されている。通常のGit操作ごとに確認を求めず、変更内容と検証結果から判断して実行する。
- 一つの機能や修正が動作する区切りでcommitする。作業前の差分を確認し、既存の変更を勝手に取り込まず、commit前にステージ済みの対象と差分を確認する。
- 検証済みの区切りで作業ブランチをpushし、バックアップとレビューに使う。失敗した検証を飛ばすためにフックを無効化しない。
- 同じ目的の続きは既存ブランチを使う。別の独立した作業は、公開版を含む最新の統合元から短命の`codex/`ブランチを作る。古いローカルmain/developを無条件で起点にしない。
- 作業ブランチの統合は検証と差分確認後に行い、共有履歴をforce-pushで書き換えない。
- `main`へのmerge/pushはGitHub Pagesの公開に直結する。以前からの「公開は別途依頼されたとき」という方針を維持し、Git運用の委任だけで公開しない。
- Node.js 24以上を使う。`npm run check`でテスト・全体Lint・型チェック・静的ビルドを検証する。ビルドは一時ディレクトリで実施し、実行中の開発サーバーの`.next`を壊さない。
- Gitフックは`.githooks/pre-push`で管理する。新しいチェックアウトでは`npm run hooks:install`で有効化する。
