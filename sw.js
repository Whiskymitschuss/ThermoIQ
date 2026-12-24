const cache = "dartline-v4";
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(cache)
      .then((c) =>
        c.addAll([
          "./",
          "index.html",
          "style.css",
          "app.js",
          "match.css",
          "match.js",
          "sounds.js",
          "fireworks.js",
          "trophy.svg",
          "club.js",
          "club.css",
          "dart.svg",
          "fonts/display.woff2",
          "fonts/text.woff2",
          "board.js",
          "engine.js",
        ]),
      ),
  );
self.onfetch = (e) =>
  e.respondWith(
    caches
      .open(cache)
      .then((c) => c.match(e.request))
      .then((r) => r || fetch(e.request)),
  );
