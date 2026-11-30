/* VoltEdge Innovation Community — two-section site, device-time timeline, application confirmation */

const views = [...document.querySelectorAll('.view')];
const navLinks = [...document.querySelectorAll('.nav-link')];

function showView(name, updateHash = true) {
  views.forEach((view) => {
    const active = view.id === name;
    view.classList.toggle('is-active', active);
    view.hidden = !active;
  });
  navLinks.forEach((link) => {
    const active = link.dataset.nav === name;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (updateHash && location.hash !== `#${name}`) history.pushState({ view: name }, '', `#${name}`);
  window.scrollTo(0, 0);
}

navLinks.forEach((link) => link.addEventListener('click', (event) => {
  event.preventDefault();
  showView(link.dataset.nav);
}));
document.querySelectorAll('[data-nav]:not(.nav-link)').forEach((el) => el.addEventListener('click', (event) => {
  event.preventDefault();
  showView(el.dataset.nav);
}));
window.addEventListener('popstate', () => showView(location.hash === '#about' ? 'about' : 'home', false));
window.addEventListener('hashchange', () => {
  const target = location.hash === '#about' ? 'about' : 'home';
  if (!views.find((view) => view.id === target && view.classList.contains('is-active'))) showView(target, false);
});
showView(location.hash === '#about' ? 'about' : 'home', false);

/* device-time timeline */

const clockEl = document.getElementById('clock');
const markerEl = document.getElementById('timeMarker');

function updateClock() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  clockEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const seconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;
  markerEl.style.left = `${(seconds / 86400) * 100}%`;
}
updateClock();
setInterval(updateClock, 1000);

/* membership: apply first, then explicit confirmation. No verification. */

const applyBtn = document.getElementById('applyBtn');
const applyNote = document.getElementById('applyNote');
const alreadyApplied = document.getElementById('alreadyApplied');
const unlockEl = document.getElementById('unlock');
const confirmApplied = document.getElementById('confirmApplied');
const unlockDone = document.getElementById('unlockDone');
let lastFocused = null;

applyBtn.addEventListener('click', () => {
  sessionStorage.setItem('vic-applied-intent', '1');
  applyNote.hidden = false;
});

alreadyApplied.addEventListener('click', () => {
  lastFocused = document.activeElement;
  unlockEl.hidden = false;
  document.body.classList.add('modal-open');
  unlockDone.hidden = sessionStorage.getItem('vic-confirmed') !== '1';
  document.querySelector('.unlock-close').focus();
});

function closeUnlock() {
  unlockEl.hidden = true;
  document.body.classList.remove('modal-open');
  lastFocused?.focus?.();
}
document.querySelectorAll('[data-close-unlock]').forEach((el) => el.addEventListener('click', closeUnlock));
document.addEventListener('keydown', (event) => { if (!unlockEl.hidden && event.key === 'Escape') closeUnlock(); });

confirmApplied.addEventListener('click', () => {
  sessionStorage.setItem('vic-confirmed', '1');
  unlockDone.hidden = false;
});
