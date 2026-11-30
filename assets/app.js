import * as THREE from 'three';

/* ------------------------------------------------------------------
   VIC — interaction layer
   One shared clock, two hand-built WebGL objects, one clear flow.
------------------------------------------------------------------ */

const APPLY_URL = 'https://vic-official.pages.dev/apply';
const COMMUNITY_URL = 'https://joinvicserver.pages.dev';
const BEAT_MS = 600; // 100 BPM
const GOLD = 0xf3bc17;

const root = document.documentElement;
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- persistent preferences ---------- */

let reduced = localStorage.getItem('vic-motion') === 'reduced';
if (!localStorage.getItem('vic-motion') && motionQuery.matches) reduced = true;

let soundOn = localStorage.getItem('vic-sound') === 'on';

const motionBtn = document.getElementById('motionToggle');
const soundBtn = document.getElementById('soundToggle');

function applyMotion() {
  root.dataset.motion = reduced ? 'reduced' : 'full';
  motionBtn.setAttribute('aria-pressed', String(reduced));
  motionBtn.setAttribute('aria-label', reduced ? 'Restore full motion' : 'Reduce motion');
  motionBtn.title = reduced ? 'Motion: reduced' : 'Motion: full';
}

function applySound() {
  soundBtn.setAttribute('aria-pressed', String(soundOn));
  soundBtn.setAttribute('aria-label', soundOn ? 'Turn sound off' : 'Turn sound on');
  soundBtn.title = soundOn ? 'Sound on' : 'Sound off';
}

applyMotion();
applySound();

motionBtn.addEventListener('click', () => {
  reduced = !reduced;
  localStorage.setItem('vic-motion', reduced ? 'reduced' : 'full');
  applyMotion();
});

soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  localStorage.setItem('vic-sound', soundOn ? 'on' : 'off');
  applySound();
  if (soundOn) {
    ensureAudio();
    playTone(330, 0.09, 0.05, 'sine');
  }
});

/* ---------- tiny audio engine (never autoplays) ---------- */

let audio = null;
function ensureAudio() {
  if (!audio) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio = new Ctx();
  }
  if (audio.state === 'suspended') audio.resume();
  return audio;
}

