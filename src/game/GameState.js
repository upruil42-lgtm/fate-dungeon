import { CHARACTERS, DEFAULT_CHARACTER_ID } from '../data/characters.js';
import { REWARD_POOL, cardPrice, CARDS } from '../data/cards.js';
import { RELICS, RELIC_POOL, RELIC_SETS, activeSets } from '../data/relics.js';
import { CONTRACTS, MAX_CONTRACTS } from '../data/contracts.js';
import { CHAPTERS, ROWS_PER_CHAPTER, isFinalChapter } from '../data/chapters.js';
import { shuffle, pick } from '../util/tween.js';

export const NODE_META = {
  battle:   { icon: '⚔', label: '战斗' },
  elite:    { icon: '☠', label: '精英' },
  campfire: { icon: '✦', label: '篝火' },
  shop:     { icon: '⚖', label: '商店' },
  treasure: { icon: '◈', label: '宝箱' },
  event:    { icon: '?', label: '事件' },
  boss:     { icon: '♛', label: 'BOSS' }
};

const rnd = n => Math.floor(Math.random() * n);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 每章内部 3 层分支的节点类型：不刷精英（精英只在章末守卫位），
// 保证「本章敌人池 = 本章氛围」，事件也只从本章事件池里抽。
function buildChapterTypes(ch) {
  const cfg = CHAPTERS[ch];
  const counts = cfg.rows;
  const rows = counts.map(n => new Array(n).fill('battle'));
  const used = { shop: 0, treasure: 0, campfire: 0, event: 0 };

  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const opts = [];
      const add = (t, w) => { for (let i = 0; i < w; i++) opts.push(t); };
      add('battle', Math.max(4, 10 - r * 2));
      add('event', 3);
      if (used.shop < 1 && r >= 1) add('shop', 3);
      if (used.treasure < 1) add('treasure', 3);
      if (used.campfire < 1 && r >= 1) add('campfire', 3);

      const t = opts[rnd(opts.length)];
      rows[r][c] = t;
      if (used[t] !== undefined) used[t]++;
    }
  }
  // 保底：每章至少 1 个事件、1 个商店、1 个篝火（第 1 层不刷篝火/商店）
  const ensure = (type, fromRow) => {
    if (used[type] > 0) return;
    for (let r = fromRow; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        if (rows[r][c] === 'battle') { rows[r][c] = type; used[type]++; return; }
      }
    }
  };
  ensure('event', 0);
  ensure('shop', 1);
  ensure('campfire', 1);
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

function enemyFor(type, chapter) {
  const cfg = CHAPTERS[chapter] || CHAPTERS[0];
  return cfg.enemies[rnd(cfg.enemies.length)];
}

export function buildMap() {
  const rows = [];
  let rowOffset = 0;
  let prevGuardian = null;

  for (let ch = 0; ch < CHAPTERS.length; ch++) {
    const cfg = CHAPTERS[ch];
    const types = buildChapterTypes(ch);
    const chapterRows = types.map((list, r) => list.map((type, i) => {
      const n = list.length;
      const jitter = n === 1 ? 0 : (Math.random() - 0.5) * 0.07;
      return {
        id: `n${rowOffset + r}-${i}`,
        row: rowOffset + r,
        chapter: ch,
        col: clamp((i + 0.5) / n + jitter, 0.07, 0.93),
        type,
        enemy: enemyFor(type, ch),
        next: []
      };
    }));

    for (let r = 0; r < chapterRows.length - 1; r++) linkRows(chapterRows[r], chapterRows[r + 1]);
    // 上一章守卫 → 本章首层：串起整条路线
    if (prevGuardian) linkRows(prevGuardian, chapterRows[0]);
    rows.push(...chapterRows);
    rowOffset += chapterRows.length;

    // 章末守卫：最终章是命运之骰（保留 type='boss'），前三章是精英守卫
    const final = isFinalChapter(ch);
    const guardianRow = [{
      id: final ? 'boss' : `guardian-${ch}`,
      row: rowOffset,
      chapter: ch,
      col: 0.5,
      type: final ? 'boss' : 'elite',
      guardian: true,
      guardianName: cfg.guardianName,
      enemy: cfg.guardian,
      next: []
    }];
    linkRows(chapterRows[chapterRows.length - 1], guardianRow);
    rows.push(guardianRow);
    rowOffset += 1;
    prevGuardian = guardianRow;
  }

  return { rows, totalRows: rows.length, chapters: CHAPTERS.map(c => ({ id: c.id, name: c.name })) };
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
  if (!node) return CHAPTERS[0].name;
  const ch = CHAPTERS[node.chapter] || CHAPTERS[0];
  if (node.guardian) return `${ch.name} · 章末守卫`;
  const firstRowOfChapter = run.map.rows.find(r => r[0] && r[0].chapter === node.chapter);
  const local = firstRowOfChapter ? node.row - firstRowOfChapter[0].row + 1 : 1;
  return `${ch.name} · ${local}/${ch.rows.length + 1}`;
}

export function chapterOfNode(node) {
  return node && typeof node.chapter === 'number' ? node.chapter : 0;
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
  // 套装趋同：已持有同套装的其他遗物时，该套装剩余成员权重 ×4，
  // 让"收集套装"成为可追求的目标，而不是纯随机撞运气。
  const weighted = [];
  for (const id of avail) {
    const setId = RELICS[id] && RELICS[id].set;
    const inProgress = setId && RELIC_SETS[setId].members.some(m => m !== id && run.relics.includes(m));
    const w = inProgress ? 4 : 1;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  return pick(weighted);
}

// 返回本次新激活的套装对象数组（供 UI 弹提示）；无效/重复遗物返回空数组
export function applyRelic(run, id) {
  if (!id || !RELICS[id] || run.relics.includes(id)) return [];
  const before = new Set(activeSets(run).map(s => s.id));
  run.relics.push(id);
  if (id === 'stoneHeart') {
    run.maxHp += 15;
    run.hp = Math.min(run.maxHp, run.hp + 15);
  }
  return activeSets(run).filter(s => !before.has(s.id));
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
