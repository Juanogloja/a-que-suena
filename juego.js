'use strict';
/* ¿A qué suena Ecuador? · Juano Labs · @diegx_xd_gl
   Todos los sonidos se sintetizan en el navegador (sin grabaciones ni descargas). */

const SONIDOS = [
  { id: 'olas', nombre: 'Olas en Montañita', emoji: '🌊', dato: 'El oleaje grave que crece y se desvanece imita el mar rompiendo en la orilla.' },
  { id: 'lluvia', nombre: 'Lluvia en la Amazonía', emoji: '🌧️', dato: 'Gotas constantes con croar de ranas y cantos de insectos entre medio.' },
  { id: 'mercado', nombre: 'Mercado en Quito', emoji: '🧺', dato: 'Murmullo de voces sin palabras y bolsas: el bullicio de un mercado.' },
  { id: 'tren', nombre: 'Tren por los Andes', emoji: '🚂', dato: 'El traqueteo rítmico de las ruedas y el silbato del tren de montaña.' },
  { id: 'fiesta', nombre: 'Fiesta andina', emoji: '🪈', dato: 'Melodía de viento y bombo: el sonido de una fiesta en la sierra.' },
  { id: 'volcan', nombre: 'Rugido del Cotopaxi', emoji: '🌋', dato: 'Retumbos graves y profundos, como un volcán despertando.' },
  { id: 'galapagos', nombre: 'Lobos marinos en Galápagos', emoji: '🦭', dato: 'Ladridos roncos sobre el oleaje: los lobos marinos en la playa.' },
  { id: 'colibri', nombre: 'Colibrí en Mindo', emoji: '🐦', dato: 'El zumbido rapidísimo de las alas y sus chillidos agudos.' }
];

const $ = id => document.getElementById(id);
const el = {};
['ronda', 'puntos', 'racha', 'barra', 'pregunta', 'viz', 'play', 'opciones', 'feedback', 'otra', 'siguiente',
  'juego', 'final', 'finEmoji', 'finPuntos', 'finRango', 'finDetalle', 'historia', 'retar', 'otraVez', 'reto'].forEach(k => (el[k] = $(k)));

const RATE = 22050, DUR = 6, TAU = Math.PI * 2;
const env = (x, d, r = .12) => (x <= 0 || x >= d ? 0 : Math.min(1, x / r, (d - x) / r));
const cache = new Map();
let ctx, analyser, fuente, inicioPista = 0;
let orden = [], ronda = 0, puntos = 0, racha = 0, mejorRacha = 0, aciertos = 0, respondido = false, escuchada = false;

