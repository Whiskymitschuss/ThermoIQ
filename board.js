const $ = (q) => document.querySelector(q);
const canvas = typeof document === "undefined" ? null : $("canvas"),
  ctx = canvas?.getContext("2d");
const pi = Math.PI;
function drawBoard(alt) {
  let g = ctx;
  g.setTransform(10, 0, 0, 10, 2048, 2048);
  g.clearRect(-205, -205, 410, 410);
  function arc(r, color, a = 0, b = 2 * pi, inner = 0) {
    g.beginPath();
    g.arc(0, 0, r, a, b);
    if (inner) g.arc(0, 0, inner, b, a, true);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = "#c6c6bf";
    g.lineWidth = 0.68;
    g.stroke();
  }
  const steel = g.createLinearGradient(-115, -170, 115, 170);
  ["#535960", "#edece7", "#41454a", "#bebfc2", "#2b3034"].forEach((col, i) =>
    steel.addColorStop(i / 4, col),
  );
  arc(204, steel);
  arc(201, "#111216");
  arc(172, "#16171a");
  let red = alt ? "#844cff" : "#d52539",
    green = alt ? "#00cfe3" : "#008962";
  numbers.forEach((n, i) => {
    let a = ((i - 5) * pi) / 10;
    for (let [r, l, col] of [
      [170, 162, i % 2 ? green : red],
      [162, 107, i % 2 ? "#f2dfbd" : "#19191b"],
      [107, 99, i % 2 ? green : red],
      [99, 15.9, i % 2 ? "#f2dfbd" : "#19191b"],
    ])
      arc(r, col, a - pi / 20, a + pi / 20, l);
    g.save();
    g.rotate((i * pi) / 10);
    g.translate(0, -186);
    if (i > 5 && i < 15) g.rotate(pi);
    g.fillStyle = "#faf9ee";
    g.font = "bold 22px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(n, 0, 1, 30);
    g.restore();
  });
  // Raised wire shadows around the scoring rings.
  g.save();
  for (let r of [99, 107, 162, 170]) {
    g.beginPath();
    g.arc(0, 0, r, 0, 2 * pi);
    g.strokeStyle = steel;
    g.lineWidth = 0.85;
    g.shadowColor = "#000a";
    g.shadowBlur = 9;
    g.shadowOffsetY = 6;
    g.stroke();
  }
  g.restore();
  arc(15.9, green);
  arc(6.35, red);
  let light = g.createLinearGradient(-100, -200, 80, 200);
  light.addColorStop(0, "#ffffff14");
  light.addColorStop(0.55, "#ffffff00");
  light.addColorStop(1, "#00000038");
  arc(203, light);
  g.save();
  g.beginPath();
  g.arc(0, 0, 200, 0, 2 * pi);
  g.clip();
  let texture = document.createElement("canvas");
  texture.width = texture.height = 512;
  let brush = texture.getContext("2d");
  for (let j = 0; j < 5600; j++) {
    brush.fillStyle = j % 2 ? "#ffffff1c" : "#0000002a";
    brush.fillRect(Math.random() * 512, Math.random() * 512, 2, 5);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = g.createPattern(texture, "repeat");
  g.fillRect(0, 0, 4096, 4096);
  g.restore();
}
function hit(x, y) {
  let r = Math.hypot(x, y);
  return r > 170
    ? "M"
    : r <= 6.35
      ? "D25"
      : r <= 15.9
        ? "S25"
        : (r >= 162 ? "D" : r >= 99 && r <= 107 ? "T" : "S") +
          numbers[(Math.round((Math.atan2(x, -y) * 10) / pi) + 20) % 20];
}
function pin({ h, x, y }, i) {
  let a = (numbers.indexOf(+h.slice(1)) * pi) / 10,
    r =
      h === "M"
        ? 178
        : h === "D25"
          ? 0
          : h === "S25"
            ? 11
            : [0, 132, 166, 103][mult(h)];
  x ??= Math.sin(a) * r;
  y ??= -Math.cos(a) * r;
  return `<img alt="" src="dart.svg" style="left:${50 + x / 4.096}%;top:${50 + y / 4.096}%;transform:rotate(${i * 21 - 62}deg)">`;
}
