(function() {
    // 1. 移动端直接屏蔽
    if (window.innerWidth < 768) return;

    // --- 配置区域 ---
    const STATIC_URL = '/img/can-rest.webp';
    const MOVING_URL = '/img/can-wink.webp';
    const easing = 0.05;
    
    // --- 状态初始化 ---
    let isCatActive = localStorage.getItem('cat-active') !== 'false';
    let targetX = window.innerWidth / 2, targetY = window.innerHeight / 2;
    let currentX = window.innerWidth / 2, currentY = window.innerHeight / 2;
    let isMoving = false;
    let animationId = null;
    let mouseBound = false;

    // 2. 创建 DOM 元素
    const catContainer = document.createElement('div');
    catContainer.id = 'hexo-cat-container';
    catContainer.style.cssText = `position:fixed; z-index:9998; pointer-events:none; user-select:none; display:${isCatActive ? 'block' : 'none'};`;
    catContainer.innerHTML = `<img id="hexo-cat-img" src="${STATIC_URL}" alt="" width="48" height="44">`;
    document.body.appendChild(catContainer);
    const img = document.getElementById('hexo-cat-img');

    // 3. 核心功能函数：每运行一次切换一次状态
    window.toggleCat = function() {
        isCatActive = !isCatActive;
        localStorage.setItem('cat-active', isCatActive); // 记住用户的选择
        
        if (isCatActive) {
            catContainer.style.display = 'block';
            // 重新开启时同步坐标，防止从上个消失点闪现
            currentX = targetX;
            currentY = targetY;
            console.log("小猫已召唤 🐱");
            startCat();
        } else {
            catContainer.style.display = 'none';
            stopCat();
            console.log("小猫已躲起来了 💤");
        }
    };

    // 4. 事件监听（随挂件启停绑定/移除）
    function onMouseMove(e) {
        if (!isCatActive) return;
        targetX = e.clientX;
        targetY = e.clientY;
        if (animationId === null) animationId = requestAnimationFrame(animate);
    }

    // 5. 动画循环
    function animate() {
        animationId = null;
        if (isCatActive) {
            const dx = targetX - currentX;
            const dy = targetY - currentY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance > 1.5) {
                if (!isMoving) { img.src = MOVING_URL; isMoving = true; }
                if (Math.abs(dx) > 0.5) img.style.transform = dx > 0 ? 'scaleX(-1)' : 'scaleX(1)';
            } else if (isMoving) {
                // 睡姿自带 Zzz，不能沿用追踪时的镜像方向。
                img.style.transform = '';
                img.src = STATIC_URL;
                isMoving = false;
            }

            currentX = isMoving ? currentX + dx * easing : targetX;
            currentY = isMoving ? currentY + dy * easing : targetY;
            catContainer.style.left = `${currentX - 30}px`;
            catContainer.style.top = `${currentY - 30}px`;
        }
        if (isMoving) animationId = requestAnimationFrame(animate);
    }

    function startCat() {
        if (!isCatActive || document.hidden || animationId !== null) return;
        currentX = targetX;
        currentY = targetY;
        if (!mouseBound) {
            window.addEventListener('mousemove', onMouseMove);
            mouseBound = true;
        }
        animationId = requestAnimationFrame(animate);
    }

    function stopCat() {
        if (mouseBound) {
            window.removeEventListener('mousemove', onMouseMove);
            mouseBound = false;
        }
        if (animationId !== null) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
    }

    // 关闭挂件或切到后台时真正停掉动画帧；重新开启时再启动
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) stopCat();
        else startCat();
    });

    startCat();
})();
