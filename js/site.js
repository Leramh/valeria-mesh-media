/* Valeria Mesh — site scripts v3. Каждый модуль включается, только если на странице есть его разметка. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const html = document.documentElement;

/* ── служебные элементы ── */
document.body.insertAdjacentHTML('afterbegin', `
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter></svg>
<div class="cursor" id="cursor" aria-hidden="true"><span class="cursor-label">${document.documentElement.lang === 'ru' ? 'Смотреть' : 'View'}</span></div>
<div class="grid-overlay g" aria-hidden="true">${'<i></i>'.repeat(12)}</div>`);

/* ── оверлей сетки: клавиша G ── */
const toggleGrid = () => html.classList.toggle('show-grid');
addEventListener('keydown', e => { if ((e.key === 'g' || e.key === 'G') && !e.target.closest('input,textarea,[contenteditable]') && !e.metaKey && !e.ctrlKey) toggleGrid(); });
$$('[data-grid-toggle]').forEach(b => b.addEventListener('click', toggleGrid));

/* ── меню ── */
const burger = $('#burger');
if (burger) {
  burger.addEventListener('click', () => { const open = document.body.classList.toggle('menu-open'); burger.setAttribute('aria-expanded', open); });
  $$('#menu a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));
}

/* ── обложки-заглушки ── */
/* путь к сайту (работает и из /ru/) */
const BASE = '';
const photo = (file, alt = '') => `<div class="art-photo"><img src="https://cdn.jsdelivr.net/gh/Leramh/valeria-mesh-media@main/${file.includes('/') ? file : 'hanedan/' + file}" alt="${alt}" loading="lazy" decoding="async"></div>`;
const ART = {
  hanedan: photo('01-stationery.webp', 'HANEDAN stationery, door hangers and business cards'),
  h1: photo('01-stationery.webp'), h2: photo('02-logo.webp'), h4: photo('04-menu.webp'), h8: photo('08-amenities.webp'), h5: photo('05-key-fob.webp'),
  plusone: photo('plusone/key-visual.webp', 'Plus One: ключевой визуал'),
  p1: photo('plusone/bartender.webp'), p2: photo('plusone/guest-glass.webp'), p3: photo('plusone/menu-spread.webp')
};
$$('[data-art]').forEach(el => { if (ART[el.dataset.art]) el.innerHTML = ART[el.dataset.art]; });

/* ── прелоадер (только главная) ── */
const pl = $('#pl');
let afterLoad = [];
const onLoaded = fn => afterLoad.push(fn);
if (pl) {
  document.body.classList.add('is-loading');
  const pose = [[-6,'-4vw','2vh'],[5,'3vw','-3vh'],[-2,'-1vw','-1vh'],[7,'4vw','3vh'],[-3,'0vw','0vh']];
  ['h4','p1','h5','p2','h1'].forEach((k, i) => {
    const c = document.createElement('div'); c.className = 'pl-card';
    c.style.setProperty('--r', pose[i][0] + 'deg'); c.style.setProperty('--x', pose[i][1]); c.style.setProperty('--y', pose[i][2]);
    c.innerHTML = ART[k]; $('.pl-stack', pl).appendChild(c);
  });
  let seen = false; try { seen = sessionStorage.getItem('vm-seen') === '1'; } catch(e){}
  const DUR = (reduced || seen) ? 450 : 2300;
  let finished = false;
  const finish = () => { if (finished) return; finished = true;
    try { sessionStorage.setItem('vm-seen','1'); } catch(e){}
    pl.classList.add('is-out'); document.body.classList.remove('is-loading');
    setTimeout(() => { document.body.classList.add('is-in'); setTimeout(() => afterLoad.forEach(f => f()), 1200); }, 250);
    setTimeout(() => pl.remove(), 1300); };
  $$('.pl-card', pl).forEach((c, i) => setTimeout(() => c.classList.add('is-in'), reduced || seen ? 0 : 120 + i * 260));
  const t0 = performance.now(), cnt = $('.pl-count', pl);
  (function count(t){ const p = clamp((t - t0) / (DUR - 200)); cnt.textContent = Math.round((1 - Math.pow(1 - p, 3)) * 100); if (p < 1) requestAnimationFrame(count); })(t0);
  setTimeout(finish, DUR); pl.addEventListener('click', finish);
} else {
  requestAnimationFrame(() => { document.body.classList.add('is-in'); setTimeout(() => afterLoad.forEach(f => f()), 1100); });
}

/* ═══ СТЕНА: «мокрые» буквы + баллончик ═══ */
const walls = [];
$$('.wall').forEach(wall => {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); wall.prepend(cv);
  const ctx = cv.getContext('2d');
  const W = { wall, cv, ctx, letters:[], fs:100, visible:true, drips:[], spraying:false, sp:{x:0,y:0}, last:null, dwell:0, painted:false, auto:false };
  walls.push(W);
  const wet = $('.wet', wall);
  if (wet) {
    $$('.row > span:not(.amp)', wet).forEach(sp => { const txt = sp.textContent; sp.textContent = '';
      [...txt].forEach(ch => { const s = document.createElement('span'); s.className = 'l'; s.textContent = ch === ' ' ? ' ' : ch; sp.appendChild(s); }); });
    $$('.amp', wet).forEach(a => a.classList.add('l'));
    $$('.l', wet).forEach(el => W.letters.push({el, cx:0, cy:0, wet:0, side:1, r:0, y:0, sy:1, b:0}));
  }
  new IntersectionObserver(e => { W.visible = e[0].isIntersecting; }).observe(wall);
  const hint = $('.hero-hint', wall), clear = $('.wall-clear', wall);
  W.mark = () => { if (!W.painted && !W.auto) { W.painted = true; clear && clear.classList.add('on'); hint && hint.classList.add('gone'); } };
  clear && clear.addEventListener('click', () => { ctx.clearRect(0, 0, cv.width, cv.height); W.drips.length = 0; W.painted = false; clear.classList.remove('on'); });
  if (fine && !reduced) {
    wall.addEventListener('pointerdown', e => { if (e.button !== 0 || e.target.closest('a,button')) return; W.spraying = true; W.sp = pt(W, e); W.last = {...W.sp}; e.preventDefault(); });
    wall.addEventListener('pointermove', e => { if (W.spraying) W.sp = pt(W, e); });
  } else if (hint) hint.style.display = 'none';
});
addEventListener('pointerup', () => walls.forEach(W => { W.spraying = false; W.last = null; }));
const pt = (W, e) => { const r = W.wall.getBoundingClientRect(); return {x:e.clientX - r.left, y:e.clientY - r.top}; };
function sizeWalls(){ const dpr = Math.min(devicePixelRatio || 1, 2);
  walls.forEach(W => { W.cv.width = W.wall.clientWidth * dpr; W.cv.height = W.wall.clientHeight * dpr; W.ctx.setTransform(dpr,0,0,dpr,0,0);
    const wet = $('.wet', W.wall); if (wet) W.fs = parseFloat(getComputedStyle(wet).fontSize);
    W.letters.forEach(L => { if (!L.el.offsetParent) { L.cx = -1e5; return; }
      const prev = L.el.style.transform; L.el.style.transform = 'none'; const r = L.el.getBoundingClientRect();
      L.cx = r.left + r.width / 2; L.cy = r.top + scrollY + r.height / 2; L.el.style.transform = prev; }); }); }
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
const INK = '#0D0D0D';
function sprayAt(W, x, y, rad = 26, n = 70){ const c = W.ctx; c.fillStyle = INK;
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, r = Math.abs(gauss()) * rad, s = Math.random() * 1.6 + .5;
    c.globalAlpha = r < rad * .35 ? .55 : .18; c.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, s, s); }
  c.globalAlpha = 1; W.mark(); }
