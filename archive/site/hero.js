(() => {
  const v = document.querySelector('.el-scene video');
  const button = document.querySelector('.motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let manual = false, visible = false, missing = false;
  v.muted = true;
  function update() {
    const paused = v.paused;
    button.setAttribute('aria-label', paused ? 'Воспроизвести видео' : 'Приостановить видео');
    button.querySelector('path').setAttribute('d', paused ? 'M6 4L20 12L6 20Z' : 'M8 5v14M16 5v14');
  }
  function sync() {
    if (missing || reduced.matches || navigator.connection?.saveData) {
      v.pause();
      button.hidden = true;
      return;
    }
    if (!visible || manual || document.hidden) { v.pause(); return; }
    if (!v.hasAttribute('src')) v.src = v.dataset.src;
    v.play().catch(e => {
      if (e.name === 'NotAllowedError') { manual = true; button.hidden = false; update(); }
    });
  }
  v.addEventListener('error', () => {
    missing = true;
    button.hidden = true;
    v.removeAttribute('src');
    v.load();
  }, {once:true});
  v.onplaying = () => { button.hidden = false; update(); };
  v.onpause = update;
  button.onclick = () => { manual = !v.paused; sync(); };
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(v);
})();
