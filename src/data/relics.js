// 遗物定义。每件遗物可归属一个套装（set 字段），集齐整套触发额外效果。
export const RELICS = {
  diceBag:   { id: 'diceBag',   name: '骰袋',     icon: '◈', desc: '骰子数量 +1。' },
  luckyCoin: { id: 'luckyCoin', name: '幸运币',   icon: '✦', desc: '每回合重投次数 +1。', set: 'fortune' },
  stoneHeart:{ id: 'stoneHeart',name: '石心',     icon: '❖', desc: '最大生命 +15，并立即回复 15。', set: 'bulwark' },
  bloodPact: { id: 'bloodPact', name: '血色契约', icon: '✚', desc: '所有攻击 +2 伤害，每回合开始失去 1 HP。', set: 'bloodHunt' },
  snakeRing: { id: 'snakeRing', name: '蛇戒',     icon: '§', desc: '你施加的中毒额外 +1 层。' },
  hourglassPendant: { id: 'hourglassPendant', name: '沙漏吊坠', icon: '⌛', desc: '每场战斗开始时多抽 1 张牌。' },
  vampireFang: { id: 'vampireFang', name: '吸血鬼獠牙', icon: '⚽', desc: '每击败一个敌人，回复 4 HP。', set: 'bloodHunt' },
  luckyStar: { id: 'luckyStar', name: '幸运星',   icon: '★', desc: '掷出 1 点的骰子自动变为 3。', set: 'fortune' },
  thornCrown: { id: 'thornCrown', name: '荆棘王冠', icon: '⚔', desc: '战斗开始时获得 3 反伤。', set: 'bulwark' },
  cursedIdol: { id: 'cursedIdol', name: '诅咒神像', icon: '☠', desc: '战斗开始时敌人获得 4 中毒，但每回合你失去 1 HP。' },
  phoenixFeather: { id: 'phoenixFeather', name: '凤凰羽', icon: '✧', desc: '战斗开始时若生命低于 40%，回复 14 HP。', set: 'bulwark' },
  goldDice: { id: 'goldDice', name: '黄金骰', icon: '♦', desc: '每场胜利额外获得 12 金币。', set: 'fortune' }
};

export const RELIC_POOL = ['diceBag', 'luckyCoin', 'stoneHeart', 'bloodPact', 'snakeRing', 'hourglassPendant', 'vampireFang', 'luckyStar', 'thornCrown', 'cursedIdol', 'phoenixFeather', 'goldDice'];

// ---------- 遗物套装 ----------
// 集齐 members 全部遗物即激活 bonus。 bonusShort 用于 HUD 紧凑显示。
export const RELIC_SETS = {
  fortune: {
    id: 'fortune', name: '幸运三件套', icon: '✦', tone: 'gold',
    members: ['luckyCoin', 'luckyStar', 'goldDice'],
    desc: '幸运币 · 幸运星 · 黄金骰',
    bonus: '每次重投 +1 金币，每场胜利金币改为 +20（原 +12）。',
    bonusShort: '重投 +1 金 · 胜利 +20'
  },
  bloodHunt: {
    id: 'bloodHunt', name: '血猎契约', icon: '✚', tone: 'blood',
    members: ['bloodPact', 'vampireFang'],
    desc: '血色契约 · 吸血鬼獠牙',
    bonus: '击败敌人的生命回复翻倍：4 → 8 HP。',
    bonusShort: '击杀回复 ×2'
  },
  bulwark: {
    id: 'bulwark', name: '不朽壁垒', icon: '⛨', tone: 'ward',
    members: ['stoneHeart', 'thornCrown', 'phoenixFeather'],
    desc: '石心 · 荆棘王冠 · 凤凰羽',
    bonus: '每场战斗开始获得 8 格挡，荆棘反伤由 3 提升至 5。',
    bonusShort: '开局 +8 格挡 · 荆棘 5'
  }
};

export const RELIC_SET_IDS = Object.keys(RELIC_SETS);

// 某遗物所属套装 id（无套装返回 null）
export function relicSetOf(id) {
  return (RELICS[id] && RELICS[id].set) || null;
}

// 套装进度：拥有件数 / 需要件数 / 是否已激活
export function setProgress(run, setId) {
  const s = RELIC_SETS[setId];
  if (!s) return { owned: [], need: 0, active: false };
  const owned = s.members.filter(id => run.relics.includes(id));
  return { owned, need: s.members.length, active: owned.length === s.members.length };
}

// 当前已激活的套装对象数组
export function activeSets(run) {
  return RELIC_SET_IDS.map(id => RELIC_SETS[id]).filter(s => s.members.every(m => run.relics.includes(m)));
}

// 是否已激活指定套装
export function hasSet(run, setId) {
  const s = RELIC_SETS[setId];
  return !!s && s.members.every(m => run.relics.includes(m));
}
