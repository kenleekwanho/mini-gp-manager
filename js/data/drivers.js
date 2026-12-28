// 真實 F1 現役車手 + 自由市場 / 新秀車手名單（含六維能力與專屬 Q 版大頭照特徵）
// 6維能力: pace(速度), tyreMgmt(保胎), racecraft(攻防), wetSkill(雨戰), consistency(穩定), starts(反應)

export const DRIVERS_DATA = [
  // McLaren
  {
    id: 'nor', code: 'NOR', name: 'Lando Norris', zhName: '諾里斯', number: 4, teamId: 'mclaren',
    age: 26, salary: 14.5, buyout: 16.0, pace: 93, tyreMgmt: 89, racecraft: 88, wetSkill: 90, consistency: 88, starts: 84, growth: 2,
    helmet: { primary: '#D9FF00', secondary: '#111827', visor: '#00E5FF' },
    look: { skin: '#f9d5b8', hair: '#5a3b22', hairStyle: 'curly', facialHair: 'none', expr: 'grin', suit: '#FF8000' }
  },
  {
    id: 'pia', code: 'PIA', name: 'Oscar Piastri', zhName: '皮亞斯特里', number: 81, teamId: 'mclaren',
    age: 25, salary: 9.5, buyout: 12.5, pace: 90, tyreMgmt: 88, racecraft: 90, wetSkill: 85, consistency: 91, starts: 89, growth: 3,
    helmet: { primary: '#FF8000', secondary: '#1E3A8A', visor: '#FFD43B' },
    look: { skin: '#f7d1b5', hair: '#4a3220', hairStyle: 'parted', facialHair: 'none', expr: 'calm', suit: '#FF8000' }
  },
  // Ferrari
  {
    id: 'lec', code: 'LEC', name: 'Charles Leclerc', zhName: '勒克萊爾', number: 16, teamId: 'ferrari',
    age: 28, salary: 16.5, buyout: 18.0, pace: 94, tyreMgmt: 89, racecraft: 90, wetSkill: 87, consistency: 87, starts: 90, growth: 1,
    helmet: { primary: '#DC0000', secondary: '#FFFFFF', visor: '#1E293B' },
    look: { skin: '#f4ccb0', hair: '#3b2416', hairStyle: 'wavy', facialHair: 'stubble', expr: 'smirk', suit: '#DC0000' }
  },
  {
    id: 'ham', code: 'HAM', name: 'Lewis Hamilton', zhName: '漢米爾頓', number: 44, teamId: 'ferrari',
    age: 41, salary: 18.0, buyout: 17.5, pace: 90, tyreMgmt: 95, racecraft: 93, wetSkill: 96, consistency: 92, starts: 93, growth: 0,
    helmet: { primary: '#FFE600', secondary: '#7C3AED', visor: '#111827' },
    look: { skin: '#9d6b4b', hair: '#151518', hairStyle: 'braids', facialHair: 'beard', expr: 'grin', suit: '#DC0000' }
  },
  // Red Bull
  {
    id: 'ver', code: 'VER', name: 'Max Verstappen', zhName: '維斯塔潘', number: 1, teamId: 'redbull',
    age: 29, salary: 20.0, buyout: 22.0, pace: 97, tyreMgmt: 94, racecraft: 96, wetSkill: 98, consistency: 96, starts: 95, growth: 1,
    helmet: { primary: '#FFFFFF', secondary: '#FF6B00', visor: '#2563EB' },
    look: { skin: '#fad8bc', hair: '#b88b4a', hairStyle: 'slick', facialHair: 'stubble', expr: 'fierce', suit: '#1E3264' }
  },
  {
    id: 'law', code: 'LAW', name: 'Liam Lawson', zhName: '勞森', number: 30, teamId: 'redbull',
    age: 24, salary: 3.5, buyout: 5.5, pace: 81, tyreMgmt: 79, racecraft: 83, wetSkill: 80, consistency: 78, starts: 82, growth: 4,
    helmet: { primary: '#1E293B', secondary: '#EC4899', visor: '#00E5FF' },
    look: { skin: '#f6d2b6', hair: '#9a713e', hairStyle: 'spiky', facialHair: 'none', expr: 'smirk', suit: '#1E3264' }
  },
  // Mercedes
  {
    id: 'rus', code: 'RUS', name: 'George Russell', zhName: '羅素', number: 63, teamId: 'mercedes',
    age: 28, salary: 12.0, buyout: 14.0, pace: 91, tyreMgmt: 87, racecraft: 87, wetSkill: 88, consistency: 89, starts: 90, growth: 2,
    helmet: { primary: '#00D2BE', secondary: '#111827', visor: '#38BDF8' },
    look: { skin: '#f9d7bd', hair: '#523824', hairStyle: 'slick', facialHair: 'none', expr: 'smirk', suit: '#1E242B' }
  },
  {
    id: 'ant', code: 'ANT', name: 'Kimi Antonelli', zhName: '安東內利', number: 12, teamId: 'mercedes',
    age: 20, salary: 3.0, buyout: 6.5, pace: 84, tyreMgmt: 77, racecraft: 82, wetSkill: 83, consistency: 76, starts: 84, growth: 5,
    helmet: { primary: '#2563EB', secondary: '#00E5FF', visor: '#F8FAFC' },
    look: { skin: '#f5cdb0', hair: '#2c1e16', hairStyle: 'curly', facialHair: 'none', expr: 'grin', suit: '#1E242B' }
  },
  // Aston Martin
  {
    id: 'alo', code: 'ALO', name: 'Fernando Alonso', zhName: '阿隆索', number: 14, teamId: 'aston',
    age: 44, salary: 11.5, buyout: 10.5, pace: 87, tyreMgmt: 93, racecraft: 95, wetSkill: 92, consistency: 93, starts: 96, growth: 0,
    helmet: { primary: '#00A8E8', secondary: '#FFD43B', visor: '#EF4444' },
    look: { skin: '#eab994', hair: '#2d221c', hairStyle: 'wavy', facialHair: 'beard', expr: 'fierce', suit: '#006F62' }
  },
  {
    id: 'str', code: 'STR', name: 'Lance Stroll', zhName: '斯特羅爾', number: 18, teamId: 'aston',
    age: 28, salary: 5.0, buyout: 6.0, pace: 78, tyreMgmt: 79, racecraft: 77, wetSkill: 84, consistency: 74, starts: 85, growth: 1,
    helmet: { primary: '#006F62', secondary: '#CEDC00', visor: '#111827' },
    look: { skin: '#f3c7a7', hair: '#241b16', hairStyle: 'short', facialHair: 'stubble', expr: 'calm', suit: '#006F62' }
  },
  // Williams
  {
    id: 'sai', code: 'SAI', name: 'Carlos Sainz', zhName: '塞恩斯', number: 55, teamId: 'williams',
    age: 32, salary: 10.5, buyout: 12.0, pace: 89, tyreMgmt: 90, racecraft: 89, wetSkill: 86, consistency: 90, starts: 88, growth: 1,
    helmet: { primary: '#EF4444', secondary: '#FFD43B', visor: '#1E293B' },
    look: { skin: '#e8b691', hair: '#211814', hairStyle: 'wavy', facialHair: 'beard', expr: 'smirk', suit: '#005AFF' }
  },
  {
    id: 'alb', code: 'ALB', name: 'Alex Albon', zhName: '阿爾本', number: 23, teamId: 'williams',
    age: 30, salary: 6.5, buyout: 8.0, pace: 84, tyreMgmt: 86, racecraft: 84, wetSkill: 82, consistency: 84, starts: 83, growth: 1,
    helmet: { primary: '#005AFF', secondary: '#FFFFFF', visor: '#FF6B00' },
    look: { skin: '#eec29d', hair: '#1d191a', hairStyle: 'parted', facialHair: 'none', expr: 'grin', suit: '#005AFF' }
  },
  // Alpine
  {
    id: 'gas', code: 'GAS', name: 'Pierre Gasly', zhName: '加斯利', number: 10, teamId: 'alpine',
    age: 30, salary: 7.0, buyout: 8.5, pace: 85, tyreMgmt: 83, racecraft: 84, wetSkill: 86, consistency: 84, starts: 84, growth: 1,
    helmet: { primary: '#2563EB', secondary: '#FF66B2', visor: '#111827' },
    look: { skin: '#f5ccb0', hair: '#573d28', hairStyle: 'spiky', facialHair: 'beard', expr: 'smirk', suit: '#0090FF' }
  },
  {
    id: 'doo', code: 'DOO', name: 'Jack Doohan', zhName: '杜漢', number: 7, teamId: 'alpine',
    age: 23, salary: 2.2, buyout: 3.5, pace: 77, tyreMgmt: 76, racecraft: 76, wetSkill: 75, consistency: 77, starts: 78, growth: 4,
    helmet: { primary: '#FF66B2', secondary: '#111827', visor: '#00E5FF' },
    look: { skin: '#f8d4b7', hair: '#c99f57', hairStyle: 'parted', facialHair: 'none', expr: 'grin', suit: '#0090FF' }
  },
  // Racing Bulls
  {
    id: 'tsu', code: 'TSU', name: 'Yuki Tsunoda', zhName: '角田裕毅', number: 22, teamId: 'rb',
    age: 26, salary: 4.8, buyout: 6.5, pace: 84, tyreMgmt: 80, racecraft: 83, wetSkill: 82, consistency: 80, starts: 85, growth: 3,
    helmet: { primary: '#FFFFFF', secondary: '#EF4444', visor: '#2563EB' },
    look: { skin: '#f6d2b4', hair: '#15161b', hairStyle: 'spiky', facialHair: 'none', expr: 'fierce', suit: '#1D4ED8' }
  },
  {
    id: 'had', code: 'HAD', name: 'Isack Hadjar', zhName: '哈賈爾', number: 6, teamId: 'rb',
    age: 22, salary: 2.0, buyout: 3.8, pace: 80, tyreMgmt: 76, racecraft: 81, wetSkill: 78, consistency: 76, starts: 81, growth: 4,
    helmet: { primary: '#1D4ED8', secondary: '#FFD43B', visor: '#111827' },
    look: { skin: '#dfa883', hair: '#181516', hairStyle: 'curly', facialHair: 'stubble', expr: 'fierce', suit: '#1D4ED8' }
  },
  // Haas
  {
    id: 'oco', code: 'OCO', name: 'Esteban Ocon', zhName: '奧康', number: 31, teamId: 'haas',
    age: 30, salary: 6.2, buyout: 7.5, pace: 83, tyreMgmt: 84, racecraft: 82, wetSkill: 87, consistency: 83, starts: 84, growth: 1,
    helmet: { primary: '#EF4444', secondary: '#111827', visor: '#F8FAFC' },
    look: { skin: '#f4ccb0', hair: '#38271c', hairStyle: 'short', facialHair: 'stubble', expr: 'calm', suit: '#1F2937' }
  },
  {
    id: 'bea', code: 'BEA', name: 'Oliver Bearman', zhName: '貝爾曼', number: 87, teamId: 'haas',
    age: 21, salary: 2.4, buyout: 4.5, pace: 81, tyreMgmt: 78, racecraft: 82, wetSkill: 80, consistency: 78, starts: 80, growth: 5,
    helmet: { primary: '#1E3A8A', secondary: '#EF4444', visor: '#FFD43B' },
    look: { skin: '#fad9c0', hair: '#69472b', hairStyle: 'wavy', facialHair: 'none', expr: 'grin', suit: '#1F2937' }
  },
  // Kick Sauber
  {
    id: 'hul', code: 'HUL', name: 'Nico Hülkenberg', zhName: '霍肯伯格', number: 27, teamId: 'sauber',
    age: 39, salary: 5.5, buyout: 6.5, pace: 84, tyreMgmt: 82, racecraft: 82, wetSkill: 84, consistency: 85, starts: 86, growth: 0,
    helmet: { primary: '#52E252', secondary: '#111827', visor: '#F8FAFC' },
    look: { skin: '#f8d5b8', hair: '#c29952', hairStyle: 'slick', facialHair: 'stubble', expr: 'smirk', suit: '#111317' }
  },
  {
    id: 'bor', code: 'BOR', name: 'Gabriel Bortoleto', zhName: '博托萊托', number: 5, teamId: 'sauber',
    age: 22, salary: 2.2, buyout: 4.2, pace: 80, tyreMgmt: 79, racecraft: 80, wetSkill: 81, consistency: 80, starts: 81, growth: 5,
    helmet: { primary: '#22C55E', secondary: '#FFD43B', visor: '#1D4ED8' },
    look: { skin: '#ecc09b', hair: '#3b281c', hairStyle: 'parted', facialHair: 'none', expr: 'grin', suit: '#111317' }
  },

  // ===== 自由市場與新秀車手 =====
  {
    id: 'bot', code: 'BOT', name: 'Valtteri Bottas', zhName: '博塔斯', number: 77, teamId: null,
    age: 37, salary: 4.2, buyout: 1.5, pace: 81, tyreMgmt: 84, racecraft: 79, wetSkill: 80, consistency: 86, starts: 84, growth: 0,
    helmet: { primary: '#38BDF8', secondary: '#FFFFFF', visor: '#111827' },
    look: { skin: '#fad9bf', hair: '#c9a66b', hairStyle: 'mullet', facialHair: 'mustache', expr: 'grin', suit: '#0284c7' }
  },
  {
    id: 'per', code: 'PER', name: 'Sergio Pérez', zhName: '佩雷茲', number: 11, teamId: null,
    age: 36, salary: 5.0, buyout: 2.0, pace: 81, tyreMgmt: 89, racecraft: 83, wetSkill: 81, consistency: 78, starts: 84, growth: 0,
    helmet: { primary: '#FFD43B', secondary: '#22C55E', visor: '#EF4444' },
    look: { skin: '#e6b28a', hair: '#1f1815', hairStyle: 'short', facialHair: 'stubble', expr: 'calm', suit: '#1E3264' }
  },
  {
    id: 'col', code: 'COL', name: 'Franco Colapinto', zhName: '科拉平托', number: 43, teamId: null,
    age: 23, salary: 2.2, buyout: 1.2, pace: 80, tyreMgmt: 77, racecraft: 81, wetSkill: 78, consistency: 75, starts: 82, growth: 5,
    helmet: { primary: '#38BDF8', secondary: '#FFD43B', visor: '#1E293B' },
    look: { skin: '#f3c6a5', hair: '#4a311f', hairStyle: 'wavy', facialHair: 'none', expr: 'grin', suit: '#2563EB' }
  },
  {
    id: 'zho', code: 'ZHO', name: 'Zhou Guanyu', zhName: '周冠宇', number: 24, teamId: null,
    age: 27, salary: 2.6, buyout: 1.0, pace: 77, tyreMgmt: 81, racecraft: 77, wetSkill: 79, consistency: 82, starts: 79, growth: 2,
    helmet: { primary: '#8B5CF6', secondary: '#22E584', visor: '#111827' },
    look: { skin: '#f5cfa8', hair: '#15161b', hairStyle: 'parted', facialHair: 'none', expr: 'calm', suit: '#7C3AED' }
  },
  {
    id: 'dru', code: 'DRU', name: 'Felipe Drugovich', zhName: '德魯戈維奇', number: 34, teamId: null,
    age: 26, salary: 1.8, buyout: 0.8, pace: 78, tyreMgmt: 78, racecraft: 77, wetSkill: 77, consistency: 79, starts: 80, growth: 3,
    helmet: { primary: '#22C55E', secondary: '#FACC15', visor: '#111827' },
    look: { skin: '#f2c5a2', hair: '#473020', hairStyle: 'slick', facialHair: 'stubble', expr: 'smirk', suit: '#006F62' }
  },
  {
    id: 'pour', code: 'POU', name: 'Théo Pourchaire', zhName: '波謝爾', number: 98, teamId: null,
    age: 23, salary: 1.6, buyout: 0.8, pace: 77, tyreMgmt: 76, racecraft: 79, wetSkill: 78, consistency: 76, starts: 78, growth: 4,
    helmet: { primary: '#EF4444', secondary: '#F8FAFC', visor: '#2563EB' },
    look: { skin: '#f7d2b6', hair: '#5e3f27', hairStyle: 'curly', facialHair: 'none', expr: 'grin', suit: '#dc2626' }
  },
  {
    id: 'lin', code: 'LIN', name: 'Arvid Lindblad', zhName: '林德布拉德', number: 41, teamId: null,
    age: 19, salary: 1.4, buyout: 0.6, pace: 76, tyreMgmt: 74, racecraft: 78, wetSkill: 77, consistency: 74, starts: 79, growth: 6,
    helmet: { primary: '#F59E0B', secondary: '#1E3A8A', visor: '#00E5FF' },
    look: { skin: '#e8b691', hair: '#251a14', hairStyle: 'spiky', facialHair: 'none', expr: 'fierce', suit: '#d97706' }
  },
  {
    id: 'ric', code: 'RIC', name: 'Daniel Ricciardo', zhName: '里卡多', number: 3, teamId: null,
    age: 37, salary: 3.8, buyout: 1.2, pace: 79, tyreMgmt: 82, racecraft: 85, wetSkill: 80, consistency: 80, starts: 85, growth: 0,
    helmet: { primary: '#F472B6', secondary: '#38BDF8', visor: '#FFD43B' },
    look: { skin: '#ecc09d', hair: '#221814', hairStyle: 'curly', facialHair: 'stubble', expr: 'grin', suit: '#ec4899' }
  }
];

export function getDriverOverall(d) {
  const starts = d.starts ?? Math.round((d.pace + d.racecraft) / 2);
  return Math.round(
    d.pace * 0.28 +
    d.tyreMgmt * 0.20 +
    d.racecraft * 0.18 +
    d.wetSkill * 0.11 +
    d.consistency * 0.13 +
    starts * 0.10
  );
}
