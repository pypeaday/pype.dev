# Shut the Lid (aka Shut the Box)

12-peg, 2-dice game — the family's name is "Shut the Lid"; the classic pub game is "Shut the Box". Playable web UI + exact optimal-strategy solver + Monte Carlo simulator.

## Run

- Serve: `python3 -m http.server 8642` in this dir → http://127.0.0.1:8642 (plain script tags, no build; also works from `file://`).
- CLI sim: `node solve.js [matches] [seed]` → `node solve.js 20000 42`.

## Layout

- `engine.js` — rules engine. State = 12-bit mask (bit peg-1 set = down). `legalMoves(state, d1, d2)` returns `sum` move (knock d1+d2 peg) and/or `parts` move (knock every still-up dice peg; one peg for doubles). Exports for node (`module.exports`) and browser (`window.STL`).
- `solve.js` — DP over all 4096 states computes exact optimal expected score + policy (`V`, `policy`), heuristic strategies, `simulate()` (N matches of 3 games), seeded `mulberry32` RNG. Browser global `STLSolve`; CLI when run as main.
- `app.js` — UI state machine (roll → choose → bust/shut), manual + autoplay (strategy select), sim panel + histogram.
- `index.html`, `style.css` — felt-table UI, zero dependencies.

## Rules decision (assumed — flag if wrong)

User's description is a deterministic cascade (sum peg → dice pegs → bust), which leaves no strategy. Implemented as a **choice** when both moves are legal; the strict cascade equals the "Always sum peg" strategy. Sim shows the difference is tiny either way.

## Findings (20k matches, seed 42)

| strategy | game mean | 3-game mean |
|---|---|---|
| Optimal (exact DP) | 34.83 (exact 34.71) | 104.49 |
| Always sum peg | 34.89 | 104.67 |
| Always dice pegs | 48.96 | 146.89 |
| Random | 42.81 | 128.44 |

- **Optimal ≈ always take the sum peg**: the DP policy picks dice-pegs in only 6.5% of (state, roll) cases where both are legal, worth ~0.18 pts/game.
- Shutouts (all 12 down) happen ~0.5% of games under good play.
- Low pegs 1–6 are the risk: they only fall via dice faces after the sum peg is already down.
