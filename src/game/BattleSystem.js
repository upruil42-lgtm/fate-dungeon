import { CARDS } from '../data/cards.js';
import { ENEMIES } from '../data/enemies.js';
import { RELICS, hasSet } from '../data/relics.js';
import {
  createPool, rollValue, isPayable, selectionValid,
  sumDice, colorsOf, greenCount, makeDie, patternOf
} from './DiceSystem.js';
import { CHARACTERS, DEFAULT_CHARACTER_ID } from '../data/characters.js';
import { CHAPTERS, modifierOf } from '../data/chapters.js';
import { shuffle, sleep } from '../util/tween.js';

// 无头模拟时把过场等待压到 0
export const battleConfig = { delayScale: 1 };
const wait = ms => sleep(ms * battleConfig.delayScale);

let cardUid = 1;

const HAND_MAX = 8;
const DRAW_PER_TURN = 5;
const FREE_PLAY_LIMIT = 2; // 每回合 0 费牌上限
const RAGE_CAP = 15;       // 战意上限

export class Battle {
  constructor({ enemyId, run, depth = 0, chapter = 0, guardian = false, hooks = {} }) {
    this.hooks = hooks;
    this.run = run;
    this.character = run.character || CHARACTERS[DEFAULT_CHARACTER_ID];
    const def = ENEMIES[enemyId];

    // 章节难度阶梯：每章一个基准倍率，章内按层小幅递增。
    // 旧调用（测试/模拟）不传 chapter，等价于第一章、depth 直接用，行为与原来一致。
    const cfg = CHAPTERS[chapter] || CHAPTERS[0];
    const mod = modifierOf(chapter);
    this.chapter = chapter;
    this.chapterMod = mod;
    const localDepth = Number.isInteger(chapter) && chapter >= 0 ? Math.max(0, depth - chapter * 4) : depth;
    let scale = cfg.hpScale * (1 + 0.03 * localDepth);
    if (mod.enemyHp) scale *= mod.enemyHp;
    const enemyHp = Math.round(def.hp * scale);

    this.enemy = {
      id: def.id, name: def.name, tier: def.tier, color: def.color, shape: def.shape,
      hp: enemyHp, maxHp: enemyHp, block: 0,
      statuses: {}, move: null, lastMoves: []
    };

    this.player = { block: 0, statuses: {} };

    this.diceBag = createPool(run.diceDefs);
    if (run.relics.includes('diceBag')) {
      this.diceBag.push(makeDie(['red', 'blue', 'green'][this.diceBag.length % 3]));
    }
    this.dice = this.diceBag.slice();

    this.drawPile = shuffle(run.deck.map(id => ({ uid: cardUid++, id })));
    this.hand = [];
    this.discardPile = [];
    this.exhaustPile = [];

    // 重投改为「每场战斗总量池 + 每回合上限」：稀缺资源，逼迫玩家取舍
    this.rerollPool = 6
      + (this.character.rerollBonus ? 4 : 0)      // 赌徒被动
      + (this.run.relics.includes('luckyCoin') ? 3 : 0);
    // 章节规则「墓窟之塞」：每回合重投上限 -1（最少仍保留 1 次）
    this.rerollTurnCap = Math.max(1, (this.character.rerollTurnCap || 2) + (mod.rerollPerTurn || 0));
    this.rerollsLeft = 0;   // 本回合还可重投次数
    this.greenRerolls = 0;  // 本回合绿骰已返还次数，上限 1
    this.activeLeft = this.character.activeUses || 0;
    this.turn = 0;
    this.phase = 'init';
    this.over = false;
    this.won = false;

    // 骰型系统：投骰后判定的当前骰型 + 本回合首牌加成的消耗标记
    this.pattern = 'high';
    this.patternUsed = false;
  }

  // 骰子集合变化时重算骰型（所有改骰点/增删骰的路径都要调用）
  refreshPattern() {
    this.pattern = patternOf(this.dice);
  }

  // ---------- 便捷访问 ----------
  get hp() { return this.run.hp; }
  set hp(v) { this.run.hp = v; }
  get maxHp() { return this.run.maxHp; }

