import { NODE_META, findNode, nodeState, floorLabel } from '../game/GameState.js';
import { cardEl } from './CardUI.js';
import { CARDS } from '../data/cards.js';
import { RELICS, RELIC_SETS, activeSets } from '../data/relics.js';
import { CHARACTERS, CHARACTER_IDS } from '../data/characters.js';
import { COLORS } from '../data/dice.js';
import { CONTRACTS, CONTRACT_IDS, MAX_CONTRACTS } from '../data/contracts.js';
import { CHAPTERS } from '../data/chapters.js';

function h(tag, cls, html) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (html != null) el.innerHTML = html;
  return el;
}

// 遗物卡片的套装角标（散件返回空串）
function relicSetNote(id) {
  const setId = RELICS[id] && RELICS[id].set;
  if (!setId) return '';
  const s = RELIC_SETS[setId];
  return `<div class="relic-set-note">${s.icon} ${s.name} 组件 · 集齐：${s.bonusShort}</div>`;
}

/* ---------------- 标题 / 角色选择 ---------------- */

export function buildTitle(onStart) {
  const el = h('div', 'screen');
  el.appendChild(h('h2', null, '命　运　地　牢'));
  el.appendChild(h('div', 'sub', '投骰 · 打牌 · 深入地牢'));

  const rules = h('div', 'rules');
  rules.innerHTML = `
    <div><b>骰子就是费用。</b>每回合按点数付牌，点数越大的骰越值钱。</div>
    <div><b>红</b> 攻击加成　<b class="em-blue">蓝</b> 防御加成　<b class="em-green">绿</b> 投掷取高，支付后 +1 重投</div>
    <div><b>格挡</b> 每回合清空，<b>易伤</b> 让敌人多吃 50%，<b>虚弱</b> 让敌人少打 25%。</div>
  `;
  el.appendChild(rules);

  const btn = h('button', 'btn primary', '开始一局');
  btn.onclick = onStart;
  el.appendChild(btn);
  return el;
}

export function buildCharacters(onPick) {
  const el = h('div', 'screen char-screen');
  el.appendChild(h('h2', null, '选择你的赌注'));
  el.appendChild(h('div', 'sub', '每个角色的骰袋、被动和起始卡组都不一样'));

  const row = h('div', 'char-row');
  CHARACTER_IDS.forEach(id => {
    const c = CHARACTERS[id];
    const box = h('div', 'char-card');
    box.style.setProperty('--accent', c.color);

    const dice = c.dice.map(d =>
      `<span class="mini-die" style="--dc:${COLORS[d.color].css}">${COLORS[d.color].name}</span>`
    ).join('');

    box.innerHTML = `
      <img class="cc-art" data-asset="assets/characters/${id}.webp" alt="${c.name}" loading="eager">
      <div class="cc-name">${c.name}</div>
      <div class="cc-title">${c.title}</div>
      <div class="cc-dice">${dice}<span class="cc-hp">${c.hp} HP</span></div>
      <div class="cc-passive"><span>${c.passiveName}</span>${c.passiveDesc}</div>
      <div class="cc-blurb">${c.blurb}</div>
      <div class="cc-deck">起始卡组 · ${c.deck.length} 张：${
        [...new Set(c.deck)].slice(0, 4).map(k => CARDS[k].name).join(' / ')
      }</div>
    `;
    box.onclick = () => onPick(id);
    row.appendChild(box);
  });
  el.appendChild(row);
  el.appendChild(h('div', 'sub', '点击角色查看详情'));
  return el;
}

