// Hero: "A cut above" grown in real hair strands, then a clipper pass gives the letters a skin fade
// (stubble at the bottom, full length on top) and the cut ends fall. A finger or the mouse combs it.
// Renders only while something moves and only while the hero is on screen.
import * as THREE from 'three';

THREE.ColorManagement.enabled = false;   // colours below are used as written (raw shaders, no output conversion)
const H = document.documentElement;
const line = document.getElementById('hairLine');
const canvas = document.getElementById('hairCanvas');
const words = [...line.querySelectorAll('.hw')];
const hero = document.getElementById('hero');

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: false }); }
catch (e) { renderer = null; }   // no WebGL: the h1 stays plain Bebas text
const hp = !renderer || renderer.capabilities.precision === 'highp' ? 'highp' : 'mediump';
const scene = new THREE.Scene();
const cam = new THREE.Camera();   // the shaders write clip space themselves

const U = {
  uRes: { value: new THREE.Vector2(1, 1) },
  uSweep: { value: -0.1 },          // clipper front in letter height (0 = baseline, 1 = cap height)
  uTime: { value: 0 }, uT0: { value: 1e6 }, uDur: { value: 1.9 },
  uP: { value: new THREE.Vector2(-1e4, -1e4) }, uVel: { value: new THREE.Vector2() }, uR: { value: 60 },
  uWid: { value: 1 }, uFs: { value: 100 },
  uRoot: { value: new THREE.Color() }, uTip: { value: new THREE.Color() }, uSheen: { value: new THREE.Color() },
  uScalp: { value: new THREE.Color() }, uScalpA: { value: 0.1 },
  uMask: { value: null }, uLight: { value: new THREE.Vector2() }, uSheenK: { value: 1 },
};

// shared GLSL: where a strand grows, how long it is now, which way it lies
const COMMON = `precision ${hp} float;
attribute vec3 position;
attribute vec2 aRoot; attribute float aAng, aLen, aV, aRnd;
uniform vec2 uRes, uP, uVel; uniform float uSweep, uTime, uT0, uDur, uR, uWid, uFs;
float fadeLen(float v){float k=smoothstep(0.0,0.9,v);return mix(0.05,0.62,k*k);}   // the finished skin fade
float cutAt(float v){return uT0+(v+0.08)/1.16*uDur;}                                 // when the clipper reaches this height
vec4 clip(vec2 p){return vec4(p.x/uRes.x*2.0-1.0,1.0-p.y/uRes.y*2.0,0.0,1.0);}
`;

const strandVS = COMMON + `
varying float vT; varying float vSide; varying vec3 vTan; varying vec2 vPos; varying float vK;
void main(){
  float t=position.x, side=position.y;
  float w=smoothstep(uSweep-0.035,uSweep+0.035,aV);
  float L=aLen*mix(fadeLen(aV),1.0,w);
  vec2 d=vec2(cos(aAng),sin(aAng));
  // comb: strands near the finger lean along its motion, tips most, and spring back as it slows
  float sp=length(uVel); vec2 cd=sp>1.0?uVel/sp:d;
  float inf=exp(-dot(aRoot-uP,aRoot-uP)/(uR*uR))*clamp(sp/600.0,0.0,1.0)*1.5;
  vec2 bend=vec2(-d.y,d.x)*(aRnd-0.5)*0.5;          // each strand curls a little its own way
  vec2 tang=normalize(d+2.0*t*((cd-d)*inf+bend));
  vec2 p=aRoot+L*(d*t+((cd-d)*inf+bend)*t*t);
  vec2 n=vec2(-tang.y,tang.x);
  p+=n*side*uWid*(1.0-0.65*t);
  vT=t; vSide=side; vPos=p; vK=0.35+0.65*smoothstep(0.04,0.35,L/aLen); vTan=normalize(vec3(tang.x,-tang.y,0.16-0.1*t));
  gl_Position=clip(p);
}`;

const strandFS = `precision ${hp} float;
uniform vec3 uRoot,uTip,uSheen; uniform vec2 uRes,uLight; uniform float uSheenK;
varying float vT; varying float vSide; varying vec3 vTan; varying vec2 vPos; varying float vK;
void main(){
  // Kajiya-Kay under one lamp above the headline, so the sheen runs in bands that move when combed
  vec3 L=normalize(vec3(uLight.x-vPos.x,vPos.y-uLight.y,0.45*uRes.x)), V=vec3(0.0,0.0,1.0), Hh=normalize(L+V);
  float th=dot(vTan,Hh), sn=sqrt(max(0.0,1.0-th*th)), s1=pow(sn,60.0), s2=pow(sn,12.0);
  float dl=dot(vTan,L), dif=0.45+0.55*sqrt(max(0.0,1.0-dl*dl));
  vec3 c=mix(uRoot,uTip,vT*vT)*dif + uSheen*uSheenK*(0.75*s1+0.2*s2)*(0.3+0.7*vT);
  float a=(1.0-smoothstep(0.72,1.0,vT))*(1.0-smoothstep(0.55,1.0,abs(vSide)));
  gl_FragColor=vec4(c,a*0.9*vK*FADE);
}`;