function playTone(freq, duration, volume, type = 'sine', delay = 0) {
  if (!soundOn) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function playBeat() {
  playTone(96, 0.15, 0.075, 'sine');
  playTone(192, 0.045, 0.018, 'triangle');
}

function playHit(index) {
  playTone(392 * Math.pow(1.122, index), 0.16, 0.05, 'sine');
}

function playComplete() {
  [261.6, 392, 523.3].forEach((f, i) => playTone(f, 0.5, 0.045, 'sine', i * 0.07));
}

/* ---------- shared animation clock ---------- */

const tickers = new Set();
const beatListeners = new Set();
const beatEpoch = performance.now();
let lastBeatIndex = Math.floor(0);
let lastFrame = performance.now();

function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;

  const elapsed = now - beatEpoch;
  const index = Math.floor(elapsed / BEAT_MS);
  if (index !== lastBeatIndex) {
    lastBeatIndex = index;
    const lateness = elapsed - index * BEAT_MS;
    beatListeners.forEach((fn) => fn(index, lateness, now));
    if (soundOn) playBeat();
  }

  tickers.forEach((fn) => fn(dt, now, elapsed));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------- chakkar: the signature object ---------- */

function createChakkar(canvas, options = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    canvas.parentElement?.classList.add('no-webgl');
    console.warn('WebGL unavailable — using static fallback.', err);
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 8.6);

  scene.add(new THREE.AmbientLight(0xffffff, 0.55));

  const key = new THREE.DirectionalLight(0xfff1cf, 2.5);
  key.position.set(4, 6, 8);
  scene.add(key);

  const warm = new THREE.PointLight(GOLD, 20, 22);
  warm.position.set(-5, -1.5, 5);
  scene.add(warm);

  const rim = new THREE.DirectionalLight(GOLD, 1.5);
  rim.position.set(-3, 2, -6);
  scene.add(rim);

  const goldMat = new THREE.MeshStandardMaterial({
    color: GOLD,
    metalness: 0.92,
    roughness: 0.26,
    emissive: 0x3d2800,
    emissiveIntensity: 0.18
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x8a8983, metalness: 0.86, roughness: 0.34 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x121212, metalness: 0.55, roughness: 0.68 });
  const faintMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.7, roughness: 0.4, transparent: true, opacity: 0.4 });
  const pulseMat = new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, side: THREE.DoubleSide });

  const rig = new THREE.Group();
  const frame = new THREE.Group();
  const rotor = new THREE.Group();
  const core = new THREE.Group();
  rig.add(frame, rotor, core);
  scene.add(rig);

  // backing disc gives the mechanism real depth
  const back = new THREE.Mesh(new THREE.CircleGeometry(1.5, 64), darkMat);
  back.position.z = -0.3;
  frame.add(back);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.05, 14, 96), goldMat);
  frame.add(outerRing);

  const guardRing = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.008, 8, 96), faintMat);
  frame.add(guardRing);

  // four division markers sit on the outer frame
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.19, 0.08), goldMat);
    marker.position.set(Math.cos(a) * 1.46, Math.sin(a) * 1.46, 0.02);
    marker.rotation.z = a - Math.PI / 2;
    frame.add(marker);
  }

  // rotor blades — angled so light travels across them as it spins
  const bladeGeo = new THREE.BoxGeometry(0.075, 0.62, 0.075);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, i % 4 === 0 ? steelMat : goldMat);
    blade.position.set(Math.cos(a) * 1.13, Math.sin(a) * 1.13, 0.04);
    blade.rotation.z = a - Math.PI / 2;
    blade.rotation.y = 0.42;
    rotor.add(blade);
  }

  const rotorRing = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.018, 8, 96), steelMat);
  rotor.add(rotorRing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.28, 0.045), goldMat);
    spoke.position.set(Math.cos(a) * 0.83, Math.sin(a) * 0.83, 0.0);
    spoke.rotation.z = a - Math.PI / 2;
    rotor.add(spoke);
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.28, 6), goldMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  const hubCore = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 12), darkMat);
  hubCore.rotation.x = Math.PI / 2;
  rotor.add(hubCore);

  const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), goldMat);
  jewel.position.z = 0.06;
  rotor.add(jewel);

  // counter-rotating inner mechanism
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.028, 10, 72), goldMat);
  core.add(innerRing);
  const innerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.01, 8, 64), steelMat);
  core.add(innerGuard);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
    node.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.03);
    core.add(node);
  }

  const beatRing = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.011, 8, 96), pulseMat);
  rig.add(beatRing);

  const state = {
    spin: options.idleSpin ?? 0.29,
    idleSpin: options.idleSpin ?? 0.29,
    tiltTargetX: 0,
    tiltTargetY: 0,
    tiltX: 0,
    tiltY: 0,
    impulse: 0,
    dragging: false,
    dragMoved: false,
    dragAngle: 0,
    dragTime: 0,
    active: true,
    completed: false,
    pulseBoost: 0
  };

  function resize() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    return Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2));
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (!state.active) return;
    state.dragging = true;
    state.dragMoved = false;
    state.dragAngle = pointerAngle(event);
    state.dragTime = performance.now();
    state.pulseBoost = 0;
    canvas.setPointerCapture?.(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!state.active) return;
    const rect = canvas.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;

    if (state.dragging) {
      const angle = pointerAngle(event);
      let delta = angle - state.dragAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      const now = performance.now();
      if (Math.abs(delta) > 0.002) {
        state.dragMoved = true;
        state.spin += delta * (reduced ? 1.6 : 4.4);
        rotor.rotation.z += delta * 0.55;
        state.impulse = Math.max(state.impulse, 0.35);
      }
      state.dragAngle = angle;
      state.dragTime = now;
    } else if (event.pointerType !== 'touch') {
      state.tiltTargetX = nx;
      state.tiltTargetY = ny;
    }
  });

  function endDrag() {
    if (!state.dragging) return;
    state.dragging = false;
    if (!state.dragMoved) pulse();
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', () => {
    if (!state.dragging) {
      state.tiltTargetX = 0;
      state.tiltTargetY = 0;
    }
  });

  function pulse() {
    state.impulse = 1;
    state.spin += reduced ? 0.2 : 1.35;
    state.pulseBoost = 1;
    if (options.onPulse) options.onPulse();
  }

  function onBeat() {
    if (!state.active) return;
    state.impulse = Math.max(state.impulse, reduced ? 0.35 : 0.85);
    if (!state.dragging) state.spin += reduced ? 0.01 : 0.14;
  }
  beatListeners.add(onBeat);

  function tick(dt) {
    if (!state.active || canvas.offsetParent === null) return;

    const ease = 1 - Math.exp(-dt * (reduced ? 6 : 2.4));
    if (!state.dragging) state.spin += (state.idleSpin - state.spin) * ease;

    state.tiltX += (state.tiltTargetX - state.tiltX) * (1 - Math.exp(-dt * 4));
    state.tiltY += (state.tiltTargetY - state.tiltY) * (1 - Math.exp(-dt * 4));
    state.impulse *= Math.exp(-dt * (reduced ? 8 : 4.6));
    state.pulseBoost *= Math.exp(-dt * 5);

    frame.rotation.z += state.spin * dt * 0.35;
    rotor.rotation.z += state.spin * dt;
    core.rotation.z -= state.spin * dt * 0.7;

    rig.rotation.x = -0.17 - state.tiltY * 0.13;
    rig.rotation.y = state.tiltX * 0.2;

    const scale = 1 + state.impulse * 0.045;
    beatRing.scale.setScalar(scale);
    pulseMat.opacity = state.impulse * 0.32;
    goldMat.emissiveIntensity = 0.16 + state.impulse * 0.3 + state.pulseBoost * 0.22;

    if (state.completed) {
      rotor.rotation.z += dt * 0.55;
      core.rotation.z -= dt * 0.4;
    }

    renderer.render(scene, camera);
  }
  tickers.add(tick);

  return {
    pulse,
    setActive(value) { state.active = value; },
    setCompleted(value) {
      state.completed = value;
      if (value) {
        state.idleSpin = 0.5;
        state.impulse = 1;
      }
    },
    dispose() {
      tickers.delete(tick);
      beatListeners.delete(onBeat);
      observer.disconnect();
      renderer.dispose();
    }
  };
}