/* ---------- síntesis ---------- */
function synth(id) {
  const n = RATE * DUR, s = new Float32Array(n);
  let seed = 14321 + id.length * 977, brown = 0, deep = 0, smooth = 0;
  const notas = [392, 440, 523.25, 587.33, 523.25, 440, 392, 330, 392, 440, 523.25, 440];
  for (let i = 0; i < n; i++) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    const r = seed / 2147483648 - 1, t = i / RATE;
    brown = .96 * brown + .04 * r; deep = .994 * deep + .006 * r; smooth = .72 * smooth + .28 * r;
    let v = 0;
    switch (id) {
      case 'olas': {
        const w = (.5 + .5 * Math.sin(TAU * (t * .37 - .18))) ** 2;
        v = (.3 * brown + .12 * smooth) * (.12 + 1.6 * w) + .06 * r * w; break;
      }
      case 'lluvia': {
        v = r * .11 + smooth * .18;
        const ch = (t + .24) % 1.12, fr = (t + .5) % 1.91;
        v += .09 * env(ch, .22, .025) * Math.sin(TAU * (2400 * ch + 1250 * ch * ch));
        v += .13 * env(fr, .37, .035) * Math.sin(TAU * 210 * fr) * (.5 + .5 * Math.sin(TAU * 23 * fr));
        v += .14 * r * env((t + (i % 29) * .0009) % .18, .017, .004); break;
      }
      case 'mercado': {
        for (let k = 0; k < 5; k++) {
          const f = 86 + 28 * k + 9 * Math.sin(TAU * (.63 + k * .13) * t), ph = TAU * f * t;
          const g = (.5 + .5 * Math.sin(TAU * (1.63 + .43 * k) * t + k * 3)) ** 3;
          v += .035 * g * (Math.sin(ph) + .48 * Math.sin(2 * ph) + .25 * Math.sin(5 * ph)) * (.75 + .25 * Math.cos(6 * t + k));
        }
        v += .09 * smooth + .14 * r * env((t + .07) % 1.09, .14, .02); break;
      }
      case 'tren': {
        const c = t % (.235 - .012 * t);
        v = .12 * brown + .24 * env(c, .035, .006) * (.8 * Math.sin(TAU * 95 * t) + .5 * r);
        v += .26 * env(t - 2.25, 1.53, .22) * (.68 * Math.sin(TAU * 420 * t) + .32 * Math.sin(TAU * 535 * t)); break;
      }
      case 'fiesta': {
        const p = t % .5, f = notas[Math.floor(t * 2) % notas.length], tone = TAU * f * p + .22 * Math.sin(TAU * 4.7 * p);
        v = .24 * env(p, .46, .055) * (Math.sin(tone) + .24 * Math.sin(2 * tone) + .1 * r);
        v += .18 * Math.exp(-p * 24) * Math.sin(TAU * 95 * p) * env(p, .5, .009); break;
      }
      case 'volcan': {
        const pulso = (.55 + .45 * Math.sin(TAU * .21 * t)) ** 2;
        v = deep * 7 * pulso;
        const b = (t + .3) % 1.7;
        v += .42 * Math.exp(-b * 3.2) * env(b, 1.6, .02) * (Math.sin(TAU * 38 * t) + .5 * Math.sin(TAU * 57 * t) + .35 * brown * 3);
        v += .05 * smooth * pulso; break;
      }
      case 'galapagos': {
        const w = (.5 + .5 * Math.sin(TAU * t * .3)) ** 2;
        v = (.18 * brown + .05 * smooth) * (.2 + w);
        const b = (t + .2) % 1.45, d = .32;
        if (b < d) {
          const f = 190 - 120 * b, ph = TAU * f * b;
          const tono = Math.sin(ph) + .6 * Math.sin(2 * ph) + .45 * Math.sin(3 * ph) + .3 * Math.sin(4 * ph);
          v += .2 * env(b, d, .03) * (tono * (.75 + .25 * Math.sin(TAU * 31 * b)) + .5 * r);
        } break;
      }
      case 'colibri': {
        const ala = .5 + .5 * Math.sin(TAU * 52 * t);
        const vuelo = .5 + .5 * Math.sin(TAU * .4 * t);
        v = .22 * smooth * ala * (.4 + .6 * vuelo) + .05 * Math.sin(TAU * 104 * t) * ala;
        const ch = (t + .1) % .85;
        v += .11 * env(ch, .07, .008) * Math.sin(TAU * (7200 * ch - 30000 * ch * ch));
        const ch2 = (t + .45) % .85;
        v += .07 * env(ch2, .05, .006) * Math.sin(TAU * (5200 + 9000 * ch2) * ch2); break;
      }
    }
    s[i] = Math.max(-.95, Math.min(.95, v * env(t, DUR, .12)));
  }
  return s;
}

