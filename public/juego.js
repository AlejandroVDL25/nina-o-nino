// ¿Niña o Niño? · juego de revelación con marcador en vivo.
const SEGUNDOS = 20;

const $ = id => document.getElementById(id);
const todos = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const azar = (a, b) => a + Math.random() * (b - a);

// ---------- memoria de este celular ----------
const LLAVE = 'nina-o-nino-vivo';
let mem = { yo: {}, cola: {}, sonido: true };
try { mem = Object.assign(mem, JSON.parse(localStorage.getItem(LLAVE) || '{}')); } catch {}
const PRUEBAS = 1; // al subir este número, cada celular olvida el resultado de las pruebas; los votos no se tocan
const guarda = () => { try { localStorage.setItem(LLAVE, JSON.stringify(mem)); } catch {} };
if (mem.pruebas !== PRUEBAS) { delete mem.fue; delete mem.todos; mem.pruebas = PRUEBAS; guarda(); }
const enlace = () => location.origin + '/';
const whats = t => 'https://wa.me/?text=' + encodeURIComponent(t);

// ---------- sonido ----------
let ac;
const audio = () => { if (!mem.sonido) return null; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { return null; } return ac; };
function pop(alto = 1) {
  const a = audio(); if (!a) return; const t = a.currentTime, g = a.createGain(), o = a.createOscillator(), n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * .06, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  n.buffer = b; g.gain.setValueAtTime(.28, t); g.gain.exponentialRampToValueAtTime(.001, t + .14); o.frequency.setValueAtTime(520 * alto, t); o.frequency.exponentialRampToValueAtTime(130, t + .12); o.connect(g); n.connect(g); g.connect(a.destination); o.start(t); o.stop(t + .15); n.start(t);
}
function nota(f, cuando = 0, dur = .9, vol = .16) {
  const a = audio(); if (!a) return; const t = a.currentTime + cuando;
  for (const [m, v] of [[1, 1], [2, .3], [3.01, .14]]) { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + dur / m ** .4); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .1); }
}
const campanas = l => l.forEach((f, i) => nota(f, i * .11));
const pintaSonido = () => { $('sonido').setAttribute('aria-pressed', mem.sonido); $('ondas').setAttribute('d', mem.sonido ? 'M16.5 9a4 4 0 010 6M19 6.500a8 8 0 010 11' : 'M16.500 9.500l5 5M21.500 9.500l-5 5'); };
$('sonido').onclick = () => { mem.sonido = !mem.sonido; guarda(); pintaSonido(); if (mem.sonido) nota(660); };
pintaSonido();

// ---------- confeti ----------
const fx = $('fx'), cx = fx.getContext('2d'); let ps = [], fxOn = false;
const mide = () => { const r = Math.min(2, devicePixelRatio || 1); fx.width = innerWidth * r; fx.height = innerHeight * r; cx.setTransform(r, 0, 0, r, 0, 0); };
addEventListener('resize', mide); mide(); fx.hidden = true;
function lanza(x, y, colores, n, fuerza, vida = 1) {
  if (quieto) n = Math.min(n, 12);
  for (let i = 0; i < n; i++) { const a = azar(0, 6.283), v = fuerza * azar(.25, 1); ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - fuerza * .35, c: colores[i % colores.length], s: azar(5, 11), g: azar(0, 6), w: azar(-9, 9), t: 0, d: vida * azar(.7, 1.3), r: i % 3 }); }
  if (!fxOn) { fxOn = true; fx.hidden = false; last = performance.now(); requestAnimationFrame(pinta); }
}
let last = 0;
function pinta(ahora) {
  const dt = Math.min(.05, (ahora - last) / 1000); last = ahora; cx.clearRect(0, 0, innerWidth, innerHeight);
  ps = ps.filter(p => (p.t += dt) < p.d && p.y < innerHeight + 30);
  for (const p of ps) { p.vy += 620 * dt; p.vx *= 1 - 1.5 * dt; p.vy *= 1 - 1.1 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.g += p.w * dt; cx.save(); cx.globalAlpha = Math.min(1, (p.d - p.t) * 2.5); cx.translate(p.x, p.y); cx.rotate(p.g); cx.fillStyle = p.c; if (p.r) cx.fillRect(-p.s / 2, -p.s / 2 * Math.cos(p.g * 1.7), p.s, p.s * Math.cos(p.g * 1.7)); else { cx.beginPath(); cx.arc(0, 0, p.s / 2, 0, 7); cx.fill(); } cx.restore(); }
  if (ps.length) requestAnimationFrame(pinta); else { fxOn = false; cx.clearRect(0, 0, innerWidth, innerHeight); fx.hidden = true; }
}
const TONOS = { 'niña': ['#f59dbf', '#fbd0e0', '#fffafc', '#e2658f', '#f3d49a'], 'niño': ['#85bdf0', '#cde5fa', '#fffafc', '#4590d6', '#f3d49a'] };

// ---------- el corazón del osito late ----------
const FR = [0, 1, 2, 3].map(i => { const m = new Image(); m.src = `img/oso${i}.webp?v=3`; return m; });
if (!quieto) { let k = 0; const s = [0, 2, 3, 2, 1, 0, 1, 0, 0, 0]; setInterval(() => { if (Escena.ok) return; k = (k + 1) % s.length; for (const o of todos('.late')) if (o.offsetParent) o.src = FR[s[k]].src; }, 95); }