// 角色详情页：大立绘 + 完整被动/风格/起始卡组解释
export function buildCharDetail(id, onBack, onPick) {
  const c = CHARACTERS[id];
  const el = h('div', 'screen char-detail');
  el.style.setProperty('--accent', c.color);

  const dice = c.dice.map(d =>
    `<span class="mini-die" style="--dc:${COLORS[d.color].css}">${COLORS[d.color].name}</span>`
  ).join('');

  const deckCounts = {};
  c.deck.forEach(k => { deckCounts[k] = (deckCounts[k] || 0) + 1; });
  const deckRows = Object.entries(deckCounts).map(([k, n]) => {
    const card = CARDS[k];
    return `<div class="cd-card">
      <span class="cd-card-name t-${card.type}">${card.name}${n > 1 ? ` ×${n}` : ''}</span>
      <span class="cd-card-desc">${card.desc}</span>
    </div>`;
  }).join('');

  el.innerHTML = `
    <div class="cd-art-wrap">
      <img class="cd-art" data-asset="assets/characters/${id}.webp" alt="${c.name}">
    </div>
    <div class="cd-info">
      <h3 class="cd-name">${c.name}</h3>
      <div class="cd-title">${c.title}</div>
      <div class="cd-dice">${dice}<span class="cc-hp">${c.hp} HP</span></div>
      <div class="cd-section"><h4>被动 · ${c.passiveName}</h4><p>${c.passiveDesc}</p></div>
      <div class="cd-section cd-active"><h4>主动 · ${c.activeName} <span class="cd-uses">×${c.activeUses}/场</span></h4><p>${c.activeDesc}</p></div>
      <div class="cd-section"><h4>玩法风格</h4><p>${c.blurb}</p></div>
      <div class="cd-section cd-contract-sec">
        <h4>挑战契约 <span class="cd-contract-hint">自选 0~${MAX_CONTRACTS} 个 · 负面换强力收益</span></h4>
        <div class="cd-contracts">
          ${CONTRACT_IDS.map(cid => {
            const k = CONTRACTS[cid];
            return `<button class="cd-contract" data-contract="${cid}">
              <span class="ctc-icon">${k.icon}</span>
              <span class="ctc-body">
                <span class="ctc-name">${k.name}</span>
                <span class="ctc-cost">− ${k.cost}</span>
                <span class="ctc-gain">＋ ${k.gain}</span>
              </span>
            </button>`;
          }).join('')}
        </div>
      </div>
      <div class="cd-section cd-deck-sec"><h4>起始卡组（${c.deck.length} 张）</h4><div class="cd-deck">${deckRows}</div></div>
      <div class="cd-actions">
        <button class="btn cd-back">返回</button>
        <button class="btn primary cd-go">以「${c.name}」出发</button>
      </div>
    </div>
  `;
  // 契约多选：最多 MAX_CONTRACTS 个，超限提示
  const selected = new Set();
  const cards = [...el.querySelectorAll('.cd-contract')];
  const sync = () => {
    cards.forEach(b => b.classList.toggle('selected', selected.has(b.dataset.contract)));
    el.querySelector('.cd-contract-hint').textContent = selected.size
      ? `已选 ${selected.size}/${MAX_CONTRACTS} · 负面换强力收益`
      : `自选 0~${MAX_CONTRACTS} 个 · 负面换强力收益`;
  };
  cards.forEach(b => b.addEventListener('click', () => {
    const cid = b.dataset.contract;
    if (selected.has(cid)) selected.delete(cid);
    else if (selected.size < MAX_CONTRACTS) selected.add(cid);
    else {
      // 超限抖动提示
      b.classList.remove('shake');
      void b.offsetWidth;
      b.classList.add('shake');
      return;
    }
    sync();
  }));
  el.querySelector('.cd-back').onclick = onBack;
  el.querySelector('.cd-go').onclick = () => onPick(id, [...selected]);
  return el;
}

// 对局内角色信息面板：run 必传，battle 可选（传入时显示主动剩余次数）
export function buildCharInfo(run, battle, onClose) {
  const c = run.character;
  const el = h('div', 'screen char-info');
  el.style.setProperty('--accent', c.color);

  const dice = c.dice.map(d =>
    `<span class="mini-die" style="--dc:${COLORS[d.color].css}">${COLORS[d.color].name}</span>`
  ).join('');

  const activeRow = c.activeName
    ? `<div class="cd-section cd-active"><h4>主动 · ${c.activeName}${battle ? ` <span class="cd-uses">剩 ${battle.activeLeft} 次</span>` : ''}</h4><p>${c.activeDesc}</p></div>`
    : '';
  const setText = activeSets(run).map(s => `${s.name}（${s.bonusShort}）`).join('、');
  const rerollRow = battle
    ? `<div class="cd-section"><h4>本战状态</h4><p>重投剩余 <b>${battle.rerollPool}</b> 次（每回合至多 ${battle.rerollTurnCap} 次）${run.relics.length ? ` · 遗物：${run.relics.map(id => RELICS[id].name).join('、')}` : ''}${setText ? ` · <b class="em-gold">套装：${setText}</b>` : ''}</p></div>`
    : '';

  el.innerHTML = `
    <div class="ci-panel">
      <div class="ci-head">
        <img class="ci-art" data-asset="assets/characters/${c.id}.webp" alt="${c.name}">
        <div>
          <h3 class="cd-name">${c.name}</h3>
          <div class="cd-title">${c.title}</div>
          <div class="cd-dice">${dice}<span class="cc-hp">${run.hp}/${run.maxHp} HP</span></div>
        </div>
      </div>
      <div class="cd-section"><h4>被动 · ${c.passiveName}</h4><p>${c.passiveDesc}</p></div>
      ${activeRow}
      ${rerollRow}
      <div class="cd-section"><h4>玩法风格</h4><p>${c.blurb}</p></div>
      <button class="btn primary ci-close">返回</button>
    </div>
  `;
  el.querySelector('.ci-close').onclick = onClose;
  el.addEventListener('click', ev => { if (ev.target === el) onClose(); });
  return el;
}

