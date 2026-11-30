import * as THREE from 'three';

/* ------------------------------------------------------------------
   VIC — interaction layer
   Two-view site, 3D checkers, division orb, application-first access.
------------------------------------------------------------------ */

const GOLD = 0xf3bc17;
const IVORY = 0xe9e2d2;
const OBSIDIAN = 0x141414;

const root = document.documentElement;
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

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
  if (soundOn) playTone(392, 0.08, 0.04, 'sine');
});

/* ---------- sound (only after the visitor turns it on) ---------- */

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

const sound = {
  move() { playTone(220, 0.07, 0.035, 'sine'); },
  capture() { playTone(150, 0.13, 0.055, 'triangle'); },
  win() { [261.6, 392, 523.3].forEach((f, i) => playTone(f, 0.42, 0.045, 'sine', i * 0.08)); },
  lose() { playTone(180, 0.3, 0.035, 'sine'); }
};

/* ---------- one animation loop ---------- */

const tickers = new Set();
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  tickers.forEach((fn) => fn(dt, now));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------- checkers rules ---------- */

const idx = (r, c) => r * 8 + c;
const rowOf = (i) => Math.floor(i / 8);
const colOf = (i) => i % 8;
const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const isOpponent = (piece, color) => piece !== 0 && Math.sign(piece) !== color;

function directions(piece) {
  const color = Math.sign(piece);
  if (Math.abs(piece) === 2) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  return color === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
}

// All legal sequences for one piece. Captures are mandatory at the top level.
function sequencesForPiece(board, from) {
  const results = [];
  const original = board[from];
  const color = Math.sign(original);

  function walk(currentBoard, position, path, captures) {
    const r = rowOf(position);
    const c = colOf(position);
    const piece = currentBoard[position];
    let extended = false;

    for (const [dr, dc] of directions(piece)) {
      const mr = r + dr, mc = c + dc;
      const lr = r + dr * 2, lc = c + dc * 2;
      if (!inside(lr, lc)) continue;
      const mid = idx(mr, mc), land = idx(lr, lc);
      if (!isOpponent(currentBoard[mid], color) || currentBoard[land] !== 0 || captures.includes(mid)) continue;

      extended = true;
      const nextBoard = currentBoard.slice();
      nextBoard[position] = 0;
      nextBoard[mid] = 0;
      nextBoard[land] = piece;
      walk(nextBoard, land, [...path, land], [...captures, mid]);
    }

    if (!extended) {
      const finalBoard = currentBoard.slice();
      if (Math.abs(piece) === 1 && ((piece > 0 && r === 0) || (piece < 0 && r === 7))) {
        finalBoard[position] = piece > 0 ? 2 : -2;
      }
      results.push({ from, path, captures, board: finalBoard });
    }
  }

  walk(board, from, [], []);
  return results;
}

function legalMoves(board, color) {
  const all = [];
  for (let i = 0; i < 64; i++) {
    if (Math.sign(board[i]) === color) all.push(...sequencesForPiece(board, i));
  }
  const captures = all.filter((m) => m.captures.length);
  return captures.length ? captures : all;
}

function evaluateBoard(board) {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const r = rowOf(i);
    const c = colOf(i);
    const value = Math.abs(p) === 2 ? 2.2 : 1;
    const advancement = p > 0 ? (7 - r) * 0.03 : r * 0.03;
    const edge = c === 0 || c === 7 ? 0.08 : 0;
    score += Math.sign(p) * (value + advancement + edge);
  }
  return score;
}

