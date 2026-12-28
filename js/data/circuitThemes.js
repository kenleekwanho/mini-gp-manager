// 24 條現實世界 F1 賽道獨立場景設定：專屬配色、維修樓風格、觀眾席配色、圍場設施與代表性 3D 地標
// 供 race2dRenderer.js 與賽前簡報使用，確保每一站都有獨一無二的真實地景與賽道氛圍

export const CIRCUIT_THEMES = {
  aus: {
    id: 'aus',
    biome: 'coastal',
    palette: {
      ground: '#4a8540',
      groundAlt: '#417737',
      runoff: '#9da7b3',
      asphalt: '#545b66',
      asphaltWet: '#324154',
      kerbA: '#ffbe0b',
      kerbB: '#16a34a',
      barrierPost: '#334155'
    },
    pitStyle: 'park_modern',
    pitLabel: 'ALBERT PARK PITS',
    standColors: ['#16a34a', '#facc15', '#ffffff', '#0284c7'],
    paddockLabel: 'MELBOURNE PADDOCK',
    billboards: ['MELBOURNE', 'ROLEX', 'PIRELLI', 'AUS GP'],
    fillerType: 'aus_park',
    landmarks: [
      { kind: 'lake_basin', label: '阿爾伯特公園湖', frac: 0.48, side: -1, dist: 165, size: 120 },
      { kind: 'yacht3d', label: '湖畔帆船', frac: 0.46, side: -1, dist: 175 },
      { kind: 'skyline_cluster', label: '墨爾本城市天際線', frac: 0.18, side: 1, dist: 185, accent: '#38bdf8' },
      { kind: 'grandstand', label: '阿爾伯特1號彎看台', frac: 0.08, side: -1, dist: 112 }
    ],
    landmarkTags: ['🌊 阿爾伯特湖', '🏙️ 墨爾本天際線', '🌳 公園臨時看台']
  },

  chn: {
    id: 'chn',
    biome: 'park',
    palette: {
      ground: '#4b7d3d',
      groundAlt: '#437136',
      runoff: '#a89f8d',
      asphalt: '#505762',
      asphaltWet: '#303e52',
      kerbA: '#dc2626',
      kerbB: '#f8fafc',
      barrierPost: '#475569'
    },
    pitStyle: 'shanghai_lotus',
    pitLabel: 'SHANGHAI INTL PITS',
    standColors: ['#ef4444', '#facc15', '#ffffff', '#38bdf8'],
    paddockLabel: 'JIANGNAN PADDOCK',
    billboards: ['SHANGHAI', 'LENOVO', 'PIRELLI', '上賽場'],
    fillerType: 'pine_park',
    landmarks: [
      { kind: 'shanghai_bridge', label: '空中蓮花跨道橋', frac: 0.02, side: 0, dist: 0 },
      { kind: 'lotus_canopy', label: '蓮花巨翼主看台', frac: 0.94, side: -1, dist: 125 },
      { kind: 'lake_basin', label: '江南水景園林池', frac: 0.32, side: 1, dist: 155, size: 95 },
      { kind: 'pagoda_pavilion', label: '圍場江南亭閣', frac: 0.65, side: -1, dist: 145 }
    ],
    landmarkTags: ['🌉 空中跨道蓮花橋', '🏟️ 巨翼主看台', '🏮 江南水景圍場']
  },

  jpn: {
    id: 'jpn',
    biome: 'park',
    palette: {
      ground: '#4e883c',
      groundAlt: '#457a34',
      runoff: '#c4ae86',
      asphalt: '#535a66',
      asphaltWet: '#304054',
      kerbA: '#e11d48',
      kerbB: '#ffffff',
      barrierPost: '#7c5333'
    },
    pitStyle: 'suzuka_classic',
    pitLabel: 'SUZUKA PIT BUILDING',
    standColors: ['#ef4444', '#ffffff', '#f472b6', '#38bdf8'],
    paddockLabel: 'SUZUKA PADDOCK',
    billboards: ['SUZUKA', 'HONDA', 'PIRELLI', '日本GP'],
    fillerType: 'sakura_park',
    landmarks: [
      { kind: 'ferris_wheel', label: '鈴鹿巨型摩天輪', frac: 0.84, side: -1, dist: 165, accent: '#f43f5e' },
      { kind: 'figure8_bridge', label: '8字交叉立體天橋', frac: 0.45, side: 1, dist: 118 },
      { kind: 'grandstand', label: 'S彎觀眾席', frac: 0.16, side: -1, dist: 115 },
      { kind: 'grandstand', label: '130R高速彎看台', frac: 0.78, side: 1, dist: 118 }
    ],
    landmarkTags: ['🎡 鈴鹿巨型摩天輪', '🌸 櫻花樹林', '🌉 8字立體天橋']
  },

  bhr: {
    id: 'bhr',
    biome: 'desert',
    palette: {
      ground: '#b88a55',
      groundAlt: '#ab7e4a',
      runoff: '#8a663d',
      asphalt: '#3e4450',
      asphaltWet: '#273446',
      kerbA: '#ef233c',
      kerbB: '#f8fafc',
      barrierPost: '#64748b'
    },
    pitStyle: 'desert_sail',
    pitLabel: 'SAKHIR PIT COMPLEX',
    standColors: ['#ef4444', '#ffffff', '#f59e0b', '#e2e8f0'],
    paddockLabel: 'SAKHIR OASIS PADDOCK',
    billboards: ['BAHRAIN', 'ARAMCO', 'GULF AIR', 'SAKHIR'],
    fillerType: 'desert_night',
    landmarks: [
      { kind: 'sakhir_tower', label: '薩基爾飛碟VIP塔', frac: 0.08, side: 1, dist: 150 },
      { kind: 'tent_grandstand', label: '沙漠白帆帳篷主看台', frac: 0.94, side: -1, dist: 118 },
      { kind: 'tent_grandstand', label: '1號彎帳篷看台', frac: 0.14, side: -1, dist: 120 },
      { kind: 'palm_oasis', label: '賽道棕櫚綠洲', frac: 0.56, side: 1, dist: 145 }
    ],
    landmarkTags: ['🛸 薩基爾飛碟VIP塔', '⛺ 白色帳篷看台', '💡 沙漠夜戰燈塔']
  },

  sau: {
    id: 'sau',
    biome: 'night',
    palette: {
      ground: '#131d2e',
      groundAlt: '#0e1624',
      runoff: '#1e2c42',
      asphalt: '#36404e',
      asphaltWet: '#223144',
      kerbA: '#10b981',
      kerbB: '#ffffff',
      barrierPost: '#334155'
    },
    pitStyle: 'neon_modern',
    pitLabel: 'JEDDAH CORNICHE PITS',
    standColors: ['#10b981', '#00e5ff', '#ffffff', '#f59e0b'],
    paddockLabel: 'RED SEA PADDOCK',
    billboards: ['JEDDAH', 'ARAMCO', 'STC', 'RED SEA'],
    fillerType: 'night_coastal',
    landmarks: [
      { kind: 'lake_basin', label: '紅海濱海夜港', frac: 0.36, side: 1, dist: 160, size: 115, night: true },
      { kind: 'yacht3d', label: '吉達碼頭遊艇', frac: 0.38, side: 1, dist: 165 },
      { kind: 'neon_arch', label: '濱海光帶飛拱', frac: 0.65, side: -1, dist: 120, color: '#10b981' },
      { kind: 'skyline_cluster', label: '吉達摩天高樓', frac: 0.80, side: -1, dist: 170, accent: '#10b981' }
    ],
    landmarkTags: ['🌊 紅海夜港碼頭', '🌃 霓虹光帶圍場', '💡 高速燈柱廊道']
  },

  mia: {
    id: 'mia',
    biome: 'coastal',
    palette: {
      ground: '#3c8578',
      groundAlt: '#33756a',
      runoff: '#2dd4bf',
      asphalt: '#4d5563',
      asphaltWet: '#2d3d52',
      kerbA: '#ec4899',
      kerbB: '#06b6d4',
      barrierPost: '#ec4899'
    },
    pitStyle: 'miami_pastel',
    pitLabel: 'MIAMI AUTODROME PITS',
    standColors: ['#ec4899', '#06b6d4', '#ffffff', '#fbbf24'],
    paddockLabel: 'HARD ROCK PADDOCK',
    billboards: ['MIAMI', 'CRYPTO', 'HARD ROCK', '305 GP'],
    fillerType: 'tropical_palms',
    landmarks: [
      { kind: 'hardrock_stadium', label: '硬石體育場巨頂', frac: 0.50, side: 1, dist: 170 },
      { kind: 'fake_marina', label: '邁阿密招牌假碼頭', frac: 0.25, side: -1, dist: 145 },
      { kind: 'beach_club', label: '邁阿密沙灘俱樂部', frac: 0.72, side: -1, dist: 135 },
      { kind: 'grandstand', label: '邁阿密霓虹看台', frac: 0.10, side: -1, dist: 115 }
    ],
    landmarkTags: ['🏟️ 硬石體育場', '🛥️ 招牌假碼頭遊艇', '🌴 粉青霓虹海灘俱樂部']
  },

  imo: {
    id: 'imo',
    biome: 'park',
    palette: {
      ground: '#53863b',
      groundAlt: '#487633',
      runoff: '#c9b186',
      asphalt: '#555c68',
      asphaltWet: '#324154',
      kerbA: '#16a34a',
      kerbB: '#dc2626',
      barrierPost: '#7c5333'
    },
    pitStyle: 'italian_brick',
    pitLabel: 'IMOLA ENZO FERRARI PITS',
    standColors: ['#dc2626', '#ef4444', '#ffffff', '#16a34a'],
    paddockLabel: 'EMILIA PADDOCK',
    billboards: ['IMOLA', 'PIRELLI', 'MADE IN ITALY', 'FERRARI'],
    fillerType: 'cypress_park',
    landmarks: [
      { kind: 'italian_tower', label: '伊莫拉歷史控制塔', frac: 0.06, side: 1, dist: 138 },
      { kind: 'tifosi_stand', label: '阿誇礦泉紅軍看台', frac: 0.56, side: -1, dist: 118 },
      { kind: 'tifosi_stand', label: '里瓦扎綠丘看台', frac: 0.82, side: 1, dist: 122 },
      { kind: 'lake_basin', label: '桑泰爾諾河畔', frac: 0.30, side: 1, dist: 165, size: 95 }
    ],
    landmarkTags: ['🏛️ 義式歷史紅磚塔', '🚩 Tifosi 紅海看台', '🌲 義大利柏樹河谷']
  },

  mon: {
    id: 'mon',
    biome: 'coastal',
    palette: {
      ground: '#1f7ba3',
      groundAlt: '#1a6c91',
      runoff: '#94a3b8',
      asphalt: '#535a66',
      asphaltWet: '#2f3e52',
      kerbA: '#dc2626',
      kerbB: '#ffffff',
      barrierPost: '#94a3b8'
    },
    pitStyle: 'monaco_harbor',
    pitLabel: 'MONACO PIT LANE',
    standColors: ['#dc2626', '#ffffff', '#fbbf24', '#38bdf8'],
    paddockLabel: 'PORT HERCULE PADDOCK',
    billboards: ['MONACO', 'TAG HEUER', 'ROLEX', 'ACM'],
    fillerType: 'monaco_harbor',
    landmarks: [
      { kind: 'monaco_casino', label: '蒙地卡羅大賭場圓頂', frac: 0.22, side: -1, dist: 155 },
      { kind: 'tunnel_portal', label: '摩納哥經典海濱隧道', frac: 0.44, side: 0, dist: 0 },
      { kind: 'harbor_yachts', label: '赫爾庫勒斯港超級遊艇', frac: 0.68, side: 1, dist: 145 },
      { kind: 'grandstand', label: '泳池連彎海港看台', frac: 0.78, side: -1, dist: 112 }
    ],
    landmarkTags: ['🏛️ 蒙地卡羅大賭場', '🚇 經典海濱隧道', '🛥️ 港灣超級遊艇群']
  },

  esp: {
    id: 'esp',
    biome: 'park',
    palette: {
      ground: '#7e9143',
      groundAlt: '#70823a',
      runoff: '#d1b583',
      asphalt: '#555c68',
      asphaltWet: '#324154',
      kerbA: '#dc2626',
      kerbB: '#facc15',
      barrierPost: '#78716c'
    },
    pitStyle: 'euro_modern',
    pitLabel: 'BARCELONA PITS',
    standColors: ['#dc2626', '#facc15', '#ffffff', '#2563eb'],
    paddockLabel: 'CATALUNYA PADDOCK',
    billboards: ['BARCELONA', 'ARAMCO', 'PIRELLI', 'CATALUNYA'],
    fillerType: 'mediterranean_park',
    landmarks: [
      { kind: 'scoring_tower', label: '加泰隆尼亞計時巨塔', frac: 0.07, side: 1, dist: 138, accent: '#facc15' },
      { kind: 'grandstand', label: '加泰隆尼亞紅黃看台', frac: 0.34, side: -1, dist: 116 },
      { kind: 'grandstand', label: '3號長右彎看台', frac: 0.16, side: 1, dist: 120 },
      { kind: 'grandstand', label: '最後彎大看台', frac: 0.88, side: -1, dist: 118 }
    ],
    landmarkTags: ['🗼 加泰隆尼亞計時塔', '🏟️ 紅黃連綿看台', '🌲 地中海松林圍場']
  },

  can: {
    id: 'can',
    biome: 'coastal',
    palette: {
      ground: '#478246',
      groundAlt: '#3f743e',
      runoff: '#94a3b8',
      asphalt: '#525864',
      asphaltWet: '#2f3f52',
      kerbA: '#dc2626',
      kerbB: '#ffffff',
      barrierPost: '#dc2626'
    },
    pitStyle: 'park_modern',
    pitLabel: 'MONTREAL PIT LANE',
    standColors: ['#dc2626', '#ffffff', '#f97316', '#38bdf8'],
    paddockLabel: 'ILE NOTRE-DAME PADDOCK',
    billboards: ['MONTREAL', 'QUEBEC', 'PIRELLI', 'CANADA GP'],
    fillerType: 'maple_park',
    landmarks: [
      { kind: 'biosphere_dome', label: '蒙特婁生態圓頂', frac: 0.28, side: -1, dist: 165 },
      { kind: 'wall_champions', label: '冠軍之牆地標', frac: 0.94, side: 1, dist: 72 },
      { kind: 'lake_basin', label: '聖母島奧運賽艇湖', frac: 0.54, side: 1, dist: 165, size: 120 },
      { kind: 'grandstand', label: '髮夾彎觀眾席', frac: 0.62, side: -1, dist: 118 }
    ],
    landmarkTags: ['🌐 蒙特婁生態圓頂', '🧱 冠軍之牆標語', '🍁 楓葉島湖賽艇道']
  },

  aut: {
    id: 'aut',
    biome: 'park',
    palette: {
      ground: '#438334',
      groundAlt: '#3b752d',
      runoff: '#b9a67c',
      asphalt: '#545b66',
      asphaltWet: '#304054',
      kerbA: '#ef4444',
      kerbB: '#ffffff',
      barrierPost: '#ef4444'
    },
    pitStyle: 'austria_wing',
    pitLabel: 'RED BULL RING PITS',
    standColors: ['#ff6b00', '#ef4444', '#ffffff', '#facc15'],
    paddockLabel: 'SPIELBERG WING PADDOCK',
    billboards: ['RED BULL', 'SPIELBERG', 'PIRELLI', 'AUSTRIA'],
    fillerType: 'alpine_pines',
    landmarks: [
      { kind: 'redbull_statue', label: '紅牛巨型公牛雕像', frac: 0.45, side: 1, dist: 145 },
      { kind: 'alpine_peaks', label: '阿爾卑斯雪頂山脈', frac: 0.22, side: -1, dist: 195 },
      { kind: 'orange_stand', label: '施泰爾馬克橘海看台', frac: 0.68, side: -1, dist: 118 },
      { kind: 'grandstand', label: '1號上坡彎大看台', frac: 0.10, side: 1, dist: 118 }
    ],
    landmarkTags: ['🐂 巨型紅牛雕像', '🏔️ 阿爾卑斯山脈', '🧡 橘海觀眾席與飛翼樓']
  },

  gbr: {
    id: 'gbr',
    biome: 'park',
    palette: {
      ground: '#4a853a',
      groundAlt: '#417632',
      runoff: '#9da7b3',
      asphalt: '#525964',
      asphaltWet: '#2d3d52',
      kerbA: '#111827',
      kerbB: '#f8fafc',
      barrierPost: '#1d4ed8'
    },
    pitStyle: 'silverstone_wing',
    pitLabel: 'SILVERSTONE WING',
    standColors: ['#1d4ed8', '#dc2626', '#ffffff', '#38bdf8'],
    paddockLabel: 'SILVERSTONE PADDOCK',
    billboards: ['SILVERSTONE', 'BRDC', 'PIRELLI', 'BRITISH GP'],
    fillerType: 'pine_park',
    landmarks: [
      { kind: 'airfield_hangar', label: '銀石經典機場機庫', frac: 0.34, side: -1, dist: 155 },
      { kind: 'grandstand', label: '科布斯高速彎看台', frac: 0.56, side: 1, dist: 118 },
      { kind: 'grandstand', label: '瑪格茨連彎觀眾席', frac: 0.68, side: -1, dist: 118 },
      { kind: 'scoring_tower', label: 'BRDC 經典控制塔', frac: 0.14, side: 1, dist: 135, accent: '#38bdf8' }
    ],
    landmarkTags: ['🦅 銀石飛翼維修樓', '✈️ 經典機場機庫', '🇬🇧 米字旗高速彎看台']
  },

  bel: {
    id: 'bel',
    biome: 'park',
    palette: {
      ground: '#356b2e',
      groundAlt: '#2e5e28',
      runoff: '#b39e7a',
      asphalt: '#4d5460',
      asphaltWet: '#29384a',
      kerbA: '#dc2626',
      kerbB: '#facc15',
      barrierPost: '#dc2626'
    },
    pitStyle: 'spa_endurance',
    pitLabel: 'SPA-FRANCORCHAMPS',
    standColors: ['#dc2626', '#facc15', '#111827', '#ffffff'],
    paddockLabel: 'ARDENNES PADDOCK',
    billboards: ['SPA F1', 'EAU ROUGE', 'PIRELLI', 'BELGIUM'],
    fillerType: 'ardennes_forest',
    landmarks: [
      { kind: 'eau_rouge_stand', label: '歐魯茲經典紅頂看台', frac: 0.12, side: -1, dist: 118 },
      { kind: 'italian_tower', label: '阿登歷史計時石塔', frac: 0.05, side: 1, dist: 138 },
      { kind: 'grandstand', label: '巴士站減速彎看台', frac: 0.90, side: 1, dist: 118 },
      { kind: 'alpine_peaks', label: '阿登森林高丘', frac: 0.52, side: -1, dist: 185 }
    ],
    landmarkTags: ['🌲 阿登濃密森林', '🏟️ 歐魯茲經典看台', '🏰 歷史石塔圍場']
  },

  hun: {
    id: 'hun',
    biome: 'park',
    palette: {
      ground: '#6f8d3d',
      groundAlt: '#637f36',
      runoff: '#c7ae80',
      asphalt: '#555c68',
      asphaltWet: '#324154',
      kerbA: '#dc2626',
      kerbB: '#16a34a',
      barrierPost: '#16a34a'
    },
    pitStyle: 'euro_modern',
    pitLabel: 'HUNGARORING PITS',
    standColors: ['#dc2626', '#ffffff', '#16a34a', '#facc15'],
    paddockLabel: 'BUDAPEST PADDOCK',
    billboards: ['HUNGARY', 'BUDAPEST', 'PIRELLI', 'MAGYAR'],
    fillerType: 'pine_park',
    landmarks: [
      { kind: 'scoring_tower', label: '亨格羅寧階梯控制塔', frac: 0.07, side: 1, dist: 135, accent: '#22c55e' },
      { kind: 'grandstand', label: '碗狀山谷紅白綠看台', frac: 0.24, side: -1, dist: 118 },
      { kind: 'grandstand', label: '最後髮夾彎看台', frac: 0.86, side: 1, dist: 118 },
      { kind: 'tent_grandstand', label: '山坡遮陽篷觀眾區', frac: 0.58, side: -1, dist: 125 }
    ],
    landmarkTags: ['🏟️ 碗狀山谷三色看台', '🗼 階梯式控制塔', '⛱️ 山坡遮陽觀眾席']
  },

  ned: {
    id: 'ned',
    biome: 'desert',
    palette: {
      ground: '#c7aa78',
      groundAlt: '#ba9d6b',
      runoff: '#a58c63',
      asphalt: '#525864',
      asphaltWet: '#303f52',
      kerbA: '#ff6b00',
      kerbB: '#ffffff',
      barrierPost: '#ff6b00'
    },
    pitStyle: 'dutch_coastal',
    pitLabel: 'ZANDVOORT PIT LANE',
    standColors: ['#ff6b00', '#fb923c', '#ffffff', '#2563eb'],
    paddockLabel: 'NORTH SEA PADDOCK',
    billboards: ['ZANDVOORT', 'HEINEKEN', 'DUTCH GP', 'ORANJE'],
    fillerType: 'coastal_dunes',
    landmarks: [
      { kind: 'dutch_windmill', label: '荷蘭經典旋轉風車', frac: 0.36, side: -1, dist: 155 },
      { kind: 'orange_stand', label: '塔贊彎橘海大看台', frac: 0.10, side: -1, dist: 116 },
      { kind: 'orange_stand', label: '海濱沙丘橘軍觀眾席', frac: 0.66, side: 1, dist: 120 },
      { kind: 'lake_basin', label: '北海海岸浪潮', frac: 0.80, side: -1, dist: 175, size: 125 }
    ],
    landmarkTags: ['🌬️ 荷蘭經典風車', '🧡 狂熱橘海大看台', '🏖️ 北海金色沙丘']
  },

  ita: {
    id: 'ita',
    biome: 'park',
    palette: {
      ground: '#427b35',
      groundAlt: '#396d2d',
      runoff: '#c7b084',
      asphalt: '#525964',
      asphaltWet: '#303f52',
      kerbA: '#16a34a',
      kerbB: '#dc2626',
      barrierPost: '#dc2626'
    },
    pitStyle: 'italian_brick',
    pitLabel: 'AUTODROMO DI MONZA',
    standColors: ['#dc2626', '#ef4444', '#16a34a', '#ffffff'],
    paddockLabel: 'PARCO DI MONZA PADDOCK',
    billboards: ['MONZA', 'PIRELLI', 'TEMPLE OF SPEED', 'TIFOSI'],
    fillerType: 'cypress_park',
    landmarks: [
      { kind: 'tifosi_stand', label: '帕拉波利卡紅海大看台', frac: 0.88, side: -1, dist: 118 },
      { kind: 'tifosi_stand', label: '阿斯卡里連彎看台', frac: 0.64, side: 1, dist: 118 },
      { kind: 'monza_banking', label: '百年舊橢圓傾角高牆遺址', frac: 0.36, side: -1, dist: 150 },
      { kind: 'italian_tower', label: '蒙札百年紀念塔', frac: 0.08, side: 1, dist: 138 }
    ],
    landmarkTags: ['🚩 Tifosi 紅海神殿看台', '🏟️ 百年舊橢圓傾角遺址', '🌲 皇家公園濃密林海']
  },

  aze: {
    id: 'aze',
    biome: 'coastal',
    palette: {
      ground: '#2b6b84',
      groundAlt: '#245d74',
      runoff: '#94a3b8',
      asphalt: '#505763',
      asphaltWet: '#2e3e52',
      kerbA: '#06b6d4',
      kerbB: '#ef4444',
      barrierPost: '#cbd5e1'
    },
    pitStyle: 'euro_modern',
    pitLabel: 'BAKU CITY PITS',
    standColors: ['#06b6d4', '#ef4444', '#22c55e', '#ffffff'],
    paddockLabel: 'CASPIAN PADDOCK',
    billboards: ['BAKU', 'AZERBAIJAN', 'SOCAR', 'PIRELLI'],
    fillerType: 'baku_city',
    landmarks: [
      { kind: 'flame_towers', label: '巴庫三座火焰塔', frac: 0.25, side: -1, dist: 175 },
      { kind: 'baku_castle', label: '巴庫中世紀舊城城堡', frac: 0.56, side: 1, dist: 122 },
      { kind: 'grandstand', label: '自由廣場大看台', frac: 0.90, side: -1, dist: 115 },
      { kind: 'skyline_cluster', label: '裡海濱海大樓', frac: 0.78, side: 1, dist: 165, accent: '#38bdf8' }
    ],
    landmarkTags: ['🔥 巴庫三座火焰塔', '🏰 中世紀城堡窄巷', '🌊 裡海濱海林蔭大道']
  },

  sgp: {
    id: 'sgp',
    biome: 'night',
    palette: {
      ground: '#121b2c',
      groundAlt: '#0d1524',
      runoff: '#223149',
      asphalt: '#363f4e',
      asphaltWet: '#213042',
      kerbA: '#ff1e56',
      kerbB: '#00e5ff',
      barrierPost: '#00e5ff'
    },
    pitStyle: 'neon_modern',
    pitLabel: 'MARINA BAY PITS',
    standColors: ['#ff1e56', '#00e5ff', '#facc15', '#ffffff'],
    paddockLabel: 'SINGAPORE NIGHT PADDOCK',
    billboards: ['SINGAPORE', 'SIA', 'MARINA BAY', 'NIGHT GP'],
    fillerType: 'night_coastal',
    landmarks: [
      { kind: 'ferris_wheel', label: '新加坡摩天觀景輪', frac: 0.92, side: 1, dist: 165, accent: '#00e5ff' },
      { kind: 'marina_sands', label: '濱海灣金沙空中花園酒店', frac: 0.44, side: -1, dist: 175 },
      { kind: 'lake_basin', label: '濱海灣夜光港灣', frac: 0.54, side: -1, dist: 155, size: 115, night: true },
      { kind: 'grandstand', label: '濱海灣夜間看台', frac: 0.74, side: 1, dist: 116 }
    ],
    landmarkTags: ['🎡 新加坡摩天輪', '🚢 濱海灣金沙酒店', '🌃 夜間璀璨海灣燈光']
  },

  usa: {
    id: 'usa',
    biome: 'park',
    palette: {
      ground: '#7d8a45',
      groundAlt: '#707d3d',
      runoff: '#dc2626',
      asphalt: '#535a66',
      asphaltWet: '#303f52',
      kerbA: '#1d4ed8',
      kerbB: '#ffffff',
      barrierPost: '#dc2626'
    },
    pitStyle: 'cota_red',
    pitLabel: 'COTA AUSTIN PITS',
    standColors: ['#dc2626', '#1d4ed8', '#ffffff', '#facc15'],
    paddockLabel: 'TEXAS PADDOCK',
    billboards: ['AUSTIN', 'COTA', 'USA GP', 'PIRELLI'],
    fillerType: 'mediterranean_park',
    landmarks: [
      { kind: 'cota_tower', label: 'COTA 紅翼觀景高塔', frac: 0.62, side: 1, dist: 145 },
      { kind: 'grandstand', label: '1號上坡星條旗看台', frac: 0.08, side: -1, dist: 116 },
      { kind: 'grandstand', label: '15號體育場看台', frac: 0.74, side: -1, dist: 120 },
      { kind: 'tent_grandstand', label: '德州草坡音樂區', frac: 0.34, side: 1, dist: 135 }
    ],
    landmarkTags: ['🗼 COTA紅翼觀景塔', '🇺🇸 紅白藍星條旗看台', '🤠 德州坡頂圍場']
  },

  mex: {
    id: 'mex',
    biome: 'park',
    palette: {
      ground: '#5d8442',
      groundAlt: '#527539',
      runoff: '#a89a84',
      asphalt: '#535a66',
      asphaltWet: '#303f52',
      kerbA: '#16a34a',
      kerbB: '#dc2626',
      barrierPost: '#16a34a'
    },
    pitStyle: 'fiesta_modern',
    pitLabel: 'MEXICO CITY PITS',
    standColors: ['#16a34a', '#f59e0b', '#ec4899', '#dc2626'],
    paddockLabel: 'CDMX FIESTA PADDOCK',
    billboards: ['MEXICO', 'CDMX', 'TELCEL', 'FIESTA GP'],
    fillerType: 'tropical_palms',
    landmarks: [
      { kind: 'foro_sol', label: 'Foro Sol 棒球體育場雙看台', frac: 0.82, side: -1, dist: 115 },
      { kind: 'foro_sol', label: 'Foro Sol 南側環形看台', frac: 0.84, side: 1, dist: 115 },
      { kind: 'fiesta_arch', label: '亡靈節彩色慶典拱門', frac: 0.45, side: -1, dist: 125 },
      { kind: 'grandstand', label: '1號彎綠白紅看台', frac: 0.14, side: 1, dist: 118 }
    ],
    landmarkTags: ['🏟️ Foro Sol 體育場看台', '🎊 墨西哥慶典彩旗', '🏔️ 高原綠樹圍場']
  },

  bra: {
    id: 'bra',
    biome: 'park',
    palette: {
      ground: '#43843c',
      groundAlt: '#3b7534',
      runoff: '#b3a17f',
      asphalt: '#505762',
      asphaltWet: '#2b3b4e',
      kerbA: '#16a34a',
      kerbB: '#facc15',
      barrierPost: '#facc15'
    },
    pitStyle: 'brazil_classic',
    pitLabel: 'INTERLAGOS PITS',
    standColors: ['#16a34a', '#facc15', '#2563eb', '#ffffff'],
    paddockLabel: 'SAO PAULO PADDOCK',
    billboards: ['INTERLAGOS', 'SAO PAULO', 'SENNA S', 'BRASIL'],
    fillerType: 'tropical_palms',
    landmarks: [
      { kind: 'grandstand', label: '塞納S彎綠黃大看台', frac: 0.10, side: -1, dist: 115 },
      { kind: 'skyline_cluster', label: '聖保羅山丘高樓群', frac: 0.36, side: -1, dist: 175, accent: '#facc15' },
      { kind: 'lake_basin', label: '英特拉格斯雙湖水景', frac: 0.60, side: 1, dist: 160, size: 105 },
      { kind: 'grandstand', label: '主直道森巴狂熱看台', frac: 0.90, side: -1, dist: 116 }
    ],
    landmarkTags: ['🇧🇷 綠黃藍森巴大看台', '🏙️ 聖保羅山丘天際線', '🌊 雙湖賽道圍場']
  },

  lvg: {
    id: 'lvg',
    biome: 'night',
    palette: {
      ground: '#121524',
      groundAlt: '#0d101c',
      runoff: '#262b40',
      asphalt: '#333b4a',
      asphaltWet: '#202b3d',
      kerbA: '#f43f5e',
      kerbB: '#fbbf24',
      barrierPost: '#f43f5e'
    },
    pitStyle: 'vegas_plaza',
    pitLabel: 'F1 VEGAS PLAZA PITS',
    standColors: ['#f43f5e', '#fbbf24', '#a855f7', '#00e5ff'],
    paddockLabel: 'LAS VEGAS STRIP PADDOCK',
    billboards: ['LAS VEGAS', 'THE STRIP', 'HEINEKEN', 'MGM'],
    fillerType: 'vegas_night',
    landmarks: [
      { kind: 'vegas_sphere', label: '巨型發光 LED 球體劇場', frac: 0.24, side: 1, dist: 145 },
      { kind: 'vegas_eiffel', label: '巴黎酒店微縮霓虹鐵塔', frac: 0.64, side: -1, dist: 155 },
      { kind: 'bellagio_fountain', label: '貝拉吉歐璀璨音樂噴泉', frac: 0.72, side: 1, dist: 145 },
      { kind: 'skyline_cluster', label: '賭城大道奢華霓虹酒店', frac: 0.48, side: -1, dist: 175, accent: '#f43f5e' }
    ],
    landmarkTags: ['🔮 巨型發光球體劇場', '🗼 巴黎酒店霓虹鐵塔', '⛲ 貝拉吉歐音樂噴泉']
  },

  qat: {
    id: 'qat',
    biome: 'desert',
    palette: {
      ground: '#9e784f',
      groundAlt: '#906c45',
      runoff: '#73583a',
      asphalt: '#3b424f',
      asphaltWet: '#243244',
      kerbA: '#991b1b',
      kerbB: '#f8fafc',
      barrierPost: '#991b1b'
    },
    pitStyle: 'lusail_wave',
    pitLabel: 'LUSAIL INTL PITS',
    standColors: ['#991b1b', '#f8fafc', '#fbbf24', '#38bdf8'],
    paddockLabel: 'LUSAIL PADDOCK',
    billboards: ['QATAR AIR', 'LUSAIL', 'PIRELLI', 'DOHA GP'],
    fillerType: 'desert_night',
    landmarks: [
      { kind: 'lusail_arch', label: '盧塞爾流線幾何拱塔', frac: 0.12, side: 1, dist: 145 },
      { kind: 'tent_grandstand', label: '盧塞爾波浪夜戰看台', frac: 0.92, side: -1, dist: 118 },
      { kind: 'grandstand', label: '三連右彎觀眾席', frac: 0.62, side: -1, dist: 120 },
      { kind: 'palm_oasis', label: '杜哈沙漠燈光綠洲', frac: 0.38, side: 1, dist: 145 }
    ],
    landmarkTags: ['🌙 盧塞爾流線拱塔', '💡 密集夜戰照明燈陣', '🏜️ 沙漠未來感圍場']
  },

  abu: {
    id: 'abu',
    biome: 'desert',
    palette: {
      ground: '#b89464',
      groundAlt: '#aa8758',
      runoff: '#0284c7',
      asphalt: '#454d5b',
      asphaltWet: '#2a3a4e',
      kerbA: '#0ea5e9',
      kerbB: '#ffffff',
      barrierPost: '#0ea5e9'
    },
    pitStyle: 'yas_marina',
    pitLabel: 'YAS MARINA PITS',
    standColors: ['#0ea5e9', '#ffffff', '#f59e0b', '#ec4899'],
    paddockLabel: 'YAS ISLAND PADDOCK',
    billboards: ['YAS MARINA', 'ETIHAD', 'ABU DHABI', 'FINALE'],
    fillerType: 'abu_marina',
    landmarks: [
      { kind: 'w_hotel_arch', label: '跨賽道變色LED W飯店', frac: 0.72, side: 0, dist: 0 },
      { kind: 'harbor_yachts', label: '亞斯碼頭豪華遊艇灣', frac: 0.78, side: 1, dist: 150 },
      { kind: 'ferrari_world', label: '法拉利世界巨型紅頂', frac: 0.28, side: -1, dist: 175 },
      { kind: 'tent_grandstand', label: '亞斯碼頭海灣看台', frac: 0.14, side: -1, dist: 118 }
    ],
    landmarkTags: ['🏨 變色LED W飯店拱橋', '🛥️ 亞斯碼頭藍海遊艇', '🔺 法拉利世界紅頂']
  }
};

export function getCircuitTheme(circuitId) {
  return CIRCUIT_THEMES[circuitId] || CIRCUIT_THEMES.gbr;
}
