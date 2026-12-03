import { COLORS } from '../data/dice.js';

let uidSeq = 1;

export function makeDie(color, maxFace = 6) {
  return {
    uid: uidSeq++,
    color,
    value: 1,
    maxFace,
    locked: false,
    sealed: false,
    temp: false
  };
}

export function createPool(defs) {
  return defs.map(d => makeDie(d.color, d.faces || 6));
}

// 绿骰 = 技巧骰：投掷取两次中的较高值（优势）
export function rollValue(die) {
  let v = 1 + Math.floor(Math.random() * die.maxFace);
  if (die.color === 'green' && die.maxFace > 1) {
    const second = 1 + Math.floor(Math.random() * die.maxFace);
    if (second > v) v = second;
  }
  return v;
}

function combos(arr, k) {
  const out = [];
  const cur = [];
  (function walk(start) {
    if (cur.length === k) { out.push(cur.slice()); return; }
    for (let i = start; i < arr.length; i++) {
      cur.push(arr[i]);
      walk(i + 1);
      cur.pop();
    }
  })(0);
  return out;
}

function matches(cost, sel) {
  if (cost.same) {
    return sel.length === cost.n && sel.every(d => d.value === sel[0].value);
  }
  if (cost.min != null) {
    return sel.length === cost.n && sel.some(d => d.value >= cost.min);
  }
  if (cost.total != null) {
    return sel.reduce((s, d) => s + d.value, 0) >= cost.total;
  }
  return sel.length === cost.n;
}

// 返回所有满足费用的骰子组合（玩家手动挑，不自动选）
export function validSelections(cost, dice) {
  if (!cost) return [];
  if (cost.n === 0) return [[]];
  const usable = dice.filter(d => !d.sealed);
  if (cost.total != null) {
    const out = [];
    for (let k = 1; k <= Math.min(3, usable.length); k++) {
      for (const c of combos(usable, k)) {
        if (matches(cost, c)) out.push(c);
      }
    }
    return out;
  }
  if (cost.n > usable.length) return [];
  return combos(usable, cost.n).filter(c => matches(cost, c));
}

export function isPayable(cost, dice) {
  if (!cost) return false;
  if (cost.n === 0) return true;
  return validSelections(cost, dice).length > 0;
}

export function selectionValid(cost, sel, dice) {
  if (!cost) return false;
  if (cost.n === 0) return sel.length === 0;
  if (sel.some(d => d.sealed)) return false;
  const keys = new Set(dice.map(d => d.uid));
  if (sel.some(d => !keys.has(d.uid))) return false;
  return matches(cost, sel);
}

export function sumDice(sel) {
  return sel.reduce((s, d) => s + d.value, 0);
}

export function colorsOf(sel) {
  return new Set(sel.map(d => d.color));
}

export function greenCount(sel) {
  return sel.filter(d => d.color === 'green').length;
}

export const GREEN_RULE = '绿骰：投掷取两次较高值；支付时本回合 +1 重投（每回合最多 2 次）。';

export function dieLabel(d) {
  return `${COLORS[d.color].name}${d.value}`;
}

// ---------- 骰型系统（Dice Pattern）----------
// 强度从高到低：大顺 > 三条 > 顺子 > 对子 > 散牌
export const PATTERN_INFO = {
  high:     { name: '散牌', icon: '·',   desc: '无加成',                  badge: '无加成',       rank: 0 },
  pair:     { name: '对子', icon: '●●',  desc: '首张伤害+2 / 格挡+3',     badge: '伤+2/挡+3',    rank: 1 },
  straight: { name: '顺子', icon: '≡',   desc: '首张抽 1 张牌',           badge: '抽1',          rank: 2 },
  triple:   { name: '三条', icon: '●●●', desc: '首张伤害+6 / 格挡+8',     badge: '伤+6/挡+8',    rank: 3 },
  grand:    { name: '大顺', icon: '★',   desc: '首张抽 1 + 本回合重投+1', badge: '抽1·重投+1',   rank: 4 }
};

// 点数集合里是否存在长度 >= n 的连续段（只要求各点数都出现，不要求骰子相邻）
function hasRun(values, n) {
  const set = new Set(values);
  let best = 0;
  for (const v of set) {
    if (set.has(v - 1)) continue; // 只从段首开始数
    let len = 1;
    while (set.has(v + len)) len++;
    if (len > best) best = len;
  }
  return best >= n;
}

// 传入骰子数组，返回骰型 id。封印骰不参与判定；骰子数可变（临时骰/遗物骰/8 面骰）
export function patternOf(dice) {
  const vals = (dice || []).filter(d => !d.sealed).map(d => d.value);
  if (vals.length < 2) return 'high';
  const counts = new Map();
  for (const v of vals) counts.set(v, (counts.get(v) || 0) + 1);
  const maxSame = Math.max(...counts.values());
  const set = new Set(vals);

  // 大顺：4-5-6 齐备（方案定义），或任意 4 连（含 8 面骰的 5-6-7-8）
  if ((set.has(4) && set.has(5) && set.has(6)) || hasRun(vals, 4)) return 'grand';
  // 三条：至少 3 颗同点
  if (maxSame >= 3) return 'triple';
  // 顺子：至少 3 连
  if (hasRun(vals, 3)) return 'straight';
  // 对子：至少 2 颗同点
  if (maxSame >= 2) return 'pair';
  return 'high';
}
