const resultDialog = $("#victory");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let stopFireworks;
function stopShow() {
  stopFireworks?.();
  stopFireworks = null;
}
resultDialog.addEventListener("close", () => {
  if (resultDialog.open) return;
  stopShow();
  stopPreview();
  resultDialog.replaceChildren();
});
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) stopShow();
});

function scoreboard() {
  const { players, winner } = state;
  if (players.length === 1)
    return (
      '<div class="soloResult">' +
      t("Training abgeschlossen", "Training complete") +
      "</div>"
    );
  const sets = c.sets > 1;
  const side = (p) =>
    '<div class="side">' +
    avatar(p.name) +
    "<span>" +
    esc(p.name) +
    "</span></div>";
  const score = (p) => (sets ? p.sets : p.wins);
  const unit = sets ? "Sets" : "Legs";
  if (players.length === 2) {
    const opponent = players.find((p) => p !== winner);
    return `<div class="duel">${side(winner)}
      <div class="finalScore"><b>${score(winner)} <span>:</span> ${score(opponent)}</b><small>${unit}</small></div>
      ${side(opponent)}</div>`;
  }
  return (
    '<div class="standings">' +
    [winner, ...players.filter((p) => p !== winner)]
      .map(
        (p) => "<div>" + side(p) + "<b>" + score(p) + " " + unit + "</b></div>",
      )
      .join("") +
    "</div>"
  );
}
function resultNumbers(p) {
  const values = [
    [t("3-Dart-Ø", "3-dart avg"), avg(3 * p.total, p.darts)],
    ["Checkout", rate(p.wins, p.attempts)],
    [t("Trefferquote", "Hit rate"), rate(p.hits, p.darts)],
    ["High Finish", p.high],
  ];
  return (
    '<div class="resultNumbers">' +
    values.map(([k, v]) => "<div><b>" + v + "</b>" + k + "</div>").join("") +
    "</div>"
  );
}
function showResult() {
  const { winner, players, history } = state;
  if (!winner) return;
  const finish = history.at(-1),
    solo = players.length === 1;
  dialog.close();
  clearNotice();
  const title = solo ? t("schafft’s!", "did it!") : t("gewinnt!", "wins!");
  const name = esc(winner.name);
  const long = winner.name.length > 9;
  resultDialog.innerHTML = `
    <canvas id="sky" aria-hidden="true"></canvas>
    <div class="resultContent">
      <button data-a="dismiss" class="dismiss" aria-label="${t("Schließen", "Close")}">${icon("miss")}</button>
      <img class="trophy" alt="" src="trophy.svg">
      <div class="eventLabel">${c.start} · ${c.out} Out</div>
      <h2 id="winnerTitle" class="${long ? "long" : ""}"><span>${name}</span> <b>${title}</b></h2>
      ${scoreboard()}
      <div class="recap">
        <div class="winningVisit"><strong>${icon("target")}${finish.sum} Finish</strong>
          <div>${finish.turn.map((x) => "<b>" + label(x.h) + "</b>").join(icon("arrow"))}</div>
        </div>
        ${resultNumbers(winner)}
      </div>
      <div class="resultButtons">
        ${btn("rematch", solo ? t("Nochmal", "Play again") : t("Revanche", "Rematch"), "repeat", "primary")}
        ${btn("resultStats", t("Statistik", "Stats"), "chart")}
        ${btn("home", "Home", "home")}
      </div>
    </div>`;
  resultDialog.showModal();
  resultDialog.scrollTop = 0;
  stopShow();
  if (prefs.fireworks !== false && !reducedMotion.matches)
    stopFireworks = fireworks($("#sky"));
}
function rematch() {
  if (!state.winner) return;
  resultDialog.close();
  archive();
  game = { c: structuredClone(c), events: [] };
  home = false;
  remember();
  factor = "S";
  $("#pad").innerHTML = keypad();
  zoom(1);
  window.scrollTo(0, 0);
}
function rateMeter(label, part, total) {
  return `<div class="rate"><div><strong>${label}</strong><small>${part} / ${total}</small><b>${rate(part, total)}</b></div>
  <div class="track"><div style="width:${total ? (100 * part) / total : 0}%"></div></div></div>`;
}
function matchRates(p) {
  const closed = state.leg - Number(!state.winner);
  return `<div class="rates" style="--color:${person(p.name).color}">
    ${rateMeter(t("Trefferquote", "Hit rate"), p.hits, p.darts)}
    ${rateMeter("Checkout", p.wins, p.attempts)}
    ${state.players.length > 1 ? rateMeter(t("Leg-Siege", "Legs won"), p.wins, closed) : ""}
  </div>`;
}
function careerRates(name) {
  const matches = profileRows(name).filter(
    (p) => typeof p.matchWon === "boolean",
  );
  return (
    '<div class="rates" style="--color:' +
    person(name).color +
    '">' +
    rateMeter(
      t("Siegquote", "Win rate"),
      matches.filter((p) => p.matchWon).length,
      matches.length,
    ) +
    "<small>" +
    t(
      "Abgeschlossene Matches gegen andere Spieler",
      "Completed matches against other players",
    ) +
    "</small></div>"
  );
}
function clearNotice() {
  clearTimeout(timer);
  $("#toast").replaceChildren();
  $("#toast").className = "";
}
function feedback(visit, previous) {
  clearNotice();
  const win = state.winner;
  const event = win
    ? "win"
    : visit.win
      ? "leg"
      : visit.bust
        ? "bust"
        : visit.sum === 180 && visit.done
          ? "max"
          : "throw";
  playCue(event);
  if (prefs.vibrate)
    navigator.vibrate?.(win ? [60, 60, 130] : visit.bust ? [50, 50, 50] : 35);
  if (win) {
    showResult();
    return;
  }
  if (visit.done) {
    const name = state.players[visit.index].name;
    const next = state.players[state.index].name;
    const title = visit.bust
      ? "Bust!"
      : visit.win
        ? state.set !== visit.set
          ? t("Set gewonnen", "Set won")
          : t("Leg gewonnen", "Leg won")
        : visit.sum === 180
          ? "180!"
          : String(visit.sum);
    const toast = $("#toast");
    toast.className = "visitResult " + event;
    toast.innerHTML = `<strong>${visit.win ? icon("cup") : visit.bust ? icon("miss") : icon("dart")}${title}</strong>
      <span>${esc(name)}${visit.win ? " · " + visit.sum + " Finish" : ""}</span>
      ${state.players.length > 1 ? icon("arrow") + "<b>" + esc(next) + "</b>" : ""}`;
    timer = setTimeout(clearNotice, visit.win ? 3200 : 2100);
  }
  if (home || reducedMotion.matches) return;
  const cards = document.querySelectorAll(".cards article");
  const card = cards[visit.index];
  if (!visit.done && visit.turn.at(-1).h !== "M" && !$("#surface").hidden) {
    const pin = $("#pins img:last-child");
    const ring = document.createElement("span");
    ring.className = "impact";
    ring.style.left = pin.style.left;
    ring.style.top = pin.style.top;
    $("#pins").append(ring);
    ring.onanimationend = () => ring.remove();
  }
  if (visit.bust) {
    card.animate(
      [0, -4, 4, -3, 3, 0].map((x) => ({
        transform: "translateX(" + x + "px)",
      })),
      { duration: 270 },
    );
  } else if (!visit.win) {
    const remaining = card.querySelector(".remaining");
    remaining.animate(
      [
        {
          transform:
            "scaleX(" + previous.players[visit.index].score / c.start + ")",
        },
        { transform: remaining.style.transform },
      ],
      { duration: 340, easing: "ease-out" },
    );
    card.querySelector(".score").animate(
      [
        { opacity: 0.6, transform: "translateY(5px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 185 },
    );
  }
  if (visit.done && state.players.length > 1) {
    cards[state.index].animate(
      [{ filter: "brightness(1.45)" }, { filter: "brightness(1)" }],
      { duration: 510 },
    );
  }
}
