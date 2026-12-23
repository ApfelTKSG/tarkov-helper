const uncertainExit = (...conditions: string[]) => ['不確定脱出', ...conditions];
const noExtraConditions: readonly string[] = [];
const redRebelExit = ['RR脱出（Red Rebel・パラコードが必要）', 'ボディアーマーを外す'];
const factoryKey = ['非常口の扉を開錠（Factory emergency exit key）'];
const hiddenExit = (item: string) => ['隠し脱出', `レイド内で見つけた${item}を渡す`];
const hiddenVoron = hiddenExit('コードワード「Voron」のメモ');
const train = ['停車中に乗車し、発車まで待つ'];
const noBackpack = ['バックパックを外す'];
const greenSmokeExit = (...additionalConditions: string[]) =>
  uncertainExit('現地で緑の煙が出ているとき', ...additionalConditions);
const flareExit = (color?: '緑') => [color ? `${color}のフレア必須` : 'フレア必須'];
const cooperativeExit = ['PMCとプレイヤーSCAVが一緒に脱出'];

function vehicleExit(randomAvailability: boolean, baseFare?: number): readonly string[] {
  const fare = baseFare === undefined ? '' : `（基準 ${baseFare.toLocaleString('ja-JP')} ₽）`;
  const payment = `車両が停車中に運賃を支払う${fare}`;
  return randomAvailability ? uncertainExit(payment) : [payment];
}

export function isCooperativeExit(name: string) {
  return /\(co-op\)$/i.test(name);
}