// ---------- pantallas ----------
const VUELTA = { pistas: 'inicio', globos: 'pistas', voto: 'inicio', extras: 'voto', boleto: 'inicio', marcador: 'inicio', codigo: 'inicio', papas: 'inicio', guardian: 'inicio', revela: 'inicio' };
let actual = 'inicio', colu = null, tinta = 0;
function ir(p) {
  if (!$(p) || (p === 'papas' && !mem.clave)) p = 'inicio';
  if (p !== 'globos') pararGlobos();
  todos('.pantalla').forEach(s => s.hidden = s.id !== p); actual = p; $(p).scrollTop = 0; $('atras').hidden = p === 'inicio';
  if (p === 'inicio') { $('nombre').value ||= mem.yo.nombre || ''; $('b-miboleto').hidden = !mem.yo.voto; $('b-papas').hidden = !mem.clave; }
  if (p === 'pistas') empezarPistas(); if (p === 'globos') { $('g-antes').hidden = false; $('g-despues').hidden = true; }
  if (p === 'voto') pintaVoto(); if (p === 'boleto') pintaBoleto(); if (p === 'papas') pintaPapas(); if (p === 'codigo') $('e-codigo').hidden = true;
  colu = $(p).querySelector('.columna:not([hidden])'); Escena.decoran = !/^(globos|voto|revela)$/.test(p); Escena.rapido = p === 'globos'; if (p !== 'revela') tinta = 0; Escena.acomoda();
  if (p === 'marcador') { $('b-jugar').hidden = !!mem.yo.voto; pintaMarcador(); } mira();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) ir(b.dataset.ir); });
$('atras').onclick = () => { $('lluvia').textContent = ''; ir(VUELTA[actual] || 'inicio'); };
let tAviso; const avisa = (t, ms = 2600) => { quitado = null; $('aviso').textContent = t; $('aviso').hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => $('aviso').hidden = true, ms); };
async function copia(t) { try { await navigator.clipboard.writeText(t); avisa('Copiado'); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); avisa(ok ? 'Copiado' : 'No se pudo copiar'); } }

$('f-inicio').onsubmit = e => { e.preventDefault(); const n = $('nombre').value.trim(); if (!n) return; if (mem.yo.voto && clave(n) !== clave(mem.yo.nombre || '')) mem.yo = {}; mem.yo.nombre = n; guarda(); campanas([523, 659, 784]); ir('pistas'); };
$('b-miboleto').onclick = () => ir('boleto');

