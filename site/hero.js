(() => {
  const video = document.querySelector('.el-scene video');
  const button = document.querySelector('.motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const speed = 1 / 3;
  let visible = false;
  let pausedByUser = false;
  let failed = false;

  if (!video.dataset.src) return;
  video.muted = true;
  video.defaultPlaybackRate = speed;

  function updateButton() {
    button.setAttribute('aria-label', video.paused ? 'Воспроизвести видео' : 'Приостановить видео');
    button.querySelector('path').setAttribute('d', video.paused ? 'M6 4L20 12L6 20Z' : 'M8 5v14M16 5v14');
  }

  function showPoster() {
    video.pause();
    button.hidden = true;
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
  }

  function sync() {
    if (failed || reduced.matches || connection?.saveData) return showPoster();
    if (!visible || document.hidden) return video.pause();
    if (!video.hasAttribute('src')) {
      video.preload = 'auto';
      video.src = video.dataset.src;
    }
    video.playbackRate = speed;
    if (pausedByUser) return video.pause();
    video.play().catch((error) => {
      if (error.name === 'NotAllowedError') {
        pausedByUser = true;
        updateButton();
      }
    });
  }

  video.addEventListener('error', () => {
    failed = true;
    showPoster();
  });
  video.addEventListener('canplay', () => {
    button.hidden = failed || reduced.matches || !!connection?.saveData;
    updateButton();
  });
  video.addEventListener('playing', updateButton);
  video.addEventListener('pause', updateButton);
  button.onclick = () => {
    pausedByUser = !video.paused;
    sync();
  };
  reduced.addEventListener('change', sync);
  connection?.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pageshow', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(video);
})();
