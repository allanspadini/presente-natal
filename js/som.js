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
  if (ctx.state === 'suspended') ctx.resume();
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