const addDrip = (W, x, y, maxLen) => W.drips.push({x:x + gauss() * 8, y, len:0, max:maxLen || 40 + Math.random() * 150, w:1.5 + Math.random() * 2.5});
function tickWall(W){
  const c = W.ctx;
  if (W.spraying) {
    if (W.last) { const dx = W.sp.x - W.last.x, dy = W.sp.y - W.last.y, d = Math.hypot(dx, dy), n = Math.ceil(d / 6);
      for (let i = 1; i <= n; i++) sprayAt(W, W.last.x + dx * i / n, W.last.y + dy * i / n, 26, 30);
      W.dwell = d < 3 ? W.dwell + 1 : Math.max(0, W.dwell - 2); }
    const g = c.createRadialGradient(W.sp.x, W.sp.y, 0, W.sp.x, W.sp.y, 16); g.addColorStop(0, 'rgba(13,13,13,.16)'); g.addColorStop(1, 'rgba(13,13,13,0)');
    c.fillStyle = g; c.beginPath(); c.arc(W.sp.x, W.sp.y, 16, 0, Math.PI * 2); c.fill();
    sprayAt(W, W.sp.x, W.sp.y);
    if (W.dwell > 22) { addDrip(W, W.sp.x, W.sp.y + 8); W.dwell = 0; }
    W.last = {...W.sp};
  }
  for (let i = W.drips.length - 1; i >= 0; i--) { const d = W.drips[i], step = Math.max(.25, (d.max - d.len) * .03);
    c.fillStyle = INK; c.fillRect(d.x - d.w / 2, d.y + d.len, d.w, step + .5); d.len += step;
    if (d.len >= d.max - 1) { c.beginPath(); c.arc(d.x, d.y + d.len, d.w * .9, 0, Math.PI * 2); c.fill(); W.drips.splice(i, 1); } }
  const R = W.fs * .75;
  W.letters.forEach(L => {
    if (mouse.in === W.wall) { const dx = L.cx - mouse.x, dy = L.cy - (mouse.y + scrollY), d = Math.hypot(dx, dy) || 1;
      if (d < R) { const f = Math.pow(1 - d / R, 1.6); if (f > L.wet) { L.wet = f; L.side = dx > 0 ? 1 : -1; } } }
    L.wet *= .985;
    const tr = L.wet * L.side * 18, ty = L.wet * W.fs * .06, tsy = 1 + L.wet * .32, tb = L.wet * 3;
    L.r += (tr - L.r) * .16; L.y += (ty - L.y) * .16; L.sy += (tsy - L.sy) * .16; L.b += (tb - L.b) * .16;
    if (Math.abs(L.r) + Math.abs(L.y) + (L.sy - 1) + L.b < .01) { if (L.el.style.transform) { L.el.style.transform = ''; L.el.style.filter = ''; } return; }
    L.el.style.transform = `translateY(${L.y.toFixed(2)}px) rotate(${L.r.toFixed(2)}deg) scaleY(${L.sy.toFixed(3)})`;
    L.el.style.filter = L.b > .15 ? `blur(${L.b.toFixed(2)}px)` : '';
  });
}
/* автотег: петля вокруг элемента [data-tag] */
function autoTag(W){
  const target = $('[data-tag]', W.wall); if (!target || reduced) return;
  const a = target.getBoundingClientRect(), h = W.wall.getBoundingClientRect();
  let cx = a.left - h.left + a.width / 2; const cy = a.top - h.top + a.height / 2, ry = a.height * .6;
  const rx = Math.max(a.width * .56, Math.min(a.width * .62 + 30, (cx - 14) / 1.08)); cx = Math.max(cx, rx * 1.08 + 14); /* петля не уходит за край экрана */
  const P = q => [cx + Math.cos(q) * rx * (1 + .07 * Math.sin(q * 3)), cy + Math.sin(q) * ry * (1 + .05 * Math.cos(q * 2))];
  const t0 = performance.now(); let prev = null; W.auto = true;
  (function draw(t){ const p = clamp((t - t0) / 1000), e = 1 - Math.pow(1 - p, 2), [x, y] = P(e * Math.PI * 2.2 - .7);
    if (prev) { const c = W.ctx; c.save(); c.strokeStyle = INK; c.lineWidth = 3.5; c.lineCap = 'round'; c.shadowColor = 'rgba(13,13,13,.55)'; c.shadowBlur = 7;
      c.beginPath(); c.moveTo(prev[0], prev[1]); c.lineTo(x, y); c.stroke(); c.restore();
      const d = Math.hypot(x - prev[0], y - prev[1]), s = Math.ceil(d / 4);
      for (let i = 1; i <= s; i++) sprayAt(W, prev[0] + (x - prev[0]) * i / s, prev[1] + (y - prev[1]) * i / s, 11, 14); }
    prev = [x, y];
    if (p < 1) requestAnimationFrame(draw); else { addDrip(W, x, y + 3, 26 + Math.random() * 20); addDrip(W, cx - rx * .5, cy + ry * .85, 34 + Math.random() * 24); W.auto = false; }
  })(t0);
}
onLoaded(() => { sizeWalls(); walls.forEach(autoTag); });

/* ── курсор ── */
const mouse = {x:-1e5, y:-1e5, in:null};
const cur = $('#cursor');
if (fine) {
  html.classList.add('has-cursor');
  let cx = -100, cy = -100, kx = -100, ky = -100;
  /* pointermove, а не mousemove: при рисовании pointerdown отменяет события мыши, и курсор стоял на месте */
  addEventListener('pointermove', e => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    mouse.x = kx = e.clientX; mouse.y = ky = e.clientY;
    mouse.in = walls.map(W => W.wall).find(w => { const r = w.getBoundingClientRect(); return e.clientY > r.top && e.clientY < r.bottom; }) || null;
    const t = e.target.closest('[data-cursor="view"], a, button');
    cur.classList.toggle('is-view', !!t && t.dataset.cursor === 'view');
    cur.classList.toggle('is-link', !!t && t.dataset.cursor !== 'view');
    cur.classList.toggle('is-spray', !t && !!mouse.in && !reduced);
  }, {passive:true});
  document.addEventListener('mouseleave', () => { mouse.in = null; cur.classList.add('is-hidden'); });
  document.addEventListener('mouseenter', () => cur.classList.remove('is-hidden'));
  (function follow(){ const k = walls.some(W => W.spraying) ? 1 : .22; /* во время рисования круг идёт точно за баллончиком */
    cx += (kx - cx) * k; cy += (ky - cy) * k; cur.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px)`; requestAnimationFrame(follow); })();
}

/* ── манифест: слова загораются ── */
$$('[data-words]').forEach(p => { const out = [];
  p.childNodes.forEach(n => { if (n.nodeType === 3) n.textContent.split(/([ \t\n\r]+)/).forEach(t => { if (!t) return;
      if (/^[ \t\n\r]+$/.test(t)) out.push(document.createTextNode(t)); else { const s = document.createElement('span'); s.className = 'w'; s.textContent = t; out.push(s); } });
    else { n.classList.add('w'); out.push(n); } });
  p.textContent = ''; out.forEach(n => p.appendChild(n)); });
function updateWords(){ const vh = innerHeight;
  $$('[data-words]').forEach(p => { const r = p.getBoundingClientRect(), prog = reduced ? 1 : clamp((vh * .82 - r.top) / (r.height * .85 + vh * .15));
    const ws = $$('.w', p), n = Math.round(prog * ws.length); ws.forEach((w, i) => w.classList.toggle('on', i < n)); }); }

/* ── история: фото из фокуса в резкость ── */
const story = $('#story'), sts = story ? $$('.st', story) : [], stick = story && $('.story-sticky', story);
let stickEmu = false; /* если обёртка (например, Тильды на телефоне) ломает position:sticky, держим панель скриптом */
if (story && reduced) story.classList.add('story--static');
function updateStory(){ if (!story || reduced) return;
  const vh = innerHeight, vw = innerWidth, r = story.getBoundingClientRect();
  if (!stickEmu && r.top < -4 && r.bottom > vh + 4 && stick.getBoundingClientRect().top < -4) { stickEmu = true; stick.style.position = 'relative'; }
  if (stickEmu) stick.style.transform = `translate3d(0,${Math.min(Math.max(-r.top, 0), r.height - vh).toFixed(1)}px,0)`;
  if (r.bottom < 0 || r.top > vh) return;
  const p = clamp(-r.top / (r.height - vh));
  $('#ph1').classList.toggle('off', p > .48); $('#ph2').classList.toggle('off', p <= .48);
  const mob = vw < 768;
  sts.forEach(el => { const wp = mob ? Math.min(+el.dataset.w * 1.9, 44) : +el.dataset.w, w = wp / 100 * vw; el.style.width = w + 'px';
    const h = el.offsetHeight, y = (+el.dataset.start / 100) * vh - p * (+el.dataset.sp) * 1.7 * vh, x = Math.min(+el.dataset.x, 100 - wp) / 100 * vw;
    const focus = clamp(1 - (Math.abs(y + h / 2 - vh / 2) / vh - .06) / .42);
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(.9 + .1 * focus).toFixed(3)})`;
    el.style.filter = `blur(${((1 - focus) * 12).toFixed(1)}px)`; }); }

/* ── бегущая полоса ── */
function updateIO(){ if (reduced) return;
  $$('[data-io]').forEach(row => { const r = row.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return;
    /* стоит, пока блок не вошёл в экран; начинается с первого слова; вторая строка не зеркальная, едет навстречу */
    const k = +row.dataset.io, q = Math.max(0, innerHeight * .8 - r.top) * .55, half = row.scrollWidth / 2;
    const off = k > 0 ? innerWidth * .05 + 8 - q : -half + innerWidth * .05 + 8 + q;
    row.style.transform = `translateX(${off.toFixed(1)}px)`; }); }

