/*!
 * aside-calendar.js —— 侧边栏日历卡（周数/日期/农历/迷你月历/节气/日出日落）
 * 依赖全局 solar2lunar()、getTerm()、solarTerm（由 lunar.js 提供）
 */
(function (win) {
  'use strict';

  var CONFIG = {
    todayEl: 'aside-calendar',
    gridWeekStart: 0, // 0 = 日一二三四五六
    weekCn: ['日', '一', '二', '三', '四', '五', '六'],
    fallbackLat: 22.704976,
    fallbackLng: 113.836560
  };

  var SOLAR_TERMS = [
    '小寒', '大寒', '立春', '雨水', '惊蛰', '春分',
    '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
    '小暑', '大暑', '立秋', '处暑', '白露', '秋分',
    '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'
  ];

  var GEO_CACHE_KEY = 'asideCalGeo';

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function startOfDay(d) {
    var r = new Date(d.getTime());
    r.setHours(0, 0, 0, 0);
    return r;
  }

  function daysInMonth(y, m) {
    return new Date(y, m, 0).getDate();
  }

  function dayOfYear(d) {
    return Math.round((startOfDay(d) - new Date(d.getFullYear(), 0, 1)) / 86400000) + 1;
  }

  function isoWeekNo(d) {
    var t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    t.setDate(t.getDate() - ((t.getDay() + 6) % 7) + 3);
    var year = t.getFullYear();
    var jan4 = new Date(year, 0, 4);
    var firstThu = new Date(year, 0, 4 - ((jan4.getDay() + 6) % 7) + 3);
    return 1 + Math.round((t - firstThu) / 604800000);
  }

  function getLunar(d) {
    if (typeof win.solar2lunar !== 'function') return null;
    try {
      var res = win.solar2lunar(d.getFullYear(), d.getMonth() + 1, d.getDate());
      return res && res.IMonthCn ? res : null;
    } catch (e) {
      return null;
    }
  }

  function getTermDate(year, idx) {
    if (typeof win.getTerm !== 'function') return null;
    var day = win.getTerm(year, idx);
    if (!(day > 0)) return null;
    var month = Math.ceil(idx / 2);
    while (month < 12 && day > daysInMonth(year, month)) {
      day -= daysInMonth(year, month);
      month += 1;
    }
    return new Date(year, month - 1, day);
  }

  function nextSolarTerm(d) {
    var names = Array.isArray(win.solarTerm) && win.solarTerm.length === 24 ? win.solarTerm : SOLAR_TERMS;
    var today = startOfDay(d);
    for (var dy = 0; dy < 2; dy++) {
      for (var i = 1; i <= 24; i++) {
        var dt = getTermDate(d.getFullYear() + dy, i);
        if (dt && dt >= today) {
          return {
            name: names[i - 1],
            date: dt,
            days: Math.round((dt - today) / 86400000)
          };
        }
      }
    }
    return null;
  }

  function sinDeg(deg) {
    return Math.sin(deg * Math.PI / 180);
  }

  function jdToDate(jd) {
    return new Date((jd - 2440587.5) * 86400000);
  }

  function calcSunTimes(d, lat, lng) {
    if (!isFinite(lat) || !isFinite(lng)) return null;
    var n = Math.ceil((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2000, 0, 1, 12)) / 86400000 + 0.0008) - lng / 360;
    var M = (357.5291 + 0.98560028 * n) % 360;
    var C = 1.9148 * sinDeg(M) + 0.02 * sinDeg(2 * M) + 0.0003 * sinDeg(3 * M);
    var lambda = (M + C + 180 + 102.9372) % 360;
    var jTransit = 2451545 + n + 0.0053 * sinDeg(M) - 0.0069 * sinDeg(2 * lambda);
    var sinDec = sinDeg(lambda) * sinDeg(23.44);
    var cosDec = Math.sqrt(1 - sinDec * sinDec);
    var cosLat = Math.cos(lat * Math.PI / 180);
    var cosH = (sinDeg(-0.833) - sinDeg(lat) * sinDec) / (cosLat * cosDec);
    if (!isFinite(cosH) || cosH > 1 || cosH < -1) return null;
    var omega = Math.acos(cosH) * 180 / Math.PI;
    return {
      rise: jdToDate(jTransit - omega / 360),
      set: jdToDate(jTransit + omega / 360)
    };
  }

  function formatHM(d) {
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function tzLng() {
    return -(new Date()).getTimezoneOffset() / 4;
  }

  function lngMatchesTz(lng) {
    if (!isFinite(lng)) return false;
    var diff = ((lng - tzLng() + 180) % 360 + 360) % 360 - 180;
    return diff >= -48 && diff <= 18;
  }

  function readIpGeo() {
    var loc = win.ipLoacation && win.ipLoacation.result && win.ipLoacation.result.location;
    if (loc && isFinite(loc.lat) && isFinite(loc.lng) && lngMatchesTz(+loc.lng)) {
      return { lat: +loc.lat, lng: +loc.lng, src: 'ip' };
    }
    return null;
  }

  function resolveGeo() {
    var ipGeo = readIpGeo();
    if (ipGeo) return ipGeo;
    try {
      var raw = win.localStorage && win.localStorage.getItem(GEO_CACHE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && isFinite(parsed.lat) && isFinite(parsed.lng) && lngMatchesTz(+parsed.lng)) {
          return { lat: +parsed.lat, lng: +parsed.lng, src: 'cache' };
        }
      }
    } catch (e) {}
    return { lat: CONFIG.fallbackLat, lng: CONFIG.fallbackLng, src: 'fallback' };
  }

  function buildGridHtml(d) {
    var y = d.getFullYear();
    var m = d.getMonth() + 1;
    var total = daysInMonth(y, m);
    var firstOffset = (new Date(y, m - 1, 1).getDay() - CONFIG.gridWeekStart + 7) % 7;
    var html = '<div class="cal-grid">';
    for (var i = 0; i < 7; i++) {
      html += '<span class="cal-hd">' + CONFIG.weekCn[(CONFIG.gridWeekStart + i) % 7] + '</span>';
    }
    for (var j = 0; j < firstOffset; j++) {
      html += '<span class="cal-cell is-empty"></span>';
    }
    var today = d.getDate();
    for (var day = 1; day <= total; day++) {
      var isToday = day === today;
      html += '<span class="cal-cell' + (isToday ? ' is-today' : '') + '"' +
        (isToday ? ' aria-current="date" title="今天"' : '') + '>' + day + '</span>';
    }
    return html + '</div>';
  }

  function buildExtraHtml(d) {
    var term = nextSolarTerm(d);
    var termHtml = '';
    if (term) {
      termHtml = term.days === 0
        ? '今天就是<em class="cal-term">' + term.name + '</em>'
        : term.days + '天后是<em class="cal-term">' + term.name + '</em>';
    }
    var geo = resolveGeo();
    var sun = calcSunTimes(d, geo.lat, geo.lng);
    var tip = geo.src === 'fallback' ? '按默认坐标估算日出日落' : '按当前位置估算日出日落';
    var sunHtml = sun
      ? '<span class="cal-rise">☀️' + formatHM(sun.rise) + '</span><span class="cal-set">🌙' + formatHM(sun.set) + '</span>'
      : '';
    if (!termHtml && !sunHtml) return '';
    return '<div class="cal-extra">' +
      (termHtml ? '<span class="cal-extra-term">' + termHtml + '</span>' : '') +
      (sunHtml ? '<span class="cal-extra-sun" title="' + tip + '">' + sunHtml + '</span>' : '') +
      '</div>';
  }

  function mountHtml(card, html) {
    var target = card.querySelector('.cal-skeleton') || card.querySelector('[data-cal-mount]');
    if (target) {
      target.outerHTML = html;
      return;
    }
    var container = card.querySelector('.item-content') || card;
    container.innerHTML = html;
  }

  function render() {
    var card = document.getElementById(CONFIG.todayEl);
    if (!card) return;
    var now = new Date();
    var lunar = getLunar(now);
    var html =
      '<div class="cal-wrap" data-cal-mount>' +
        '<div class="cal-main">' +
          '<div class="cal-left">' +
            '<div class="cal-week">第' + isoWeekNo(now) + '周 周' + CONFIG.weekCn[now.getDay()] + '</div>' +
            '<div class="cal-daynum">' + pad2(now.getDate()) + '</div>' +
            '<div class="cal-solar">' + now.getFullYear() + '年' + (now.getMonth() + 1) + '月 第' + dayOfYear(now) + '天</div>' +
            (lunar ? '<div class="cal-lunar">' + lunar.gzYear + lunar.Animal + '年 ' + lunar.IMonthCn + lunar.IDayCn + '</div>' : '') +
          '</div>' +
          buildGridHtml(now) +
        '</div>' +
        buildExtraHtml(now) +
      '</div>';
    mountHtml(card, html);
    card.title = now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日 星期' + CONFIG.weekCn[now.getDay()] +
      (lunar ? ' · 农历' + lunar.IMonthCn + lunar.IDayCn : '');
  }

  var midnightTimer;
  function refresh() {
    win.clearTimeout(midnightTimer);
    if (document.hidden || !document.getElementById(CONFIG.todayEl)) return;
    render();
    var next = new Date();
    next.setHours(24, 0, 0, 0);
    midnightTimer = win.setTimeout(refresh, Math.max(0, next.getTime() - Date.now()));
  }

  function onGeoReady() {
    var ipGeo = readIpGeo();
    if (ipGeo) {
      try {
        win.localStorage && win.localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(ipGeo));
      } catch (e) {}
    }
    refresh();
  }

  function init() {
    if (win.__asideCalendarBound) return;
    win.__asideCalendarBound = true;
    document.addEventListener('site:geo-ready', onGeoReady);
    document.addEventListener('visibilitychange', refresh);
    document.addEventListener('pjax:complete', refresh);
    onGeoReady();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