// ---------- pistas de la abuela ----------
const L = 'fill="none" stroke="#332f4b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
const dib = x => `<svg viewBox="0 0 120 100" aria-hidden="true">${x}</svg>`;
const CORAZON = `<path d="M60 92C18 64 12 42 22 27c9-13 29-12 38 5z" fill="#f7a9c4"/><path d="M60 92V32c9-17 29-18 38-5 10 15 4 37-38 65z" fill="#97caf3"/><path d="M60 92C18 64 12 42 22 27c9-13 29-12 38 5 9-17 29-18 38-5 10 15 4 37-38 65z" ${L}/>`;
const D = {
  dulce: dib(`<path d="M34 52h52l-8 38H42z" fill="#f9b6cb"/><path d="M48 52l4 38M60 52v38M72 52l-4 38" ${L} stroke-width="3" opacity=".35"/><path d="M28 52c-4-14 8-20 14-19 2-14 32-16 36-2 12-2 20 12 14 21z" fill="#fff3df"/><path d="M34 52h52l-8 38H42zM28 52c-4-14 8-20 14-19 2-14 32-16 36-2 12-2 20 12 14 21z" ${L}/><circle cx="60" cy="15" r="7" fill="#e2658f"/>`),
  salado: dib(`<circle cx="50" cy="54" r="34" fill="#b9cf8a"/><circle cx="50" cy="54" r="26" fill="#eef4cf"/><path d="M50 54V28M50 54l22-13M50 54l22 13M50 54v26M50 54L28 67M50 54L28 41" ${L} stroke="#9fb86c" stroke-width="5"/><circle cx="50" cy="54" r="34" ${L}/><path d="M92 26l6 10-6 10-6-10zM102 60l5 8-5 8-5-8z" fill="#bcdcf7" stroke="#332f4b" stroke-width="3" stroke-linejoin="round"/>`),
  migajon: dib(`<path d="M24 62c-8-22 14-38 36-38s44 16 36 38c-3 12-14 18-36 18s-33-6-36-18z" fill="#fff6e2"/><path d="M42 48q6-6 12 0M66 42q6-5 10 1M50 64q7-6 13 0M74 60q5-4 9 0" ${L} stroke="#d9bd8c"/><path d="M24 62c-8-22 14-38 36-38s44 16 36 38c-3 12-14 18-36 18s-33-6-36-18z" ${L}/>`),
  orilla: dib(`<path d="M12 60c2-20 24-34 48-34s46 14 48 34c1 14-20 22-48 22S11 74 12 60z" fill="#d9a05c"/><path d="M28 50q30-22 64 0q-30 12-64 0z" fill="#f3d6a0"/><path d="M12 60c2-20 24-34 48-34s46 14 48 34c1 14-20 22-48 22S11 74 12 60zM28 50q30-22 64 0q-30 12-64 0z" ${L}/>`),
  redonda: dib(`<path d="M46 32c-9-24 37-24 28 0" fill="#7a4e32" ${L}/><path d="M50 36h20c10 2 13 10 14 18 10 16 0 38-24 38S26 70 36 54c1-8 4-16 14-18z" fill="#fbcddb" ${L}/><circle cx="60" cy="20" r="11" fill="#e5b48d" ${L}/><path d="M49 18c4-9 18-9 22 0" fill="#7a4e32" ${L}/><path d="M37 60c-4 12 6 18 15 15M83 60c4 12-6 18-15 15" ${L}/><path d="M60 72c-5-4-7-7-4-9q3-1 4 2 1-3 4-2c3 2 1 5-4 9z" fill="#d94f7f"/>`),
  picuda: dib(`<circle cx="37" cy="19" r="8" fill="#7a4e32" ${L}/><path d="M43 36c-9 12-11 36-4 54h27c0-5 2-8 6-9 13-3 23-8 23-16 0-7-11-11-21-15-6-3-7-9-12-13-5-4-13-4-19-1z" fill="#fbcddb" ${L}/><circle cx="53" cy="21" r="12" fill="#e5b48d" ${L}/><path d="M43 27c-7-17 13-24 21-12-9 0-15 3-16 11z" fill="#7a4e32" ${L}/><path d="M49 50c-2 14 7 20 22 19" ${L}/><path d="M83 69c-5-4-7-7-4-9q3-1 4 2 1-3 4-2c3 2 1 5-4 9z" fill="#d94f7f"/>`),
  rapido: dib(`${CORAZON}<path d="M27 50h9l5-13 8 27 9-35 9 35 7-21 5 7h13" ${L} stroke="#fff"/><path d="M9 28q-6 14 1 28M111 28q6 14-1 28" ${L} stroke-width="3.500"/>`),
  calma: dib(`${CORAZON}<path d="M29 48c9 0 10-9 17-9s8 17 15 17 8-10 15-10 8 4 14 4" ${L} stroke="#fff"/>`),
  panza: dib(`<circle cx="60" cy="17" r="13" fill="#e5b48d"/><path d="M42 34h30c30 8 30 48 6 54H42z" fill="#a3cff3"/><circle cx="60" cy="17" r="13" ${L}/><path d="M42 34h30c30 8 30 48 6 54H42zM50 54c10 14 24 12 34 4" ${L}/>`),
  igual: dib(`<circle cx="60" cy="17" r="13" fill="#e5b48d"/><path d="M42 34h36v54H42z" fill="#a3cff3"/><circle cx="60" cy="17" r="13" ${L}/><path d="M42 34h36v54H42zM50 60h20" ${L}/>`)
};
const PISTAS = [
  ['¿Qué se le antoja más a mamá?', 'Algo dulce', 'dulce', 'Algo salado o ácido', 'salado'],
  ['Mamá parte un bolillo. ¿Qué se come primero?', 'El migajón', 'migajon', 'La orillita', 'orilla'],
  ['¿Cómo tiene la pancita mamá?', 'Redonda y ancha', 'redonda', 'Picuda y al frente', 'picuda'],
  ['¿Cómo late el corazoncito del bebé?', 'Rapidísimo, como caballito', 'rapido', 'Más tranquilo', 'calma'],
  ['¿Papá también subió de peso?', 'Sí, por solidaridad', 'panza', 'No, sigue igual', 'igual']
];
let nP = 0, sies = 0;
function empezarPistas() { nP = 0; sies = 0; $('pista').hidden = false; $('sabia').hidden = true; pintaPista(); }
function pintaPista() {
  const [q, a, da, b, db] = PISTAS[nP]; $('avance').innerHTML = PISTAS.map((_, i) => `<i class="${i <= nP ? 'ya' : ''}"></i>`).join(''); $('avance').setAttribute('aria-label', `Pista ${nP + 1} de ${PISTAS.length}`);
  $('pregunta').textContent = q; $('opciones').innerHTML = `<button data-r="1">${D[da]}${a}</button><button data-r="0">${D[db]}${b}</button>`;
}
$('opciones').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; sies += +b.dataset.r; nota([523, 587, 659, 784, 880][nP], 0, .7); nP++;
  if (nP < PISTAS.length) return pintaPista();
  const nina = sies > PISTAS.length / 2, n = nina ? sies : PISTAS.length - sies; mem.yo.pistas = nina ? 'niña' : 'niño'; guarda();
  $('pista').hidden = true; $('sabia').hidden = false; Escena.acomoda(); $('dice').textContent = `Según la abuela, sería ${nina ? 'niña' : 'niño'}: ${n} de ${PISTAS.length} pistas`; duelo($('duelo-pistas'), sies, PISTAS.length - sies); $('pistas').scrollTop = 0; campanas([659, 784, 1047]);
};
function duelo(el, a, o) { const t = a + o, p = t ? a / t * 100 : 50; el.innerHTML = `<i class="a" style="width:${p}%">${p > 14 ? 'Niña' : ''}</i><i class="o">${p < 86 ? 'Niño' : ''}</i>`; el.setAttribute('role', 'img'); el.setAttribute('aria-label', `Niña ${a}, niño ${o}`); }

