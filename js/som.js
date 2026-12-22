// Sons sintetizados na hora (caixinha de música), sem arquivos de áudio.
let ctx, saida, mudo = false;
try { mudo = localStorage.getItem('globo-mudo') === '1'; } catch { /* cookies bloqueados */ }
export const estaMudo = () => mudo;
export function alternarMudo() { mudo = !mudo; try { localStorage.setItem('globo-mudo', mudo ? '1' : '0'); } catch { /* idem */ } if (saida) saida.gain.value = mudo ? 0 : 0.5; return mudo; }
export function acordar() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); saida = ctx.createGain(); saida.gain.value = mudo ? 0 : 0.5;
    const eco = ctx.createDelay(1), volta = ctx.createGain(), comp = ctx.createDynamicsCompressor(); eco.delayTime.value = 0.23; volta.gain.value = 0.28;
    saida.connect(comp); saida.connect(eco); eco.connect(volta); volta.connect(eco); volta.connect(comp); comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
  tocarFundo();
}
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export function sino(m, em = 0, vol = 0.25, dur = 1.3) {
  if (!ctx) return; const t = ctx.currentTime + em;
  for (const [k, v, d] of [[1, 1, 1], [2.01, 0.35, 0.6], [4.1, 0.16, 0.3]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz(m) * k;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * d);
    o.connect(g).connect(saida); o.start(t); o.stop(t + dur * d + 0.05);
  }
}
export function desliza(de, ate, dur = 0.4, vol = 0.12, tipo = 'triangle', em = 0) {
  if (!ctx) return; const t = ctx.currentTime + em, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo;
  o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(saida); o.start(t); o.stop(t + dur + 0.02);
}
export const toc = (i = 0) => desliza(210 + (i % 5) * 25, 90, 0.07, 0.13);
export const certo = () => [72, 76, 79, 84].forEach((n, i) => sino(n, i * 0.09, 0.2));
export const errado = () => { sino(63, 0, 0.18); sino(60, 0.2, 0.18); sino(57, 0.42, 0.16, 1.8); };
export function miau(tom = 1, em = 0) { desliza(520 * tom, 860 * tom, 0.13, 0.07, 'sawtooth', em); desliza(860 * tom, 430 * tom, 0.34, 0.07, 'sawtooth', em + 0.12); }
export function melodia() { // refrão de Jingle Bells (1857, domínio público)
  const n = [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, 0.5], [76, 4], [77, 1], [77, 1], [77, 1.5], [77, 0.5], [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5], [79, 1], [79, 1], [77, 1], [74, 1], [72, 4]];
  let t = 0.2; for (const [m, d] of n) { sino(m + 12, t, 0.2, 1.4); if (d >= 1) sino(m - 12, t, 0.09, 1.2); t += d * 0.27; }
}

