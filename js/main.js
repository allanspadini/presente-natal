import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ITENS, MESA, avaliar } from './regras.js';
import { criarMundo, u } from './mundo.js';
import { criarCenas, MINIATURA } from './cenas.js';
import * as som from './som.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── motor ── */
let render; // tenta do modo mais bonito ao mais simples antes de desistir
for (const op of [{ antialias: true, powerPreference: 'high-performance' }, { antialias: false }, { antialias: false, powerPreference: 'low-power', precision: 'mediump' }]) {
  try { render = new THREE.WebGLRenderer({ canvas: $('#tela'), alpha: true, ...op }); break; } catch { /* próxima opção */ }
}
if (!render) { $('#fala').textContent = 'O 3D não abriu nesta janela. Feche e abra o navegador de novo; se continuar, tente em outro aparelho.'; $('#carregando').remove(); throw new Error('sem WebGL'); }
// Se a placa de vídeo reiniciar, recomeça sozinho (no máximo uma vez por minuto).
$('#tela').addEventListener('webglcontextlost', (e) => {
  e.preventDefault(); let antes = 0; try { antes = +sessionStorage.getItem('globo-queda') || 0; sessionStorage.setItem('globo-queda', Date.now()); } catch { /* sem armazenamento */ }
  if (Date.now() - antes > 60000) setTimeout(() => location.reload(), 1200); else $('#fala').textContent = 'O vídeo do aparelho reiniciou. Recarregue a página para continuar.';
});
render.toneMapping = THREE.ACESFilmicToneMapping; render.toneMappingExposure = 1.12; render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFShadowMap;
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.5, 300);
const amb = new THREE.PMREMGenerator(render).fromScene(new RoomEnvironment(), 0.04).texture;
let tweens = [], tempo = 0;
const motor = {
  cena, vivos: [],
  anima: (dur, fn, atraso = 0) => new Promise((ok) => tweens.push({ t: -atraso, dur, fn, ok })),
  espera: (d) => motor.anima(d, () => {}),
};

await Promise.all([document.fonts.load('900 40px "Elsie Swash Caps"'), document.fonts.load('400 18px "Alegreya Sans"')]).catch(() => {});

/* ── miniaturas das cartas, fotografadas dos próprios modelos ── */
// (cópia de canvas para canvas: não lê pixels, então o anti-rastreamento do Brave não interfere)
function copiar(de) { const c = document.createElement('canvas'); c.width = c.height = 224; c.getContext('2d').drawImage(de, 0, 0); return c; }
function miniaturas() {
  const c = new THREE.Scene(), k = new THREE.PerspectiveCamera(24, 1, 0.1, 50), out = {}; c.environment = amb; c.environmentIntensity = 0.65;
  const l = new THREE.DirectionalLight('#fff1dc', 2.6); l.position.set(-3, 5, 6); c.add(l);
  render.setPixelRatio(1); render.setSize(224, 224, false); render.setClearColor(0, 0);
  for (const id of MESA) {
    const g = MINIATURA[id](); c.add(g); g.rotation.y = { treno: 0.9, cabana: -0.5, presentes: 0.55, gato: -0.25 }[id] || 0; g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g, true), m = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    const R = Math.max(s.x, s.y) / 2 + s.z * 0.18, d = (R * 1.04) / Math.tan(THREE.MathUtils.degToRad(12)) + s.z * 0.25;
    k.position.set(m.x, m.y + d * 0.24, m.z + d * 0.97); k.lookAt(m); render.render(c, k); out[id] = copiar(render.domElement); c.remove(g);
  }
  return out;
}
const fotos = miniaturas();

/* ── cena principal ── */
cena.environment = amb; cena.environmentIntensity = 0.28; cena.background = new THREE.Color('#0b0709');
cena.fog = new THREE.Fog('#000', 40, 90); cena.fog.color.setRGB(0.038, 0.02, 0.022);
const W = criarMundo(cena), C = criarCenas(motor, W);
const alvo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
const comp = new EffectComposer(render, alvo), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.5, 1.0);
comp.addPass(new RenderPass(cena, cam)); comp.addPass(bloom); comp.addPass(new OutputPass());