// ---------- revienta globos ----------
const TIPOS = { grande: { v: 5, w: [104, 128], s: [95, 135], i: ['crema', 'rosa', 'azul', 'rosita', 'celeste'] }, chico: { v: 10, w: [66, 80], s: [150, 215], i: ['rosa', 'azul', 'rosita', 'celeste'] }, oro: { v: 25, w: [62, 70], s: [215, 275], i: ['oro'] } };
const COLOR = { crema: '#fff7f9', rosa: '#f59dbf', rosita: '#fbd0e0', azul: '#85bdf0', celeste: '#cde5fa', oro: '#ecc57c' };
let gl = null;
function pararGlobos() { if (gl) { cancelAnimationFrame(gl.raf); gl = null; $('cielo').textContent = ''; } }
function empezarGlobos() {
  pararGlobos(); $('g-antes').hidden = $('g-despues').hidden = true; $('puntos').textContent = 0; gl = { b: [], pts: 0, n: 0, oro: 0, t: 0, sig: 0, ant: performance.now() }; audio(); gl.raf = requestAnimationFrame(cuadro);
}
function cuadro(ahora) {
  if (!gl) return; const dt = Math.min(.05, (ahora - gl.ant) / 1000); gl.ant = ahora; gl.t += dt; const W = innerWidth, H = innerHeight, queda = Math.max(0, SEGUNDOS - gl.t);
  $('seg').textContent = Math.ceil(queda); $('tiempo').style.transform = `scaleX(${queda / SEGUNDOS})`;
  gl.sig -= dt;
  if (gl.sig <= 0 && queda > .8) {
    gl.sig = (.46 - .2 * gl.t / SEGUNDOS) * Math.max(.45, Math.min(1, 460 / W)); const r = Math.random(), k = r < .1 ? 'oro' : r < .46 ? 'chico' : 'grande', T = TIPOS[k], w = azar(...T.w), c = T.i[Math.random() * T.i.length | 0], im = Escena.ok ? { style: {}, remove() {} } : new Image(); if (!Escena.ok) { im.src = `img/g-${c}.webp?v=3`; im.alt = ''; im.style.width = w + 'px'; $('cielo').append(im); }
    gl.b.push({ im, k, c, w, h: w * 1.175, x: azar(6, Math.max(8, W - w - 6)), y: H + 10, s: azar(...T.s) * (H / 760) * (1 + .25 * gl.t / SEGUNDOS), f: azar(0, 6), a: azar(8, 24) });
  }
  for (const b of gl.b) { b.y -= b.s * dt; b.px = b.x + Math.sin(gl.t * 1.7 + b.f) * b.a; b.im.style.transform = `translate(${b.px}px,${b.y}px) rotate(${Math.sin(gl.t * 1.7 + b.f) * 5}deg)`; }
  gl.b = gl.b.filter(b => b.y > -b.h - 20 || (b.im.remove(), false));
  if (queda <= 0) return finGlobos(); gl.raf = requestAnimationFrame(cuadro);
}
$('globos').addEventListener('pointerdown', e => {
  if (!gl || e.target.closest('button')) return; const x = e.clientX, y = e.clientY;
  for (let i = gl.b.length - 1; i >= 0; i--) { const b = gl.b[i], dx = (x - b.px - b.w / 2) / (b.w / 2 + 9), dy = (y - b.y - b.h * .46) / (b.h / 2 + 9);
    if (dx * dx + dy * dy < 1) { const v = TIPOS[b.k].v; gl.pts += v; gl.n++; if (b.k === 'oro') gl.oro++; $('puntos').textContent = gl.pts; b.im.remove(); gl.b.splice(i, 1); lanza(b.px + b.w / 2, b.y + b.h * .46, [COLOR[b.c], '#fffafc'], b.k === 'oro' ? 22 : 12, 300, .55); pop(b.k === 'grande' ? .8 : b.k === 'chico' ? 1.2 : 1.6); if (b.k === 'oro') campanas([1047, 1319]); break; } }
});
function finGlobos() {
  const { pts, n, oro } = gl; pararGlobos(); const mejor = Math.max(pts, mem.yo.puntos || 0), rec = pts >= mejor; mem.yo.puntos = mejor; guarda(); if (mem.yo.voto && rec) manda();
  $('g-total').textContent = `${pts} puntos`; $('g-detalle').textContent = `Reventaste ${n} ${n === 1 ? 'globo' : 'globos'}${oro ? `, ${oro} ${oro === 1 ? 'dorado' : 'dorados'}` : ''}.` + (rec ? '' : ` Tu mejor marca sigue siendo ${mejor}.`); $('g-despues').hidden = false; campanas([523, 659, 784, 1047]);
}
$('g-empezar').onclick = $('g-otra').onclick = empezarGlobos;

// ---------- lo que el juego pone dentro de la escena 3D ----------
const c3 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const LATEX = { crema: c3('#fff4f3'), rosa: c3('#f58db3'), rosita: c3('#fbc8da'), azul: c3('#74b5ef'), celeste: c3('#a6d1fb'), oro: c3('#f0c677') }, ROSA = c3('#f584ae'), AZUL = c3('#67adee');
const subida = Array.from({ length: 13 }, (_, i) => ({ x: (i + .5) / 13 + azar(-.03, .03), w: azar(46, 104), v: azar(.75, 1.35), f: azar(0, 6), y: Math.random() }));
Escena.capa = t => {
  const l = [];
  if (actual === 'globos' && gl) for (const b of gl.b) l.push({ x: b.px + b.w / 2, y: b.y + b.w * .57, w: b.w, ang: .12 * Math.sin(gl.t * 1.7 + b.f), c1: LATEX[b.c], oro: b.k === 'oro', hilo: .55 });
  if (actual === 'voto') for (const b of todos('[data-v]')) { const r = b.firstElementChild.getBoundingClientRect(), n = b.dataset.v === 'niña'; l.push({ x: r.left + r.width / 2, y: r.top + r.height * .308, w: r.width * .88, ang: .07 * Math.sin(t * 1.25 + (n ? 0 : 2)), c1: n ? ROSA : AZUL, alfa: elegido && b.dataset.v !== elegido ? .5 : 1, hilo: .75 }); }
  if (actual === 'revela' && R) {
    if (!$('inflar').hidden) { const r = $('sorpresa').firstElementChild.getBoundingClientRect(); l.push({ x: r.left + r.width / 2, y: r.top + r.height * .308, w: r.width * .88, ang: .05 * Math.sin(t * 1.3) + (R.n % 2 ? .04 : -.04), c1: ROSA, c2: AZUL, giro: 1.05 * Math.sin(t * .95), hilo: .75 }); }
    else { const H = innerHeight + 420; for (const s of subida) l.push({ x: s.x * innerWidth + 16 * Math.sin(t * .8 * s.v + s.f), y: innerHeight + 150 - (s.y * H + t * 74 * s.v) % H, w: s.w, ang: .11 * Math.sin(t * s.v + s.f), c1: R.sexo === 'niña' ? ROSA : AZUL }); }
  }
  return l;
};
const FONDO = { 1: c3('#fbc4d6'), '-1': c3('#acd4f5') };
let ladeo = 0, puesto = '', larga = false, vez = 0, previa = null;
Escena.cuadro = inc => {
  const T = Escena.tinte, meta = tinta ? .78 : 0; if (tinta) [T[0], T[1], T[2]] = FONDO[tinta]; T[3] += (meta - T[3]) * (tinta ? .06 : .3);
  if (colu !== previa) { if (previa) previa.style.transform = ''; previa = colu; puesto = ''; vez = 0; } if (!colu) return; if (vez++ % 40 === 0) larga = colu.offsetHeight > 1700; const f = document.activeElement, fijo = larga || f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName);
  ladeo += ((fijo ? 0 : 1) - ladeo) * .12; if (fijo && ladeo < .02) ladeo = 0; // se endereza poco a poco, sin brinco
  const n = ladeo ? `perspective(1100px) rotateY(${(inc[0] * 3 * ladeo).toFixed(2)}deg) rotateX(${(inc[1] * 2.2 * ladeo).toFixed(2)}deg)` : ''; if (n !== puesto) colu.style.transform = puesto = n;
};
function letras3d(el, partes) { let i = 0; el.setAttribute('aria-label', partes.map(p => p[1]).join('')); el.innerHTML = partes.map(([c, s]) => `<span aria-hidden="true" class="${c}">${[...s].map(x => x === ' ' ? ' ' : `<span class="l3" style="--i:${i++}">${x}</span>`).join('')}</span>`).join(''); }
letras3d(document.querySelector('#inicio h1'), [['', '¿'], ['a', 'Niña'], ['', ' o '], ['o', 'Niño'], ['', '?']]);
document.addEventListener('click', e => { const o = e.target.closest('img.oso'); if (!o) return; const r = o.getBoundingClientRect(); Escena.salta(); lanza(r.left + r.width / 2, r.top + r.height * .6, ['#f59dbf', '#85bdf0', '#fffafc', '#f3d49a'], 26, 420, 1); campanas([784, 988, 1175]); });