/* ── música de fundo: caixinha de música com canções natalinas em domínio público ── */
const DO = [48, 55, 60, 64], FA = [53, 57, 60, 65], SOL = [43, 50, 59, 62];
const frase = (s) => s.trim().split(/\s+/).map((x) => x.split(':').map(Number)); // "nota:tempos"
export const CANCOES = [
  { // Noite Feliz (Gruber, 1818)
    tempo: 0.33, passo: 2,
    notas: frase(`67:3 69:1 67:2 64:6 67:3 69:1 67:2 64:6 74:4 74:2 71:6 72:4 72:2 67:6
      69:4 69:2 72:3 71:1 69:2 67:3 69:1 67:2 64:6 69:4 69:2 72:3 71:1 69:2 67:3 69:1 67:2 64:6
      74:4 74:2 77:3 74:1 71:2 72:6 76:6 72:2 67:2 64:2 67:3 65:1 62:2 60:12`),
    acordes: [[DO, 24], [SOL, 12], [DO, 12], [FA, 12], [DO, 12], [FA, 12], [DO, 12], [SOL, 12], [DO, 18], [SOL, 6], [DO, 12]],
  },
  { // O Tannenbaum (tradicional)
    tempo: 0.66, passo: 0.5,
    notas: frase(`67:1 72:.75 72:.25 72:1.5 74:.5 76:.75 76:.25 76:1.5 76:.5 74:.5 76:.5 77:1 71:1 74:1 72:1
      67:1 72:.75 72:.25 72:1.5 74:.5 76:.75 76:.25 76:1.5 76:.5 74:.5 76:.5 77:1 71:1 74:1 72:1.5
      79:.5 79:.5 76:.5 81:1.5 79:.5 79:.5 77:.5 77:1.5 77:.5 77:.5 74:.5 79:1.5 77:.5 77:.5 76:.5 76:1
      67:1 72:.75 72:.25 72:1.5 74:.5 76:.75 76:.25 76:1.5 76:.5 74:.5 76:.5 77:1 71:1 74:1 72:2`),
    acordes: [[DO, 7], [SOL, 3], [DO, 9], [SOL, 3], [DO, 6], [SOL, 6], [DO, 9], [SOL, 3], [DO, 3]],
  },
  { // Deck the Halls (tradicional galesa)
    tempo: 0.5, passo: 1,
    notas: frase(`79:1.5 77:.5 76:1 74:1 72:1 74:1 76:1 72:1 74:.5 76:.5 77:.5 74:.5 76:1.5 74:.5 72:1 71:1 72:2
      79:1.5 77:.5 76:1 74:1 72:1 74:1 76:1 72:1 74:.5 76:.5 77:.5 74:.5 76:1.5 74:.5 72:1 71:1 72:2
      74:1.5 76:.5 77:1 74:1 76:1.5 77:.5 79:1 74:1 76:.5 78:.5 79:1 81:.5 83:.5 84:1 83:1 81:1 79:2
      79:1.5 77:.5 76:1 74:1 72:1 74:1 76:1 72:1 81:.5 81:.5 81:.5 81:.5 79:1.5 77:.5 76:1 74:1 72:2`),
    acordes: [[DO, 8], [SOL, 2], [DO, 2], [SOL, 2], [DO, 10], [SOL, 2], [DO, 2], [SOL, 2], [DO, 2], [SOL, 4], [DO, 6], [SOL, 6], [DO, 8], [FA, 2], [DO, 2], [SOL, 2], [DO, 2]],
  },
];
let fundo, relogio, fila = [], proximo = 0, vez = 0;
function nota(m, t, vol, dur, pad) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = pad ? 'triangle' : 'sine'; o.frequency.value = hz(m);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (pad ? 0.05 : 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(fundo); o.start(t); o.stop(t + dur + 0.05);
}
function enfileirar() { // transforma a próxima canção em notas com hora marcada
  const c = CANCOES[vez++ % CANCOES.length], ini = proximo; let b = 0;
  for (const [m, d] of c.notas) { const t = ini + b * c.tempo; fila.push([t, m + 12, 0.17, 2.1], [t, m + 24, 0.04, 0.9]); b += d; }
  b = 0; for (const [ac, d] of c.acordes) { for (let k = 0; k < d - 1e-6; k += c.passo) fila.push([ini + (b + k) * c.tempo, ac[[0, 2, 3, 1][Math.round(k / c.passo) % 4]], 0.075, 1.5, true]); b += d; }
  fila.sort((x, y) => x[0] - y[0]); proximo = ini + b * c.tempo + 2.6; // respiro entre canções
}
function tocarFundo() {
  if (relogio) return;
  fundo = ctx.createGain(); fundo.gain.value = 0.9; fundo.connect(saida); proximo = ctx.currentTime + 0.8;
  relogio = setInterval(() => {
    if (ctx.state !== 'running') return; const ate = ctx.currentTime + 1.2;
    if (!fila.length && proximo < ate) enfileirar();
    while (fila.length && fila[0][0] < ate) { const [t, ...n] = fila.shift(); nota(n[0], Math.max(t, ctx.currentTime), ...n.slice(1)); }
  }, 250);
}
/** Abaixa a música de fundo por `s` segundos, para outra melodia aparecer. */
export function silenciarFundo(s) {
  if (!fundo) return; const t = ctx.currentTime, g = fundo.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 0.6); g.setValueAtTime(0, t + s); g.linearRampToValueAtTime(0.9, t + s + 3);
}
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
