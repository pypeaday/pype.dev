// Shut the Lid — game engine. Shared by node (sim) and browser (UI).
// State is a 12-bit mask: bit (peg-1) set = peg knocked down.
(function (root) {
  const NUM_PEGS = 12;
  const ALL_DOWN = (1 << NUM_PEGS) - 1;

  const isDown = (s, p) => (s >> (p - 1)) & 1;
  const knock = (s, pegs) => pegs.reduce((st, p) => st | (1 << (p - 1)), s);

  const upPegs = (s) => {
    const r = [];
    for (let p = 1; p <= NUM_PEGS; p++) if (!isDown(s, p)) r.push(p);
    return r;
  };
  const upSum = (s) => upPegs(s).reduce((a, b) => a + b, 0);

  // Legal moves for a roll of (d1, d2):
  //  - 'sum': knock the (d1+d2) peg, if still up
  //  - 'parts': knock every still-up peg among {d1, d2} (one peg for doubles)
  function legalMoves(s, d1, d2) {
    const moves = [];
    if (!isDown(s, d1 + d2)) moves.push({ pegs: [d1 + d2], kind: 'sum' });
    const parts = d1 === d2 ? [d1] : [d1, d2];
    const up = parts.filter((p) => !isDown(s, p));
    if (up.length) moves.push({ pegs: up, kind: 'parts' });
    return moves;
  }

  const ROLLS = [];
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) ROLLS.push([a, b]);

  const api = { NUM_PEGS, ALL_DOWN, isDown, knock, upPegs, upSum, legalMoves, ROLLS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.STL = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