/* ── работы на главной: список + превью ── */
const items = $$('.wl li'), frames = $('#wpFrames');
if (items.length && frames) {
  items.forEach((li, i) => {
    const f = document.createElement('div'); f.className = 'wp-frame' + (i === 0 ? ' is-active' : ''); f.innerHTML = ART[li.dataset.key] || ''; frames.appendChild(f);
    const set = () => { items.forEach((x, j) => x.classList.toggle('is-active', j === i)); $$('.wp-frame', frames).forEach((x, j) => x.classList.toggle('is-active', j === i));
      $('#wpNum').textContent = String(i + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0'); $('#wpMeta').textContent = li.dataset.meta || ''; };
    li.addEventListener('mouseenter', set); li.addEventListener('focusin', set);
    if (i === 0) set();
  });
}

/* ── огромное имя в футере: точно по ширине ── */
function fitTag(){ $$('.foot-tag').forEach(box => { const t = box.firstElementChild; if (!t) return; box.style.fontSize = '100px';
  box.style.fontSize = (100 * box.clientWidth * .97 / t.getBoundingClientRect().width) + 'px'; }); }

/* ── появление ── */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold:.12, rootMargin:'0px 0px -6% 0px'});
$$('[data-reveal]').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });

/* ── цикл ── */
function tick(){ if (!reduced) walls.forEach(W => { if (W.visible) tickWall(W); }); requestAnimationFrame(tick); }
let ticking = false;
const onScroll = () => { updateWords(); updateStory(); updateIO(); ticking = false; };
/* слушаем прокрутку любого элемента: на телефоне Тильда может прокручивать не окно, а свою обёртку */
document.addEventListener('scroll', onScroll, {passive:true, capture:true});
addEventListener('resize', () => { sizeWalls(); fitTag(); onScroll(); });
const start = () => { sizeWalls(); fitTag(); onScroll(); requestAnimationFrame(tick); };
(document.fonts && document.fonts.ready) ? document.fonts.ready.then(start) : addEventListener('load', start);
})();