/* ---------- division orb (about) ---------- */

const DIVISION_COLORS = [GOLD, 0xd9a92a, 0xf3bc17, 0xc99a1e];

function createOrb(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (err) {
    canvas.parentElement?.classList.add('no-webgl');
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 6.8);
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));

  const light = new THREE.DirectionalLight(0xfff0c8, 2.2);
  light.position.set(3, 5, 6);
  scene.add(light);
  const goldLight = new THREE.PointLight(GOLD, 12, 16);
  goldLight.position.set(-3, -2, 4);
  scene.add(goldLight);

  const cluster = new THREE.Group();
  scene.add(cluster);

  const shellMat = new THREE.MeshStandardMaterial({ color: 0x151515, metalness: 0.7, roughness: 0.4, flatShading: true });
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), shellMat);
  cluster.add(shell);

  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.52, 1)),
    new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.45 })
  );
  cluster.add(wire);

  const nodes = [];
  const rings = [];
  const tilts = [0.25, 1.15, -0.65, 2.0];

  tilts.forEach((tilt, i) => {
    const ringGroup = new THREE.Group();
    ringGroup.rotation.set(tilt, i * 0.6, i * 0.4);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.009, 8, 80),
      new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.22 })
    );
    ringGroup.add(ring);

    const nodeMat = new THREE.MeshStandardMaterial({
      color: DIVISION_COLORS[i], metalness: 0.8, roughness: 0.25,
      emissive: GOLD, emissiveIntensity: 0.08
    });
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), nodeMat);
    node.position.set(1.38, 0, 0);
    ringGroup.add(node);

    cluster.add(ringGroup);
    nodes.push(node);
    rings.push(ring);
  });

  const state = {
    active: true,
    dragging: false,
    lastX: 0,
    lastY: 0,
    yaw: 0.3,
    pitch: -0.15,
    yawTarget: 0.3,
    pitchTarget: -0.15,
    focus: -1,
    pulse: 0
  };

  function resize() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  canvas.addEventListener('pointerdown', (e) => {
    state.dragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    state.yawTarget += (e.clientX - state.lastX) * 0.008;
    state.pitchTarget = Math.max(-1, Math.min(1, state.pitchTarget + (e.clientY - state.lastY) * 0.006));
    state.lastX = e.clientX;
    state.lastY = e.clientY;
  });
  const stop = () => { state.dragging = false; };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);

  beatListeners.add(() => {
    if (state.active) state.pulse = Math.max(state.pulse, 0.55);
  });

  function tick(dt) {
    if (!state.active || canvas.offsetParent === null) return;
    const ease = 1 - Math.exp(-dt * 4);
    state.yaw += (state.yawTarget - state.yaw) * ease;
    state.pitch += (state.pitchTarget - state.pitch) * ease;
    state.pulse *= Math.exp(-dt * 4);

    if (!state.dragging && reduced) state.yawTarget += dt * 0.08;
    cluster.rotation.y = state.yaw + (reduced ? 0 : Math.sin(performance.now() * 0.00016) * 0.06);
    cluster.rotation.x = state.pitch;
    shell.rotation.y -= dt * 0.2;

    nodes.forEach((node, i) => {
      const active = i === state.focus;
      const s = active ? 1.35 + state.pulse * 0.25 : 1;
      node.scale.setScalar(s);
      node.material.emissiveIntensity = active ? 0.7 + state.pulse * 0.4 : 0.08 + state.pulse * 0.12;
      rings[i].material.opacity = active ? 0.75 : 0.22;
      if (active) node.parent.rotation.z += dt * 0.45;
    });

    renderer.render(scene, camera);
  }
  tickers.add(tick);

  return {
    focus(index) {
      state.focus = index;
      state.pulse = 1;
      state.yawTarget = -index * (Math.PI / 2) + 0.2;
      state.pitchTarget = tilts[index] * 0.4 - 0.1;
    },
    setActive(value) { state.active = value; },
    dispose() {
      tickers.delete(tick);
      observer.disconnect();
      renderer.dispose();
    }
  };
}

