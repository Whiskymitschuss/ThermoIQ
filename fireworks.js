// Fixed-duration, time-based particle motion. One canvas, no DOM nodes per spark.
function fireworks(canvas) {
  const ctx = canvas.getContext("2d");
  const colors = [
    "#ffb643",
    "#ffe89b",
    "#48ffd4",
    "#86cfff",
    "#cda5ff",
    "#fffad7",
  ];
  // Small cached sprites keep luminous tips inexpensive on high-DPI phones.
  const sprites = colors.map((color) => {
    const dot = document.createElement("canvas");
    dot.width = dot.height = 32;
    const pen = dot.getContext("2d");
    const halo = pen.createRadialGradient(16, 16, 0, 16, 16, 16);
    halo.addColorStop(0, "#fff8dd");
    halo.addColorStop(0.14, color);
    halo.addColorStop(0.32, color + "65");
    halo.addColorStop(1, color + "00");
    pen.fillStyle = halo;
    pen.fillRect(0, 0, 32, 32);
    return dot;
  });
  const bursts = [
    // detonation time, horizontal and vertical position, color
    [0.04, 0.21, 0.23, 1],
    [0.32, 0.81, 0.21, 2],
    [0.63, 0.88, 0.48, 0],
    [0.69, 0.13, 0.43, 3],
    [1.24, 0.7, 0.14, 4],
    [1.53, 0.22, 0.21, 2],
    [2.12, 0.91, 0.39, 0],
    [2.41, 0.11, 0.32, 1],
    [2.85, 0.78, 0.28, 2],
    [3.07, 0.23, 0.46, 4],
    [3.39, 0.33, 0.13, 0],
    [3.52, 0.69, 0.14, 1],
  ];
  let width, height, frame, start;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(
      devicePixelRatio,
      1.8,
      Math.sqrt(3000000 / (width * height)),
    );
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const sparks = bursts.map(([, , , color]) =>
    Array.from({ length: 94 }, (_, i) => {
      const angle = (Math.PI * 2 * (i + Math.random())) / 94;
      const speed = (i % 3 === 0 ? 0.12 : 0.49) + Math.random() * 0.66;
      return {
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed,
        life: 0.82 + Math.random() * 0.62,
        tint: i % 7 === 0 ? 5 : color,
        trail: 0.075 + 0.16 * Math.random(),
        size: Math.random() * 1.65 + 0.65,
      };
    }),
  );
  function glow(x, y, r, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, color + "00");
    ctx.fillStyle = light;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function line(x, y, endX, endY, color, size) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }
  function animate(now) {
    start ??= now;
    const elapsed = (now - start) / 1000;
    const radius = Math.min(245, width * 0.27, height * 0.3);
    ctx.clearRect(0, 0, width, height);
    bursts.forEach(([at, u, v, color], i) => {
      const age = elapsed - at;
      if (age < -0.42 || age > 1.45) return;
      const x =
        width * (width < 620 ? (u < 0.5 ? u * 0.56 : 1 - (1 - u) * 0.56) : u);
      const y = height * v;
      if (age < 0) {
        const lift = age * age * height * 4;
        ctx.globalAlpha = 0.7;
        line(x, y + lift, x, y + lift + radius * 0.12, colors[color], 1.4);
        glow(x, y + lift, 6, colors[color]);
        return;
      }
      if (age < 0.32) {
        ctx.globalAlpha = (1 - age / 0.32) * 0.45;
        glow(x, y, 18 + radius * age, colors[color]);
      }
      const distance = radius * (1 - Math.exp(-2.2 * age));
      for (const s of sparks[i]) {
        if (age >= s.life) continue;
        const t = Math.max(0, age - s.trail);
        const tail = radius * (1 - Math.exp(-2.2 * t));
        const px = x + s.dx * distance,
          py = y + s.dy * distance + radius * 0.38 * age * age;
        const alpha = (1 - age / s.life) ** 0.78;
        ctx.globalAlpha = alpha * 0.34;
        const mx = (px + x + s.dx * tail) / 2;
        const my = (py + y + s.dy * tail + radius * 0.38 * t * t) / 2;
        line(
          x + s.dx * tail,
          y + s.dy * tail + radius * 0.38 * t * t,
          mx,
          my,
          colors[s.tint],
          s.size * 0.7,
        );
        ctx.globalAlpha = alpha * 0.88;
        line(mx, my, px, py, colors[s.tint], s.size);
        const d = s.size * 7;
        ctx.drawImage(sprites[s.tint], px - d / 2, py - d / 2, d, d);
      }
    });
    if (elapsed < 5) frame = requestAnimationFrame(animate);
    else stop();
  }
  function stop() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    ctx.clearRect(0, 0, width, height);
  }
  frame = requestAnimationFrame(animate);
  return stop;
}