/* v8: список работ, перелёт названия в проект, вход на страницу проекта, часы в подвале. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ── превью у курсора ── */
const pv = $('.wx-pv');
if (pv && fine) {
  const img = $('img', pv); let x = 0, y = 0, cx = 0, cy = 0, on = false;
  $$('.wx-row').forEach(row => {
    row.addEventListener('mouseenter', () => { if (img.getAttribute('src') !== row.dataset.img) img.src = row.dataset.img; if (row.dataset.ar) pv.style.setProperty('--ar', row.dataset.ar); pv.classList.add('on'); on = true; });
    row.addEventListener('mouseleave', () => { pv.classList.remove('on'); on = false; });
  });
  addEventListener('mousemove', e => { const off = pv.offsetWidth / 2 + 56; x = e.clientX < innerWidth / 2 ? e.clientX + off : e.clientX - off; y = e.clientY; }, {passive:true});
  (function follow(){ cx += (x - cx) * .14; cy += (y - cy) * .14;
    pv.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px) translate(-50%,-50%) scale(${on ? 1 : .92})`;
    requestAnimationFrame(follow); })();
}

/* ── перелёт: название уходит туда, где на странице проекта стоит заголовок ── */
const marginPx = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--margin')) || 16;
const h1Size = () => Math.min(150, Math.max(48, innerWidth * .084)); /* как --t-d1 у заголовка кейса */
const h1Top = () => innerWidth < 768 ? 120 : 150;
$$('[data-flight]').forEach(a => a.addEventListener('click', e => {
  if (a.dataset.go || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || reduced) return;
  const name = $('.wx-name', a); if (!name) return;
  e.preventDefault();
  const r = name.getBoundingClientRect(), fs = parseFloat(getComputedStyle(name).fontSize);
  const veil = document.createElement('div'); veil.className = 'fly-veil'; document.body.appendChild(veil);
  const t = document.createElement('p'); t.className = 'fly-title'; t.textContent = name.textContent;
  Object.assign(t.style, {left: r.left + 'px', top: r.top + 'px', fontSize: fs + 'px', color: getComputedStyle(name).color});
  document.body.appendChild(t); name.style.visibility = 'hidden';
  requestAnimationFrame(() => requestAnimationFrame(() => {
    veil.classList.add('on');
    const k = h1Size() / fs;
    t.style.transform = `translate(${(marginPx() - r.left).toFixed(1)}px,${(h1Top() - r.top).toFixed(1)}px) scale(${k.toFixed(3)})`;
    t.style.color = '#0D0D0D';
  }));
  try { sessionStorage.setItem('vm-flight', '1'); sessionStorage.setItem('vm-seen', '1'); } catch (err) {}
  /* переход обычным кликом по той же ссылке: Тильда на бесплатном тарифе не пропускает код с переходом через адрес страницы */
  setTimeout(() => { a.dataset.go = '1'; a.click(); }, 720);
}));
addEventListener('pageshow', e => { if (e.persisted) { $$('.fly-veil,.fly-title').forEach(n => n.remove()); $$('.wx-name').forEach(n => n.style.visibility = ''); $$('[data-flight]').forEach(a => delete a.dataset.go); } });

/* ── вход на страницу проекта ── */
const pin = $('.pj-in');
if (pin) { requestAnimationFrame(() => requestAnimationFrame(() => pin.classList.add('on'))); setTimeout(() => pin.classList.add('on'), 400); }

/* ── шапка: сплошной фон после первого экрана, тёмный над тёмными блоками ── */
const hdr = $('.hdr');
if (hdr) {
  const darks = () => $$('.night, .gal');
  const upd = () => {
    const h = hdr.offsetHeight, menu = document.body.classList.contains('menu-open');
    const first = $('main > *'), solid = menu || scrollY > 8 || (first && first.getBoundingClientRect().top < -8);
    const dark = menu || darks().some(s => { const r = s.getBoundingClientRect(); return r.top <= h / 2 && r.bottom > h / 2; });
    hdr.classList.toggle('solid', solid); hdr.classList.toggle('dark', dark);
  };
  document.addEventListener('scroll', upd, {passive:true, capture:true}); addEventListener('resize', upd);
  const bg = $('#burger'); if (bg) bg.addEventListener('click', () => setTimeout(upd, 0));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setTimeout(upd, 0)));
  upd();
}

/* ── часы ── */
const clock = $('.ft-clock');
if (clock) {
  const tz = clock.dataset.tz || 'Asia/Yekaterinburg', gmt = clock.dataset.gmt || '';
  const h = $('.hh', clock), m = $('.mm', clock), s = $('.ss', clock), out = $('.ft-time', clock);
  const parts = d => Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone:tz, hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false}).formatToParts(d).map(p => [p.type, p.value]));
  const fmtDay = new Intl.DateTimeFormat('ru-RU', {timeZone:tz, weekday:'long', day:'numeric', month:'long'});
  const tick = () => { const d = new Date(), p = parts(d), hh = +p.hour % 24, mm = +p.minute, ss = +p.second;
    h.setAttribute('transform', `rotate(${(hh % 12) * 30 + mm * .5} 50 50)`);
    m.setAttribute('transform', `rotate(${mm * 6 + ss * .1} 50 50)`);
    s.setAttribute('transform', `rotate(${ss * 6} 50 50)`);
    out.textContent = `${p.hour}:${p.minute}, ${fmtDay.format(d)}${gmt ? ' (' + gmt + ')' : ''}`; };
  tick(); setInterval(tick, 1000);
}
})();

/* v11: галерея с рядами, линии пути, мазки под словами, подсказка «Листайте». */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ── появление линий пути и мазков ── */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold:.25});
$$('.tl, .vt, .mk').forEach(el => reduced ? el.classList.add('in') : io.observe(el));

/* ── подсказка «Листайте» прячется после первой прокрутки ── */
const hint = $('.scroll-hint'), hero = $('.home-hero');
const updHint = () => { if (hint && hero) hint.style.opacity = hero.getBoundingClientRect().top < -40 ? '0' : ''; };

/* ── галерея: вертикальная прокрутка двигает ряды вбок ── */
const gal = $('#gal .gal-sticky') ? $('#gal') : null, stick = gal && $('.gal-sticky', gal), rows = gal ? $$('.gal-row', gal) : [], bar = gal && $('.gal-bar', gal);
let shifts = [], stickEmu = false;
function sizeGal(){
  if (!gal) return;
  if (reduced) { gal.classList.add('gal--static'); return; }
  const vw = innerWidth, vh = innerHeight;
  shifts = rows.map(r => Math.max(0, r.scrollWidth - vw + parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--margin') || 16)));
  const max = Math.max(...shifts, 0);
  gal.style.height = (vh + max * 1.1) + 'px';
  updGal();
}
function updGal(){
  if (!gal || reduced) return;
  const vh = innerHeight, vw = innerWidth, r = gal.getBoundingClientRect();
  /* если обёртка Тильды ломает position:sticky, держим панель скриптом */
  if (!stickEmu && r.top < -4 && r.bottom > vh + 4 && stick.getBoundingClientRect().top < -4) { stickEmu = true; stick.style.position = 'relative'; }
  if (stickEmu) stick.style.transform = `translate3d(0,${Math.min(Math.max(-r.top, 0), r.height - vh).toFixed(1)}px,0)`;
  if (r.bottom < 0 || r.top > vh) return;
  const p = clamp(-r.top / Math.max(1, r.height - vh));
  rows.forEach((row, i) => { const s = shifts[i] || 0, x = i % 2 ? -s * (1 - p) : -s * p;
    row.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    $$('.gal-it', row).forEach(it => { const b = it.getBoundingClientRect(), c = (b.left + b.width / 2) / vw - .5;
      it.style.setProperty('--k', (1 + Math.min(.12, Math.abs(c) * .2)).toFixed(3)); }); });
  if (bar) bar.style.setProperty('--p', p.toFixed(3));
}

const onScroll = () => { updHint(); updGal(); };
document.addEventListener('scroll', onScroll, {passive:true, capture:true});
addEventListener('resize', sizeGal);
addEventListener('load', sizeGal);
sizeGal(); onScroll();
})();

/* v12: время в шапке, меню-панель, печать заголовков, первый экран со знаками, галерея-цилиндр, сцена работ, лента визуалов. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => 1 - Math.pow(1 - t, 3);
const marginPx = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--margin')) || 16;

/* закреплённая сцена: прогресс 0…1; если обёртка Тильды ломает sticky, держим сцену скриптом */
function pin(sec, stage){
  const r = sec.getBoundingClientRect(), vh = innerHeight;
  if (!stage._emu && r.top < -4 && r.bottom > vh + 4 && stage.getBoundingClientRect().top < -4 && getComputedStyle(stage).position === 'sticky') { stage._emu = true; stage.style.position = 'relative'; }
  if (stage._emu) stage.style.transform = `translate3d(0,${Math.min(Math.max(-r.top, 0), Math.max(0, r.height - vh)).toFixed(1)}px,0)`;
  return {p: clamp(-r.top / Math.max(1, r.height - vh)), vis: r.bottom > 0 && r.top < vh};
}

/* ── время в шапке ── */
$$('.hdr-time').forEach(el => {
  const b = $('b', el), f = new Intl.DateTimeFormat('ru-RU', {timeZone: el.dataset.tz || 'Asia/Yekaterinburg', hour: '2-digit', minute: '2-digit'});
  const t = () => { b.textContent = f.format(new Date()); }; t(); setInterval(t, 10000);
});

/* ── меню: закрыть по клику мимо и по Esc ── */
const closeMenu = () => { document.body.classList.remove('menu-open'); const b = $('#burger'); if (b) b.setAttribute('aria-expanded', 'false'); };
document.addEventListener('click', e => { if (document.body.classList.contains('menu-open') && !e.target.closest('#menu, #burger')) closeMenu(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

/* ── заголовки печатаются по буквам ── */
const typeEls = $$('[data-type]');
typeEls.forEach(el => {
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) { const frag = document.createDocumentFragment();
      [...c.textContent].forEach(ch => { if (/\s/.test(ch)) frag.appendChild(document.createTextNode(ch)); else { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; frag.appendChild(s); } });
      c.replaceWith(frag); }
    else if (c.nodeType === 1) walk(c); });
  if (!reduced) walk(el);
});
const typeIO = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; typeIO.unobserve(e.target); typeOut(e.target); }), {threshold: .6});
function typeOut(el){
  const chs = $$('.ch', el), caret = document.createElement('span'); caret.className = 'caret'; caret.setAttribute('aria-hidden', 'true');
  let i = 0; const step = Math.max(28, Math.min(70, 900 / chs.length));
  const next = () => { if (i < chs.length) { chs[i].classList.add('on'); chs[i].after(caret); i++; setTimeout(next, step + Math.random() * step * .8); }
    else setTimeout(() => { caret.classList.add('off'); setTimeout(() => caret.remove(), 600); }, 1400); };
  next();
}
if (!reduced) typeEls.forEach(el => typeIO.observe(el));

/* ── строка, которая «настраивается» из случайных букв ── */
const ABC = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789+*/&';
$$('[data-scramble]').forEach(el => {
  if (reduced) return;
  const txt = el.textContent, n = txt.length, t0 = performance.now(), dur = 1300;
  (function f(now){ const k = clamp((now - t0) / dur), done = Math.floor(k * n);
    el.textContent = [...txt].map((c, i) => i < done || c === ' ' || c === ',' ? c : ABC[(Math.random() * ABC.length) | 0]).join('');
    if (k < 1) requestAnimationFrame(f); else el.textContent = txt; })(t0);
});

/* ═══════ первый экран ═══════ */
const hx = null; /* первый экран теперь в v13.js: ролик по времени, без привязки к прокрутке */
const H = {};
if (hx) {
  H.stage = $('.hx-stage', hx); H.cv = $('.hx-glyphs', hx); H.ctx = H.cv.getContext('2d');
  H.word = $('.hx-word', hx); H.front = $('.hx-front', hx); H.line = $('.hx-line', hx); H.br = $('.hx-br', hx);
  const turn = document.createElement('span'); turn.className = 'hx-turn';
  const d3 = $('.hx-3d', hx); turn.appendChild(d3); turn.appendChild(H.front); H.word.appendChild(turn); H.turn = turn;
  const N = innerWidth < 768 ? 14 : 22;
  for (let k = N; k >= 1; k--) { const l = document.createElement('span'); l.className = 'hx-l'; l.style.setProperty('--i', k); l.innerHTML = H.front.innerHTML; d3.appendChild(l); }
  H.mx = .5; H.my = .5; H.tx = .5; H.ty = .5;
  if (fine) addEventListener('pointermove', e => { H.tx = e.clientX / innerWidth; H.ty = e.clientY / innerHeight; }, {passive: true});
  if (reduced) hx.classList.add('hx--static');
  setTimeout(() => hx.classList.add('ready'), 300);
}
const SETS = [['®', 'Аа', '©'], ['{', 'Б', '}'], ['+', '1', '*'], ['/', '&', '/']];
function sizeHero(){
  if (!hx) return;
  const vw = innerWidth, vh = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  /* слово: при масштабе 1 занимает почти всю ширину, но не весь экран */
  H.word.style.fontSize = '100px'; H.word.style.setProperty('--s', 1);
  const w = Math.max(...$$(vw < 768 ? '.hx-front > span' : '.hx-front', hx).map(s => s.getBoundingClientRect().width)) || 1;
  const fs = 100 * vw * (vw < 768 ? .9 : .84) / w; H.word.style.fontSize = fs.toFixed(1) + 'px';
  H.s0 = Math.min(.2, (H.line.getBoundingClientRect().width || 200) / (vw * .84));
  /* знаки из мелких сегментов */
  const cs = vw < 768 ? 7 : 9; H.cs = cs; H.W = H.stage.clientWidth; H.Hh = H.stage.clientHeight;
  H.cv.width = H.W * dpr; H.cv.height = H.Hh * dpr; H.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cols = Math.ceil(H.W / cs), rows = Math.ceil(H.Hh / cs); H.cols = cols; H.rows = rows;
  const o = document.createElement('canvas'); o.width = cols; o.height = rows; const oc = o.getContext('2d', {willReadFrequently: true});
  const fam = getComputedStyle(document.body).fontFamily;
  H.masks = SETS.map(set => { oc.clearRect(0, 0, cols, rows); oc.fillStyle = '#000'; oc.textAlign = 'center'; oc.textBaseline = 'middle';
    const mob = vw < 768, list = mob ? [set[1]] : set, size = mob ? Math.min(rows * .5, cols * .9) : Math.min(rows * .78, cols * .3);
    oc.font = `500 ${size}px ${fam}`;
    list.forEach((g, i) => { const x = mob ? cols / 2 : cols * (.2 + .3 * i); oc.fillText(g, x, rows * (mob ? .4 : .47)); });
    const d = oc.getImageData(0, 0, cols, rows).data, m = new Uint8Array(cols * rows); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 110 ? 1 : 0; return m; });
  H.th = new Float32Array(cols * rows).map(() => Math.random());
  H.dx = new Float32Array(cols * rows).map(() => (Math.random() - .5) * 2);
  H.dy = new Float32Array(cols * rows).map(() => (Math.random() - .5) * 2);
  H.cur = 0; H.t0 = performance.now();
}
function drawGlyphs(now, p){
  const c = H.ctx, cs = H.cs, cols = H.cols, rows = H.rows; c.clearRect(0, 0, H.W, H.Hh);
  const ga = reduced ? .9 : 1 - clamp((p - .12) / .2); if (ga <= 0) return;
  const hold = 2200, morph = 700, el = now - H.t0;
  if (el > hold + morph) { H.cur = (H.cur + 1) % H.masks.length; H.t0 = now; }
  const m = clamp((now - H.t0 - hold) / morph), a = H.masks[H.cur], b = H.masks[(H.cur + 1) % H.masks.length];
  const spread = ease(clamp((p - .06) / .3)) * 900, sw = Math.max(2, cs * .42), sh = Math.max(3, cs * .72);
  c.fillStyle = `rgba(90,130,255,${(.85 * ga).toFixed(3)})`;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x, on = H.th[i] < m ? b[i] : a[i]; if (!on) continue;
    if (!reduced && Math.random() < .015) continue; /* лёгкое мерцание */
    c.fillRect(x * cs + 1 + H.dx[i] * spread, y * cs + 1 + H.dy[i] * spread, sw, sh);
  }
}
function updHero(now){
  if (!hx) return;
  const pp = reduced ? {p: 1, vis: true} : pin(hx, H.stage); if (!pp.vis) return;
  /* прогресс догоняет прокрутку плавно: сцена проигрывается, а не перематывается */
  if (H.ps == null) H.ps = pp.p; H.ps += (pp.p - H.ps) * .07; const p = Math.abs(pp.p - H.ps) < .0005 ? pp.p : H.ps;
  drawGlyphs(now, reduced ? 0 : p);
  const lo = 1 - clamp((p - .2) / .1), o = reduced ? 1 : clamp((p - .24) / .12);
  const g = ease(clamp((p - .24) / .56)), s = reduced ? 1 : H.s0 + (1 - H.s0) * g, d = reduced ? .6 : ease(clamp((p - .25) / .5));
  H.line.style.opacity = reduced ? 0 : lo;
  if (H.br) H.br.style.opacity = p > .03 ? 0 : '';
  H.word.style.setProperty('--s', s.toFixed(4)); H.word.style.setProperty('--o', o.toFixed(3));
  H.mx += (H.tx - H.mx) * .06; H.my += (H.ty - H.my) * .06;
  const wob = fine ? 0 : Math.sin(now / 1400) * .25;
  H.word.style.setProperty('--dx', (-d * 3.2).toFixed(2) + 'px'); H.word.style.setProperty('--dy', (-d * 2.4).toFixed(2) + 'px');
  H.turn.style.setProperty('--ry', ((H.mx - .5 + wob) * 16 * d).toFixed(2) + 'deg');
  H.turn.style.setProperty('--rx', ((.5 - H.my) * 10 * d).toFixed(2) + 'deg');
}

/* ═══════ галерея-цилиндр ═══════ */
const cyl = $('#cyl');
const C = {};
if (cyl) {
  C.stage = $('.cyl-stage', cyl); C.items = $$('.cyl-it', cyl); C.count = $('.cyl-count b', cyl);
  if (reduced) cyl.classList.add('cyl--static');
}
function sizeCyl(){
  if (!cyl || reduced) return;
  const vw = innerWidth, vh = innerHeight, mob = vw < 768;
  const h = mob ? Math.min(vh * .3, vw * .62) : Math.min(vh * .42, vw * .3); C.h = h; C.stage.style.setProperty('--h', h + 'px');
  let s = 0; const gap = mob ? 12 : 20;
  C.pos = C.items.map(it => { const [a, b] = (it.style.getPropertyValue('--ar') || '1/1').split('/').map(Number), w = h * (a / (b || 1)); const c = s + w / 2; s += w + gap; return {w, c}; });
  C.L = s - gap; C.R = mob ? vw * 1.05 : vw * .82;
  cyl.style.height = (vh + C.L * (mob ? .9 : .6)) + 'px';
}
function updCyl(){
  if (!cyl || reduced) return;
  const {p, vis} = pin(cyl, C.stage); if (!vis) return;
  const S = C.pos[0].c + p * (C.pos[C.pos.length - 1].c - C.pos[0].c), R = C.R;
  let best = 0, bd = 1e9;
  C.items.forEach((it, i) => { const a = (C.pos[i].c - S) / R;
    if (Math.abs(a) > 1.15) { it.style.visibility = 'hidden'; return; }
    it.style.visibility = '';
    const x = R * Math.sin(a), z = R * (1 - Math.cos(a)) * .32;
    it.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${(-a * .7).toFixed(4)}rad)`;
    if (Math.abs(a) < bd) { bd = Math.abs(a); best = i; } });
  if (C.count) C.count.textContent = String(best + 1).padStart(2, '0');
}

