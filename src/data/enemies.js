// 敌人意图在「行动结束后」立刻骰好下一次，玩家回合全程可见 —— 这是策略成立的前提。
// kind: attack / defend / buff / curse / seal

export const ENEMIES = {
  slime: {
    id: 'slime', name: '腐化史莱姆', hp: 42, tier: 'normal',
    color: 0x5c9e70, shape: 'blob',
    moves: [
      { id: 'a1', kind: 'attack', name: '撞击', dmg: 13, weight: 3 },
      { id: 'a2', kind: 'attack', name: '酸液', dmg: 9, weight: 2,
        effects: [{ t: 'status', who: 'player', key: 'poison', val: 2 }] },
      { id: 'd1', kind: 'defend', name: '凝浆', block: 6, weight: 1 }
    ]
  },
  skeleton: {
    id: 'skeleton', name: '骸骨剑士', hp: 44, tier: 'normal',
    color: 0xb8ac93, shape: 'spike',
    moves: [
      { id: 'a1', kind: 'attack', name: '挥砍', dmg: 15, weight: 3 },
      { id: 'a2', kind: 'attack', name: '连击', dmg: 7, hits: 2, weight: 2 },
      { id: 'c1', kind: 'curse', name: '低语', weight: 1,
        effects: [{ t: 'addCard', card: 'curse', val: 1 }] }
    ]
  },
  bats: {
    id: 'bats', name: '血蝠群', hp: 36, tier: 'normal',
    color: 0x8a6bb5, shape: 'shards',
    moves: [
      { id: 'a1', kind: 'attack', name: '撕咬', dmg: 5, hits: 3, weight: 3 },
      { id: 'a2', kind: 'attack', name: '俯冲', dmg: 11, weight: 2 },
      { id: 'd1', kind: 'defend', name: '散开', block: 5, weight: 1 }
    ]
  },
  cultist: {
    id: 'cultist', name: '缄默信徒', hp: 38, tier: 'normal',
    color: 0xc2453f, shape: 'hood',
    moves: [
      { id: 'a1', kind: 'attack', name: '诅咒之触', dmg: 13, weight: 3,
        effects: [{ t: 'status', who: 'player', key: 'poison', val: 3 }] },
      { id: 'a2', kind: 'attack', name: '双刃', dmg: 7, hits: 2, weight: 2 },
      { id: 'b1', kind: 'buff', name: '祷言', block: 8, heal: 5, weight: 1 }
    ]
  },
  gargoyle: {
    id: 'gargoyle', name: '石像鬼', hp: 72, tier: 'elite',
    color: 0x7f7768, shape: 'spike',
    moves: [
      { id: 'a1', kind: 'attack', name: '碾压', dmg: 16, weight: 3 },
      { id: 'a2', kind: 'attack', name: '碎石', dmg: 12, weight: 2,
        effects: [{ t: 'status', who: 'player', key: 'vulnerable', val: 2 }] },
      { id: 'd1', kind: 'defend', name: '石化', block: 14, weight: 2 }
    ]
  },
  warlock: {
    id: 'warlock', name: '堕落术士', hp: 40, tier: 'normal',
    color: 0x6b4a8f, shape: 'hood',
    moves: [
      { id: 'a1', kind: 'attack', name: '暗影箭', dmg: 12, weight: 3 },
      { id: 'c1', kind: 'curse', name: '蚀心咒', weight: 2,
        effects: [{ t: 'addCard', card: 'curse', val: 1 }] },
      { id: 'a2', kind: 'attack', name: '腐蚀之触', dmg: 8, weight: 2,
        effects: [{ t: 'status', who: 'player', key: 'poison', val: 3 }] },
      { id: 'd1', kind: 'defend', name: '暗盾', block: 7, weight: 1 }
    ]
  },
  moslime: {
    id: 'moslime', name: '毒沼史莱姆', hp: 38, tier: 'normal',
    color: 0x3f7a4b, shape: 'blob',
    moves: [
      { id: 'a1', kind: 'attack', name: '毒液喷吐', dmg: 10, weight: 3,
        effects: [{ t: 'status', who: 'player', key: 'poison', val: 3 }] },
      { id: 'a2', kind: 'attack', name: '压碾', dmg: 14, weight: 2 },
      { id: 'd1', kind: 'defend', name: '淤泥壁', block: 8, weight: 1,
        effects: [{ t: 'status', who: 'player', key: 'poison', val: 1 }] }
    ]
  },
  golem: {
    id: 'golem', name: '骰魔像', hp: 80, tier: 'elite',
    color: 0x9a8a6a, shape: 'spike',
    moves: [
      { id: 'a1', kind: 'attack', name: '巨拳', dmg: 15, weight: 3 },
      { id: 's1', kind: 'seal', name: '吞骰', weight: 2 },
      { id: 'a2', kind: 'attack', name: '碎石重击', dmg: 10, weight: 2,
        effects: [{ t: 'status', who: 'player', key: 'vulnerable', val: 2 }] },
      { id: 'd1', kind: 'defend', name: '符文装甲', block: 16, weight: 2 }
    ]
  },
  fateDice: {
    id: 'fateDice', name: '命运之骰', hp: 105, tier: 'boss',
    color: 0xd4a24c, shape: 'die',
    moves: [
      { id: 'a1', kind: 'attack', name: '命运裁决', dmg: 17, weight: 3 },
      { id: 's1', kind: 'seal', name: '封骰', weight: 2 },
      { id: 'a2', kind: 'attack', name: '碎裂', dmg: 9, hits: 2, weight: 2,
        effects: [{ t: 'status', who: 'player', key: 'vulnerable', val: 2 }] },
      { id: 'd1', kind: 'defend', name: '重铸', block: 16, heal: 8, weight: 1 }
    ]
  }
};