  get block() { return this.player.block; }
  set block(v) { this.player.block = Math.max(0, v); }

  stat(who, key) {
    const bag = who === 'player' ? this.player.statuses : this.enemy.statuses;
    return bag[key] || 0;
  }
  addStat(who, key, val) {
    const bag = who === 'player' ? this.player.statuses : this.enemy.statuses;
    bag[key] = (bag[key] || 0) + val;
    // 战意封顶：防止无限成长
    if (key === 'rage' && bag.rage > RAGE_CAP) bag.rage = RAGE_CAP;
    if (bag[key] <= 0) delete bag[key];
  }

  // 生命低于一半时的伤害加成（血誓者）
  get lowHpActive() {
    const b = this.character.lowHpBonus || 0;
    return b > 0 && this.hp <= this.maxHp * 0.5 ? b : 0;
  }

  canReroll() {
    return this.phase === 'player' && this.rerollsLeft > 0 && this.rerollPool > 0;
  }

  canActive() {
    return this.phase === 'player' && !this.over && this.activeLeft > 0;
  }

  // ---------- 生命周期 ----------
  async start() {
    // 遗物：荆棘王冠 / 诅咒神像 / 凤凰羽
    // 套装「不朽壁垒」：荆棘反伤 3 → 5，且战斗开始获得 8 格挡
    if (this.run.relics.includes('thornCrown')) {
      this.addStat('player', 'thorns', hasSet(this.run, 'bulwark') ? 5 : 3);
    }
    if (this.run.relics.includes('cursedIdol')) this.addStat('enemy', 'poison', 4);
    if (this.run.relics.includes('phoenixFeather') && this.hp < this.maxHp * 0.4) {
      this.hp = Math.min(this.maxHp, this.hp + 14);
    }
    this.enemy.move = this.chooseIntent();
    await this.startPlayerTurn(true);
    // 套装「不朽壁垒」：开局 +8 格挡。必须在 startPlayerTurn 的格挡衰减之后施加，
    // 否则会被 keepBlock=0 的角色清掉。
    if (hasSet(this.run, 'bulwark')) {
      this.block += 8;
      await this.hook('float', 'player', '+8', 'blk');
      this.emit();
    }
    // 遗物：沙漏吊坠 —— 战斗开始时多抽 1 张
    if (this.run.relics.includes('hourglassPendant')) {
      this.drawCards(1);
      this.emit();
    }
  }

  // 投骰后的修正：幸运星遗物（掷出 1 变 3）
  _postRoll(d) {
    if (this.run.relics.includes('luckyStar') && d.value === 1 && d.maxFace > 1) d.value = 3;
  }

