/* ============================================================
 *  tubeskin.js —— 签筒换肤：按节气自动切换四季外观
 *  春(竹) 夏(朱漆) 秋(铜) 冬(墨梅)
 * ============================================================ */
(function (global) {
  'use strict';
  var NS = global.QF = global.QF || {};

  // 节气 → 季节
  var SPRING = ['立春', '雨水', '惊蛰', '春分', '清明', '谷雨'];
  var SUMMER = ['立夏', '小满', '芒种', '夏至', '小暑', '大暑'];
  var AUTUMN = ['立秋', '处暑', '白露', '秋分', '寒露', '霜降'];
  var WINTER = ['立冬', '小雪', '大雪', '冬至', '小寒', '大寒'];

  var SKINS = {
    spring: {
      key: 'spring',
      name: '春 · 竹',
      label: '竹',
      // 竹青
      top: '#2f4230',
      mid: '#3d553c',
      light: '#5c7452',
      deep: '#1e2b1f',
      rim: 'rgba(170, 195, 150, 0.26)',
      gold: 'rgba(214, 206, 168, 0.40)',
      glow: 'rgba(61, 85, 60, 0.30)',
      labelColor: '#dfe6d2',
      desc: '竹青一节，气自清'
    },
    summer: {
      key: 'summer',
      name: '夏 · 朱漆',
      label: '漆',
      top: '#6a231b',
      mid: '#8a2f25',
      light: '#a8453a',
      deep: '#43130d',
      rim: 'rgba(240, 190, 130, 0.26)',
      gold: 'rgba(226, 208, 160, 0.46)',
      glow: 'rgba(138, 47, 37, 0.32)',
      labelColor: '#f2dcbc',
      desc: '朱漆一筒，喜气盛'
    },
    autumn: {
      key: 'autumn',
      name: '秋 · 铜',
      label: '铜',
      top: '#4e3a22',
      mid: '#6b4f2c',
      light: '#8f6c3e',
      deep: '#33240f',
      rim: 'rgba(228, 202, 148, 0.32)',
      gold: 'rgba(228, 206, 148, 0.52)',
      glow: 'rgba(143, 108, 62, 0.28)',
      labelColor: '#f0e2c2',
      desc: '古铜一器，厚重稳'
    },
    winter: {
      key: 'winter',
      name: '冬 · 墨梅',
      label: '梅',
      top: '#23242b',
      mid: '#31323c',
      light: '#4a4c59',
      deep: '#131419',
      rim: 'rgba(200, 205, 220, 0.22)',
      gold: 'rgba(224, 220, 206, 0.38)',
      glow: 'rgba(90, 96, 120, 0.26)',
      labelColor: '#e2e0da',
      desc: '墨色一枝，静待春'
    }
  };

  /** 由节气名得到季节 key */
  function seasonOf(termName) {
    if (SPRING.indexOf(termName) >= 0) return 'spring';
    if (SUMMER.indexOf(termName) >= 0) return 'summer';
    if (AUTUMN.indexOf(termName) >= 0) return 'autumn';
    if (WINTER.indexOf(termName) >= 0) return 'winter';
    return 'summer';
  }

  /** 应用皮肤到签筒 DOM */
  function apply(skinKey, root) {
    var skin = SKINS[skinKey] || SKINS.summer;
    root = root || document;
    var tube = root.querySelector('#tube');
    if (!tube) return skin;

    tube.setAttribute('data-skin', skin.key);
    // 用 CSS 变量驱动
    tube.style.setProperty('--t-top', skin.top);
    tube.style.setProperty('--t-mid', skin.mid);
    tube.style.setProperty('--t-light', skin.light);
    tube.style.setProperty('--t-deep', skin.deep);
    tube.style.setProperty('--t-rim', skin.rim);
    tube.style.setProperty('--t-gold', skin.gold);
    tube.style.setProperty('--t-glow', skin.glow);
    tube.style.setProperty('--t-label', skin.labelColor);

    var lbl = root.querySelector('.tube-label');
    if (lbl) lbl.textContent = skin.label;

    var nameEl = root.querySelector('#skin-name');
    if (nameEl) nameEl.textContent = skin.name;

    return skin;
  }

  NS.tubeskin = {
    SKINS: SKINS,
    seasonOf: seasonOf,
    apply: apply,
    list: function () { return [SKINS.spring, SKINS.summer, SKINS.autumn, SKINS.winter]; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
