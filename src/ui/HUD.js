import { intentText, intentClass } from '../data/enemies.js';
import { RELICS, RELIC_SETS, RELIC_SET_IDS, setProgress } from '../data/relics.js';
import { PATTERN_INFO } from '../game/DiceSystem.js';

const STATUS_META = {
  vulnerable: { label: '易伤', cls: 'vuln' },
  weak: { label: '虚弱', cls: 'weak' },
  poison: { label: '中毒', cls: 'poison' },
  thorns: { label: '荆棘', cls: 'thorns' },
  rage: { label: '战意', cls: 'rage' },
  noReroll: { label: '禁重投', cls: 'seal' }
};

const $ = id => document.getElementById(id);

export class HUD {
  constructor() {
    this.enemyPanel = $('enemy-panel');
    this.enemyName = $('enemy-name');
    this.enemyIntent = $('enemy-intent');
    this.enemyHpFill = $('enemy-hp-fill');
    this.enemyHpText = $('enemy-hp-text');
    this.enemyStatus = $('enemy-status');

    this.playerHpFill = $('player-hp-fill');
    this.playerHpText = $('player-hp-text');
    this.playerName = $('player-name');
    this.playerBlock = $('player-block');
    this.playerGold = $('player-gold');
    this.playerStatus = $('player-status');
    this.patternChip = $('pattern-chip');
    this.setRow = $('set-row');
    this.relicRow = $('relic-row');

    this.btnReroll = $('btn-reroll');
    this.btnActive = $('btn-active');
    this.btnEnd = $('btn-end');
    this.hint = $('hint');
    this.banner = $('banner');
  }

  statusChips(bag) {
    return Object.entries(bag || {})
      .filter(([, v]) => v > 0)
      .map(([k, v]) => {
        const m = STATUS_META[k] || { label: k, cls: '' };
        return `<span class="status-chip ${m.cls}">${m.label} ${v}</span>`;
      })
      .join('');
  }

  update(battle, ui) {
    if (!battle) return;
    const ch = battle.character;
    if (ch) {
      this.playerName.textContent = `${ch.name} · ${ch.passiveName}`;
      this.playerName.title = ch.passiveDesc;
      this.playerName.classList.toggle('active-passive', !!battle.lowHpActive);
    }

    const e = battle.enemy;
    this.enemyPanel.classList.remove('hidden');
    this.enemyName.textContent = e.name;
    this.enemyHpFill.style.width = `${Math.max(0, (e.hp / e.maxHp) * 100)}%`;
    this.enemyHpText.textContent = `${e.hp} / ${e.maxHp}${e.block ? `  ⛨${e.block}` : ''}`;
    this.enemyStatus.innerHTML = this.statusChips(e.statuses);

    const move = e.move;
    if (move) {
      this.enemyIntent.className = `intent ${intentClass(move)}`;
      const extra = move.kind === 'attack' && battle.stat('enemy', 'weak') > 0
        ? ` (${Math.floor(move.dmg * 0.75)}${move.hits > 1 ? '×' + move.hits : ''})`
        : '';
      this.enemyIntent.textContent = intentText(move) + extra;
    } else {
      this.enemyIntent.textContent = '';
    }

    const hpPct = Math.max(0, (battle.hp / battle.maxHp) * 100);
    this.playerHpFill.style.width = `${hpPct}%`;
    this.playerHpText.textContent = `${battle.hp} / ${battle.maxHp}`;
    this.playerBlock.textContent = `格挡 ${battle.block}`;
    this.playerBlock.classList.toggle('hidden', battle.block <= 0);
    this.playerGold.textContent = battle.run.gold;
    this.playerStatus.innerHTML = this.statusChips(battle.player.statuses);

    // 骰型徽章：常驻显示当前骰型 + 加成 + 本回合是否可用
    const pat = PATTERN_INFO[battle.pattern] || PATTERN_INFO.high;
    this.patternChip.classList.remove('hidden');
    this.patternChip.dataset.pattern = battle.pattern;
    this.patternChip.classList.toggle('used', !!battle.patternUsed);
    this.patternChip.classList.toggle('ready', !battle.patternUsed && battle.pattern !== 'high');
    this.patternChip.querySelector('.pc-icon').textContent = pat.icon;
    this.patternChip.querySelector('.pc-name').textContent = pat.name;
    this.patternChip.querySelector('.pc-desc').textContent = pat.badge || pat.desc;
    this.patternChip.querySelector('.pc-state').textContent =
      battle.pattern === 'high' ? '—' : (battle.patternUsed ? '已用' : '可用');
    this.patternChip.title = `当前骰型「${pat.name}」：${pat.desc}。本回合首张付费牌触发一次。`;

    // 套装进度徽章：只显示已持有 ≥1 件的套装，集齐后高亮常驻
    const setHtml = RELIC_SET_IDS.map(id => {
      const s = RELIC_SETS[id];
      const p = setProgress(battle.run, id);
      if (!p.owned.length) return '';
      const names = p.owned.map(rid => RELICS[rid].name).join('、');
      const tip = `${s.name}：已有 ${names}（${p.owned.length}/${p.need}）。激活效果：${s.bonus}`;
      return `<div class="set-badge ${s.tone}${p.active ? ' active' : ''}" title="${tip}">`
        + `<span class="sb-icon">${s.icon}</span>`
        + `<span class="sb-name">${s.name}</span>`
        + `<span class="sb-prog">${p.owned.length}/${p.need}</span>`
        + `</div>`;
    }).join('');
    this.setRow.innerHTML = setHtml;
    this.setRow.classList.toggle('hidden', !setHtml);

    this.relicRow.innerHTML = battle.run.relics
      .map(id => {
        const r = RELICS[id];
        const s = r.set ? RELIC_SETS[r.set] : null;
        const tip = s
          ? `${r.name}：${r.desc}【${s.name} 组件 · ${s.bonusShort}】`
          : `${r.name}：${r.desc}`;
        return `<div class="relic${s ? ' set-member' : ''}" title="${tip}">${r.icon}</div>`;
      })
      .join('');

    this.btnReroll.querySelector('.k').textContent =
      `${battle.rerollsLeft}/${battle.rerollPool}`;
    this.btnReroll.disabled = !battle.canReroll();
    this.btnReroll.title = `重投所有未锁定骰子。本回合还可 ${battle.rerollsLeft} 次，本场剩余 ${battle.rerollPool} 次。`;

    const ch2 = battle.character;
    if (ch2 && ch2.activeName) {
      this.btnActive.classList.remove('hidden');
      this.btnActive.querySelector('.k').textContent = battle.activeLeft;
      this.btnActive.title = `主动 · ${ch2.activeName}：${ch2.activeDesc}`;
      this.btnActive.disabled = !battle.canActive();
    } else {
      this.btnActive.classList.add('hidden');
    }

    this.btnEnd.disabled = battle.phase !== 'player';

    if (ui.hintText) {
      this.hint.textContent = ui.hintText;
      this.hint.classList.add('show');
    } else {
      this.hint.classList.remove('show');
    }
  }

  hideEnemy() {
    this.enemyPanel.classList.add('hidden');
  }

  showBanner(text) {
    this.banner.querySelector('span').textContent = text;
    this.banner.classList.remove('hidden');
    const span = this.banner.querySelector('span');
    span.style.animation = 'none';
    void span.offsetWidth;
    span.style.animation = '';
    clearTimeout(this._bt);
    this._bt = setTimeout(() => this.banner.classList.add('hidden'), 1100);
  }
}