  async startPlayerTurn(first = false) {
    this.turn++;
    // 铁卫的「壁垒」：格挡只衰减一半
    const keep = this.character.keepBlock || 0;
    this.block = Math.floor(this.block * keep);
    this.greenRerolls = 0;

    // 中毒结算
    const poison = this.stat('player', 'poison');
    if (poison > 0) {
      this.hp -= poison;
      this.addStat('player', 'poison', -1);
      await this.hook('float', 'player', `-${poison}`, 'dmg');
      await this.hook('sfx', 'poison');
      this.emit();
      if (this.hp <= 0) return this.endBattle(false);
    }

    // 瘟疫使者被动：腐化光环 —— 每回合开始敌人获得额外中毒
    if (this.character.plagueAura && this.turn > 1) {
      this.addStat('enemy', 'poison', this.character.plagueAura);
      await this.hook('float', 'enemy', `毒+${this.character.plagueAura}`, 'poison');
    }

    // 遗物：血色契约 / 诅咒神像 —— 每回合开始失去 HP（首回合不结算）
    const relicCost = (this.turn > 1)
      ? (this.run.relics.includes('bloodPact') ? 1 : 0)
        + (this.run.relics.includes('cursedIdol') ? 1 : 0)
      : 0;
    // 挑战契约「诅咒之血」：每回合开始 -2 HP（含首回合）
    const bloodCost = (this.run.contracts && this.run.contracts.curseBlood) ? 2 : 0;
    const hpCost = relicCost + bloodCost;
    if (hpCost > 0) {
      this.hp -= hpCost;
      this.emit();
      if (this.hp <= 0) return this.endBattle(false);
    }

    this.discardPile.push(...this.hand);
    this.hand = [];

    // 骰袋重建：上回合用掉的骰子回来，临时骰消失
    this.dice = this.diceBag.slice();

    // 挑战契约「骰狱」：少一颗骰，但每回合多抽 1 张、重投上限 +1
    const diceHell = this.run.contracts && this.run.contracts.diceHell;
    this.drawCards(DRAW_PER_TURN + (diceHell ? 1 : 0));

    const blocked = this.player.statuses.noReroll ? true : false;
    delete this.player.statuses.noReroll;
    const turnCap = this.rerollTurnCap + (diceHell ? 1 : 0);
    this.rerollsLeft = blocked ? 0 : Math.min(this.rerollPool, turnCap);
    this.freePlayed = 0;

    for (const d of this.dice) {
      if (!d.locked && !d.sealed) { d.value = rollValue(d); this._postRoll(d); }
    }

    // 星卜师被动：星引 —— 投骰后点数最低的骰 +1
    if (this.character.starPull) {
      const open = this.dice.filter(d => !d.sealed && d.value < d.maxFace);
      if (open.length) {
        const min = Math.min(...open.map(d => d.value));
        const target = open.find(d => d.value === min);
        if (target) target.value += 1;
      }
    }

    // 骰型：本回合重置消耗标记并判定当前骰型
    this.patternUsed = false;
    this.refreshPattern();

    this.phase = 'player';
    this.hook('banner', `第 ${this.turn} 回合`);
    this.emit();
    await this.hook('roll', this.dice.filter(d => !d.locked && !d.sealed), { first });
    this.emit();
    await this.afterStateChange();
  }

  drawCards(n) {
    for (let i = 0; i < n; i++) {
      if (this.hand.length >= HAND_MAX) return;
      if (this.drawPile.length === 0) {
        if (this.discardPile.length === 0) return;
        this.drawPile = shuffle(this.discardPile);
        this.discardPile = [];
      }
      this.hand.push(this.drawPile.pop());
    }
  }

  // ---------- 出牌 ----------
  isFree(card) {
    return !!card.cost && card.cost.n === 0;
  }

  canPlayCard(card) {
    if (!card || card.unplayable) return false;
    // 免费行动上限：0 费牌每回合最多 FREE_PLAY_LIMIT 张
    if (this.isFree(card) && (this.freePlayed || 0) >= FREE_PLAY_LIMIT) return false;
    return isPayable(card.cost, this.dice);
  }

