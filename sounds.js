// Only play files chosen on this device. Existing single throw sounds stay usable.
let clips;
function loadSounds() {
  clips = read("clips") ?? {};
  if (!clips.throw && read("sound"))
    clips.throw = { src: read("sound"), name: "Dart" };
}
let audioDraft, playing;
function stopPreview() {
  playing?.pause();
  playing = null;
}
function playFile(clip, volume, onError) {
  stopPreview();
  const audio = new Audio(clip.src);
  playing = audio;
  audio.volume = volume / 100;
  audio.play().catch(() => {
    if (playing === audio) onError();
  });
}
function playCue(event) {
  const clip = clips[event] ?? clips.throw;
  if (prefs.sound && clip)
    playFile(clip, prefs.volume ?? 75, () =>
      notice(t("Ton nicht abspielbar", "Cannot play sound")),
    );
}
function setupSounds() {
  audioDraft = { ...clips };
  const cues = {
    throw: t("Wurf", "Dart"),
    bust: "Bust",
    max: "180",
    leg: t("Leg / Satz", "Leg / Set"),
    win: t("Matchsieg", "Match win"),
  };
  const panel = $("#audioPanel");
  panel.innerHTML = `
    <label>${t("Lautstärke", "Volume")}<input type="range" id="volume" min="0" max="100" value="${prefs.volume ?? 75}"></label>
    <p>${t("Eigene Töne · max. 1 MB pro Datei", "Your sounds · up to 1 MB each")}</p>
    <div class="cueList">${Object.entries(cues)
      .map(
        ([id, name]) => `
      <div data-cue="${id}">
        <label><span>${name}</span><small></small><input type="file" accept="audio/*" aria-label="${name}"></label>
        <button type="button" class="listen" aria-label="${t("Anhören", "Preview")} · ${name}">${icon("go")}</button>
        <button type="button" class="remove" aria-label="${t("Entfernen", "Remove")} · ${name}">${icon("miss")}</button>
      </div>`,
      )
      .join("")}</div>`;
  panel.insertAdjacentHTML("afterend", '<p id="audioError" role="alert"></p>');
  const error = $("#audioError");
  const apply = $('[data-a="apply"]');
  const toggle = $("#sound");
  toggle.onchange = () => {
    panel.hidden = !toggle.checked;
    if (panel.hidden) stopPreview();
  };
  toggle.onchange();
  $("#volume").oninput = (e) => {
    if (playing) playing.volume = e.target.value / 100;
  };
  let pending = 0;
  for (const row of panel.querySelectorAll("[data-cue]")) {
    const id = row.dataset.cue;
    const input = row.querySelector("input"),
      preview = row.querySelector(".listen"),
      remove = row.querySelector(".remove");
    const sync = () => {
      row.querySelector("small").textContent =
        audioDraft[id]?.name ?? t("Datei wählen", "Choose file");
      preview.disabled = remove.disabled = !audioDraft[id];
    };
    sync();
    input.onchange = () => {
      const file = input.files[0];
      if (!file) return;
      input.value = "";
      error.textContent = "";
      if (file.size > 1000000 || !file.type.startsWith("audio/")) {
        error.textContent = t(
          "Bitte eine Audiodatei bis 1 MB wählen.",
          "Choose an audio file up to 1 MB.",
        );
        return;
      }
      const reader = new FileReader();
      apply.disabled = input.disabled = remove.disabled = true;
      pending++;
      reader.onload = () => {
        if (row.isConnected)
          audioDraft[id] = { src: reader.result, name: file.name };
      };
      reader.onerror = () =>
        (error.textContent = t("Lesefehler", "Read error"));
      reader.onloadend = () => {
        apply.disabled = --pending > 0;
        input.disabled = false;
        if (row.isConnected) sync();
      };
      reader.readAsDataURL(file);
    };
    preview.onclick = () =>
      playFile(audioDraft[id], $("#volume").value, () => {
        error.textContent = t("Ton nicht abspielbar", "Cannot play sound");
      });
    remove.onclick = () => {
      stopPreview();
      delete audioDraft[id];
      error.textContent = "";
      sync();
    };
  }
}
function saveSounds() {
  try {
    localStorage.setItem("dlclips", JSON.stringify(audioDraft));
    localStorage.removeItem("dlsound");
    clips = audioDraft;
    return true;
  } catch {
    $("#audioError").textContent = t(
      "Speicher voll. Kürzere Töne wählen.",
      "Storage full. Choose shorter sounds.",
    );
    return false;
  }
}