/* ---------------- 章节转场 ---------------- */

export function buildChapterTransition(chapter, onContinue) {
  const next = CHAPTERS[chapter + 1] || CHAPTERS[chapter];
  const prev = CHAPTERS[chapter] || CHAPTERS[0];
  const el = h('div', 'screen chapter-transition');
  el.innerHTML = `
    <div class="ct-chapter">${prev.name} · 已征服</div>
    <div class="ct-divider"></div>
    <div class="ct-subtitle">${next.subtitle}</div>
    <h2 class="ct-name">${next.name}</h2>
    <div class="ct-flavor">${next.flavor}</div>
    <div class="ct-rule">
      <div class="ct-rule-label">本章规则 · ${next.ruleName}</div>
      <div class="ct-rule-text">${next.ruleText}</div>
    </div>
  `;
  const btn = h('button', 'btn primary ct-go', '踏入下一幕');
  btn.onclick = onContinue;
  el.appendChild(btn);
  return el;
}

/* ---------------- 地图 ---------------- */

const BOARD_W_MAX = 1500;

export function buildMap(run, onEnter, onDeck, onChar) {
  // 全屏化：宽度撑满视口，行高按剩余高度自动分配，尽量一屏放下不滚动
  const availW = Math.min(BOARD_W_MAX, Math.max(280, window.innerWidth - 20));
  const compact = window.innerWidth < 700;
  const BOARD_W = availW;
  const headH = 46;
  const availH = Math.max(300, window.innerHeight - headH - 28);
  const ROW_H = Math.max(compact ? 56 : 54, Math.min(compact ? 92 : 118, Math.floor(availH / (run.map.totalRows + CHAPTERS.length))));
  const NODE_SIZE = Math.max(compact ? 46 : 44, Math.min(compact ? 54 : 66, ROW_H - 10));
  const BAND_H = compact ? 26 : 34;

  // 每章首行的 row 索引；节点 y 需累加其上方章节带的高度
  const chapterFirstRow = CHAPTERS.map((_, ch) => {
    const row = run.map.rows.find(r => r[0] && r[0].chapter === ch);
    return row ? row[0].row : 0;
  });
  const bandsAbove = row => chapterFirstRow.filter(fr => fr <= row).length;
  const yOf = row => row * ROW_H + bandsAbove(row) * BAND_H;
  const totalH = run.map.totalRows * ROW_H + CHAPTERS.length * BAND_H;
  const curNode = findNode(run, run.pos);
  const curChapter = curNode ? (curNode.chapter || 0) : 0;

  const el = h('div', 'screen map-screen');

  const head = h('div', 'map-head');
  const c = run.character;
  head.innerHTML = `
    <div class="mh-name" style="color:${c.color}">${c.name}</div>
    <div class="mh-info">生命 <b>${run.hp}/${run.maxHp}</b></div>
    <div class="mh-info">金币 <b>${run.gold}</b></div>
    <div class="mh-info">卡组 <b>${run.deck.length}</b></div>
    <div class="mh-info">${run.relics.length ? run.relics.map(id => RELICS[id].icon).join(' ') : '—'}</div>
    <button class="btn tiny mh-char">角色</button>
    <button class="btn tiny mh-deck">卡组</button>
  `;
  el.appendChild(head);
  head.querySelector('.mh-char').onclick = ev => { ev.stopPropagation(); onChar && onChar(); };
  head.querySelector('.mh-deck').onclick = ev => { ev.stopPropagation(); onDeck && onDeck(); };

  const scroll = h('div', 'map-scroll');
  const board = h('div', 'map-board');
  board.style.width = `${BOARD_W}px`;
  board.style.height = `${totalH}px`;

  // 章节带：每章一条，显示章名与规则；当前章高亮，已过章置灰
  CHAPTERS.forEach((cfg, ch) => {
    const band = h('div', 'map-chapter-band'
      + (ch === curChapter ? ' current' : '')
      + (ch < curChapter ? ' passed' : ''));
    band.style.top = `${chapterFirstRow[ch] * ROW_H + ch * BAND_H}px`;
    band.style.width = `${BOARD_W}px`;
    band.style.height = `${BAND_H}px`;
    band.innerHTML = `<span class="mcb-name">${cfg.subtitle} · ${cfg.name}</span>`
      + `<span class="mcb-rule">${cfg.ruleName}</span>`;
    board.appendChild(band);
  });

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'map-edges');
  svg.setAttribute('width', BOARD_W);
  svg.setAttribute('height', totalH);
  svg.innerHTML = '';
  board.appendChild(svg);

  const posOf = n => ({
    x: n.col * (BOARD_W - NODE_SIZE) + NODE_SIZE / 2,
    y: yOf(n.row) + NODE_SIZE / 2
  });

  // 连线
  for (const row of run.map.rows) {
    for (const n of row) {
      const a = posOf(n);
      for (const nextId of n.next) {
        const t = findNode(run, nextId);
        if (!t) continue;
        const b = posOf(t);
        const active = n.id === run.pos && run.available.includes(t.id);
        const walked = run.path.includes(n.id) && run.path.includes(t.id);
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const mid = (a.y + b.y) / 2;
        path.setAttribute('d', `M ${a.x} ${a.y} C ${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.y}`);
        path.setAttribute('class', 'map-edge' + (active ? ' active' : walked ? ' walked' : ''));
        svg.appendChild(path);
      }
    }
  }

  // 节点
  for (const row of run.map.rows) {
    for (const n of row) {
      const meta = NODE_META[n.type];
      const state = nodeState(run, n);
      const isGuard = !!n.guardian;
      const node = h('div', 'mnode'
        + (n.type === 'boss' ? ' boss' : '')
        + (n.type === 'elite' ? ' elite' : '')
        + (isGuard ? ' guardian' : '')
        + ` ${state}`);
      const p = posOf(n);
      const size = n.type === 'boss' ? NODE_SIZE + 16 : (isGuard ? NODE_SIZE + 8 : NODE_SIZE);
      node.style.left = `${p.x - size / 2}px`;
      node.style.top = `${p.y - size / 2}px`;
      node.style.width = `${size}px`;
      node.style.height = `${size}px`;
      const nodeLabel = isGuard ? (n.guardianName || '守卫') : meta.label;
      node.innerHTML = `<div class="icon">${meta.icon}</div><div class="label">${nodeLabel}</div>`;
      if (state === 'available') {
        node.onclick = () => onEnter(n.id);
      }
      board.appendChild(node);
    }
  }

  scroll.appendChild(board);
  el.appendChild(scroll);

  const legend = h('div', 'map-legend');
  Object.entries(NODE_META).forEach(([, m], i) => {
    if (i > 6) return;
    legend.appendChild(h('span', null, `${m.icon} ${m.label}`));
  });
  el.appendChild(legend);
  el.appendChild(h('div', 'sub', '点击发亮的节点前进'));

  // 自动滚到当前层
  requestAnimationFrame(() => {
    const cur = findNode(run, run.pos);
    const row = cur ? cur.row : 0;
    const avail = run.map.rows.find(r => r.some(n => run.available.includes(n.id)));
    const target = Math.max(0, (avail ? avail[0].row : row) - 2);
    // 锚点取目标行所在章节带的顶部，保证当前章标题始终可见
    scroll.scrollTop = Math.max(0, yOf(target) - BAND_H * (bandsAbove(target) > 0 ? 1 : 0));
  });

  return el;
}

