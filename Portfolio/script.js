// Jeyhun's portfolio: small, dependency-free interactions.
document.documentElement.classList.add('js');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';

/* ---------- Webs: every <svg data-web> gets a spider web drawn into it ---------- */
function buildWeb(svg) {
  const vb = svg.viewBox.baseVal;
  const cx = +svg.dataset.cx, cy = +svg.dataset.cy;
  const spokes = +svg.dataset.spokes || 12, rings = +svg.dataset.rings || 8;
  const from = (svg.dataset.from !== undefined ? +svg.dataset.from : 0) * Math.PI / 180;
  const to = (svg.dataset.to !== undefined ? +svg.dataset.to : 360) * Math.PI / 180;
  const full = Math.abs(to - from) >= Math.PI * 2 - 0.001;

  // How far the web needs to reach to fill its box
  const corners = [[vb.x, vb.y], [vb.x + vb.width, vb.y], [vb.x, vb.y + vb.height], [vb.x + vb.width, vb.y + vb.height]];
  const maxR = Math.max(...corners.map(([x, y]) => Math.hypot(x - cx, y - cy)));

  // Fixed pseudo-random numbers so each web looks the same on every visit
  let seed = (cx * 31 + cy * 17 + spokes * 7) % 2147483646 + 1;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  const angles = [];
  const count = full ? spokes : spokes + 1;
  for (let i = 0; i < count; i++) {
    const t = full ? i / spokes : i / spokes;
    const jitter = (i === 0 || i === spokes) && !full ? 0 : (rand() - .5) * (to - from) / spokes * .35;
    angles.push(from + (to - from) * t + jitter);
  }

  const strands = [];
  angles.forEach((a, i) => {
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', cx); l.setAttribute('y1', cy);
    l.setAttribute('x2', cx + Math.cos(a) * maxR * 1.2); l.setAttribute('y2', cy + Math.sin(a) * maxR * 1.2);
    l.style.setProperty('--d', (i * 0.035).toFixed(2) + 's');
    svg.appendChild(l); strands.push(l);
  });

  for (let r = 0; r < rings; r++) {
    const base = maxR * Math.pow((r + 1) / (rings + 0.6), 1.2);
    const pts = angles.map(a => {
      const rr = base * (0.93 + rand() * 0.14);
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
    });
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    const segs = full ? pts.length : pts.length - 1;
    for (let i = 1; i <= segs; i++) {
      const p0 = pts[i - 1], p1 = pts[i % pts.length];
      // Each segment sags a little toward the centre, like real silk
      const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
      const qx = mx + (cx - mx) * 0.09, qy = my + (cy - my) * 0.09;
      d += ` Q${qx.toFixed(1)},${qy.toFixed(1)} ${p1[0].toFixed(1)},${p1[1].toFixed(1)}`;
    }
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    p.style.setProperty('--d', (0.3 + r * 0.08).toFixed(2) + 's');
    svg.appendChild(p); strands.push(p);
  }
  return strands;
}

(function webs() {
  const all = document.querySelectorAll('svg[data-web]');
  all.forEach(svg => {
    const strands = buildWeb(svg);
    if (reduceMotion) return;
    svg._strands = strands;
    svg.classList.add('is-hidden');
  });
  if (reduceMotion) return;
  // Each web spins itself in when it first comes on screen
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const svg = e.target;
      // Lines keep the same thickness at any size, so dash lengths are in screen pixels.
      // Measure how much the web is scaled on screen so every strand draws all the way.
      const vb = svg.viewBox.baseVal, box = svg.getBoundingClientRect();
      const slice = (svg.getAttribute('preserveAspectRatio') || '').includes('slice');
      const sx = box.width / vb.width, sy = box.height / vb.height;
      const scale = (slice ? Math.max(sx, sy) : Math.min(sx, sy)) || 1;
      svg._strands.forEach(s => s.style.setProperty('--len', Math.ceil(s.getTotalLength() * scale) + 2));
      svg.classList.remove('is-hidden');
      svg.classList.add('is-drawing');
      // Once drawn, drop the dash trick so nothing can ever look cut off (for example after resizing)
      setTimeout(() => svg.classList.remove('is-drawing'), 3200);
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  all.forEach(svg => io.observe(svg));

  // The big hero web drifts a little away from the mouse
  const hero = document.querySelector('.hero');
  const heroWeb = document.querySelector('.web--hero');
  let raf = 0;
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      heroWeb.style.transform = `translate(${x * -20}px, ${y * -16}px) rotate(${x * 2}deg)`;
    });
  });
  hero.addEventListener('pointerleave', () => { heroWeb.style.transform = ''; });
})();