// ---------- voto ----------
let elegido = '';
function pintaVoto() { elegido = mem.yo.voto || ''; marcaVoto(); }
function marcaVoto() { todos('[data-v]').forEach(b => { const s = b.dataset.v === elegido; b.setAttribute('aria-checked', s); b.tabIndex = s || (!elegido && b.dataset.v === 'niña') ? 0 : -1; }); $('eleccion').classList.toggle('hay', !!elegido); $('b-votar').disabled = !elegido; $('b-votar').textContent = elegido ? `Votar por ${elegido}` : 'Toca un globo'; }
$('eleccion').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; elegido = b.dataset.v; marcaVoto(); nota(elegido === 'niña' ? 784 : 698); };
$('eleccion').onkeydown = e => { if (/^Arrow/.test(e.key)) { e.preventDefault(); elegido = elegido === 'niña' ? 'niño' : 'niña'; marcaVoto(); todos('[data-v]').find(b => b.dataset.v === elegido).focus(); } };
$('b-votar').onclick = () => { mem.yo.voto = elegido; manda(); lanza(innerWidth / 2, innerHeight * .4, TONOS[elegido], 60, 620, 1.1); pop(1); campanas([523, 659, 784]); ir('extras'); };

// ---------- predicción extra y boleto ----------
let tocoPeso = false;
$('peso').oninput = () => { tocoPeso = true; $('peso-v').textContent = `${(+$('peso').value).toFixed(1)} kg`; };
$('f-extras').onsubmit = e => { e.preventDefault(); mem.yo.fecha = $('fecha').value; if (tocoPeso) mem.yo.peso = (+$('peso').value).toFixed(1); mem.yo.mensaje = $('mensaje').value.replace(/\s+/g, ' ').trim(); manda(); campanas([659, 784, 1047]); ir('boleto'); };
$('b-saltar').onclick = () => ir('boleto');
const dia = f => { if (!/^\d{4}-\d\d-\d\d$/.test(f || '')) return ''; const [a, m, d] = f.split('-').map(Number); return new Date(a, m - 1, d).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' }); };
const textoVoto = () => { const y = mem.yo, l = ['🧸 Mi predicción para el bebé', `Soy: ${y.nombre || 'Invitado'}`, `Creo que será: ${(y.voto || '').toUpperCase()}`]; if (dia(y.fecha)) l.push(`Nacerá: ${dia(y.fecha)}`); if (y.peso) l.push(`Pesará: ${y.peso} kg`); l.push(`Puntos: ${y.puntos || 0}`); if (y.mensaje) l.push(`Mensaje: ${y.mensaje}`); l.push('', `¿Y tú qué crees? ${enlace()}`); return l.join('\n'); };
function pintaBoleto() {
  const y = mem.yo; if (!y.voto) return ir('voto'); const t = $('ticket'); t.className = 'boleto' + (y.voto === 'niño' ? ' o' : '');
  t.innerHTML = `<header>Creo que será<strong>${y.voto === 'niña' ? 'Niña' : 'Niño'}</strong></header><img src="img/barco.webp?v=3" alt=""><dl><div class="todo"><dt>Boleto de</dt><dd>${esc(y.nombre || 'Invitado')}</dd></div><div><dt>Puntos</dt><dd>${esc(y.puntos || 0)}</dd></div><div><dt>Nacerá</dt><dd>${esc(dia(y.fecha) || 'Sin fecha')}</dd></div>${y.peso ? `<div><dt>Pesará</dt><dd>${esc(y.peso)} kg</dd></div>` : ''}${y.mensaje ? `<div class="todo"><dt>Mensaje para el bebé</dt><dd>${esc(y.mensaje)}</dd></div>` : ''}</dl>`;
  $('b-whats').href = whats(textoVoto()); pintaEnvio();
}
$('b-otra').onclick = () => { mem.yo = {}; guarda(); for (const i of ['nombre', 'fecha', 'mensaje']) $(i).value = ''; tocoPeso = false; $('peso-v').textContent = 'Mueve la barra'; ir('inicio'); $('nombre').focus(); };

// ---------- servidor ----------
const clave = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
async function pide(ruta, datos, llave) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
  try {
    const r = await fetch(ruta, datos ? { method: 'POST', headers: { 'content-type': 'application/json', ...(llave && { 'x-clave': llave }) }, body: JSON.stringify(datos), signal: c.signal } : { signal: c.signal });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || 'Sin respuesta'), { codigo: r.status }); return d;
  } finally { clearTimeout(t); }
}