  async playCard(handIndex, sel) {
    if (this.phase !== 'player' || this.over) return false;
    const entry = this.hand[handIndex];
    if (!entry) return false;
    const card = CARDS[entry.id];
    if (!card || card.unplayable) return false;
    if (this.isFree(card) && (this.freePlayed || 0) >= FREE_PLAY_LIMIT) return false;
    if (!selectionValid(card.cost, sel, this.dice)) return false;

    this.hand.splice(handIndex, 1);
    if (this.isFree(card)) this.freePlayed++;

    const paid = sel.slice();
    const paidUids = new Set(paid.map(d => d.uid));
    this.dice = this.dice.filter(d => !paidUids.has(d.uid));
    await this.hook('diceSpent', paid);

    // 绿骰：支付后返还重投次数（每回合上限 1），形成「技巧骰 → 更多选择」的循环
    const greens = greenCount(paid);
    if (greens > 0) {
      const gain = Math.min(greens, 1 - this.greenRerolls);
      if (gain > 0) {
        this.greenRerolls += gain;
        this.rerollPool += gain;
        this.rerollsLeft += gain;
        await this.hook('float', 'player', `重投 +${gain}`, 'blk');
        await this.hook('sfx', 'reward');
      }
    }

    await this.hook('cardFx', card, paid);

    // 深拷贝 effect，避免骰型加成 / 颜色加成因共享静态数据而污染卡池
    const effects = (card.effects || []).map(e => ({ ...e }));
    const colorSet = colorsOf(paid);
    if (card.colorBonus) {
      // 紫骰 = 万能骰：触发所有颜色加成
      const wild = colorSet.has('purple');
      for (const [color, extra] of Object.entries(card.colorBonus)) {
        if (colorSet.has(color) || wild) effects.push(...extra.map(e => ({ ...e })));
      }
    }

    // 骰型加成：本回合首张「付费牌」触发一次（0 费牌不消耗）
    let bonus = null;
    const isPaid = paid.length > 0;
    if (isPaid && !this.patternUsed && this.pattern !== 'high') {
      const hasDmg = effects.some(e => e.t === 'dmg');
      const hasBlk = effects.some(e => e.t === 'blk');
      bonus = { dmg: 0, blk: 0 };
      if (this.pattern === 'pair') {
        if (hasDmg) bonus.dmg = 2; else if (hasBlk) bonus.blk = 3;
      } else if (this.pattern === 'triple') {
        if (hasDmg) bonus.dmg = 6; else if (hasBlk) bonus.blk = 8;
      }
      this.patternUsed = true;
      // 顺子/大顺的抽牌、重投加成走额外 effect
      if (this.pattern === 'straight') effects.push({ t: 'draw', n: 1 });
      else if (this.pattern === 'grand') effects.push({ t: 'draw', n: 1 }, { t: 'reroll', n: 1 });
      await this.hook('pattern', this.pattern, bonus);
    }
    await this.resolve(effects, paid, card, bonus);

    // 狂战士被动：战意 —— 每打出一张攻击牌获得战意
    if (card.type === 'attack' && this.character.ragePerAttack) {
      this.addStat('player', 'rage', this.character.ragePerAttack);
    }

    this.discardPile.push(entry);
    this.emit();

    if (this.enemy.hp <= 0) return this.endBattle(true);
    await this.afterStateChange();
    return true;
  }