// 章末守卫：复用现有贴片（shape/color），换名 + 加血 + 一条新意图，零新美术。
// 放在 ENEMIES 里注册，BattleSystem / EnemyView / 意图系统都无需改动。
export const GUARDIANS = {
  rotLord: {
    id: 'rotLord', name: '腐化之主', hp: 96, tier: 'elite',
    color: 0x3f7a4b, shape: 'blob', guardian: true,
    moves: [
      { id: 'a1', kind: 'attack', name: '腐潮', dmg: 17, weight: 3,
        effects: [{ t: 'status', who: 'player', key: 'poison', val: 3 }] },
      { id: 'a2', kind: 'attack', name: '碾压', dmg: 20, weight: 2 },
      { id: 'u1', kind: 'buff', name: '增殖', block: 16, heal: 10, weight: 2 },
      { id: 'd1', kind: 'defend', name: '淤泥壁', block: 12, weight: 1 }
    ]
  },
  bloodPriest: {
    id: 'bloodPriest', name: '血月大祭司', hp: 112, tier: 'elite',
    color: 0xc2453f, shape: 'hood', guardian: true,
    moves: [
      { id: 'a1', kind: 'attack', name: '血祭', dmg: 18, weight: 3,
        effects: [{ t: 'status', who: 'player', key: 'poison', val: 3 }] },
      { id: 'a2', kind: 'attack', name: '双刃', dmg: 11, hits: 2, weight: 2 },
      { id: 'c1', kind: 'curse', name: '禁咒', weight: 2,
        effects: [{ t: 'addCard', card: 'curse', val: 1 }] },
      { id: 'b1', kind: 'buff', name: '血月祷言', block: 14, heal: 12, weight: 1 }
    ]
  },
  diceKing: {
    id: 'diceKing', name: '骰魔像王', hp: 138, tier: 'elite',
    color: 0x9a8a6a, shape: 'spike', guardian: true,
    moves: [
      { id: 'a1', kind: 'attack', name: '王之重拳', dmg: 22, weight: 3 },
      { id: 's1', kind: 'seal', name: '吞骰', weight: 2 },
      { id: 'a2', kind: 'attack', name: '碎石狂潮', dmg: 12, hits: 2, weight: 2,
        effects: [{ t: 'status', who: 'player', key: 'vulnerable', val: 2 }] },
      { id: 'd1', kind: 'defend', name: '王座装甲', block: 20, weight: 2 }
    ]
  }
};

Object.assign(ENEMIES, GUARDIANS);

export const TIER_LABEL = { normal: '普通', elite: '精英', boss: 'BOSS', guardian: '章末守卫' };

export function intentText(move) {
  if (!move) return '';
  switch (move.kind) {
    case 'attack': {
      const dmg = move.dmg * (move.hits || 1);
      return move.hits > 1 ? `攻击 ${move.dmg}×${move.hits}` : `攻击 ${move.dmg}`;
    }
    case 'defend': return `防御 ${move.block}`;
    case 'buff': return `强化${move.block ? ' 格挡' + move.block : ''}${move.heal ? ' 回复' + move.heal : ''}`;
    case 'curse': return '诅咒';
    case 'seal': return '封骰';
    default: return move.name || '';
  }
}

export function intentClass(move) {
  if (!move) return '';
  if (move.kind === 'attack') return '';
  if (move.kind === 'defend') return 'def';
  if (move.kind === 'curse' || move.kind === 'seal') return 'curse';
  return 'buff';
}
