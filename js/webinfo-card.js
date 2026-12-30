/* 小站资讯卡：数字滚动 + 运行/发文天数实时校正 + 相对更新时间 */
(function () {
  var ROOT = '.card-webinfo';

  function fmt(n, mode) {
    if (mode === 'k') return n >= 1000 ? (n / 1000).toFixed(1) + 'k' : '' + n;
    if (mode !== 'w') return '' + n;
    return n >= 10000 ? (n / 10000).toFixed(1) + 'w' : (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : '' + n);
  }

  function daysSince(iso) {
    if (!iso) return null;
    var t = Date.parse(iso);
    if (isNaN(t)) return null;
    var d = Math.floor((Date.now() - t) / 86400000);
    return d < 0 ? 0 : d;
  }

  function agoText(t) {
    var s = (Date.now() - t) / 1000;
    if (!isFinite(s) || s < 60) return '刚刚';
    if (s < 3600) return Math.floor(s / 60) + ' 分钟前';
    if (s < 86400) return Math.floor(s / 3600) + ' 小时前';
    if (s < 86400 * 30) return Math.floor(s / 86400) + ' 天前';
    var d = new Date(t);
    var n = new Date();
    var md = (d.getMonth() + 1) + '-' + d.getDate();
    return d.getFullYear() === n.getFullYear() ? md : d.getFullYear() + '-' + md;
  }

  function updateTimes(root) {
    var a = root.querySelector('.wi-run');
    if (a) {
      var da = daysSince(a.getAttribute('data-run-since'));
      if (da !== null) a.textContent = da + ' 天';
    }
    var b = root.querySelector('.wi-last');
    if (b) {
      var db = daysSince(b.getAttribute('data-last-post'));
      if (db !== null) b.textContent = db + ' 天';
    }
    var d = root.querySelector('.wi-deploy-v');
    if (d) {
      var t = Date.parse(d.getAttribute('data-deploy-build') || '');
      if (!isNaN(t)) d.textContent = agoText(t);
    }
  }

  function countUp(root) {
    var nodes = root.querySelectorAll('.wi-kpi-num[data-countup]');
    var reduce = false;
    try {
      reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}
    for (var i = 0; i < nodes.length; i++) {
      (function (el) {
        if (el.getAttribute('data-cu') === '1') return;
        el.setAttribute('data-cu', '1');
        var target = parseInt(el.getAttribute('data-countup'), 10);
        if (isNaN(target)) target = 0;
        var mode = el.getAttribute('data-format') || '';
        if (reduce || target <= 0) {
          el.textContent = fmt(target, mode);
          return;
        }
        var t0 = 0;
        function step(ts) {
          if (!t0) t0 = ts;
          var p = (ts - t0) / 800;
          if (p > 1) p = 1;
          var e = 1 - Math.pow(1 - p, 3);
          el.textContent = fmt(Math.round(target * e), mode);
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = fmt(target, mode);
        }
        requestAnimationFrame(step);
        setTimeout(function () { el.textContent = fmt(target, mode); }, 1200);
      })(nodes[i]);
    }
  }

  var visitObserver = null;

  /* 访客数只在拿到有效数字后显示；接口失败或被拦截时整行保持隐藏，不露出 — 或空槽位 */
  function watchVisits(root) {
    var box = root.querySelector('.wi-visit');
    if (!box) return;

    if (visitObserver) {
      try { visitObserver.disconnect(); } catch (e) {}
      visitObserver = null;
    }

    var nums = box.querySelectorAll('.wi-visit-num');
    function sync() {
      var any = false;
      for (var i = 0; i < nums.length; i++) {
        var el = nums[i];
        var item = el.closest ? el.closest('.wi-visit-item') : el.parentElement;
        var text = (el.textContent || '').replace(/\s/g, '');
        var ok = /\d/.test(text) && !el.querySelector('i.fa-spin');
        if (item && item.classList) item.classList.toggle('is-ready', ok);
        if (ok) any = true;
      }
      if (box.classList) box.classList.toggle('is-ready', any);
    }

    if (typeof MutationObserver !== 'undefined') {
      visitObserver = new MutationObserver(sync);
      visitObserver.observe(box, {
        childList: true,
        subtree: true,
        characterData: true
      });
    }
    sync();
  }

  function init() {
    var root = document.querySelector(ROOT);
    if (!root) return;
    updateTimes(root);
    countUp(root);
    watchVisits(root);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  document.addEventListener('pjax:complete', init);
  setInterval(function () {
    var root = document.querySelector(ROOT);
    if (root) updateTimes(root);
  }, 60000);
})();