function searchMoves(board, color, depth, alpha, beta) {
  if (depth === 0) return evaluateBoard(board);
  const moves = legalMoves(board, color);
  if (!moves.length) return color === 1 ? -100 : 100;

  if (color === 1) {
    let best = -Infinity;
    for (const move of moves) {
      best = Math.max(best, searchMoves(move.board, -1, depth - 1, alpha, beta));
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const move of moves) {
    best = Math.min(best, searchMoves(move.board, 1, depth - 1, alpha, beta));
    beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
}

function chooseAiMove(board, level) {
  const moves = legalMoves(board, -1);
  if (!moves.length) return null;

  if (level === 'casual') {
    const ranked = moves.map((move) => ({
      move,
      score: move.captures.length * 6 + Math.random() * 4
    })).sort((a, b) => b.score - a.score);
    return Math.random() < 0.4 ? ranked[0].move : moves[Math.floor(Math.random() * moves.length)];
  }

  let bestScore = Infinity;
  let best = moves[0];
  for (const move of moves) {
    const score = searchMoves(move.board, 1, 3, -Infinity, Infinity);
    if (score < bestScore) {
      bestScore = score;
      best = move;
    }
  }
  return best;
}

/* ---------- 3D checkers game ---------- */

function createCheckersGame(canvas, panel, options = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    canvas.parentElement?.classList.add('no-webgl');
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));

  const key = new THREE.DirectionalLight(0xfff2d6, 2.4);
  key.position.set(4, 8, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(GOLD, 1.2);
  rim.position.set(-5, 3, -5);
  scene.add(rim);
  const fill = new THREE.PointLight(GOLD, 9, 24);
  fill.position.set(0, 6, 4);
  scene.add(fill);

  const boardGroup = new THREE.Group();
  scene.add(boardGroup);

  const darkSquare = new THREE.MeshStandardMaterial({ color: 0x141414, metalness: 0.25, roughness: 0.75 });
  const lightSquare = new THREE.MeshStandardMaterial({ color: 0x332d1e, metalness: 0.35, roughness: 0.62 });
  const frameMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.85, roughness: 0.3 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, metalness: 0.4, roughness: 0.8 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.34, 8.6), baseMat);
  base.position.y = -0.25;
  boardGroup.add(base);

  [[0, -4.28, 8.7, 0.08], [0, 4.28, 8.7, 0.08]].forEach(([x, z, w, d]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), frameMat);
    bar.position.set(x, -0.02, z);
    boardGroup.add(bar);
  });
  [[-4.28, 0, 0.08, 8.7], [4.28, 0, 0.08, 8.7]].forEach(([x, z, w, d]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), frameMat);
    bar.position.set(x, -0.02, z);
    boardGroup.add(bar);
  });

  const squareGeo = new THREE.BoxGeometry(0.96, 0.1, 0.96);
  const squares = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const square = new THREE.Mesh(squareGeo, (r + c) % 2 === 1 ? lightSquare : darkSquare);
      square.position.set(c - 3.5, 0, r - 3.5);
      square.userData.square = idx(r, c);
      boardGroup.add(square);
      squares.push(square);
    }
  }

  const markerGeo = new THREE.RingGeometry(0.17, 0.29, 28);
  const markerMat = new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
  const markerMeshes = [];
  const selectRing = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.46, 32),
    new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.position.y = 0.075;
  selectRing.visible = false;
  boardGroup.add(selectRing);

  const whiteMat = new THREE.MeshStandardMaterial({ color: IVORY, metalness: 0.2, roughness: 0.42 });
  const blackMat = new THREE.MeshStandardMaterial({ color: OBSIDIAN, metalness: 0.55, roughness: 0.35 });
  const capMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.9, roughness: 0.25 });

  const pieceGeo = new THREE.CylinderGeometry(0.36, 0.39, 0.18, 32);
  const capGeo = new THREE.TorusGeometry(0.25, 0.022, 8, 32);
  const crownGeo = new THREE.CylinderGeometry(0.21, 0.25, 0.07, 24);

  const state = {
    board: new Array(64).fill(0),
    meshes: new Map(),
    turn: 1,
    phase: 'idle',
    selected: -1,
    legal: [],
    level: 'casual',
    active: true,
    animations: [],
    aiTimer: 0,
    azimuth: 0,
    azimuthTarget: 0,
    polar: 0.72,
    polarTarget: 0.72,
    radius: 12.5,
    pointer: { down: false, moved: false, x: 0, y: 0, startX: 0, startY: 0 }
  };

  function makePiece(value, square) {
    const group = new THREE.Group();
    const color = value > 0 ? whiteMat : blackMat;
    const body = new THREE.Mesh(pieceGeo, color);
    group.add(body);
    const cap = new THREE.Mesh(capGeo, value > 0 ? blackMat : capMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.y = 0.095;
    group.add(cap);
    const crown = new THREE.Mesh(crownGeo, capMat);
    crown.position.y = 0.13;
    crown.visible = Math.abs(value) === 2;
    crown.userData.crown = true;
    group.add(crown);
    group.userData.square = square;
    group.userData.value = value;
    group.position.set(colOf(square) - 3.5, 0.14, rowOf(square) - 3.5);
    group.traverse((child) => { child.userData.square = square; });
    boardGroup.add(group);
    return group;
  }

  function placePiece(square, value) {
    if (!value) return;
    state.meshes.set(square, makePiece(value, square));
  }

  function clearPieces() {
    state.meshes.forEach((mesh) => boardGroup.remove(mesh));
    state.meshes.clear();
    state.animations.length = 0;
  }

  function resetBoard() {
    clearPieces();
    state.board = new Array(64).fill(0);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 !== 1) continue;
        const square = idx(r, c);
        const value = r < 3 ? -1 : r > 4 ? 1 : 0;
        state.board[square] = value;
        placePiece(square, value);
      }
    }
    state.turn = 1;
    state.selected = -1;
    state.legal = [];
    state.aiTimer = 0;
    selectRing.visible = false;
    clearMarkers();
  }

  function clearMarkers() {
    markerMeshes.forEach((mesh) => boardGroup.remove(mesh));
    markerMeshes.length = 0;
  }

  function showLegal(moves) {
    clearMarkers();
    const targets = [...new Set(moves.map((move) => move.path[0]))];
    targets.forEach((target) => {
      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.rotation.x = -Math.PI / 2;
      marker.position.set(colOf(target) - 3.5, 0.08, rowOf(target) - 3.5);
      marker.userData.target = target;
      boardGroup.add(marker);
      markerMeshes.push(marker);
    });
  }

  function animateMove(move, onDone) {
    const from = move.from;
    const mesh = state.meshes.get(from);
    state.meshes.delete(from);

    move.captures.forEach((square) => {
      const capturedMesh = state.meshes.get(square);
      state.meshes.delete(square);
      if (!capturedMesh) return;
      state.animations.push({
        mesh: capturedMesh,
        from: capturedMesh.position.clone(),
        to: capturedMesh.position.clone().add(new THREE.Vector3(0, 0.9, 0)),
        duration: 0.28,
        arc: 0,
        fade: true,
        onDone: () => boardGroup.remove(capturedMesh)
      });
    });

    const points = move.path.map((square) => new THREE.Vector3(colOf(square) - 3.5, 0.14, rowOf(square) - 3.5));
    let step = 0;

    function nextStep() {
      if (!mesh) { onDone(); return; }
      if (step >= points.length) {
        const finalSquare = move.path[move.path.length - 1];
        mesh.userData.square = finalSquare;
        mesh.traverse((child) => { child.userData.square = finalSquare; });
        state.meshes.set(finalSquare, mesh);

        const value = state.board[from];
        const finalRow = rowOf(finalSquare);
        const promoted = Math.abs(value) === 1 && ((value > 0 && finalRow === 0) || (value < 0 && finalRow === 7));
        const crown = mesh.children.find((child) => child.userData.crown);
        if (crown) crown.visible = Math.abs(value) === 2 || promoted;
        onDone();
        return;
      }
      state.animations.push({
        mesh,
        from: mesh.position.clone(),
        to: points[step].clone(),
        duration: reduced ? 0.02 : 0.34,
        arc: reduced ? 0 : 0.42,
        onDone: () => { step += 1; nextStep(); }
      });
    }
    nextStep();
  }

  function finishTurn(move) {
    state.board = move.board;
    state.selected = -1;
    state.legal = [];
    selectRing.visible = false;
    clearMarkers();

    const next = -state.turn;
    if (!legalMoves(state.board, next).length) {
      state.phase = state.turn === 1 ? 'won' : 'lost';
      renderStatus();
      if (state.turn === 1) {
        sound.win();
        options.onWin?.();
      } else {
        sound.lose();
        options.onLose?.();
      }
      return;
    }

    state.turn = next;
    renderStatus();
    if (state.turn === -1) {
      state.phase = 'ai';
      state.aiTimer = reduced ? 0.22 : 0.55;
      renderStatus();
    } else {
      state.phase = 'player';
      renderStatus();
    }
  }

  function commit(move) {
    state.phase = 'animating';
    renderStatus();
    sound.move();
    if (move.captures.length) sound.capture();
    animateMove(move, () => finishTurn(move));
  }

  /* ---------- interface ---------- */

  panel.innerHTML = `
    <div class="game-head">
      <span class="game-title">Checkers</span>
      <span class="game-turn mono" data-turn>READY</span>
    </div>
    <p class="game-copy">${options.copy || 'A quick match of 3D checkers. Tap a piece, then a lit square.'}</p>
    <div class="difficulty" role="radiogroup" aria-label="Opponent difficulty">
      <button type="button" role="radio" data-level="casual" aria-checked="true">Casual</button>
      <button type="button" role="radio" data-level="standard" aria-checked="false">Standard</button>
    </div>
    <button class="btn btn-primary game-start" type="button">Play White</button>
    <div class="game-live" data-live aria-live="polite"></div>
    <button class="text-btn game-restart" type="button" hidden>New game</button>
  `;

  const turnEl = panel.querySelector('[data-turn]');
  const liveEl = panel.querySelector('[data-live]');
  const startBtn = panel.querySelector('.game-start');
  const restartBtn = panel.querySelector('.game-restart');
  const levelBtns = [...panel.querySelectorAll('.difficulty button')];

  function renderStatus() {
    const labels = {
      idle: 'READY',
      player: 'YOUR TURN',
      ai: 'BLACK THINKING',
      animating: 'MOVING',
      won: 'YOU WON',
      lost: 'BLACK WON'
    };
    turnEl.textContent = labels[state.phase];
    panel.classList.toggle('is-playing', state.phase !== 'idle');
    panel.classList.toggle('is-over', state.phase === 'won' || state.phase === 'lost');
    restartBtn.hidden = state.phase === 'idle' || state.phase === 'ai' || state.phase === 'animating';
    liveEl.textContent = state.phase === 'player'
      ? 'Tap a piece to see its moves'
      : state.phase === 'won' ? 'Well played.'
      : state.phase === 'lost' ? 'Try again — casual is forgiving.'
      : '';
  }

  function start() {
    resetBoard();
    state.phase = 'player';
    renderStatus();
  }

  startBtn.addEventListener('click', start);
  restartBtn.addEventListener('click', start);
  levelBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.level = btn.dataset.level;
      levelBtns.forEach((other) => other.setAttribute('aria-checked', String(other === btn)));
    });
  });

  /* ---------- input ---------- */

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  function squareAt(event) {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const pickables = squares.concat([...state.meshes.values()]);
    const hits = raycaster.intersectObjects(pickables, true);
    for (const hit of hits) {
      const square = hit.object.userData.square;
      if (typeof square === 'number') return square;
    }
    return -1;
  }

  canvas.addEventListener('pointerdown', (event) => {
    state.pointer.down = true;
    state.pointer.moved = false;
    state.pointer.startX = event.clientX;
    state.pointer.startY = event.clientY;
    state.pointer.x = event.clientX;
    state.pointer.y = event.clientY;
    canvas.setPointerCapture?.(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!state.pointer.down) return;
    const dx = event.clientX - state.pointer.x;
    const dy = event.clientY - state.pointer.y;
    if (Math.abs(event.clientX - state.pointer.startX) + Math.abs(event.clientY - state.pointer.startY) > 9) {
      state.pointer.moved = true;
    }
    if (state.pointer.moved) {
      state.azimuthTarget = THREE.MathUtils.clamp(state.azimuthTarget - dx * 0.006, -0.62, 0.62);
      state.polarTarget = THREE.MathUtils.clamp(state.polarTarget + dy * 0.004, 0.36, 1.18);
    }
    state.pointer.x = event.clientX;
    state.pointer.y = event.clientY;
  });

  canvas.addEventListener('pointerup', (event) => {
    state.pointer.down = false;
    if (state.pointer.moved || !state.active) return;
    const square = squareAt(event);
    if (square < 0 || state.phase !== 'player') return;

    if (state.selected >= 0 && state.legal.some((move) => move.path[0] === square)) {
      const optionsFromSquare = state.legal.filter((move) => move.path[0] === square);
      const best = optionsFromSquare.sort((a, b) => b.captures.length - a.captures.length)[0];
      commit(best);
      return;
    }

    if (Math.sign(state.board[square]) === 1) {
      state.selected = square;
      state.legal = legalMoves(state.board, 1).filter((move) => move.from === square);
      if (state.legal.length) {
        selectRing.position.set(colOf(square) - 3.5, 0.075, rowOf(square) - 3.5);
        selectRing.visible = true;
        showLegal(state.legal);
      } else {
        selectRing.visible = false;
        clearMarkers();
      }
      renderStatus();
    } else {
      state.selected = -1;
      state.legal = [];
      selectRing.visible = false;
      clearMarkers();
      renderStatus();
    }
  });

  canvas.addEventListener('pointercancel', () => { state.pointer.down = false; });

  window.addEventListener('keydown', (event) => {
    if (!state.active) return;
    if (event.key === 'ArrowLeft') state.azimuthTarget = THREE.MathUtils.clamp(state.azimuthTarget - 0.12, -0.62, 0.62);
    if (event.key === 'ArrowRight') state.azimuthTarget = THREE.MathUtils.clamp(state.azimuthTarget + 0.12, -0.62, 0.62);
    if (event.key === 'ArrowUp') state.polarTarget = THREE.MathUtils.clamp(state.polarTarget - 0.09, 0.36, 1.18);
    if (event.key === 'ArrowDown') state.polarTarget = THREE.MathUtils.clamp(state.polarTarget + 0.09, 0.36, 1.18);
  });

  /* ---------- render ---------- */

  function resize() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const compact = w < 620;
    state.radius = compact ? 13.8 : (w / h < 0.85 ? 14.8 : 12.4);
    if (compact && !state.compacted) {
      state.polar = 0.95;
      state.polarTarget = 0.95;
      state.compacted = true;
    }
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  resetBoard();
  renderStatus();

  function tick(dt, now) {
    if (!state.active || canvas.offsetParent === null) return;

    state.azimuth += (state.azimuthTarget - state.azimuth) * (1 - Math.exp(-dt * 6));
    state.polar += (state.polarTarget - state.polar) * (1 - Math.exp(-dt * 6));
    camera.position.set(
      Math.sin(state.azimuth) * Math.cos(state.polar) * state.radius,
      Math.sin(state.polar) * state.radius,
      Math.cos(state.azimuth) * Math.cos(state.polar) * state.radius
    );
    camera.lookAt(0, 0, 0);

    for (let i = state.animations.length - 1; i >= 0; i--) {
      const anim = state.animations[i];
      anim.elapsed = (anim.elapsed || 0) + dt;
      const t = Math.min(anim.elapsed / anim.duration, 1);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      anim.mesh.position.lerpVectors(anim.from, anim.to, eased);
      anim.mesh.position.y += Math.sin(t * Math.PI) * anim.arc;
      if (anim.fade) anim.mesh.scale.setScalar(Math.max(0.01, 1 - eased));
      if (t >= 1) {
        state.animations.splice(i, 1);
        anim.onDone?.();
      }
    }

    if (state.phase === 'ai') {
      state.aiTimer -= dt;
      if (state.aiTimer <= 0) {
        const move = chooseAiMove(state.board, state.level);
        if (move) commit(move);
        else finishTurn({ board: state.board, from: 0, path: [], captures: [] });
      }
    }

    if (!reduced && state.phase === 'player' && state.selected < 0) {
      selectRing.material.opacity = 0.6 + Math.sin(now * 0.004) * 0.25;
    }

    renderer.render(scene, camera);
  }
  tickers.add(tick);

  return {
    start,
    setActive(value) { state.active = value; },
    dispose() {
      tickers.delete(tick);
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
    active: true, dragging: false, lastX: 0, lastY: 0,
    yaw: 0.3, pitch: -0.15, yawTarget: 0.3, pitchTarget: -0.15, focus: -1, pulse: 0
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
      node.scale.setScalar(active ? 1.35 + state.pulse * 0.25 : 1);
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
    dispose() { tickers.delete(tick); observer.disconnect(); renderer.dispose(); }
  };
}

