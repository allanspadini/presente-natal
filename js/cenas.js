// O que acontece no globo quando cada item chega: a versão que floresce e a que dá errado.
import * as THREE from 'three';
import * as M from './modelos.js';
import * as som from './som.js';
import { altura, u, neve, texturaBrilho } from './mundo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const chao = (x, z) => V(x, altura(x, z), z);
export const suave = (k) => k * k * (3 - 2 * k), sai = (k) => 1 - (1 - k) ** 3, entra = (k) => k * k;
const mola = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const quica = (k) => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375; };

export function criarCenas(motor, W) {
  const { anima, espera } = motor, brilho = texturaBrilho();
  let palco, E; // E = estado desta partida

  function limpar() {
    if (palco) { palco.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); palco.removeFromParent(); }
    palco = new THREE.Group(); W.mundo.add(palco);
    motor.vivos.length = 0; E = { voltas: 0 };
    neve.value = 0; u.aurora.value = 0; u.queda.value = 0; u.giro.value = 0;
    W.floresta.forEach((p) => { p.visible = false; }); W.tufo.scale.y = 1; W.agua.color.set('#16384f'); W.agua.roughness = 0.3;
    if (E.gigante) E.gigante.removeFromParent(); motor.cena.getObjectByName('gigante')?.removeFromParent();
  }
  const viva = (o) => { motor.vivos.push(o.userData.anima); return o; };
  const por = (o, p, s = 1, ry = 0) => { o.position.copy(p); o.scale.setScalar(s); o.rotation.y = ry; palco.add(o); return o; };

  /* peças caindo e se encaixando */
  function montar(g, { total = 2, cai = 1.4, dur = 0.4 } = {}) {
    const f = [...g.children], passo = total / f.length;
    return Promise.all(f.map((c, i) => {
      const p = c.position.clone(), s = c.scale.clone(); c.visible = false;
      return anima(dur, (k) => { c.visible = true; c.position.set(p.x, p.y + cai * (1 - sai(k)), p.z); c.scale.copy(s).multiplyScalar(Math.max(0.01, mola(k))); if (k === 1 && i % 5 === 0) som.toc(i); }, i * passo);
    }));
  }
  function faiscas(p, { cor = ['#ffd98a', '#ffffff', '#ffb04a'], n = 40, forca = 2.2, tam = 0.22, dur = 1.3, peso = 2.4, pai = palco } = {}) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), v = [], c = new THREE.Color();
    for (let i = 0; i < n; i++) { c.set(cor[i % cor.length]).toArray(col, i * 3); v.push(V(0, 0, 0).randomDirection().multiplyScalar(forca * (0.35 + Math.random() * 0.65))); p.toArray(pos, i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({ size: tam, map: brilho, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const o = new THREE.Points(g, m); o.frustumCulled = false; pai.add(o);
    return anima(dur, (k) => { const t = sai(k) * dur * 0.75; v.forEach((d, i) => { pos[i * 3] = p.x + d.x * t; pos[i * 3 + 1] = p.y + d.y * t - peso * (k * dur) ** 2 * 0.25; pos[i * 3 + 2] = p.z + d.z * t; }); g.attributes.position.needsUpdate = true; m.opacity = 1 - k * k; if (k === 1) { o.removeFromParent(); g.dispose(); m.dispose(); } });
  }
  const poeira = (p, n = 22) => faiscas(p, { cor: ['#dfe8ff', '#ffffff'], n, forca: 1.5, tam: 0.3, dur: 0.8, peso: 1 });
  function fumaca(pai, p, { cor = '#c9cede', op = 0.3, cada = 0.38, tam = 0.35, sobe = 1.5 } = {}) {
    const s = Array.from({ length: 9 }, (_, i) => { const x = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: cor, transparent: true, depthWrite: false, opacity: 0 })); x.renderOrder = 12; pai.add(x); return x; });
    motor.vivos.push((t) => s.forEach((x, i) => { const k = (t / (9 * cada) + i / 9) % 1; x.position.set(p.x + Math.sin(k * 5 + i) * 0.15 * k + k * k * 0.45, p.y + k * sobe, p.z); x.scale.setScalar(tam * (0.6 + k * 2.6)); x.material.opacity = op * Math.sin(Math.PI * Math.min(1, k * 1.05)); }));
  }
  const cair = (o, de, ate, dur = 0.9, ease = quica) => anima(dur, (k) => o.position.set(de.x + (ate.x - de.x) * k, de.y + (ate.y - de.y) * ease(k), de.z + (ate.z - de.z) * k));
  const escalar = (o, s, dur = 0.8, e = mola) => { const a = o.scale.x; return anima(dur, (k) => o.scale.setScalar(Math.max(0.001, a + (s - a) * e(k)))); };
  async function pular(o, ate, n, dur = 0.34, alt = 0.4) {
    const de = o.position.clone(), a0 = o.rotation.y, alvo = Math.atan2(ate.x - de.x, ate.z - de.z);
    await anima(0.15, (k) => { o.rotation.y = a0 + (alvo - a0) * k; });
    for (let i = 0; i < n; i++) { const p = de.clone().lerp(ate, i / n), q = de.clone().lerp(ate, (i + 1) / n); som.toc(i); await anima(dur, (k) => { o.position.lerpVectors(p, q, k); o.position.y += Math.sin(k * Math.PI) * alt; }); }
  }
  const virar = (o, r, dur = 0.3) => { const a = o.rotation.y; return anima(dur, (k) => { o.rotation.y = a + (r - a) * suave(k); }); };

  const PE = chao(-1.7, -0.6), topoArvore = () => PE.clone().add(V(0, M.ARVORE.h * E.arvore.scale.y, 0));

  const cenas = {
    async semente(ok) {
      const s = por(M.semente(), V(PE.x, 7, PE.z), 0.75);
      await cair(s, s.position.clone(), PE, 1.1); poeira(PE);
      await anima(0.5, (k) => { s.position.y = PE.y - k * 0.6; }); s.removeFromParent();
      E.arvore = por(M.pinheiro({ congelado: !ok, cheio: ok ? 36 : 13, aneis: ok ? 25 : 11 }), PE, 0.001);
      if (!ok) { E.arvore.rotation.z = 0.16; await escalar(E.arvore, 0.36, 1.3); } else { faiscas(PE.clone().add(V(0, 0.3, 0)), { cor: ['#a8f0a0', '#ffe28a'] }); await escalar(E.arvore, 0.24, 1.1); E.viva = true; }
    },
    async nuvem(ok) {
      const n = por(M.nuvem(), V(1.75, 6.45, -1.9), 0.78), y = n.position.y;
      motor.vivos.push((t) => { n.position.set(1.75 + Math.sin(t * 0.25) * 0.25, y + Math.sin(t * 0.7) * 0.08, -1.9); });
      await montar(n, { total: 0.7, cai: -0.4 });
      som.desliza(900, 240, 1.6, 0.035, 'sine');
      const agua0 = W.agua.color.clone(), gelo = new THREE.Color('#a9cfe4');
      anima(1.2, (k) => { u.queda.value = k; });
      anima(3.2, (k) => { neve.value = k; W.tufo.scale.y = 1 - k * 0.72; W.agua.color.lerpColors(agua0, gelo, k); W.agua.roughness = 0.3 + k * 0.4; });
      await espera(ok ? 1.3 : 3.3);
      if (ok) {
        E.nevou = true; escalar(E.arvore, 0.64, 2, mola);
        for (const [i, p] of W.floresta.entries()) anima(0.9, (k) => { p.visible = true; p.scale.setScalar(Math.max(0.01, mola(k))); if (k === 1) som.sino(67 + [0, 2, 4, 7, 9][i % 5] + 12 * (i > 4), 0, 0.07); }, 0.4 + i * 0.14);
        await espera(2.5);
      }
    },
    async cabana(ok) {
      const c = E.cabana = por(M.cabana({ torta: !ok }), chao(2.2, -0.75), ok ? 1 : 0.55, -0.3);
      await montar(c, { total: ok ? 3 : 1.6, cai: 2.2 });
      poeira(c.position.clone().add(V(0, 0.2, 0.9)), 40);
      if (!ok) { som.desliza(300, 140, 0.6, 0.1); await anima(0.8, (k) => { c.rotation.z = 0.13 + Math.sin(k * 20) * 0.07 * (1 - k); }); }
    },
    async fogo(ok) {
      const p = ok ? E.cabana.position.clone().add(V(-0.35, 0.1, 1.9)) : chao(-0.2, 3.7);
      const f = viva(por(M.fogueira(), p, 0.001)); await escalar(f, 0.8, 0.6);
      const luz = new THREE.PointLight('#ff8a3c', 9, 7, 1.8); luz.position.set(0, 0.8, 0.2); f.add(luz); som.desliza(120, 420, 0.5, 0.06, 'sawtooth');
      if (!ok) {
        await espera(1.1); som.desliza(1400, 300, 0.7, 0.05, 'sine');
        await anima(0.8, (k) => { f.userData.chamas.scale.setScalar(Math.max(0.01, 1 - k)); luz.intensity = 9 * (1 - k); });
        f.removeFromParent(); por(M.fogueira({ apagada: true }), p, 0.8); fumaca(palco, p.clone().add(V(0, 0.3, 0)), { op: 0.2, tam: 0.22, sobe: 1.2 }); await espera(0.7); return;
      }
      await espera(0.5); const c = E.cabana, de = p.clone(), ate = c.position.clone().add(V(-0.1, 0.7, 0.9));
      await anima(0.7, (k) => { f.position.lerpVectors(de, ate, k); f.position.y += Math.sin(k * 3.14) * 0.6; f.scale.setScalar(0.8 * (1 - k * 0.9)); }); f.removeFromParent();
      const v = c.userData.vidro, l = new THREE.PointLight('#ff9440', 0, 7.5, 1.7); l.position.set(0, 1, 1.75); c.add(l); E.lar = l;
      fumaca(c, c.userData.chamine); faiscas(ate, { n: 50 });
      await anima(1, (k) => { v.emissiveIntensity = 1.15 * k; l.intensity = 5 * k; });
      motor.vivos.push((t) => { const b = 1 + 0.07 * Math.sin(t * 7) + 0.05 * Math.sin(t * 12.7); v.emissiveIntensity = 1.15 * b; l.intensity = 5 * b; });
    },
    async gato(ok) {
      const casa = chao(0.75, 2.45);
      if (ok) {
        const g = E.gato = viva(por(M.gato({ cachecol: true }), chao(-3.1, 3.2), 0.95)); som.miau();
        await pular(g, casa, 6); await virar(g, 0.12); faiscas(casa.clone().add(V(0, 1.5, 0.2)), { cor: ['#ff7d8a', '#ffb3a0'], n: 24, forca: 1.2, peso: -1 }); som.miau(1.15, 0.2); await espera(0.7);
      } else {
        const cx = por(M.caixaPapelao(), casa, 0.95, 0.2); await cair(cx, casa.clone().setY(6), casa, 0.9); poeira(casa);
        const g = viva(por(M.gato(), casa, 0.8, 0.2)); g.position.y = casa.y - 1.2; g.visible = true; som.miau(0.85);
        const alvo = casa.y - 0.1, ini = casa.y - 1.2; await anima(0.9, (k) => { g.position.y = ini + (alvo - ini) * mola(k); });
        motor.vivos.push((t) => { const tr = Math.sin(t * 45) * 0.011 * (Math.sin(t * 1.3) > -0.2); g.position.x = casa.x + tr; cx.position.x = casa.x + tr * 0.6; }); await espera(0.7);
      }
    },
    async novelo(ok) {
      const p = chao(-0.15, 3.05); p.y += 0.3; const b = por(M.novelo(), V(p.x, 7, p.z), 0.8);
      await cair(b, b.position.clone(), p, 1);
      if (!ok) { const q = chao(-1.0, 3.35); q.y += 0.2; await anima(1.5, (k) => { b.position.lerpVectors(p, q, sai(k)); b.rotation.z = sai(k) * 3; }); await espera(0.4); return; }
      if (E.gato) { const h = E.gato.position.clone(); som.miau(1.3); await pular(E.gato, p.clone().add(V(0.45, -0.3, -0.25)), 2, 0.25, 0.5); pular(E.gato, h, 2).then(() => virar(E.gato, 0.12)); }
      const pts = []; for (let i = 0; i <= 260; i++) { const k = i / 260, y = 0.75 + k * 3.55, a = k * Math.PI * 2 * 5.2, R = M.raioArvore(y) * 1.05 + 0.07; pts.push(V(Math.sin(a) * R, y - 0.07 * Math.sin(a * 3.5), Math.cos(a) * R)); }
      const curva = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curva, 700, 0.034, 7), fio = M.malha(geo, M.mat('#e23a4b', { r: 0.9, e: 0.18 })), tot = geo.index.count; geo.setDrawRange(0, 0);
      const de = b.position.clone(), ini = E.arvore.localToWorld(pts[0].clone()).sub(W.mundo.position);
      await anima(0.7, (k) => { b.position.lerpVectors(de, ini, k); b.rotation.x -= 0.2; });
      E.arvore.add(fio);
      await anima(3.1, (k) => { const e = suave(k); geo.setDrawRange(0, Math.floor((e * tot) / 42) * 42); curva.getPoint(e, b.position).multiplyScalar(E.arvore.scale.x).applyEuler(E.arvore.rotation).add(PE); b.scale.setScalar(0.8 * (1 - e * 0.85)); b.rotation.y += 0.25; if ((k * 100 | 0) % 9 === 0) som.sino(64 + Math.floor(e * 20), 0, 0.025, 0.4); });
      b.removeFromParent(); const r = por(M.novelo(), chao(0.05, 2.95).add(V(0, 0.18, 0)), 0.5); await escalar(r, 0.5, 0.3);
    },
    async enfeites(ok) {
      if (!ok) {
        await Promise.all(Array.from({ length: 16 }, (_, i) => {
          const b = M.bolinha(M.CORES_ENFEITE[i % 5], 0.15), a = -1.1 + (i / 15) * 2.5, R = 1.9 + (i % 4) * 0.32, q = chao(PE.x + Math.sin(a) * R, PE.z + Math.cos(a) * R + 0.4); q.y += 0.12; por(b, V(PE.x + Math.sin(a), 6.5, PE.z + Math.cos(a) * 0.8));
          b.visible = false; const de = b.position.clone(); return anima(1.4, (k) => { b.visible = true; b.position.set(de.x + (q.x - de.x) * k, de.y + (q.y - de.y) * quica(k), de.z + (q.z - de.z) * k); b.rotation.set(k * 5, 0, k * 4 + 1); if (k === 1) som.sino(58 + (i % 5), 0, 0.05, 0.3); }, i * 0.09);
        })); return;
      }
      const g = new THREE.Group(); E.arvore.add(g); const T = [];
      for (let i = 0; i < 52; i++) {
        const k = (i + 0.5) / 52, y = 0.72 + (1 - Math.sqrt(1 - k)) * 3.5, a = i * 2.39996, R = M.raioArvore(y) * 1.03 + 0.06, b = M.bolinha(M.CORES_ENFEITE[i % 5], 0.12 + (i % 3) * 0.018), p = V(Math.sin(a) * R, y - 0.17, Math.cos(a) * R); b.visible = false; g.add(b);
        T.push(anima(0.75, (q) => { b.visible = true; const e = sai(q); b.position.set(p.x * (1 + 0.9 * (1 - e)), p.y + 4 * (1 - e), p.z * (1 + 0.9 * (1 - e))); if (q === 1) som.sino(72 + [0, 2, 4, 7, 9][i % 5] + (i > 25 ? 12 : 0), 0, 0.045, 0.6); }, i * 0.045));
      }
      E.luzes = ['#ffd27a', '#ff6a4a', '#ffd27a', '#7fd0ff', '#ff9ad0'].map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.06, roughness: 0.3 }));
      const geo = new THREE.SphereGeometry(0.043, 10, 8); for (let i = 0; i < 95; i++) { const k = i / 95, y = 0.6 + k * 3.8, a = -k * Math.PI * 2 * 6.3, R = M.raioArvore(y) * 1.07 + 0.05; g.add(M.malha(geo, E.luzes[i % 5], Math.sin(a) * R, y, Math.cos(a) * R, false)); }
      await Promise.all(T); faiscas(PE.clone().add(V(0, 2, 0.8)), { n: 60, forca: 3 });
    },
    async estrela(ok) {
      const s = por(M.estrela({ brilho: ok ? 1.3 : 0.12 }), V(3.6, 7, -1), 0.9), de = s.position.clone(), topo = E.arvore ? topoArvore() : PE.clone().add(V(0, 2.6, 0));
      const alvo = topo.clone().add(V(0, ok ? 0.28 : 1.1, 0)); som.desliza(1800, 700, 1.4, 0.05, 'sine');
      let ult = 0; await anima(1.7, (k) => { const e = suave(k), a = e * 7; s.position.lerpVectors(de, alvo, e); s.position.x += Math.sin(a) * (1 - e) * 1.2; s.position.z += (1 - Math.cos(a)) * (1 - e) * 1.3; s.rotation.z = (1 - e) * 9; if (k - ult > 0.06) { ult = k; faiscas(s.position.clone(), { n: ok ? 8 : 3, forca: 0.5, tam: 0.18, dur: 0.8 }); } });
      if (!ok) { await anima(0.8, (k) => { s.rotation.z = Math.sin(k * 18) * 0.35; }); som.desliza(700, 120, 0.8, 0.08); const q = chao(-3.55, 2.2); q.y += 0.2; const d = s.position.clone(); await anima(1, (k) => { s.position.set(d.x + (q.x - d.x) * k, d.y + (q.y - d.y) * quica(k), d.z + (q.z - d.z) * k); s.rotation.set(-0.5 * k, 0.3 * k, k * 6.9); }); poeira(q); await espera(0.3); return; }
      E.arvore.attach(s); s.position.set(0, M.ARVORE.h + 0.28 / E.arvore.scale.y, 0);
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: '#ffc864', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); h.scale.setScalar(3.4); h.renderOrder = 11; s.add(h);
      const l = new THREE.PointLight('#ffcf7a', 0, 9, 1.6); l.position.z = 0.8; s.add(l); faiscas(alvo, { n: 110, forca: 4.5, dur: 1.8 }); som.sino(96, 0, 0.2, 2);
      await anima(0.9, (k) => { h.material.opacity = 0.42 * k; l.intensity = 8 * k; E.luzes?.forEach((m) => { m.emissiveIntensity = 2.4 * k; }); });
      motor.vivos.push((t) => { s.rotation.y = Math.sin(t * 0.6) * 0.5; h.material.opacity = 0.38 + 0.06 * Math.sin(t * 2); E.luzes?.forEach((m, i) => { m.emissiveIntensity = 1.5 + 1.1 * Math.sin(t * 1.8 + i * 1.26); }); }); await espera(0.5);
    },
    async treno(ok) {
      for (let i = 0; i < 10; i++) som.sino(91 + (i % 2) * 3, i * 0.14, 0.05, 0.3);
      if (!ok) {
        const s = por(M.treno({ noel: false }), V(-4, 6, -2), 0.62), q = chao(3.75, 1.75), de = s.position.clone(); await anima(1.9, (k) => { s.position.lerpVectors(de, q, k); s.position.y = de.y + (q.y + 0.28 - de.y) * entra(k) + Math.sin(k * 14) * 0.25 * (1 - k); s.rotation.set(0.62 * k, 0.9, Math.sin(k * 12) * 0.4 * (1 - k) + 0.32 * k); });
        som.toc(); poeira(q, 60); const m = M.malha(new THREE.SphereGeometry(0.62, 28, 18).scale(1.2, 0.5, 1), M.mat('#dce7fb', { r: 0.95 }), q.x + 0.12, q.y + 0.03, q.z + 0.28); palco.add(m);
        const g = por(M.gorroNoel(0.2), chao(2.75, 2.15).add(V(0, 0.06, 0)), 1); g.rotation.z = 0.5; await espera(0.6); return;
      }
      const partes = [[M.treno(), 0], ...[0.36, 0.55, 0.74].map((d) => [viva(M.gato({ pose: 'correndo', galhada: true })), d])]; partes.forEach(([o]) => palco.add(o));
      const fio = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 5 }, () => V(0, 0, 0))), new THREE.LineBasicMaterial({ color: '#f3c25b' })); fio.frustumCulled = false; palco.add(fio);
      E.treno = partes[0][0]; let nasc = 0, t0 = null;
      motor.vivos.push((t) => {
        t0 ??= t; const T = t - t0, a = -2.7 + T * 0.62 + 1.6 * (1 - Math.exp(-T)), y = 4.55; nasc = Math.min(1, T / 0.9);
        partes.forEach(([o, d], i) => { const b = a + d, R = 4.3; o.position.set(Math.sin(b) * R, y + Math.sin(t * 1.3 + d * 3) * 0.16, Math.cos(b) * R); o.rotation.set(-Math.cos(t * 1.3 + d * 3) * 0.08, b + Math.PI / 2, 0); o.scale.setScalar(Math.max(0.01, (i ? 0.72 : 0.62) * nasc)); fio.geometry.attributes.position.setXYZ(i, o.position.x, o.position.y + 0.4 * nasc, o.position.z); });
        const f = partes[3][0].position; fio.geometry.attributes.position.setXYZ(4, f.x, f.y + 0.4 * nasc, f.z); fio.geometry.attributes.position.needsUpdate = true;
        if (Math.random() < 0.2) faiscas(partes[0][0].position.clone(), { n: 3, forca: 0.4, tam: 0.16, dur: 1.1 });
      });
      await espera(4.2);
    },
    async presentes(ok) {
      const L = [[-3.55, 1.0, '#b5172a', '#f3c25b', 0.68], [-2.5, 1.75, '#1f5b46', '#f2e6cf', 0.74], [-1.35, 2.2, '#274b86', '#f3c25b', 0.64], [-0.3, 1.7, '#e8d9bd', '#c3202f', 0.6]];
      const cx = await Promise.all(L.map(async ([x, z, c, f, s], i) => {
        const p = chao(x, z), b = por(M.presente(c, f, { s, vazio: !ok }), V(x, 7, z), 1, (i - 1.5) * 0.28); b.visible = false; await espera(i * 0.28); b.visible = true;
        const de = V(x + 1, 6.6, z - 0.6); await cair(b, de, p, 1.15); som.toc(i); poeira(p); if (!ok) { b.rotation.z = [0, 0.09, 0, -0.12][i]; } return b;
      }));
      if (!ok) { await espera(0.6); return; }
      await espera(0.35); E.filhotes = [];
      await Promise.all(cx.map(async (b, i) => {
        await espera(i * 0.38); const t = b.userData.tampa, y = t.position.y, s = L[i][4];
        await anima(0.45, (k) => { b.rotation.z = Math.sin(k * 25) * 0.07; });
        som.miau(1.6 + i * 0.13); faiscas(b.position.clone().add(V(0, s, 0)), { n: 34 });
        const g = viva(M.gato({ gorro: true })); b.add(g); E.filhotes.push(g); g.scale.setScalar(s * 0.86);
        await anima(0.7, (k) => { const e = sai(k); t.position.set(s * 0.45 * e, y * (1 - e) + Math.sin(k * 3.14) * 0.9, -s * 1.02 * e); t.rotation.z = -e * (Math.PI * 2 + 0.5); g.position.y = -0.3 + (s * 0.36 + 0.3) * mola(k); });
      }));
    },
  };

  async function crescer() { // o pinheiro vivo continua crescendo a cada rodada
    if (!(E.viva && E.nevou)) return; E.voltas++;
    const alvo = Math.min(1, 0.64 + 0.09 * (E.voltas - 1)); if (alvo > E.arvore.scale.x + 0.01) await escalar(E.arvore, alvo, 0.9, suave);
  }

  async function final(retrato) {
    som.silenciarFundo(12); som.melodia(); anima(3, (k) => { u.aurora.value = k; });
    const g = M.gato({ gorro: true }); g.name = 'gigante'; const s = retrato ? 8 : 9.5, fim = retrato ? V(0.6, 3.2, -11) : V(8.6, -3.4, -7.5); g.scale.setScalar(s); g.rotation.y = retrato ? 0 : -0.42; motor.cena.add(g); viva(g);
    const l = new THREE.PointLight('#ffb066', 9, 0, 1.2); l.position.set(-0.6, 1.5, 1.6); g.add(l);
    anima(3.5, (k) => { g.position.set(fim.x, fim.y - 13 * (1 - suave(k)), fim.z); }, 1.2).then(() => som.miau(0.55));
    E.filhotes?.forEach((f, i) => { const y = f.position.y; motor.vivos.push((t) => { f.position.y = y + Math.max(0, Math.sin(t * 4 + i * 1.5)) * 0.16; }); });
    const cores = [['#ffcf6a', '#ff7a3a'], ['#8affd0', '#ffffff'], ['#ff8ab0', '#ffd0a0'], ['#9ac8ff', '#ffffff']];
    for (let i = 0; i < 11; i++) { espera(0.6 + i * 0.75).then(() => { const a = Math.random() * 6.28, r = 1 + Math.random() * 2; faiscas(V(Math.sin(a) * r, 5.6 + Math.random() * 0.8, -1.2 + Math.cos(a) * r * 0.5), { n: 90, forca: 2.7, dur: 2, tam: 0.2, peso: 0.7, cor: cores[i % 4] }); som.desliza(180, 60, 0.35, 0.05); }); }
    await espera(6);
  }

  return { cenas, limpar, crescer, final };
}

export const MINIATURA = {
  semente: () => M.semente(), nuvem: () => M.nuvem(), cabana: () => { const c = M.cabana(); c.userData.vidro.emissiveIntensity = 0.9; return c; }, fogo: () => M.fogueira(),
  gato: () => M.gato({ cachecol: true }), novelo: () => M.novelo(), enfeites: () => { const g = new THREE.Group(); [[-0.16, 0, 0, 0], [0.17, 0.05, 0.02, 1], [0.02, -0.24, 0.12, 2]].forEach(([x, y, z, c]) => { const b = M.bolinha(M.CORES_ENFEITE[c]); b.position.set(x, y, z); g.add(b); }); return g; },
  estrela: () => M.estrela({ brilho: 0.12 }), treno: () => M.treno(), presentes: () => M.presente('#1f5b46', '#f3c25b'),
};
