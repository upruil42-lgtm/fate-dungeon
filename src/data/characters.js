// 六个角色的差异集中在三处：骰袋配色、被动规则、起始卡组。
// rewardExtra 是该角色独有的奖励池补充牌，保证每个人的构筑方向不同。
export const CHARACTERS = {
  gambler: {
    id: 'gambler',
    name: '赌徒',
    title: '命运的信徒',
    color: '#d4a24c',
    hp: 60,
    dice: [
      { color: 'red', faces: 6 },
      { color: 'blue', faces: 6 },
      { color: 'green', faces: 6 }
    ],
    rerollBonus: 1,
    rerollTurnCap: 3,
    passiveName: '赌运',
    passiveDesc: '每场战斗的重投次数 +4，且每回合可重投 3 次（其他人 2 次）。',
    activeName: '命运重掷',
    activeDesc: '重投所有未锁定的骰子（不消耗重投次数）。每场战斗 3 次。',
    activeUses: 3,
    blurb: '三色平衡，靠重投把烂骰救回来。重投是全队共享的稀缺资源，你比别人多一倍余量。',
    deck: [
      'slash', 'slash', 'slash',
      'guard', 'guard', 'guard',
      'thrust', 'thrust',
      'insight', 'luckyStrike'
    ],
    rewardExtra: ['doubleOrNothing', 'allIn', 'wildsurge']
  },

  warden: {
    id: 'warden',
    name: '铁卫',
    title: '沉默的守门人',
    color: '#6f95c4',
    hp: 76,
    dice: [
      { color: 'blue', faces: 6 },
      { color: 'blue', faces: 6 },
      { color: 'red', faces: 6 }
    ],
    keepBlock: 0.5,
    passiveName: '壁垒',
    passiveDesc: '回合开始时保留一半格挡（向下取整）。',
    activeName: '铁壁姿态',
    activeDesc: '当前格挡立即翻倍。需要手里已有格挡，每场战斗 2 次。',
    activeUses: 2,
    blurb: '没有绿骰，靠双蓝骰堆格挡。盾就是你的第二套血条，反震把它变成刀。',
    deck: [
      'guard', 'guard', 'guard',
      'slash', 'slash', 'thrust',
      'ironWall', 'bulwark',
      'retaliate', 'thorns'
    ],
    rewardExtra: ['bulwark', 'retaliate', 'aegis']
  },

  zealot: {
    id: 'zealot',
    name: '血誓者',
    title: '与自己为敌',
    color: '#c2453f',
    hp: 50,
    dice: [
      { color: 'red', faces: 6 },
      { color: 'red', faces: 6 },
      { color: 'green', faces: 6 }
    ],
    lowHpBonus: 0.4,
    passiveName: '血怒',
    passiveDesc: '生命低于一半时，造成的伤害 +40%。',
    activeName: '鲜血献祭',
    activeDesc: '失去 3 点生命，立即抽 2 张牌。每场战斗 3 次。',
    activeUses: 3,
    blurb: '双红骰，血量最低。掉血不是失误，是启动条件——但别忘了算好下一次挨打。',
    deck: [
      'bloodEdge', 'bloodEdge',
      'slash', 'slash', 'slash',
      'thrust',
      'guard', 'guard',
      'bloodPact',
      'gluttony'
    ],
    rewardExtra: ['bloodRush', 'martyr', 'bloodEdge']
  },

  plague: {
    id: 'plague',
    name: '瘟疫使者',
    title: '与腐朽同行',
    color: '#7ab648',
    hp: 62,
    dice: [
      { color: 'green', faces: 6 },
      { color: 'green', faces: 6 },
      { color: 'blue', faces: 6 }
    ],
    poisonBonus: 1,
    plagueAura: 1,
    passiveName: '腐化',
    passiveDesc: '你施加的中毒 +1 层；从第 2 回合起，每回合开始敌人额外获得 1 层中毒。',
    activeName: '瘟疫爆发',
    activeDesc: '敌人立即获得 5 层中毒。每场战斗 2 次。',
    activeUses: 2,
    blurb: '双绿骰优势投掷。你不需要打得狠——让毒自己替你工作，拖得越久越致命。',
    deck: [
      'venomBlade', 'venomBlade',
      'slash', 'slash',
      'guard', 'guard',
      'spores', 'spores',
      'corrupt', 'toxicCoil'
    ],
    rewardExtra: ['corrupt', 'plagueWave', 'sporeBurst', 'toxicCoil']
  },

  astral: {
    id: 'astral',
    name: '星卜师',
    title: '读骰子的人',
    color: '#9d7fc7',
    hp: 64,
    dice: [
      { color: 'blue', faces: 6 },
      { color: 'green', faces: 6 },
      { color: 'purple', faces: 6 }
    ],
    starPull: 1,
    passiveName: '星引',
    passiveDesc: '每回合投骰后，点数最低的一颗骰 +1。紫骰触发所有颜色加成。',
    activeName: '星之指引',
    activeDesc: '所有未锁定的骰子点数 +1。每场战斗 3 次。',
    activeUses: 3,
    blurb: '手里有一颗万能紫骰。你不是在掷骰子，是在把它们摆成你想要的样子。',
    deck: [
      'guard', 'guard',
      'slash', 'slash',
      'starMap', 'starMap',
      'prophecy', 'meteor',
      'thrust', 'recolor'
    ],
    rewardExtra: ['starMap', 'meteor', 'destinyEye', 'astralGuard']
  },

  berserker: {
    id: 'berserker',
    name: '狂战士',
    title: '三颗红骰的主人',
    color: '#e06a3f',
    hp: 58,
    dice: [
      { color: 'red', faces: 6 },
      { color: 'red', faces: 6 },
      { color: 'red', faces: 6 }
    ],
    ragePerAttack: 1,
    passiveName: '战意',
    passiveDesc: '每打出一张攻击牌，获得 1 战意（本场持续）。攻击伤害 +战意值。',
    activeName: '狂怒爆发',
    activeDesc: '立即获得 3 点战意。每场战斗 2 次。',
    activeUses: 2,
    blurb: '三颗红骰，没有蓝。你的防御是「在敌人打死你之前先打死它」。',
    deck: [
      'slash', 'slash', 'slash',
      'cleave', 'bloodEdge', 'heavySlash',
      'guard', 'guard',
      'warHorn', 'ironBlood'
    ],
    rewardExtra: ['cleave', 'warHorn', 'berserkBlade', 'ironBlood']
  }
};

export const CHARACTER_IDS = ['gambler', 'warden', 'zealot', 'plague', 'astral', 'berserker'];
export const DEFAULT_CHARACTER_ID = 'gambler';
