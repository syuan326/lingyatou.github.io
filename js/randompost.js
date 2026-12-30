let randomPostUrls;
let randomPostPending = false;
function randomPost() {
    if (randomPostPending) return;
    randomPostPending = true;
    if (!randomPostUrls) randomPostUrls = fetch('/baidusitemap.xml')
        .then(res => {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
        })
        .then(str => (new window.DOMParser()).parseFromString(str, "text/xml"))
        .then(data => {
            const ls = data.querySelectorAll('url loc');
            if (!ls.length) throw new Error('Empty sitemap');

            // 获取当前环境的域名和端口 (例如 http://localhost:4000 或 https://blog.pardofelis.top)
            const currentOrigin = window.location.origin;

            return Array.from(ls).map(i => {
                let u = i.textContent.trim();
                // --- 核心修复：适配本地预览 ---
                // 将站点地图里的线上域名替换为当前环境的域名
                return u.replace(/^https?:\/\/[^\/]+/, currentOrigin);
            });

        });
    return randomPostUrls
        .then(urls => {
            const key = 'pardo:random:seen';
            const path = url => new URL(url, location.href).pathname.replace(/\/$/, '');
            const posts = [...new Set(urls.map(path).filter(p => p.startsWith('/posts/')))];
            if (!posts.length) throw new Error('No posts in sitemap');
            const current = path(location.href);
            let seen = randomPost.seen || [];
            try {
                const saved = JSON.parse(sessionStorage.getItem(key));
                if (Array.isArray(saved)) seen = saved;
            } catch { /* use in-memory history */ }
            seen = seen.filter(p => posts.includes(p));
            const others = posts.filter(p => p !== current);
            let pool = others.filter(p => !seen.includes(p));
            if (!pool.length) {
                pool = others.filter(p => p !== seen.at(-1));
                if (!pool.length) pool = others;
                seen = [];
            }
            if (!pool.length) return;
            const pick = pool[Math.floor(Math.random() * pool.length)];
            randomPost.seen = [...seen, pick];
            try { sessionStorage.setItem(key, JSON.stringify(randomPost.seen)); } catch { /* memory only */ }
            const targetUrl = location.origin + pick + '/';

            if (typeof pjax !== 'undefined') {
                try {
                    pjax.loadUrl(targetUrl);
                } catch (e) {
                    window.location.href = targetUrl;
                }
            } else {
                window.location.href = targetUrl;
            }
        })
        .catch(err => {
            randomPostUrls = null;
            console.error('随机跳转获取失败:', err);
        })
        .finally(() => { randomPostPending = false; });
}
