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
