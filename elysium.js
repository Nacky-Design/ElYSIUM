const gallery = document.querySelector('[data-el-gallery]');
if (gallery) setupGallery(gallery);

function setupGallery(root) {
  const cover = root.querySelector('.el-mainpic');
  const thumbs = [...root.querySelectorAll('.el-thumb')];
  const viewer = document.querySelector('#viewer');
  const photo = viewer.querySelector('img');
  let index = 0;

  function show(next) {
    index = (next + thumbs.length) % thumbs.length;
    const current = thumbs[index];
    thumbs.forEach((b) => b.setAttribute('aria-pressed', String(b === current)));
    cover.style.cssText = current.style.cssText;
    photo.alt = current.getAttribute('aria-label');
    cover.setAttribute('aria-label', photo.alt);
    photo.src = current.dataset.full;
  }

  thumbs.forEach((button, i) => (button.onclick = () => show(i)));
  viewer.querySelectorAll('[data-step]').forEach((button) => {
    button.onclick = () => show(index + Number(button.dataset.step));
  });

  for (const container of [root, viewer]) {
    container.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      show(index + (event.key === 'ArrowRight' ? 1 : -1));
      if (thumbs.includes(event.target)) thumbs[index].focus();
    });
  }

  for (const surface of [cover, photo]) {
    let start;
    surface.addEventListener(
      'touchstart',
      (event) => {
        start = event.touches.length === 1 ? event.touches[0] : null;
      },
      { passive: true },
    );
    surface.addEventListener('touchend', (event) => {
      if (!start) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) {
        show(index + (dx < 0 ? 1 : -1));
      }
      start = null;
    });
  }
}

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-el]');
  if (!trigger) {
    event.target.closest('dialog a')?.closest('dialog').close();
    return;
  }
  const action = trigger.dataset.el;
  if (action === 'close') return trigger.closest('dialog').close();
  const dialog = document.getElementById(action);
  if (action === 'request') {
    const choice = trigger.dataset.choice || 'Помогите выбрать программу';
    dialog.querySelector('[data-choice-label]').textContent = choice;
    dialog.querySelector('textarea').value =
      'Здравствуйте! ' + choice + '. Подскажите, пожалуйста, какие есть варианты?';
    dialog.querySelector('[role=status]').textContent = '';
  }
  if (action === 'notice') dialog.querySelector('p').textContent = trigger.dataset.note;
  // Safari does not focus buttons on click. Remember the opener for native dialog restoration.
  trigger.focus({ preventScroll: true });
  dialog.showModal();
});

document.querySelector('[data-copy]').onclick = async (event) => {
  const dialog = event.currentTarget.closest('dialog');
  const text = dialog.querySelector('textarea');
  const status = dialog.querySelector('[role=status]');
  try {
    await navigator.clipboard.writeText(text.value);
    status.textContent = 'Текст скопирован. Сообщение не отправлено.';
  } catch {
    text.focus();
    text.select();
    status.textContent = 'Скопируйте выделенный текст вручную.';
  }
};

// Keep the catalogue position in its history entry. Pass it through the
// profile for the explicit return link, including after visiting #programs.
const card = document.querySelector('#maria .el-name');
const back = document.querySelector('.el-back');
const key = 'elysium.catalogue';
function remember(position) {
  history.replaceState({ ...history.state, catalogue: position }, '');
}

card?.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const position = { y: scrollY, width: innerWidth, keyboard: event.detail === 0 };
  remember(position);
  try {
    sessionStorage.setItem(key, JSON.stringify(position));
  } catch {}
});

function takePosition() {
  try {
    const stored = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

if (back) {
  const position = history.state?.catalogue || (!location.hash && takePosition());
  if (position) remember(position);
  back.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = { ...position, keyboard: event.detail === 0 };
    try {
      sessionStorage.setItem(key, JSON.stringify(target));
    } catch {}
  });
}

if (card) {
  window.addEventListener('pageshow', () => {
    const position = history.state?.catalogue || (location.hash === '#maria' && takePosition());
    if (!position && location.hash !== '#maria') return;
    requestAnimationFrame(() => {
      // A fresh document treats unconditional focus() as keyboard navigation.
      if (position?.keyboard) card.focus({ preventScroll: true });
      if (position?.width === innerWidth) scrollTo({ top: position.y, behavior: 'instant' });
      else card.closest('article').scrollIntoView({ behavior: 'instant' });
      remember(null);
    });
  });
}