/* ---------- instantiate ---------- */

const heroGame = createCheckersGame(document.getElementById('gameCanvas'), document.getElementById('heroGameUI'));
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

  if (updateHash && location.hash !== `#${name}`) history.pushState({ view: name }, '', `#${name}`);
  window.scrollTo(0, 0);
  root.style.setProperty('--scroll', '0');

  document.querySelectorAll('.view.is-active .reveal').forEach((el) => {
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  });

  heroGame?.setActive(name === 'home');
  orb?.setActive(name === 'about');
}

navLinks.forEach((link) => {
  link.addEventListener('click', (event) => { event.preventDefault(); showView(link.dataset.nav); });
});
document.querySelectorAll('[data-nav]:not(.nav-link)').forEach((el) => {
  el.addEventListener('click', (event) => { event.preventDefault(); showView(el.dataset.nav); });
});
window.addEventListener('popstate', () => showView(location.hash === '#about' ? 'about' : 'home', false));
window.addEventListener('hashchange', () => {
  const target = location.hash === '#about' ? 'about' : 'home';
  if (!views.find((v) => v.id === target && v.classList.contains('is-active'))) showView(target, false);
});
showView(location.hash === '#about' ? 'about' : 'home', false);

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
  item.addEventListener('click', () => { showView('about'); focusDivision(item.dataset.division); });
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