/* ---------------- 奖励 / 篝火 / 卡组 ---------------- */

export function buildReward({ gold, cards, relic, title = '战利品' }, onPick, onSkip) {
  const el = h('div', 'screen');
  el.appendChild(h('h2', null, title));
  el.appendChild(h('div', 'sub', `获得 ${gold} 金币`));

  if (relic) {
    const r = RELICS[relic];
    const chip = h('div', 'choice');
    chip.style.marginBottom = '22px';
    chip.innerHTML = `<div class="ct">遗物 · ${r.name}</div><div class="cd">${r.desc}</div>${relicSetNote(relic)}`;
    el.appendChild(chip);
  }

  const row = h('div', 'reward-row');
  cards.forEach((id, i) => {
    const c = cardEl(id);
    c.onclick = () => onPick(i);
    row.appendChild(c);
  });
  el.appendChild(row);

  const acts = h('div', 'reward-actions');
  const skip = h('button', 'btn', '跳过');
  skip.onclick = onSkip;
  acts.appendChild(skip);
  el.appendChild(acts);
  return el;
}

export function buildCampfire(run, onHeal, onThin, onUpgrade) {
  const el = h('div', 'screen');
  el.appendChild(h('h2', null, '篝火'));
  el.appendChild(h('div', 'sub', '火光映在骰子上，你有时间做一件事'));

  const grid = h('div', 'choice-grid');
  const healAmt = Math.round(run.maxHp * 0.4);
  const heal = h('div', 'choice');
  heal.innerHTML = `<div class="ct">休息</div><div class="cd">回复 ${healAmt} 点生命（当前 ${run.hp}/${run.maxHp}）</div>`;
  heal.onclick = onHeal;

  const thin = h('div', 'choice');
  thin.innerHTML = `<div class="ct">磨砺</div><div class="cd">从卡组中移除一张牌，让抽到的牌更稳定</div>`;
  thin.onclick = onThin;

  grid.appendChild(heal);
  grid.appendChild(thin);

  if (onUpgrade) {
    const forge = h('div', 'choice');
    forge.innerHTML = `<div class="ct">淬炼</div><div class="cd">选一颗骰子升级为 8 面（点数范围变成 1~8）</div>`;
    forge.onclick = onUpgrade;
    grid.appendChild(forge);
  }

  el.appendChild(grid);
  return el;
}