// the cut-off ends: same strands, from the cut point to the old tip, falling once the clipper reaches them
const clipVS = COMMON + `
varying float vT; varying float vSide; varying vec3 vTan; varying vec2 vPos; varying float vK; varying float vA;
void main(){
  float t=position.x, side=position.y;
  float cutL=aLen*fadeLen(aV), rest=(aLen-cutL)*0.5;
  float age=uTime-cutAt(aV);
  vec2 d=vec2(cos(aAng),sin(aAng));
  float spin=(aRnd-0.5)*3.0*age;
  vec2 dd=vec2(d.x*cos(spin)-d.y*sin(spin),d.x*sin(spin)+d.y*cos(spin));
  vec2 o=aRoot+d*cutL+vec2((aRnd-0.5)*uFs*0.08*age, uFs*(0.1*age+0.35*age*age));
  vec2 n=vec2(-dd.y,dd.x);
  vec2 p=o+dd*rest*t+n*side*uWid*0.9;
  vT=0.35+0.65*t; vSide=side; vPos=p; vK=1.0; vTan=normalize(vec3(dd.x,-dd.y,0.2));
  vA=age<0.0?0.0:1.0-smoothstep(0.1,0.5,age);
  gl_Position=clip(p);
}`;
const clipFS = strandFS.replace('varying vec3 vTan;', 'varying vec3 vTan; varying float vA;').replace('FADE', 'vA');
const strandFS1 = strandFS.replace('FADE', '1.0');

// faint letter ground under the hair, so the faded bottoms still read as letters
const scalpVS = `precision ${hp} float; attribute vec3 position; varying vec2 vUv;
void main(){vUv=vec2(position.x*0.5+0.5,0.5-position.y*0.5);gl_Position=vec4(position.xy,0.0,1.0);}`;
const scalpFS = `precision ${hp} float; uniform sampler2D uMask; uniform vec3 uScalp; uniform float uScalpA; varying vec2 vUv;
void main(){vec4 m=texture2D(uMask,vUv);gl_FragColor=vec4(uScalp,m.a*uScalpA);}`;

function strandGeo(seg) {
  const pos = [], idx = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg; pos.push(t, -1, 0, t, 1, 0); if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return g;
}
const mat = (vs, fs) => new THREE.RawShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: U, transparent: true, depthTest: false, depthWrite: false });
const scalp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(scalpVS, scalpFS)); scalp.frustumCulled = false;
const hair = new THREE.Mesh(strandGeo(4), mat(strandVS, strandFS1)); hair.frustumCulled = false;
const ends = new THREE.Mesh(strandGeo(2), mat(clipVS, clipFS)); ends.frustumCulled = false;
scene.add(scalp, hair, ends);

// smooth flow field so the hair lies combed in one direction with soft swirls (value noise, no sin)
function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }

let W = 0, Hc = 0, pad = 0, fs = 100, lastW = 0, built = false;
const tier = () => H.dataset.tier || 'high';