/* ---------- Hero frame: one screenshot at a time, hanging from the web ---------- */
(function frameCarousel() {
  const frame = document.querySelector('.frame');
  if (!frame) return;
  const games = [
    { name: 'The Infected', meta: 'Early prototype, solo', href: '#the-infected' },
    { name: 'Alaz', meta: 'Turkic Game Jam 2026', href: '#game-alaz' },
    { name: 'Eldros of the Abyss', meta: 'Pixel Game Jam 2025', href: '#game-eldros' },
    { name: 'Space Prisoner', meta: 'Chili Jam 2025', href: '#game-space' }
  ];
  const imgs = frame.querySelectorAll('.frame__screen img');
  const dots = frame.querySelectorAll('.frame__dots button');
  const link = frame.querySelector('.frame__link');
  const nameEl = frame.querySelector('.frame__name');
  const metaEl = frame.querySelector('.frame__meta');
  let current = 0, timer = null, paused = false;

  const settle = () => frame.classList.add('is-settled');
  if (reduceMotion) settle(); else frame.addEventListener('animationend', e => { if (e.animationName === 'drop') settle(); });

  function show(i) {
    if (i === current) return;
    imgs[current].classList.remove('is-active');
    dots[current].setAttribute('aria-pressed', 'false');
    current = i;
    imgs[i].classList.add('is-active');
    dots[i].setAttribute('aria-pressed', 'true');
    nameEl.textContent = games[i].name;
    metaEl.textContent = games[i].meta;
    link.setAttribute('href', games[i].href);
    if (frame.classList.contains('is-settled') && !reduceMotion) {
      frame.classList.remove('tug'); void frame.offsetWidth; frame.classList.add('tug');
    }
  }
  frame.addEventListener('animationend', e => { if (e.animationName === 'tug') frame.classList.remove('tug'); });

  const go = step => { show((current + step + games.length) % games.length); restart(); };
  dots.forEach((d, i) => d.addEventListener('click', () => { show(i); restart(); }));
  frame.querySelector('.frame__arrow--prev').addEventListener('click', () => go(-1));
  frame.querySelector('.frame__arrow--next').addEventListener('click', () => go(1));
  // Arrow keys while anything in the frame has focus
  frame.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
  });
  // Swipe left or right on touch screens
  const screen = frame.querySelector('.frame__screen');
  let startX = null;
  screen.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') startX = e.clientX; });
  screen.addEventListener('pointerup', e => {
    if (startX === null) return;
    const dx = e.clientX - startX; startX = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  });

  function restart() {
    clearInterval(timer);
    if (reduceMotion) return;
    timer = setInterval(() => { if (!paused && !document.hidden) show((current + 1) % games.length); }, 4500);
  }
  frame.addEventListener('pointerenter', () => { paused = true; });
  frame.addEventListener('pointerleave', () => { paused = false; });
  frame.addEventListener('focusin', () => { paused = true; });
  frame.addEventListener('focusout', () => { paused = false; });
  restart();
})();