/* ---------- audio ---------- */
function parar() {
  if (fuente) { fuente.onended = null; try { fuente.stop(); } catch {} fuente = null; }
  el.play.classList.remove('playing');
}
async function reproducir() {
  if (!el.final.hidden) return;
  parar();
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('sin audio');
    if (!ctx) {
      ctx = new AC();
      analyser = ctx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = .8;
      analyser.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') await ctx.resume();
    const id = orden[ronda].id;
    if (!cache.has(id)) { const d = synth(id), b = ctx.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); cache.set(id, b); }
    const src = ctx.createBufferSource(); src.buffer = cache.get(id); src.connect(analyser);
    src.onended = () => { if (fuente === src) { fuente = null; el.play.classList.remove('playing'); } };
    src.start(); fuente = src;
    if (!escuchada) { escuchada = true; inicioPista = performance.now(); }
    el.play.classList.add('playing');
    el.opciones.querySelectorAll('button').forEach(b => { if (!respondido) b.disabled = false; });
  } catch { el.feedback.textContent = 'No se pudo reproducir el audio. Sube el volumen o prueba otro navegador.'; }
}

/* ---------- visualizador ---------- */
const cv = el.viz, g = cv.getContext('2d');
function dibujar() {
  const W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  const bars = 64, data = new Uint8Array(analyser ? analyser.frequencyBinCount : 256);
  if (analyser) analyser.getByteFrequencyData(data);
  const grad = g.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, '#8b5cff'); grad.addColorStop(.5, '#ff3d81'); grad.addColorStop(1, '#ffa53b');
  g.fillStyle = grad;
  const bw = W / bars, t = performance.now() / 1000;
  for (let i = 0; i < bars; i++) {
    const v = analyser && fuente ? data[Math.floor(i * data.length / bars / 1.6)] / 255 : .06 + .04 * Math.sin(t * 2 + i * .35);
    const h = Math.max(6, v * H * .85);
    const x = i * bw + bw * .2, w = bw * .6, y = (H - h) / 2;
    g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, w / 2) : g.rect(x, y, w, h); g.fill();
  }
  requestAnimationFrame(dibujar);
}

/* ---------- juego ---------- */
const mezclar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

function nuevaPartida() {
  orden = mezclar(SONIDOS); ronda = 0; puntos = 0; racha = 0; mejorRacha = 0; aciertos = 0;
  el.final.hidden = true; el.juego.hidden = false; pintarRonda();
}

function pintarRonda() {
  parar(); respondido = false; escuchada = false;
  const actual = orden[ronda];
  const otras = mezclar(SONIDOS.filter(s => s.id !== actual.id)).slice(0, 3);
  const opciones = mezclar([actual, ...otras]);
  el.ronda.textContent = (ronda + 1) + '/' + orden.length;
  el.puntos.textContent = puntos;
  el.racha.textContent = '🔥 ' + racha;
  el.barra.style.width = (ronda / orden.length * 100) + '%';
  el.pregunta.textContent = 'Ronda ' + (ronda + 1) + ': ¿qué lugar suena así?';
  el.feedback.textContent = 'Dale ▶ para escuchar la pista.';
  el.siguiente.hidden = true;
  el.opciones.replaceChildren(...opciones.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'opt'; b.disabled = true; b.dataset.id = s.id;
    b.innerHTML = '<kbd>' + (i + 1) + '</kbd><span></span>';
    b.querySelector('span').textContent = s.emoji + ' ' + s.nombre;
    b.addEventListener('click', () => responder(s.id));
    return b;
  }));
}

function responder(id) {
  if (respondido || !escuchada) return;
  respondido = true;
  const actual = orden[ronda], ok = id === actual.id;
  const seg = (performance.now() - inicioPista) / 1000;
  let ganado = 0;
  if (ok) {
    racha++; aciertos++; mejorRacha = Math.max(mejorRacha, racha);
    const rapidez = Math.max(0, Math.round(50 * (1 - Math.min(seg, 12) / 12)));
    const bonusRacha = racha >= 2 ? 10 * (racha - 1) : 0;
    ganado = 100 + rapidez + bonusRacha;
    puntos += ganado;
    if (racha >= 3) JL.confetti(60);
  } else racha = 0;
  el.opciones.querySelectorAll('button').forEach(b => {
    b.disabled = true;
    if (b.dataset.id === actual.id) b.classList.add('ok');
    else if (b.dataset.id === id) b.classList.add('no');
  });
  el.puntos.textContent = puntos; el.racha.textContent = '🔥 ' + racha;
  el.feedback.innerHTML = '';
  const fuerte = document.createElement('b');
  fuerte.className = ok ? 'plus' : '';
  fuerte.textContent = ok ? '¡Correcto! +' + ganado + ' ' : 'Era ' + actual.emoji + ' ' + actual.nombre + '. ';
  el.feedback.append(fuerte, document.createTextNode(actual.dato));
  el.siguiente.textContent = ronda + 1 === orden.length ? 'Ver resultado 🏁' : 'Siguiente →';
  el.siguiente.hidden = false; el.siguiente.focus();
}

