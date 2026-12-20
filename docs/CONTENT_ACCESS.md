# コンテンツの解放条件

2026-12-20に公開の `https://json.tarkov.dev/regular/tasks` と収録済み3モードを確認したところ、Information SourceとStick to Itには前提タスク・追加条件が記録されていなかった。To the Lightの解放チェーンも収録されていない。APIで条件が空であることを、ゲーム開始時から受注できる根拠にはしない。

`src/domain/access-gates.ts` でLightkeeper・BTRのトレーダー解放と、Icebreakerへの移動可否を分けて扱う。3つを一律にTo the Light完了へ結び付けない。Lightkeeperの入口はTo the Lightのチェーン、BTRとIcebreakerの入口には別のゲーム内進行が必要になる。Icebreakerへトランジットできることと、出撃メニューから直接入れることも区別する。

収録されていない前提タスクIDやストーリー進捗を推測で作らない。設定の「コンテンツの解放状況」から、ゲーム内で確認した解放状態をプロフィールの `accessUnlocks` に記録する。未記録は未解放。既にInformation SourceまたはStick to Itの受注・完了記録があれば、それぞれLightkeeper・BTRへのアクセスの根拠として自動判定する。明示した設定値を優先する。古い `traders[id].unlocked` は根拠にしない。

未解放のタスクには共通の解放条件判定で条件を追加する。マップ一覧の件数、マップのタスク表、トレーダー一覧、タスクグラフで同じ判定を使う。複数マップの撃破タスクは、Icebreakerが未解放でも他のマップでは進められる。マップ別の分類・件数ではIcebreakerのみ除外する。

ゲーム内で受注済みと明示して記録したタスクは、従来どおり進行可能として扱う。完了・受注記録を修正時に削除しない。解放フラグはバックアップに含み、キャラクターのセルフワイプでリセットする。チェックを付けても報酬、信頼度、タスクの完了状態を変更しない。

確認先：
- [tarkov.devのタスク一覧](https://tarkov.dev/tasks/)
- [Lightkeeperの解放入口についての公式パッチノート](https://www.escapefromtarkov.com/news/id/408)
- [日本語WikiのLightkeeper説明](https://wikiwiki.jp/eft/トレーダー#Lightkeeper)
