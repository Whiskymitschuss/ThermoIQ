const icons = {
  repeat: "M4 10V4m0 6h6M4 10a8 8 0 1 1 2 8",
  go: "M6 3l14 9-14 9Z",
  check: "M4 13l5 5L21 6",
  home: "M3 10l9-7 9 7v11h-7v-7h-4v7H3z",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  target:
    "M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12L22 2M17 7V3L20 1V4H23L21 7Z",
  chart: "M5 20V11M12 20V4M19 20V8",
  clock: "M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l4 2",
  gear: "M10 2h4l1 3 3-1 2 3-1 3 3 1v3l-3 1 1 3-3 2-3-1-1 3h-3l-1-3-3 1-2-3 1-3-3-1v-3l3-1-1-3 3-2 2 1z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  undo: "M9 5l-6 6 6 6M3 11h11q7 0 7 8",
  miss: "M6 6l12 12M6 18L18 6",
  grid: "M4 4h16v16H4zM9 4v16M15 4v16M4 10h16M4 15h16",
  arrow: "M9 6l6 6-6 6",
  dart: "M3 21L19 5M14 10V6l5-4v4h4l-5 4Z M6 18l6-6",
  cup: "M7 3h10v7a5 5 0 0 1-10 0zM7 5H3q0 7 4 7M17 5h4q0 7-4 7M12 15v5M7 21h10",
  expand: "M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6",
};
const icon = (k) =>
  k ? `<svg viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>` : "";
const btn = (a, t = "", ic = "", cl = "") =>
  `<button data-a="${a}" class="${cl}" aria-label="${t || a}">${icon(ic)}${t}</button>`;
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const read = (k) => JSON.parse(localStorage.getItem("dl" + k) || "null");
function store(k, v) {
  try {
    localStorage.setItem("dl" + k, JSON.stringify(v));
  } catch {
    notice("Storage full!");
  }
}
let prefs = read("prefs") || { theme: 0, en: false, size: 16 },
  game = read("game") || {
    c: {
      names: ["Alex", "Sam"],
      start: 501,
      in: false,
      out: "Double",
      legs: 3,
      sets: 1,
      bust: true,
    },
    events: [],
  };
let state,
  c,
  edit = -1,
  draft,
  factor = "S",
  scale = 1,
  timer,
  paths;
const t = (de, en) => (prefs.en ? en : de),
  label = (h) =>
    h === "M" ? "Miss" : h === "D25" ? "Bull" : h === "S25" ? "25" : h;
const dialog = $("dialog"),
  avg = (s, n) => (s / (n || 1)).toFixed(1);
