// Names select profiles. A match ID keeps restored snapshots from counting twice.
const palette = [
  "#3af1ba",
  "#b196ff",
  "#ff997d",
  "#78cfff",
  "#ff78ae",
  "#ffcf59",
];
let home = true,
  club = JSON.parse(localStorage.getItem("dlclub")) || {
    people: [],
    matches: {},
  };
const key = (name) => name.trim().toLowerCase();
function person(name) {
  return club.people.find((p) => key(p.name) === key(name));
}
function enroll(names) {
  for (let name of names)
    if (!person(name))
      club.people.push({
        name,
        color: palette[club.people.length % palette.length],
      });
}
function remember() {
  if (!game.id) game.id = crypto.getRandomValues(new Uint32Array(3)).join("-");
  enroll(game.c.names);
  store("club", club);
  store("game", game);
}
function archive() {
  if (game.events.length) club.matches[game.id] = state.players;
}
function profileRows(name) {
  return Object.entries(club.matches)
    .filter(([id]) => id !== game.id)
    .flatMap(([, ps]) => ps)
    .concat(state.players)
    .filter((p) => key(p.name) === key(name));
}
function career(name) {
  const rows = profileRows(name);
  const sum = (k) => rows.reduce((n, p) => n + p[k], 0);
  const best = rows.map((p) => p.best).filter(Boolean);
  return {
    "Ø / 3": sum("darts") ? avg(3 * sum("total"), sum("darts")) : "—",
    Legs: sum("wins"),
    Darts: sum("darts"),
    "High Finish": Math.max(0, ...rows.map((p) => p.high)) || "—",
    "Best Leg": best.length ? Math.min(...best) : "—",
    "180s": sum("d"),
  };
}
function avatar(name) {
  const p = person(name);
  return (
    '<i style="--color:' +
    p.color +
    '">' +
    (p.img
      ? '<img alt="" src="' + p.img + '">'
      : esc(Array.from(name)[0].toUpperCase())) +
    "</i>"
  );
}
function switchScreen(value) {
  clearNotice();
  home = value;
  document.body.classList.remove("focus");
  if (document.fullscreenElement) document.exitFullscreen();
  dialog.close();
  render();
  window.scrollTo(0, 0);
}
function lobby() {
  $("#lobby").hidden = !home;
  $("main").hidden = home;
  if (!home) return;
  const winner = state.winner;
  const resume = game.events.length && !state.winner;
  const shots = state.players
    .map((p) => esc(p.name) + " <b>" + p.score + "</b>")
    .join("　·　");
  $("#lobby").innerHTML = `
 <section class="banner">
 <div class="art"><canvas width="1400" height="1400"></canvas><img alt="" src="dart.svg"></div>
 <div class="intro">
 <div class="kicker"><u></u>${winner ? t("Letztes Match", "Last match") : resume ? t("Spiel läuft", "In progress") : t("Bereit für den Anwurf", "Ready to throw")}</div>
 <h1>GAME <span>ON.</span></h1>
 <div class="rules">${winner ? esc(winner.name) + t(" gewinnt", " wins") + " · " + state.history.at(-1).sum + " Finish" : resume ? shots : c.start + " <em>/</em> " + (c.in ? "Double" : "Single") + " In <em>/</em> " + c.out + " Out"}</div>
 <div class="ctas">${winner ? btn("new", t("Neues Spiel", "New game"), "plus", "primary") + btn("result", t("Ergebnis", "Result"), "cup") : resume ? btn("play", t("Fortsetzen", "Resume"), "go", "primary") + btn("new", t("Neues Spiel", "New game"), "plus") : btn("new", t("Neues Spiel", "New game"), "plus", "primary") + btn("train", "Training", "target")}</div></div></section>
 <div class="row roster"><h2>${t("Spielerprofile", "Player profiles")}</h2>${btn("profile", t("Profil erstellen", "Add profile"), "plus")}</div>
 <div class="people">${club.people
   .map(
     (
       { name, color },
       i,
     ) => `<button data-a="profile:${i}" style="--color:${color}"><div class="row">${avatar(name)}<strong>${esc(name)}</strong>${icon("arrow")}</div>
 <div class="numbers">${figures(name, 3)}</div></button>`,
   )
   .join("")}</div>
 <div class="row storage">${icon("check")}${t("Lokal gespeichert", "Saved locally")}${read("saved") ? btn("load", t("Spielstand laden", "Load save"), "clock") : ""}</div>`;
  const art = $(".art canvas");
  art.getContext("2d").drawImage(canvas, 0, 0, 1400, 1400);
}
function figures(name, n) {
  return Object.entries(career(name))
    .slice(0, n)
    .map(([label, value]) => "<div><b>" + value + "</b>" + label + "</div>")
    .join("");
}
function profile(i) {
  const p = club.people[i] || {
    name: "",
    color: palette[club.people.length % 6],
  };
  modal(
    p.name
      ? t("Profil bearbeiten", "Edit profile")
      : t("Profil erstellen", "Add profile"),
    `
 <div id="portrait" style="--color:${p.color}">${p.name ? avatar(p.name) : "<i>+</i>"}
 <label>${t("Bild wählen", "Choose photo")}<input hidden type="file" id="photo" accept="image/*"></label></div>
 <input id="nickname" maxlength="18" placeholder="Name" value="${esc(p.name)}">
 <div id="colors">${palette.map((color) => `<input type="radio" name="color" aria-label="${color}" value="${color}" style="--dot:${color}" ${color === p.color ? "checked" : ""}>`).join("")}</div>
 ${p.name ? "<h3>" + t("Karriere", "Career") + '</h3><div class="numbers career">' + figures(p.name, 6) + "</div>" + careerRates(p.name) : ""}
 <p id="error" role="alert"></p>
 <div class="buttons">${btn("storeProfile:" + i, t("Speichern", "Save"), "check", "primary")}</div>`,
  );
  $("#photo").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const save = $('[data-a^="storeProfile"]');
    save.disabled = true;
    try {
      const img = await createImageBitmap(file);
      const side = Math.min(img.width, img.height);
      const crop = document.createElement("canvas");
      crop.width = crop.height = 160;
      crop
        .getContext("2d")
        .drawImage(
          img,
          (img.width - side) / 2,
          (img.height - side) / 2,
          side,
          side,
          0,
          0,
          160,
          160,
        );
      img.close();
      if (save.isConnected)
        $("#portrait i").innerHTML =
          '<img alt="" src="' + crop.toDataURL("image/jpeg", 0.84) + '">';
    } catch {
      if (save.isConnected)
        $("#error").textContent = t("Bild nicht lesbar", "Invalid image");
    } finally {
      save.disabled = false;
    }
  };
  $("#colors").onchange = (e) =>
    $("#portrait i").style.setProperty("--color", e.target.value);
}
function saveProfile(i) {
  const name = $("#nickname").value.trim(),
    old = club.people[i];
  if (!name || (person(name) && person(name) !== old)) {
    $("#error").textContent = t(
      "Bitte einen eindeutigen Namen eingeben.",
      "Enter a unique name.",
    );
    return;
  }
  const next = {
    name,
    color: $("#colors :checked").value,
    img: $("#portrait img")?.src,
  };
  if (old) {
    const rename = (n) => (key(n) === key(old.name) ? name : n);
    for (let rows of Object.values(club.matches))
      for (let p of rows) p.name = rename(p.name);
    game.c.names = game.c.names.map(rename);
    let backup = read("saved");
    if (backup) {
      backup.c.names = backup.c.names.map(rename);
      store("saved", backup);
    }
    club.people[i] = next;
  } else club.people.push(next);
  remember();
  dialog.close();
  render();
}