  async resolve(effects, paid, card, bonus = null) {
    // 玻璃心：每张牌的攻击加成只结算一次（多段 dmg 时不重复）
    this._glassUsed = false;
    let bonusDmg = bonus && bonus.dmg ? bonus.dmg : 0;
    let bonusBlk = bonus && bonus.blk ? bonus.blk : 0;
    for (const e of effects) {
      if (this.over) return;
      switch (e.t) {
        case 'dmg': {
          let amount = (e.base || 0) + (e.diceSum ? sumDice(paid) : 0);
          if (e.fromBlock) amount += this.block;
          // 先乘倍率再加战意：战意不吃 ×2/×3 放大
          if (e.mult) amount = Math.round(amount * e.mult);
          amount += Math.min(this.stat('player', 'rage'), RAGE_CAP);
          if (this.run.relics.includes('bloodPact')) amount += 2;
          // 挑战契约「玻璃心」：攻击牌伤害 +3（整张牌只加一次）
          if (this.run.contracts && this.run.contracts.glassHeart && card && card.type === 'attack') {
            if (!this._glassUsed) { amount += 3; this._glassUsed = true; }
          }
          // 骰型伤害加成在倍率之后、增减益之前结算，且整张牌只加一次
          if (bonusDmg) { amount += bonusDmg; bonusDmg = 0; }
          if (this.stat('player', 'weak') > 0) amount = Math.floor(amount * 0.75);
          if (this.stat('enemy', 'vulnerable') > 0) amount = Math.floor(amount * 1.5);
          if (this.lowHpActive) amount = Math.round(amount * (1 + this.lowHpActive));
          await this.damageEnemy(amount, { pierce: e.pierce });
          break;
        }
        case 'blk': {
          let amount = (e.base || 0) + (e.diceSum ? sumDice(paid) : 0);
          if (bonusBlk) { amount += bonusBlk; bonusBlk = 0; }
          if (amount > 0) {
            this.block += amount;
            await this.hook('float', 'player', `+${amount}`, 'blk');
            await this.hook('sfx', 'block');
          }
          break;
        }
        case 'status':
          this.addStat(e.who, e.key, e.val);
          break;
        case 'poison': {
          let p = (e.base || 0) + (e.diceSum ? sumDice(paid) : 0);
          // 瘟疫使者 / 蛇戒：施加给敌人的中毒加层
          p += this.character.poisonBonus || 0;
          if (this.run.relics.includes('snakeRing')) p += 1;
          if (p > 0) {
            this.addStat('enemy', 'poison', p);
            await this.hook('float', 'enemy', `毒+${p}`, 'poison');
          }
          break;
        }
        case 'draw':
          this.drawCards(e.n);
          break;
        case 'reroll':
          this.rerollsLeft += e.n;
          break;
        case 'loseHp':
          this.hp -= e.val;
          await this.hook('float', 'player', `-${e.val}`, 'dmg');
          if (this.hp <= 0) { await this.endBattle(false); return; }
          break;
        case 'heal':
          this.hp = Math.min(this.maxHp, this.hp + e.val);
          await this.hook('float', 'player', `+${e.val}`, 'heal');
          break;
        case 'addCard':
          for (let i = 0; i < e.val; i++) {
            this.discardPile.push({ uid: cardUid++, id: e.card });
          }
          break;
        case 'dieOp': {
          const src = paid[0];
          if (e.op === 'split' && src) {
            const hi = Math.max(1, Math.ceil(src.value / 2));
            const lo = Math.max(1, Math.floor(src.value / 2));
            const a = makeDie(src.color); a.value = hi; a.temp = true;
            const b = makeDie(src.color); b.value = lo; b.temp = true;
            this.dice.push(a, b);
            await this.hook('addDice', [a, b]);
          } else if (e.op === 'recolor' && src) {
            const order = ['red', 'blue', 'green'];
            const next = order[(order.indexOf(src.color) + 1) % order.length];
            const nd = makeDie(next);
            nd.value = src.value;
            const bi = this.diceBag.findIndex(d => d.uid === src.uid);
            if (bi >= 0) this.diceBag[bi] = nd; else this.diceBag.push(nd);
            this.dice.push(nd);
            await this.hook('addDice', [nd]);
          } else if (e.op === 'allPlus') {
            for (const d of this.dice) {
              if (!d.sealed) d.value = Math.min(d.maxFace, d.value + 1);
            }
            await this.hook('settle', this.dice);
          } else if (e.op === 'max' && src) {
            const nd = makeDie(src.color, src.maxFace);
            nd.value = src.maxFace;
            nd.temp = true;
            this.dice.push(nd);
            await this.hook('addDice', [nd]);
          } else if (e.op === 'allSix') {
            for (const d of this.dice) d.value = 6;
            await this.hook('settle', this.dice);
          } else if (e.op === 'temp') {
            const added = [];
            for (let i = 0; i < e.n; i++) {
              const d = makeDie(['red', 'blue', 'green'][Math.floor(Math.random() * 3)]);
              d.value = rollValue(d);
              d.temp = true;
              added.push(d);
            }
            this.dice.push(...added);
            await this.hook('addDice', added);
          }
          this.refreshPattern(); // 骰子操作后骰型可能变化
          break;
        }
      }
      this.emit();
    }
  }

  async damageEnemy(amount, { pierce = false } = {}) {
    if (amount <= 0) return;
    let toHp = amount;
    if (!pierce) {
      const absorbed = Math.min(this.enemy.block, amount);
      this.enemy.block -= absorbed;
      toHp = amount - absorbed;
    }
    this.enemy.hp = Math.max(0, this.enemy.hp - toHp);
    await this.hook('float', 'enemy', `-${amount}`, 'dmg');
    await this.hook('hit', 'enemy', amount);
    await this.hook('sfx', 'hit');
    this.emit();
  }

  async damagePlayer(amount) {
    if (amount <= 0) return;
    const absorbed = Math.min(this.block, amount);
    this.block -= absorbed;
    const toHp = amount - absorbed;
    this.hp = Math.max(0, this.hp - toHp);
    await this.hook('float', 'player', `-${amount}`, 'dmg');
    await this.hook('hit', 'player', amount);
    await this.hook('sfx', 'hurt');
    this.emit();
  }

