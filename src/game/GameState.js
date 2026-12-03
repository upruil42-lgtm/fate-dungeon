import { CHARACTERS, DEFAULT_CHARACTER_ID } from '../data/characters.js';
import { REWARD_POOL, cardPrice, CARDS } from '../data/cards.js';
import { RELIC_POOL } from '../data/relics.js';
import { CONTRACTS, MAX_CONTRACTS } from '../data/contracts.js';
import { shuffle, pick } from '../util/tween.js';

const NORMAL_POOL = ['slime', 'skeleton', 'bats', 'cultist', 'warlock', 'moslime'];
const ELITE_POOL = ['gargoyle', 'golem'];

export const NODE_META = {
  battle:   { icon: '⚔', label: '战斗' },
  elite:    { icon: '☠', label: '精英' },
  campfire: { icon: '✦', label: '篝火' },
  shop:     { icon: '⚖', label: '商店' },
  treasure: { icon: '◈', label: '宝箱' },
  event:    { icon: '?', label: '事件' },
  boss:     { icon: '♛', label: 'BOSS' }
};

// 12 层分支 + 1 层 Boss。每层 2~5 个节点，横向也大范围分岔。
const ROW_COUNTS = [2, 3, 4, 3, 5, 3, 4, 3, 5, 3, 4, 2];
const LAST_ROW = ROW_COUNTS.length - 1;

const rnd = n => Math.floor(Math.random() * n);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function buildTypes() {
  const rows = ROW_COUNTS.map(n => new Array(n).fill('battle'));
  const used = { elite: 0, shop: 0, treasure: 0, campfire: 0, event: 0 };
  const shopRows = new Set();
  const campRows = new Set();

  for (let r = 1; r <= LAST_ROW; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      if (r === LAST_ROW) { rows[r][c] = 'campfire'; continue; }

      const opts = [];
      const add = (t, w) => { for (let i = 0; i < w; i++) opts.push(t); };
      add('battle', Math.max(3, 9 - r));
      add('event', r < 5 ? 6 : 3);
      if (r >= 2 && used.elite < 4) add('elite', 4);
      if (r >= 2 && used.shop < 3 && !shopRows.has(r)) add('shop', 3);
      if (used.treasure < 4 && r >= 1) add('treasure', 3);
      if (r >= 2 && used.campfire < 3 && !campRows.has(r) && !campRows.has(r - 1)) add('campfire', 3);

      const t = opts[rnd(opts.length)];
      rows[r][c] = t;
      used[t]++;
      if (t === 'shop') shopRows.add(r);
      if (t === 'campfire') campRows.add(r);
    }
  }

  // 保底：至少 1 个精英、1 个商店、2 个事件
  const replaceSome = (type, need, fromRow) => {
    let missing = need - used[type];
    for (let r = fromRow; r < LAST_ROW && missing > 0; r++) {
      for (let c = 0; c < rows[r].length && missing > 0; c++) {
        if (rows[r][c] === 'battle') { rows[r][c] = type; missing--; }
      }
    }
  };
  if (!used.elite) replaceSome('elite', 2, 3);
  if (!used.shop) replaceSome('shop', 1, 2);
  if (used.event < 3) replaceSome('event', 3, 1);
  return rows;
}

function linkRows(a, b) {
  const n = a.length, m = b.length;
  if (!n || !m) return;
  const seen = new Set();
  const add = (i, j) => {
    const k = `${i}:${j}`;
    if (seen.has(k)) return;
    seen.add(k);
    a[i].next.push(b[j].id);
  };
  const mapIndex = (i, from, to) => (from === 1 ? 0 : Math.round((i * (to - 1)) / (from - 1)));

  for (let j = 0; j < m; j++) add(mapIndex(j, m, n), j);
  for (let i = 0; i < n; i++) add(i, mapIndex(i, n, m));
}

function enemyFor(type) {
  if (type === 'elite') return ELITE_POOL[rnd(ELITE_POOL.length)];
  if (type === 'boss') return 'fateDice';
  return NORMAL_POOL[rnd(NORMAL_POOL.length)];
}

export function buildMap() {
  const types = buildTypes();
  const rows = types.map((list, r) => list.map((type, i) => {
    const n = list.length;
    const jitter = n === 1 ? 0 : (Math.random() - 0.5) * 0.07;
    return {
      id: `n${r}-${i}`,
      row: r,
      col: clamp((i + 0.5) / n + jitter, 0.07, 0.93),
      type,
      enemy: enemyFor(type),
      next: []
    };
  }));

  const bossRow = [{
    id: 'boss', row: rows.length, col: 0.5, type: 'boss', enemy: 'fateDice', next: []
  }];

  for (let r = 0; r < rows.length - 1; r++) linkRows(rows[r], rows[r + 1]);
  linkRows(rows[rows.length - 1], bossRow);

  const all = [...rows, bossRow];
  return { rows: all, totalRows: all.length };
}

