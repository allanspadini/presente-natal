// Todos os modelos são construídos por código: nenhum arquivo 3D para carregar.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const neve = { value: 0 }; // 0 = outono, 1 = tudo coberto

// Pseudoaleatório com semente: o cenário sai igual em toda partida.
export function sorteio(s) {
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Faz a neve se acumular em tudo que está voltado para cima. */
export function nevavel(m, limiar = 0.35) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uNeve = neve;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundoN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 pN = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          pN = instanceMatrix * pN;
        #endif
        vMundoN = (modelMatrix * pN).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundoN;\nuniform float uNeve;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float cima = smoothstep(${limiar.toFixed(2)}, ${(limiar + 0.35).toFixed(2)}, inverseTransformDirection(normal, viewMatrix).y);
          float r = 0.5 + 0.25 * (sin(vMundoN.x * 3.1 + vMundoN.z * 1.7) + sin(vMundoN.z * 4.3 - vMundoN.x * 2.1));
          float q = cima * smoothstep(0.0, 0.4, uNeve * 1.45 - r);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.60, 0.70, 0.88), q);
          roughnessFactor = mix(roughnessFactor, 0.85, q);
          metalnessFactor = mix(metalnessFactor, 0.0, q);
        }`);
  };
  m.customProgramCacheKey = () => 'neve' + limiar;
  return m;
}

const cache = new Map();
export function mat(cor, { n = false, r = 0.75, m = 0, e = 0, vc = false, lim = 0.35 } = {}) {
  const k = [cor, n, r, m, e, vc, lim].join();
  if (!cache.has(k)) {
    const x = new THREE.MeshStandardMaterial({ color: cor, roughness: r, metalness: m, vertexColors: vc });
    if (e) { x.emissive.set(cor); x.emissiveIntensity = e; }
    cache.set(k, n ? nevavel(x, lim) : x);
  }
  return cache.get(k);
}
export function malha(geo, material, x = 0, y = 0, z = 0, sombra = true) {
  const o = new THREE.Mesh(geo, material);
  o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true;
  return o;
}
const esfera = (r, a = 24, b = 18) => new THREE.SphereGeometry(r, a, b);
const caixa = (x, y, z, r = 0.03) => new RoundedBoxGeometry(x, y, z, 2, Math.min(r, x / 2.1, y / 2.1, z / 2.1));

function pintar(geo, fn) {
  const p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { fn(k, p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); k.toArray(c, i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

/* ───────────── Gato laranja ───────────── */
const LARANJA = new THREE.Color('#f28a2a'), LISTRA = new THREE.Color('#b9480f'), CREME = new THREE.Color('#ffe9cf');
const macio = THREE.MathUtils.smoothstep;

export function gato({ pose = 'sentado', gorro = false, cachecol = false, galhada = false } = {}) {
  const g = new THREE.Group(), pelo = mat('#ffffff', { vc: true, r: 0.9 });
  const creme = mat('#ffe9cf', { r: 0.9 }), laranja = mat('#f28a2a', { r: 0.9 }), rosa = mat('#ee8f86', { r: 0.6 });
  const correndo = pose === 'correndo';
  const corpo = new THREE.Group(); g.add(corpo);

  if (correndo) {
    const geo = pintar(esfera(0.25, 40, 30).scale(1, 1, 1.75), (c, x, y, z) => {
      c.copy(LARANJA).lerp(LISTRA, macio(Math.sin(z * 26 + Math.abs(x) * 4), 0.35, 0.7) * macio(y, -0.08, 0.05));
      c.lerp(CREME, macio(-y, 0.1, 0.2));
    });
    corpo.add(malha(geo, pelo, 0, 0.46, 0));
    g.userData.pernas = [];
    for (const [x, z] of [[-0.13, 0.27], [0.13, 0.27], [-0.13, -0.27], [0.13, -0.27]]) {
      const p = new THREE.Group(); p.position.set(x, 0.4, z);
      p.add(malha(new THREE.CapsuleGeometry(0.062, 0.24, 6, 12), laranja, 0, -0.17, 0), malha(esfera(0.075, 14, 10), creme, 0, -0.32, 0.02));
      corpo.add(p); g.userData.pernas.push(p);
    }
  } else {
    const geo = pintar(esfera(0.34, 44, 34).scale(1, 1.22, 1.02), (c, x, y, z) => {
      c.copy(LARANJA).lerp(LISTRA, macio(Math.sin(y * 25 + Math.abs(x) * 5), 0.35, 0.7) * macio(0.17 - z, 0, 0.1));
      c.lerp(CREME, macio(z - Math.abs(x) * 0.9, 0.17, 0.25));
    });
    corpo.add(malha(geo, pelo, 0, 0.42, 0));
    for (const l of [-1, 1]) {
      corpo.add(malha(pintar(esfera(0.2, 26, 20).scale(0.8, 1, 1.25), (c, x, y, z) => c.copy(LARANJA).lerp(LISTRA, macio(Math.sin(z * 28 + y * 9), 0.45, 0.75))), pelo, l * 0.24, 0.2, 0.02));
      corpo.add(malha(new THREE.CapsuleGeometry(0.075, 0.26, 6, 14), laranja, l * 0.115, 0.22, 0.27));
      corpo.add(malha(esfera(0.092, 18, 14).scale(1, 0.72, 1.25), creme, l * 0.115, 0.066, 0.33));
      corpo.add(malha(esfera(0.085, 16, 12).scale(1, 0.7, 1.4), creme, l * 0.27, 0.06, 0.24));
    }
  }

  const cab = new THREE.Group();
  cab.position.set(0, correndo ? 0.72 : 1.0, correndo ? 0.5 : 0.09);
  corpo.add(cab);
  cab.add(malha(pintar(esfera(0.31, 48, 36).scale(1.13, 0.94, 0.98), (c, x, y, z) => {
    c.copy(LARANJA);
    const testa = macio(y, 0.09, 0.15) * macio(Math.cos(x * 44), 0.35, 0.7) * macio(0.17 - Math.abs(x), 0, 0.04);
    const lado = macio(Math.sin(y * 34 + 1), 0.4, 0.75) * macio(Math.abs(x), 0.22, 0.27);
    c.lerp(LISTRA, Math.max(testa, lado));
    c.lerp(CREME, macio(z - y * 0.5 - Math.abs(x) * 0.75, 0.24, 0.29) * macio(0.02 - y, 0, 0.06));
  }), pelo));
  for (const l of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(l * 0.2, 0.22, 0); o.rotation.z = -l * 0.32;
    o.add(malha(new THREE.ConeGeometry(0.125, 0.25, 20).scale(1, 1, 0.55), laranja, 0, 0.07, 0));
    o.add(malha(new THREE.ConeGeometry(0.08, 0.17, 16).scale(1, 1, 0.4), rosa, 0, 0.055, 0.045, false));
    cab.add(o); (g.userData.orelhas ||= []).push(o);
    cab.add(malha(esfera(0.085, 18, 14).scale(1.1, 0.8, 0.8), creme, l * 0.062, -0.1, 0.27));
    const olho = new THREE.Group(); olho.position.set(l * 0.135, 0.035, 0.258); olho.rotation.y = l * 0.42;
    olho.add(malha(esfera(0.075, 22, 16).scale(1, 1.12, 0.5), mat('#c9d84c', { r: 0.15, e: 0.12 }), 0, 0, 0, false));
    olho.add(malha(esfera(0.057, 20, 14).scale(1, 1.15, 0.45), mat('#0d0a10', { r: 0.05 }), 0, 0, 0.018, false));
    olho.add(malha(esfera(0.019, 10, 8), mat('#ffffff', { e: 1 }), 0.02, 0.032, 0.04, false));
    olho.add(malha(esfera(0.009, 8, 6), mat('#ffffff', { e: 1 }), -0.018, -0.025, 0.044, false));
    cab.add(olho); (g.userData.olhos ||= []).push(olho);
    for (const k of [-1, 0, 1]) {
      const b = malha(new THREE.CylinderGeometry(0.004, 0.002, 0.26, 4), creme, l * 0.24, -0.09 + k * 0.03, 0.25, false);
      b.rotation.set(0, -l * 0.35, Math.PI / 2 + l * k * 0.16); cab.add(b);
    }
  }
  cab.add(malha(esfera(0.03, 12, 10).scale(1.25, 0.8, 0.8), rosa, 0, -0.055, 0.335, false));

  const cauda = [];
  for (let i = 0; i < 16; i++) {
    const s = malha(esfera(0.078 - i * 0.0013, 14, 10), i > 13 ? creme : i % 4 === 3 ? mat('#b9480f', { r: 0.9 }) : laranja);
    corpo.add(s); cauda.push(s);
  }
  if (cachecol) {
    const verm = mat('#c3202f', { r: 0.95 });
    const a = malha(new THREE.TorusGeometry(0.205, 0.062, 12, 32), verm, 0, correndo ? 0.6 : 0.77, correndo ? 0.36 : 0.07);
    a.rotation.x = Math.PI / 2 - (correndo ? 0.7 : 0.12); corpo.add(a);
    if (!correndo) { const p = malha(caixa(0.11, 0.27, 0.05), verm, 0.1, 0.62, 0.32); p.rotation.set(-0.22, 0, 0.12); corpo.add(p); }
  }
  if (gorro) { const h = gorroNoel(0.21); h.position.set(0.05, 0.24, -0.01); h.rotation.z = -0.2; cab.add(h); }
  if (galhada) for (const l of [-1, 1]) {
    const h = new THREE.Group(), m = mat('#6b4128'); h.position.set(l * 0.08, 0.27, 0); h.rotation.z = -l * 0.35;
    h.add(malha(new THREE.CapsuleGeometry(0.02, 0.28, 4, 8), m, 0, 0.14, 0));
    for (const [y, r] of [[0.13, 0.9], [0.22, -0.8]]) { const p = malha(new THREE.CapsuleGeometry(0.016, 0.1, 4, 8), m, -Math.sin(r) * 0.06, y + 0.04, 0); p.rotation.z = r; h.add(p); }
    cab.add(h);
  }
  const fase = Math.random() * 9;
  g.userData.cabeca = cab; g.userData.corpo = corpo;
  g.userData.anima = (t) => {
    t += fase;
    cauda.forEach((s, i) => {
      const u = i / 15, w = Math.sin(t * (correndo ? 6 : 1.9) - u * 2.4) * u;
      if (correndo) s.position.set(w * 0.16, 0.5 + u * u * 0.5, -0.4 - u * 0.5);
      else s.position.set(0.12 + Math.sin(u * 2.4) * 0.42 + w * 0.08, 0.1 + u * u * 0.52, -0.3 - Math.sin(u * 3) * 0.16);
    });
    const pisca = t % 3.7 < 0.13 ? 0.08 : 1;
    g.userData.olhos.forEach((o) => { o.scale.y = pisca; });
    cab.rotation.z = Math.sin(t * 0.7) * 0.07;
    if (!correndo) corpo.scale.y = 1 + Math.sin(t * 2.2) * 0.012;
    g.userData.orelhas[0].rotation.x = t % 2.9 < 0.16 ? 0.3 : 0;
    if (correndo) g.userData.pernas.forEach((p, i) => { p.rotation.x = Math.sin(t * 9 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.75; });
  };
  g.userData.anima(0);
  return g;
}

export function gorroNoel(r = 0.2) {
  const g = new THREE.Group(), v = mat('#c81e2c', { r: 0.85 }), b = mat('#fff6ea', { r: 1 });
  const c = malha(new THREE.ConeGeometry(r * 0.95, r * 1.9, 24, 6), v, 0, r * 0.95, 0);
  const p = c.geometry.attributes.position; // dobra a pontinha
  for (let i = 0; i < p.count; i++) { const u = (p.getY(i) + r * 0.95) / (r * 1.9); p.setX(i, p.getX(i) + u * u * r * 0.8); p.setY(i, p.getY(i) - u * u * u * r * 0.55); }
  c.geometry.computeVertexNormals();
  const a = malha(new THREE.TorusGeometry(r * 0.9, r * 0.24, 12, 28), b); a.rotation.x = Math.PI / 2;
  g.add(c, a, malha(esfera(r * 0.27, 14, 12), b, r * 0.85, r * 1.35, 0));
  return g;
}

/* ───────────── Pinheiros ───────────── */
export const ARVORE = { h: 4.7, r: 1.6 };
export const raioArvore = (y, a = ARVORE) => a.r * Math.pow(Math.max(0, 1 - (y - 0.45) / (a.h - 0.45)), 0.85);
const ramo = (() => {
  const g = new THREE.ConeGeometry(0.17, 1, 7, 4); g.translate(0, 0.5, 0); g.scale(1.45, 1, 0.75); g.rotateX(Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setY(i, p.getY(i) - 0.32 * z + 0.3 * z * z); }
  g.computeVertexNormals(); return g;
})();

export function pinheiro({ h = ARVORE.h, r = ARVORE.r, aneis = 25, cheio = 36, seed = 5, tom = 0, congelado = false } = {}) {
  const g = new THREE.Group(), rnd = sorteio(seed), dados = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), c = new THREE.Color();
  for (let k = 0; k < aneis; k++) {
    const u = k / (aneis - 1), y = 0.1 * h + u * 0.86 * h, R = raioArvore(y, { h: h * 1.02, r });
    const n = Math.max(5, Math.round(cheio * (1 - u * 0.85)));
    for (let i = 0; i < n; i++) {
      e.set(0.12 + rnd() * 0.3 - u * 0.35, ((i + (k % 2) / 2 + rnd() * 0.5) / n) * Math.PI * 2, (rnd() - 0.5) * 0.5);
      const s = R * (0.9 + rnd() * 0.24), l = Math.min(1.3, 0.42 + s * 0.62) * (h / ARVORE.h) ** 0.25;
      m.compose(new THREE.Vector3(0, y, 0), q.setFromEuler(e), new THREE.Vector3(l, l, s));
      if (congelado) c.setHSL(0.09, 0.25, 0.22 + rnd() * 0.1); else c.setHSL(0.4 + tom + rnd() * 0.035, 0.48, 0.13 + rnd() * 0.09 + u * 0.05);
      dados.push([m.clone(), c.clone()]);
    }
  }
  const ins = new THREE.InstancedMesh(ramo, mat('#ffffff', { n: true, r: 0.85, lim: 0.62 }), dados.length);
  dados.forEach(([a, b], i) => { ins.setMatrixAt(i, a); ins.setColorAt(i, b); });
  ins.castShadow = ins.receiveShadow = true; ins.frustumCulled = false;
  const miolo = malha(new THREE.ConeGeometry(r * 0.62, h * 0.86, 20), mat(congelado ? '#33271f' : '#0c2a20', { r: 1 }), 0, h * 0.5, 0);
  g.add(ins, miolo, malha(new THREE.CylinderGeometry(0.02 * h, 0.045 * h, h * 0.9, 10), mat('#4b2f1f'), 0, h * 0.42, 0));
  return g;
}

/* ───────────── Cabana ───────────── */
export function cabana({ torta = false } = {}) {
  const g = new THREE.Group(), rnd = sorteio(3), W = 2.3, D = 1.8, passo = 0.205, r = 0.115;
  const tons = ['#8a5431', '#7a4828', '#965f39', '#6f4023'].map((c) => mat(c, { r: 0.85 }));
  const ponta = mat('#d9a878', { r: 0.9 }), tom = () => tons[(rnd() * 4) | 0];
  const tora = (len, x, y, z, eixo) => {
    const o = new THREE.Group(); o.position.set(x, y, z);
    if (eixo === 'x') o.rotation.z = Math.PI / 2; else o.rotation.x = Math.PI / 2;
    o.add(malha(new THREE.CylinderGeometry(r, r, len, 12), tom()));
    for (const l of [-1, 1]) o.add(malha(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.012, 12), ponta, 0, l * (len / 2 + 0.004), 0, false));
    g.add(o);
  };
  g.add(malha(caixa(W + 0.35, 0.16, D + 0.35), mat('#6d6a70', { n: true }), 0, 0.02, 0));
  const N = 7;
  for (let k = 0; k < N; k++) {
    const y = 0.2 + k * passo;
    for (const l of [-1, 1]) { tora(W + 0.34, 0, y, l * D / 2, 'x'); tora(D + 0.34, l * W / 2, y + passo / 2, 0, 'z'); }
  }
  const topo = 0.2 + N * passo, alt = 1.12;
  for (let k = 0; k < 5; k++) { const len = D * (1 - (k + 0.6) / 5.4); for (const l of [-1, 1]) tora(len, l * W / 2, topo + k * 0.2 + 0.08, 0, 'z'); }
  // porta e janelas
  const vidro = new THREE.MeshStandardMaterial({ color: '#26324a', emissive: '#ff9a35', emissiveIntensity: 0, roughness: 0.25 });
  g.userData.vidro = vidro;
  const claro = mat('#e8cfa6'), f = D / 2 + r;
  g.add(malha(caixa(0.62, 1.08, 0.1), claro, 0, 0.66, f), malha(caixa(0.5, 0.98, 0.1), mat('#a12a2a', { r: 0.6 }), 0, 0.63, f + 0.03));
  g.add(malha(esfera(0.03, 10, 8), mat('#f3c25b', { m: 0.9, r: 0.25 }), 0.17, 0.6, f + 0.1));
  const coroa = malha(new THREE.TorusGeometry(0.12, 0.042, 10, 24), mat('#24583a'), 0, 0.85, f + 0.11); g.add(coroa);
  for (let i = 0; i < 6; i++) g.add(malha(esfera(0.022, 8, 6), mat('#e0303a', { r: 0.3 }), Math.cos(i * 1.047) * 0.12, 0.85 + Math.sin(i * 1.047) * 0.12, f + 0.15, false));
  for (const l of [-1, 1]) {
    const x = l * 0.74;
    g.add(malha(caixa(0.52, 0.56, 0.08), claro, x, 0.86, f), malha(new THREE.PlaneGeometry(0.42, 0.46), vidro, x, 0.86, f + 0.045, false));
    g.add(malha(caixa(0.035, 0.46, 0.03, 0.01), claro, x, 0.86, f + 0.055), malha(caixa(0.42, 0.035, 0.03, 0.01), claro, x, 0.86, f + 0.055));
    g.add(malha(caixa(0.6, 0.07, 0.17), mat('#8a5431', { n: true }), x, 0.55, f + 0.06));
  }
  const lateral = malha(new THREE.CircleGeometry(0.2, 24), vidro, -W / 2 - r - 0.03, 1.72, 0, false); lateral.rotation.y = -Math.PI / 2; g.add(lateral);
  // telhado: fileiras de telhas de madeira
  const meia = D / 2 + 0.36, incl = Math.atan2(alt, D / 2), comp = Math.hypot(meia, meia * Math.tan(incl)), L = W + 0.62;
  for (const l of [-1, 1]) for (let k = 0; k < 6; k++) {
    const u = (k + 0.5) / 6, cols = 9;
    for (let i = 0; i < cols; i++) {
      const t = malha(caixa(L / cols - 0.012, 0.07, comp / 6 + 0.09, 0.025), mat(['#5a3a33', '#654238', '#50332e'][(rnd() * 3) | 0], { n: true }),
        -L / 2 + (i + 0.5) * L / cols, topo + alt + 0.14 - u * comp * Math.sin(incl), l * u * comp * Math.cos(incl));
      t.rotation.x = l * (incl - 0.07); t.position.y += rnd() * 0.012; g.add(t);
    }
  }
  g.add(malha(caixa(L + 0.06, 0.12, 0.2, 0.05), mat('#50332e', { n: true }), 0, topo + alt + 0.17, 0));
  // chaminé de pedra
  const ch = new THREE.Group(); ch.position.set(0.68, topo + 0.5, -0.42);
  for (let k = 0; k < 6; k++) for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + (k % 2) * 0.35;
    const p = malha(caixa(0.27, 0.17, 0.25, 0.05), mat(['#8d8790', '#77727d', '#a39b9d'][(rnd() * 3) | 0]), Math.cos(a) * 0.12, k * 0.17, Math.sin(a) * 0.12); p.rotation.y = -a; ch.add(p);
  }
  ch.add(malha(caixa(0.56, 0.1, 0.56), mat('#6d6a70', { n: true }), 0, 1.05, 0)); g.add(ch);
  g.userData.chamine = new THREE.Vector3(0.68, topo + 1.65, -0.42);
  // degrau, lampião e lenha
  g.add(malha(caixa(0.85, 0.1, 0.36), mat('#8a5431', { n: true }), 0, 0.05, f + 0.22));
  for (let i = 0; i < 6; i++) { const y = i < 3 ? 0.1 : i < 5 ? 0.27 : 0.44, x = -1.5 - [0, 0.2, 0.4, 0.1, 0.3, 0.2][i]; const o = malha(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 10), i % 2 ? ponta : tons[0], x, y, 0.35); o.rotation.x = Math.PI / 2; g.add(o); }
  if (torta) { g.scale.setScalar(0.52); g.rotation.z = 0.13; }
  return g;
}

/* ───────────── Itens menores ───────────── */
export function semente() {
  const g = new THREE.Group(), c = mat('#6a4225', { r: 0.9 });
  g.add(malha(new THREE.LatheGeometry([[0, 0], [0.1, 0.04], [0.25, 0.22], [0.29, 0.45], [0.26, 0.62], [0, 0.66]].map((p) => new THREE.Vector2(...p)), 32), mat('#c98a3f', { r: 0.35 })));
  g.add(malha(esfera(0.33, 32, 20).scale(1, 0.62, 1), c, 0, 0.66, 0));
  for (let k = 0; k < 4; k++) for (let i = 0; i < 16 - k * 3; i++) { const a = (i + k / 2) / (16 - k * 3) * 6.283, R = 0.325 * Math.cos(k * 0.38); g.add(malha(esfera(0.055, 8, 6).scale(1, 0.6, 1), mat('#7c5030', { r: 0.9 }), Math.cos(a) * R, 0.67 + Math.sin(k * 0.38) * 0.2, Math.sin(a) * R)); }
  const t = malha(new THREE.CylinderGeometry(0.03, 0.045, 0.22, 8), c, 0.02, 0.96, 0); t.rotation.z = -0.2; g.add(t);
  return g;
}

export function nuvem() {
  const g = new THREE.Group(), m = mat('#cfdcf5', { r: 1, e: 0.06 });
  for (const [x, y, z, r] of [[0, 0, 0, 0.78], [-0.8, -0.12, 0.05, 0.58], [0.82, -0.1, 0, 0.62], [-0.36, 0.4, -0.1, 0.56], [0.42, 0.36, -0.05, 0.5], [-1.35, -0.25, 0, 0.36], [1.42, -0.24, 0.05, 0.38], [0.2, -0.12, 0.42, 0.5], [-0.45, -0.18, 0.4, 0.42]]) g.add(malha(esfera(r, 28, 20), m, x, y, z, false));
  return g;
}

export function fogueira({ apagada = false } = {}) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) { const a = i * 1.257, t = malha(new THREE.CylinderGeometry(0.075, 0.085, 0.85, 10), mat(apagada ? '#2a2427' : i % 2 ? '#7a4828' : '#8a5431', { n: apagada }), Math.cos(a) * 0.17, 0.2, Math.sin(a) * 0.17); t.rotation.set(Math.sin(a) * -0.95, 0, Math.cos(a) * 0.95); g.add(t); }
  for (let i = 0; i < 9; i++) g.add(malha(esfera(0.12, 10, 8).scale(1.1, 0.75, 1), mat(i % 2 ? '#77727d' : '#8d8790', { n: true }), Math.cos(i * 0.698) * 0.55, 0.05, Math.sin(i * 0.698) * 0.55));
  if (!apagada) {
    const ch = new THREE.Group(); ch.position.y = 0.15; g.add(ch); g.userData.chamas = ch;
    const perfil = [[0, 0], [0.2, 0.08], [0.27, 0.25], [0.2, 0.5], [0.08, 0.78], [0, 0.95]].map((p) => new THREE.Vector2(...p));
    [['#e8420e', 1, 1.1, 0], ['#ff8a1c', 0.72, 1.6, 0.06], ['#ffd257', 0.42, 2, 0.12]].forEach(([c, s, e, z]) => { const f = malha(new THREE.LatheGeometry(perfil, 20), mat(c, { e, r: 1 }), 0, 0, z, false); f.scale.setScalar(s); ch.add(f); });
    for (const l of [-1, 1]) { const f = malha(new THREE.LatheGeometry(perfil, 16), mat('#ff6a14', { e: 1.2, r: 1 }), l * 0.2, 0, 0, false); f.scale.setScalar(0.55); f.rotation.z = -l * 0.3; ch.add(f); }
    g.userData.anima = (t) => ch.children.forEach((f, i) => { f.scale.y = f.scale.x * (1 + 0.16 * Math.sin(t * 9 + i * 2)); f.rotation.y = t * 2; });
  }
  return g;
}

export function novelo(r = 0.4) {
  const g = new THREE.Group(), m = mat('#d12b3c', { r: 0.95 }), m2 = mat('#b21f30', { r: 0.95 }), rnd = sorteio(11);
  g.add(malha(esfera(r * 0.93, 24, 18), m2));
  for (let i = 0; i < 26; i++) { const k = (rnd() - 0.5) * 0.9, t = malha(new THREE.TorusGeometry(r * Math.sqrt(1 - k * k) * 0.965, r * 0.055, 6, 36), i % 3 ? m : m2, 0, 0, 0, false); const o = new THREE.Group(); t.position.z = k * r * 0.96; o.add(t); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); g.add(o); }
  return g;
}

export const CORES_ENFEITE = ['#d8232f', '#f0b13c', '#2f7fc1', '#e9e4ee', '#c2459b'];
export function bolinha(cor, r = 0.16) {
  const g = new THREE.Group(), ouro = mat('#f3c25b', { m: 1, r: 0.25 });
  g.add(malha(esfera(r, 24, 18), mat(cor, { r: 0.14, m: 0.45 })), malha(new THREE.CylinderGeometry(r * 0.24, r * 0.24, r * 0.26, 12), ouro, 0, r * 1.05, 0, false), malha(new THREE.TorusGeometry(r * 0.15, r * 0.035, 6, 14), ouro, 0, r * 1.3, 0, false));
  return g;
}

export function estrela({ brilho = 1.3 } = {}) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.21 : 0.46; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 2 }); geo.translate(0, 0, -0.025);
  const g = new THREE.Group(); g.add(malha(geo, mat('#ffc34a', { r: 0.3, m: 0.35, e: brilho })));
  return g;
}

export function treno({ noel = true } = {}) {
  const g = new THREE.Group(), v = mat('#b5172a', { r: 0.3 }), ouro = mat('#f3c25b', { m: 0.95, r: 0.25 });
  const s = new THREE.Shape(); s.moveTo(-0.75, 0.05); s.lineTo(0.5, 0.05); s.quadraticCurveTo(0.95, 0.08, 0.9, 0.55); s.quadraticCurveTo(0.6, 0.42, 0.35, 0.42); s.lineTo(-0.2, 0.42); s.quadraticCurveTo(-0.45, 0.5, -0.6, 0.92); s.quadraticCurveTo(-0.95, 0.9, -0.75, 0.05);
  const casco = new THREE.ExtrudeGeometry(s, { depth: 0.62, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 16 }); casco.translate(0, 0.15, -0.31); casco.rotateY(-Math.PI / 2); // frente = +z
  g.add(malha(casco, v));
  for (const l of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([[-0.85, 0.02], [0, 0], [0.75, 0], [1.15, 0.14], [1.2, 0.42], [1.02, 0.45]].map(([z, y]) => new THREE.Vector3(l * 0.27, y, z)));
    g.add(malha(new THREE.TubeGeometry(c, 40, 0.032, 8), ouro));
    for (const z of [-0.5, 0.4]) g.add(malha(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), ouro, l * 0.27, 0.1, z));
  }
  const saco = malha(esfera(0.36, 24, 18).scale(1, 1.1, 0.95), mat('#7d5836', { r: 1 }), 0, 0.88, -0.42); g.add(saco, malha(new THREE.TorusGeometry(0.13, 0.04, 8, 20).rotateX(Math.PI / 2), ouro, 0, 1.25, -0.42), malha(new THREE.ConeGeometry(0.2, 0.2, 14, 1, true).rotateX(Math.PI), mat('#7d5836', { r: 1 }), 0, 1.36, -0.42));
  if (noel) {
    const n = new THREE.Group(), pele = mat('#f2bd9b'), b = mat('#fffaf2', { r: 1 }), t = mat('#cc1f2e', { r: 0.85 }); n.position.set(0, 0.62, 0.17);
    n.add(malha(esfera(0.29, 24, 18).scale(1, 1.05, 0.95), t, 0, 0.15, 0), malha(new THREE.TorusGeometry(0.285, 0.035, 8, 28).rotateX(Math.PI / 2), mat('#1d1a1f', { r: 0.4 }), 0, 0.1, 0), malha(esfera(0.19, 24, 18), pele, 0, 0.55, 0.02));
    n.add(malha(esfera(0.18, 20, 16).scale(1, 1.05, 0.7), b, 0, 0.45, 0.11), malha(esfera(0.04, 10, 8), mat('#e88d7a'), 0, 0.57, 0.21));
    for (const l of [-1, 1]) {
      n.add(malha(esfera(0.022, 8, 6), mat('#161218', { r: 0.1 }), l * 0.07, 0.62, 0.185, false), malha(esfera(0.05, 10, 8).scale(1.4, 0.6, 0.8), b, l * 0.05, 0.525, 0.2));
      const a = malha(new THREE.CapsuleGeometry(0.075, 0.24, 6, 12), t, l * 0.27, 0.24, 0.14); a.rotation.x = -1.1; n.add(a, malha(esfera(0.075, 12, 10), mat('#2a3b2e'), l * 0.27, 0.32, 0.33));
    }
    const h = gorroNoel(0.19); h.position.set(0, 0.68, -0.01); h.rotation.set(-0.15, 0, -0.1); n.add(h); g.add(n);
  }
  return g;
}

export function presente(cor, fita, { s = 0.62, vazio = false } = {}) {
  const g = new THREE.Group(), c = mat(cor, { r: 0.5 }), f = mat(fita, { r: 0.35 });
  // caixa oca, para o gatinho caber dentro
  const e = 0.05, h = s * 0.82;
  g.add(malha(caixa(s, e, s), c, 0, e / 2, 0));
  for (const l of [-1, 1]) { g.add(malha(caixa(s, h, e), c, 0, h / 2, l * (s - e) / 2), malha(caixa(e, h, s), c, l * (s - e) / 2, h / 2, 0)); g.add(malha(caixa(s * 0.17, h, 0.02, 0.005), f, 0, h / 2, l * (s / 2 + 0.004)), malha(caixa(0.02, h, s * 0.17, 0.005), f, l * (s / 2 + 0.004), h / 2, 0)); }
  const t = new THREE.Group(); t.position.y = h; g.add(t); g.userData.tampa = t;
  t.add(malha(caixa(s * 1.1, s * 0.17, s * 1.1), c, 0, s * 0.08, 0), malha(caixa(s * 0.18, s * 0.18, s * 1.11), f, 0, s * 0.084, 0), malha(caixa(s * 1.11, s * 0.18, s * 0.18), f, 0, s * 0.084, 0));
  for (const l of [-1, 1]) { const a = malha(new THREE.TorusGeometry(s * 0.15, s * 0.045, 8, 20).scale(1.25, 0.8, 1.6), f, l * s * 0.17, s * 0.27, 0); a.rotation.z = l * 0.35; t.add(a); }
  t.add(malha(esfera(s * 0.075, 12, 10), f, 0, s * 0.22, 0));
  if (vazio) { t.position.set(s * 0.95, 0.02, s * 0.2); t.rotation.z = -0.5; }
  return g;
}

export function caixaPapelao() {
  const g = new THREE.Group(), c = mat('#b98a56', { r: 0.95, n: true });
  for (const l of [-1, 1]) {
    g.add(malha(caixa(1, 0.62, 0.04), c, 0, 0.31, l * 0.4), malha(caixa(0.04, 0.62, 0.8), c, l * 0.48, 0.31, 0));
    const a = malha(caixa(0.36, 0.03, 0.8), c, l * 0.62, 0.56, 0); a.rotation.z = -l * 0.7; g.add(a);
  }
  const f = malha(caixa(1, 0.03, 0.3), c, 0, 0.55, 0.52); f.rotation.x = 0.8; g.add(f);
  return g;
}