  // ---------- 重投 / 锁定 ----------
  async reroll(diceToRoll) {
    if (!this.canReroll()) return;
    if (!diceToRoll.length) return;
    this.rerollPool--;
    this.rerollsLeft--;
    // 套装「幸运三件套」：每次重投 +1 金币
    if (hasSet(this.run, 'fortune')) {
      this.run.gold += 1;
      await this.hook('float', 'player', '+1 金', 'gold');
    }
    for (const d of diceToRoll) { d.value = rollValue(d); this._postRoll(d); }
    this.refreshPattern();
    this.emit();
    await this.hook('roll', diceToRoll, { first: false });
    this.emit();
    await this.afterStateChange();
  }

  // ---------- 主动能力 ----------
  async useActive() {
    if (!this.canActive()) return false;
    const id = this.character.id;
    let acted = false;

    if (id === 'gambler') {
      // 命运重掷：重投所有未锁定骰，不消耗重投池
      const target = this.dice.filter(d => !d.locked && !d.sealed);
      if (!target.length) return false;
      for (const d of target) { d.value = rollValue(d); this._postRoll(d); }
      this.refreshPattern();
      this.emit();
      await this.hook('roll', target, { first: false });
      acted = true;
    } else if (id === 'warden') {
      // 铁壁姿态：当前格挡翻倍
      if (this.block <= 0) return false;
      const gain = this.block;
      this.block += gain;
      await this.hook('float', 'player', `格挡 +${gain}`, 'blk');
      await this.hook('sfx', 'block');
      acted = true;
    } else if (id === 'zealot') {
      // 鲜血献祭：失去 3 HP 抽 2 张
      this.hp -= 3;
      await this.hook('float', 'player', '-3', 'dmg');
      if (this.hp <= 0) { await this.endBattle(false); return true; }
      this.drawCards(2);
      acted = true;
    } else if (id === 'plague') {
      // 瘟疫爆发：敌人获得 5 层中毒
      const p = 5;
      this.addStat('enemy', 'poison', p);
      await this.hook('float', 'enemy', `毒+${p}`, 'poison');
      await this.hook('sfx', 'poison');
      acted = true;
    } else if (id === 'astral') {
      // 星之指引：所有未锁定骰 +1
      const open = this.dice.filter(d => !d.sealed && d.value < d.maxFace);
      if (!open.length) return false;
      for (const d of open) d.value = Math.min(d.maxFace, d.value + 1);
      this.refreshPattern();
      await this.hook('settle', this.dice);
      acted = true;
    } else if (id === 'berserker') {
      // 狂怒爆发：+3 战意
      this.addStat('player', 'rage', 3);
      await this.hook('float', 'player', '战意 +3', 'rage');
      await this.hook('sfx', 'block');
      acted = true;
    }

    if (!acted) return false;
    this.activeLeft--;
    await this.hook('banner', `主动 · ${this.character.activeName}`);
    this.emit();
    await this.afterStateChange();
    return true;
  }

  toggleLock(die) {
    if (die.sealed) return;
    die.locked = !die.locked;
    this.emit();
  }

  // ---------- 结束回合 ----------
  async endTurn() {
    if (this.phase !== 'player' || this.over) return false;
    this.phase = 'enemy';
    this.enemy.block = 0;
    this.hand.forEach(c => this.discardPile.push(c));
    this.hand = [];
    this.emit();
    await wait(140);

    // 敌人中毒
    const poison = this.stat('enemy', 'poison');
    if (poison > 0) {
      this.enemy.hp = Math.max(0, this.enemy.hp - poison);
      this.addStat('enemy', 'poison', -1);
      await this.hook('float', 'enemy', `-${poison}`, 'dmg');
      this.emit();
      if (this.enemy.hp <= 0) return this.endBattle(true);
    }

    const move = this.enemy.move;
    await this.hook('enemyAct', move);
    await this.executeMove(move);

    if (this.over) return false;

    // 敌方状态衰减
    for (const k of ['vulnerable', 'weak']) {
      if (this.enemy.statuses[k]) this.addStat('enemy', k, -1);
    }

    this.enemy.move = this.chooseIntent();
    for (const d of this.dice) d.sealed = false;
    this.emit();
    await wait(200);
    await this.startPlayerTurn(false);
    return true;
  }

