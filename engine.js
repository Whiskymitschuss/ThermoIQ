const numbers = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
];
const fields = [
  ...["T", "D", "S"].flatMap((m) =>
    Array.from({ length: 20 }, (_, i) => m + (20 - i)),
  ),
  "D25",
  "S25",
];
const mult = (h) => ({ T: 3, D: 2, S: 1 })[h[0]] || 0,
  points = (h) => mult(h) * Number(h.slice(1));
const ends = (h, out) =>
  out === "Single" ||
  h.startsWith("D") ||
  (out === "Master" && h.startsWith("T"));
function routes(n, k, out, open) {
  let paths = [];
  function walk(left, path) {
    if (left > 60 * (k - path.length)) return;
    for (let h of fields) {
      if (!open && !path.length && mult(h) !== 2) continue;
      let rest = left - points(h);
      if (!rest && ends(h, out)) paths.push([...path, h]);
      if (rest > 0 && path.length + 1 < k) walk(rest, [...path, h]);
    }
  }
  if (n > 0) walk(n, []);
  return paths.sort(
    (a, b) =>
      a.length - b.length ||
      Number(mult(b.at(-1)) === 2) - Number(mult(a.at(-1)) === 2),
  );
}
// Opportunities are counted before throwing, independent of the hit.
function canFinish(p, out) {
  return (
    p.score <= 60 &&
    fields.some(
      (h) => points(h) === p.score && (p.open || mult(h) === 2) && ends(h, out),
    )
  );
}
function rate(part, total) {
  return total ? Math.round((part * 1000) / total) / 10 + "%" : "—";
}
function replay(c, events) {
  let players = c.names.map((name) => ({
    name,
    legs: 0,
    sets: 0,
    total: 0,
    darts: 0,
    first: 0,
    fcount: 0,
    wins: 0,
    attempts: 0,
    hits: 0,
    matchWon: null,
    high: 0,
    best: 0,
    a: 0,
    b: 0,
    d: 0,
  }));
  let leg = 1,
    set = 1,
    index = 0,
    turn = [],
    history = [],
    winner = null,
    base,
    wasOpen;
  function reset() {
    players.forEach((p) =>
      Object.assign(p, { score: c.start, open: !c.in, count: 0 }),
    );
    index = (leg - 1) % players.length;
  }
  reset();
  for (let [i, e] of events.entries()) {
    if (winner) break;
    let p = players[index],
      h = e.h;
    if (!turn.length) {
      base = p.score;
      wasOpen = p.open;
    }
    if (canFinish(p, c.out)) p.attempts++;
    if (h !== "M") p.hits++;
    if (mult(h) === 2) p.open = true;
    let value = p.open ? points(h) : 0,
      rest = p.score - value;
    let win = rest === 0 && ends(h, c.out) && value > 0;
    let bust =
      rest < 0 || (rest === 1 && c.out !== "Single") || (rest === 0 && !win);
    turn.push({ ...e, i, value });
    p.count++;
    p.darts++;
    if (p.count <= 9) p.fcount++;
    if (!bust) p.score = rest;
    else if (c.bust) {
      p.score = base;
      p.open = wasOpen;
    }
    let sum = base - p.score,
      done = win || bust || turn.length === 3;
    if (done || i === events.length - 1) {
      history.push({
        leg,
        set,
        index,
        turn,
        sum,
        bust,
        win,
        left: p.score,
        done,
      });
      p.total += sum;
      // A late bust can only cancel points from the same visit.
      let firstCount = Math.max(0, 9 - p.count + turn.length);
      if (!bust || !c.bust) {
        p.first += turn
          .slice(0, Math.min(firstCount, turn.length - Number(bust)))
          .reduce((s, t) => s + t.value, 0);
      }
      if (done) {
        if (sum >= 100) p.a++;
        if (sum >= 140) p.b++;
        if (sum === 180) p.d++;
        if (win) {
          p.wins++;
          p.high = Math.max(p.high, sum);
          p.best = Math.min(p.best || Infinity, p.count);
          if (++p.legs === c.legs) {
            if (++p.sets === c.sets) winner = p;
            else {
              set++;
              players.forEach((x) => (x.legs = 0));
            }
          }
          if (!winner) {
            leg++;
            reset();
          }
        } else index = (index + 1) % players.length;
        turn = [];
      }
    }
  }
  if (winner && players.length > 1) {
    for (const player of players) player.matchWon = player === winner;
  }
  return { players, leg, set, index, turn, history, winner };
}