const RANGOS = [
  [1200, '👑', 'Oído de cóndor'], [950, '🏆', 'Explorador sonoro'], [700, '🎧', 'Buen oído'],
  [400, '🙂', 'Turista atento'], [0, '🙈', 'Necesitas otro viaje']
];
const rango = p => RANGOS.find(r => p >= r[0]);

function terminar() {
  parar();
  const [, emoji, titulo] = rango(puntos);
  const previo = Number(localStorage.getItem('aqs-record') || 0);
  const record = puntos > previo;
  if (record) localStorage.setItem('aqs-record', String(puntos));
  el.juego.hidden = true; el.final.hidden = false;
  el.barra.style.width = '100%';
  el.finEmoji.textContent = emoji;
  el.finPuntos.textContent = puntos + ' pts';
  el.finRango.textContent = titulo;
  el.finDetalle.textContent = aciertos + '/' + orden.length + ' aciertos · mejor racha 🔥' + mejorRacha +
    (record ? ' · ¡Nuevo récord personal!' : ' · Tu récord: ' + previo + ' pts');
  if (aciertos >= 6) JL.confetti();
  el.historia.focus();
}

function enlaceReto() {
  const u = new URL(JL.here);
  u.searchParams.set('reto', String(puntos));
  return u.href;
}

el.play.addEventListener('click', reproducir);
el.otra.addEventListener('click', reproducir);
el.siguiente.addEventListener('click', () => { if (ronda + 1 < orden.length) { ronda++; pintarRonda(); el.pregunta.focus(); } else terminar(); });
el.otraVez.addEventListener('click', nuevaPartida);
el.retar.addEventListener('click', () => JL.share({
  title: '¿A qué suena Ecuador?',
  text: 'Saqué ' + puntos + ' puntos en ¿A qué suena Ecuador? 🎧 ¿Me superas? (by @' + JL.HANDLE + ')',
  url: enlaceReto()
}));
el.historia.addEventListener('click', () => {
  const [, emoji, titulo] = rango(puntos);
  const c = JL.storyCard({ kicker: '¿A qué suena Ecuador?', emoji, title: titulo, value: puntos + ' pts',
    sub: aciertos + ' de ' + orden.length + ' sonidos adivinados · racha 🔥' + mejorRacha + '. ¿Me superas?' });
  JL.shareImage(c, 'a-que-suena-' + puntos + '.png', '¿A qué suena Ecuador? Saqué ' + puntos + ' pts');
});
document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (!el.final.hidden) return;
  const k = e.key.toLowerCase();
  if (k === 'r') { e.preventDefault(); reproducir(); }
  else if (/^[1-4]$/.test(k)) { const b = el.opciones.children[Number(k) - 1]; if (b && !b.disabled) b.click(); }
  else if (k === 'enter' && !el.siguiente.hidden && document.activeElement !== el.siguiente) el.siguiente.click();
});

const reto = Number(new URLSearchParams(location.search).get('reto'));
if (Number.isFinite(reto) && reto > 0 && reto < 5000) {
  el.reto.hidden = false;
  el.reto.textContent = '⚔️ Te retaron: tu amigo sacó ' + Math.round(reto) + ' puntos. ¿Lo superas?';
}

nuevaPartida();
dibujar();