function build() {
  const lr = line.getBoundingClientRect();
  const cs = getComputedStyle(words[0]);
  fs = parseFloat(cs.fontSize);
  pad = Math.round(fs * 0.12);
  const padB = Math.round(fs * 0.55);   // room for the cut ends to fall
  W = Math.ceil(lr.width + pad * 2); Hc = Math.ceil(lr.height + pad + padB);
  canvas.style.left = -pad + 'px'; canvas.style.top = -pad + 'px';
  canvas.style.width = W + 'px'; canvas.style.height = Hc + 'px';
  const small = innerWidth <= 820;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(W, Hc, false);
  U.uRes.value.set(W, Hc); U.uLight.value.set(W * 0.32, -Hc * 0.6); U.uFs.value = fs; U.uR.value = fs * 0.5;
  U.uWid.value = Math.max(0.72, fs * 0.0036);

  // letter mask at CSS pixels, drawn from the real spans so it lines up with the text exactly
  const m = document.createElement('canvas'); m.width = W; m.height = Hc;
  const g = m.getContext('2d', { willReadFrequently: true });
  g.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`; g.textBaseline = 'alphabetic'; g.fillStyle = '#000';
  if ('letterSpacing' in g) g.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
  const fm = g.measureText('H'), cap = fm.actualBoundingBoxAscent, asc = fm.fontBoundingBoxAscent || fs * 0.9;
  const lines = [];
  for (const w of words) {
    for (const r of w.getClientRects()) {
      const x = r.left - lr.left + pad, base = r.top - lr.top + pad + asc;
      g.fillText(w.textContent, x, base);
      lines.push({ top: base - cap, base, x0: x, x1: x + r.width });
    }
  }
  const img = g.getImageData(0, 0, W, Hc).data;
  const tex = new THREE.CanvasTexture(m); tex.flipY = false; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  if (U.uMask.value) U.uMask.value.dispose(); U.uMask.value = tex;

  // count: inked area / spacing, capped by tier
  let ink = 0; for (let i = 3; i < img.length; i += 16) if (img[i] > 127) ink++;
  ink *= 4;
  const cap0 = tier() === 'low' ? 22000 : (small ? 40000 : 70000);
  const N = Math.min(cap0, Math.round(ink / (small ? 1.25 : 2.1)));
  const root = new Float32Array(N * 2), ang = new Float32Array(N), len = new Float32Array(N), vv = new Float32Array(N), rnd = new Float32Array(N);
  const base = -Math.PI * 0.62, sc = 3.2 / fs;   // combed up and a little right
  let n = 0, tries = 0;
  while (n < N && tries < N * 30) {
    tries++;
    const x = Math.random() * W, y = Math.random() * Hc, a = img[((y | 0) * W + (x | 0)) * 4 + 3];
    if (a < 128) continue;
    let ln = lines[0]; for (const l of lines) if (x >= l.x0 - 2 && x <= l.x1 + 2 && y >= l.top - 4 && y <= l.base + 6) { ln = l; break; }
    root[n * 2] = x; root[n * 2 + 1] = y;
    ang[n] = base + (vnoise(x * sc, y * sc) - 0.5) * 1.5 + (Math.random() - 0.5) * 0.35;
    len[n] = fs * 0.07 * (0.7 + Math.random() * 0.6);
    vv[n] = Math.min(1, Math.max(0, (ln.base - y) / (ln.base - ln.top)));
    rnd[n] = Math.random(); n++;
  }
  for (const mesh of [hair, ends]) {
    const geo = mesh.geometry;
    geo.setAttribute('aRoot', new THREE.InstancedBufferAttribute(root, 2));
    geo.setAttribute('aAng', new THREE.InstancedBufferAttribute(ang, 1));
    geo.setAttribute('aLen', new THREE.InstancedBufferAttribute(len, 1));
    geo.setAttribute('aV', new THREE.InstancedBufferAttribute(vv, 1));
    geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 1));
    geo.instanceCount = mesh === ends ? Math.floor(n * 0.04) : n;
  }
  lastW = innerWidth; built = true;
  kick();
}

function colours() {
  const night = H.classList.contains('is-night');
  // day: near-black brown hair, cool daylight sheen; night: the same hair under the warm shop lamp
  U.uRoot.value.set(night ? '#3a2a1e' : '#0e0b09');
  U.uTip.value.set(night ? '#9a7652' : '#4a392d');
  U.uSheen.value.set(night ? '#f2d29a' : '#d8d0c6'); U.uSheenK.value = night ? 1.5 : 1;
  U.uScalp.value.set(night ? '#d9c4a6' : '#6f6259');
  U.uScalpA.value = night ? 0.42 : 0.26;
  kick();
}

// one loop: runs while the clipper or the comb is moving, then sleeps
let raf = 0, last = 0, visible = true;
const P = U.uP.value, Vl = U.uVel.value;
const clock0 = performance.now();
function frame(now) {
  raf = 0;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  const t = (now - clock0) / 1000; U.uTime.value = t;
  const k = (t - U.uT0.value) / U.uDur.value;
  U.uSweep.value = k < 0 ? -0.1 : Math.min(1.2, -0.08 + 1.16 * k);
  Vl.multiplyScalar(Math.exp(-dt * 5.5));
  renderer.render(scene, cam);
  const busy = k < 1.8 || Vl.lengthSq() > 4;
  if (busy && visible) raf = requestAnimationFrame(frame);
}
function kick() { if (!raf && built) { last = performance.now(); raf = requestAnimationFrame(frame); } }

function comb(x, y) {
  const r = canvas.getBoundingClientRect(), px = x - r.left, py = y - r.top, now = performance.now();
  if (comb.t && now - comb.t < 80) {
    const dt = Math.max(8, now - comb.t) / 1000;
    Vl.lerp(new THREE.Vector2((px - P.x) / dt, (py - P.y) / dt), 0.5);
  }
  P.set(px, py); comb.t = now; kick();
}
hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') comb(e.clientX, e.clientY); });
hero.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) comb(t.clientX, t.clientY); }, { passive: true });
hero.addEventListener('touchstart', e => { comb.t = 0; const t = e.touches[0]; if (t) comb(t.clientX, t.clientY); }, { passive: true });

new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(hero);
addEventListener('sg-theme', colours);
let rt = 0;
addEventListener('resize', () => { if (innerWidth === lastW) return; clearTimeout(rt); rt = setTimeout(build, 150); });

// the clipper pass starts just after the loader's cloth opens
function startCut() { U.uT0.value = (performance.now() - clock0) / 1000 + 0.55; kick(); }
const go = () => { if (H.classList.contains('is-ready')) { startCut(); return true; } };
if (!go()) { const mo = new MutationObserver(() => { if (go()) mo.disconnect(); }); mo.observe(H, { attributes: true, attributeFilter: ['class'] }); }

(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
  if (!renderer) return;
  colours(); build();
  renderer.render(scene, cam);
  H.classList.add('hair-on');
});
