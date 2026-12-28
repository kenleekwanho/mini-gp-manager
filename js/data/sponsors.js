// 贊助商合約系統（提供簽約金、每站固定贊助與達標獎金）

export const SPONSORS_POOL = [
  {
    id: 'sp_pixel',
    name: 'PixelCloud 雲端科技',
    tier: '穩健新創',
    badge: '☁️',
    color: '#00e5ff',
    minRep: 0,
    signBonus: 3.5,
    perRace: 1.4,
    goalType: 'finish_both',
    goalDesc: '本站雙車順利完賽',
    goalBonus: 0.8
  },
  {
    id: 'sp_nitro',
    name: 'NitroFizz 能量飲',
    tier: '進取品牌',
    badge: '⚡',
    color: '#ffd43b',
    minRep: 0,
    signBonus: 4.5,
    perRace: 1.8,
    goalType: 'top_12',
    goalDesc: '任一車手完賽前 12 名',
    goalBonus: 1.3
  },
  {
    id: 'sp_apex',
    name: 'ApexWatch 瑞士精密錶',
    tier: '中游菁英',
    badge: '⌚',
    color: '#22e584',
    minRep: 45,
    signBonus: 6.0,
    perRace: 2.3,
    goalType: 'points',
    goalDesc: '任一車手進入前 10 拿分',
    goalBonus: 1.9
  },
  {
    id: 'sp_quantum',
    name: 'QuantumAI 量子運算',
    tier: '一線豪門',
    badge: '🧠',
    color: '#c084fc',
    minRep: 68,
    signBonus: 9.0,
    perRace: 3.2,
    goalType: 'top_6',
    goalDesc: '任一車手完賽前 6 名',
    goalBonus: 2.8
  },
  {
    id: 'sp_hyper',
    name: 'HyperOil 全球能源',
    tier: '冠軍冠名',
    badge: '🏆',
    color: '#ff1e3c',
    minRep: 82,
    signBonus: 12.0,
    perRace: 4.4,
    goalType: 'podium',
    goalDesc: '任一車手登上頒獎台（前 3）',
    goalBonus: 4.2
  }
];

export const FACILITIES_DATA = [
  {
    id: 'windTunnel',
    name: '風洞實驗室',
    icon: '🌪️',
    maxLevel: 5,
    baseCost: 4.5,
    desc: '提升所有部件研發屬性漲幅（每級 +12%）'
  },
  {
    id: 'pitGym',
    name: '換胎訓練中心',
    icon: '🔧',
    maxLevel: 5,
    baseCost: 3.5,
    desc: '縮短進站換胎時間（每級 -0.14秒）並降低失誤率'
  },
  {
    id: 'simulator',
    name: '駕駛模擬器',
    icon: '🎮',
    maxLevel: 5,
    baseCost: 4.0,
    desc: '提升車手賽後成長經驗與排位賽單圈穩定度'
  }
];
