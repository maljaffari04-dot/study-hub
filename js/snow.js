/* Falling snow over the top area. Drag a finger through it and the flakes drift away.
   It stops when it can't be seen, so it doesn't use the battery for nothing. */
Hub.snow = (() => {
  const { $ } = Hub;
  const KEY = "study-hub:snow"; // this device only
  const REACH = 110; // how close, in pixels, a finger has to be to push a flake
  let on;
  let visible = true;
  let frame = 0;
  let last = 0;
  let width = 0;
  let height = 0;
  let flakes = [];
  let finger = null;
  let pen;

  function makeFlake(y = Math.random() * height) {
    const depth = 0.3 + Math.random() * 0.7; // near flakes are bigger, brighter and faster
    return { x: Math.random() * width, y, depth, sway: Math.random() * 6.3, vx: 0 };
  }

  function resize() {
    const canvas = $("snow");
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    pen = canvas.getContext("2d");
    canvas.width = width * scale;
    canvas.height = height * scale;
    pen.scale(scale, scale);
    // Keep the flakes already falling, so a layout change doesn't restart the snow.
    const count = Math.min(130, Math.round((width * height) / 4500));
    flakes = Array.from({ length: count }, (_, i) => flakes[i] || makeFlake());
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    pen.clearRect(0, 0, width, height);
    pen.fillStyle = "#e6f4ff";
    flakes.forEach((f, i) => {
      if (finger) {
        const dx = f.x - finger.x;
        const distance = Math.hypot(dx, f.y - finger.y);
        if (distance < REACH) f.vx += Math.sign(dx || 1) * (1 - distance / REACH) * 900 * seconds;
      }
      f.vx *= 1 - 1.5 * seconds;
      f.sway += seconds;
      f.x += (f.vx + Math.sin(f.sway) * 14 - 10 * f.depth) * seconds;
      f.y += (22 + 48 * f.depth) * seconds;
      if (f.y > height + 5 || f.x < -20 || f.x > width + 20) flakes[i] = makeFlake(-5);
      // Fade in at the top and out at the bottom.
      const fade = Math.max(0, Math.min(1, f.y / height / 0.12, (1 - f.y / height) / 0.2));
      pen.globalAlpha = (0.15 + 0.6 * f.depth) * fade;
      pen.beginPath();
      pen.arc(f.x, f.y, 0.7 + 2 * f.depth, 0, 6.3);
      pen.fill();
    });
  }

  function update() {
    cancelAnimationFrame(frame);
    $("snow").hidden = !on;
    $("snow-toggle").setAttribute("aria-pressed", String(on));
    if (!on || !visible || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }

  function init() {
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch { /* storage blocked: use the default */ }
    on = saved ? saved === "on" : !matchMedia("(prefers-reduced-motion: reduce)").matches;

    $("snow-toggle").onclick = () => {
      on = !on;
      try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* storage blocked */ }
      update();
      if (on) resize();
    };
    const stage = $("stage");
    stage.addEventListener("pointermove", (event) => {
      const box = $("snow").getBoundingClientRect();
      finger = { x: event.clientX - box.left, y: event.clientY - box.top };
    });
    for (const type of ["pointerleave", "pointerup", "pointercancel"]) stage.addEventListener(type, () => { finger = null; });
    new ResizeObserver(resize).observe(stage);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(stage);
    document.addEventListener("visibilitychange", update);
    resize();
    update();
  }

  return { init };
})();
