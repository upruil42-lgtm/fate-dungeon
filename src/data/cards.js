// 费用语法统一为"骰子多重集"：
//   { n:1 }            任意 1 颗
//   { n:2 }            任意 2 颗
//   { n:2, same:true } 对子（两颗同点）
//   { n:1, min:5 }     1 颗且点数 ≥5
//   { total:7 }        任意 1~3 颗，点数合计 ≥7
//   { n:0 }            免费
// 颜色不再是准入条件，只作为"额外效果"的触发条件（colorBonus）。

export const CARDS = {
  slash: {
    id: 'slash', name: '斩击', type: 'attack', rarity: 'basic',
    cost: { n: 1 },
    effects: [{ t: 'dmg', base: 3, diceSum: true }],
    colorBonus: { red: [{ t: 'dmg', base: 2 }] },
    desc: '造成 <b>骰点+3</b> 伤害。<span class="em-red">红骰：额外 2 伤害</span>'
  },
  guard: {
    id: 'guard', name: '护盾', type: 'defend', rarity: 'basic',
    cost: { n: 1 },
    effects: [{ t: 'blk', base: 1, diceSum: true }],
    colorBonus: { blue: [{ t: 'blk', base: 3 }] },
    desc: '获得 <b>骰点+1</b> 格挡。<span class="em-blue">蓝骰：额外 3 格挡</span>'
  },
  thrust: {
    id: 'thrust', name: '突刺', type: 'attack', rarity: 'basic',
    cost: { n: 1, min: 4 },
    effects: [{ t: 'dmg', base: 9 }],
    colorBonus: { green: [{ t: 'draw', n: 1 }] },
    desc: '造成 <b>9</b> 伤害。<span class="em-green">绿骰：抽 1</span>'
  },

  heavySlash: {
    id: 'heavySlash', name: '重斩', type: 'attack', rarity: 'common',
    cost: { n: 2 },
    effects: [{ t: 'dmg', base: 8, diceSum: true }],
    colorBonus: { red: [{ t: 'dmg', base: 3 }] },
    desc: '消耗 2 骰，造成 <b>点数合计+8</b> 伤害。<span class="em-red">含红骰：额外 3</span>'
  },
  pairStrike: {
    id: 'pairStrike', name: '对子斩', type: 'attack', rarity: 'common',
    cost: { n: 2, same: true },
    effects: [{ t: 'dmg', base: 10, diceSum: true }],
    desc: '消耗<b>一对同点骰</b>，造成 <b>点数合计+10</b> 伤害。'
  },
  sunder: {
    id: 'sunder', name: '破甲', type: 'attack', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'dmg', base: 5 }, { t: 'status', who: 'enemy', key: 'vulnerable', val: 2 }],
    desc: '造成 <b>5</b> 伤害，施加 <b>2 易伤</b>（受伤 +50%）。'
  },
  bloodEdge: {
    id: 'bloodEdge', name: '血刃', type: 'attack', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'dmg', base: 5, diceSum: true }, { t: 'loseHp', val: 2 }],
    desc: '造成 <b>骰点+5</b> 伤害，自身失去 <b>2</b> HP。'
  },
  gluttony: {
    id: 'gluttony', name: '暴食', type: 'attack', rarity: 'rare',
    cost: { n: 1 },
    effects: [{ t: 'dmg', base: 0, diceSum: true, mult: 2 }],
    colorBonus: { red: [{ t: 'dmg', base: 4 }] },
    desc: '造成 <b>骰点×2</b> 伤害。<span class="em-red">红骰：额外 4</span>'
  },
  pierce: {
    id: 'pierce', name: '穿刺', type: 'attack', rarity: 'rare',
    cost: { n: 1, min: 5 },
    effects: [{ t: 'dmg', base: 13, pierce: true }],
    desc: '造成 <b>13</b> 伤害，<b>无视格挡</b>。'
  },
  venomBlade: {
    id: 'venomBlade', name: '毒刃', type: 'attack', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'dmg', base: 3 }, { t: 'status', who: 'enemy', key: 'poison', val: 3 }],
    desc: '造成 <b>3</b> 伤害，施加 <b>3 中毒</b>。'
  },

  ironWall: {
    id: 'ironWall', name: '铁壁', type: 'defend', rarity: 'common',
    cost: { n: 2 },
    effects: [{ t: 'blk', base: 5, diceSum: true }],
    colorBonus: { blue: [{ t: 'blk', base: 4 }] },
    desc: '消耗 2 骰，获得 <b>点数合计+5</b> 格挡。<span class="em-blue">含蓝骰：额外 4</span>'
  },
  thorns: {
    id: 'thorns', name: '荆棘', type: 'defend', rarity: 'rare',
    cost: { n: 1 },
    effects: [{ t: 'blk', base: 5 }, { t: 'status', who: 'self', key: 'thorns', val: 3 }],
    desc: '获得 <b>5</b> 格挡，本场获得 <b>3 荆棘</b>（受击时反伤）。'
  },
  aegis: {
    id: 'aegis', name: '圣盾', type: 'defend', rarity: 'rare',
    cost: { total: 7 },
    effects: [{ t: 'blk', base: 17 }],
    desc: '消耗合计 <b>≥7</b> 点骰，获得 <b>17</b> 格挡。'
  },

  inspiration: {
    id: 'inspiration', name: '灵感', type: 'skill', rarity: 'common',
    cost: { n: 0 },
    effects: [{ t: 'draw', n: 1 }],
    desc: '免费。抽 <b>1</b> 张牌。'
  },
  hourglass: {
    id: 'hourglass', name: '沙漏', type: 'skill', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'reroll', n: 1 }, { t: 'draw', n: 1 }],
    colorBonus: { green: [{ t: 'reroll', n: 1 }] },
    desc: '本回合 <b>+1 次重投</b>，抽 <b>1</b> 张牌。<span class="em-green">绿骰：再 +1 重投</span>'
  },
  split: {
    id: 'split', name: '分裂', type: 'skill', rarity: 'rare',
    cost: { n: 1 },
    effects: [{ t: 'dieOp', op: 'split' }],
    desc: '把一颗骰<b>分裂成两颗</b>（点数取上下取整），本回合可用。'
  },
  recolor: {
    id: 'recolor', name: '染色', type: 'skill', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'dieOp', op: 'recolor' }],
    desc: '改变一颗骰的<b>颜色</b>（红/蓝/绿循环）。'
  },
  fateRewrite: {
    id: 'fateRewrite', name: '命运重写', type: 'skill', rarity: 'rare',
    cost: { total: 8 },
    effects: [{ t: 'dieOp', op: 'allSix' }, { t: 'status', who: 'self', key: 'noReroll', val: 1 }],
    desc: '消耗合计 <b>≥8</b> 点骰，<b>所有骰子变为 6</b>。下回合无法重投。'
  },
  bloodPact: {
    id: 'bloodPact', name: '血祭', type: 'skill', rarity: 'rare',
    cost: { n: 0 },
    effects: [{ t: 'loseHp', val: 5 }, { t: 'dieOp', op: 'temp', n: 2 }],
    desc: '失去 <b>5</b> HP，本回合获得 <b>2 颗临时骰</b>。'
  },
  enfeeble: {
    id: 'enfeeble', name: '虚弱术', type: 'skill', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'status', who: 'enemy', key: 'weak', val: 3 }],
    desc: '施加 <b>3 虚弱</b>（敌人伤害 -25%）。'
  },
  // ---------- 绿骰体系：抽牌 / 运势 / 重投循环 ----------
  insight: {
    id: 'insight', name: '洞察', type: 'skill', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'draw', n: 2 }],
    colorBonus: { green: [{ t: 'reroll', n: 1 }] },
    desc: '抽 <b>2</b> 张牌。<span class="em-green">绿骰：本回合 +1 重投</span>'
  },
  luckyStrike: {
    id: 'luckyStrike', name: '运势斩', type: 'attack', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'dmg', base: 4, diceSum: true }],
    colorBonus: { green: [{ t: 'dmg', base: 5 }] },
    desc: '造成 <b>骰点+4</b> 伤害。<span class="em-green">绿骰：额外 5</span>'
  },
  wildsurge: {
    id: 'wildsurge', name: '狂澜', type: 'attack', rarity: 'rare',
    cost: { n: 2 },
    effects: [{ t: 'dmg', base: 6, diceSum: true }],
    colorBonus: { green: [{ t: 'dmg', base: 6 }], red: [{ t: 'dmg', base: 3 }] },
    desc: '消耗 2 骰，造成 <b>点数合计+6</b> 伤害。<span class="em-green">含绿骰：额外 6</span>'
  },

  // ---------- 赌徒专属：赌一把 ----------
  doubleOrNothing: {
    id: 'doubleOrNothing', name: '孤注一掷', type: 'attack', rarity: 'rare',
    cost: { n: 1, min: 5 },
    effects: [{ t: 'dmg', base: 0, diceSum: true, mult: 3 }, { t: 'status', who: 'self', key: 'noReroll', val: 1 }],
    desc: '消耗 1 颗 <b>≥5</b> 的骰，造成 <b>骰点×3</b> 伤害。下回合无法重投。'
  },
  allIn: {
    id: 'allIn', name: '全押', type: 'skill', rarity: 'rare',
    cost: { n: 0 },
    effects: [{ t: 'loseHp', val: 4 }, { t: 'reroll', n: 2 }],
    desc: '免费。失去 <b>4</b> HP，本回合 <b>+2 重投</b>。'
  },

  // ---------- 铁卫专属：把格挡变成资源 ----------
  bulwark: {
    id: 'bulwark', name: '坚壁', type: 'defend', rarity: 'rare',
    cost: { n: 1 },
    effects: [{ t: 'blk', base: 8 }],
    colorBonus: { blue: [{ t: 'blk', base: 5 }] },
    desc: '获得 <b>8</b> 格挡。<span class="em-blue">蓝骰：额外 5</span>'
  },
  retaliate: {
    id: 'retaliate', name: '反震', type: 'attack', rarity: 'rare',
    cost: { n: 1 },
    effects: [{ t: 'dmg', base: 0, fromBlock: true }],
    colorBonus: { blue: [{ t: 'blk', base: 4 }] },
    desc: '造成等同于你<b>当前格挡</b>的伤害。<span class="em-blue">蓝骰：先 +4 格挡</span>'
  },

  // ---------- 血誓者专属：用血换伤害 ----------
  bloodRush: {
    id: 'bloodRush', name: '血冲', type: 'attack', rarity: 'rare',
    cost: { n: 1 },
    effects: [{ t: 'dmg', base: 7, diceSum: true }, { t: 'loseHp', val: 3 }],
    colorBonus: { red: [{ t: 'dmg', base: 3 }] },
    desc: '造成 <b>骰点+7</b> 伤害，失去 <b>3</b> HP。<span class="em-red">红骰：额外 3</span>'
  },
  martyr: {
    id: 'martyr', name: '献祭', type: 'attack', rarity: 'rare',
    cost: { n: 1 },
    effects: [{ t: 'dmg', base: 17, pierce: true }, { t: 'loseHp', val: 8 }],
    desc: '造成 <b>17</b> 伤害，<b>无视格挡</b>，自身失去 <b>8</b> HP。'
  },

  // ---------- 瘟疫使者专属：毒就是引擎 ----------
  spores: {
    id: 'spores', name: '孢子', type: 'skill', rarity: 'common',
    cost: { n: 0 },
    effects: [{ t: 'poison', base: 2 }],
    desc: '免费。施加 <b>2 中毒</b>。'
  },
  corrupt: {
    id: 'corrupt', name: '腐化', type: 'skill', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'poison', base: 1, diceSum: true }],
    colorBonus: { green: [{ t: 'poison', base: 2 }] },
    desc: '施加 <b>骰点+1</b> 中毒。<span class="em-green">绿骰：额外 2</span>'
  },
  toxicCoil: {
    id: 'toxicCoil', name: '毒藤', type: 'defend', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'blk', base: 4 }, { t: 'poison', base: 3 }],
    desc: '获得 <b>4</b> 格挡，施加 <b>3 中毒</b>。'
  },
  plagueWave: {
    id: 'plagueWave', name: '瘟疫浪涌', type: 'attack', rarity: 'rare',
    cost: { total: 6 },
    effects: [{ t: 'dmg', base: 6 }, { t: 'poison', base: 5 }],
    desc: '消耗合计 <b>≥6</b> 点骰，造成 <b>6</b> 伤害并施加 <b>5 中毒</b>。'
  },
  sporeBurst: {
    id: 'sporeBurst', name: '孢子爆裂', type: 'attack', rarity: 'rare',
    cost: { n: 2 },
    effects: [{ t: 'dmg', base: 6 }, { t: 'poison', base: 0, diceSum: true }],
    desc: '消耗 2 骰，造成 <b>6</b> 伤害并施加 <b>骰点合计</b> 中毒。'
  },

  // ---------- 星卜师专属：摆布骰子 ----------
  starMap: {
    id: 'starMap', name: '星图', type: 'skill', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'dieOp', op: 'allPlus' }],
    desc: '消耗 1 颗骰，<b>其余所有骰子 +1</b>（上限为最大面）。'
  },
  prophecy: {
    id: 'prophecy', name: '预言', type: 'skill', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'draw', n: 2 }],
    colorBonus: { green: [{ t: 'reroll', n: 1 }] },
    desc: '抽 <b>2</b> 张牌。<span class="em-green">绿骰：本回合 +1 重投</span>'
  },
  meteor: {
    id: 'meteor', name: '星坠', type: 'attack', rarity: 'rare',
    cost: { n: 2 },
    effects: [{ t: 'dmg', base: 6, diceSum: true }],
    colorBonus: { purple: [{ t: 'dmg', base: 4 }] },
    desc: '消耗 2 骰，造成 <b>点数合计+6</b> 伤害。<span class="em-purple">紫骰：额外 4</span>'
  },
  destinyEye: {
    id: 'destinyEye', name: '命运之眼', type: 'skill', rarity: 'rare',
    cost: { n: 1 },
    effects: [{ t: 'dieOp', op: 'max' }],
    desc: '支付一颗骰，<b>取回一颗同色最大面的骰</b>（本回合可用）。'
  },
  astralGuard: {
    id: 'astralGuard', name: '星辉壁垒', type: 'defend', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'blk', base: 2, diceSum: true }],
    colorBonus: { purple: [{ t: 'blk', base: 4 }], blue: [{ t: 'blk', base: 3 }] },
    desc: '获得 <b>骰点+2</b> 格挡。<span class="em-purple">紫骰：额外 4</span>'
  },

  // ---------- 狂战士专属：战意叠加 ----------
  cleave: {
    id: 'cleave', name: '蛮斧', type: 'attack', rarity: 'common',
    cost: { n: 2 },
    effects: [{ t: 'dmg', base: 11 }],
    colorBonus: { red: [{ t: 'dmg', base: 4 }] },
    desc: '消耗 2 骰，造成 <b>11</b> 伤害。<span class="em-red">含红骰：额外 4</span>'
  },
  warHorn: {
    id: 'warHorn', name: '战号', type: 'skill', rarity: 'common',
    cost: { n: 0 },
    effects: [{ t: 'draw', n: 1 }, { t: 'status', who: 'self', key: 'rage', val: 3 }],
    desc: '免费。抽 <b>1</b> 张牌，获得 <b>3 战意</b>。'
  },
  berserkBlade: {
    id: 'berserkBlade', name: '噬血刃', type: 'attack', rarity: 'rare',
    cost: { n: 1 },
    effects: [{ t: 'dmg', base: 5, diceSum: true }, { t: 'heal', val: 2 }],
    colorBonus: { red: [{ t: 'dmg', base: 3 }] },
    desc: '造成 <b>骰点+5</b> 伤害，回复 <b>2</b> HP。<span class="em-red">红骰：额外 3</span>'
  },
  ironBlood: {
    id: 'ironBlood', name: '铁血', type: 'defend', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'blk', base: 6 }, { t: 'heal', val: 3 }],
    desc: '获得 <b>6</b> 格挡，回复 <b>3</b> HP。'
  },

  // ---------- 通用扩充池 ----------
  echoGuard: {
    id: 'echoGuard', name: '回声壁垒', type: 'defend', rarity: 'rare',
    cost: { n: 1 },
    effects: [{ t: 'blk', base: 3, diceSum: true }, { t: 'status', who: 'self', key: 'thorns', val: 2 }],
    colorBonus: { blue: [{ t: 'blk', base: 2 }] },
    desc: '获得 <b>骰点+3</b> 格挡和 <b>2 反伤</b>。<span class="em-blue">蓝骰：额外 2 格挡</span>'
  },
  doomClock: {
    id: 'doomClock', name: '末日钟摆', type: 'attack', rarity: 'rare',
    cost: { total: 9 },
    effects: [{ t: 'dmg', base: 18 }, { t: 'loseHp', val: 3 }],
    desc: '消耗合计 <b>≥9</b> 点骰，造成 <b>18</b> 伤害，但你失去 <b>3</b> HP。'
  },
  starfall: {
    id: 'starfall', name: '星雨', type: 'attack', rarity: 'rare',
    cost: { n: 3 },
    effects: [{ t: 'dmg', base: 20 }],
    colorBonus: { red: [{ t: 'dmg', base: 5 }], purple: [{ t: 'dmg', base: 5 }] },
    desc: '消耗 3 骰，造成 <b>20</b> 伤害。<span class="em-red">红/紫骰：额外 5</span>'
  },
  meditate: {
    id: 'meditate', name: '冥想', type: 'skill', rarity: 'common',
    cost: { n: 0 },
    effects: [{ t: 'draw', n: 1 }, { t: 'reroll', n: 1 }],
    desc: '免费。抽 <b>1</b> 张牌，本回合 <b>+1 重投</b>。'
  },
  venomTrap: {
    id: 'venomTrap', name: '毒钉陷阱', type: 'skill', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'poison', base: 4 }],
    colorBonus: { green: [{ t: 'poison', base: 2 }] },
    desc: '施加 <b>4 中毒</b>。<span class="em-green">绿骰：额外 2</span>'
  },
  secondWind: {
    id: 'secondWind', name: '回气', type: 'defend', rarity: 'common',
    cost: { n: 1 },
    effects: [{ t: 'blk', base: 4 }, { t: 'heal', val: 4 }],
    desc: '获得 <b>4</b> 格挡，回复 <b>4</b> HP。'
  },

  curse: {
    id: 'curse', name: '诅咒', type: 'curse', rarity: 'curse',
    cost: null, unplayable: true,
    effects: [],
    desc: '无法打出。它会一直卡在你的手牌里。'
  }
};

