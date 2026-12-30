// 4 大部門工程師市場（動力、空力、底盤、策略與換胎）
// rating: 60-98, stars: 1-5, salary: $M/季, signFee: $M 簽約金

export const ENGINEER_ROLES = [
  { id: 'engine', name: '動力總監', icon: '⚡', desc: '加速引擎研發、提高直線馬力升級幅度與折扣' },
  { id: 'aero', name: '空力首席', icon: '🌬️', desc: '強化空氣動力研發、高速彎下壓力突破率提升' },
  { id: 'chassis', name: '底盤主管', icon: '🔩', desc: '強化車身結構、低速彎抓地與懸掛保胎調校' },
  { id: 'strategy', name: '策略與換胎主管', icon: '⏱️', desc: '縮短進站換胎秒數，並大幅提升正賽「🤖自動」模式對天氣、安全車、Undercut 與防車陣的臨場決策能力' }
];

export const ENGINEERS_POOL = [
  // Engine
  { id: 'eng_e1', role: 'engine', name: '小林健一', stars: 2, rating: 68, salary: 1.0, signFee: 0.6, specialty: '耐用度調校', color: '#ff6b00' },
  { id: 'eng_e2', role: 'engine', name: 'Marco Bellini', stars: 3, rating: 78, salary: 2.2, signFee: 1.8, specialty: '渦輪增壓專家', color: '#ef4444' },
  { id: 'eng_e3', role: 'engine', name: 'Andy Cowellson', stars: 4, rating: 88, salary: 4.0, signFee: 3.5, specialty: '混動 ERS 爆發', color: '#00d2be' },
  { id: 'eng_e4', role: 'engine', name: '高橋龍馬', stars: 5, rating: 96, salary: 6.2, signFee: 6.0, specialty: '極限動力總成', color: '#ffd43b' },

  // Aero
  { id: 'eng_a1', role: 'aero', name: 'Claire Moreau', stars: 2, rating: 67, salary: 1.0, signFee: 0.6, specialty: '前翼導流設計', color: '#0090ff' },
  { id: 'eng_a2', role: 'aero', name: 'Dan Fallowsby', stars: 3, rating: 79, salary: 2.4, signFee: 2.0, specialty: '底板地面效應', color: '#006f62' },
  { id: 'eng_a3', role: 'aero', name: 'Peter Prodromo', stars: 4, rating: 89, salary: 4.2, signFee: 3.8, specialty: '低阻高下壓力', color: '#ff8000' },
  { id: 'eng_a4', role: 'aero', name: 'Adrian Neweyson', stars: 5, rating: 98, salary: 7.0, signFee: 7.5, specialty: '空力傳奇鬼才', color: '#00e5ff' },

  // Chassis
  { id: 'eng_c1', role: 'chassis', name: 'Tomás Rivera', stars: 2, rating: 68, salary: 1.0, signFee: 0.6, specialty: '輕量化碳纖', color: '#94a3b8' },
  { id: 'eng_c2', role: 'chassis', name: 'James Keyworth', stars: 3, rating: 78, salary: 2.1, signFee: 1.7, specialty: '機械抓地懸掛', color: '#2563eb' },
  { id: 'eng_c3', role: 'chassis', name: 'Enrico Cardilo', stars: 4, rating: 87, salary: 3.8, signFee: 3.4, specialty: '極致平衡底盤', color: '#dc0000' },
  { id: 'eng_c4', role: 'chassis', name: 'James Allisong', stars: 5, rating: 95, salary: 6.0, signFee: 5.8, specialty: '冠軍底盤大師', color: '#22e584' },

  // Strategy & Pit Crew
  { id: 'eng_s1', role: 'strategy', name: '林志明', stars: 2, rating: 69, salary: 0.9, signFee: 0.5, specialty: '穩健兩停策略', color: '#38bdf8' },
  { id: 'eng_s2', role: 'strategy', name: 'Randy Singhson', stars: 3, rating: 79, salary: 2.0, signFee: 1.6, specialty: '快速換胎訓練', color: '#ff8000' },
  { id: 'eng_s3', role: 'strategy', name: 'Hannah Schmit', stars: 4, rating: 90, salary: 3.9, signFee: 3.6, specialty: 'Undercut 奇謀', color: '#ffd43b' },
  { id: 'eng_s4', role: 'strategy', name: 'Ross Brawnley', stars: 5, rating: 97, salary: 6.0, signFee: 6.2, specialty: '2.0秒神級進站', color: '#c084fc' }
];