/* ═══════ страница «Работы»: сцена ═══════ */
const ws = $('#ws');
const Wk = {};
if (ws) {
  Wk.stage = $('.ws-stage', ws); Wk.cards = $$('.ws-card', ws); Wk.infos = $$('.ws-info', ws); Wk.btns = $$('.ws-list button', ws); Wk.cur = $('.ws-cur', ws); Wk.i = -1;
  Wk.btns.forEach((b, i) => b.addEventListener('click', () => { const r = ws.getBoundingClientRect(), y = scrollY + r.top + (r.height - innerHeight) * (i + .5) / Wk.cards.length;
    scrollTo({top: y, behavior: reduced ? 'auto' : 'smooth'}); }));
}
function setWork(i){
  if (i === Wk.i) return; Wk.i = i;
  Wk.cards.forEach((c, j) => { c.classList.toggle('is-cur', j === i); c.classList.toggle('is-next', j === i + 1); c.classList.toggle('is-prev', j < i); });
  Wk.infos.forEach((c, j) => c.classList.toggle('on', j === i));
  Wk.btns.forEach((c, j) => c.classList.toggle('on', j === i));
  if (Wk.cur) Wk.cur.textContent = i + 1;
}
function updWorks(){
  if (!ws) return;
  if (innerWidth < 900) { setWork(0); return; }
  const {p} = pin(ws, Wk.stage); setWork(Math.min(Wk.cards.length - 1, Math.floor(p * Wk.cards.length * .999)));
}

/* ═══════ лента «Все визуалы» ═══════ */
const zs = $('#zs');
const Z = {};
if (zs) { Z.stage = $('.zs-stage', zs); Z.row = $('.zs-row', zs); if (reduced) zs.classList.add('zs--static'); }
function sizeZs(){ if (!zs || reduced) return; Z.shift = Math.max(0, Z.row.scrollWidth - innerWidth + marginPx() * 2); zs.style.height = (innerHeight + Z.shift * .65) + 'px'; }
function updZs(){ if (!zs || reduced) return; const {p, vis} = pin(zs, Z.stage); if (!vis) return; Z.row.style.transform = `translate3d(${(-Z.shift * p).toFixed(1)}px,0,0)`; }

/* ── цикл ── */
const sizeAll = () => { sizeHero(); sizeCyl(); sizeZs(); };
let dirty = true;
document.addEventListener('scroll', () => { dirty = true; }, {passive: true, capture: true});
addEventListener('resize', () => { sizeAll(); dirty = true; });
function loop(now){
  if (hx) updHero(now);
  if (dirty) { updCyl(); updWorks(); updZs(); dirty = false; }
  requestAnimationFrame(loop);
}
const start = () => { sizeAll(); requestAnimationFrame(loop); };
(document.fonts && document.fonts.ready) ? document.fonts.ready.then(start) : addEventListener('load', start);
addEventListener('load', () => { sizeAll(); dirty = true; });
})();

/* v13: галерея-цилиндр на WebGL (как revaprasetya.com), спираль работ, пиксельные надписи, мелочи первого экрана. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const fam = () => getComputedStyle(document.body).fontFamily;

/* ── список работ: у строки без картинки (сайт) превью у курсора не показываем ── */
const pv = $('.wx-pv');
if (pv) $$('.wx-row:not([data-img])').forEach(r => r.addEventListener('mouseenter', () => pv.classList.remove('on')));

/* ── первый экран: «Листайте» исчезает, как только начали листать ── */
const hint = $('.hx-hint'), hx = $('.hx');
if (hint && hx) {
  const upd = () => { hint.style.opacity = hx.getBoundingClientRect().top < -40 ? '0' : ''; };
  document.addEventListener('scroll', upd, {passive: true, capture: true}); upd();
}

/* ═══════════ галерея-цилиндр ═══════════
   Зритель стоит внутри цилиндра: в центре кадр ровный, к краям картинки растут, растягиваются,
   размываются с цветными краями и уходят «за голову». Блок высотой в один экран: вертикальная прокрутка
   страницы проходит насквозь и только подталкивает ленту. Листать: перетаскиванием, тачпадом вбок, стрелками. */
const VS = `
attribute vec2 aP;
uniform vec2 uView; uniform float uC, uW, uH, uR, uBand, uPivot;
varying vec2 vUv; varying float vA; varying vec2 vLoc;
void main(){
  float s = uC + (aP.x - .5) * uW;
  float a = clamp(s / uR, -1.42, 1.42);
  float k = 1. / cos(a);
  float x = uR * tan(a);
  float p0 = (uPivot - .5) * uH;
  float yl = (aP.y - .5) * uH;
  float y = uBand + p0 + (yl - p0) * k;
  vec2 px = vec2(uView.x * .5 + x, y);
  gl_Position = vec4(px.x / uView.x * 2. - 1., 1. - px.y / uView.y * 2., 0., 1.);
  vUv = vec2(aP.x, aP.y); vA = s / uR; vLoc = (aP - .5) * vec2(uW, uH);
}`;
const FS = `
precision highp float;
uniform sampler2D uT; uniform float uW, uH, uRad, uA0, uA1, uFade;
varying vec2 vUv; varying float vA; varying vec2 vLoc;
vec3 tap(vec2 uv, float o, float ch){
  return vec3(texture2D(uT, uv + vec2(o * ch, 0.)).r, texture2D(uT, uv).g, texture2D(uT, uv - vec2(o * ch, 0.)).b);
}
void main(){
  vec2 q = abs(vLoc) - vec2(uW, uH) * .5 + uRad;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uRad;
  float m = clamp(.5 - d, 0., 1.);
  float t = smoothstep(uA0, uA1, abs(vA));
  float o = t * .018;
  vec3 c = vec3(0.);
  c += tap(vUv + vec2(-3. * o, 0.), o * .9, 1.) * .1;
  c += tap(vUv + vec2(-2. * o, 0.), o * .9, 1.) * .14;
  c += tap(vUv + vec2(-1. * o, 0.), o * .9, 1.) * .17;
  c += tap(vUv, o * .9, 1.) * .18;
  c += tap(vUv + vec2(1. * o, 0.), o * .9, 1.) * .17;
  c += tap(vUv + vec2(2. * o, 0.), o * .9, 1.) * .14;
  c += tap(vUv + vec2(3. * o, 0.), o * .9, 1.) * .1;
  float a = m * (1. - smoothstep(1.15, 1.38, abs(vA))) * uFade;
  gl_FragColor = vec4(c * a, a);
}`;

