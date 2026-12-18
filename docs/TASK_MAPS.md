# レイド準備の地図

トップ画面に出す12マップを対象に、同じ地図操作とタスク選択表を使う。

## 地図の出典と座標

`src/domain/task-map-definitions.json` は、2026-12-18に確認した
[tarkov.devの公開地図定義](https://github.com/the-hideout/tarkov-dev/blob/main/src/data/maps.json)
から、画像URL・向き・座標変換・範囲・階層を転記したもの。

- Factory、Customs、Woods、Lighthouse、Shoreline、Reserve、Interchange、Streets of Tarkov、Ground Zero はSVG。
- The Lab、The Labyrinth、Icebreakerは、同定義にSVGがないためタイル画像を組み合わせる。
- Factoryは90度、LabとLabyrinthは270度。その他は180度。ReserveはタイルのboundsではなくsvgBoundsを使う。
- Icebreakerは実際に配信されるzoom 0の256×256タイルキャンバスへ表示範囲を切り詰める。元の世界boundsには大きな未描画領域がある。ピンも同じ変換を使う。
- SVGはトップレベルの階層グループを切り替える。選択グループと`data-keep-with-group`で指定された付随グループを明るく表示し、地上・1階のグループは28%の濃さで背景に残す。他の階層は隠したBlob画像として表示する。選択した階はSVG内の元の順番によらず背景より前に描く。元データはメモリにキャッシュし、使用後にBlob URLを解放する。タイルの階層も初期階層の地図を28%の濃さで背景に表示する。
- Interchangeは駐車場（地下）・屋外／1階／2階を選択でき、初期表示は1階。配信元の英語表記は駐車場を含めて階を数えるため、画面では日本で使われる階数に合わせる。
- Factoryは4階層、Customsは5階層、Shorelineは4階層、Reserveは6階層、Streetsは6階層、Ground Zeroは4階層。Customsの4階とReserveの2〜5階はSVGグループがなく、配信元のタイルと座標変換を使う。ReserveのタイルもSVGと同じ世界座標の表示範囲に合わせる。
- Labは3階層、Icebreakerは16階層。Woods、Lighthouse、Labyrinthには配信元に階層指定がない。
- ピンは収録された高さ・範囲で階層を判定する。地上の広い範囲に上階や地下のピンが重複しないよう、他階層の範囲を地上から除外する。未確認の階・部屋番号は付けない。

地図の表示枠はレイアウトの残り領域に合わせる。画像は枠内へ比率を保って収め、独立した枠内でズーム・パンする。ピン・エリア輪郭にも同じ表示変換を適用する。

タスク表は行全体のクリックで選択・解除する。チェックボックスの直接操作とキーボード操作も維持する。階層ボタンは地図左端に高い階から縦に並べ、多い場合はその列だけスクロールする。拡大縮小・全体表示・ピンサイズは右下の横一列にまとめる。操作部分は地図のドラッグ・ホイール領域から分離する。地図下に常時説明文は置かず、出典とライセンスは右上の©ボタンに収納する。

タスク表と目標詳細は同じスクロール領域に置く。選択時の詳細追加で表の表示領域や地図を縮めず、スクロールバーの幅を予約して横ずれを防ぐ。スクロールアンカーによる自動移動も抑える。ピンの詳細は同じ地点の再クリックで閉じ、×ボタンは置かない。マップの選択は一覧画面で行い、詳細画面のヘッダーには切り替え欄を置かない。

## タスク地点

- `possibleLocations`と`zones.position`を通常の目標地点に使う。
- マップだけが指定されたキル目標にはピンを出さない。
- キル目標に有効な`zones.outline`があれば、その輪郭を薄く塗り、指定エリアを表示する。重複する輪郭はまとめる。矩形・半径を推測しない。
- トランジット目標は、説明に明記された行先とマップの`transits.map`を対応付ける。`exitStatus`が未収録でも説明にTransitと経路が明記されていれば扱う。行先が不明・複数なら表示しない。
- `exitName`がある脱出目標は、マップの`extracts.name`との完全一致で地点を探す。通常の生還目標へ全脱出地点を付けることはしない。

既存の配信スナップショットにはtransits/extractsがないため、`src/domain/map-location-catalog.json`に補助データを収録している。2026-12-18に`https://json.tarkov.dev/{mode}/maps`と`maps_en`から取得したregular/pve/pvp-season別の地点で、ユーザーの保存済み進捗は変更しない。今後のデータ更新ではnormalizeがこれらをスナップショットへ保存し、そちらを補助データより優先する。

## 検証

`tests/task-maps.test.mjs`で全モードの表示対象マップ、向き、SVG境界、タイル変換、階層を検証する。
`tests/objective-map-locations.test.mjs`でCapturing Outpostsの実際の輪郭、Seizing the Initiativeの移動先、名前付き脱出、曖昧な目標の除外を検証する。
`tests/map-viewport.test.mjs`で枠と画像の比率が違う場合のズーム・パン・ピンの変換を検証する。

地図の制作者・ライセンスは表示箇所のリンクを参照する。タイル画像にSVGのCCライセンスを一律適用しない。
