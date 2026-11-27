/* ============================================================
 *  zodiacIcons.js —— 十二星座古铜浮雕图标（内联 SVG）
 *  风格：粗笔触轮廓 + 铜金渐变 + 内浮雕高光/阴影
 * ============================================================ */
(function (global) {
  'use strict';
  var NS = global.QF = global.QF || {};

  // 统一的 64x64 画布，线条用 stroke 表现（strokeWidth 4.6 出厚重感）
  var PATHS = {
    // 白羊：羊角
    aries: 'M 20 46 C 20 30 28 22 32 22 C 36 22 44 30 44 46 M 32 22 C 32 34 32 42 32 50',
    // 金牛：牛头（圆 + 双角）
    taurus: 'M 32 34 m -11 0 a 11 11 0 1 0 22 0 a 11 11 0 1 0 -22 0 M 20 24 C 12 22 9 14 13 10 M 44 24 C 52 22 55 14 51 10',
    // 双子：双柱
    gemini: 'M 20 12 C 26 18 38 18 44 12 M 20 52 C 26 46 38 46 44 52 M 27 17 L 27 47 M 37 17 L 37 47',
    // 巨蟹：蟹钳双圆
    cancer: 'M 23 23 m -8 0 a 8 8 0 1 0 16 0 a 8 8 0 1 0 -16 0 M 41 41 m -8 0 a 8 8 0 1 0 16 0 a 8 8 0 1 0 -16 0 M 29 29 L 35 35',
    // 狮子：鬃毛 + 心
    leo: 'M 32 32 m -12 0 a 12 12 0 1 0 24 0 a 12 12 0 1 0 -24 0 M 32 20 L 32 14 M 32 50 L 32 44 M 20 32 L 14 32 M 50 32 L 44 32 M 23 23 L 19 19 M 41 41 L 45 45 M 41 23 L 45 19 M 23 41 L 19 45',
    // 处女：穗与叶
    virgo: 'M 32 54 C 32 40 32 26 32 14 M 32 40 C 24 38 20 32 20 24 M 32 34 C 40 32 44 26 44 18',
    // 天秤：天平
    libra: 'M 10 48 L 54 48 M 32 48 L 32 16 M 20 28 L 44 28 M 20 28 L 15 36 M 20 28 L 25 36 M 15 36 L 25 36 M 44 28 L 39 36 M 44 28 L 49 36 M 39 36 L 49 36',
    // 天蝎：尾钩
    scorpio: 'M 14 26 L 14 40 C 14 46 20 48 24 46 L 28 40 M 26 24 L 26 38 C 26 44 32 46 36 44 M 36 44 C 42 40 46 34 46 26 M 42 22 L 48 26 L 44 32',
    // 射手：箭与水
    sagittarius: 'M 16 48 L 46 18 M 46 18 L 34 20 M 46 18 L 44 30 M 20 36 L 28 44 M 26 30 L 34 38',
    // 摩羯：鱼尾
    capricorn: 'M 16 22 L 16 44 C 16 50 22 50 24 44 C 26 38 30 34 36 34 C 42 34 44 40 42 46 M 42 46 C 48 44 50 38 46 34',
    // 水瓶：水波
    aquarius: 'M 14 26 C 20 20 26 20 32 26 C 38 32 44 32 50 26 M 14 40 C 20 34 26 34 32 40 C 38 46 44 46 50 40',
    // 双鱼：双鱼相对
    pisces: 'M 18 16 C 26 26 26 38 18 48 M 46 16 C 38 26 38 38 46 48 M 22 32 L 42 32'
  };

  // 各星座的铜色微差：让整体统一，又在细节上有区别
  var TONE = {
    aries:     ['#d9b678', '#8a6a3a'],
    taurus:    ['#d8b070', '#866238'],
    gemini:    ['#e0c690', '#8e7040'],
    cancer:    ['#cfc3a2', '#7a6c52'],
    leo:       ['#f0cf8a', '#9a7238'],
    virgo:     ['#d3c69c', '#7c6e48'],
    libra:     ['#e6cd97', '#8f7442'],
    scorpio:   ['#c9a86a', '#71552c'],
    sagittarius:['#e8c488', '#8a6a34'],
    capricorn: ['#c2b28c', '#6e5f40'],
    aquarius:  ['#cfc9b4', '#6e6a58'],
    pisces:    ['#d6c49a', '#7e6c48']
  };

  function svg(id, size) {
    var p = PATHS[id];
    if (!p) return '';
    var t = TONE[id] || TONE.aries;
    var uid = 'zg-' + id;
    size = size || 26;
    return (
      '<svg class="z-icon" viewBox="0 0 64 64" width="' + size + '" height="' + size + '" ' +
      'aria-hidden="true" focusable="false">' +
        '<defs>' +
          '<linearGradient id="' + uid + '" x1="0" y1="0" x2="0.4" y2="1">' +
            '<stop offset="0%" stop-color="' + t[0] + '"/>' +
            '<stop offset="55%" stop-color="' + t[0] + '"/>' +
            '<stop offset="100%" stop-color="' + t[1] + '"/>' +
          '</linearGradient>' +
          // 底座的暗色凹槽，制造下沉感
          '<filter id="' + uid + '-emb" x="-30%" y="-30%" width="160%" height="160%">' +
            '<feDropShadow dx="0" dy="1.4" stdDeviation="0" flood-color="#000" flood-opacity="0.85"/>' +
            '<feDropShadow dx="0" dy="-1.1" stdDeviation="0" flood-color="#ffe7b0" flood-opacity="0.30"/>' +
          '</filter>' +
        '</defs>' +
        // 描边层（阴刻底）
        '<path d="' + p + '" fill="none" stroke="#050607" stroke-width="7.2" ' +
          'stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>' +
        // 主体铜面
        '<path d="' + p + '" fill="none" stroke="url(#' + uid + ')" stroke-width="4.6" ' +
          'stroke-linecap="round" stroke-linejoin="round" filter="url(#' + uid + '-emb)"/>' +
        // 顶部高光，增加金属立体
        '<path d="' + p + '" fill="none" stroke="#fff3d4" stroke-width="1.05" ' +
          'stroke-linecap="round" stroke-linejoin="round" opacity="0.42" ' +
          'transform="translate(0,-1.15)"/>' +
      '</svg>'
    );
  }

  NS.icons = {
    PATHS: PATHS,
    svg: svg,
    has: function (id) { return !!PATHS[id]; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