/* ---------- Web shooter: click any empty spot ---------- */
(function webShooter() {
  const layer = document.querySelector('.shooter');
  if (!layer || reduceMotion) return;
  const skip = 'a, button, input, textarea, select, label, img, .frame, .facts, dl, .nav';

  document.addEventListener('click', e => {
    if (e.button !== 0 || e.target.closest(skip)) return;
    if (String(window.getSelection())) return;
    shoot(e.pageX, e.pageY);
  });
  const splats = [];

  // The newest web stays attached to the bottom of the screen, like holding the line.
  // When you scroll, the line stretches and stays whole. A new shot lets go of the old line.
  let held = null;
  const lineD = (x, y, side) => {
    const w = innerWidth;
    const ox = side === 'left' ? w * 0.12 : w * 0.88;
    const oy = scrollY + innerHeight + 4;
    const mx = (ox + x) / 2 + (side === 'left' ? -30 : 30), my = (oy + y) / 2 + 30;
    return `M${ox},${oy} Q${mx},${my} ${x},${y}`;
  };
  let raf = 0;
  addEventListener('scroll', () => {
    if (!held) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => held && held.strand.setAttribute('d', lineD(held.x, held.y, held.side)));
  }, { passive: true });

  function release(h) {
    if (!h) return;
    h.strand.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).onfinish = () => h.strand.remove();
  }

  function shoot(x, y) {
    // The layer covers the whole page, so the splat stays where it hit while you scroll
    layer.style.height = document.documentElement.scrollHeight + 'px';
    const side = x < innerWidth / 2 ? 'left' : 'right';
    const g = document.createElementNS(NS, 'g');

    const strand = document.createElementNS(NS, 'path');
    strand.setAttribute('d', lineD(x, y, side));
    strand.setAttribute('class', 'strand');
    g.appendChild(strand);
    layer.appendChild(g);

    release(held);
    const me = { strand, x, y, side };
    held = me;

    const len = strand.getTotalLength();
    strand.style.strokeDasharray = len;
    const anim = strand.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 170, easing: 'cubic-bezier(.3,.7,.4,1)' });
    anim.onfinish = () => {
      strand.style.strokeDasharray = 'none'; // so the line can stretch without being cut
      strand.setAttribute('d', lineD(x, y, side));
      splat(g, x, y);
    };

    splats.push(g);
    if (splats.length > 15) { const old = splats.shift(); old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).onfinish = () => old.remove(); }
    setTimeout(() => {
      if (held === me) held = null;
      g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).onfinish = () => { g.remove(); const i = splats.indexOf(g); if (i > -1) splats.splice(i, 1); };
    }, 1000);
  }

  function splat(g, x, y) {
    const s = document.createElementNS(NS, 'g');
    s.setAttribute('class', 'splat');
    const n = 9, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const r = 16 + Math.random() * 16;
      pts.push(a);
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', 0); l.setAttribute('y1', 0);
      l.setAttribute('x2', Math.cos(a) * r); l.setAttribute('y2', Math.sin(a) * r);
      s.appendChild(l);
    }
    [7, 13].forEach(r => {
      const d = pts.map((a, i) => {
        const rr = r * (0.85 + Math.random() * 0.3);
        return `${i ? 'L' : 'M'}${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`;
      }).join(' ') + 'Z';
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.appendChild(p);
    });
    s.setAttribute('transform', `translate(${x} ${y})`);
    g.appendChild(s);
    s.animate([{ transform: `translate(${x}px, ${y}px) scale(.2)` }, { transform: `translate(${x}px, ${y}px) scale(1.15)` }, { transform: `translate(${x}px, ${y}px) scale(1)` }],
      { duration: 260, easing: 'ease-out', fill: 'forwards' });
  }
})();

