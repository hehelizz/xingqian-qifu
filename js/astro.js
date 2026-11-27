/* ============================================================
 *  astro.js —— 当日天象推算（纯离线，无网络）
 *  内容：儒略日 / 干支 / 节气 / 月相 / 二十八宿值日 / 宜忌
 * ============================================================ */
(function (global) {
  'use strict';

  var NS = global.QF = global.QF || {};

  /* ---------------- 常量表 ---------------- */
  var GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var CN_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

  // 二十四节气：按太阳黄经（度）排列，从立春 315° 起
  // 用作「季节感」与签文意象的锚点
  var TERMS = [
    { name: '小寒', deg: 285 }, { name: '大寒', deg: 300 },
    { name: '立春', deg: 315 }, { name: '雨水', deg: 330 },
    { name: '惊蛰', deg: 345 }, { name: '春分', deg: 0 },
    { name: '清明', deg: 15 }, { name: '谷雨', deg: 30 },
    { name: '立夏', deg: 45 }, { name: '小满', deg: 60 },
    { name: '芒种', deg: 75 }, { name: '夏至', deg: 90 },
    { name: '小暑', deg: 105 }, { name: '大暑', deg: 120 },
    { name: '立秋', deg: 135 }, { name: '处暑', deg: 150 },
    { name: '白露', deg: 165 }, { name: '秋分', deg: 180 },
    { name: '寒露', deg: 195 }, { name: '霜降', deg: 210 },
    { name: '立冬', deg: 225 }, { name: '小雪', deg: 240 },
    { name: '大雪', deg: 255 }, { name: '冬至', deg: 270 }
  ];

  // 二十八宿（顺时针），含七曜与四象
  var XIU = [
    { name: '角', yao: '木', xiang: '东方青龙' },
    { name: '亢', yao: '金', xiang: '东方青龙' },
    { name: '氐', yao: '土', xiang: '东方青龙' },
    { name: '房', yao: '日', xiang: '东方青龙' },
    { name: '心', yao: '月', xiang: '东方青龙' },
    { name: '尾', yao: '火', xiang: '东方青龙' },
    { name: '箕', yao: '水', xiang: '东方青龙' },

    { name: '斗', yao: '木', xiang: '北方玄武' },
    { name: '牛', yao: '金', xiang: '北方玄武' },
    { name: '女', yao: '土', xiang: '北方玄武' },
    { name: '虚', yao: '日', xiang: '北方玄武' },
    { name: '危', yao: '月', xiang: '北方玄武' },
    { name: '室', yao: '火', xiang: '北方玄武' },
    { name: '壁', yao: '水', xiang: '北方玄武' },

    { name: '奎', yao: '木', xiang: '西方白虎' },
    { name: '娄', yao: '金', xiang: '西方白虎' },
    { name: '胃', yao: '土', xiang: '西方白虎' },
    { name: '昴', yao: '日', xiang: '西方白虎' },
    { name: '毕', yao: '月', xiang: '西方白虎' },
    { name: '觜', yao: '火', xiang: '西方白虎' },
    { name: '参', yao: '水', xiang: '西方白虎' },

    { name: '井', yao: '木', xiang: '南方朱雀' },
    { name: '鬼', yao: '金', xiang: '南方朱雀' },
    { name: '柳', yao: '土', xiang: '南方朱雀' },
    { name: '星', yao: '日', xiang: '南方朱雀' },
    { name: '张', yao: '月', xiang: '南方朱雀' },
    { name: '翼', yao: '火', xiang: '南方朱雀' },
    { name: '轸', yao: '水', xiang: '南方朱雀' }
  ];

  // 二十八宿各自意象（解签时引用）
  var XIU_OMEN = {
    角: '角宿主开物成务，宜谋新',
    亢: '亢宿主高远，宜立志',
    氐: '氐宿主根基，宜夯实',
    房: '房宿主家宅，宜团聚',
    心: '心宿主情思，宜倾谈',
    尾: '尾宿主收束，宜善后',
    箕: '箕宿主风动，宜变通',
    斗: '斗宿主度量，宜宽和',
    牛: '牛宿主勤恳，宜积累',
    女: '女宿主柔韧，宜持守',
    虚: '虚宿主空灵，宜静心',
    危: '危宿主高位，宜慎言',
    室: '室宿主安居，宜整理',
    壁: '壁宿主壁藏，宜沉淀',
    奎: '奎宿主文采，宜著述',
    娄: '娄宿主聚散，宜取舍',
    胃: '胃宿主食禄，宜饱暖',
    昴: '昴宿主七聚，宜结伴',
    毕: '毕宿主捕获，宜果决',
    觜: '觜宿主机锋，宜守拙',
    参: '参宿主张扬，宜显才',
    井: '井宿主深泉，宜蓄力',
    鬼: '鬼宿主窥察，宜审势',
    柳: '柳宿主垂柔，宜耐心',
    星: '星宿主光明，宜展颜',
    张: '张宿主舒展，宜放开',
    翼: '翼宿主飞扬，宜远行',
    轸: '轸宿主车马，宜动身'
  };

  var MOON_PHASES = [
    { name: '朔月', desc: '月隐其辉，万事待始', emoji: '🌑', phase: 0 },
    { name: '眉月', desc: '新月如钩，微光渐起', emoji: '🌒', phase: 0.125 },
    { name: '上弦月', desc: '月满半轮，势已过半', emoji: '🌓', phase: 0.25 },
    { name: '盈凸月', desc: '月将圆满，佳期在望', emoji: '🌔', phase: 0.375 },
    { name: '望月', desc: '满月当空，光华最盛', emoji: '🌕', phase: 0.5 },
    { name: '亏凸月', desc: '月渐缺而辉不减', emoji: '🌖', phase: 0.625 },
    { name: '下弦月', desc: '月隐其半，静待重圆', emoji: '🌗', phase: 0.75 },
    { name: '残月', desc: '残月将尽，新机在即', emoji: '🌘', phase: 0.875 }
  ];

  var YI = ['静坐', '相思', '寄信', '赏月', '品茗', '远行', '读书', '会友', '侍亲',
            '置物', '祈福', '浣衣', '登高', '许诺', '听风', '守时', '分享', '对谈'];
  var JI = ['争执', '迟疑', '熬夜', '妄断', '轻诺', '攀比', '躁进', '忘恩',
            '冷语', '独断', '贪多', '较真'];

  /* ---------------- 儒略日与干支 ---------------- */
  function toJD(date) {
    var y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100);
    var B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) +
           Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  // 干支：以 1949-10-01 甲子日附近的已知基准日推算
  // 基准：2000-01-07 为甲子日
  var JIAZI_BASE = toJD(new Date(2000, 0, 7));
  function dayGanZhi(date) {
    var diff = Math.round(toJD(date) - JIAZI_BASE);
    var idx = ((diff % 60) + 60) % 60;
    return GAN[idx % 10] + ZHI[idx % 12];
  }

  // 年干支（以立春为界，粗略按公历 2 月 4 日）
  function yearGanZhi(date) {
    var y = date.getFullYear();
    if (date.getMonth() + 1 < 2 || (date.getMonth() + 1 === 2 && date.getDate() < 4)) {
      y -= 1;
    }
    var idx = ((y - 1984) % 60 + 60) % 60;
    return GAN[idx % 10] + ZHI[idx % 12];
  }

  /* ---------------- 太阳黄经（近似） ---------------- */
  // 只用低精度公式即可判断节气，误差在半天以内，够用
  function sunLongitude(jd) {
    var T = (jd - 2451545.0) / 36525.0;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    var Mr = M * Math.PI / 180;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr) +
            (0.019993 - 0.000101 * T) * Math.sin(2 * Mr) +
            0.000289 * Math.sin(3 * Mr);
    var trueL = L0 + C;
    var omega = 125.04 - 1934.136 * T;
    var lambda = trueL - 0.00569 - 0.00478 * Math.sin(omega * Math.PI / 180);
    return ((lambda % 360) + 360) % 360;
  }

  // 找出今天处于哪两个节气之间，以及距下一个节气约几天
  function termInfo(date) {
    var jd = toJD(date) + 0.5; // 当日中午
    var lon = sunLongitude(jd);
    // 找到 <= 当前黄经 的最大节气起点
    var sorted = TERMS.slice().sort(function (a, b) { return a.deg - b.deg; });
    var cur = sorted[0], next = sorted[1], curIdx = 0;
    for (var i = 0; i < sorted.length; i++) {
      if (sorted[i].deg <= lon) { cur = sorted[i]; curIdx = i; }
    }
    next = sorted[(curIdx + 1) % sorted.length];
    var gap = (next.deg - lon + 360) % 360;
    var daysToNext = Math.round(gap / 0.9856);
    return {
      current: cur.name,
      next: next.name,
      daysToNext: daysToNext,
      isNear: daysToNext <= 2
    };
  }

  /* ---------------- 月相 ---------------- */
  function moonPhase(date) {
    var jd = toJD(date);
    // 已知新月基准：2000-01-06 18:14 UTC
    var knownNew = 2451550.1;
    var synodic = 29.530588853;
    var age = ((jd - knownNew) % synodic + synodic) % synodic;
    var idx = Math.floor((age / synodic) * 8 + 0.5) % 8;
    return {
      name: MOON_PHASES[idx].name,
      desc: MOON_PHASES[idx].desc,
      emoji: MOON_PHASES[idx].emoji,
      index: idx,
      age: age,
      illum: Math.round((1 - Math.cos(2 * Math.PI * age / synodic)) / 2 * 100)
    };
  }

  /* ---------------- 二十八宿值日 ---------------- */
  // 以 2000-01-07（甲子日）为起始，按固定顺序轮值
  function xiuOfDay(date) {
    var diff = Math.round(toJD(date) - JIAZI_BASE);
    var idx = ((diff % 28) + 28) % 28;
    var x = XIU[idx];
    return {
      name: x.name,
      yao: x.yao,
      xiang: x.xiang,
      full: x.yao + x.name,
      omen: XIU_OMEN[x.name],
      index: idx
    };
  }

  /* ---------------- 宜忌（按日辰稳定） ---------------- */
  function yiJi(date) {
    var diff = Math.round(toJD(date) - JIAZI_BASE);
    var yi = [], ji = [];
    for (var i = 0; i < 3; i++) {
      yi.push(YI[Math.abs(diff * 7 + i * 13 + 3) % YI.length]);
    }
    for (var j = 0; j < 2; j++) {
      ji.push(JI[Math.abs(diff * 11 + j * 17 + 5) % JI.length]);
    }
    // 去重
    yi = yi.filter(function (v, i2, a) { return a.indexOf(v) === i2; });
    ji = ji.filter(function (v, i2, a) { return a.indexOf(v) === i2; });
    return { yi: yi, ji: ji };
  }

  /* ---------------- 汇总 ---------------- */
  function getToday(date) {
    date = date || new Date();
    var t = termInfo(date);
    var m = moonPhase(date);
    var x = xiuOfDay(date);
    var yj = yiJi(date);
    var gz = dayGanZhi(date);

    // 节气提示语
    var tip;
    if (t.isNear) {
      tip = '时近' + t.next + '，天地气机将转';
    } else {
      tip = '正值' + t.current + '，' + seasonMood(t.current);
    }

    return {
      date: date,
      dateKey: dateKey(date),
      dateText: date.getFullYear() + '年' + (date.getMonth() + 1) + '月' +
                date.getDate() + '日',
      ganZhi: gz,
      yearGanZhi: yearGanZhi(date),
      term: t,
      moon: m,
      xiu: x,
      yi: yj.yi,
      ji: yj.ji,
      tip: tip,
      // 供解签模板引用的一句「天象注脚」
      sky: m.desc + '，' + x.full + '当值'
    };
  }

  function seasonMood(termName) {
    var map = {
      立春: '木气初生，宜启新', 雨水: '润物无声，宜蓄养', 惊蛰: '雷动虫醒，宜行动',
      春分: '昼夜平分，宜持中', 清明: '气清景明，宜释怀', 谷雨: '雨生百谷，宜耕耘',
      立夏: '万物并秀，宜生长', 小满: '将满未满，宜知足', 芒种: '忙收忙种，宜勤勉',
      夏至: '日长至短，宜静养', 小暑: '暑气渐盛，宜清心', 大暑: '火气最烈，宜守静',
      立秋: '金气收敛，宜收束', 处暑: '暑退秋来，宜调息', 白露: '露凝成霜，宜珍重',
      秋分: '阴阳相半，宜平衡', 寒露: '露寒风起，宜添衣', 霜降: '草木黄落，宜沉淀',
      立冬: '水气始凝，宜藏养', 小雪: '天地闭塞，宜守拙', 大雪: '雪满山河，宜静候',
      冬至: '阳气初动，宜待春', 小寒: '寒气渐深，宜温养', 大寒: '岁末之极，宜团圆'
    };
    return map[termName] || '四时流转，宜顺势';
  }

  function dateKey(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }

  /* ---------------- 导出 ---------------- */
  NS.astro = {
    getToday: getToday,
    dateKey: dateKey,
    toJD: toJD,
    dayGanZhi: dayGanZhi,
    termInfo: termInfo,
    moonPhase: moonPhase,
    xiuOfDay: xiuOfDay,
    cnNum: CN_NUM,
    GAN: GAN,
    ZHI: ZHI
  };
})(typeof window !== 'undefined' ? window : globalThis);
