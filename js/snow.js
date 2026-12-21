
(() => {
  const canvas = document.getElementById('aviaSnowCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;
  let w = 0, h = 0, flakes = [], raf = 0;
  const isSmall = () => window.innerWidth < 700;
  const count = () => isSmall() ? 40 : 58;
  const makeFlake = (initial = false) => ({
    x: Math.random() * w,
    y: initial ? Math.random() * h : -8 - Math.random() * 30,
    r: 0.65 + Math.random() * (isSmall() ? 1.15 : 1.3),
    vy: 0.35 + Math.random() * 0.75,
    vx: -0.35 + Math.random() * 0.7,
    sway: Math.random() * Math.PI * 2,
    opacity: 0.22 + Math.random() * 0.26
  });
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes = Array.from({ length: count() }, () => makeFlake(true));
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.sway += 0.012;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.sway) * 0.35;
      if (f.y > h + 8 || f.x < -12 || f.x > w + 12) Object.assign(f, makeFlake());
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${f.opacity})`;
      ctx.shadowColor = 'rgba(220,240,255,0.35)';
      ctx.shadowBlur = f.r * 1.15;
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    raf = requestAnimationFrame(draw);
  }
  function start() {
    if (raf) cancelAnimationFrame(raf);
    resize(); draw();
  }
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; }
    else if (!raf) draw();
  });
  start();
})();
