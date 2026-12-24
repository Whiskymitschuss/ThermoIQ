const cache = "dartline-v2";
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
