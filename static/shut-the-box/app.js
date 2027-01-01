const E = STL, S = STLSolve;
const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const $ = (id) => document.getElementById(id);

let state, dice, phase, gameScores, autoTimer;

function init() {
  state = 0;
  dice = null;
  phase = 'roll';
  gameScores = [];
  stopAuto();
  render();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- rendering ----------
function render() {
  const pegs = $('pegs');
  pegs.innerHTML = '';
  for (let p = 1; p <= E.NUM_PEGS; p++) {
    const d = document.createElement('div');
    d.className = 'peg' + (E.isDown(state, p) ? ' down' : '');
    d.id = 'peg' + p;
    d.textContent = p;
    pegs.appendChild(d);
  }
  $('die1').textContent = dice ? DICE_FACES[dice[0] - 1] : '⚀';
  $('die2').textContent = dice ? DICE_FACES[dice[1] - 1] : '⚀';
  $('upSum').textContent = E.upSum(state);
  $('rollBtn').disabled = phase !== 'roll' || !!autoTimer;
  const sb = $('gameScores');
  sb.innerHTML = '';
  for (let g = 0; g < 3; g++) {
    const cell = document.createElement('div');
    cell.className = 'gscore' + (g === gameScores.length && phase !== 'matchover' ? ' active' : '');
    cell.innerHTML = `G${g + 1}<br><b>${gameScores[g] ?? '–'}</b>`;
    sb.appendChild(cell);
  }
  if (gameScores.length === 3) {
    const t = document.createElement('div');
    t.className = 'gscore';
    t.innerHTML = `Total<br><b>${gameScores.reduce((a, b) => a + b, 0)}</b>`;
    sb.appendChild(t);
  }
  $('moves').innerHTML = '';
}

function setStatus(text, cls) {
  const el = $('status');
  el.textContent = text;
  el.className = cls || '';
}

function showMoves(moves, onPick) {
  const box = $('moves');
  box.innerHTML = '';
  for (const m of moves) {
    const b = document.createElement('button');
    b.className = 'move-btn';
    const opt = S.STRATEGIES.optimal.choose(moves, state, dice[0], dice[1]) === m;
    if (opt) b.classList.add('optimal');
    b.innerHTML = `Knock ${m.pegs.join(' + ')}<small>${m.kind === 'sum' ? 'sum peg' : 'dice pegs'}${opt ? ' · optimal' : ''}</small>`;
    b.onclick = () => onPick(m);
    box.appendChild(b);
  }
}

function flashHit(pegs) {
  for (const p of pegs) {
    const el = $('peg' + p);
    if (el) el.classList.add('hit');
  }
}

// ---------- turn flow ----------
async function doRoll() {
  if (phase !== 'roll') return;
  phase = 'rolling';
  dice = [1 + ((Math.random() * 6) | 0), 1 + ((Math.random() * 6) | 0)];
  for (const id of ['die1', 'die2']) $(id).classList.add('rolling');
  await sleep(300);
  for (const id of ['die1', 'die2']) $(id).classList.remove('rolling');
  render();

  const [a, b] = dice;
  const moves = E.legalMoves(state, a, b);
  setStatus(`Rolled ${a} + ${b} = ${a + b}`);
  if (!moves.length) return endGame();
  if (moves.length === 1) {
    showMoves(moves, applyMove);
    flashHit(moves[0].pegs);
    await sleep(autoTimer ? 350 : 550);
    if (phase === 'rolling') applyMove(moves[0]);
  } else {
    phase = 'choose';
    showMoves(moves, applyMove);
    for (const m of moves) flashHit(m.pegs);
    if (autoTimer) {
      await sleep(250);
      if (autoTimer && phase === 'choose') applyMove(S.STRATEGIES[$('autoStrategy').value].choose(moves, state, a, b, Math.random));
    }
  }
}

function applyMove(m) {
  state = E.knock(state, m.pegs);
  $('moves').innerHTML = '';
  if (state === E.ALL_DOWN) {
    render();
    setStatus('SHUT THE LID — all pegs down! Score 0.', 'win');
    return finishGame(0);
  }
  phase = 'roll';
  render();
  if (autoTimer) autoTimer = setTimeout(autoStep, 350);
}

async function endGame() {
  const score = E.upSum(state);
  setStatus(`BUST — nothing you can knock. Score: ${score}`, 'bust');
  await sleep(autoTimer ? 600 : 0);
  finishGame(score);
}

function finishGame(score) {
  gameScores.push(score);
  phase = gameScores.length === 3 ? 'matchover' : 'next';
  render();
  if (phase === 'matchover') {
    const total = gameScores.reduce((a, b) => a + b, 0);
    setStatus(`Match over — total ${total}. Reset to play again.`, 'win');
    stopAuto();
  } else {
    setStatus(`Game ${gameScores.length} done (score ${score}). Click Next game.`, phase === 'next' ? '' : '');
    const b = document.createElement('button');
    b.className = 'move-btn';
    b.textContent = 'Next game';
    b.onclick = nextGame;
    $('moves').appendChild(b);
    if (autoTimer) autoTimer = setTimeout(() => { nextGame(); }, 800);
  }
}

function nextGame() {
  state = 0;
  dice = null;
  phase = 'roll';
  render();
  setStatus(`Game ${gameScores.length + 1} — roll!`);
  if (autoTimer) autoTimer = setTimeout(autoStep, 350);
}

// ---------- autoplay ----------
function autoStep() {
  if (!autoTimer) return;
  if (phase === 'roll') doRoll();
}

function stopAuto() {
  if (autoTimer) clearTimeout(autoTimer);
  autoTimer = null;
  $('autoBtn').textContent = 'Autoplay';
}

$('autoBtn').onclick = () => {
  if (autoTimer) return stopAuto();
  $('autoBtn').textContent = 'Stop';
  if (phase === 'matchover') init();
  autoTimer = setTimeout(autoStep, 100);
};

$('rollBtn').onclick = doRoll;
$('resetBtn').onclick = init;

// ---------- strategy lab ----------
const simCache = {};
async function runSim() {
  const n = Math.max(100, parseInt($('simN').value, 10) || 20000);
  $('simBtn').disabled = true;
  await sleep(10);
  const rng = S.mulberry32(12345);
  const tbody = $('simTable').querySelector('tbody');
  tbody.innerHTML = '';
  const results = {};
  for (const key of Object.keys(S.STRATEGIES)) {
    results[key] = S.simulate(key, n, 3, rng);
    simCache[key] = results[key].gameScores;
  }
  const best = Math.min(...Object.values(results).map((r) => r.perSet.mean));
  for (const [key, r] of Object.entries(results)) {
    const tr = document.createElement('tr');
    if (r.perSet.mean === best) tr.className = 'best';
    tr.innerHTML = `<td>${S.STRATEGIES[key].name}</td><td>${r.perGame.mean.toFixed(2)}</td><td>${r.perGame.median}</td><td>${r.perGame.p90}</td><td>${(r.perGame.shutouts * 100).toFixed(1)}</td><td>${r.perSet.mean.toFixed(2)}</td><td>${r.perSet.p90}</td>`;
    tbody.appendChild(tr);
  }
  drawHist($('histStrategy').value);
  $('simBtn').disabled = false;
}

function drawHist(key) {
  const scores = simCache[key];
  const el = $('hist');
  el.innerHTML = '';
  if (!scores) return;
  const BUCKETS = 13;
  const counts = new Array(BUCKETS).fill(0);
  for (const s of scores) counts[Math.min(BUCKETS - 1, (s / 6) | 0)]++;
  const max = Math.max(...counts);
  counts.forEach((c, i) => {
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.style.height = Math.max(1, (c / max) * 100) + '%';
    bar.dataset.label = `${i * 6}–${i * 6 + 5}: ${c} games (${((c / scores.length) * 100).toFixed(1)}%)`;
    el.appendChild(bar);
  });
}

$('simBtn').onclick = runSim;
$('histStrategy').onchange = (e) => drawHist(e.target.value);
$('exactVal').textContent = S.expectedOptimal.toFixed(2);

init();