function notice(msg) {
  clearNotice();
  $("#toast").textContent = msg;
  timer = setTimeout(() => ($("#toast").textContent = ""), 2900);
}
function modal(title, html) {
  stopPreview();
  dialog.innerHTML =
    '<div class="row"><h2>' +
    title +
    "</h2>" +
    btn("close", "", "miss") +
    "</div>" +
    html;
  dialog.showModal();
  dialog.scrollTop = 0;
}
function render() {
  c = game.c;
  state = replay(c, game.events);
  let { players, leg, set, index, turn, history, winner } = state,
    p = players[index],
    last = history.at(-1);
  document.documentElement.lang = prefs.en ? "en" : "de";
  document.body.dataset.theme = prefs.theme;
  document.documentElement.style.fontSize = prefs.size + "px";
  $("#logo").innerHTML = icon("target") + "DART<span>LINE</span>";
  $("nav").innerHTML =
    btn("home", "Home", "home", home ? "selected" : "") +
    btn("play", t("Spiel", "Game"), "target", home ? "" : "selected") +
    btn("history", t("Verlauf", "History"), "clock") +
    btn("stats", t("Statistik", "Stats"), "chart");
  $("#actions").innerHTML =
    (home
      ? btn("profiles", t("Profile", "Profiles"), "user")
      : btn("full", "", "expand")) + btn("prefs", "", "gear");
  $("#actions [data-a=prefs]").ariaLabel = t("Einstellungen", "Settings");
  if (!home)
    $("#actions [data-a=full]").ariaLabel = t("Vollbild", "Fullscreen");
  lobby();
  if (home) return;
  $("#mode").innerHTML =
    "<b>" +
    c.start +
    "</b> " +
    (players.length === 1 ? "Training · " : "") +
    (c.in ? "Double" : "Single") +
    " In <em>·</em> " +
    c.out +
    " Out";
  $("#format").innerHTML =
    "Set <b>" + set + "</b> <em>│</em> Leg <b>" + leg + "</b>";
  $("#switch").innerHTML =
    btn(
      "board",
      t("Scheibe", "Board"),
      "target",
      $("#pad").hidden ? "active" : "",
    ) +
    btn(
      "keys",
      t("Tastatur", "Keypad"),
      "grid",
      $("#pad").hidden ? "" : "active",
    );
  $("#zoom").innerHTML =
    btn("minus", "", "minus") +
    "<small>" +
    scale +
    "×</small>" +
    btn("plus", "", "plus") +
    btn("reset", "", "expand");
  if (winner) turn = last.turn;
  $("#pad").inert = !!winner;
  $("#pins").innerHTML = turn.map(pin).join("");
  paths = routes(p.score, 3, c.out, p.open);
  let route = paths[0],
    sum = turn.length ? last.sum : 0;
  $("aside").innerHTML = `<div class="cards">${players
    .map(
      (
        x,
        j,
      ) => `<article class="${j === index ? "current" : ""}" style="--color:${person(x.name).color}">
 <div class="row"><strong>${avatar(x.name)}<span>${esc(x.name)}</span></strong>${j === index ? '<small class="live">● ' + (winner ? t("Sieg", "Win") : t("Am Zug", "Up")) + "</small>" : ""}</div>
 <div class="score">${x.score}</div>
 <div class="remaining" style="transform:scaleX(${x.score / c.start})"></div>
 <div class="row"><span>Legs <b>${x.legs}</b>　Sets <b>${x.sets}</b></span><span>Ø <b>${avg(x.total * 3, x.darts)}</b></span></div></article>`,
    )
    .join("")}</div>
 <section class="visit"><div class="row"><h3>${icon("dart")}${winner ? "Finish" : t("Aufnahme", "Visit") + " " + (history.filter((x) => x.leg === leg && x.index === index && x.done).length + 1)}</h3><span>${t("Summe", "Total")} <b class="accent">${sum}</b></span></div>
 <div class="slots">${[0, 1, 2].map((i) => (turn[i] ? btn("edit:" + turn[i].i, label(turn[i].h) + " · " + turn[i].value, "", "filled") : '<div class="' + (!winner && turn.length === i ? "next" : "") + '">' + icon("dart") + " " + (i + 1) + "</div>")).join("")}</div>
 <div class="buttons">${btn("undo", t("Rückgängig", "Undo"), "undo") + (winner ? btn("result", t("Ergebnis", "Result"), "cup", "primary") : btn("hit:M", t("Fehlwurf", "Miss"), "miss"))}</div></section>
 <section class="finish"><div class="row"><h3>${icon("target")}Checkout</h3>${btn("routes", t("Alle Wege", "All routes"), "arrow")}</div>
 <div class="advice">${winner ? esc(winner.name) + t(" gewinnt!", " wins!") : route ? route.map((h) => "<b>" + label(h) + "</b>").join(" → ") + (route.length > 3 - turn.length ? t(" · nächste Runde", " · next visit") : "") : t("Noch ", "") + p.score + t(" Punkte bis 0", " points left") + (!p.open ? " · Double In" : "")}</div></section>
 <div class="foot">${btn("history", last ? t("Zuletzt", "Last") + " · " + last.turn.map((x) => label(x.h)).join("  ") + " = " + last.sum : t("Noch keine Würfe", "No darts yet"), "clock")}${btn("save", t("Speichern", "Save"))}</div>`;
  $('[data-a="undo"]').disabled = !game.events.length;

  $(".finish").classList.toggle("ready", !!route || !!winner);
  if (!route) $('[data-a="routes"]').hidden = true;
  $("#zoom [data-a=minus]").disabled = scale === 1;
  $("#zoom [data-a=plus]").disabled = scale === 4;
  $(".current").parentNode.scrollLeft =
    $(".current").offsetLeft - $(".cards").offsetLeft;
}
function keypad() {
  return (
    '<div class="buttons">' +
    ["S", "D", "T"]
      .map((m) =>
        btn(
          "factor:" + m,
          { S: "Single", D: "Double", T: "Triple" }[m],
          "",
          factor === m ? "primary" : "",
        ),
      )
      .join("") +
    '</div><div class="keys">' +
    Array.from({ length: 20 }, (_, i) =>
      btn("hit:" + factor + (i + 1), i + 1),
    ).join("") +
    '</div><div class="buttons">' +
    btn("hit:M", "Miss") +
    btn("hit:S25", "25") +
    btn("hit:D25", "Bull") +
    "</div>"
  );
}
function update() {
  store("game", game);
  render();
}
function throwDart(e) {
  const previous = state,
    correcting = edit >= 0;
  if (edit >= 0) {
    let copy = game.events.slice();
    copy[edit] = e;
    let next = replay(c, copy);
    let changed = state.history.some(
      (v, i) =>
        v.turn.length !== next.history[i]?.turn.length ||
        v.win !== next.history[i]?.win,
    );
    if (
      changed &&
      edit < copy.length - 1 &&
      !confirm(
        t(
          "Wechsel verändert. Spätere Würfe entfernen?",
          "Turn changed. Remove later darts?",
        ),
      )
    )
      return;
    game.events = changed ? copy.slice(0, edit + 1) : copy;
    dialog.close();
    edit = -1;
  } else {
    if (state.winner) return;
    game.events.push(e);
  }
  factor = "S";
  $("#pad").innerHTML = keypad();
  update();
  if (correcting) {
    clearNotice();
    if (state.winner) showResult();
    else notice(t("Wurf korrigiert", "Dart corrected"));
    return;
  }
  feedback(state.history.at(-1), previous);
}
function historyView() {
  modal(
    t("Verlauf", "History"),
    state.history
      .slice()
      .reverse()
      .map(
        (v) =>
          `<p>Set ${v.set} · Leg ${v.leg} · ${esc(c.names[v.index])}</p><div class="buttons">${v.turn.map((x) => btn("edit:" + x.i, label(x.h))).join("")}<b>${v.bust ? "Bust " : ""}${v.sum} → ${v.left}</b></div>`,
      )
      .join("") || "—",
  );
}
function stats() {
  modal(
    state.winner
      ? t("Matchstatistik", "Match stats")
      : t("Statistik", "Statistics"),
    (state.winner
      ? '<div class="linkResult">' +
        btn("result", t("Ergebnis", "Result"), "cup") +
        "</div>"
      : "") +
      state.players
        .map(
          (p) =>
            `<h3 class="statsName">${avatar(p.name)}${esc(p.name)}</h3>${matchRates(p)}<div class="metrics">${Object.entries(
              {
                Darts: p.darts,
                "Ø / 3": avg(p.total * 3, p.darts),
                "Ø / Dart": avg(p.total, p.darts),
                "First 9": avg(p.first * 3, p.fcount),
                Sets: p.sets,
                Legs: p.wins,
                "100+": p.a,
                "140+": p.b,
                180: p.d,
                "High Finish": p.high,
                "Best Leg": p.best || "—",
              },
            )
              .map(([k, v]) => "<div>" + k + "<h3>" + v + "</h3></div>")
              .join("")}</div>`,
        )
        .join("") +
      "<p>" +
      t(
        "Treffer zählen alle Würfe im Punktebereich. Die Checkout-Quote zeigt gewonnene Legs pro möglichem Ein-Dart-Finish.",
        "Hits include all darts in a scoring field. Checkout is legs won per possible one-dart finish.",
      ) +
      '</p><div class="buttons">' +
      btn("csv", "CSV") +
      btn("pdf", "PDF") +
      btn("clear", t("Zurücksetzen", "Reset")) +
      '</div><div id="print"></div>',
  );
}
function rows() {
  return [
    ["Set", "Leg", "Player", "Dart", "Field", "Visit", "Bust", "Left"],
    ...state.history.flatMap((v) =>
      v.turn.map((x, i) => [
        v.set,
        v.leg,
        c.names[v.index],
        i + 1,
        label(x.h),
        v.sum,
        v.bust,
        v.left,
      ]),
    ),
  ];
}
function csv() {
  const data =
    "\ufeff" +
    rows()
      .map((row) =>
        row
          .map(
            (x) =>
              '"' +
              String(x)
                .replace(/^[=+@-]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(";"),
      )
      .join("\n");
  if (window.DartlineAndroid) {
    window.DartlineAndroid.saveCsv(data);
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([data], { type: "text/csv" }));
  link.download = "dartline.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
const check = (k, title, o) =>
  `<label>${title}<input type="checkbox" id="${k}" ${o[k] ? "checked" : ""}></label>`;
function setup() {
  modal(
    t("Neues Spiel", "New game"),
    `
 <div class="buttons presets">${[301, 501, 701].map((n) => btn("start:" + n, n)).join("")}${btn("solo", "Training")}</div>
 <details class="rulesPanel"><summary id="summary"></summary> <label>${t("Startpunkte", "Start")}<input id="start" type="number" min="2" max="9999" value="${draft.start}"></label>
 ${check("in", "Double In", draft)}
 <label>Out<select id="out">${["Single", "Double", "Master"].map((o) => "<option " + (draft.out === o ? "selected" : "") + ">" + o + "</option>").join("")}</select></label>
 ${check("bust", t("Bust setzt Aufnahme zurück", "Bust resets entire visit"), draft)}
 ${["legs", "sets"].map((k) => "<label>" + k.toUpperCase() + " · " + t("zum Sieg", "to win") + '<input type="number" min="1" max="99" id="' + k + '" value="' + draft[k] + '"></label>').join("")}
 </details><h3>${t("Spieler", "Players")}</h3><div id="pick"></div><datalist id="roster">${club.people.map((p) => '<option value="' + esc(p.name) + '"></option>').join("")}</datalist><div id="names"></div><p id="duplicate"></p>
 <div class="buttons">${btn("add", t("Spieler", "Player"), "plus") + btn("begin", t("Starten", "Start"), "", "primary")}</div>
 ${read("saved") ? btn("load", t("Spielstand laden", "Resume saved game"), "clock") : ""}`,
  );
  names();
  $(".rulesPanel").oninput = highlight;
  highlight();
}
function highlight() {
  $("#summary").textContent =
    $("#start").value +
    " · " +
    ($("#in").checked ? "Double" : "Single") +
    " In · " +
    $("#out").value +
    " Out · " +
    $("#legs").value +
    " L / " +
    $("#sets").value +
    " S";

  document
    .querySelectorAll('[data-a^="start:"]')
    .forEach((el) =>
      el.classList.toggle("primary", el.textContent === $("#start").value),
    );
}
function names() {
  $("#pick").innerHTML = club.people
    .map(
      ({ name }, i) =>
        '<button data-a="pick:' +
        i +
        '" aria-pressed="' +
        draft.names.some((n) => key(n) === key(name)) +
        '">' +
        avatar(name) +
        esc(name) +
        "</button>",
    )
    .join("");

  $("#duplicate").textContent = "";
  $("#names").innerHTML = draft.names
    .map(
      (n, i) =>
        `<div class="buttons"><input list="roster" maxlength="18" value="${esc(n)}">${btn("up:" + i, "↑") + btn("del:" + i, "", "miss")}</div>`,
    )
    .join("");
}
function settings() {
  modal(
    t("Einstellungen", "Settings"),
    `
 <label>Language<select id="lang"><option>Deutsch</option><option ${prefs.en ? "selected" : ""}>English</option></select></label>
 <label>Design<select id="theme">${["Dark", "Purple / Blue", "Pub", "Neon"].map((x, i) => "<option " + (prefs.theme === i ? "selected" : "") + ">" + x + "</option>").join("")}</select></label>
 <label>${t("Schriftgröße", "Font size")}<input type="range" min="14" max="21" id="size" value="${prefs.size}"></label>
 ${check("alt", t("Neon-Scheibe", "Neon board"), prefs) + check("vibrate", "Vibration", prefs) + check("fireworks", t("Feuerwerk", "Fireworks"), { fireworks: prefs.fireworks !== false }) + check("sound", "Sound", prefs)}
 <div id="audioPanel"></div>
 <div class="buttons">${btn("new", t("Spieler & Regeln", "Players & rules")) + btn("apply", "OK", "", "primary")}</div>`,
  );
  setupSounds();
}
function showRoutes() {
  let p = state.players[state.index];
  modal(
    "Checkout · " + p.score,
    [1, 2, 3]
      .map((n) => {
        let list = paths.filter((a) => a.length === n);
        return (
          "<details " +
          (paths[0]?.length === n ? "open" : "") +
          "><summary>" +
          n +
          " Dart" +
          (n > 1 ? "s" : "") +
          " (" +
          list.length +
          ")</summary>" +
          list.map((a) => "<p>" + a.map(label).join(" → ") + "</p>").join("") +
          "</details>"
        );
      })
      .join(""),
  );
}
function zoom(n) {
  scale = Math.max(1, Math.min(4, n));
  canvas.style.touchAction = scale === 1 ? "none" : "manipulation";
  $("#disc").style.width = scale * 100 + "%";
  for (let key of ["Width", "Height"])
    $("#surface")[key === "Width" ? "scrollLeft" : "scrollTop"] =
      ($("#surface")["scroll" + key] - $("#surface")["client" + key]) / 2;
  render();
}
const lens = $("#lens");
const glass = lens.querySelector("canvas");
let pointer = null;
function aim(e) {
  const b = canvas.getBoundingClientRect();
  const x = ((e.clientX - b.left) / b.width - 0.5) * 409.6;
  const y = ((e.clientY - b.top) / b.height - 0.5) * 409.6;
  const h = hit(x, y);
  const valid = Math.hypot(x, y) <= 204.8;
  const ctx = glass.getContext("2d");
  ctx.clearRect(0, 0, 240, 240);
  ctx.drawImage(
    canvas,
    2048 + x * 10 - 175,
    2048 + y * 10 - 175,
    350,
    350,
    0,
    0,
    240,
    240,
  );
  lens.querySelector("output").textContent = valid
    ? label(h) + " · " + points(h)
    : t("Abbrechen", "Cancel");
  lens.style.left = Math.max(66, Math.min(innerWidth - 66, e.clientX)) + "px";
  lens.style.top = (e.clientY > 180 ? e.clientY - 172 : e.clientY + 48) + "px";
  lens.hidden = false;
  return valid ? { x, y, h } : null;
}
function stopAim() {
  pointer = null;
  lens.hidden = true;
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || state.winner || pointer !== null)
    return;
  pointer = e.pointerId;
  canvas.setPointerCapture(pointer);
  aim(e);
};
canvas.onpointermove = (e) => {
  if (pointer === e.pointerId) aim(e);
};
canvas.onpointerup = (e) => {
  if (pointer !== e.pointerId) return;
  const dart = aim(e);
  stopAim();
  if (dart) throwDart(dart);
};
canvas.onlostpointercapture = canvas.onpointercancel = stopAim;
canvas.oncontextmenu = (e) => e.preventDefault();
window.addEventListener("blur", stopAim);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") stopAim();
});
dialog.onclose = stopPreview;
dialog.oncancel = () => {
  edit = -1;
  factor = "S";
};
document.onclick = (e) => {
  let action = e.target.closest("button")?.dataset.a;
  if (!action) return;
  let [a, v] = action.split(":"),
    i = +v;
  if (dialog.open && $("#names"))
    draft.names = Array.from(
      document.querySelectorAll("#names input"),
      (el, j) => el.value.trim() || "P" + (j + 1),
    );
  switch (a) {
    case "result":
      showResult();
      break;
    case "rematch":
      rematch();
      break;
    case "dismiss":
      resultDialog.close();
      break;
    case "resultStats":
      resultDialog.close();
      stats();
      break;
    case "close":
      edit = -1;
      factor = "S";
      dialog.close();
      break;
    case "home":
      resultDialog.close();
      switchScreen(true);
      break;
    case "play":
      switchScreen(false);
      break;
    case "profiles":
      modal(
        t("Spielerprofile", "Player profiles"),
        '<div class="listing">' +
          club.people
            .map(
              ({ name }, i) =>
                '<button data-a="profile:' +
                i +
                '">' +
                avatar(name) +
                esc(name) +
                icon("arrow") +
                "</button>",
            )
            .join("") +
          btn(
            "profile",
            t("Profil erstellen", "Add profile"),
            "plus",
            "primary",
          ) +
          "</div>",
      );
      break;
    case "profile":
      profile(i);
      break;
    case "storeProfile":
      saveProfile(i);
      break;
    case "train":
      draft = structuredClone(c);
      draft.names.length = 1;
      setup();
      break;
    case "full":
      if (document.body.classList.toggle("focus")) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else if (document.fullscreenElement) document.exitFullscreen();
      break;
    case "new":
      draft = structuredClone(c);
      setup();
      break;
    case "start":
      $("#start").value = v;
      highlight();
      break;
    case "pick": {
      const n = club.people[i].name;
      const pos = draft.names.findIndex((x) => key(x) === key(n));
      if (pos === -1) draft.names.push(n);
      else draft.names.splice(pos, 1);
      names();
      break;
    }
    case "solo":
      draft.names = [draft.names[0] || club.people[0].name];
      names();
      break;
    case "up":
      if (i) draft.names.splice(i - 1, 0, ...draft.names.splice(i, 1));
      names();
      break;
    case "del":
      if (draft.names.length > 1) draft.names.splice(i, 1);
      names();
      break;
    case "add":
      draft.names.push("P" + (draft.names.length + 1));
      names();
      break;
    case "begin":
      if (!draft.names.length) {
        $("#duplicate").textContent = t("Spieler auswählen", "Select a player");
        return;
      }
      for (let k of ["legs", "sets", "start"]) {
        let el = $("#" + k);
        el.required = true;
        if (!el.checkValidity()) $(".rulesPanel").open = true;
        if (!el.reportValidity()) return;
        draft[k] = +el.value;
      }
      draft.out = $("#out").value;
      draft.in = $("#in").checked;
      draft.bust = $("#bust").checked;
      if (
        game.events.length &&
        !state.winner &&
        !confirm(t("Aktuelles Spiel ersetzen?", "Replace current game?"))
      )
        return;
      if (new Set(draft.names.map(key)).size !== draft.names.length) {
        $("#duplicate").textContent = t(
          "Jeder Spieler braucht einen eigenen Namen.",
          "Use unique names.",
        );
        return;
      }
      clearNotice();
      archive();
      game = { c: draft, events: [] };
      remember();
      home = false;
      window.scrollTo(0, 0);
      dialog.close();
      update();
      break;
    case "save":
      store("saved", game);
      notice(t("Gespeichert", "Saved"));
      break;
    case "load":
      clearNotice();
      archive();
      game = read("saved");
      remember();
      home = false;
      window.scrollTo(0, 0);
      dialog.close();
      update();
      if (state.winner) showResult();
      break;
    case "prefs":
      settings();
      break;
    case "apply": {
      if (!saveSounds()) return;
      prefs = {
        en: !!$("#lang").selectedIndex,
        theme: $("#theme").selectedIndex,
        size: $("#size").value,
        volume: Number($("#volume").value),
      };
      for (let k of ["alt", "vibrate", "sound", "fireworks"])
        prefs[k] = $("#" + k).checked;
      store("prefs", prefs);
      dialog.close();
      drawBoard(prefs.alt);
      render();
      break;
    }
    case "history":
      historyView();
      break;
    case "stats":
      stats();
      break;
    case "clear":
      if (
        confirm(
          t(
            "Aktuelles Spiel samt Statistik und Verlauf löschen?",
            "Clear current game, stats and history?",
          ),
        )
      ) {
        clearNotice();
        game.events = [];
        dialog.close();
        update();
      }
      break;
    case "undo":
      clearNotice();
      game.events.pop();
      update();
      break;
    case "edit":
      edit = i;
      factor = "S";
      modal(
        t("Wurf ändern", "Edit dart") +
          " · " +
          label(game.events[i].h) +
          " (" +
          points(game.events[i].h) +
          ")",
        '<div id="edit">' + keypad() + "</div>",
      );
      break;
    case "keys":
    case "board":
      $("#pad").hidden = a === "board";
      $("#surface").hidden = $("#zoom").hidden = a === "keys";
      factor = "S";
      $("#pad").innerHTML = keypad();
      render();
      break;
    case "factor":
      factor = v;
      $(edit >= 0 ? "#edit" : "#pad").innerHTML = keypad();
      break;
    case "hit":
      throwDart({ h: v });
      break;
    case "plus":
      zoom(scale + 1);
      break;
    case "minus":
      zoom(scale - 1);
      break;
    case "reset":
      zoom(1);
      break;
    case "routes":
      showRoutes();
      break;
    case "csv":
      csv();
      break;
    case "pdf": {
      let report = document.createElement("section");
      report.id = "report";
      report.innerHTML =
        dialog.innerHTML +
        rows()
          .map((r) => esc(r.join("　")))
          .join("<br>");
      if (window.DartlineAndroid) {
        window.DartlineAndroid.printReport(report.innerHTML);
        break;
      }
      document.body.append(report);
      dialog.close();
      window.print();
      report.remove();
      stats();
      break;
    }
  }
};
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) document.body.classList.remove("focus");
});
// Android Back unwinds the open view before putting the app in the background.
function appBack() {
  if (resultDialog.open) resultDialog.close();
  else if (dialog.open) {
    edit = -1;
    factor = "S";
    dialog.close();
  } else if (document.body.classList.contains("focus")) {
    document.body.classList.remove("focus");
    if (document.fullscreenElement) document.exitFullscreen();
  } else if (scale > 1 && !home && $("#pad").hidden) zoom(1);
  else if (!home) switchScreen(true);
  else return false;
  return true;
}
loadSounds();
remember();
drawBoard(prefs.alt);
render();
if (
  !window.DartlineAndroid &&
  location.protocol !== "file:" &&
  "serviceWorker" in navigator
)
  navigator.serviceWorker.register("./sw.js");