/* ---------- Scroll thread: a web line shooting down the page, ending in a reaching web "hand" ---------- */
(function buildThread() {
  const silk = document.querySelector('.thread__silk');
  const hand = document.querySelector('.thread__hand');
  if (!silk || !hand) return;
  const mid = 36;
  let lineAt = () => mid; // where the line is at a given height, set by drawSilk
  const mk = (tag, attrs, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    parent.appendChild(el); return el;
  };

  // The line: a thick, fibrous web line. Nothing on it repeats: the fibers bunch into tight
  // clumps, loosen apart, and a few stray strands peel off and rejoin, all driven by noise.
  function drawSilk() {
    silk.innerHTML = '';
    const h = innerHeight;
    let seed = 1337;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // Smooth 1D noise in -1..1: random values every `step` px, eased between
    const makeNoise = step => {
      const vals = Array.from({ length: Math.ceil(h / step) + 3 }, () => rand() * 2 - 1);
      return y => {
        const t = y / step, i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f);
        return vals[i] + (vals[i + 1] - vals[i]) * s;
      };
    };
    const wob1 = makeNoise(170), wob2 = makeNoise(55), looseness = makeNoise(90);
    const centre = y => mid + wob1(y) * 2.4 + wob2(y) * .8;
    lineAt = centre;
    const spread = y => 1.6 + (looseness(y) * .5 + .5) * 3.8;  // tight clump .. loose
    const path = fn => { let d = ''; for (let y = 0; y <= h; y += 3) d += `${y ? ' L' : 'M'}${fn(y).toFixed(2)},${y}`; return d; };

    // Glow underlay and the solid core
    mk('path', { d: path(centre), class: 'halo' }, silk);
    mk('path', { d: path(centre), class: 'core' }, silk);

    // Fibers, each wandering on its own noise
    for (let i = 0; i < 6; i++) {
      const n = makeNoise(28 + rand() * 50), bias = (rand() * 2 - 1) * .3;
      mk('path', { d: path(y => centre(y) + (n(y) + bias) * spread(y)), class: i < 2 ? 'fiber fiber--main' : 'fiber' }, silk);
    }

    // Stray strands that peel away from the line and come back
    for (let y = 40 + rand() * 120; y < h - 40; y += 140 + rand() * 220) {
      const len = 30 + rand() * 50, out = (rand() < .5 ? -1 : 1) * (5 + rand() * 5);
      const x0 = centre(y), x1 = centre(y + len);
      mk('path', { d: `M${x0.toFixed(1)},${y.toFixed(1)} C${(x0 + out).toFixed(1)},${(y + len * .3).toFixed(1)} ${(x1 + out * .8).toFixed(1)},${(y + len * .7).toFixed(1)} ${x1.toFixed(1)},${(y + len).toFixed(1)}`, class: 'stray' }, silk);
    }

    // Little knots where the fibers bunch up
    for (let y = 60 + rand() * 80; y < h; y += 90 + rand() * 160) {
      if (spread(y) > 3) continue;
      mk('ellipse', { cx: centre(y).toFixed(1), cy: y.toFixed(1), rx: 2.4, ry: 3.5 + rand() * 2.5, class: 'knot' }, silk);
    }
  }

  // The hand: strands fanning out like reaching fingers, with webbing between them.
  // spread goes from 0 (closed) to 1 (fully open).
  function drawHand(spread) {
    hand.innerHTML = '';
    const fingers = 7, tips = [];
    const fan = 0.28 + 0.62 * spread;            // how wide the fingers open
    for (let k = 0; k < fingers; k++) {
      const u = k / (fingers - 1) * 2 - 1;       // -1 .. 1, left to right
      const th = u * fan;
      const len = 20 + 12 * (1 - Math.abs(u)) + 10 * spread;
      const ex = Math.sin(th) * len, ey = Math.cos(th) * len;
      const cx = Math.sin(th * .55) * len * .55, cy = Math.cos(th * .55) * len * .55;
      // A small curl at each fingertip, curling outward
      const curl = 2.5 + 2 * spread;
      const hx = ex + Math.sign(u || .001) * curl, hy = ey + curl * .6;
      const fd = `M0,0 Q${cx.toFixed(1)},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} L${hx.toFixed(1)},${hy.toFixed(1)}`;
      mk('path', { d: fd, class: 'finger-halo' }, hand);
      mk('path', { d: fd, class: 'finger' }, hand);
      tips.push({ th, len, cth: th * .55 });
    }
    // Webbing that stretches between neighbouring fingers
    [0.32, 0.58, 0.82].forEach(f => {
      let d = '';
      tips.forEach((t, i) => {
        const r = t.len * f;
        const ang = t.cth + (t.th - t.cth) * f;
        const x = Math.sin(ang) * r, y = Math.cos(ang) * r;
        if (i === 0) d = `M${x.toFixed(1)},${y.toFixed(1)}`;
        else {
          const p = tips[i - 1], pr = p.len * f, pang = p.cth + (p.th - p.cth) * f;
          const px = Math.sin(pang) * pr, py = Math.cos(pang) * pr;
          const sx = (px + x) / 2, sy = (py + y) / 2 - 2.5 * (1 - spread * .5); // sags back toward the line
          d += ` Q${sx.toFixed(1)},${sy.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
        }
      });
      mk('path', { d, class: 'webbing' }, hand);
    });
    // A knot where the line splits into fingers, so the two join seamlessly
    mk('ellipse', { cx: 0, cy: 1.5, rx: 2, ry: 3.2, class: 'knot' }, hand);
  }

  // Keep the hand exactly on the end of the line, which wobbles left and right
  function placeHand() {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, scrollY / max) : 0;
    hand.style.left = (lineAt(p * innerHeight)).toFixed(2) + 'px';
  }

  drawSilk();
  placeHand();
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { drawSilk(); placeHand(); }, 150); });
  addEventListener('scroll', placeHand, { passive: true });

  if (reduceMotion) { drawHand(.7); return; }

  // The faster you scroll, the harder the web reaches: the fingers spread wide.
  // When you stop, they slowly close and drift a little, as if still reaching.
  let lastY = scrollY, speed = 0, spread = .5, drawn = -1;
  (function loop(now) {
    const dy = Math.abs(scrollY - lastY); lastY = scrollY;
    speed += (dy - speed) * .15;
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const target = atEnd ? 1 : Math.min(1, .45 + speed / 30) + Math.sin((now || 0) / 700) * .05;
    spread += (target - spread) * .08;
    if (Math.abs(spread - drawn) > .004) { drawHand(spread); drawn = spread; }
    requestAnimationFrame(loop);
  })();
})();

/* ---------- Scroll thread + nav border ---------- */
(function scrollThings() {
  const root = document.documentElement;
  const nav = document.querySelector('.nav');
  let ticking = false;
  const update = () => {
    const max = root.scrollHeight - innerHeight;
    root.style.setProperty('--progress', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
    nav.classList.toggle('is-scrolled', scrollY > 8);
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
})();

/* ---------- Things that appear once when scrolled to: hanging screenshots and heading lines ---------- */
(function onFirstView() {
  const items = document.querySelectorAll('.hang, .section-title');
  if (!('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('is-in')); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  items.forEach(el => io.observe(el));
})();

/* ---------- Highlight the nav link for the section on screen ---------- */
(function activeLink() {
  const links = [...document.querySelectorAll('.nav__links a')];
  const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(a => a.removeAttribute('aria-current'));
      const link = map.get(entry.target.id);
      if (link) link.setAttribute('aria-current', 'true');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['about', 'games', 'contact'].forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
})();

/* ---------- The Infected screenshots: arrows, thumbnails, arrow keys and swipe ---------- */
(function gallery() {
  const g = document.querySelector('.gallery');
  if (!g) return;
  const big = g.querySelectorAll('.gallery__main img');
  const thumbs = g.querySelectorAll('.gallery__thumbs button');
  let current = 0;
  const show = i => {
    current = (i + big.length) % big.length;
    big.forEach((im, k) => im.classList.toggle('is-active', k === current));
    thumbs.forEach((b, k) => b.setAttribute('aria-pressed', k === current ? 'true' : 'false'));
  };
  thumbs.forEach((t, i) => t.addEventListener('click', () => show(i)));
  g.querySelector('.frame__arrow--prev').addEventListener('click', () => show(current - 1));
  g.querySelector('.frame__arrow--next').addEventListener('click', () => show(current + 1));
  g.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
  });
  const main = g.querySelector('.gallery__main');
  let startX = null;
  main.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') startX = e.clientX; });
  main.addEventListener('pointerup', e => {
    if (startX === null) return;
    const dx = e.clientX - startX; startX = null;
    if (Math.abs(dx) > 40) show(current + (dx < 0 ? 1 : -1));
  });
})();

/* ---------- Copy Discord username ---------- */
(function discordCopy() {
  const btn = document.getElementById('discord');
  const status = document.getElementById('copied');
  if (!btn) return;
  let timer;
  btn.addEventListener('click', async () => {
    const name = btn.dataset.name;
    try {
      await navigator.clipboard.writeText(name);
      status.textContent = `Copied "${name}". Paste it into Discord to add me.`;
    } catch {
      status.textContent = `My Discord username is ${name}.`;
    }
    clearTimeout(timer);
    timer = setTimeout(() => { status.textContent = ''; }, 4000);
  });
})();
