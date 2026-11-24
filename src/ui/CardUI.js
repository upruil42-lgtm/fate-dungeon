import { CARDS, costLabel } from '../data/cards.js';

const TYPE_LABEL = { attack: 'attack', defend: 'guard', skill: 'skill', curse: 'curse' };

export function cardEl(cardId, { index = -1, playable = true, selected = false, ready = false } = {}) {
  const card = CARDS[cardId];
  if (!card) return document.createElement('div');
  const el = document.createElement('div');
  el.className = `card ${card.type}`;
  if (!playable) el.classList.add('unplayable');
  if (selected) el.classList.add('selected');
  if (ready) el.classList.add('ready');
  if (index >= 0) el.dataset.index = index;

  const cost = costLabel(card.cost);
  el.innerHTML = `
    <div class="cost${card.cost && card.cost.n === 0 ? ' free' : ''}">${cost}</div>
    <div class="cname">${card.name}</div>
    <div class="cdesc">${card.desc}</div>
    <div class="ctype">${TYPE_LABEL[card.type] || ''}</div>
  `;
  return el;
}

export function tinyCard(cardId) {
  const card = CARDS[cardId];
  const el = document.createElement('div');
  el.className = `card ${card.type}`;
  el.innerHTML = `<div class="cname">${card.name}</div><div class="cdesc">${card.desc}</div>`;
  return el;
}