// Requirements that are not represented by the location feed. Keys include the faction
// because identical names can have different requirements on the same map.
const localConditions: Record<string, Record<string, readonly string[]>> = {
  // https://wikiwiki.jp/eft/FACTORY
  '55f2d3fd4bdc2d5f408b4567': {
    'pmc:Courtyard Gate': noExtraConditions,
    'pmc:Gate 0': noExtraConditions,
    'pmc:Gate 3': noExtraConditions,
    'scav:Camera Bunker Door': noExtraConditions,
    'scav:Gate 3': noExtraConditions,
    'scav:Office Window': noExtraConditions,
    'pmc:Cellars': factoryKey,
    'pmc:Med Tent Gate': factoryKey,
    "pmc:Smugglers' Passage": hiddenExit('コードワード「Ark」のメモ'),
  },
  // https://wikiwiki.jp/eft/CUSTOMS (Railroad to Reserve is listed under its former name)
  // https://therealsmaw.com/gameguides/tarkov/maps/customs/
  // https://www.reddit.com/r/EscapefromTarkov/comments/1x14tna/discussion_customs_3d_map_updated_to_reflect_the/
  '56f40101d2720b2a4d8b45d6': {
    'pmc:Crossroads': noExtraConditions,
    'pmc:Railroad to Milbase': noExtraConditions,
    'pmc:Railroad to Reserve': noExtraConditions,
    'pmc:Trailer Park': noExtraConditions,
    'pmc:ZB-1011': noExtraConditions,
    'scav:Administration Gate': noExtraConditions,
    'scav:Crossroads': noExtraConditions,
    'scav:Factory Shacks': noExtraConditions,
    'scav:Gate Near Medblock': noExtraConditions,
    'scav:Gate near medblock': noExtraConditions,
    'scav:Old Gas Station': noExtraConditions,
    'scav:Old Gas Station Gate': noExtraConditions,
    'scav:Old Road Gate': noExtraConditions,
    'scav:Passage Between Rocks': noExtraConditions,
    'scav:Railroad to Military Base': noExtraConditions,
    'scav:Railroad to Port': noExtraConditions,
    'scav:Railroad to Reserve': noExtraConditions,
    'scav:Railroad to Tarkov': noExtraConditions,
    'scav:Reserve Checkpoint': noExtraConditions,
    'scav:Scav Checkpoint': noExtraConditions,
    'scav:Sniper Roadblock': noExtraConditions,
    'scav:Trailer Park': noExtraConditions,
    'scav:Warehouse 4': noExtraConditions,
    'scav:ZB-1011': noExtraConditions,
    'pmc:Dorms V-Ex': vehicleExit(true, 20_000),
    'pmc:Railroad Passage (Flare)': flareExit('緑'),
    'pmc:Old Gas Station': greenSmokeExit(),
    'pmc:ZB-1013': ['Warehouse 4の電源を入れる', 'ZB-1013 keyで扉を開錠'],
    "pmc:Smugglers' Boat": hiddenVoron,
    "pmc:Smugglers' Bunker (ZB-1012)": hiddenVoron,
  },
  // https://wikiwiki.jp/eft/WOODS
  '5704e3c2d2720bac5b8b4567': {
    'pmc:Northern UN Roadblock': noExtraConditions,
    'pmc:Outskirts': noExtraConditions,
    'pmc:UN Roadblock': noExtraConditions,
    'scav:Boat': noExtraConditions,
    "scav:Dead Man's Place": noExtraConditions,
    'scav:Eastern Rocks': noExtraConditions,
    'scav:Mountain Stash': noExtraConditions,
    'scav:Old Railway Depot': noExtraConditions,
    'scav:Outskirts': noExtraConditions,
    'scav:RUAF Roadblock': noExtraConditions,
    'scav:Scav Bunker': noExtraConditions,
    'scav:Scav House': noExtraConditions,
    'scav:UN Roadblock': noExtraConditions,
    'pmc:Railway Bridge to Tarkov': hiddenExit('地雷原の地図（Woods）'),
    'pmc:RUAF Gate': greenSmokeExit(),
    'pmc:ZB-014': greenSmokeExit('ZB-014 keyで扉を開錠'),
    'pmc:ZB-016': greenSmokeExit(),
  },
  // https://wikiwiki.jp/eft/LIGHTHOUSE
  '5704e4dad2720bb55b8b4567': {
    'pmc:Northern Checkpoint': noExtraConditions,
    'pmc:Path to Shoreline': noExtraConditions,
    'pmc:Southern Road': noExtraConditions,
    'scav:Hideout Under the Landing Stage': noExtraConditions,
    'scav:Industrial Zone Gates': noExtraConditions,
    'scav:Path to Shoreline': noExtraConditions,
    'scav:Scav Hideout at the Grotto': noExtraConditions,
    'scav:Southern Road Landslide': noExtraConditions,
    'pmc:Passage by the Lake': hiddenExit('地雷原の地図（Lighthouse）'),
    'pmc:Mountain Pass': redRebelExit,
    'shared:Armored Train': train,
  },
  // https://wikiwiki.jp/eft/SHORELINE
  '5704e554d2720bac5b8b456e': {
    'pmc:Path to Lighthouse': noExtraConditions,
    'pmc:Road to Customs': noExtraConditions,
    'pmc:Railway Bridge': noExtraConditions,
    'pmc:Tunnel': noExtraConditions,
    'scav:Admin Basement': noExtraConditions,
    'scav:East Wing Gym Entrance': noExtraConditions,
    'scav:Lighthouse': noExtraConditions,
    'scav:Road to Customs': noExtraConditions,
    'scav:Ruined Road': noExtraConditions,
    'scav:Svetliy Dead End': noExtraConditions,
    'pmc:Mountain Bunker': hiddenExit('コードワード「Heartbeat」のメモ'),
    "pmc:Climber's Trail": redRebelExit,
    'pmc:Pier Boat': greenSmokeExit(),
  },
  // https://wikiwiki.jp/eft/RESERVE and https://wikiwiki.jp/eft/:共通の脱出地点
  '5704e5fad2720bc05b8b4567': {
    'scav:Checkpoint Fence': noExtraConditions,
    'scav:Depot Hermetic Door': noExtraConditions,
    'scav:Heating Pipe': noExtraConditions,
    'scav:Hole in the Wall by the Mountains': noExtraConditions,
    'pmc:Exit to Woods': hiddenExit('地雷原の地図（Reserve）'),
    'pmc:Cliff Descent': redRebelExit,
    'shared:Sewer Manhole': noBackpack,
    'pmc:D-2': ['地下の電源を入れる', '脱出地点の扉を操作'],
    'shared:Bunker Hermetic Door': ['地上のスイッチを入れ、警報が鳴っている間に脱出'],
    'shared:Armored Train': train,
  },
  // https://wikiwiki.jp/eft/INTERCHANGE
  '5714dbc024597771384a510d': {
    'pmc:Emercom Checkpoint': noExtraConditions,
    'pmc:Railway Exfil': noExtraConditions,
    'scav:Emercom Checkpoint': noExtraConditions,
    'scav:Railway Exfil': noExtraConditions,
    'pmc:Saferoom Exfil': ['電源を入れる', 'Object 11SR keycardで開錠し、脱出地点の扉を閉める'],
    'pmc:Path to River (Flare)': flareExit('緑'),
  },
  // https://wikiwiki.jp/eft/STREETS%20OF%20TARKOV
  '5714dc692459777137212e12': {
    'pmc:Collapsed Crane': noExtraConditions,
    'pmc:Crash Site': noExtraConditions,
    'pmc:Damaged House': noExtraConditions,
    'pmc:Expo Checkpoint': noExtraConditions,
    'pmc:Sewer River': noExtraConditions,
    'pmc:Stylobate Building Elevator': noExtraConditions,
    'scav:Cardinal Apartment Complex Parking': noExtraConditions,
    'scav:Entrance to Catacombs': noExtraConditions,
    'scav:Klimov Shopping Mall Exfil': noExtraConditions,
    'scav:Near Kamchatskaya Arch': noExtraConditions,
    'scav:Sewer Manhole': noExtraConditions,
    'scav:Ventilation Shaft': noExtraConditions,
    "pmc:Smugglers' Basement": hiddenExit('コードワード「Onyx」のメモ'),
    'pmc:Courtyard': greenSmokeExit(),
  },
  // https://wikiwiki.jp/eft/THE%20LAB
  '5b0fc42d86f7744a585f9105': {
    'pmc:Hangar Gate': uncertainExit('2階B24の操作盤でゲートを開ける'),
    'pmc:Parking Gate': uncertainExit('2階Y21の操作盤でゲートを開ける'),
    'pmc:Sewage Conduit': ['地下B1の操作盤で排水し、排水完了を待つ'],
    'pmc:Ventilation Shaft': noBackpack,
    'shared:Cargo Elevator': ['地下G1の電源パネルを操作'],
    'shared:Medical Block Elevator': ['地下G6の電源パネルを操作'],
    'shared:Main Elevator': ['R4付近の電源パネルを操作'],
  },
  // https://wikiwiki.jp/eft/GROUND%20ZERO
  // https://wikiwiki.jp/eft/Note%20with%20code%20word%20Adaptation
  '653e6760052c01c1c805532f': {
    'shared:Emercom Checkpoint': noExtraConditions,
    'shared:Nakatani Basement Stairs': noExtraConditions,
    'pmc:Tartowers Sales Office': hiddenExit('コードワード「Adaptation」のメモ'),
  },
  // https://wikiwiki.jp/eft/THE%20LABYRINTH#f7d7bc56
  '6733700029c367a3d40b02af': {
    'pmc:The Way Up': ['レイド開始から15分後に開放'],
    "pmc:Ariadne's Path": ['扉でAriadne symbol keyを1本消費すると一時的に開放'],
  },
};

// https://wikiwiki.jp/eft/車両脱出
const randomVehicleMaps = new Set([
  '56f40101d2720b2a4d8b45d6', // Customs
  '5704e3c2d2720bac5b8b4567', // Woods
  '5704e4dad2720bb55b8b4567', // Lighthouse
  '5714dbc024597771384a510d', // Interchange
  '5714dc692459777137212e12', // Streets of Tarkov
]);

/** Empty means verified to have no additional requirements; undefined means unverified. */
export function mapExitConditions(
  mapId: string,
  name: string,
  faction: string,
): readonly string[] | undefined {
  const local = localConditions[mapId]?.[`${faction}:${name}`];
  if (local) return local;
  if (/\(flare\)$/i.test(name)) return flareExit();
  if (isCooperativeExit(name)) return cooperativeExit;
  if (faction === 'pmc' && /\bV-Ex$/i.test(name)) {
    return vehicleExit(randomVehicleMaps.has(mapId));
  }
}