export function buildDiePick(run, onPick, onBack) {
  const el = h('div', 'screen');
  el.appendChild(h('h2', null, '淬炼'));
  el.appendChild(h('div', 'sub', '点击一颗骰子，把它升级为 8 面'));
  const row = h('div', 'die-pick-row');
  run.diceDefs.forEach((d, i) => {
    const color = COLORS[d.color] || COLORS.red;
    const upgraded = (d.faces || 6) >= 8;
    const chip = h('div', 'die-chip' + (upgraded ? ' upgraded' : ''));
    chip.innerHTML = `
      <span class="die-chip-face" style="--dc:${color.css}">${d.faces >= 8 ? '8' : '6'}面</span>
      <span class="die-chip-name">${color.name}骰</span>
      <span class="die-chip-sub">${upgraded ? '已淬炼' : '点击淬炼'}</span>
    `;
    if (!upgraded) chip.onclick = () => onPick(i);
    row.appendChild(chip);
  });
  el.appendChild(row);
  const btn = h('button', 'btn', '返回');
  btn.style.marginTop = '20px';
  btn.onclick = onBack;
  el.appendChild(btn);
  return el;
}

export function buildDeckPick(run, onPick, title = '选择要移除的牌') {
  const el = h('div', 'screen');
  el.appendChild(h('h2', null, title));
  el.appendChild(h('div', 'sub', `卡组共 ${run.deck.length} 张`));
  const row = h('div', 'deck-row');
  run.deck.forEach((id, i) => {
    const c = cardEl(id);
    c.onclick = () => onPick(i);
    row.appendChild(c);
  });
  el.appendChild(row);
  return el;
}

export function buildDeckView(run, onClose) {
  const el = h('div', 'screen');
  el.appendChild(h('h2', null, `${run.character.name}的卡组`));
  el.appendChild(h('div', 'sub', `${run.deck.length} 张　·　${run.character.passiveName}：${run.character.passiveDesc}`));
  const row = h('div', 'deck-row');
  run.deck.forEach(id => row.appendChild(cardEl(id)));
  el.appendChild(row);
  const btn = h('button', 'btn', '返回');
  btn.style.marginTop = '20px';
  btn.onclick = onClose;
  el.appendChild(btn);
  return el;
}

/* ---------------- 商店 ---------------- */