function stubTexture(text, ar){
  const [a, b] = ar.split('/').map(Number), w = 900, h = Math.round(w * b / a), c = document.createElement('canvas');
  c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = '#E7EDF6'; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(11,26,51,.06)'; x.lineWidth = 1.5;
  for (let i = -h; i < w; i += 22) { x.beginPath(); x.moveTo(i, h); x.lineTo(i + h, 0); x.stroke(); }
  x.fillStyle = '#4A5872'; x.font = `500 26px ${fam()}`; x.fillText('ЗАГЛУШКА', 36, h - 80);
  x.font = `400 34px ${fam()}`; x.fillText(text, 36, h - 36);
  return c;
}

function Cylinder(sec){
  const stage = $('.cg-stage', sec), cv = $('.cg-canvas', sec), title = $('.cg-title', sec), cnt = $('.cg-count b', sec);
  const lis = $$('.cg-it', sec);
  if (reduced || !lis.length) return;
  const gl = cv.getContext('webgl', {premultipliedAlpha: true, antialias: true, alpha: true});
  if (!gl) return;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  sec.classList.add('gl');
  /* полоска из 80 колонок: изгиб получается плавным */
  const SEG = 80, v = [];
  for (let i = 0; i <= SEG; i++) { const x = i / SEG; v.push(x, 0, x, 1); }
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  const aP = gl.getAttribLocation(pr, 'aP'); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uView', 'uC', 'uW', 'uH', 'uR', 'uBand', 'uPivot', 'uT', 'uRad', 'uA0', 'uA1', 'uFade'].forEach(n => U[n] = gl.getUniformLocation(pr, n));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const mkTex = src => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, val]) => gl.texParameteri(gl.TEXTURE_2D, k, val));
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([231, 237, 246, 255]));
    return t; };
  const items = lis.map(li => {
    const [a, b] = (li.dataset.ar || '1/1').split('/').map(Number);
    const it = {li, ar: a / (b || 1), href: (li.querySelector('a') || {}).href, tex: mkTex(null), fade: 0, ready: false};
    if (li.dataset.stub) { gl.bindTexture(gl.TEXTURE_2D, it.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, stubTexture(li.dataset.stub, li.dataset.ar)); it.ready = true; }
    else { const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, it.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); it.ready = true; };
      im.src = li.querySelector('img').getAttribute('src'); }
    return it;
  });

  const S = {O: 0, vel: 0, W: 0, H: 0, dpr: 1, on: false, drag: null, last: performance.now()};
  function size(){
    const vw = stage.clientWidth, vh = stage.clientHeight, mob = innerWidth < 768;
    S.dpr = Math.min(2, devicePixelRatio || 1); S.W = vw; S.H = vh;
    cv.width = Math.round(vw * S.dpr); cv.height = Math.round(vh * S.dpr);
    S.h = mob ? Math.min(vh * .4, vw * .68) : Math.min(vh * .54, vw * .27);
    S.R = vw * (mob ? .62 : .6);
    S.band = vh * (mob ? .58 : .55);
    S.gap = mob ? 12 : 26;
    let s = 0; items.forEach(it => { it.w = S.h * it.ar; it.c = s + it.w / 2; s += it.w + S.gap; }); S.L = s;
    /* заголовок уходит под фотографии: низ букв перекрыт верхом ленты */
    const st = stage.offsetTop, th = title.offsetHeight;
    title.style.setProperty('--ty', Math.max(st - th * .35, st + S.band - S.h / 2 - th * (mob ? .97 : .8)) + 'px');
  }
  const rel = it => { const L = S.L; let r = it.c - S.O; r = ((r + L / 2) % L + L) % L - L / 2; return r; };
  function draw(now){
    const dt = Math.min(48, now - S.last); S.last = now;
    if (!S.drag) { S.O += S.vel * dt / 16 + (dt / 16) * .45; S.vel *= Math.pow(.93, dt / 16); }
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uView, S.W, S.H); gl.uniform1f(U.uR, S.R); gl.uniform1f(U.uBand, S.band); gl.uniform1f(U.uPivot, .86);
    gl.uniform1f(U.uH, S.h); gl.uniform1f(U.uRad, 14); gl.uniform1f(U.uA0, .3); gl.uniform1f(U.uA1, .9);
    let best = 0, bd = 1e9;
    items.forEach((it, i) => {
      const r = rel(it); if (Math.abs(r) - it.w / 2 > S.R * 1.42) return;
      if (Math.abs(r) < bd) { bd = Math.abs(r); best = i; }
      if (it.ready) it.fade = Math.min(1, it.fade + dt / 400);
      gl.bindTexture(gl.TEXTURE_2D, it.tex);
      gl.uniform1f(U.uC, r); gl.uniform1f(U.uW, it.w); gl.uniform1f(U.uFade, .25 + .75 * it.fade);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2);
    });
    if (cnt) { const t = String(best + 1); if (cnt.textContent !== t) cnt.textContent = t; }
    if (S.on) requestAnimationFrame(draw);
  }
  /* какой кадр под курсором: обратное преобразование угла */
  function pick(cx, cy){
    const r = stage.getBoundingClientRect(), x = cx - r.left - S.W / 2, a = Math.atan(x / S.R), s = a * S.R, k = 1 / Math.cos(a);
    const y = cy - r.top, p0 = (.86 - .5) * S.h, top = S.band + p0 + (-S.h / 2 - p0) * k, bot = S.band + p0 + (S.h / 2 - p0) * k;
    if (y < top || y > bot) return null;
    return items.find(it => Math.abs(rel(it) - s) <= it.w / 2) || null;
  }
  /* перетаскивание */
  stage.addEventListener('pointerdown', e => { if (e.button !== 0) return; S.drag = {x: e.clientX, y: e.clientY, last: e.clientX, t: performance.now(), moved: 0, id: e.pointerId}; S.vel = 0; });
  addEventListener('pointermove', e => {
    if (S.drag && e.pointerId === S.drag.id) {
      const dx = e.clientX - S.drag.last; S.drag.last = e.clientX; S.drag.moved += Math.abs(dx);
      if (S.drag.moved > 6 && !stage.classList.contains('drag')) { stage.classList.add('drag'); try { stage.setPointerCapture(e.pointerId); } catch (err) {} }
      S.O -= dx * 1.15; const now = performance.now(); S.vel = -dx * 1.15 * 16 / Math.max(8, now - S.drag.t) * .9; S.drag.t = now;
    } else if (e.pointerType === 'mouse' && S.on) {
      const it = pick(e.clientX, e.clientY);
      if (it && it.href) stage.dataset.cursor = 'view'; else delete stage.dataset.cursor;
    }
  }, {passive: true});
  const up = e => { if (!S.drag || e.pointerId !== S.drag.id) return;
    const moved = S.drag.moved; S.drag = null; stage.classList.remove('drag');
    if (moved < 6 && e.type === 'pointerup') { const it = pick(e.clientX, e.clientY); if (it && it.href) location.href = it.href; } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  /* тачпад вбок листает ленту; вертикальная прокрутка страницы проходит насквозь */
  stage.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); S.vel += e.deltaX * .12; } }, {passive: false});
  let lastY = scrollY;
  document.addEventListener('scroll', () => { const y = scrollY, d = y - lastY; lastY = y; if (S.on) S.vel += d * .035; }, {passive: true, capture: true});
  stage.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { S.vel += 14; e.preventDefault(); } if (e.key === 'ArrowLeft') { S.vel -= 14; e.preventDefault(); } });
  /* рисуем только когда блок виден */
  new IntersectionObserver(es => es.forEach(en => { const was = S.on; S.on = en.isIntersecting; if (S.on && !was) { S.last = performance.now(); requestAnimationFrame(draw); } }), {rootMargin: '100px'}).observe(sec);
  addEventListener('resize', size);
  size(); S.O = items[0].c - S.W * .18;
  (document.fonts && document.fonts.ready || Promise.resolve()).then(size);
}
$$('.cg').forEach(Cylinder);

/* ═══════════ страница «Работы»: спираль ═══════════
   Карточки идут по спирали вокруг вертикальной оси: следующая выезжает справа снизу, текущая стоит ровно,
   пропорции обложки не меняются. Дальние карточки размыты и тонут в фоне. */