/* ── câmera: parada; só se move quando a pessoa arrasta (gira) ou usa roda/pinça (aproxima) ── */
const rig = { th: 0, ph: 0.16, z: 1, th2: 0, ph2: 0.16, z2: 1, y: 3.05, dist: 30 };
let qualidade = Math.min(devicePixelRatio, 2);
function ajustar() {
  const fim = document.body.classList.contains('fim'); document.body.classList.remove('fim'); // mede sempre com as cartas, para o globo não mudar de tamanho no final
  const w = innerWidth, h = innerHeight, baixo = $('#rodape').offsetHeight, cima = Math.min(70, h * 0.08);
  document.body.classList.toggle('fim', fim);
  render.setPixelRatio(qualidade); render.setSize(w, h, false); comp.setPixelRatio(qualidade); comp.setSize(w, h);
  cam.aspect = w / h; const tg = Math.tan(THREE.MathUtils.degToRad(15)), livre = Math.max(0.35, (h - baixo - cima) / h);
  rig.dist = Math.max(6.45 / tg / livre, 6.9 / (tg * cam.aspect)) + 2; cam.setViewOffset(w, h, 0, (baixo - cima) / 2, w, h);
  cena.fog.near = rig.dist + 6; cena.fog.far = rig.dist + 42; W.escala.value = (h * qualidade) / (2 * tg);
}
const dedos = new Map(); const tela = $('#tela');
tela.addEventListener('pointerdown', (e) => { tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); });
tela.addEventListener('pointermove', (e) => {
  const a = dedos.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1];
  if (dedos.size === 2) { const o = [...dedos].find(([i]) => i !== e.pointerId)[1]; zoom(Math.hypot(a[0] - o[0], a[1] - o[1]) / Math.max(20, Math.hypot(e.clientX - o[0], e.clientY - o[1]))); }
  else { rig.th2 = THREE.MathUtils.clamp(rig.th2 - dx * 0.006, -1.1, 1.1); rig.ph2 = THREE.MathUtils.clamp(rig.ph2 + dy * 0.004, 0.02, 0.75); }
  a[0] = e.clientX; a[1] = e.clientY;
});
for (const ev of ['pointerup', 'pointercancel']) tela.addEventListener(ev, (e) => dedos.delete(e.pointerId));
const zoom = (f) => { rig.z2 = THREE.MathUtils.clamp(rig.z2 * f, 0.45, 1.12); };
tela.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
addEventListener('resize', ajustar);

function passo(dt) {
  tempo += dt; u.t.value = tempo;
  for (const w of [...tweens]) { if (!tweens.includes(w)) continue; w.t += dt; if (w.t < 0) continue; const k = w.dur ? Math.min(1, w.t / w.dur) : 1; w.fn(k); if (k === 1) { tweens.splice(tweens.indexOf(w), 1); w.ok(); } }
  for (const f of [...motor.vivos]) f(tempo, dt);
  const e = 1 - Math.exp(-dt * 7); rig.th += (rig.th2 - rig.th) * e; rig.ph += (rig.ph2 - rig.ph) * e; rig.z += (rig.z2 - rig.z) * e;
  const d = rig.dist * rig.z, r = Math.cos(rig.ph) * d;
  cam.position.set(Math.sin(rig.th) * r, Math.max(-1.6, rig.y + Math.sin(rig.ph) * d), Math.cos(rig.th) * r); cam.lookAt(0, rig.y, 0);
}

/* ── jogo ── */
const salvo = (() => { try { return JSON.parse(localStorage.getItem('globo-natal')) || {}; } catch { return {}; } })();
const S = { ordem: [], noGlobo: new Set(), ocupado: true, tentativas: salvo.tentativas || 0, melhor: salvo.melhor || 0 };
const guardar = () => { try { localStorage.setItem('globo-natal', JSON.stringify({ tentativas: S.tentativas, melhor: S.melhor })); } catch { /* modo privado */ } };
guardar(); // regrava só tentativas e recorde, nunca a ordem
const cartas = {};
for (const id of MESA) {
  const b = document.createElement('button'); b.className = 'carta'; b.type = 'button';
  const img = copiar(fotos[id]); img.setAttribute('aria-hidden', 'true');
  const n = document.createElement('span'); n.className = 'nome'; n.textContent = ITENS[id].nome;
  const lacre = document.createElement('span'); lacre.className = 'lacre';
  b.append(img, n, lacre); b.addEventListener('click', () => jogar(id)); $('#mesa').append(b); cartas[id] = b;
}
function falar(t, tipo = '') { const f = $('#fala'); f.className = ''; void f.offsetWidth; f.className = 'entra ' + tipo; f.textContent = t; }
function pintarMesa() {
  for (const id of MESA) {
    const i = S.ordem.findIndex((o) => o.id === id), c = cartas[id];
    c.disabled = i >= 0; c.classList.toggle('usada', i >= 0); c.querySelector('.lacre').textContent = i >= 0 ? i + 1 : '';
    c.setAttribute('aria-label', `${ITENS[id].nome}${i >= 0 ? `, escolhido em ${i + 1}º` : ''}`);
  }
  $('#placar').textContent = S.tentativas ? `Tentativa ${S.tentativas + 1} · Melhor ${S.melhor}/10` : 'Primeira tentativa';
}
function travar(v) { S.ocupado = v; $('#mesa').classList.toggle('espera', v); $('#mesa').setAttribute('aria-busy', v); }