export function newRun(characterId = DEFAULT_CHARACTER_ID, contractIds = []) {
  const character = CHARACTERS[characterId] || CHARACTERS[DEFAULT_CHARACTER_ID];
  const map = buildMap();
  const run = {
    character,
    hp: character.hp,
    maxHp: character.hp,
    gold: 60,
    deck: character.deck.slice(),
    relics: [],
    diceDefs: character.dice.map(d => ({ ...d })),
    map,
    pos: null,
    path: [],
    available: map.rows[0].map(n => n.id),
    stats: { kills: 0, turns: 0 },
    // 挑战契约：选中的契约 id 集合 + 效果标记位
    contracts: {},
    contractIds: []
  };
  // 最多应用 MAX_CONTRACTS 个，忽略非法 id
  const chosen = (Array.isArray(contractIds) ? contractIds : [])
    .filter(id => CONTRACTS[id])
    .slice(0, MAX_CONTRACTS);
  for (const id of chosen) {
    CONTRACTS[id].apply(run);
    run.contractIds.push(id);
  }
  run.hp = Math.min(run.hp, run.maxHp);
  return run;
}

export function findNode(run, id) {
  if (!id) return null;
  for (const row of run.map.rows) {
    for (const n of row) if (n.id === id) return n;
  }
  return null;
}

export function currentNode(run) {
  return findNode(run, run.pos);
}

export function nodeState(run, node) {
  if (run.path.includes(node.id)) return 'done';
  if (node.id === run.pos) return 'current';
  return run.available.includes(node.id) ? 'available' : 'locked';
}

export function enter(run, id) {
  if (!run.available.includes(id)) return null;
  run.pos = id;
  return findNode(run, id);
}

export function advance(run) {
  const node = currentNode(run);
  if (!node) return;
  if (!run.path.includes(node.id)) run.path.push(node.id);
  run.available = node.next.slice();
}

export function floorLabel(run) {
  const node = currentNode(run);
  const row = node ? node.row + 1 : 1;
  return `第 ${row} / ${run.map.totalRows} 层`;
}

export function rewardPool(run) {
  const extra = (run.character && run.character.rewardExtra) || [];
  return [...new Set([...REWARD_POOL, ...extra])];
}

export function rollCardRewards(run, count = 3) {
  const extra = (run.character && run.character.rewardExtra) || [];
  let pool = shuffle(rewardPool(run).filter(id => !run.deck.includes(id)));
  // 薄卡组契约：稀有牌权重翻倍（把稀有牌在池里复制一份再洗牌）
  if (run.contracts && run.contracts.thinDeck) {
    const rare = pool.filter(id => CARDS[id] && CARDS[id].rarity === 'rare');
    pool = shuffle([...pool, ...rare]);
  }
  // 流派保障：至少 1 张来自角色专属池，让构筑方向聚焦
  const style = pool.find(id => extra.includes(id));
  const cards = style ? [style, ...pool.filter(id => id !== style)] : pool;
  // 去重（稀有牌复制后可能同名进结果），补足到 count
  const uniq = [...new Set(cards)];
  if (uniq.length < count) {
    for (const id of shuffle(rewardPool(run))) {
      if (uniq.length >= count) break;
      if (!uniq.includes(id)) uniq.push(id);
    }
  }
  return uniq.slice(0, count);
}

export function rollRelic(run) {
  const avail = RELIC_POOL.filter(id => !run.relics.includes(id));
  if (!avail.length) return null;
  return pick(avail);
}

export function applyRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'stoneHeart') {
    run.maxHp += 15;
    run.hp = Math.min(run.maxHp, run.hp + 15);
  }
}

export function rollShop(run) {
  const pool = shuffle(rewardPool(run).filter(id => !run.deck.includes(id)));
  const cards = pool.slice(0, 3).map(id => ({ id, price: cardPrice(id) }));
  const relic = rollRelic(run);
  return {
    cards,
    relic: relic ? { id: relic, price: 105 + rnd(20) } : null,
    removePrice: 55 + rnd(16)
  };
}

export function goldReward(node) {
  const base = node.type === 'elite' ? 34 : node.type === 'boss' ? 60 : 15;
  return base + rnd(9);
}