let unlockGame = null;
let currentStep = 'confirm';
let lastFocused = null;

function markApplied() {
  sessionStorage.setItem('vic-applied-intent', '1');
  applyNote.hidden = false;
}
applyBtn.addEventListener('click', markApplied);
modalApplyBtn.addEventListener('click', markApplied);

function showStep(step) {
  currentStep = step;
  document.querySelectorAll('.unlock-step').forEach((el) => { el.hidden = el.dataset.step !== step; });
  unlockGame?.setActive(step === 'play');
}

function openUnlock() {
  lastFocused = document.activeElement;
  unlockEl.hidden = false;
  document.body.classList.add('modal-open');
  heroGame?.setActive(false);
  if (!unlockGame) {
    unlockGame = createCheckersGame(
      document.getElementById('unlockCanvas'),
      document.getElementById('unlockGameUI'),
      {
        copy: 'Win a match against Black to open VIC community access.',
        onWin: completeUnlock
      }
    );
  }
  showStep(sessionStorage.getItem('vic-unlocked') === '1' ? 'done' : 'confirm');
  document.querySelector('.unlock-close').focus();
}

function closeUnlock() {
  unlockEl.hidden = true;
  document.body.classList.remove('modal-open');
  unlockGame?.setActive(false);
  heroGame?.setActive(document.getElementById('home').classList.contains('is-active'));
  lastFocused?.focus?.();
}

[unlockEntry, cardUnlock, cardUnlockOverlay].forEach((btn) => btn.addEventListener('click', openUnlock));
document.querySelectorAll('[data-close-unlock]').forEach((el) => el.addEventListener('click', closeUnlock));
document.addEventListener('keydown', (event) => { if (!unlockEl.hidden && event.key === 'Escape') closeUnlock(); });

confirmApplied.addEventListener('click', () => {
  sessionStorage.setItem('vic-applicant-confirmed', '1');
  showStep('play');
});
backToConfirm.addEventListener('click', () => showStep('confirm'));

function completeUnlock() {
  currentStep = 'transition';
  sound.win();
  setTimeout(() => {
    sessionStorage.setItem('vic-unlocked', '1');
    unlockEntry.innerHTML = 'Already applied? <span>Community access ready</span>';
    showStep('done');
  }, reduced ? 350 : 1200);
}