async function jogar(id) {
  if (S.ocupado || S.noGlobo.has(id)) return;
  som.acordar(); travar(true); const r = avaliar(id, S.noGlobo);
  S.noGlobo.add(id); S.ordem.push({ id, certo: r.certo }); pintarMesa(); $('#agitar').hidden = false;
  falar(`${ITENS[id].nome}…`); som.sino(79, 0, 0.12);
  await motor.espera(0.45); await C.cenas[id](r.certo);
  falar(r.texto, r.certo ? 'certo' : 'errado'); (r.certo ? som.certo : som.errado)();
  C.crescer();
  if (S.ordem.length === 10) { await motor.espera(2.8); return terminar(); }
  travar(false);
}
async function terminar() {
  const pts = S.ordem.filter((o) => o.certo).length, venceu = pts === 10;
  S.tentativas++; S.melhor = Math.max(S.melhor, pts); guardar();
  if (venceu) { falar(''); await C.final(innerWidth < innerHeight); }
  $('#resultado').textContent = venceu ? 'Feliz Natal!' : `${pts} de 10 floresceram`;
  const quem = (params.get('para') || '').slice(0, 40);
  $('#dica').textContent = venceu ? `${quem ? quem + ', você' : 'Você'} encontrou a única ordem em que tudo floresce, em ${S.tentativas} ${S.tentativas === 1 ? 'tentativa' : 'tentativas'}.`
    : pts >= 8 ? 'Falta muito pouco. Quem chegou cedo demais?' : pts >= 5 ? 'O globo está pegando o jeito. Repare no que cada item estava procurando.' : 'Cada coisa espera por outra. O que precisa existir antes de todas?';
  $('#ordem').replaceChildren(...S.ordem.map((o) => { const l = document.createElement('li'); l.className = o.certo ? 'ok' : 'nao'; const i = copiar(fotos[o.id]); i.setAttribute('role', 'img'); i.setAttribute('aria-label', `${ITENS[o.id].nome}: ${o.certo ? 'floresceu' : 'não deu certo'}`); l.append(i); return l; }));
  document.body.classList.add('fim'); document.body.classList.toggle('vitoria', venceu); falar(''); $('#agitar').hidden = true; $('#denovo').focus({ preventScroll: true });
}
async function agitar() {
  som.acordar(); tweens = []; travar(true); document.body.classList.remove('fim', 'vitoria'); $('#agitar').hidden = true; falar('Agitando…');
  for (let i = 0; i < 9; i++) som.sino(76 + ((i * 5) % 13), i * 0.09, 0.08, 0.5);
  const m = W.mundo; let trocou = false;
  await motor.anima(calmo ? 0.6 : 1.8, (k) => {
    if (!calmo) { const a = Math.sin(k * Math.PI); m.rotation.z = Math.sin(k * 34) * 0.075 * a; m.position.set(Math.sin(k * 34) * 0.35 * a, a * 0.5, 0); u.giro.value = k < 0.5 ? k * 2 : 2 - k * 2; u.queda.value = Math.sin(k * Math.PI); }
    if (k > 0.5 && !trocou) { trocou = true; const g = u.giro.value, q = u.queda.value; m.rotation.z = 0; C.limpar(); u.giro.value = g; u.queda.value = q; S.ordem = []; S.noGlobo.clear(); pintarMesa(); }
  });
  m.rotation.z = 0; m.position.set(0, 0, 0); u.giro.value = u.queda.value = 0; falar('Tente outra ordem. O que vem primeiro?'); travar(false);
}
$('#agitar').addEventListener('click', agitar); $('#denovo').addEventListener('click', agitar);
const botaoSom = $('#som'), rotular = () => { botaoSom.textContent = som.estaMudo() ? 'Som desligado' : 'Som ligado'; botaoSom.setAttribute('aria-pressed', !som.estaMudo()); }; rotular();
botaoSom.addEventListener('click', () => { som.acordar(); som.alternarMudo(); rotular(); });

// a música começa no primeiro toque ou tecla: os navegadores não deixam tocar antes disso
for (const ev of ['pointerup', 'keydown']) addEventListener(ev, som.acordar, { once: true });

/* ── começo ── */
C.limpar(); pintarMesa(); ajustar(); passo(0.01); comp.render();
$('#carregando').classList.add('some'); setTimeout(() => $('#carregando').remove(), 900);
travar(false); falar(S.tentativas ? 'O globo está vazio outra vez. Por onde o Natal começa?' : 'Dez itens, uma única ordem certa. Por onde o Natal começa?');

let ant = performance.now(), lentos = 0, manual = false;
function quadro(agora) {
  requestAnimationFrame(quadro); if (manual) return; const dt = (agora - ant) / 1000; ant = agora; passo(Math.min(dt, 0.05)); comp.render();
  if (dt > 0.03 && dt < 0.25) lentos++; else lentos = Math.max(0, lentos - 1); // aparelho lento: reduz a resolução
  if (lentos > 50 && qualidade > 0.8) { lentos = 0; qualidade = Math.max(0.75, qualidade * 0.8); ajustar(); }
}
requestAnimationFrame(quadro);

// ?teste permite avançar o tempo à mão, para conferir as animações sem esperar.
if (params.has('teste')) window.globo = { S, jogar, agitar, rig, async avanca(s) { manual = true; for (let t = 0; t < s; t += 1 / 30) { passo(1 / 30); await 0; await 0; await 0; await 0; } comp.render(); }, async tudo(ids, s = 9) { for (const id of ids) { jogar(id); await this.avanca(s); } return S.ordem.map((o) => o.id + ':' + o.certo).join(' '); } };
