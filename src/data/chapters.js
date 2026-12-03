// 章节地图：一局分四章，每章「3 层随机分支 + 1 章末守卫」。
// 每章有自己的敌人池、事件池、专属规则与氛围文案；守卫复用现有贴片升格，零新美术。
// 章节规则是世界固有特性（进入即生效），与玩家自选的「挑战契约」是两个系统。

export const CHAPTERS = [
  {
    id: 'corridor',
    name: '腐化回廊',
    subtitle: '第一幕',
    flavor: '水声从黑暗深处传来。这里的每一块石头，都在缓慢地呼吸。',
    enemies: ['slime', 'moslime', 'skeleton', 'bats'],
    events: ['spring', 'grave', 'cliffNest', 'diceSmith', 'gambler'],
    guardian: 'rotLord',
    guardianName: '腐化之主',
    modifier: {},
    ruleName: '无特殊规则',
    ruleText: '这里是地牢的入口。熟悉你的骰子与牌。',
    hpScale: 1.0,
    rows: [2, 3, 2],
    tint: 'var(--viz-series-7)'
  },
  {
    id: 'altar',
    name: '血月祭坛',
    subtitle: '第二幕',
    flavor: '月光照进来的时候是红的。祭坛上还留着上一位冒险者的名字。',
    enemies: ['bats', 'cultist', 'warlock', 'skeleton'],
    events: ['altar', 'curseChest', 'hourglassAltar', 'hermit'],
    guardian: 'bloodPriest',
    guardianName: '血月大祭司',
    modifier: { enemyDmg: 1 },
    ruleName: '血月侵蚀',
    ruleText: '所有敌人的攻击 +1。杀得越慢，流得越多。',
    hpScale: 1.12,
    rows: [2, 3, 2],
    tint: 'var(--viz-series-8)'
  },
  {
    id: 'crypt',
    name: '骰之墓窟',
    subtitle: '第三幕',
    flavor: '成千上万颗骰子堆成山。它们在你走近时，一起轻轻转动。',
    enemies: ['gargoyle', 'golem', 'warlock', 'cultist'],
    events: ['starShrine', 'diceCup', 'blackMarket'],
    guardian: 'diceKing',
    guardianName: '骰魔像王',
    modifier: { rerollPerTurn: -1, relicBonus: 1 },
    ruleName: '墓窟之塞',
    ruleText: '每回合重投上限 -1，但精英与守卫额外掉落 1 件遗物。',
    hpScale: 1.25,
    rows: [2, 3, 2],
    tint: 'var(--viz-series-9)'
  },
  {
    id: 'throne',
    name: '命运王座',
    subtitle: '终幕',
    flavor: '骰子停在半空，没有落下。命运正看着你，等你先出手。',
    enemies: ['slime', 'skeleton', 'bats', 'cultist', 'warlock', 'moslime', 'gargoyle', 'golem'],
    events: ['abyss', 'gambler', 'altar'],
    guardian: 'fateDice',
    guardianName: '命运之骰',
    modifier: { enemyHp: 1.2, goldMult: 1.5 },
    ruleName: '王座的赌注',
    ruleText: '敌人生命 +20%，但所有金币奖励 +50%。',
    hpScale: 1.4,
    rows: [2, 3, 2],
    tint: 'var(--viz-series-6)'
  }
];

export const CHAPTER_COUNT = CHAPTERS.length;
export const ROWS_PER_CHAPTER = 4; // 3 层分支 + 1 守卫

export function chapterOf(node) {
  return node && typeof node.chapter === 'number' ? node.chapter : 0;
}

export function modifierOf(chapter) {
  const cfg = CHAPTERS[chapter] || CHAPTERS[0];
  return cfg.modifier || {};
}

export function isFinalChapter(chapter) {
  return chapter === CHAPTER_COUNT - 1;
}
