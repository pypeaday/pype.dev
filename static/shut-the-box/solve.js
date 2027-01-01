// Solver + simulator for Shut the Lid.
// Exact optimal policy via DP over the 4096 peg states; Monte Carlo for
// heuristic strategies. Run: node solve.js [numSets] [seed]
(function (root) {
  const E = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.STL;
  const { NUM_PEGS, ALL_DOWN, upSum, knock, legalMoves, ROLLS } = E;

  // ---- Exact optimal policy ----
  // V[s] = expected final score from peg state s at the start of a roll.
  // Bust state contributes its up-peg sum; every move strictly adds a down
  // bit so memoized recursion is acyclic.
  const V = new Float64Array(1 << NUM_PEGS).fill(NaN);
  const policy = new Map(); // "state|a,b" -> index into legalMoves

  function solve(s) {
    if (s === ALL_DOWN) return 0;
    if (!Number.isNaN(V[s])) return V[s];
    let total = 0;
    for (const [a, b] of ROLLS) {
      const moves = legalMoves(s, a, b);
      if (!moves.length) {
        total += upSum(s);
        continue;
      }
      let best = Infinity;
      let bestIdx = 0;
      moves.forEach((m, i) => {
        const v = solve(knock(s, m.pegs));
        if (v < best) {
          best = v;
          bestIdx = i;
        }
      });
      policy.set(s + '|' + a + ',' + b, bestIdx);
      total += best;
    }
    return (V[s] = total / ROLLS.length);
  }

  const expectedOptimal = solve(0);
  const optimalMove = (moves, s, a, b) => moves[policy.get(s + '|' + a + ',' + b) ?? 0];

  // ---- Strategies ----
  const STRATEGIES = {
    optimal: { name: 'Optimal (exact)', choose: optimalMove },
    sum: { name: 'Always sum peg', choose: (m) => m.find((x) => x.kind === 'sum') || m[0] },
    parts: { name: 'Always dice pegs', choose: (m) => m.find((x) => x.kind === 'parts') || m[0] },
    random: { name: 'Random', choose: (m, s, a, b, rng) => m[(rng() * m.length) | 0] },
  };

  function playGame(choose, rng) {
    let s = 0;
    while (s !== ALL_DOWN) {
      const a = 1 + ((rng() * 6) | 0);
      const b = 1 + ((rng() * 6) | 0);
      const moves = legalMoves(s, a, b);
      if (!moves.length) return upSum(s);
      s = knock(s, choose(moves, s, a, b, rng).pegs);
    }
    return 0;
  }

  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function summarize(arr) {
    const sorted = [...arr].sort((x, y) => x - y);
    const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
    return {
      n: arr.length,
      mean: arr.reduce((a, b) => a + b, 0) / arr.length,
      p10: q(0.1),
      median: q(0.5),
      p90: q(0.9),
      shutouts: arr.filter((v) => v === 0).length / arr.length,
    };
  }

  // numSets sets of gamesPerSet games each (a "set" = the 3-game match)
  function simulate(strategyKey, numSets, gamesPerSet, rng) {
    const choose = STRATEGIES[strategyKey].choose;
    const games = [];
    const sets = [];
    for (let i = 0; i < numSets; i++) {
      let set = 0;
      for (let g = 0; g < gamesPerSet; g++) {
        const sc = playGame(choose, rng);
        games.push(sc);
        set += sc;
      }
      sets.push(set);
    }
    return { perGame: summarize(games), perSet: summarize(sets), gameScores: games };
  }

  const api = { V, policy, expectedOptimal, STRATEGIES, playGame, simulate, mulberry32, solve };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    if (require.main === module) {
      const numSets = parseInt(process.argv[2] || '20000', 10);
      const seed = parseInt(process.argv[3] || '42', 10);
      console.log(`Expected score per game under optimal play: ${expectedOptimal.toFixed(4)}\n`);
      console.log(
        ['strategy'.padEnd(20), 'game-mean', 'median', 'p10', 'p90', 'shutout%', '3game-mean', '3game-p90'].join(' ')
      );
      for (const key of Object.keys(STRATEGIES)) {
        const r = simulate(key, numSets, 3, mulberry32(seed));
        console.log(
          [
            STRATEGIES[key].name.padEnd(20),
            r.perGame.mean.toFixed(2).padStart(9),
            String(r.perGame.median).padStart(6),
            String(r.perGame.p10).padStart(4),
            String(r.perGame.p90).padStart(4),
            (r.perGame.shutouts * 100).toFixed(1).padStart(8),
            r.perSet.mean.toFixed(2).padStart(11),
            String(r.perSet.p90).padStart(10),
          ].join(' ')
        );
      }
      // How often does optimal prefer dice-pegs when both moves exist?
      let both = 0;
      let picksParts = 0;
      for (const [k, idx] of policy) {
        const [s, ab] = k.split('|');
        const [a, b] = ab.split(',').map(Number);
        const moves = legalMoves(Number(s), a, b);
        if (moves.length === 2) {
          both++;
          if (moves[idx].kind === 'parts') picksParts++;
        }
      }
      console.log(
        `\nOptimal policy: when both moves are legal, it picks dice-pegs ${picksParts}/${both} of (state,roll) cases (${((picksParts / both) * 100).toFixed(1)}%).`
      );
    }
  } else {
    root.STLSolve = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