// El voto se guarda primero en el celular y luego se manda. Sin internet, se queda en la cola y se reintenta solo.
const nuevoId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
let mandando = false, reintento, espera = 6000;
function manda() {
  const y = mem.yo; if (!y.voto) return; y.id ||= nuevoId();
  mem.cola[y.id] = { id: y.id, nombre: y.nombre || 'Invitado', voto: y.voto, puntos: y.puntos || 0, fecha: y.fecha || '', peso: y.peso || '', mensaje: y.mensaje || '' }; y.envio = 'va'; guarda(); pintaEnvio(); vacia();
}
async function vacia() {
  if (mandando) return; mandando = true; clearTimeout(reintento);
  for (let id; (id = Object.keys(mem.cola)[0]);) {
    const v = mem.cola[id]; let como = 'listo';
    try { const d = await pide('/api/voto', v); if (mem.yo.id === id) mem.yo.k = d.yo; recibe(d); espera = 6000; }
    catch (e) {
      if (!e.codigo || e.codigo >= 500 || e.codigo === 429) { if (mem.yo.id === id) mem.yo.envio = 'red'; reintento = setTimeout(vacia, espera); espera = Math.min(120000, espera * 2); break; }
      como = e.codigo === 409 ? 'cerrado' : 'mal';
    }
    if (mem.cola[id] !== v) continue; // cambió mientras se mandaba: se manda otra vez
    delete mem.cola[id]; if (mem.yo.id === id) mem.yo.envio = como; guarda();
  }
  mandando = false; guarda(); pintaEnvio();
}
addEventListener('online', vacia);
function pintaEnvio() {
  const e = mem.yo.envio, el = $('envio'), T = { va: ['Guardando tu voto…', ''], listo: ['Tu voto ya cuenta en el marcador', 'bien'], red: ['No hay conexión. Tu voto está guardado aquí y se manda solo en cuanto vuelva.', 'mal'], cerrado: [mem.yo.k ? 'La votación ya cerró. Cuenta tu voto anterior.' : 'La votación ya cerró y este voto no entró.', 'mal'], mal: ['No se pudo guardar este voto. Toca “Cambiar mi voto” e intenta otra vez.', 'mal'] }[e] || ['', ''];
  el.hidden = !T[0]; el.textContent = T[0]; el.className = 'envio ' + T[1];
}

// ---------- marcador en vivo ----------
let M = { rev: -1, cerrado: false, votos: [] }, P = null, sonda, desde = Date.now(), falla = false, vistos = null;
const CADA = 15000, DESCANSA = 3 * 3600e3; // cada 15 s; tras 3 horas sin tocar la pantalla se pausa
const suma = l => { const a = l.filter(v => v.v === 'niña').length; return [a, l.length - a]; };
function recibe(d) {
  falla = false; if (d.rev < M.rev) return pintaMarcador(); const cambio = d.rev > M.rev; M = d; if (!cambio && vistos) return pintaMarcador();
  const nuevos = vistos ? d.votos.filter(v => !vistos.has(v.k) && v.k !== mem.yo.k) : []; vistos = new Set(d.votos.map(v => v.k));
  if (nuevos.length && actual === 'marcador') { const v = nuevos[0]; avisa(nuevos.length > 1 ? `Llegaron ${nuevos.length} votos` : `${v.n} votó por ${v.v}`); lanza(innerWidth * (v.v === 'niña' ? .3 : .7), innerHeight * .38, TONOS[v.v], 34, 420, .9); campanas([784, 1047]); }
  pintaMarcador();
}
const dePapas = d => { P = d.votos; return { rev: d.rev, cerrado: d.cerrado, votos: d.votos.map(v => ({ k: v.k, n: v.nombre, v: v.voto, p: v.puntos })) }; };
async function trae() {
  try { recibe(actual === 'papas' ? dePapas(await pide('/api/papas', { accion: 'ver' }, mem.clave)) : await pide('/api/marcador')); }
  catch (e) { if (e.codigo === 401) return sinLlave(); falla = true; pintaMarcador(); }
}
const mirando = () => !document.hidden && (actual === 'marcador' || (actual === 'papas' && pest === 'votos'));
async function mira() { clearTimeout(sonda); if (!mirando()) return; await trae(); sigue(); }
function sigue() { clearTimeout(sonda); if (mirando()) { if (Date.now() - desde > DESCANSA) return pintaMarcador(); sonda = setTimeout(mira, CADA); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { vacia(); mira(); } });
addEventListener('pointerdown', () => { const dormido = Date.now() - desde > DESCANSA; desde = Date.now(); if (dormido) mira(); }, { passive: true });