/* ---------- instantiate ---------- */

const heroChakkar = createChakkar(document.getElementById('chakkarCanvas'));
const orb = createOrb(document.getElementById('orbCanvas'));

/* ---------- navigation ---------- */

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

  if (updateHash && location.hash !== `#${name}`) {
    history.pushState({ view: name }, '', `#${name}`);
  }

  window.scrollTo(0, 0);
  root.style.setProperty('--scroll', '0');

  document.querySelectorAll('.view.is-active .reveal').forEach((el) => {
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  });

  heroChakkar?.setActive(name === 'home');
  orb?.setActive(name === 'about');
}

navLinks.forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    showView(link.dataset.nav);
  });
});

document.querySelectorAll('[data-nav]').forEach((el) => {
  if (el.classList.contains('nav-link')) return;
  el.addEventListener('click', (event) => {
    event.preventDefault();
    showView(el.dataset.nav);
  });
});

window.addEventListener('popstate', () => {
  showView(location.hash === '#about' ? 'about' : 'home', false);
});
window.addEventListener('hashchange', () => {
  const target = location.hash === '#about' ? 'about' : 'home';
  if (!views.find((v) => v.id === target && v.classList.contains('is-active'))) {
    showView(target, false);
  }
});

showView(location.hash === '#about' ? 'about' : 'home', false);

/* ---------- scroll parallax ---------- */

window.addEventListener('scroll', () => {
  root.style.setProperty('--scroll', String(Math.min(window.scrollY / window.innerHeight, 1.6)));
}, { passive: true });

/* ---------- divisions ---------- */

const divisionOrder = ['ers', 'cis', 'ewo', 'ooa'];

function focusDivision(code) {
  const index = divisionOrder.indexOf(code);
  if (index < 0) return;
  document.querySelectorAll('.division-row').forEach((row) => {
    row.setAttribute('aria-pressed', String(row.dataset.division === code));
  });
  orb?.focus(index);
}

document.querySelectorAll('.strip-item').forEach((item) => {
  item.addEventListener('click', () => {
    showView('about');
    focusDivision(item.dataset.division);
  });
});

document.querySelectorAll('.division-row').forEach((row) => {
  row.addEventListener('click', () => focusDivision(row.dataset.division));
});

/* ---------- membership + unlock flow ---------- */

