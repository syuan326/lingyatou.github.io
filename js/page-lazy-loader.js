/* 专页脚本按需加载器：仅在统计页 / 八音盒页检测到目标节点时动态注入 */
(function () {
  'use strict';

  var loaded = Object.create(null);

  function loadOnce(src) {
    if (loaded[src]) return;
    if (document.querySelector('script[src="' + src + '"]')) {
      loaded[src] = true;
      return;
    }
    loaded[src] = true;
    var s = document.createElement('script');
    s.src = src;
    s.defer = true;
    s.onerror = function () {
      s.remove();
      loaded[src] = false;
    };
    document.body.appendChild(s);
  }

  function checkAndLoad() {
    if (document.getElementById('writing-archive')) loadOnce('/js/writing-archive.js');
    if (document.querySelector('[data-series-card]')) loadOnce('/js/series-navigator.js');
    if (document.getElementById('article-stats-data')) {
      if (!window.echarts) loadOnce('/js/echarts.min.js');
      loadOnce('/js/article-stats.js');
    }
    if (document.getElementById('music-list') || document.querySelector('.music-console')) {
      loadOnce('/js/music-console.js');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkAndLoad, { once: true });
  } else {
    checkAndLoad();
  }
  document.addEventListener('pjax:complete', checkAndLoad);
})();