function pintaMarcador() {
  if (actual !== 'marcador' && actual !== 'papas') return;
  const s = $(actual), de = x => s.querySelector(x), gana = mem.fue && !mem.todos ? mem.fue : '', panel = actual === 'papas', [a, o] = suma(M.votos), carga = M.rev < 0;
  for (const [k, v] of [['a', a], ['o', o]]) { const b = de(`[data-n=${k}]`); if (b.textContent !== String(v)) { b.textContent = v; b.classList.remove('salta'); void b.offsetWidth; b.classList.add('salta'); } } duelo(de('[data-duelo]'), a, o);
  const l = M.votos.filter(v => !gana || v.v === gana); if (gana) l.sort((x, y) => y.p - x.p);
  const viva = de('[data-vivo]'); viva.className = 'vivo' + (carga || falla || M.cerrado ? '' : ' si');
  viva.textContent = falla ? 'Sin conexión. Vuelvo a intentar en unos segundos.' : carga ? 'Cargando votos…' : M.cerrado ? 'La votación ya cerró' : Date.now() - desde > DESCANSA ? 'En pausa. Toca la pantalla para seguir.' : 'Se actualiza solo';
  de('[data-titulo]').textContent = carga ? '' : !M.votos.length ? 'Todavía no hay votos. ¡Puede ser el primero!' : gana ? (l.length ? `¡Es ${gana}! ${l.length === 1 ? 'Acertó 1 persona' : `Acertaron ${l.length}`}:` : `¡Es ${gana}! Nadie acertó.`) : `${M.votos.length} ${M.votos.length === 1 ? 'voto' : 'votos'}`;
  const vista = de('[data-vista]'); vista.hidden = !mem.fue || !M.votos.length; vista.textContent = mem.todos ? 'Ver quién acertó' : 'Ver todos los votos';
  const rep = {}; if (panel) for (const v of M.votos) rep[clave(v.n)] = (rep[clave(v.n)] || 0) + 1;
  de('[data-lista]').innerHTML = l.map((v, i) => {
    const t = panel && P?.find(x => x.k === v.k), extra = [`${v.p} puntos`, t && dia(t.fecha) && `nacerá el ${dia(t.fecha)}`, t?.peso && `${esc(t.peso)} kg`, rep[clave(v.n)] > 1 && 'nombre repetido'].filter(Boolean).join(' · ');
    return `<li><div><strong>${gana ? i + 1 + '. ' : ''}${esc(v.n)}${v.k === mem.yo.k ? ' (tú)' : ''}</strong><small>${extra}</small>${t?.mensaje ? `<small>“${esc(t.mensaje)}”</small>` : ''}</div><span class="voto ${v.v === 'niño' ? 'o' : ''}">${v.v === 'niño' ? 'Niño' : 'Niña'}</span>${t ? `<button data-q="${esc(t.id)}" aria-label="Quitar voto de ${esc(v.n)}">×</button>` : ''}</li>`;
  }).join('');
  if (!panel) return;
  $('b-cerrar').textContent = M.cerrado ? 'Abrir votación' : 'Cerrar votación'; $('b-cerrar').disabled = carga;
  $('n-cerrar').textContent = M.cerrado ? 'Ya nadie puede votar ni cambiar su voto.' : 'Ciérrala justo antes de la revelación, para que nadie vote sabiendo la respuesta.';
  $('d-vaciar').hidden = !M.votos.length; $('b-marcador').hidden = !M.votos.length;
  $('b-marcador').href = whats(gana && l.length ? `🧸 ¡Es ${gana}! Ganó ${l[0].n} con ${l[0].p} puntos.\nTambién acertaron: ${l.slice(1).map(v => v.n).join(', ') || 'nadie más'}.` : `🧸 Así va la votación:\nNiña: ${a}\nNiño: ${o}\n¿Ya votaste? ${enlace()}`);
}

document.addEventListener('click', e => { if (!e.target.closest('[data-vista]')) return; mem.todos = !mem.todos; guarda(); pintaMarcador(); });

