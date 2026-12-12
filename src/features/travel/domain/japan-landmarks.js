const creativeCommons = 'https://creativecommons.org/'
const commons = 'https://commons.wikimedia.org/wiki/File:'
export const japanLandmarks = [
  ['tokyo-tower', '東京タワー', 'Zengame', 'Tokyotower_2017-09_(37017675330).jpg', 'licenses/by/2.0/'],
  ['fushimi-inari', '伏見稲荷大社', 'DimiTalen', 'Romon_at_dusk,_view_from_inside,_Fushimi_Inari-taisha,_Kyoto,_2016.jpg', 'publicdomain/zero/1.0/'],
  ['mount-fuji', '富士山', 'Moyan Brenn', 'Lake_Kawaguchiko_and_Mount_Fuji_at_sunset_during_the_Momijigari_period.jpg', 'licenses/by/2.0/'],
  ['kaminarimon', '浅草 雷門', 'Stephen Kelly Photography', 'Kaminari-mon_Gate,_Sens%C5%8D-ji_Temple,_Asakusa_(53416860453).jpg', 'licenses/by/2.0/'],
  ['itsukushima-torii', '厳島神社 大鳥居', 'Jakub Hałun', 'Itsukushima-jinja_torii_at_sunset,_Miyajima,_Japan,_20240816_1808_4128.jpg', 'licenses/by/4.0/'],
].map(([id, title, author, source, license]) => ({
  id, title, author, source: commons + source, license: creativeCommons + license,
  licenseName: license.startsWith('publicdomain') ? 'CC0 1.0' : 'CC BY ' + license.split('/')[2],
}))