const tw = $('#tw');
if (tw) {
  const items = $$('.tw-item', tw), cards = items.map(i => $('.tw-card', i)), shades = items.map(i => $('.tw-shade', i));
  const names = $$('.tw-name', tw), titles = $$('.tw-title', tw), details = $$('.tw-detail', tw), cur = $('.tw-cur', tw), list = $('.tw-list', tw);
  const n = items.length; let tgt = 0, now = 0, act = -1, raf = 0;
  const STEP = 38 * Math.PI / 180;
  const u = () => Math.min(innerWidth, 1680) / 1440;
  function target(){ const r = tw.getBoundingClientRect(), span = r.height - innerHeight; return clamp(-r.top / Math.max(1, span)) * (n - 1); }
  function setActive(i){
    if (i === act) return; act = i;
    names.forEach((b, j) => b.classList.toggle('on', j === i));
    titles.forEach((t, j) => t.classList.toggle('on', j === i));
    details.forEach((t, j) => t.classList.toggle('on', j === i));
    if (list) list.style.setProperty('--li', i);
    if (cur) cur.textContent = i + 1;
  }
  function render(){
    const k0 = u(), R = 860 * k0, DY = 215 * k0, D = 150 * k0;
    items.forEach((it, i) => {
      const k = i - now, ak = Math.abs(k);
      if (k < -1.9 || k > 6.5) { it.style.visibility = 'hidden'; return; }
      const th = k * STEP, x = R * Math.sin(th), z = R * (Math.cos(th) - 1) - D * Math.max(0, ak - 1), y = k * DY;
      it.style.visibility = 'visible';
      it.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${(th * 180 / Math.PI).toFixed(2)}deg)`;
      const blur = ak <= 1 ? 4.25 * ak : Math.min(14, 4.25 + 5 * (ak - 1));
      it.style.filter = blur > .2 ? `blur(${blur.toFixed(2)}px)` : 'none';
      it.style.opacity = k < -1 ? clamp(1 - (-k - 1) / .9).toFixed(3) : 1;
      it.style.zIndex = Math.round(2000 + z);
      it.style.pointerEvents = ak < .3 ? 'auto' : 'none';
      cards[i].classList.toggle('back', Math.cos(th) < 0);
      shades[i].style.opacity = k > 0 ? clamp((ak - .9) * .25, 0, .75).toFixed(3) : 0;
    });
    setActive(clamp(Math.round(now), 0, n - 1));
  }
  function loop(){
    now += (tgt - now) * .1;
    if (Math.abs(tgt - now) < .0005) now = tgt;
    render();
    raf = now !== tgt ? requestAnimationFrame(loop) : 0;
  }
  const kick = () => { if (innerWidth < 900) { items.forEach(i => { i.style.cssText = ''; }); setActive(0); return; }
    tgt = reduced ? Math.round(target()) : target(); if (reduced) { now = tgt; render(); return; } if (!raf) raf = requestAnimationFrame(loop); };
  document.addEventListener('scroll', kick, {passive: true, capture: true});
  addEventListener('resize', () => { render(); kick(); });
  names.forEach((b, i) => b.addEventListener('click', () => {
    const r = tw.getBoundingClientRect(), y = scrollY + r.top + (r.height - innerHeight) * (n > 1 ? i / (n - 1) : 0);
    scrollTo({top: y + 2, behavior: reduced ? 'auto' : 'smooth'});
  }));
  tgt = now = target(); render(); kick();
}

/* ═══════════ баллончик ═══════════
   Надписи краской из баллончика: сопло проходит по буквам зигзагом, краска ложится облачками с крапом,
   по краям туман, снизу стекают подтёки. После этого курсором можно «брызгать» поверх, след тает.
   Где используется: первый экран (data-spray-hero), подвал (data-spray="Valeria Mesh"), контакты (data-spray="Привет"). */
const PAINT = '#5A82FF';
function Spray(cv, kind){
  const ctx = cv.getContext('2d');
  const L = {mask: document.createElement('canvas'), paint: document.createElement('canvas'), pm: document.createElement('canvas'),
             mist: document.createElement('canvas'), drip: document.createElement('canvas'), cur: document.createElement('canvas')};
  const S = {t0: null, done: false, started: false, mx: -1e4, my: -1e4, last: null, dirtyCur: false};
  const host = kind === 'hero' ? cv.parentElement : cv.parentElement;
  /* спрайт облачка краски */
  const puff = document.createElement('canvas'); puff.width = puff.height = 64;
  { const p = puff.getContext('2d'), g = p.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(90,130,255,1)'); g.addColorStop(.45, 'rgba(90,130,255,.55)'); g.addColorStop(1, 'rgba(90,130,255,0)');
    p.fillStyle = g; p.fillRect(0, 0, 64, 64); }
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  function layout(W, H, mob){
    const t = document.createElement('canvas').getContext('2d'); t.font = `500 100px ${fam()}`; t.letterSpacing = '-5px';
    if (kind === 'hero') {
      const info = $('.hx-info'), stage = cv.parentElement, lines = ['Бренд-', 'дизайнер'];
      const w100 = Math.max(...lines.map(l => t.measureText(l).width));
      const sr = stage.getBoundingClientRect(), infoTop = info ? info.offsetTop : H * .8, ov = mob ? .12 : .1;
      const fsMax = (infoTop - 84) / (.92 + .74 - ov);
      const fs = Math.min(100 * W * (mob ? 1.1 : 1.08) / w100, fsMax), target = fs * w100 / 100, lh = fs * .92;
      const last = infoTop + fs * ov; return {fs, lines, x: (W - target) / 2, base: lines.map((_, i) => last - lh * (lines.length - 1 - i))};
    }
    const word = cv.dataset.spray, w100 = t.measureText(word).width;
    if (kind === 'foot') { const fs = 100 * W * .985 / w100; return {fs, lines: [word], x: (W - fs * w100 / 100) / 2, base: [fs * .8], H: Math.ceil(fs * 1.25)}; }
    const fs = Math.min(H * .42, 100 * W * .86 / w100); /* контакты: по центру, выше заголовка */
    return {fs, lines: [word], x: (W - fs * w100 / 100) / 2, base: [H * (mob ? .4 : .46)]};
  }
  function size(){
    const mob = innerWidth < 768, k = Math.min(1.5, devicePixelRatio || 1);
    const W = cv.getBoundingClientRect().width || cv.parentElement.clientWidth;
    let H = kind === 'foot' ? 0 : (cv.getBoundingClientRect().height || cv.parentElement.clientHeight);
    const lay = layout(W, H, mob); if (kind === 'foot') { H = lay.H; cv.style.height = H + 'px'; }
    S.W = W; S.H = H; S.k = k; S.lay = lay;
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    Object.values(L).forEach(c => { c.width = cv.width; c.height = cv.height; });
    /* маска букв */
    const m = L.mask.getContext('2d'); m.setTransform(k, 0, 0, k, 0, 0); m.fillStyle = '#000';
    m.font = `500 ${lay.fs}px ${fam()}`; m.letterSpacing = (-.05 * lay.fs) + 'px'; m.textBaseline = 'alphabetic';
    S.rows = lay.lines.map((l, i) => { m.fillText(l, lay.x, lay.base[i]); const mt = m.measureText(l);
      return {x0: lay.x, x1: lay.x + mt.width, y0: lay.base[i] - mt.actualBoundingBoxAscent, y1: lay.base[i] + mt.actualBoundingBoxDescent}; });
    /* сопло: радиус и путь */
    S.r = Math.max(7, lay.fs * .085);
    const tot = S.rows.reduce((a, r) => a + (r.x1 - r.x0), 0); let acc = 0;
    const PAINT_MS = kind === 'hero' ? 2600 : 1800;
    S.rows.forEach(r => { r.ta = acc / tot * PAINT_MS; acc += r.x1 - r.x0; r.tb = acc / tot * PAINT_MS; });
    S.T = PAINT_MS;
    /* подтёки: низы букв */
    const d = m.getImageData(0, 0, L.mask.width, L.mask.height).data, MW = L.mask.width, cand = [];
    for (let y = 2; y < L.mask.height - 3; y += 2) for (let x = 0; x < MW; x += 3)
      if (d[(y * MW + x) * 4 + 3] > 200 && d[((y + 3) * MW + x) * 4 + 3] < 20) cand.push([x / k, y / k]);
    const nd = Math.round(tot / (lay.fs * (kind === 'foot' ? .55 : .7)));
    S.drips = []; for (let i = 0; i < nd && cand.length; i++) { const c = cand[(Math.random() * cand.length) | 0];
      const row = S.rows.find(r => c[0] >= r.x0 - 2 && c[0] <= r.x1 + 2) || S.rows[0];
      S.drips.push({x: c[0], y: c[1] - 1, len: lay.fs * (.08 + Math.random() * (kind === 'foot' ? .18 : .32)), w: Math.max(1.6, lay.fs * (.014 + Math.random() * .018)),
        t: row.ta + (c[0] - row.x0) / Math.max(1, row.x1 - row.x0) * (row.tb - row.ta) + 250 + Math.random() * 500, dur: 900 + Math.random() * 1300}); }
    ['paint', 'mist', 'drip', 'cur', 'pm'].forEach(n => L[n].getContext('2d').clearRect(0, 0, cv.width, cv.height));
    S.prev = null; S.done = false; if (S.started) { if (reduced) finishNow(); else S.t0 = performance.now(); }
    render(performance.now());
  }
  /* одно облачко краски + крап; туман ложится вне маски */
  function spray(x, y, r, a){
    const p = L.paint.getContext('2d'), m = L.mist.getContext('2d'), k = S.k;
    p.setTransform(k, 0, 0, k, 0, 0); m.setTransform(k, 0, 0, k, 0, 0);
    const rr = r * (.9 + Math.random() * .35); p.globalAlpha = a; p.drawImage(puff, x - rr, y - rr, rr * 2, rr * 2);
    p.fillStyle = PAINT; m.fillStyle = PAINT;
    for (let i = 0; i < 14; i++) { const dx = gauss() * r * .7, dy = gauss() * r * .7, s = .7 + Math.random() * 1.3; p.globalAlpha = .9; p.fillRect(x + dx, y + dy, s, s); }
    if (Math.random() < .5) { const dx = gauss() * r * 1.1, dy = gauss() * r * 1.1, s = .6 + Math.random() * 1.1; m.globalAlpha = .25 + Math.random() * .25; m.fillRect(x + dx, y + dy, s, s); }
    m.globalAlpha = .008; m.drawImage(puff, x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
    p.globalAlpha = 1; m.globalAlpha = 1;
  }
  const nozzle = t => { /* где сопло в момент t */
    const row = S.rows.find(r => t <= r.tb) || S.rows[S.rows.length - 1];
    const q = clamp((t - row.ta) / Math.max(1, row.tb - row.ta)), r = S.r;
    const x = row.x0 - r * .3 + (row.x1 - row.x0 + r * .6) * q;
    const ph = (x - row.x0) / (r * 1.15) * Math.PI;
    const y = row.y0 + (row.y1 - row.y0) * (.5 - .5 * Math.cos(ph)); return {x, y, row};
  };
  function step(now){
    const t = now - S.t0;
    if (t <= S.T + 16) { /* краска по пути сопла от прошлого кадра до этого */
      const a = S.prev == null ? 0 : S.prev, b = Math.min(t, S.T), n = Math.max(1, Math.ceil((b - a) / 4));
      for (let i = 1; i <= n; i++) { const p = nozzle(a + (b - a) * i / n); spray(p.x, p.y, S.r, .5); }
      S.prev = b; S.noz = nozzle(b);
    } else S.noz = null;
    /* подтёки */
    const dc = L.drip.getContext('2d'); dc.setTransform(S.k, 0, 0, S.k, 0, 0); dc.clearRect(0, 0, S.W, S.H); dc.fillStyle = PAINT;
    let grow = false;
    S.drips.forEach(dr => { const q = clamp((t - dr.t) / dr.dur); if (q <= 0) { grow = true; return; } if (q < 1) grow = true;
      const e = 1 - Math.pow(1 - q, 2.4), y2 = dr.y + dr.len * e;
      dc.fillRect(dr.x - dr.w / 2, dr.y - 1, dr.w, y2 - dr.y + 1); dc.beginPath(); dc.arc(dr.x, y2, dr.w * .78, 0, Math.PI * 2); dc.fill(); });
    if (t > S.T + 16 && !grow) S.done = true;
  }
  function finishNow(){ S.t0 = performance.now() - 1e6; S.prev = null;
    for (let t = 0; t <= S.T; t += 4) { const p = nozzle(t); spray(p.x, p.y, S.r, .5); } S.prev = S.T; step(performance.now()); S.done = true; }
  function render(now){
    const k = S.k; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    if (!S.started) return;
    const pm = L.pm.getContext('2d'); pm.globalCompositeOperation = 'source-over'; pm.clearRect(0, 0, cv.width, cv.height);
    pm.drawImage(L.paint, 0, 0); pm.globalCompositeOperation = 'destination-in'; pm.drawImage(L.mask, 0, 0); pm.globalCompositeOperation = 'source-over';
    ctx.drawImage(L.mist, 0, 0); ctx.drawImage(L.drip, 0, 0); ctx.drawImage(L.pm, 0, 0); ctx.drawImage(L.cur, 0, 0);
    if (S.noz) { const g = ctx.createRadialGradient(S.noz.x * k, S.noz.y * k, 0, S.noz.x * k, S.noz.y * k, S.r * 1.4 * k);
      g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g;
      ctx.fillRect(S.noz.x * k - S.r * 1.4 * k, S.noz.y * k - S.r * 1.4 * k, S.r * 2.8 * k, S.r * 2.8 * k); }
  }
  /* курсор-баллончик: брызги поверх, медленно тают */
  const cr = () => Math.max(9, S.r * .5);
  function curSpray(x, y){ const c = L.cur.getContext('2d'), k = S.k, r = cr(); c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = PAINT;
    c.globalAlpha = .12; c.drawImage(puff, x - r, y - r, r * 2, r * 2);
    for (let i = 0; i < 10; i++) { const s = .6 + Math.random() * 1.2; c.globalAlpha = .4 + Math.random() * .4; c.fillRect(x + gauss() * r * .6, y + gauss() * r * .6, s, s); }
    c.globalAlpha = 1; S.dirtyCur = true; }
  function fadeCur(){ const c = L.cur.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-out';
    c.globalAlpha = .025; c.fillRect(0, 0, L.cur.width, L.cur.height); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  let vis = false, curLife = 0;
  function loop(now){
    if (!vis) { S.raf = 0; return; }
    if (S.started && !S.done) step(now);
    if (S.dirtyCur || curLife > 0) { fadeCur(); curLife = S.dirtyCur ? 160 : curLife - 1; S.dirtyCur = false; }
    render(now);
    S.raf = (S.started && !S.done) || curLife > 0 ? requestAnimationFrame(loop) : 0;
  }
  const kick = () => { if (!S.raf && vis) S.raf = requestAnimationFrame(loop); };
  function start(){ if (S.started) return; S.started = true; if (reduced) { finishNow(); render(); return; } S.t0 = performance.now(); S.prev = null; kick(); }
  host.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !S.done) return; const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top; if (x < 0 || y < 0 || x > S.W || y > S.H) return;
    if (S.last) { const dx = x - S.last[0], dy = y - S.last[1], n = Math.min(12, Math.ceil(Math.hypot(dx, dy) / 6)); for (let i = 1; i <= n; i++) curSpray(S.last[0] + dx * i / n, S.last[1] + dy * i / n); }
    else curSpray(x, y); S.last = [x, y]; kick(); }, {passive: true});
  host.addEventListener('pointerleave', () => { S.last = null; });
  new IntersectionObserver(es => es.forEach(en => { vis = en.isIntersecting;
    if (vis && kind !== 'hero' && en.intersectionRatio > .25) start(); kick(); }), {threshold: [0, .3]}).observe(cv);
  let lw = innerWidth, rt; addEventListener('resize', () => { if (innerWidth === lw && kind === 'hero') return; lw = innerWidth; clearTimeout(rt); rt = setTimeout(size, 160); });
  (document.fonts && document.fonts.ready || Promise.resolve()).then(() => { size();
    if (kind === 'hero') { /* после экрана загрузки */
      const go = () => setTimeout(start, 350);
      if (!$('#pl')) go(); else { const mo = new MutationObserver(() => { if (document.body.classList.contains('is-in')) { mo.disconnect(); go(); } }); mo.observe(document.body, {attributes: true, attributeFilter: ['class']}); if (document.body.classList.contains('is-in')) { mo.disconnect(); go(); } }
    } });
}
{ const hx = $('.hx'), stage = $('.hx-stage');
  if (hx && stage) { const cv = document.createElement('canvas'); cv.className = 'hx-px'; cv.setAttribute('aria-hidden', 'true');
    stage.insertBefore(cv, $('.hx-info') || null); hx.classList.add('hx--px', 'hx--film'); setTimeout(() => hx.classList.add('ready'), 300); Spray(cv, 'hero'); } }
$$('canvas[data-spray]').forEach(cv => Spray(cv, cv.closest('.foot-px') ? 'foot' : 'contact'));

/* ═══════════ стикеры в «Обо мне»: можно двигать ═══════════ */
$$('.me-stk').forEach(st => {
  let sx, sy, ox = 0, oy = 0, drag = false;
  st.addEventListener('pointerdown', e => { drag = true; sx = e.clientX - ox; sy = e.clientY - oy; st.setPointerCapture(e.pointerId); st.classList.add('grab'); });
  st.addEventListener('pointermove', e => { if (!drag) return; ox = e.clientX - sx; oy = e.clientY - sy; st.style.translate = `${ox}px ${oy}px`; });
  const up = () => { drag = false; st.classList.remove('grab'); };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
});

})();
