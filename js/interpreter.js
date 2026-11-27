/* ============================================================
 *  interpreter.js —— 解签文案生成（纯模板，无网络）
 *  组成：签意 / 天象呼应 / 星座点拨 / 一日宜忌 / 金句
 * ============================================================ */
(function (global) {
  'use strict';
  var NS = global.QF = global.QF || {};

  /* ---------------- 7 句金句（用户提供，原样保留） ---------------- */
  var GOLDEN_LINES = [
    '请珍惜珍惜你的人',
    '把注意力留给自己',
    '不要让在意你的人等太久',
    '今日会有人思念你',
    '一睁眼就给你发信息的人绝对是想你了',
    '分享欲是最高等的浪漫',
    '美食可以自己享用，但可以分享给在意的人'
  ];

  /* ---------------- 等级 → 语气 ---------------- */
  var LEVEL_TONE = {
    3: {
      opener: ['此签得上上，诸事顺遂', '此为上上之签，气象开阔', '上上吉签，所愿可期'],
      bless: '今日所遇，多半是好事'
    },
    2: {
      opener: ['此签得上吉，渐入佳境', '上吉之签，安稳可守', '此为上吉，宜稳中求进'],
      bless: '今日所行，多半有回音'
    },
    1: {
      opener: ['此签得中吉，平顺可期', '中吉之签，尚有余地', '此为中吉，宜守不宜争'],
      bless: '今日所遇，多半无碍'
    }
  };

  /* ---------------- 月相 → 情绪意象 ---------------- */
  var MOON_MOOD = [
    '朔月幽微，是蓄势的时候',
    '眉月如钩，心愿才刚抬头',
    '上弦已明，一半的光已经到位',
    '盈凸将至，佳期近了',
    '望月正圆，圆满之事可期',
    '亏凸而未减，余韵犹长',
    '下弦半隐，宜退一步看',
    '残月将尽，新的一轮已在路上'
  ];

  /* ---------------- 二十八宿 → 行动提示 ---------------- */
  var XIU_ACTION = {
    角: '适合新开局，把想做的事写下第一步',
    亢: '适合立一个高一点的目标',
    氐: '适合打基础、修旧物',
    房: '适合回家、与家人吃一顿饭',
    心: '适合谈心，把心里话说明白',
    尾: '适合收尾，把拖着的尾巴清理干净',
    箕: '适合变通，换个方式试试',
    斗: '适合放宽心，别跟小事计较',
    牛: '适合积累，做一件需要时间的事',
    女: '适合坚持，别在中途松手',
    虚: '适合静一静，什么都不做也行',
    危: '适合慎言，重要的话想三秒再说',
    室: '适合收拾屋子、整理账本',
    壁: '适合沉淀阅读、整理旧资料',
    奎: '适合动笔，写点什么',
    娄: '适合取舍，扔掉不需要的',
    胃: '适合好好吃饭，照顾身体',
    昴: '适合结伴，一个人做不来就找人',
    毕: '适合果决，做那个决定',
    觜: '适合守拙，别急着露锋芒',
    参: '适合展示才华，被看见不难',
    井: '适合蓄力，养精蓄锐',
    鬼: '适合审时度势，先观察',
    柳: '适合耐心，等一个结果',
    星: '适合笑一笑，展颜即有运',
    张: '适合放开手脚，舒展一下',
    翼: '适合远行、换个环境',
    轸: '适合动身，出门走走'
  };

  /* ---------------- 星座 × 主题 → 专属点拨 ---------------- */
  // key = 星座id + '|' + 签 theme
  var WISDOM = {
    'aries|勇': '你本就不缺冲劲，缺的只是把冲劲留一点给身边人',
    'aries|始': '开头这件事你最擅长，难的往往是收尾',
    'aries|诚': '你的直率是优点，加上一分缓，就是大优点',
    'aries|炼': '火炼过的你，比从前更耐烧',
    'aries|独': '一个人走也不错，但别拒绝顺路的人',
    'aries|息': '你可以停一下，没人会因为这一点就小看你',
    'aries|借': '你那句说不出口的软话，其实很管用',

    'taurus|稳': '你的慢不是缺点，是你的护城河',
    'taurus|璞': '不必急着证明，时间自会替你开口',
    'taurus|足': '先照顾好自己的胃和睡眠，其他都好说',
    'taurus|拙': '你的笨办法，往往最管用',
    'taurus|旧': '心里那个旧人，主动联系一下',
    'taurus|候': '不催花开，花自己会来',
    'taurus|安': '你已经拥有得比自己以为的多',

    'gemini|双': '两面都是你，不必只留一面',
    'gemini|言': '你说出口的关心，比你想的有分量',
    'gemini|择': '念头少一点，日子就顺一点',
    'gemini|信': '发出去的消息，会有回音',
    'gemini|思': '你惦记的人，也在同一个夜晚',
    'gemini|悟': '想通这件事，会比你想的来得早',
    'gemini|兴': '让自己高兴，也是正经事',

    'cancer|归': '回家这件事，永远值得安排进日程',
    'cancer|柔': '你的心软是福气，但要留一点给自己',
    'cancer|栖': '心定下来，家就在了',
    'cancer|己': '照顾别人之前，先抱抱自己',
    'cancer|忆': '旧时光里有糖，可以放心回头尝一口',
    'cancer|长': '平平常常的陪伴，是最长情的',
    'cancer|圆': '把家人聚一聚，福气就在桌上',

    'leo|耀': '你的光不需要别人许可',
    'leo|德': '你给过的善意，有人在悄悄记着',
    'leo|屈': '偶尔低一次头，是更大的气度',
    'leo|戏': '别急着退场，还有好戏',
    'leo|慷': '大方这件事，你不会亏',
    'leo|热': '保持热忱，这世上多的是被磨冷的人',
    'leo|众': '喊一声，会有人来',

    'virgo|精': '你的细致早晚被人看见',
    'virgo|成': '你比较慢，是慢在把事做对',
    'virgo|宽': '对自己松一点，也是效率',
    'virgo|明': '你的直觉很准，信它',
    'virgo|润': '不声不响的好，最长久',
    'virgo|简': '删掉一半，留出呼吸',
    'virgo|真': '不用比，你的格子自有它的颜色',

    'libra|圆': '你想要的和谐，正在回来',
    'libra|缘': '对的人，相处起来是不费力的',
    'libra|决': '选哪个都行，但今天该选了',
    'libra|和': '不必争赢，能听懂就够',
    'libra|静': '有些心意不必说出口，做出来就好',
    'libra|兼': '你值得被两边都善待',
    'libra|聚': '把想见的人约出来，是最简单的幸福',

    'scorpio|静': '沉默是你的力量，不必解释',
    'scorpio|专': '你的深情很珍贵，给对了人就值得',
    'scorpio|生': '过去的，就让它过去',
    'scorpio|言': '憋在心里的话，说出口的那一刻就轻了',
    'scorpio|望': '天黑得最深的时候，星最亮',
    'scorpio|放': '放下不是输，是终于放过自己',
    'scorpio|真': '再靠近一步试试，对方没有你想的那么远',

    'sagittarius|远': '你要的远方，路已经在脚下',
    'sagittarius|行': '那趟想去的旅行，值得安排',
    'sagittarius|回': '你身后一直有人在，回头看看',
    'sagittarius|自': '自由不是远走，是不被情绪困住',
    'sagittarius|乐': '你的乐观会救你，也会救身边的人',
    'sagittarius|缘': '随缘这件事，你本来就懂',
    'sagittarius|梦': '今晚睡个好觉，是新一天的开始',

    'capricorn|登': '你回头看看，已经走了很远',
    'capricorn|恒': '你的坚持，从来不是白费',
    'capricorn|托': '把担子分一点出去，不叫认输',
    'capricorn|积': '你攒下的东西，快到了能用的时时候',
    'capricorn|闲': '休息也是工作的一部分',
    'capricorn|新': '在熟悉的地方，也能长出新芽',
    'capricorn|度': '不用做第一名，走到就算赢',

    'aquarius|独': '你的不合群，是你的天赋',
    'aquarius|启': '灵感来的时候，先记下再说',
    'aquarius|知': '懂你的人会出现，不必费力解释',
    'aquarius|藏': '今天收着点，明天加分',
    'aquarius|创': '按自己的想法来，这次没错',
    'aquarius|思': '夜里想不通的事，写下来就通了',
    'aquarius|释': '轻装上阵，才能走得远',

    'pisces|通': '你感觉到的，对方大概率也感觉到了',
    'pisces|善': '你的善良会有回报，只是不在此刻',
    'pisces|守': '温柔要有边界，才不会被辜负',
    'pisces|醒': '回到现实里，有人为你留着一碗热汤',
    'pisces|诗': '你那些细腻的心事，是很好的东西',
    'pisces|放': '松手的那一刻，你会发现手是空的，也是轻的',
    'pisces|春': '新的开始正在靠近，准备好接住它'
  };

  // 通用补白（各星座适用）
  var COMMON_ADVICE = [
    '把今天的一件小事，认认真真做完',
    '对一个人说一句感谢的话',
    '走一段不常走的路',
    '把想说的话，用文字发出去',
    '留半小时给自己，什么都不做',
    '整理一下桌面，心也会跟着清空',
    '早一点回家，或者早一点睡'
  ];

  function pick(arr, seed) {
    return arr[Math.abs(seed) % arr.length];
  }

  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* ---------------- 主生成函数 ---------------- */
  /**
   * @param {Object} sign    签对象
   * @param {Object} zodiac  星座对象
   * @param {Object} sky     astro.getToday() 结果
   * @param {Array}  golden  随机金句（每条调用时重新随机）
   */
  function interpret(sign, zodiac, sky) {
    var seed = hashStr(sign.no + '|' + zodiac.id + '|' + sky.dateKey);
    var tone = LEVEL_TONE[sign.level] || LEVEL_TONE[2];

    // 1) 签意
    var opener = pick(tone.opener, seed);
    var judge = sign.judge.replace(/^此签主/, '主');
    var meaning = opener + '。此签' + judge + ' ' + sign.body;

    // 2) 天象呼应：月相 + 节气 + 值日宿
    var moonMood = MOON_MOOD[sky.moon.index] || '月有阴晴，各有其时';
    var xiuAct = XIU_ACTION[sky.xiu.name] || '顺势而为';

    var termLine;
    if (sky.term.isNear) {
      termLine = '时近' + sky.term.next + '，节气将近，' + sky.term.next +
                 '前后的日子，宜留一份心意';
    } else {
      termLine = '正值' + sky.term.current + '，' + monthSeasonLine(sky.term.current);
    }

    var skyPart = '今日' + sky.moon.name + '，' + moonMood +
                  '；' + sky.xiu.full + '当值，' + xiuAct + '。' +
                  termLine + '。';

    // 3) 星座点拨
    var wisdom = WISDOM[zodiac.id + '|' + sign.theme] ||
                 pick(COMMON_ADVICE, seed + 7);
    var coreTxt = zodiac.trait.core.replace(/^你/, '');
    var needTxt = zodiac.trait.need.replace(/^偶尔/, '偶尔').replace(/。$/, '');
    var zodiacPart = '属' + zodiac.name + '的你，' + coreTxt +
                     '。签意落在「' + sign.theme + '」字上：' + wisdom +
                     '。今日，' + needTxt + '。';

    // 4) 宜忌
    var yiPart = '宜：' + sky.yi.join('、') + '。忌：' + sky.ji.join('、') + '。';

    // 5) 结语
    var close = tone.bless + '。';

    return {
      meaning: meaning,
      sky: skyPart,
      zodiac: zodiacPart,
      yi: yiPart,
      close: close,
      full: meaning + skyPart + zodiacPart + yiPart + close
    };
  }

  function monthSeasonLine(term) {
    var map = {
      立春: '春意才起，心事也该换新', 雨水: '润物无声，心里的旱也该松了',
      惊蛰: '万物都在醒，你也该动了', 春分: '昼夜均分，正好不偏不倚',
      清明: '天地清明，适合放下旧事', 谷雨: '雨生百谷，付出会有回报',
      立夏: '生机正盛，宜迎光而上', 小满: '将满未满，刚刚好',
      芒种: '忙里有序，越忙越稳', 夏至: '日至长时，宜养心安神',
      小暑: '暑热渐盛，心静自然凉', 大暑: '热到极处，转凉已在路上',
      立秋: '风凉一分，心事也轻一分', 处暑: '暑气将退，宜调整脚步',
      白露: '露白如珠，宜珍重自己', 秋分: '秋色平分，正好收一件大事',
      寒露: '露凉生寒，宜添衣加暖', 霜降: '霜落草木，宜沉稳下来',
      立冬: '水始成冰，宜藏而养息', 小雪: '天寒地静，宜守稳日子',
      大雪: '雪覆山河，静中有大音', 冬至: '一阳来复，春已在路上',
      小寒: '寒深一笔，宜温养身心', 大寒: '岁末在此，宜团聚相守'
    };
    return map[term] || '四时有序，顺其自然';
  }

  /* ---------------- 金句 ---------------- */
  function randomGolden(except) {
    if (GOLDEN_LINES.length <= 1) return GOLDEN_LINES[0] || '';
    var idx;
    var guard = 0;
    do {
      idx = Math.floor(Math.random() * GOLDEN_LINES.length);
      guard++;
    } while (GOLDEN_LINES[idx] === except && guard < 12);
    return GOLDEN_LINES[idx];
  }

  NS.interpreter = {
    interpret: interpret,
    randomGolden: randomGolden,
    GOLDEN_LINES: GOLDEN_LINES,
    hashStr: hashStr
  };
})(typeof window !== 'undefined' ? window : globalThis);
