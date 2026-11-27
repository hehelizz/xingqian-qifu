/* ============================================================
 *  sharecard.js —— 生成分享卡片（Canvas 绘制，导出 PNG）
 *  竖版 1080×1620：签纸卡面 + 星座 + 天象 + 签诗 + 金句
 * ============================================================ */
(function (global) {
  'use strict';
  var NS = global.QF = global.QF || {};

  var W = 1080, H = 1620;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // 逐字换行（中文按字符宽度），返回行数
  function wrapText(ctx, text, centerX, y, maxWidth, lineHeight, align) {
    var chars = text.split('');
    var line = '';
    var lines = [];
    for (var i = 0; i < chars.length; i++) {
      var test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = chars[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    // 多行时整体上移，让视觉居中
    var startY = y - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach(function (ln, idx) {
      ctx.save();
      if (align === 'center') { ctx.textAlign = 'center'; ctx.fillText(ln, centerX, startY + idx * lineHeight); }
      else if (align === 'right') { ctx.textAlign = 'right'; ctx.fillText(ln, centerX, startY + idx * lineHeight); }
      else { ctx.textAlign = 'left'; ctx.fillText(ln, centerX, startY + idx * lineHeight); }
      ctx.restore();
    });
    return lines.length;
  }

  /** 绘制卡片，返回 canvas */
  function draw(opts) {
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');

    var sign = opts.sign, zodiac = opts.zodiac, sky = opts.sky;
    var golden = opts.golden || '';
    var level = NS.data.LEVEL[sign.level] || NS.data.LEVEL[2];

    // ---------- 背景 ----------
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0b0e16');
    bg.addColorStop(0.5, '#0a0c12');
    bg.addColorStop(1, '#070810');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 顶部光晕
    var glow = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, W * 0.9);
    glow.addColorStop(0, 'rgba(70,90,150,0.30)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H * 0.6);

    // 朱砂角晕
    var warm = ctx.createRadialGradient(W * 0.85, H * 0.15, 0, W * 0.85, H * 0.15, W * 0.6);
    warm.addColorStop(0, 'rgba(178,58,46,0.16)');
    warm.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, W, H);

    // ---------- 星点 ----------
    var seed = NS.interpreter.hashStr(sign.no + zodiac.id);
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var i = 0; i < 130; i++) {
      var sx = rnd() * W, sy = rnd() * H;
      // 避开顶部标题文字区，防止星点落在字上
      if (sy < 225 && sx > W * 0.18 && sx < W * 0.82) { sx = rnd() < 0.5 ? rnd() * W * 0.16 : W * (0.84 + rnd() * 0.16); }
      var r = rnd() * 1.9 + 0.4;
      var a = rnd() * 0.55 + 0.12;
      ctx.fillStyle = rnd() < 0.2 ? 'rgba(232,213,163,' + a + ')' : 'rgba(200,215,240,' + a + ')';
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }

    // ---------- 外框 ----------
    ctx.strokeStyle = 'rgba(200,169,110,0.32)';
    ctx.lineWidth = 2;
    roundRect(ctx, 40, 40, W - 80, H - 80, 22);
    ctx.stroke();

    // 内框细线
    ctx.strokeStyle = 'rgba(200,169,110,0.14)';
    ctx.lineWidth = 1;
    roundRect(ctx, 56, 56, W - 112, H - 112, 16);
    ctx.stroke();

    // ---------- 顶部标题 ----------
    ctx.fillStyle = 'rgba(10,12,18,0.45)';
    roundRect(ctx, W * 0.16, 108, W * 0.68, 96, 14);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c8a96e';
    ctx.font = '500 30px "Songti SC","STSong","Noto Serif CJK SC",serif';
    ctx.fillText('星 签 祈 福', W / 2, 150);

    ctx.fillStyle = 'rgba(168,162,148,0.8)';
    ctx.font = '20px "Songti SC","STSong",serif';
    ctx.fillText(sky.dateText, W / 2, 190);

    // 分隔线
    ctx.strokeStyle = 'rgba(200,169,110,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W * 0.3, 214); ctx.lineTo(W * 0.7, 214);
    ctx.stroke();

    // ---------- 等级标签 ----------
    var lvColor = sign.level === 3 ? '#ffd98f' : (sign.level === 2 ? '#e8d5a3' : '#c8c4b4');
    ctx.fillStyle = 'rgba(178,58,46,0.30)';
    roundRect(ctx, W / 2 - 78, 250, 156, 52, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,140,0.5)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, W / 2 - 78, 250, 156, 52, 26);
    ctx.stroke();
    ctx.fillStyle = lvColor;
    ctx.font = '500 28px "Kaiti SC","STKaiti","KaiTi",serif';
    ctx.fillText(level.name, W / 2, 287);

    // ---------- 签题 ----------
    ctx.fillStyle = '#f0dfb4';
    ctx.font = '500 62px "Kaiti SC","STKaiti","KaiTi",serif';
    ctx.fillText(sign.title, W / 2, 380);

    // ---------- 签纸区 ----------
    var px = 96, py = 440, pw = W - 192, ph = 660;
    ctx.fillStyle = 'rgba(24,28,42,0.92)';
    roundRect(ctx, px, py, pw, ph, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,169,110,0.34)';
    ctx.lineWidth = 2;
    roundRect(ctx, px, py, pw, ph, 14);
    ctx.stroke();

    // 签纸顶部金线
    var topLine = ctx.createLinearGradient(px + 60, 0, px + pw - 60, 0);
    topLine.addColorStop(0, 'rgba(200,169,110,0)');
    topLine.addColorStop(0.5, 'rgba(232,213,163,0.9)');
    topLine.addColorStop(1, 'rgba(200,169,110,0)');
    ctx.strokeStyle = topLine;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + 60, py + 3); ctx.lineTo(px + pw - 60, py + 3);
    ctx.stroke();

    // 签诗（两句竖排风味，这里横排居中放大）
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2e8d4';
    ctx.font = '500 56px "Kaiti SC","STKaiti","KaiTi",serif';
    var p1 = sign.poem[0], p2 = sign.poem[1] || '';
    ctx.fillText(p1, W / 2, py + 175);
    if (p2) ctx.fillText(p2, W / 2, py + 275);

    // 签纸中间虚分隔
    ctx.strokeStyle = 'rgba(200,169,110,0.20)';
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(px + 90, py + 340); ctx.lineTo(px + pw - 90, py + 340);
    ctx.stroke();
    ctx.setLineDash([]);

    // 天象注脚
    ctx.fillStyle = 'rgba(168,162,148,0.92)';
    ctx.font = '24px "Songti SC","STSong",serif';
    ctx.fillText('今日 ' + sky.moon.name + ' · ' + sky.xiu.full + ' 当值', W / 2, py + 400);
    ctx.fillText('值此 ' + sky.term.current + '，签意与天时相合', W / 2, py + 440);

    // 星座
    ctx.fillStyle = '#c8a96e';
    ctx.font = '500 30px "Kaiti SC","STKaiti",serif';
    ctx.fillText(zodiac.name + ' · 第 ' + sign.no + ' 签', W / 2, py + 520);

    // 铅笔触装饰：底部小印章
    var sealX = px + pw - 96, sealY = py + ph - 96;
    ctx.save();
    ctx.translate(sealX, sealY);
    ctx.rotate(-7 * Math.PI / 180);
    ctx.strokeStyle = 'rgba(200,66,48,0.85)';
    ctx.lineWidth = 3;
    roundRect(ctx, -44, -44, 88, 88, 8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(220,80,60,0.9)';
    ctx.font = '500 24px "Kaiti SC","STKaiti",serif';
    ctx.textAlign = 'center';
    ctx.fillText(level.short, 0, 2);
    ctx.font = '500 20px "Kaiti SC","STKaiti",serif';
    ctx.fillText(zodiac.name.slice(0, 2), 0, 28);
    ctx.restore();

    // ---------- 金句区 ----------
    var gy = 1170;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(200,169,110,0.16)';
    ctx.lineWidth = 2;
    roundRect(ctx, 96, gy, W - 192, 180, 16);
    ctx.fillStyle = 'rgba(200,169,110,0.05)';
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(200,169,110,0.55)';
    ctx.font = '500 22px "Kaiti SC","STKaiti",serif';
    ctx.fillText('一 日 一 语', W / 2, gy + 52);

    ctx.fillStyle = '#f5e8c8';
    var gtxt = golden ? '\u201C' + golden + '\u201D' : '';
    if (gtxt) {
      var maxW = W - 280;
      // 自适应字号：优先 40px，装不下就逐步缩小
      var fs2 = 40;
      ctx.font = '500 ' + fs2 + 'px "Kaiti SC","STKaiti","KaiTi",serif';
      while (fs2 > 22 && ctx.measureText(gtxt).width > maxW * 2) {
        fs2 -= 2;
        ctx.font = '500 ' + fs2 + 'px "Kaiti SC","STKaiti","KaiTi",serif';
      }
      var lineH = Math.round(fs2 * 1.5);
      wrapText(ctx, gtxt, W / 2, gy + 112, maxW, lineH, 'center');
    }

    // ---------- 底部 ----------
    ctx.fillStyle = 'rgba(140,135,124,0.85)';
    ctx.font = '22px "Songti SC","STSong",serif';
    ctx.fillText('签由天象起 · 解由心境生', W / 2, H - 96);

    // 底部装饰点
    ctx.fillStyle = 'rgba(200,169,110,0.5)';
    for (var d = -1; d <= 1; d++) {
      ctx.beginPath();
      ctx.arc(W / 2 + d * 18, H - 140, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    return c;
  }

  /** 生成并下载 PNG */
  function download(opts, filename) {
    var c = draw(opts);
    var url = c.toDataURL('image/png');
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || ('星签_' + opts.zodiac.name + '_' + opts.sign.title + '.png');
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); }, 300);
    return url;
  }

  /** 生成 dataURL（供预览） */
  function toDataURL(opts) {
    return draw(opts).toDataURL('image/png');
  }

  NS.sharecard = {
    draw: draw,
    download: download,
    toDataURL: toDataURL,
    W: W,
    H: H
  };
})(typeof window !== 'undefined' ? window : globalThis);
