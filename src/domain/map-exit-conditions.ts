export const uncertainExitCondition = '不確定脱出';

const cliffGear = ['Red Rebel・パラコードが必要', 'ボディアーマーを外す'];
const factoryKey = ['非常口の扉を開錠（Factory emergency exit key）'];
const hiddenVoron = ['隠し脱出', 'コードワード「Voron」のメモを渡す'];

// Requirements that are not represented by the location feed. Keys include the faction
// because identical names can have different requirements on the same map.
const localConditions: Record<string, Record<string, readonly string[]>> = {
  // https://wikiwiki.jp/eft/FACTORY
  '55f2d3fd4bdc2d5f408b4567': {
    'pmc:Cellars': factoryKey,
    'pmc:Med Tent Gate': factoryKey,
  },
  // https://wikiwiki.jp/eft/CUSTOMS
  '56f40101d2720b2a4d8b45d6': {
    'pmc:Dorms V-Ex': [uncertainExitCondition, '車両が停車中に運賃を支払う（基準 20,000 ₽）'],
    'pmc:Railroad Passage (Flare)': ['緑のフレア必須'],
    'pmc:Old Gas Station': [uncertainExitCondition, '現地で緑の煙が出ているとき'],
    'pmc:ZB-1013': ['Warehouse 4の電源を入れる', 'ZB-1013 keyで扉を開錠'],
    "pmc:Smugglers' Boat": hiddenVoron,
    "pmc:Smugglers' Bunker (ZB-1012)": hiddenVoron,
  },
  // https://wikiwiki.jp/eft/WOODS
  '5704e3c2d2720bac5b8b4567': {
    'pmc:ZB-014': [uncertainExitCondition, '現地で緑の煙が出ているとき', 'ZB-014 keyで扉を開錠'],
    'pmc:ZB-016': [uncertainExitCondition, '現地で緑の煙が出ているとき'],
  },
  // https://wikiwiki.jp/eft/LIGHTHOUSE
  '5704e4dad2720bb55b8b4567': {
    'pmc:Mountain Pass': cliffGear,
    'pmc:Armored Train': ['停車中に乗車し、発車まで待つ'],
    'scav:Armored Train': ['停車中に乗車し、発車まで待つ'],
  },
  // https://wikiwiki.jp/eft/SHORELINE
  '5704e554d2720bac5b8b456e': {
    "pmc:Climber's Trail": cliffGear,
  },
  // https://wikiwiki.jp/eft/RESERVE and https://wikiwiki.jp/eft/:共通の脱出地点
  '5704e5fad2720bc05b8b4567': {
    'pmc:Cliff Descent': cliffGear,
    'pmc:Sewer Manhole': ['バックパックを外す'],
    'scav:Sewer Manhole': ['バックパックを外す'],
    'pmc:D-2': ['地下の電源を入れる', '脱出地点の扉を操作'],
    'pmc:Bunker Hermetic Door': ['地上のスイッチを入れ、警報が鳴っている間に脱出'],
    'pmc:Armored Train': ['停車中に乗車し、発車まで待つ'],
    'scav:Armored Train': ['停車中に乗車し、発車まで待つ'],
  },
  // https://wikiwiki.jp/eft/INTERCHANGE
  '5714dbc024597771384a510d': {
    'pmc:Saferoom Exfil': ['電源を入れる', 'Object 11SR keycardで開錠し、脱出地点の扉を閉める'],
    'pmc:Path to River (Flare)': ['緑のフレア必須'],
  },
  // https://wikiwiki.jp/eft/STREETS%20OF%20TARKOV
  '5714dc692459777137212e12': {
    'pmc:Courtyard': [uncertainExitCondition, '現地で緑の煙が出ているとき'],
  },
  // https://wikiwiki.jp/eft/THE%20LAB
  '5b0fc42d86f7744a585f9105': {
    'pmc:Medical Block Elevator': ['地下G6の電源パネルを操作'],
    'pmc:Main Elevator': ['R4付近の電源パネルを操作'],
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

export function mapExitConditions(mapId: string, name: string, faction: string): readonly string[] {
  const local = localConditions[mapId]?.[`${faction}:${name}`];
  if (local) return local;
  if (/\(flare\)$/i.test(name)) return ['フレア必須'];
  if (/\(co-op\)$/i.test(name)) return ['PMCとプレイヤーSCAVが一緒に脱出'];
  if (faction === 'pmc' && /\bV-Ex$/i.test(name)) {
    const fee = '車両が停車中に運賃を支払う';
    return randomVehicleMaps.has(mapId) ? [uncertainExitCondition, fee] : [fee];
  }
  return [];
}