  async executeMove(move) {
    if (!move) return;
    switch (move.kind) {
      case 'attack': {
        const hits = move.hits || 1;
        let per = move.dmg;
        if (this.stat('enemy', 'weak') > 0) per = Math.floor(per * 0.75);
        if (this.stat('player', 'vulnerable') > 0) per = Math.floor(per * 1.5);
        for (let i = 0; i < hits; i++) {
          await this.damagePlayer(per);
          if (this.stat('player', 'thorns') > 0) {
            await this.damageEnemy(this.stat('player', 'thorns'));
          }
          if (this.hp <= 0) return this.endBattle(false);
          if (this.enemy.hp <= 0) return this.endBattle(true);
          if (hits > 1) await wait(110);
        }
        break;
      }
      case 'defend':
        this.enemy.block += move.block || 0;
        await this.hook('float', 'enemy', `+${move.block || 0}`, 'blk');
        break;
      case 'buff':
        this.enemy.block += move.block || 0;
        if (move.heal) {
          this.enemy.hp = Math.min(this.enemy.maxHp, this.enemy.hp + move.heal);
          await this.hook('float', 'enemy', `+${move.heal}`, 'heal');
        }
        break;
      case 'seal': {
        const open = this.dice.filter(d => !d.sealed);
        if (open.length) {
          const target = open[Math.floor(Math.random() * open.length)];
          target.sealed = true;
          target.locked = false;
          await this.hook('seal', target);
        }
        break;
      }
      case 'curse':
      case 'attackPlus':
        break;
    }

    if (move.effects) {
      for (const e of move.effects) {
        if (e.t === 'status') {
          // 敌方施加给玩家的中毒不受蛇戒指影响；玩家对敌人的 status 中毒已在 poison 分支处理
          this.addStat(e.who, e.key, e.val);
        } else if (e.t === 'addCard') {
          for (let i = 0; i < e.val; i++) {
            this.discardPile.push({ uid: cardUid++, id: e.card });
          }
        }
      }
    }

    // 玩家状态衰减（在敌人行动之后）
    for (const k of ['vulnerable', 'weak']) {
      if (this.player.statuses[k]) this.addStat('player', k, -1);
    }
    this.emit();
    await wait(220);
  }

  chooseIntent() {
    const moves = ENEMIES[this.enemy.id].moves;
    const recent = this.enemy.lastMoves;
    const pool = [];
    for (const m of moves) {
      if (recent.length >= 2 && recent[recent.length - 1] === m.id && recent[recent.length - 2] === m.id) continue;
      for (let i = 0; i < (m.weight || 1); i++) pool.push(m);
    }
    let move = pool[Math.floor(Math.random() * pool.length)] || moves[0];
    // 章节规则「血月侵蚀」：敌人攻击 +1。在选意图时生成一个修正副本，
    // 使 HUD 意图文案与实际结算伤害都来自同一对象，保持一致。
    if (this.chapterMod.enemyDmg && move.kind === 'attack') {
      move = { ...move, dmg: move.dmg + this.chapterMod.enemyDmg };
    }
    recent.push(move.id);
    if (recent.length > 3) recent.shift();
    return move;
  }

  async endBattle(win) {
    if (this.over) return;
    this.over = true;
    this.won = win;
    this.phase = 'over';
    // 遗物：吸血鬼獠牙 —— 击杀敌人回复 4 HP；套装「血猎契约」翻倍为 8
    if (win && this.run.relics.includes('vampireFang')) {
      const heal = hasSet(this.run, 'bloodHunt') ? 8 : 4;
      this.hp = Math.min(this.maxHp, this.hp + heal);
      await this.hook('float', 'player', `+${heal}`, 'heal');
    }
    this.emit();
    await this.hook('end', win);
  }

  async afterStateChange() {
    this.emit();
  }

  emit() { this.hook('state'); }
  async hook(name, ...args) {
    const fn = this.hooks[name];
    if (!fn) return;
    return await fn(...args);
  }
}
