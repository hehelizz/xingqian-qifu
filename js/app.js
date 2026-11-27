/* ============================================================
 *  app.js —— 交互与流程控制
 *  流程：选星座 → 摇签 → 出签 → 解签
 *  规则：每日一签（星座 + 日期固定）；每星座每日一次；
 *        优先抽近期未抽过的签；金句每次点解签重新随机
 * ============================================================ */
(function () {
  'use strict';

  var NS = window.QF;
  var STORE_KEY = 'qifu_v1';

  /* ---------------- 本地存储 ---------------- */
  var store = {
    load: function () {
      try {
        var raw = localStorage.getItem(STORE_KEY);
        return raw ? JSON.parse(raw) : { history: [], picks: {} };
      } catch (e) {
        return { history: [], picks: {} };
      }
    },
    save: function (d) {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch (e) {}
    }
  };

  var state = {
    sky: null,
    zodiac: null,
    sign: null,
    interpretation: null,
    golden: '',
    shaking: false,
    shakeTick: 0,
    screen: 'select',
    db: null,
    fromArchive: false,   // 是否从签堂进入的结果页
    archiveBackDate: null // 从签堂进入时记录返回位置
  };

  /* ---------------- 工具 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // 由种子得到伪随机整数
  function seededPick(len, seed) {
    return Math.abs(seed) % len;
  }

  function toast(msg, ms) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, ms || 2200);
  }

  function screenTo(name) {
    $$('.screen').forEach(function (s) { s.classList.remove('active'); });
    var el = $('#screen-' + name);
    if (el) {
      // 重放动画
      el.classList.remove('active');
      void el.offsetWidth;
      el.classList.add('active');
    }
    state.screen = name;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ---------------- 抽签核心 ---------------- */
  function pickSign(zodiacId, dateKeyStr) {
    var db = state.db;
    var pool = NS.data.signsOf(zodiacId);
    var picks = db.picks[zodiacId] || {};

    // 1) 若当日已抽过，直接返回当日结果
    if (picks[dateKeyStr] && picks[dateKeyStr].no) {
      var fixed = pool.filter(function (s) { return s.no === picks[dateKeyStr].no; })[0];
      if (fixed) return fixed;
    }

    // 2) 近期未抽过的签（按星座各自轮转）
    var usedNos = {};
    Object.keys(picks).forEach(function (k) {
      var v = picks[k];
      if (v && v.no) usedNos[v.no] = true;
    });

    var fresh = pool.filter(function (s) { return !usedNos[s.no]; });

    // 若全都抽过，清空该星座历史重新开始
    if (fresh.length === 0) {
      Object.keys(picks).forEach(function (k) { delete picks[k]; });
      fresh = pool.slice();
    }

    // 3) 用「日期 + 星座」做种子，保证同日同星座固定
    var seed = hashStr(zodiacId + '#' + dateKeyStr);
    var chosen = fresh[seededPick(fresh.length, seed)];

    // 写入记录
    picks[dateKeyStr] = { no: chosen.no };
    db.picks[zodiacId] = picks;

    // 只保留近期记录，避免无限增长（每个星座最多 14 条）
    var keys = Object.keys(picks).sort();
    if (keys.length > 14) {
      keys.slice(0, keys.length - 14).forEach(function (k) { delete picks[k]; });
    }

    db.history.push({ no: chosen.no, zodiac: zodiacId, date: dateKeyStr });
    if (db.history.length > 60) db.history = db.history.slice(-60);

    store.save(db);
    return chosen;
  }

  /* ---------------- 今日天象渲染 ---------------- */
  function renderSky() {
    var sky = state.sky;
    var moon = sky.moon;
    var m = sky.date.getMonth() + 1;
    var d = sky.date.getDate();

    $('#sky-date').textContent = (m < 10 ? '0' + m : m) + '.' + (d < 10 ? '0' + d : d);
    $('#sky-gz').innerHTML = sky.ganZhi + '<small>' + sky.yearGanZhi + '年</small>';
    $('#sky-term').innerHTML = sky.term.current +
      '<small>' + (sky.term.isNear ? '近' + sky.term.next : '距' + sky.term.next + sky.term.daysToNext + '日') + '</small>';
    $('#sky-moon').innerHTML = moon.emoji + ' ' + moon.name +
      '<small>照度 ' + moon.illum + '%</small>';
    $('#sky-xiu').innerHTML = sky.xiu.full +
      '<small>' + sky.xiu.xiang + '</small>';
    $('#sky-tip').textContent = sky.tip;
  }

  /* ---------------- 星座网格 ---------------- */
  function renderZodiacGrid() {
    var grid = $('#zodiac-grid');
    var today = state.sky.dateKey;
    grid.innerHTML = '';

    NS.data.ZODIAC.forEach(function (z) {
      var cell = document.createElement('div');
      cell.className = 'z-cell';
      cell.dataset.id = z.id;
      cell.setAttribute('role', 'button');
      cell.setAttribute('tabindex', '0');
      cell.setAttribute('aria-label', z.name);

      var done = !!(state.db.picks[z.id] && state.db.picks[z.id][today]);
      if (done) cell.classList.add('done');

      cell.innerHTML =
        '<span class="badge"></span>' +
        '<span class="sym">' + (NS.icons ? NS.icons.svg(z.id, 26) : z.symbol) + '</span>' +
        '<span class="nm">' + z.name + '</span>' +
        '<span class="st">' + z.element + '象</span>';

      var act = function () {
        pickZodiac(z.id);
      };
      cell.addEventListener('click', act);
      cell.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); }
      });

      grid.appendChild(cell);
    });
  }

  function pickZodiac(id) {
    state.zodiac = NS.data.zodiacById[id];
    $$('.z-cell').forEach(function (c) {
      c.classList.toggle('picked', c.dataset.id === id);
    });
    $('#btn-enter').disabled = false;

    var today = state.sky.dateKey;
    var picks = state.db.picks[id] || {};
    var todayPick = picks[today];

    // 若该星座今天已抽过，提示可查看
    var ghost = $('#ghost-view');
    if (todayPick) {
      ghost.style.display = 'inline-flex';
      ghost.textContent = '查看今日已抽 · ' + NS.data.signById(todayPick.no).title;
    } else {
      ghost.style.display = 'none';
    }
  }

  /* ---------------- 进入摇签 ---------------- */
  function enterShake() {
    if (!state.zodiac) { toast('请先选择一个星座'); return; }

    var today = state.sky.dateKey;
    var picks = state.db.picks[state.zodiac.id] || {};
    var existing = picks[today];

    if (existing) {
      // 今日已抽，直接展示
      var sign = NS.data.signById(existing.no);
      if (sign) {
        showResult(sign, true);
        return;
      }
    }

    screenTo('shake');
    initShake();
  }

  /* ---------------- 摇签交互 ---------------- */
  var shakeState = {
    dragging: false,
    startX: 0,
    lastX: 0,
    accum: 0,
    progress: 0,
    required: 0,
    finished: false,
    hint: ''
  };

  function initShake() {
    var z = state.zodiac;
    var tube = $('#tube');
    var area = $('#tube-area');

    shakeState = {
      dragging: false, startX: 0, lastX: 0, accum: 0,
      progress: 0, required: 620, finished: false,
      pos: 0
    };

    var stEl = $('#shake-title');
    if (stEl) stEl.textContent = z.name + ' · 祈福';
    var shEl = $('#shake-hint');
    if (shEl) { shEl.textContent = '左右摇动签筒'; shEl.classList.remove('strong'); }
    var suEl = $('#shake-sub');
    if (suEl) suEl.textContent = '心有所愿，摇满三下';
    $('#tube').classList.remove('shaking');
    $('#drawn-stick').classList.remove('rise');
    $('#drawn-stick').style.opacity = 0;

    // 更新进度点
    updateShakeDots(0);

    // 生成筒口露出的签头
    buildSticksPeek();

    // 重置筒身旋转
    tube.style.transform = '';

    bindShake(area, tube);
  }

  function buildSticksPeek() {
    var box = $('#sticks-peek');
    if (!box || box.dataset.built === '1') return;
    box.dataset.built = '1';
    box.innerHTML = '';
    var n = 9;
    for (var i = 0; i < n; i++) {
      var s = document.createElement('div');
      s.className = 'stick';
      var w = 5 + Math.random() * 4;
      s.style.width = w.toFixed(1) + 'px';
      // 从左到右展开
      var spread = 96;
      var x = (i / (n - 1)) * spread + (Math.random() * 6 - 3);
      s.style.left = x.toFixed(1) + 'px';
      var h = 22 + Math.random() * 26;
      s.style.height = h.toFixed(0) + 'px';
      s.style.transform = 'rotate(' + ((Math.random() - 0.5) * 12).toFixed(1) + 'deg)';
      s.style.opacity = (0.75 + Math.random() * 0.25).toFixed(2);
      box.appendChild(s);
    }
  }

  function updateShakeDots(n) {
    var dots = $$('#shake-count i');
    dots.forEach(function (d, i) {
      d.classList.toggle('on', i < n);
    });
  }

  function bindShake(area, tube) {
    // 移除旧监听
    if (area._onDown) {
      area.removeEventListener('pointerdown', area._onDown);
      window.removeEventListener('pointermove', area._onMove);
      window.removeEventListener('pointerup', area._onUp);
      window.removeEventListener('pointercancel', area._onUp);
    }

    var onDown = function (e) {
      if (shakeState.finished) return;
      shakeState.dragging = true;
      shakeState.startX = e.clientX;
      shakeState.lastX = e.clientX;
      shakeState.accum = 0;
      area.setPointerCapture && area.setPointerCapture(e.pointerId);
      tube.classList.add('shaking');
      e.preventDefault();
    };

    var onMove = function (e) {
      if (!shakeState.dragging || shakeState.finished) return;
      var dx = Math.abs(e.clientX - shakeState.lastX);
      shakeState.lastX = e.clientX;
      shakeState.accum += dx;

      // 每累计一段距离，进度 +1，并触发光点
      while (shakeState.accum > 26) {
        shakeState.accum -= 26;
        shakeState.progress += 26;
        if (Math.random() < 0.45) spawnSpark();
        updateProgress();
      }
    };

    var onUp = function (e) {
      if (!shakeState.dragging) return;
      shakeState.dragging = false;
      if (!shakeState.finished) {
        // 松手但未摇够，停住（不完全停，保留一点惯性）
        if (shakeState.progress < shakeState.required) {
          tube.classList.remove('shaking');
          updateShakeDots(Math.floor(shakeState.progress / (shakeState.required / 3)));
        }
      }
    };

    area._onDown = onDown;
    area._onMove = onMove;
    area._onUp = onUp;

    area.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    // 键盘/点击支持：点一下也视为一次推进（无障碍）
    area._onClick = function () {
      if (shakeState.finished) return;
      tube.classList.add('shaking');
      shakeState.progress += 70;
      spawnSpark();
      updateProgress();
      clearTimeout(area._clickTimer);
      area._clickTimer = setTimeout(function () {
        if (!shakeState.dragging && shakeState.progress < shakeState.required) {
          tube.classList.remove('shaking');
        }
      }, 260);
    };
    area.addEventListener('click', area._onClick);
  }

  function updateProgress() {
    var req = shakeState.required;
    var n = Math.min(3, Math.floor(shakeState.progress / (req / 3)));
    updateShakeDots(n);

    var hint = $('#shake-hint');
    if (n === 1) { hint.textContent = '再摇一摇'; hint.classList.add('strong'); }
    else if (n === 2) { hint.textContent = '心念所愿，继续摇动'; hint.classList.add('strong'); }
    else if (n >= 3) { hint.textContent = '签已生！'; }

    if (shakeState.progress >= req) {
      finishShake();
    }
  }

  function spawnSpark() {
    var stage = $('#shake-stage');
    var area = $('#tube-area');
    if (!stage) return;
    var sp = document.createElement('div');
    sp.className = 'spark';
    var rect = area.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height * 0.45;
    var angle = Math.random() * Math.PI * 2;
    var dist = 50 + Math.random() * 70;
    sp.style.left = (cx - window.scrollX) + 'px';
    sp.style.top = (cy - window.scrollY) + 'px';
    sp.style.position = 'absolute';
    sp.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
    sp.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
    // 相对 stage 定位
    var ch = stage.querySelector('.tube-area');
    sp.style.zIndex = 30;
    document.body.appendChild(sp);
    // 用 fixed 定位更简单
    sp.style.position = 'fixed';
    sp.style.left = cx + 'px';
    sp.style.top = cy + 'px';
    setTimeout(function () { sp.remove(); }, 950);
  }

  function finishShake() {
    if (shakeState.finished) return;
    shakeState.finished = true;

    var tube = $('#tube');
    tube.classList.remove('shaking');
    tube.style.transform = '';

    var hint = $('#shake-hint');
    if (hint) { hint.textContent = '签已出'; hint.classList.add('strong'); }
    var sub = $('#shake-sub');
    if (sub) sub.textContent = '且看此签';

    var stick = $('#drawn-stick');
    stick.classList.add('rise');

    // 闪屏
    var flash = $('#flash');
    flash.classList.remove('flash');
    void flash.offsetWidth;
    flash.classList.add('flash');

    // 抽签
    var sign = pickSign(state.zodiac.id, state.sky.dateKey);

    setTimeout(function () {
      showResult(sign, false);
    }, 900);
  }

  /* ---------------- 结果渲染 ---------------- */
  function showResult(sign, isExisting, fromArchive) {
    // 记录来源：只有显式从签堂进入才标记，普通抽签会清除
    state.fromArchive = !!fromArchive;
    state.sign = sign;
    state.interpretation = null;
    state.golden = '';

    screenTo('result');

    var z = state.zodiac;
    var lv = NS.data.LEVEL[sign.level];

    var head = $('#result-head');
    head.style.animation = 'none';
    void head.offsetWidth;
    head.style.animation = '';

    $('#lv-tag').className = 'level-tag ' + lv.cls;
    $('#lv-tag').textContent = lv.name;
    $('#sign-title').textContent = sign.title;
    $('#sign-meta').textContent = z.name + ' · 第 ' + sign.no + ' 签 · ' + state.sky.dateText;

    // 签诗
    var poemEl = $('#poem');
    poemEl.innerHTML = sign.poem.map(function (line) {
      return '<span class="poem-line">' + line + '</span>';
    }).join('');

    // 重放入场动画
    var paper = $('#sign-paper');
    paper.style.animation = 'none';
    void paper.offsetWidth;
    paper.style.animation = '';

    $$('.poem-line', poemEl).forEach(function (p) {
      p.style.animation = 'none';
      void p.offsetWidth;
      p.style.animation = '';
    });

    var seal = $('#sign-seal');
    seal.style.animation = 'none';
    void seal.offsetWidth;
    seal.style.animation = '';
    seal.innerHTML =
      '<span class="seal-ic">' + (NS.icons ? NS.icons.svg(z.id, 26) : z.symbol) + '</span>' +
      '<span class="seal-tx">' + lv.short + '</span>';

    // 天象注脚
    $('#sky-note').innerHTML =
      '今日 <b>' + state.sky.moon.name + '</b> · <b>' + state.sky.xiu.full +
      '</b> 当值' +
      '<br>值此 <b>' + state.sky.term.current + '</b>，签意与天时相合';

    // 解签按钮恢复
    var btn = $('#btn-interpret');
    btn.style.animation = 'none';
    void btn.offsetWidth;
    btn.style.animation = '';

    // 返回按钮：按来源切换文案
    var backBtn = $('#btn-back-result');
    if (backBtn) {
      if (state.fromArchive) {
        backBtn.textContent = '← 返回签堂';
        backBtn.classList.add('from-archive');
      } else {
        backBtn.textContent = '← 换个星座';
        backBtn.classList.remove('from-archive');
      }
    }

    // 记入签阁（历史归档）
    if (NS.archive) {
      NS.archive.record({
        date: state.sky.dateKey,
        zodiacId: z.id,
        no: sign.no,
        level: sign.level
      });
      updateArchiveCount();
    }

    // 已抽过提示
    if (isExisting) {
      setTimeout(function () { toast('今日此星座已抽签 · 每日每星座一次'); }, 500);
    }

    closeDrawer(true);
    // 微信兼容：确保按钮立即可见可点
    setTimeout(function () {
      $$('#screen-result .btn-interpret, #screen-result .btn-share, #screen-result .result-head, #screen-result .sign-paper, #screen-result .sky-note, #screen-result .poem-line')
        .forEach(function (el) { el.classList.add('rn'); });
    }, 30);
  }

  /* ---------------- 解签 ---------------- */
  function openInterpret() {
    if (!state.sign) return;
    var iv = NS.interpreter.interpret(state.sign, state.zodiac, state.sky);
    state.interpretation = iv;
    state.golden = NS.interpreter.randomGolden();

    var lv = NS.data.LEVEL[state.sign.level];

    $('#drawer-sub').textContent =
      state.zodiac.name + ' · ' + lv.name + ' · 第 ' + state.sign.no + ' 签';

    var body = $('#drawer-body');
    body.innerHTML = '';

    // 一、签意
    body.appendChild(makeSec('签 意', iv.meaning, 'verdict', 80));

    // 二、天象呼应
    var skySec = makeSec('天 象 呼 应', iv.sky, '', 260);
    var wrap = document.createElement('div');
    wrap.className = 'skywrap';
    [
      state.sky.moon.emoji + ' ' + state.sky.moon.name,
      state.sky.xiu.full + '当值',
      state.sky.term.current,
      state.sky.ganZhi + '日'
    ].forEach(function (t) {
      var c = document.createElement('span');
      c.className = 'chip';
      c.textContent = t;
      wrap.appendChild(c);
    });
    skySec.appendChild(wrap);
    body.appendChild(skySec);

    // 三、星座点拨
    body.appendChild(makeSec('星 座 点 拨', iv.zodiac, '', 440));

    // 四、宜忌
    var yjSec = document.createElement('div');
    yjSec.className = 'iv-sec';
    yjSec.dataset.delay = 620;
    yjSec.innerHTML =
      '<div class="lbl">今 日 宜 忌</div>' +
      '<div class="yiji">' +
        '<div class="col y"><div class="ch">宜</div><div class="items">' +
          state.sky.yi.join(' · ') + '</div></div>' +
        '<div class="col j"><div class="ch">忌</div><div class="items">' +
          state.sky.ji.join(' · ') + '</div></div>' +
      '</div>';
    body.appendChild(yjSec);

    // 五、结语
    body.appendChild(makeSec('一 日 一 语', iv.close, '', 800));

    // 金句
    var goldenBox = document.createElement('div');
    goldenBox.className = 'golden-box';
    goldenBox.dataset.delay = 980;
    goldenBox.innerHTML =
      '<div class="golden-quote" id="golden-quote"></div>' +
      '<span class="golden-mark"></span>';
    body.appendChild(goldenBox);

    // 底部操作
    var acts = document.createElement('div');
    acts.className = 'drawer-actions';
    acts.innerHTML =
      '<button class="btn-ghost" id="btn-golden">换一句</button>' +
      '<button class="btn-ghost" id="btn-close2">收 起</button>';
    body.appendChild(acts);

    fillGolden(state.golden, true);

    // 逐段入场
    $$('.iv-sec, .golden-box, .drawer-actions', body).forEach(function (el) {
      var delay = parseInt(el.dataset.delay || '0', 10);
      setTimeout(function () { el.classList.add('in'); }, delay);
    });

    setTimeout(function () {
      body.scrollTop = 0;
    }, 0);

    openDrawer();
    ensureVisible();

    $('#btn-golden').addEventListener('click', function () {
      state.golden = NS.interpreter.randomGolden(state.golden);
      fillGolden(state.golden, false);
    });
    $('#btn-close2').addEventListener('click', function () { closeDrawer(); });
  }

  function makeSec(label, text, extraCls, delay) {
    var d = document.createElement('div');
    d.className = 'iv-sec' + (extraCls ? ' ' + extraCls : '');
    d.dataset.delay = delay || 0;
    var l = document.createElement('div');
    l.className = 'lbl';
    l.textContent = label;
    var t = document.createElement('div');
    t.className = 'txt';
    t.textContent = text;
    d.appendChild(l);
    d.appendChild(t);
    return d;
  }

  function fillGolden(text, animate) {
    var el = $('#golden-quote');
    if (!el) return;
    el.textContent = '\u201C' + text + '\u201D';
    el.classList.remove('swap');
    if (animate) {
      void el.offsetWidth;
      el.classList.add('swap');
    }
  }

  /* ---------------- 抽屉 ---------------- */
  function openDrawer() {
    $('#drawer').classList.add('show');
    $('#drawer-mask').classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer(instant) {
    var dr = $('#drawer');
    var mk = $('#drawer-mask');
    if (instant) {
      dr.style.transition = 'none';
      mk.style.transition = 'none';
    }
    dr.classList.remove('show');
    mk.classList.remove('show');
    document.body.style.overflow = '';
    if (instant) {
      void dr.offsetWidth;
      dr.style.transition = '';
      mk.style.transition = '';
    }
  }

  /* ---------------- 星图背景 ---------------- */
  function initStarfield() {
    var canvas = $('#starfield');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var stars = [];
    var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * DPR;
      canvas.height = H * DPR;
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      buildStars();
    }

    function buildStars() {
      stars = [];
      var count = Math.round((W * H) / 8200);
      count = Math.max(60, Math.min(count, 220));
      for (var i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: Math.random() * 1.25 + 0.25,
          a: Math.random() * 0.55 + 0.15,
          tw: Math.random() * 0.0012 + 0.0004,
          ph: Math.random() * Math.PI * 2,
          hue: Math.random() < 0.16 ? 'gold' : (Math.random() < 0.1 ? 'warm' : 'cool')
        });
      }
    }

    function color(s, alpha) {
      if (s.hue === 'gold') return 'rgba(232, 213, 163,' + alpha + ')';
      if (s.hue === 'warm') return 'rgba(220, 170, 140,' + alpha + ')';
      return 'rgba(200, 215, 240,' + alpha + ')';
    }

    var t = 0;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var tw = reduce ? 0 : Math.sin(t * s.tw + s.ph) * 0.28;
        var a = Math.max(0.06, Math.min(0.95, s.a + tw));
        if (s.r > 0.85) {
          var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 6);
          g.addColorStop(0, color(s, a * 0.9));
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = color(s, a);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      t += 16;
      if (!reduce) requestAnimationFrame(draw);
    }

    resize();
    draw();
    window.addEventListener('resize', function () {
      clearTimeout(canvas._rz);
      canvas._rz = setTimeout(resize, 180);
    });
  }

  /* ============================================================
   *  功能一：我的签阁
   * ============================================================ */
  function updateArchiveCount() {
    var el = $('#archive-count');
    if (el && NS.archive) el.textContent = NS.archive.count();
  }

  /* ============================================================
   *  签堂：庙堂挂签渲染
   *  结构：一月一横梁，梁下挂该月令牌（每行最多 6 支）
   *  排序：新的在上（byMonth 已按月倒序，月内按日期倒序）
   * ============================================================ */
  var TALLY_PER_ROW = 6;

  function renderArchive() {
    if (!NS.archive) return;
    var months = NS.archive.byMonth();
    var stats = NS.archive.stats();
    var listEl = $('#archive-list');
    var emptyEl = $('#archive-empty');
    var statsEl = $('#archive-stats');

    // 空态
    if (!months.length) {
      listEl.innerHTML = '';
      statsEl.innerHTML = '';
      emptyEl.classList.add('show');
      buildCandles();
      return;
    }
    emptyEl.classList.remove('show');

    // 统计条
    statsEl.innerHTML =
      '<div class="as-cell"><div class="n">' + stats.total + '</div><div class="l">共 抽</div></div>' +
      '<div class="as-cell"><div class="n">' + stats.up3 + '</div><div class="l">上 上</div></div>' +
      '<div class="as-cell"><div class="n">' + stats.up2 + '</div><div class="l">上 吉</div></div>' +
      '<div class="as-cell"><div class="n">' + stats.up1 + '</div><div class="l">中 吉</div></div>';

    var today = NS.astro.dateKey(new Date());
    var html = '';

    months.forEach(function (m) {
      html += '<div class="rack-group">';

      // 横梁 + 月份牌
      html += '<div class="rack-beam">' +
                '<span class="rack-label">' + m.label + ' · ' + m.items.length + ' 签</span>' +
              '</div>';

      // 令牌按行排布
      var rows = [];
      for (var i = 0; i < m.items.length; i += TALLY_PER_ROW) {
        rows.push(m.items.slice(i, i + TALLY_PER_ROW));
      }
      rows.forEach(function (rowItems) {
        html += '<div class="rack-row">';
        rowItems.forEach(function (it, k) {
          html += buildTally(it, today, k);
        });
        html += '</div>';
      });

      html += '</div>';
    });

    listEl.innerHTML = html;

    // 点令牌 -> 重看解签
    $$('.tally', listEl).forEach(function (el) {
      el.addEventListener('click', function () {
        openArchivedSign(el.dataset.date, el.dataset.zodiac);
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openArchivedSign(el.dataset.date, el.dataset.zodiac);
        }
      });
    });

    buildCandles();
  }

  /** 生成单支令牌 HTML */
  function buildTally(it, today, index) {
    var sign = NS.data.signById(it.no);
    var z = NS.data.zodiacById[it.zodiacId];
    if (!sign || !z) return '';
    var lv = NS.data.LEVEL[sign.level] || NS.data.LEVEL[2];
    var icon = NS.icons ? NS.icons.svg(it.zodiacId, 20) : z.symbol;
    var d = it.date.split('-');
    var dateTxt = d[1].replace(/^0/, '') + '.' + d[2].replace(/^0/, '');
    // 竖排：签题 + 日期
    var isToday = it.date === today;
    var delay = (index * 0.28).toFixed(2);

    return '<div class="tally' + (isToday ? ' is-today' : '') + '" ' +
             'data-date="' + it.date + '" data-zodiac="' + it.zodiacId + '" ' +
             'role="button" tabindex="0" ' +
             'aria-label="' + z.name + ' ' + dateTxt + ' ' + sign.title + '" ' +
             'style="animation-delay:' + delay + 's">' +
             '<span class="tally-hook"></span>' +
             '<span class="tally-cord"></span>' +
             '<span class="tally-body">' +
               '<span class="tally-icon">' + icon + '</span>' +
               '<span class="tally-text">' + sign.title + '</span>' +
               '<span class="tally-date">' + dateTxt + '</span>' +
               '<span class="tally-lv ' + lv.cls + '">' + lv.short + '</span>' +
             '</span>' +
           '</div>';
  }

  /** 打开某条历史记录对应的签 */
  function openArchivedSign(dateStr, zid) {
    var z = NS.data.zodiacById[zid];
    var picks = state.db.picks[zid] || {};
    var rec = picks[dateStr];
    if (!rec || !z) return;
    var sign = NS.data.signById(rec.no);
    if (!sign) return;

    state.zodiac = z;
    var dt = parseDateKey(dateStr);
    state.sky = NS.astro.getToday(dt);
    showResult(sign, dateStr === NS.astro.dateKey(new Date()), true);
    setTimeout(function () { openInterpret(true); }, 700);
  }

  /** 生成底部蜡烛 */
  function buildCandles() {
    var row = $('#candle-row');
    var dg = $('#roof-dougong');
    if (row && !row.dataset.built) {
      row.dataset.built = '1';
      var n = 7;
      var html = '';
      for (var i = 0; i < n; i++) {
        var h = 20 + Math.round(Math.random() * 13);       // 烛身高度
        var fd = (i * 0.31).toFixed(2);                    // 火焰错峰
        html += '<div class="candle">' +
                  '<div class="flame" style="animation-delay:' + fd + 's"></div>' +
                  '<div class="wick"></div>' +
                  '<div class="wax" style="height:' + h + 'px"></div>' +
                  '<div class="stand"></div>' +
                '</div>';
      }
      row.innerHTML = html;
    }
    if (dg && !dg.dataset.built) {
      dg.dataset.built = '1';
      var dhtml = '';
      for (var j = 0; j < 7; j++) {
        dhtml += '<div class="dougong"><i></i></div>';
      }
      dg.innerHTML = dhtml;
    }
  }

  function parseDateKey(k) {
    var p = k.split('-');
    return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
  }

  function openArchive() {
    renderArchive();
    updateArchiveCount();
    screenTo('archive');
  }

  /* ============================================================
   *  功能二：分享卡片
   * ============================================================ */
  function openShare() {
    if (!state.sign || !state.zodiac) return;
    var golden = state.golden || NS.interpreter.randomGolden();
    var url;
    try {
      url = NS.sharecard.toDataURL({
        sign: state.sign, zodiac: state.zodiac, sky: state.sky, golden: golden
      });
    } catch (e) {
      toast('卡片生成失败，请重试');
      return;
    }
    var wrap = $('#share-preview');
    wrap.innerHTML = '<img alt="分享卡片" src="' + url + '">';
    $('#share-mask').classList.add('show');
    $('#share-modal').classList.add('show');
    state._shareUrl = url;
  }

  function closeShare() {
    $('#share-mask').classList.remove('show');
    $('#share-modal').classList.remove('show');
  }

  function saveShare() {
    if (!state._shareUrl) { openShare(); return; }

    // 微信内置浏览器不支持 a[download]，且会拦截下载，只能长按保存
    if (isWeChat()) {
      var img = $('#share-preview img');
      if (img) {
        // 放大到全屏，方便长按
        showBigImage(state._shareUrl);
      }
      toast('请长按图片，选择「保存图片」', 3000);
      return;
    }

    try {
      var a = document.createElement('a');
      a.href = state._shareUrl;
      a.download = '星签_' + state.zodiac.name + '_' + state.sign.title + '.png';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { a.remove(); }, 300);
      toast('图片已保存到下载目录');
    } catch (e) {
      showBigImage(state._shareUrl);
      toast('请长按图片保存', 3000);
    }
  }

  /** 全屏展示图片，便于长按保存（微信必备） */
  function showBigImage(url) {
    var mask = $('#bigimg-mask');
    var img = $('#bigimg-img');
    if (!mask || !img) return;
    img.src = url;
    mask.classList.add('show');
    document.body.style.overflow = 'hidden';
  }

  function closeBigImage() {
    var mask = $('#bigimg-mask');
    if (!mask) return;
    mask.classList.remove('show');
    document.body.style.overflow = '';
  }

  /* ============================================================
   *  功能三：签筒换肤（按节气自动切换）
   * ============================================================ */
  function applySeasonSkin() {
    if (!NS.tubeskin) return;
    var key = NS.tubeskin.seasonOf(state.sky.term.current);
    state.skinKey = key;
    NS.tubeskin.apply(key);
  }

  /* ============================================================
   *  微信 / 旧内核兼容修复
   *  问题：微信 WebView 对 animation-delay、backdrop-filter 支持不全，
   *        依赖动画显影的元素会永久停在 opacity:0，表现为「白底空按钮、点不动」
   *  方案：JS 兜底——用 class 显式置为可见 + 移除 backdrop-filter
   * ============================================================ */
  function isWeChat() {
    var ua = navigator.userAgent || '';
    return /MicroMessenger/i.test(ua);
  }

  function fixCompat() {
    var body = document.body;
    var wx = isWeChat();
    var old = !window.CSS || !window.CSS.supports || !CSS.supports('backdrop-filter', 'blur(6px)');

    if (wx) body.classList.add('in-wechat');
    if (old) body.classList.add('no-backdrop');

    // 强制让所有依赖动画的元素变为可见（动画照常播放，只是不再依赖它显影）
    var force = function (sel) {
      $$(sel).forEach(function (el) { el.classList.add('rn'); });
    };
    force('.result-head');
    force('.sign-paper');
    force('.sky-note');
    force('.btn-interpret');
    force('.btn-share');
    force('.poem-line');
    force('.iv-sec');
    force('.golden-box');

    // 结果页每次显示时，再次确保新渲染的元素可见
    var origShowResult = window._qfShowResultHook;
  }

  /** 给动态创建的段落补上可见 class（在 openInterpret 后被调用） */
  function ensureVisible() {
    $$('.iv-sec:not(.rn), .golden-box:not(.rn), .drawer-actions:not(.rn)').forEach(function (el) {
      el.classList.add('rn');
    });
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    state.db = store.load();
    // 兼容旧结构
    if (!state.db.history) state.db.history = [];
    if (!state.db.picks) state.db.picks = {};

    state.sky = NS.astro.getToday(new Date());

    fixCompat();
    initStarfield();
    renderSky();
    renderZodiacGrid();
    applySeasonSkin();
    updateArchiveCount();

    // 微信里 canvas 首次绘制可能被节流，延迟补一次星点
    if (isWeChat()) {
      setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 600);
    }

    // 进入按钮
    $('#btn-enter').addEventListener('click', enterShake);

    // 查看今日已抽
    $('#ghost-view').addEventListener('click', function () {
      if (!state.zodiac) return;
      var picks = state.db.picks[state.zodiac.id] || {};
      var today = picks[state.sky.dateKey];
      if (today) {
        var s = NS.data.signById(today.no);
        if (s) showResult(s, true);
      }
    });

    // 解签
    $('#btn-interpret').addEventListener('click', function () { openInterpret(); });

    // 分享卡片
    $('#btn-share').addEventListener('click', openShare);
    $('#share-mask').addEventListener('click', closeShare);
    $('#btn-share-close').addEventListener('click', closeShare);
    $('#btn-share-save').addEventListener('click', saveShare);
    var bm = $('#bigimg-mask');
    if (bm) bm.addEventListener('click', function (e) {
      if (e.target === bm || e.target.id === 'bigimg-close') closeBigImage();
    });

    // 我的签阁
    $('#btn-archive').addEventListener('click', openArchive);
    $('#btn-archive-back').addEventListener('click', function () {
      screenTo('select');
      renderZodiacGrid();
      if (state.zodiac) pickZodiac(state.zodiac.id);
    });
    $('#btn-archive-clear').addEventListener('click', function () {
      if (!confirm('确定清空全部签阁记录？此操作不可恢复。')) return;
      NS.archive.clear();
      renderArchive();
      updateArchiveCount();
      toast('签阁已清空');
    });
    updateArchiveCount();

    // 返回（两个屏幕各一个按钮）
    function goBack() {
      closeDrawer(true);

      // 从签堂进来 → 回签堂；否则回主页
      if (state.fromArchive) {
        state.fromArchive = false;
        renderArchive();
        screenTo('archive');
        return;
      }

      screenTo('select');
      // 重新渲染，确保「已抽」徽标与当天状态同步
      renderZodiacGrid();
      if (state.zodiac) {
        pickZodiac(state.zodiac.id);
      } else {
        $('#btn-enter').disabled = true;
      }
    }
    $('#btn-back-shake').addEventListener('click', goBack);
    $('#btn-back-result').addEventListener('click', goBack);

    // 遮罩关闭
    $('#drawer-mask').addEventListener('click', function () { closeDrawer(); });
    $('#drawer-close').addEventListener('click', function () { closeDrawer(); });

    // ESC
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeDrawer(); closeShare(); closeBigImage(); }
    });

    // 日期变化检测（若页面常开跨天）
    var todayKey = state.sky.dateKey;
    setInterval(function () {
      var nowKey = NS.astro.dateKey(new Date());
      if (nowKey !== todayKey) {
        todayKey = nowKey;
        state.sky = NS.astro.getToday(new Date());
        renderSky();
        renderZodiacGrid();
        toast('新的一天，天象已更新');
      }
    }, 60000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
