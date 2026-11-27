/* ============================================================
 *  archive.js —— 历史签阁：按月归档抽签记录
 *  存储：localStorage 的 qifu_archive_v1
 *  记录：{ date, zodiacId, no, level, golden }
 * ============================================================ */
(function (global) {
  'use strict';
  var NS = global.QF = global.QF || {};

  var KEY = 'qifu_archive_v1';
  var MAX = 400; // 最多保留 400 条

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function save(arr) {
    try { localStorage.setItem(KEY, JSON.stringify(arr.slice(-MAX))); } catch (e) {}
  }

  /** 新增一条记录（同日同星座覆盖） */
  function record(entry) {
    var arr = load();
    var idx = -1;
    for (var i = arr.length - 1; i >= 0; i--) {
      if (arr[i].date === entry.date && arr[i].zodiacId === entry.zodiacId) { idx = i; break; }
    }
    if (idx >= 0) arr[idx] = entry;
    else arr.push(entry);
    save(arr);
    return arr;
  }

  /** 全部记录，按日期倒序 */
  function all() {
    return load().slice().sort(function (a, b) {
      if (a.date < b.date) return 1;
      if (a.date > b.date) return -1;
      return 0;
    });
  }

  /** 按月分组：[{ ym:'2026-11', label:'十一月', items:[...] }] */
  function byMonth() {
    var list = all();
    var map = {};
    var order = [];
    list.forEach(function (it) {
      var ym = it.date.slice(0, 7);
      if (!map[ym]) { map[ym] = []; order.push(ym); }
      map[ym].push(it);
    });
    order.sort().reverse();
    return order.map(function (ym) {
      var parts = ym.split('-');
      return {
        ym: ym,
        label: cnMonth(parseInt(parts[1], 10)) + ' · ' + parts[0],
        items: map[ym]
      };
    });
  }

  var MONTH_CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  function cnMonth(m) { return MONTH_CN[m - 1] + '月'; }

  function clear() {
    try { localStorage.removeItem(KEY); } catch (e) {}
  }

  function count() { return load().length; }

  /** 统计：各等级数量 */
  function stats() {
    var arr = load();
    var s = { 1: 0, 2: 0, 3: 0 };
    arr.forEach(function (it) {
      if (s[it.level] !== undefined) s[it.level]++;
    });
    return { total: arr.length, up3: s[3], up2: s[2], up1: s[1] };
  }

  NS.archive = {
    record: record,
    all: all,
    byMonth: byMonth,
    clear: clear,
    count: count,
    stats: stats,
    cnMonth: cnMonth
  };
})(typeof window !== 'undefined' ? window : globalThis);