// ---------- código secreto: OSITO + 4 números + 2 letras de control ----------
const ABC = 'ACDEFHJKLMNPRTUVWXY', mezcla = n => { let h = (n * 7919 + 104729) % 99991; h = (h * 31 + 17) % 99991; return h; };
const letras = n => { const h = mezcla(n) >> 1; return ABC[h % ABC.length] + ABC[(h / ABC.length | 0) % ABC.length]; };
function creaCodigo(sexo) { let n; do n = azar(1000, 10000) | 0; while (mezcla(n) % 2 !== (sexo === 'niña' ? 1 : 0)); return `OSITO-${n}${letras(n)}`; }
function leeCodigo(t) { const m = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').match(/^(?:OSITO)?(\d{4})([A-Z]{2})$/); return m && letras(+m[1]) === m[2] ? (mezcla(+m[1]) % 2 ? 'niña' : 'niño') : ''; }
$('f-codigo').onsubmit = e => { e.preventDefault(); const s = leeCodigo($('clave').value); $('e-codigo').hidden = !!s; if (s) { mem.fue = s; mem.todos = false; guarda(); revelar(s); } };

// ---------- revelación ----------
let R = null; const TOQUES = 12;
function revelar(sexo, ensayo = false) {
  R = { sexo, ensayo, n: 0, listo: false }; $('lluvia').textContent = ''; ir('revela'); $('revela').classList.remove('a', 'o'); $('ensayo').hidden = !ensayo; $('inflar').hidden = false; $('final').hidden = true; $('orden').textContent = 'Toca el globo para inflarlo'; tinta = 0; Escena.acomoda(); $('sorpresa').classList.remove('tiembla'); $('sorpresa').firstElementChild.style.transform = 'scale(.46)'; $('sorpresa').firstElementChild.style.opacity = 1;
}
$('sorpresa').onclick = () => {
  if (!R || R.listo) return; R.n++; nota(330 * 2 ** (R.n / 12), 0, .35, .12); $('sorpresa').firstElementChild.style.transform = `scale(${.46 + .56 * R.n / TOQUES}) rotate(${R.n % 2 ? 3 : -3}deg)`;
  $('orden').textContent = R.n < 4 ? 'Sigue inflando' : R.n < 8 ? 'Más, más' : R.n < TOQUES ? 'Ya casi' : '¡Aquí viene!';
  if (R.n >= TOQUES) { R.listo = true; $('sorpresa').classList.add('tiembla'); setTimeout(explota, quieto ? 200 : 1300); }
};
function explota() {
  if (!R || actual !== 'revela') return; const { sexo } = R, r = $('sorpresa').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * .38; pop(.6);
  for (let i = 0; i < 5; i++) setTimeout(() => { if (actual === 'revela') lanza(i ? azar(.1, .9) * innerWidth : x, i ? azar(.1, .45) * innerHeight : y, TONOS[sexo], i ? 70 : 170, i ? 640 : 980, i ? 1.9 : 2.3); }, i * 420);
  campanas([523, 659, 784, 1047, 1319, 1568]); setTimeout(() => campanas([784, 1047, 1319, 2093]), 900);
  $('inflar').hidden = true; $('final').hidden = false; tinta = sexo === 'niña' ? 1 : -1; colu = $('final'); Escena.acomoda(); for (let i = 0; i < 5; i++) setTimeout(() => { if (actual === 'revela') Escena.salta(); }, 500 + i * 1300); $('revela').classList.add(sexo === 'niña' ? 'a' : 'o'); letras3d($("sera"), [['', '¡Es '], [sexo === 'niña' ? 'a' : 'o', sexo], ['', '!']]); Escena.acomoda(); $('sera').focus({ preventScroll: true });
  const yo = mem.yo; $('atino').textContent = !yo.voto ? 'Ya te esperamos con todo el amor.' : yo.voto === sexo ? `¡Le atinaste, ${yo.nombre || 'invitado'}!` : `${yo.nombre || 'Invitado'}, esta vez la sorpresa ganó.`;
  $('b-noticia').hidden = $('b-ganadores').hidden = R.ensayo; $('b-noticia').href = whats(`🧸 ¡Es ${sexo}! Ya sabemos quién viene en camino.`);
  if (!quieto && !Escena.ok) $('lluvia').innerHTML = Array.from({ length: 11 }, (_, i) => { const d = azar(7, 13); return `<img src="img/globo-${sexo === 'niña' ? 'nina' : 'nino'}.webp?v=3" alt="" style="left:${i * 9 + azar(-4, 2)}%;width:${azar(54, 112)}px;animation-duration:${d}s;animation-delay:-${azar(0, d)}s;opacity:.92">`; }).join('');
}
$('b-repetir').onclick = () => revelar(R.sexo, R.ensayo);

// ---------- panel de los papás ----------
let pest = 'invitar';
const invitacion = () => `🧸 ¡Viene un bebé en camino! ¿Será niña o niño?\nJuega y vota. Tu voto sale en el marcador en vivo:\n${enlace()}`;
function sinLlave() { delete mem.clave; guarda(); ir('inicio'); avisa('Ese enlace no abre el panel'); }
function pintaPapas() {
  todos('[data-tab]').forEach(b => { const s = b.dataset.tab === pest; b.setAttribute('aria-selected', s); $('t-' + b.dataset.tab).hidden = !s; });
  $('b-invitar').href = whats(invitacion()); $('b-mandag').href = whats(`🧸 Eres el guardián del secreto. Tú sabes si es niña o niño y nadie más.\nAbre este enlace, elige el resultado y guarda el código. Mándalo al grupo solo a la hora de la revelación:\n${enlace()}#guardian`);
  pintaMarcador();
}
todos('[data-tab]').forEach(b => b.onclick = () => { pest = b.dataset.tab; pintaPapas(); mira(); });
$('b-copinv').onclick = () => copia(invitacion());
async function hace(datos, dicho) { try { recibe(dePapas(await pide('/api/papas', datos, mem.clave))); if (dicho) avisa(dicho); return true; } catch (e) { e.codigo === 401 ? sinLlave() : avisa(e.codigo ? e.message : 'No hay conexión. Intenta otra vez'); return false; } }
$('b-cerrar').onclick = async () => { $('b-cerrar').disabled = true; await hace({ accion: M.cerrado ? 'abrir' : 'cerrar' }); $('b-cerrar').disabled = false; };
$('f-mano').onsubmit = async e => { e.preventDefault(); if (await hace({ accion: 'poner', voto: { id: nuevoId(), nombre: $('m-nombre').value, voto: $('m-voto').value, puntos: 0 } }, 'Voto agregado')) $('m-nombre').value = ''; };
let quitado = null;
$('t-votos').querySelector('[data-lista]').onclick = async e => { const b = e.target.closest('[data-q]'), v = b && P.find(x => x.id === b.dataset.q); if (!v) return; b.disabled = true; if (await hace({ accion: 'quitar', id: v.id })) { avisa(`Quité el voto de ${v.nombre}. Toca aquí para deshacer`, 6000); quitado = v; } };
$('aviso').onclick = () => { if (quitado) { hace({ accion: 'poner', voto: quitado }, 'Voto de vuelta'); quitado = null; } };
let seguro = 0;
$('f-vaciar').onsubmit = async e => { e.preventDefault(); const b = $('b-vaciar'); if (!seguro) { b.textContent = `Sí, borrar ${M.votos.length === 1 ? 'el voto' : `los ${M.votos.length} votos`}`; seguro = setTimeout(() => { seguro = 0; b.textContent = 'Borrar todos los votos'; }, 6000); return; } clearTimeout(seguro); seguro = 0; b.textContent = 'Borrar todos los votos'; if (await hace({ accion: 'vaciar' }, 'Marcador en cero')) $('d-vaciar').open = false; };

$('b-guardian').onclick = () => { $('b-guardian').hidden = true; $('f-secreto').hidden = false; };
$('f-secreto').onsubmit = e => { e.preventDefault(); const s = new FormData(e.target).get('res'); if (!s) return; const c = creaCodigo(s); e.target.reset(); e.target.hidden = true; $('listo').hidden = false; $('v-clave').textContent = c; const t = `🧸 ¡Llegó el momento!\nAbran el juego, toquen "Ya tengo el código secreto" y escriban:\n${c}\n${enlace()}`; $('b-clave').href = whats(t); $('b-copclave').onclick = () => copia(c); campanas([523, 784]); };
$('b-ensayo').onclick = () => revelar(Math.random() < .5 ? 'niña' : 'niño', true);

// ---------- arranque ----------
function porHash() {
  const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^papas-([a-z0-9]{16,64})$/);
  if (m) { mem.clave = m[1]; guarda(); history.replaceState(null, '', location.pathname); pest = 'votos'; ir('papas'); return true; }
  if (/^osito-/i.test(h) && leeCodigo(h)) { mem.fue = leeCodigo(h); mem.todos = false; guarda(); history.replaceState(null, '', location.pathname); revelar(mem.fue); return true; }
  if (/^(papas|codigo|marcador|guardian)$/.test(h)) { ir(h); return true; }
}
addEventListener('hashchange', porHash);
if (!porHash()) ir('inicio');
if (Object.keys(mem.cola).length) vacia();
