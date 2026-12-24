const assert = require("node:assert/strict");
const { replay, routes, hit, numbers } = Function(
  ["engine.js", "board.js"]
    .map((f, i) => require("fs").readFileSync(f, "utf8"))
    .join("\n") + "\nreturn {replay,routes,hit,numbers}",
)();
const play = (start, hits, options = {}) =>
  replay(
    {
      start,
      names: ["A", "B"],
      out: "Double",
      legs: 1,
      sets: 1,
      bust: true,
      ...options,
    },
    hits.split(" ").map((h) => ({ h })),
  );
assert.deepEqual(routes(170, 3, "Double", true), [["T20", "T20", "D25"]]);
assert.equal(routes(169, 3, "Double", true).length, 0);
assert.equal(play(170, "T20 T20 D25").winner.high, 170);
assert.equal(play(60, "T20").players[0].score, 60);
assert.equal(play(60, "T20", { out: "Master" }).winner.best, 1);
assert.equal(play(41, "D20").index, 1);
assert.equal(play(41, "S1 D20").winner.best, 2);
assert.equal(play(41, "S1 D20", { in: true }).players[0].score, 41);
assert.equal(play(40, "S20 D20").players[0].total, 0);
assert.equal(play(501, "T20 T20 T20").players[0].d, 1);
assert.equal(play(40, "D20 M M M D20", { sets: 2 }).winner.sets, 2);
for (let [i, n] of numbers.entries())
  for (let [r, m] of [
    [60, "S"],
    [103, "T"],
    [140, "S"],
    [166, "D"],
  ])
    assert.equal(
      hit(r * Math.sin((i * Math.PI) / 10), -r * Math.cos((i * Math.PI) / 10)),
      m + n,
    );
console.log("Rules and board OK");

// A reloaded save replaces its own statistics without losing other matches.
const careerFor = Function(
  "state",
  "game",
  "localStorage",
  "avg",
  require("fs").readFileSync("club.js", "utf8") + ";return career",
);
const current = play(501, "T20");
const past = play(501, "S20");
const career = careerFor(
  current,
  { id: "live" },
  {
    getItem: () =>
      JSON.stringify({ matches: { live: current.players, old: past.players } }),
  },
  (x, n) => x / n,
);
assert.equal(career("a").Darts, 2);
assert.equal(career("A")["Ø / 3"], 120);
console.log("Career OK");

// A finish opportunity is known before the dart lands, even on a miss.
const opener = play(40, "M D20", { in: true });
assert.equal(opener.winner.attempts, 2);
assert.equal(opener.winner.hits, 1);
assert.equal(
  play(21, "D5", { in: true, out: "Single" }).players[0].attempts,
  0,
);
assert.equal(play(60, "M T20", { out: "Master" }).winner.attempts, 2);
assert.equal(play(40, "M S20 D10").winner.attempts, 3);
const lateBust = play(40, "M M M M M M M M M T20", { names: ["A"] });
assert.equal(lateBust.players[0].first, 0);
const setWin = play(40, "D20 M M M D20", { sets: 2 });
assert.deepEqual(
  setWin.players.map((p) => p.matchWon),
  [true, false],
);
assert.deepEqual(
  play(40, "D20", { legs: 2 }).players.map((p) => p.matchWon),
  [null, null],
);
assert.equal(play(40, "D20", { names: ["A"] }).winner.matchWon, null);
assert.equal(play(40, "D20 M M M D20", { sets: 2 }).winner.wins, 2);
console.log("Hit, checkout and win rate inputs OK");
