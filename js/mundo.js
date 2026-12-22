// O globo de neve, a base, a mesa, o céu e a neve que cai.
import * as THREE from 'three';
import { mat, malha, nevavel, neve, sorteio, pinheiro } from './modelos.js';

export const GLOBO = { r: 6, y: 2.6 };
const S = THREE.MathUtils.smoothstep;
export const LAGO = { x: 2.3, z: 3.25, r: 0.95 };

export function altura(x, z) {
  const r = Math.hypot(x, z);
  let h = S(-z, 1.6, 4.4) * (0.75 + 0.35 * Math.sin(x * 1.1 + 1)) + 0.05 * Math.sin(x * 1.7) * Math.cos(z * 1.9);
  h *= 1 - S(r, 4.2, 5.4);
  const l = Math.hypot((x - LAGO.x) / 1.25, z - LAGO.z) / LAGO.r;
  return h - 0.16 * (1 - S(l, 0.75, 1.15));
}

export const u = { t: { value: 0 }, aurora: { value: 0 }, queda: { value: 0 }, giro: { value: 0 } };

function texturaMadeira() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), rnd = sorteio(8);
  for (let i = 0; i < 6; i++) {
    const y = i * 171; g.fillStyle = `hsl(${20 + rnd() * 6} 45% ${15 + rnd() * 6}%)`; g.fillRect(0, y, 1024, 171);
    for (let k = 0; k < 90; k++) {
      const yy = y + rnd() * 171, a = rnd() * 7; g.strokeStyle = rnd() > 0.5 ? `rgba(12,5,3,${rnd() * 0.3})` : `rgba(190,110,60,${rnd() * 0.13})`; g.lineWidth = 0.5 + rnd() * 2.2; g.beginPath();
      for (let x = 0; x <= 1024; x += 32) g.lineTo(x, yy + Math.sin((x / 1024) * 6.283 + a) * 5); g.stroke();
    }
    g.fillStyle = 'rgba(5,2,1,.85)'; g.fillRect(0, y, 1024, 4);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function texturaPlaca() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 200; const g = c.getContext('2d');
  const d = g.createLinearGradient(0, 0, 0, 200); d.addColorStop(0, '#e9c277'); d.addColorStop(0.5, '#b98638'); d.addColorStop(1, '#dcae5c'); g.fillStyle = d; g.fillRect(0, 0, 1024, 200);
  g.strokeStyle = '#5b3a12'; g.lineWidth = 5; g.strokeRect(16, 16, 992, 168);
  g.fillStyle = '#3d2509'; g.font = '900 104px "Elsie Swash Caps", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Feliz Natal', 512, 104);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function texturaBrilho() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.25, 'rgba(255,255,255,.45)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function criarMundo(cena) {
  const mundo = new THREE.Group(); cena.add(mundo); // balança quando o globo é agitado
  const rnd = sorteio(21);

  /* sala desfocada ao fundo */
  const sala = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 p; void main(){
      vec3 c = mix(vec3(.030,.014,.018), vec3(.012,.012,.028), smoothstep(-.1,.6,p.y));
      c += vec3(.20,.065,.018) * exp(-7.*length(p - normalize(vec3(.75,.0,-.7))));
      c += vec3(.02,.06,.075) * exp(-4.*length(p - normalize(vec3(-.8,.25,-.6))));
      gl_FragColor = vec4(c,1.); }` }));
  cena.add(sala);
  const n = 90, bp = new Float32Array(n * 3), bc = new Float32Array(n * 3), bs = new Float32Array(n), cor = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = (rnd() - 0.5) * 3.6, R = 38 + rnd() * 26; // fios de luz pendurados
    bp.set([Math.sin(a) * R, 3 + rnd() * 26 + Math.cos(a * 5) * 2, -Math.cos(a) * R], i * 3);
    cor.set(['#ffab4a', '#ffcf80', '#e84a30', '#3f9f86', '#ffb35c'][(rnd() * 5) | 0]).multiplyScalar(0.35 + rnd() * 0.5).toArray(bc, i * 3); bs[i] = 1.2 + rnd() * 2.6;
  }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('cor', new THREE.BufferAttribute(bc, 3)); bg.setAttribute('tam', new THREE.BufferAttribute(bs, 1));
  const escala = { value: 1000 };
  const bokeh = new THREE.Points(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: u.t, esc: escala },
    vertexShader: 'attribute vec3 cor; attribute float tam; uniform float t, esc; varying vec3 c; void main(){ c = cor*(.75+.25*sin(t*.8+position.x*3.)); vec4 m = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*m; gl_PointSize = tam*esc/-m.z; }',
    fragmentShader: 'varying vec3 c; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = smoothstep(1.,.88,d)*(.45+.55*smoothstep(.3,.95,d)); gl_FragColor = vec4(c*a*.55,1.); }' }));
  bokeh.frustumCulled = false; cena.add(bokeh);

  /* mesa */
  const mesa = new THREE.Mesh(new THREE.CircleGeometry(70, 64), new THREE.MeshStandardMaterial({ map: texturaMadeira(), roughness: 0.5, color: '#d99a78', envMapIntensity: 0.35 }));
  mesa.rotation.x = -Math.PI / 2; mesa.position.y = -2.42; mesa.receiveShadow = true; cena.add(mesa);

  /* base torneada */
  const madeira = mat('#4a2016', { r: 0.32 }), ouro = mat('#d9a441', { m: 1, r: 0.28 });
  const perfil = [[5.2, 0], [5.55, 0.02], [5.68, -0.08], [5.66, -0.3], [5.45, -0.45], [5.42, -0.75], [5.55, -1.35], [5.95, -1.75], [6.3, -1.92], [6.36, -2.1], [6.3, -2.38], [5, -2.4]].reverse().map((p) => new THREE.Vector2(...p));
  mundo.add(malha(new THREE.LatheGeometry(new THREE.SplineCurve(perfil).getPoints(90), 128), madeira));
  for (const [r, y, e] of [[5.62, 0.02, 0.07], [5.46, -0.52, 0.05], [6.1, -1.78, 0.055]]) { const a = malha(new THREE.TorusGeometry(r, e, 12, 128), ouro, 0, y, 0); a.rotation.x = Math.PI / 2; mundo.add(a); }
  const placa = malha(new THREE.CylinderGeometry(5.62, 5.72, 0.72, 48, 1, true, -0.33, 0.66), new THREE.MeshStandardMaterial({ map: texturaPlaca(), metalness: 0.55, roughness: 0.38 }), 0, -1.13, 0); mundo.add(placa);

  /* céu dentro do vidro */
  const corte = 2.03;
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(GLOBO.r - 0.03, 96, 64, 0, 6.2832, 0, corte), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: u.t, au: u.aurora },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform float t, au;
      float h(vec3 q){ return fract(sin(dot(q, vec3(12.98,78.23,37.72)))*43758.5453); }
      void main(){
        float y = p.y*.5+.5;
        vec3 c = mix(vec3(.10,.17,.27), vec3(.018,.042,.12), smoothstep(.27,.62,y));
        c = mix(c, vec3(.006,.012,.05), smoothstep(.6,1.,y));
        c += vec3(.16,.085,.06)*exp(-16.*max(0., y-.29));
        vec3 g = p*42.; vec3 i = floor(g); float s = h(i);
        vec3 o = vec3(h(i+3.),h(i+5.),h(i+9.))*.6+.2;
        float d = length(fract(g)-o);
        c += step(.93,s)*smoothstep(.16,.0,d)*(.5+.5*sin(t*1.5+s*400.))*vec3(.9,.95,1.)*smoothstep(.35,.6,y);
        float a = atan(p.x,-p.z);
        for(int k=0;k<3;k++){ float f=float(k);
          float b = .57+.075*f + .045*sin(a*3.+t*.25+f*2.) + .02*sin(a*8.-t*.4+f);
          float v = exp(-abs(y-b)*(y<b?46.:9.))*(.55+.45*sin(a*38.+sin(a*6.+t*.5)*4.+f));
          c += au*v*mix(vec3(.05,.75,.42), vec3(.42,.16,.75), smoothstep(b,b+.22,y))*.42; }
        gl_FragColor = vec4(c,1.); }` }));
  ceu.position.y = GLOBO.y; mundo.add(ceu);
  const lua = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0cf').multiplyScalar(1.15) })); lua.position.set(-3.1, 6.2, -2.9); mundo.add(lua);

  /* vidro */
  const vidro = new THREE.Mesh(new THREE.SphereGeometry(GLOBO.r, 96, 64, 0, 6.2832, 0, corte), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n, v; void main(){ n = normalize(normalMatrix*normal); vec4 m = modelViewMatrix*vec4(position,1.); v = normalize(-m.xyz); gl_Position = projectionMatrix*m; }',
    fragmentShader: `varying vec3 n, v;
      float jan(vec2 q, vec2 c, vec2 s){ vec2 d = abs(q-c)-s; float m = smoothstep(.02,-.02,max(d.x,d.y)); vec2 e = abs(q-c); return m*smoothstep(.0,.018,e.x)*smoothstep(.0,.018,e.y); }
      void main(){ vec3 N = normalize(n); float f = pow(1.-max(dot(N,normalize(v)),0.), 3.2);
        vec3 c = mix(vec3(.35,.5,.75), vec3(1.,.62,.3), smoothstep(-.2,.9,N.x-N.y*.4))*f*.62;
        vec2 q = vec2(N.x + N.y*N.y*.22, N.y);
        c += vec3(.75,.85,1.)*jan(q, vec2(-.52,.62), vec2(.11,.13))*.24;
        c += vec3(1.,.55,.22)*smoothstep(.16,.0,length((N.xy-vec2(.74,-.25))*vec2(1.,.45)))*.2;
        gl_FragColor = vec4(c,1.); }` }));
  vidro.position.y = GLOBO.y; vidro.renderOrder = 20; mundo.add(vidro);

  /* terreno */
  const terra = new THREE.BufferGeometry();
  { // disco em anéis, com relevo e cor por vértice
    const an = 64, sg = 128, p = [], c = [], ix = [];
    for (let i = 0; i <= an; i++) for (let k = 0; k <= sg; k++) {
      const r = (i / an) * 5.42, a = (k / sg) * 6.28318, x = Math.sin(a) * r, z = Math.cos(a) * r; p.push(x, altura(x, z), z);
      cor.setHSL(0.17 + 0.05 * Math.sin(x * 2 + z), 0.32, 0.12 + 0.045 * Math.sin(x * 3.3) * Math.cos(z * 2.7)); c.push(cor.r, cor.g, cor.b);
      if (i < an && k < sg) { const q = i * (sg + 1) + k; ix.push(q, q + sg + 1, q + 1, q + 1, q + sg + 1, q + sg + 2); }
    }
    terra.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); terra.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); terra.setIndex(ix); terra.computeVertexNormals();
  }
  const chao = new THREE.Mesh(terra, nevavel(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 0.2)); chao.receiveShadow = true; mundo.add(chao);
  const agua = new THREE.MeshStandardMaterial({ color: '#16384f', roughness: 0.3, metalness: 0.35 });
  const lago = new THREE.Mesh(new THREE.CircleGeometry(1, 48).scale(1.25 * LAGO.r, LAGO.r, 1), agua); lago.rotation.x = -Math.PI / 2; lago.position.set(LAGO.x, -0.075, LAGO.z); lago.receiveShadow = true; mundo.add(lago);

  /* capim, que some sob a neve, e pedras */
  const tufo = new THREE.InstancedMesh(new THREE.ConeGeometry(0.018, 0.2, 4).translate(0, 0.08, 0), mat('#ffffff', { r: 1 }), 900), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (let i = 0; i < 900; i++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 5.2; let x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.hypot(x - LAGO.x, z - LAGO.z) < 1.35) { x = -x; }
    M.compose(new THREE.Vector3(x, altura(x, z), z), Q.setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.7, rnd() * 6, (rnd() - 0.5) * 0.7)), new THREE.Vector3(1, 0.6 + rnd(), 1)); tufo.setMatrixAt(i, M); tufo.setColorAt(i, cor.setHSL(0.11 + rnd() * 0.12, 0.42, 0.17 + rnd() * 0.12));
  }
  mundo.add(tufo);
  for (const [x, z, s] of [[3.55, 2.5, 0.27], [3.3, 2.15, 0.16], [1.15, 4.0, 0.2], [-4.3, 0.9, 0.34], [-4.05, 1.35, 0.17], [4.55, -0.6, 0.3], [-2.2, 4.0, 0.18]]) { const p = malha(new THREE.IcosahedronGeometry(s, 2).scale(1.25, 0.75, 1), mat('#6a6872', { n: true }), x, altura(x, z) + s * 0.2, z); p.rotation.y = x * 3; mundo.add(p); }

  /* floresta de fundo */
  const floresta = [];
  for (const [x, z, h] of [[-4.2, -1.9, 2.1], [-3.5, -2.9, 2.6], [-2.4, -3.8, 2.3], [-1.1, -4.1, 2.8], [0.2, -4.2, 2.2], [1.4, -3.9, 2.7], [2.6, -3.5, 2.4], [3.6, -2.8, 2.1], [4.3, -1.7, 1.6], [-4.65, -0.6, 1.4], [0.6, -3.1, 1.7]]) {
    const p = pinheiro({ h, r: h * 0.33, aneis: 13, cheio: 17, seed: floresta.length + 40, tom: 0.03 }); p.position.set(x, altura(x, z) - 0.05, z); p.visible = false; mundo.add(p); floresta.push(p);
  }

  /* flocos */
  const nf = 1500, fp = new Float32Array(nf * 3), fr = new Float32Array(nf); for (let i = 0; i < nf; i++) { fp.set([rnd() * 11 - 5.5, rnd() * 8.6, rnd() * 11 - 5.5], i * 3); fr[i] = rnd(); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('s', new THREE.BufferAttribute(fr, 1));
  const flocos = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: u.t, q: u.queda, g: u.giro, esc: escala },
    vertexShader: `attribute float s; uniform float t,q,g,esc; varying float a; void main(){ vec3 p = position;
      p.y = mod(p.y - t*(.35+s*.4), 8.6); p.x += sin(t*.6+s*40.)*.3; p.z += cos(t*.5+s*30.)*.3;
      float w = g*(2.+s*5.); p.xz = mat2(cos(w),-sin(w),sin(w),cos(w))*p.xz; p.y = mix(p.y, 8.6*fract(p.y/8.6+g*(s-.2)), step(.001,g));
      float d = length(p-vec3(0.,2.6,0.)); a = step(s, q)*smoothstep(5.85,5.4,d)*step(.0,p.y);
      vec4 m = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; gl_PointSize = (.035+.055*fract(s*7.))*esc/-m.z; }`,
    fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(vec3(.9,.95,1.), a*smoothstep(1.,.2,d)*.85); }' }));
  flocos.frustumCulled = false; flocos.renderOrder = 15; mundo.add(flocos);

  /* luzes */
  cena.add(new THREE.HemisphereLight('#6f92d6', '#3a2418', 0.55));
  const lum = new THREE.DirectionalLight('#c4d5ff', 1.75); lum.position.set(-7, 12, 9); lum.castShadow = true; lum.shadow.mapSize.set(2048, 2048);
  Object.assign(lum.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 2, far: 32 }); lum.shadow.bias = -0.0004; lum.shadow.normalBias = 0.03; lum.shadow.radius = 5; cena.add(lum);
  const lareira = new THREE.PointLight('#ff8a3c', 260, 40, 2); lareira.position.set(12, 3, 7); cena.add(lareira);

  return { mundo, floresta, escala, agua, tufo, lua };
}
export { neve };