export const STARTER_DECK = [
  'slash', 'slash', 'slash', 'slash',
  'guard', 'guard', 'guard', 'guard',
  'thrust', 'thrust'
];

export const REWARD_POOL = [
  'heavySlash', 'pairStrike', 'sunder', 'bloodEdge', 'gluttony', 'pierce',
  'venomBlade', 'ironWall', 'thorns', 'aegis',
  'inspiration', 'hourglass', 'split', 'recolor', 'fateRewrite', 'bloodPact', 'enfeeble',
  'insight', 'luckyStrike', 'wildsurge',
  'spores', 'prophecy', 'starMap', 'astralGuard', 'cleave',
  'echoGuard', 'doomClock', 'starfall', 'meditate', 'venomTrap', 'secondWind'
];

const RARITY_PRICE = { basic: 32, common: 48, rare: 72 };

export function cardPrice(id) {
  const c = CARDS[id];
  return (RARITY_PRICE[c ? c.rarity : 'common'] || 48) + Math.floor(Math.random() * 13);
}

export function costLabel(cost) {
  if (!cost) return '×';
  if (cost.n === 0) return '0';
  if (cost.same) return '对';
  if (cost.min) return `1≥${cost.min}`;
  if (cost.total) return `Σ${cost.total}`;
  return String(cost.n);
}

export function costHint(cost) {
  if (!cost) return '不可打出';
  if (cost.n === 0) return '免费';
  if (cost.same) return '需要一对同点骰';
  if (cost.min) return `需要 1 颗点数 ≥${cost.min} 的骰`;
  if (cost.total) return `需要所选骰点数合计 ≥${cost.total}`;
  if (cost.n === 1) return '需要 1 颗骰';
  return `需要 ${cost.n} 颗骰`;
}
