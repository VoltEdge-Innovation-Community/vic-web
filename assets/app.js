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
const timezoneEl = document.getElementById('timezone');
const markerEl = document.getElementById('timeMarker');

function updateClock() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const hours = now.getHours();
  const hour12 = hours % 12 || 12;
  const ampm = hours < 12 ? 'AM' : 'PM';
  clockEl.textContent = `${hour12}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ${ampm}`;
  const seconds = hours * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;
  markerEl.style.left = `${(seconds / 86400) * 100}%`;

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  let timeZoneName = timeZone;
  try {
    timeZoneName = Intl.DateTimeFormat('en-IN', { timeZoneName: 'short' }).formatToParts(now)
      .find((part) => part.type === 'timeZoneName')?.value || timeZone;
  } catch (err) {
    timeZoneName = timeZone;
  }
  timezoneEl.textContent = timeZoneName || timeZone || '—';
}
updateClock();
setInterval(updateClock, 1000);

/* community access: confirm before opening Discord */

const communityBtn = document.getElementById('joinCommunity');
const communityConfirm = document.getElementById('communityConfirm');
const openDiscord = document.getElementById('openDiscord');
let lastCommunityFocus = null;

communityBtn?.addEventListener('click', () => {
  lastCommunityFocus = document.activeElement;
  communityConfirm.hidden = false;
  document.body.classList.add('modal-open');
  document.querySelector('.confirm-close')?.focus();
});

function closeCommunity() {
  communityConfirm.hidden = true;
  document.body.classList.remove('modal-open');
  lastCommunityFocus?.focus?.();
}
document.querySelectorAll('[data-close-community]').forEach((el) => el.addEventListener('click', closeCommunity));
openDiscord?.addEventListener('click', closeCommunity);

/* joining guide: shown by How to join and Apply for membership */

const howToJoin = document.getElementById('howToJoin');
const applyMembership = document.getElementById('applyMembership');
const joinGuide = document.getElementById('joinGuide');
const openApplication = document.getElementById('openApplication');
const openDiscordGuide = document.getElementById('openDiscordGuide');
let lastGuideFocus = null;

function openGuide() {
  lastGuideFocus = document.activeElement;
  joinGuide.hidden = false;
  document.body.classList.add('modal-open');
  joinGuide.querySelector('.confirm-close')?.focus();
}

function closeGuide() {
  joinGuide.hidden = true;
  document.body.classList.remove('modal-open');
  lastGuideFocus?.focus?.();
}

[howToJoin, applyMembership].forEach((button) => button?.addEventListener('click', openGuide));
document.querySelectorAll('[data-close-guide]').forEach((el) => el.addEventListener('click', closeGuide));
openApplication?.addEventListener('click', closeGuide);
openDiscordGuide?.addEventListener('click', () => {
  lastCommunityFocus = lastGuideFocus;
  joinGuide.hidden = true;
  communityConfirm.hidden = false;
  document.body.classList.add('modal-open');
  communityConfirm.querySelector('.confirm-close')?.focus();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!joinGuide.hidden) closeGuide();
  else if (!communityConfirm.hidden) closeCommunity();
});
