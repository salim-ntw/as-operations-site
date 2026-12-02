import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';

(() => {
  const sec = document.getElementById('industrie');
  const host = document.getElementById('l3');
  if (!sec || !host) return;
  const flat = matchMedia('(max-width: 900px), (max-height: 620px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (flat.matches) return;
  const test = document.createElement('canvas');
  if (!(test.getContext('webgl2') || test.getContext('webgl'))) return;

  sec.classList.add('is3d');
  const app = document.getElementById('app');
  const scrBox = document.getElementById('scr');

  // ---------- renderers ----------
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.outputColorSpace = THREE.SRGBColorSpace;
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.05;
  host.appendChild(gl.domElement);
  const css = new CSS3DRenderer();
  css.domElement.className = 'l3css';
  host.appendChild(css.domElement);

  const scene = new THREE.Scene();
  const cssScene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(gl);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;

  const cam = new THREE.PerspectiveCamera(28, 1, 1, 6000);

  // ---------- materials ----------
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xcfd3d8, metalness: 1, roughness: 0.32, clearcoat: 0.15, clearcoatRoughness: 0.4 });
  const aluDark = new THREE.MeshPhysicalMaterial({ color: 0xa9aeb5, metalness: 1, roughness: 0.42 });
  const black = new THREE.MeshPhysicalMaterial({ color: 0x050506, metalness: 0.2, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, metalness: 0.0, roughness: 0.55, envMapIntensity: 0.6 });
  const wellMat = new THREE.MeshStandardMaterial({ color: 0x8d9299, metalness: 0.9, roughness: 0.5 });
  const padMat = new THREE.MeshPhysicalMaterial({ color: 0xc8ccd1, metalness: 0.85, roughness: 0.22, clearcoat: 0.6 });
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x05070c });

  // ---------- dimensions (world units ~ px) ----------
  const W = 300, D = 208, BT = 6, LH = 196, LT = 3.4;
  const laptop = new THREE.Group();
  scene.add(laptop);

  // base
  const base = new THREE.Mesh(new RoundedBoxGeometry(W, BT, D, 6, 3.2), alu);
  base.position.y = BT / 2;
  laptop.add(base);
  const top = BT + 0.05;
  // front notch
  const notch = new THREE.Mesh(new THREE.BoxGeometry(34, 1.4, 1.2), aluDark);
  notch.position.set(0, BT - 0.6, D / 2 - 0.4); laptop.add(notch);

  // keyboard well + keys
  const kbW = W * 0.72, kbD = D * 0.42, kbZ = -D / 2 + D * 0.07 + kbD / 2;
  const well = new THREE.Mesh(new RoundedBoxGeometry(kbW + 6, 0.6, kbD + 6, 2, 1.6), wellMat);
  well.position.set(0, top - 0.25, kbZ); laptop.add(well);
  const rows = [[0.62, Array(14).fill(1)], [1, [...Array(13).fill(1), 1.5]], [1, [1.5, ...Array(13).fill(1)]], [1, [1.8, ...Array(11).fill(1), 1.7]], [1, [2.3, ...Array(10).fill(1), 2.2]], [1, [1, 1, 1, 1.25, 5.25, 1.25, 1, 'A']]];
  const gap = 1.1, totalH = rows.reduce((a, r) => a + r[0], 0), unitH = (kbD - gap * (rows.length - 1)) / totalH;
  const keys = [];
  let zc = kbZ - kbD / 2;
  rows.forEach(([hh, ws]) => {
    const h = hh * unitH;
    const units = ws.reduce((a, w) => a + (w === 'A' ? 3 : w), 0), n = ws.length + (ws.includes('A') ? 2 : 0);
    const u = (kbW - gap * (n - 1)) / units;
    let x = -kbW / 2;
    ws.forEach(w => {
      if (w === 'A') {
        const hw = (h - gap * .5) / 2;
        keys.push([x + u / 2, zc + h - hw / 2, u, hw]); x += u + gap;
        keys.push([x + u / 2, zc + hw / 2, u, hw]); keys.push([x + u / 2, zc + h - hw / 2, u, hw]); x += u + gap;
        keys.push([x + u / 2, zc + h - hw / 2, u, hw]); x += u + gap;
      } else { const kw = u * w; keys.push([x + kw / 2, zc + h / 2, kw, h]); x += kw + gap; }
    });
    zc += h + gap;
  });
  const keyGeo = new RoundedBoxGeometry(1, 1, 1, 2, 0.18);
  const inst = new THREE.InstancedMesh(keyGeo, keyMat, keys.length);
  const m4 = new THREE.Matrix4();
  keys.forEach(([x, z, w, d], i) => { m4.compose(new THREE.Vector3(x, top + 0.35, z), new THREE.Quaternion(), new THREE.Vector3(w, 0.9, d)); inst.setMatrixAt(i, m4); });
  laptop.add(inst);
  // soft key backlight (screen glow)
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const r = g.createRadialGradient(128, 0, 0, 128, 0, 256); r.addColorStop(0, 'rgba(120,170,255,.55)'); r.addColorStop(1, 'rgba(120,170,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.9, D * 0.7), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.set(0, top + 1.2, -D / 2 + D * 0.35); laptop.add(glow);

  // speakers
  const spkTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#c3c7cc'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#4a4e54'; for (let y = 4; y < 256; y += 8) for (let x = 4; x < 64; x += 8) { g.beginPath(); g.arc(x, y, 1.7, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  [-1, 1].forEach(sx => {
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.075, kbD), new THREE.MeshStandardMaterial({ map: spkTex, metalness: 0.8, roughness: 0.45 }));
    sp.rotation.x = -Math.PI / 2; sp.position.set(sx * (kbW / 2 + W * 0.075), top + 0.02, kbZ); laptop.add(sp);
  });
  // trackpad
  const tpW = W * 0.42, tpD = D * 0.36;
  const tp = new THREE.Mesh(new RoundedBoxGeometry(tpW, 0.5, tpD, 3, 3), padMat);
  tp.position.set(0, top - 0.1, D / 2 - D * 0.06 - tpD / 2); laptop.add(tp);

  // hinge
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, W * 0.86, 24), new THREE.MeshPhysicalMaterial({ color: 0x1a1b1e, metalness: 0.6, roughness: 0.4 }));
  hinge.rotation.z = Math.PI / 2; hinge.position.set(0, BT + 0.5, -D / 2 + 3); laptop.add(hinge);

  // lid (pivot at hinge)
  const lid = new THREE.Group();
  lid.position.set(0, BT + 0.4, -D / 2 + 1.5);
  laptop.add(lid);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(W, LH, LT, 6, 2.4), alu);
  shell.position.set(0, LH / 2, -LT / 2); lid.add(shell);
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(W - 1.6, LH - 1.6, 0.4, 4, 0.2), black);
  bezel.position.set(0, LH / 2, 0.05); lid.add(bezel);
  const sw = W * 0.945, sh = sw / 1.6;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), screenMat);
  const sy = LH - 6.2 - sh / 2;
  screen.position.set(0, sy, 0.3); lid.add(screen);
  // camera notch
  const cnotch = new THREE.Mesh(new THREE.PlaneGeometry(30, 5.4), new THREE.MeshBasicMaterial({ color: 0x050506 }));
  cnotch.position.set(0, LH - 6.2 - 2.4, 0.32); lid.add(cnotch);
  // logo on the back
  // company name engraved on the lid
  const nameC = document.createElement('canvas'); nameC.width = 2048; nameC.height = 512;
  const nameTex = new THREE.CanvasTexture(nameC); nameTex.colorSpace = THREE.SRGBColorSpace; nameTex.anisotropy = 8;
  const drawName = () => {
    const g = nameC.getContext('2d'); g.clearRect(0, 0, 2048, 512);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const grad = g.createLinearGradient(0, 120, 0, 400); grad.addColorStop(0, '#3a4049'); grad.addColorStop(1, '#14171c');
    g.fillStyle = grad;
    g.font = '700 260px Inter, "Helvetica Neue", Arial, sans-serif';
    g.letterSpacing = '-6px';
    g.fillText('AS', 1024, 210);
    g.font = '600 92px Inter, "Helvetica Neue", Arial, sans-serif';
    g.letterSpacing = '38px';
    g.fillText('OPERATIONS', 1024 + 19, 400);
    nameTex.needsUpdate = true;
  };
  drawName(); if (document.fonts) document.fonts.ready.then(drawName);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(156, 39), new THREE.MeshPhysicalMaterial({ map: nameTex, transparent: true, metalness: 0.7, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, depthWrite: false }));
  logo.position.set(0, LH * 0.5, -LT - 0.2); logo.rotation.y = Math.PI; logo.rotation.z = Math.PI; lid.add(logo);

  // the live app on the screen (real DOM, clickable)
  const holder = document.createElement('div');
  holder.className = 'l3app';
  holder.appendChild(app);
  app.classList.add('in3d');
  const cssObj = new CSS3DObject(holder);
  cssObj.scale.setScalar(sw / 1000);
  cssScene.add(cssObj);
  // keep CSS object glued to screen
  const sync = () => {
    screen.updateWorldMatrix(true, false);
    screen.matrixWorld.decompose(cssObj.position, cssObj.quaternion, new THREE.Vector3());
    cssObj.translateZ(0.2);
  };

  // contact shadow
  const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const r = g.createRadialGradient(128, 128, 10, 128, 128, 128); r.addColorStop(0, 'rgba(0,0,0,.85)'); r.addColorStop(.6, 'rgba(0,0,0,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.5, D * 1.6), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.5; laptop.add(shadow);

  // key light for crisp highlights
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-300, 500, 400); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9cc3ff, 0.8); rim.position.set(400, 200, -400); scene.add(rim);

  // ---------- layout ----------
  let vw = 1, vh = 1;
  const size = () => {
    const r = host.getBoundingClientRect(); vw = r.width; vh = r.height;
    gl.setSize(vw, vh); css.setSize(vw, vh);
    cam.aspect = vw / vh; cam.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(host); size();

  const ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3);
  const seg = (p, a, b) => ease((p - a) / (b - a));
  let mx = .5, my = .5, cmx = .5, cmy = .5, P = 0;

  const look = new THREE.Vector3();
  const frame = () => {
    const r = sec.getBoundingClientRect();
    const p = reduce ? 1 : Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    P += (p - P) * 0.12;
    cmx += (mx - cmx) * 0.06; cmy += (my - cmy) * 0.06;
    const o = seg(P, .02, .4), t = seg(P, .0, .45), pmx = seg(P, .4, .6);
    // lid: closed (+90deg) -> open (-14deg)
    lid.rotation.x = THREE.MathUtils.lerp(Math.PI / 2 - 0.02, -0.24, o);
    laptop.rotation.y = THREE.MathUtils.lerp(-0.55, 0, t) + (cmx - .5) * 0.22 * pmx;
    // camera: high looking down -> eye level in front
    const elev = THREE.MathUtils.lerp(1.05, 0.2, t) + (cmy - .5) * -0.12 * pmx;
    const tf = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const dist = Math.max(W * 1.22 / (2 * tf * cam.aspect), LH * 1.5 / (2 * tf)) * THREE.MathUtils.lerp(1.12, 1, t);
    look.set(0, THREE.MathUtils.lerp(20, LH * 0.56, t), THREE.MathUtils.lerp(10, -10, t));
    cam.position.set(look.x, look.y + Math.sin(elev) * dist, look.z + Math.cos(elev) * dist);
    cam.lookAt(look);
    glow.material.opacity = 0.7 * seg(o, .5, 1);
    sync();
    const on = seg(o, .55, .95);
    holder.style.opacity = on.toFixed(3);
    holder.style.pointerEvents = on > .9 ? 'auto' : 'none';
    gl.render(scene, cam);
    css.render(cssScene, cam);
  };
  let running = false, raf = 0;
  const loop = () => { frame(); if (running) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !running) { running = true; loop(); }
    else if (!e.isIntersecting) { running = false; cancelAnimationFrame(raf); }
  }), { rootMargin: '100px' }).observe(sec);
  frame();

  // if the window becomes narrow, fall back to the flat demo
  flat.addEventListener('change', () => { if (flat.matches) { app.classList.remove('in3d'); scrBox.appendChild(app); sec.classList.remove('is3d'); running = false; host.innerHTML = ''; } });
})();
