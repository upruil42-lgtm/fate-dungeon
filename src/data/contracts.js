// 挑战契约：开局自选 0~2 个负面条件，换取强力收益。
// 纯规则系统，零新美术。每个契约包含：负面效果（代价）+ 收益效果（回报）。
// 效果通过 newRun 的标记写入 run，再由 BattleSystem / GameState / main 读取。

export const CONTRACTS = {
  glassHeart: {
    id: 'glassHeart',
    name: '玻璃心',
    icon: '◇',
    cost: '最大生命 -20',
    gain: '所有攻击牌伤害 +3',
    desc: '脆弱的心脏，每次挥砍都拼上性命。',
    apply(run) {
      run.maxHp = Math.max(20, run.maxHp - 20);
      run.hp = run.maxHp;
      run.contracts.glassHeart = true;
    }
  },

  diceHell: {
    id: 'diceHell',
    name: '骰狱',
    icon: '▦',
    cost: '起始少 1 颗骰子',
    gain: '每回合多抽 1 张牌，且重投上限 +1',
    desc: '被夺走一颗骰子，却换来了更快的牌流。',
    apply(run) {
      // 保留至少 2 颗骰，否则多数卡无法支付
      if (run.diceDefs.length > 2) run.diceDefs.shift();
      run.contracts.diceHell = true;
    }
  },

  curseBlood: {
    id: 'curseBlood',
    name: '诅咒之血',
    icon: '♥',
    cost: '每回合开始失去 2 点生命',
    gain: '获得金币 +50%',
    desc: '每一滴血，都在为你的财富定价。',
    apply(run) {
      // main.js 已有 goldBoost 乘数（原为遗物预留），此处启用
      run.goldBoost = (run.goldBoost || 1) * 1.5;
      run.contracts.curseBlood = true;
    }
  },

  thinDeck: {
    id: 'thinDeck',
    name: '薄卡组',
    icon: '▤',
    cost: '起始卡组减半',
    gain: '卡牌奖励更易出现稀有牌',
    desc: '牌越少，每一张都越珍贵。',
    apply(run) {
      // 保留至少 5 张，避免卡组循环断裂
      const half = Math.max(5, Math.ceil(run.deck.length / 2));
      run.deck = run.deck.slice(0, half);
      run.contracts.thinDeck = true;
    }
  }
};

export const CONTRACT_IDS = Object.keys(CONTRACTS);
export const MAX_CONTRACTS = 2;
