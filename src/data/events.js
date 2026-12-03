// 事件：每个选项都必须自己收尾（apply 里改 run 并返回结果文案）。
// 设计原则：不给纯收益，要么付钱、要么付血、要么付卡组纯度。
import { CARDS } from './cards.js';
import { RELICS } from './relics.js';
import { applyRelic, rewardPool, rollRelic } from '../game/GameState.js';
import { CHAPTERS } from './chapters.js';
import { pick, shuffle } from '../util/tween.js';

const rareCard = run => {
  const pool = rewardPool(run).filter(id => {
    const c = CARDS[id];
    return c && c.rarity === 'rare' && !run.deck.includes(id);
  });
  if (!pool.length) return null;
  return pick(pool);
};

const addCard = (run, id) => {
  run.deck.push(id);
  return `「${CARDS[id].name}」加入卡组`;
};

const heal = (run, n) => {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + n);
  return `回复 ${run.hp - before} 点生命`;
};

export const EVENTS = [
  {
    id: 'altar',
    title: '血色祭坛',
    text: '石台上摊开一本没有封面的书，书页边缘是你的名字。刀已经放在旁边，像是提前替你准备好的。',
    choices: [
      {
        label: '割开手掌',
        desc: '失去 10 HP，获得一张稀有牌',
        disabled: run => run.hp <= 10,
        apply: run => {
          run.hp -= 10;
          const id = rareCard(run);
          return id ? `失去 10 HP，${addCard(run, id)}` : '失去 10 HP，但祭坛没有回应';
        }
      },
      { label: '合上书离开', desc: '什么也不发生', apply: () => '你把书合上了。书脊很暖。' }
    ]
  },
  {
    id: 'gambler',
    title: '赌徒之影',
    text: '一个和你长得一模一样的人坐在骰子堆里。「押 30 金币，赢了我给你双倍。输了……你就当我没出现过。」',
    choices: [
      {
        label: '押注 30 金币',
        desc: '一半概率拿回 75 金币，一半概率什么也没有',
        disabled: run => run.gold < 30,
        apply: run => {
          run.gold -= 30;
          if (Math.random() < 0.5) { run.gold += 75; return '骰子停在 6。他笑着推给你 75 金币。'; }
          return '骰子停在 1。他耸了耸肩，连人带骰子一起消失了。';
        }
      },
      { label: '不赌', desc: '带着钱离开', apply: () => '你不喜欢和自己对赌。' }
    ]
  },
  {
    id: 'spring',
    title: '沉默的泉水',
    text: '泉眼在石缝里冒着白气，水面平得像一块打磨过的骨头。喝下去，或者把脸埋进去待一会儿。',
    choices: [
      {
        label: '饮下泉水',
        desc: '回复 35% 最大生命',
        apply: run => heal(run, Math.round(run.maxHp * 0.35))
      },
      {
        label: '浸泡身体',
        desc: '最大生命 +8（当前生命不变）',
        apply: run => { run.maxHp += 8; return '最大生命 +8。皮肤下像多了一层石质。'; }
      }
    ]
  },
  {
    id: 'curseChest',
    title: '锈蚀宝箱',
    text: '箱子没有锁，只有一排牙。里面躺着一件还在呼吸的遗物，以及一层薄薄的、像灰一样的低语。',
    choices: [
      {
        label: '伸手进去',
        desc: '获得一个遗物，但卡组加入 1 张诅咒',
        apply: run => {
          const id = rollRelic(run);
          if (id) applyRelic(run, id);
          run.deck.push('curse');
          return id
            ? `获得遗物「${RELICS[id].name}」，一张诅咒牌混进了卡组`
            : '只抓到一把灰，诅咒却留下了';
        }
      },
      {
        label: '砸碎它',
        desc: '获得 45 金币',
        apply: run => { run.gold += 45; return '箱子的牙碎了，你捡走 45 金币。'; }
      }
    ]
  },
  {
    id: 'starShrine',
    title: '星之祭坛',
    text: '一尊缺了脑袋的石像立在断阶上，掌心向上，托着一颗正在缓慢旋转的紫色骰子。它的光落在你骰袋的位置，像是认得路。',
    choices: [
      {
        label: '献上 40 金币',
        desc: '随机一颗骰子升级为 8 面',
        disabled: run => run.gold < 40 || run.diceDefs.every(d => (d.faces || 6) >= 8),
        apply: run => {
          run.gold -= 40;
          const pool = run.diceDefs.filter(d => (d.faces || 6) < 8);
          const d = pick(pool);
          d.faces = 8;
          return `一颗${ { red: '红', blue: '蓝', green: '绿', purple: '紫' }[d.color] }骰被改造成了 8 面。石像的掌心空了。`;
        }
      },
      {
        label: '徒手接过星骰',
        desc: '失去 6 HP，获得一张稀有牌',
        disabled: run => run.hp <= 6,
        apply: run => {
          run.hp -= 6;
          const id = rareCard(run);
          return id ? `${addCard(run, id)}，掌心留下一个发光的疤` : '失去了 6 HP，星星没有落进你手里';
        }
      },
      { label: '只是看看', desc: '什么也不发生', apply: () => '你退了半步。骰子还在转，仿佛等了很久，也不在乎再等一会。' }
    ]
  },
  {
    id: 'grave',
    title: '无名坟冢',
    text: '坟头没有碑，只插着半截骰子，点数朝上的一面磨得发亮。土是新翻过的——也许不是土，也许你不想知道。',
    choices: [
      {
        label: '挖开它',
        desc: '一半概率挖出 60 金币，一半概率被咬掉 8 HP',
        apply: run => {
          if (Math.random() < 0.5) {
            run.gold += 60;
            return '土里埋着一个钱袋。60 金币，还带着体温。';
          }
          run.hp -= 8;
          return '土里有什么东西咬住了你的手腕。你丢掉 8 HP 才挣脱出来。';
        }
      },
      {
        label: '拔走那半截骰子',
        desc: '获得一张普通牌',
        apply: run => {
          const pool = rewardPool(run).filter(id => CARDS[id] && CARDS[id].rarity === 'common' && !run.deck.includes(id));
          if (!pool.length) return '你拔出了骰子，但它一文不值。';
          return addCard(run, pick(pool));
        }
      },
      { label: '绕开走', desc: '逝者应得安宁', apply: () => '你绕开了。身后传来一声很轻的、骰子落地的响。' }
    ]
  },
  {
    id: 'diceSmith',
    title: '骰匠',
    text: '一个瞎眼老人正在给骰子上漆。他不用看，指腹一摸就知道哪一面歪了。「多一颗骰子，你就多一次犯错的机会。」',
    choices: [
      {
        label: '付 45 金币',
        desc: '骰袋 +1 颗骰（随机颜色）',
        disabled: run => run.gold < 45,
        apply: run => {
          run.gold -= 45;
          const color = pick(['red', 'blue', 'green']);
          run.diceDefs.push({ color, faces: 6 });
          return '骰袋里多了一颗骰子。它在你手里发烫。';
        }
      },
      { label: '转身离开', desc: '不花这笔钱', apply: () => '老人继续上漆，没有再抬头。' }
    ]
  },
  {
    id: 'blackMarket',
    title: '骰子黑市',
    text: '帘子后面的商人没有脸，只有一只摊开的手掌，掌心躺着一颗紫得发黑的骰子。「它什么颜色都算。你懂我的意思。」',
    choices: [
      {
        label: '付 55 金币买下',
        desc: '获得 1 颗紫骰（触发所有颜色加成）',
        disabled: run => run.gold < 55,
        apply: run => {
          run.gold -= 55;
          run.diceDefs.push({ color: 'purple', faces: 6 });
          return '紫骰落进骰袋的瞬间，所有骰子都轻轻响了一声。';
        }
      },
      {
        label: '把手上的金币抢走',
        desc: '获得 40 金币，卡组加入 1 张诅咒',
        apply: run => {
          run.gold += 40;
          run.deck.push('curse');
          return '你抢走 40 金币跑出帘子。身后有低语跟着你——它钻进了卡组。';
        }
      },
      { label: '掀帘离开', desc: '不碰黑市的东西', apply: () => '帘子放下时，那只手还保持着摊开的姿势。' }
    ]
  },
  {
    id: 'hourglassAltar',
    title: '时光沙漏',
    text: '半人高的沙漏立在祭坛中央，上半的沙子悬在半空不落。沙粒里偶尔闪过金币的反光——也许时间在这里可以折现。',
    choices: [
      {
        label: '献上 10 HP',
        desc: '本局战斗金币奖励 +30%',
        disabled: run => run.hp <= 10,
        apply: run => {
          run.hp -= 10;
          run.goldBoost = 1.3;
          return '沙子落下来了。从今往后，每一场胜利都会多掉落三成金币。';
        }
      },
      {
        label: '倒转沙漏',
        desc: '失去 20 金币，回复 30% 最大生命',
        disabled: run => run.gold < 20,
        apply: run => {
          run.gold -= 20;
          return `失去 20 金币，${heal(run, Math.round(run.maxHp * 0.3))}。`;
        }
      },
      { label: '不去动它', desc: '时间会自己走', apply: () => '你走远了。沙漏里的沙又开始向下落。' }
    ]
  },
  {
    id: 'diceCup',
    title: '神秘骰盅',
    text: '石桌上扣着一只骰盅，还在自己轻轻晃。掀开——骰子会作证；不掀——它会一直响到地牢尽头。',
    choices: [
      {
        label: '掀开骰盅',
        desc: '一半概率一颗骰升级为 8 面，一半概率加入 1 张诅咒',
        apply: run => {
          const pool = run.diceDefs.filter(d => (d.faces || 6) < 8);
          if (Math.random() < 0.5 && pool.length) {
            const d = pick(pool);
            d.faces = 8;
            const cn = { red: '红', blue: '蓝', green: '绿', purple: '紫' }[d.color];
            return `骰盅里跳出一颗光。你的${cn}骰变成了 8 面。`;
          }
          run.deck.push('curse');
          return '骰盅是空的。但你回去的时候，卡组重了一点。';
        }
      },
      { label: '不掀', desc: '让它响着吧', apply: () => '你离开了。身后骰盅的响声轻了下来，像是在失望。' }
    ]
  },
  {
    id: 'hermit',
    title: '地牢隐士',
    text: '老人靠墙坐着，面前摆着一盆清水。「我洗掉过很多名字。」他看了看你的骰袋，「也洗得掉牌。」',
    choices: [
      {
        label: '请求净化',
        desc: '从卡组移除一张牌（优先诅咒），回复 10 HP',
        apply: run => {
          const idx = run.deck.indexOf('curse');
          if (idx < 0) {
            const commonIdx = run.deck.findIndex(k => CARDS[k] && CARDS[k].rarity === 'common' && CARDS[k].type !== 'curse');
            if (commonIdx < 0) return '你的卡组太干净了，反而无从洗起。';
            run.deck.splice(commonIdx, 1);
          } else {
            run.deck.splice(idx, 1);
          }
          heal(run, 10);
          return '一张牌在水里化开了。你觉得骰袋轻了一些。（回复 10 HP）';
        }
      },
      {
        label: '偷他的水盆',
        desc: '获得一张稀有牌，但卡组加入 2 张诅咒',
        apply: run => {
          const id = rareCard(run);
          if (id) addCard(run, id);
          run.deck.push('curse', 'curse');
          return '你抱着水盆就跑。两张诅咒牌从盆底追了上来。';
        }
      },
      { label: '点头致意', desc: '不打扰隐士', apply: () => '老人向你点了点头，继续看水。' }
    ]
  },
  {
    id: 'cliffNest',
    title: '悬崖鸟窝',
    text: '断桥尽头的石缝里有一个鸟窝，三颗蛋泛着温润的光。母鸟不知去向——也可能正从你背后看着。',
    choices: [
      {
        label: '拿走一颗蛋',
        desc: '回复 18 HP',
        apply: run => heal(run, 18)
      },
      {
        label: '全部掏走',
        desc: '一半概率获得 70 金币，一半概率摔下去失去 12 HP',
        apply: run => {
          if (Math.random() < 0.5) {
            run.gold += 70;
            return '蛋壳里全是凝成晶体的蛋黄。卖相很好，70 金币到手。';
          }
          run.hp -= 12;
          return '石缝垮了。你丢掉 12 HP 才爬上来，一颗蛋也没剩下。';
        }
      },
      { label: '把窝原样盖好', desc: '有些东西不该动', apply: () => '你退回桥边。风里似乎有一声鸟鸣，像道谢。' }
    ]
  },
  {
    id: 'abyss',
    title: '深渊低语',
    text: '地面裂了一道缝，缝里没有风也没有声音，但你的骰袋自己在响。「给我一颗骰子。」它说，「我给你很多很多东西。」',
    choices: [
      {
        label: '献出一颗骰子',
        desc: '失去 1 颗骰（至少保留 3 颗），获得 90 金币和一张稀有牌',
        disabled: run => run.diceDefs.length <= 3,
        apply: run => {
          const d = run.diceDefs.pop();
          run.gold += 90;
          const id = rareCard(run);
          const cn = { red: '红', blue: '蓝', green: '绿', purple: '紫' }[d.color];
          return id
            ? `你把${cn}骰丢了下去。90 金币从缝里浮上来，${addCard(run, id)}。`
            : '你把一颗骰丢了下去，90 金币浮了上来。骰袋从此少了一声响。';
        }
      },
      { label: '捂住骰袋走开', desc: '一颗都不能少', apply: () => '低语在你背后降下去，最后变成一声很轻的、骰子落地的响。' }
    ]
  }
];

export function rollEvent(run, seen = [], chapter = null) {
  let base = EVENTS;
  // 章节地图：事件从本章事件池抽，池空（或旧存档 chapter 为空）则回退全池
  if (chapter !== null && CHAPTERS[chapter] && CHAPTERS[chapter].events.length) {
    const ids = CHAPTERS[chapter].events;
    const chapterEvents = EVENTS.filter(e => ids.includes(e.id));
    if (chapterEvents.length) base = chapterEvents;
  }
  const pool = base.filter(e => !seen.includes(e.id));
  return pick(pool.length ? pool : base);
}

export function eventCards(run) {
  return shuffle(rewardPool(run)).slice(0, 2);
}
