(function () {
    var fpsBox = document.getElementById("fps");
    if (!fpsBox) return;

    // 默认关闭（访客不需要常驻调试浮层）。调试时在控制台执行
    // localStorage.setItem('fpson', '1') 后刷新即可重新开启。
    if (window.localStorage.getItem("fpson") !== "1") {
        fpsBox.style.display = "none";
        return;
    }

    // 尊重“减少动态效果”偏好，避免无意义的 rAF 循环
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        fpsBox.style.display = "none";
        return;
    }

    var rAF = window.requestAnimationFrame || window.webkitRequestAnimationFrame || function (callback) {
        return window.setTimeout(callback, 1000 / 60);
    };
    var frame = 0;
    var lastTime = Date.now();
    var cancel = window.cancelAnimationFrame || window.webkitCancelAnimationFrame || window.clearTimeout;
    var frameId;

    function loop() {
        if (!document.body.contains(fpsBox)) return;
        var now = Date.now();
        frame++;

        if (now > 1000 + lastTime) {
            var fps = Math.round((frame * 1000) / (now - lastTime));
            var kd;
            if (fps <= 5) {
                kd = '<span style="color:#bd0000">卡成ppt🤢</span>';
            } else if (fps <= 15) {
                kd = '<span style="color:red">电竞级帧率😖</span>';
            } else if (fps <= 25) {
                kd = '<span style="color:orange">有点难受😨</span>';
            } else if (fps < 35) {
                kd = '<span style="color:#9338e6">不太流畅🙄</span>';
            } else if (fps <= 45) {
                kd = '<span style="color:#08b7e4">还不错哦😁</span>';
            } else {
                kd = '<span style="color:#39c5bb">十分流畅🤣</span>';
            }
            fpsBox.innerHTML = "FPS:" + fps + " " + kd;
            frame = 0;
            lastTime = now;
        }

        frameId = rAF(loop);
    }

    function sync() {
        cancel(frameId);
        if (document.hidden) return;
        frame = 0;
        lastTime = Date.now();
        frameId = rAF(loop);
    }
    document.addEventListener('visibilitychange', sync);
    sync();
})();