export function buildShop(run, stock, onBuyCard, onBuyRelic, onBuyRemove, onLeave) {
  const el = h('div', 'screen');
  el.appendChild(h('h2', null, '商店'));
  el.appendChild(h('div', 'sub', `金币 ${run.gold}　·　买完直接离开即可`));

  const list = h('div', 'shop-list');

  const rowFor = (left, price, disabled, onBuy) => {
    const row = h('div', 'shop-row' + (disabled ? ' disabled' : ''));
    row.appendChild(left);
    const btn = h('button', 'btn shop-buy', `${price} 金`);
    btn.disabled = disabled;
    btn.onclick = onBuy;
    row.appendChild(btn);
    return row;
  };

  stock.cards.forEach((item, i) => {
    const slot = h('div', 'shop-card-slot');
    slot.appendChild(cardEl(item.id));
    list.appendChild(rowFor(slot, item.price, run.gold < item.price, () => onBuyCard(i)));
  });

  if (stock.relic) {
    const r = RELICS[stock.relic.id];
    const box = h('div', 'shop-relic');
    box.innerHTML = `<div class="sr-icon">${r.icon}</div><div><div class="ct">${r.name}</div><div class="cd">${r.desc}</div>${relicSetNote(stock.relic.id)}</div>`;
    list.appendChild(rowFor(box, stock.relic.price, run.gold < stock.relic.price, onBuyRelic));
  }

  const rm = h('div', 'shop-relic');
  rm.innerHTML = `<div class="sr-icon">✂</div><div><div class="ct">移除一张牌</div><div class="cd">让抽牌更稳定</div></div>`;
  list.appendChild(rowFor(rm, stock.removePrice, run.gold < stock.removePrice, onBuyRemove));

  el.appendChild(list);

  const acts = h('div', 'reward-actions');
  const leave = h('button', 'btn primary', '离开商店');
  leave.onclick = onLeave;
  acts.appendChild(leave);
  el.appendChild(acts);
  return el;
}

/* ---------------- 宝箱 / 事件 ---------------- */

export function buildTreasure(relics, onPick) {
  const el = h('div', 'screen');
  el.appendChild(h('h2', null, '宝箱'));
  el.appendChild(h('div', 'sub', '只拿一件，剩下的会留在这里'));

  const row = h('div', 'choice-grid');
  relics.forEach(id => {
    const r = RELICS[id];
    const box = h('div', 'choice relic-choice');
    box.innerHTML = `<div class="ct">${r.icon} ${r.name}</div><div class="cd">${r.desc}</div>${relicSetNote(id)}`;
    box.onclick = () => onPick(id);
    row.appendChild(box);
  });
  el.appendChild(row);
  return el;
}

export function buildEvent(event, run, onChoose) {
  const el = h('div', 'screen');
  el.appendChild(h('h2', null, event.title));
  const text = h('div', 'ev-text', event.text);
  el.appendChild(text);

  const grid = h('div', 'choice-grid');
  event.choices.forEach((c, i) => {
    const disabled = c.disabled ? c.disabled(run) : false;
    const box = h('div', 'choice' + (disabled ? ' disabled' : ''));
    box.innerHTML = `<div class="ct">${c.label}</div><div class="cd">${c.desc}</div>`;
    if (!disabled) box.onclick = () => onChoose(i);
    grid.appendChild(box);
  });
  el.appendChild(grid);
  return el;
}

export function buildEventResult(text, onNext) {
  const el = h('div', 'screen');
  el.appendChild(h('h2', null, '结果'));
  el.appendChild(h('div', 'ev-text', text));
  const btn = h('button', 'btn primary', '继续');
  btn.onclick = onNext;
  el.appendChild(btn);
  return el;
}

/* ---------------- 结算 ---------------- */

export function buildEnd(win, run, onRestart) {
  const el = h('div', 'screen gameover');
  const node = findNode(run, run.pos);
  el.appendChild(h('div', 'big', win ? '通　关' : '你　死　了'));
  el.appendChild(h('div', 'sub', win
    ? `${run.character.name} 把命运之骰踩碎了`
    : `倒在${node ? floorLabel(run) : '地牢深处'}`));
  el.appendChild(h('div', 'stat', `击杀 ${run.stats.kills} 个敌人　·　共 ${run.stats.turns} 回合`));
  el.appendChild(h('div', 'stat', `卡组 ${run.deck.length} 张　·　遗物 ${run.relics.length} 个　·　金币 ${run.gold}`));
  const btn = h('button', 'btn primary', '再来一局');
  btn.style.marginTop = '26px';
  btn.onclick = onRestart;
  el.appendChild(btn);
  return el;
}