const applyBtn = document.getElementById('applyBtn');
const modalApplyBtn = document.getElementById('modalApplyBtn');
const applyNote = document.getElementById('applyNote');
const unlockEntry = document.getElementById('unlockEntry');
const unlockEl = document.getElementById('unlock');
const confirmApplied = document.getElementById('confirmApplied');
const backToConfirm = document.getElementById('backToConfirm');
const cardUnlock = document.getElementById('cardUnlock');
const cardUnlockOverlay = document.getElementById('cardUnlockOverlay');
const pulseReadout = document.getElementById('pulseReadout');
const beatDots = [...document.querySelectorAll('#beatDots span')];

let unlockChakkar = null;
let currentStep = 'confirm';
let hits = 0;
let lastHitBeat = -1;
let lastFocused = null;

function markApplied() {
  sessionStorage.setItem('vic-applied-intent', '1');
  applyNote.hidden = false;
}

applyBtn.addEventListener('click', markApplied);
modalApplyBtn.addEventListener('click', markApplied);

function setDots(count) {
  beatDots.forEach((dot, i) => dot.classList.toggle('on', i < count));
}

function showStep(step) {
  currentStep = step;
  document.querySelectorAll('.unlock-step').forEach((el) => {
    el.hidden = el.dataset.step !== step;
  });
  unlockChakkar?.setActive(step === 'play');
  if (step === 'play') {
    hits = 0;
    lastHitBeat = -1;
    setDots(0);
    pulseReadout.textContent = 'TAP ON THE FLASH';
    pulseReadout.classList.remove('is-good');
  }
}

function openUnlock() {
  lastFocused = document.activeElement;
  unlockEl.hidden = false;
  document.body.classList.add('modal-open');

  if (!unlockChakkar) unlockChakkar = createChakkar(document.getElementById('unlockCanvas'), { idleSpin: 0.24 });

  const unlocked = sessionStorage.getItem('vic-unlocked') === '1';
  showStep(unlocked ? 'done' : 'confirm');
  document.querySelector('.unlock-close').focus();
}

function closeUnlock() {
  unlockEl.hidden = true;
  document.body.classList.remove('modal-open');
  unlockChakkar?.setActive(false);
  lastFocused?.focus?.();
}

[unlockEntry, cardUnlock, cardUnlockOverlay].forEach((btn) => btn.addEventListener('click', openUnlock));
document.querySelectorAll('[data-close-unlock]').forEach((el) => el.addEventListener('click', closeUnlock));

document.addEventListener('keydown', (event) => {
  if (unlockEl.hidden) return;
  if (event.key === 'Escape') closeUnlock();
  if (currentStep === 'play' && (event.key === ' ' || event.key === 'Enter')) {
    if (event.target.tagName !== 'BUTTON' && event.target.tagName !== 'A') {
      event.preventDefault();
      registerTap();
    }
  }
});

confirmApplied.addEventListener('click', () => {
  sessionStorage.setItem('vic-applicant-confirmed', '1');
  showStep('play');
  unlockChakkar?.pulse();
});

backToConfirm.addEventListener('click', () => showStep('confirm'));

function registerTap() {
  if (currentStep !== 'play') return;
  unlockChakkar?.pulse();
  playHit(hits);

  const now = performance.now();
  const beats = (now - beatEpoch) / BEAT_MS;
  const nearest = Math.round(beats);
  const offset = Math.abs(now - (beatEpoch + nearest * BEAT_MS));

  if (offset > 210) {
    hits = 0;
    lastHitBeat = -1;
    setDots(0);
    pulseReadout.textContent = 'OFF BEAT — AGAIN';
    pulseReadout.classList.remove('is-good');
    return;
  }
  if (nearest === lastHitBeat) return;

  lastHitBeat = nearest;
  hits += 1;
  setDots(hits);
  pulseReadout.textContent = `IN TIME — ${hits} / 4`;
  pulseReadout.classList.add('is-good');

  if (hits >= 4) completeUnlock();
}

document.getElementById('unlockCanvas').addEventListener('pointerdown', registerTap);

function completeUnlock() {
  currentStep = 'transition';
  unlockChakkar?.setCompleted(true);
  playComplete();
  pulseReadout.textContent = 'CHAKKAR ALIGNED';
  setDots(4);

  setTimeout(() => {
    sessionStorage.setItem('vic-unlocked', '1');
    unlockEntry.innerHTML = 'Already applied? <span>Community access ready</span>';
    showStep('done');
  }, reduced ? 350 : 1150);
}
