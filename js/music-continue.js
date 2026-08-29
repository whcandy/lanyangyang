// 实现跨页面音乐继续播放
// 所有页面的 audio 元素需设置 id="bgMusic"，src 指向 ../music/瞬.mp3
(function () {
  var STORAGE_KEY = 'bgMusic_currentTime';

  function setupMusic() {
    var audio = document.getElementById('bgMusic');
    if (!audio) return;

    // 让浏览器尽早加载音频，减少跳转后的等待时间
    audio.preload = 'auto';

    var savedTime = sessionStorage.getItem(STORAGE_KEY);
    var targetTime = savedTime !== null ? parseFloat(savedTime) : 0;
    if (isNaN(targetTime) || !isFinite(targetTime) || targetTime < 0) {
      targetTime = 0;
    }

    var started = false;

    function startPlay() {
      if (started) return;
      started = true;

      // 先恢复播放位置，再播放，避免"先从0开始再跳"的卡顿感
      if (targetTime > 0) {
        try {
          // duration 已知且目标时间在范围内才 seek
          if (!audio.duration || !isFinite(audio.duration) || targetTime < audio.duration) {
            audio.currentTime = targetTime;
          }
        } catch (e) {}
      }

      var p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () {
          // 自动播放被阻止，等待用户交互后播放
          function resume() {
            audio.play();
            document.removeEventListener('click', resume);
            document.removeEventListener('touchstart', resume);
            document.removeEventListener('keydown', resume);
          }
          document.addEventListener('click', resume);
          document.addEventListener('touchstart', resume);
          document.addEventListener('keydown', resume);
        });
      }
    }

    // 必须等 metadata 加载完成后再设置 currentTime，否则 seek 会失败或导致卡顿
    if (audio.readyState >= 1) {
      startPlay();
    } else {
      audio.addEventListener('loadedmetadata', startPlay, { once: true });
      // 兜底：若 metadata 事件未及时触发，1 秒后强制启动
      setTimeout(function () {
        if (!started) startPlay();
      }, 1000);
    }

    // 保存当前播放位置
    function saveTime() {
      try {
        sessionStorage.setItem(STORAGE_KEY, audio.currentTime);
      } catch (e) {}
    }

    window.addEventListener('beforeunload', saveTime);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) saveTime();
    });
    // 每秒保存一次，防止页面意外关闭丢失进度
    setInterval(saveTime, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupMusic);
  } else {
    setupMusic();
  }
})();
