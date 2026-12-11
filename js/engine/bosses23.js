// The Squall (Chapter 2), the Big Screen (Chapter 3) and the Weight of Everything (the old door).
import { kit, turnToward } from './actors3d.js';

const TAU = Math.PI * 2;

function screenTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 320;
  const tex = new THREE.CanvasTexture(cv);
  let last = '';
  function draw(state) {
    const key = state.mode + '|' + state.text;
    if (key === last) return;
    last = key;
    const c = cv.getContext('2d');
    if (state.mode === 'sunset') {
      const g = c.createLinearGradient(0, 0, 0, 320);
      g.addColorStop(0, '#ffd98a'); g.addColorStop(0.55, '#f08a5a'); g.addColorStop(1, '#8a4a6a');
      c.fillStyle = g; c.fillRect(0, 0, 256, 320);
      c.fillStyle = '#fff2c0'; c.beginPath(); c.arc(128, 190, 46, 0, TAU); c.fill();
      c.fillStyle = 'rgba(80,40,70,.5)'; c.fillRect(0, 230, 256, 90);
    } else {
      const g = c.createLinearGradient(0, 0, 0, 320);
      g.addColorStop(0, '#d4ecff'); g.addColorStop(1, '#7fb4f0');
      c.fillStyle = g; c.fillRect(0, 0, 256, 320);
      c.fillStyle = '#16304e'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const big = state.text.length > 6 ? 40 : 62;
      c.font = `bold ${big}px Fredoka, sans-serif`;
      c.fillText(state.text, 128, 128);
      c.font = 'bold 22px Fredoka, sans-serif';
      c.fillText(state.text === '1' ? 'NEW MESSAGE' : 'NEW MESSAGES', 128, 182);
      c.font = '600 18px Fredoka, sans-serif';
      c.fillStyle = 'rgba(22,48,78,.55)';
      c.fillText(state.mode === 'down' ? '...it will keep' : 'just look', 128, 268);
      if (state.mode === 'down') {
        c.strokeStyle = 'rgba(10,14,24,.75)'; c.lineWidth = 3; c.beginPath();
        c.moveTo(40, 0); c.lineTo(90, 90); c.lineTo(60, 160); c.lineTo(120, 250); c.moveTo(90, 90); c.lineTo(170, 120); c.lineTo(210, 200); c.moveTo(170, 120); c.lineTo(190, 30);
        c.stroke();
      }
    }
    tex.needsUpdate = true;
  }
  return { tex, draw };
}

export function createSagaBossRig(THREE, kind) {
  const K = kit(THREE);
  const { flat, lit, m, G, ico, box, cone, cyl } = K;
  const root = G();
  const tracked = [];
  const tr = mt => { tracked.push(mt); return mt; };
  const setFlash = (on, warn) => {
    for (const mt of tracked) {
      if (on) { mt.emissive.setHex(0xfff0d8); mt.emissiveIntensity = 0.4; }
      else if (warn > 0) { mt.emissive.setHex(0xff5030); mt.emissiveIntensity = warn; }
      else mt.emissiveIntensity = 0;
    }
  };

  if (kind === 'squall') {
    // THE SQUALL: a storm cloud with a scowl. It swells when Dad swings, shrinks when he breathes.
    const shadow = K.disc(2.4, 0x1a2a48, 0.3);
    root.add(shadow);
    const body = G(0, 3.4, 0);
    root.add(body);
    const cloudA = tr(flat(0x8a98b4)), cloudB = tr(flat(0x6c7a98)), cloudC = tr(flat(0xa8b4cc));
    for (const [x, y, z, r, mt] of [[-1.3, 0.1, 0, 0.95, cloudB], [1.3, 0, 0, 1.0, cloudB], [-0.6, 0.55, -0.3, 0.9, cloudA], [0.7, 0.6, -0.3, 0.95, cloudA], [0, 0.95, -0.5, 1.15, cloudC], [0, -0.2, 0.2, 1.0, cloudA], [-1.9, -0.3, -0.3, 0.7, cloudC], [1.9, -0.35, -0.3, 0.7, cloudC]]) {
      body.add(m(ico(r, 1), mt, x, y, z));
    }
    const face = G(0, 0.15, 1.05);
    body.add(face);
    const eyes = [];
    for (const x of [-1, 1]) {
      face.add(m(new THREE.SphereGeometry(0.24, 8, 6), lit(0xeef6ff), x * 0.5, 0.05, 0));
      const pup = m(new THREE.SphereGeometry(0.11, 6, 5), lit(0x3a5a8a), x * 0.46, 0.02, 0.2);
      face.add(pup);
      eyes.push(pup);
      const brow = m(box(0.6, 0.12, 0.12), flat(0x2a3648), x * 0.5, 0.4, 0.1);
      brow.rotation.z = x * 0.4;
      face.add(brow);
    }
    const mouth = m(ico(0.3, 0), lit(0x2a3648), 0, -0.45, 0.1);
    mouth.scale.set(1.3, 0.6, 0.3);
    face.add(mouth);
    const icicles = [];
    for (let i = 0; i < 9; i++) {
      const ic = m(cone(0.12, 0.5 + (i % 2) * 0.3, 5), flat(0xe6f4ff, { em: 0x9ad4ff, ei: 0.2 }), -1.6 + i * 0.4, -0.9, 0.3);
      ic.rotation.x = Math.PI;
      body.add(ic);
      icicles.push(ic);
    }
    const swirl = [];
    for (let i = 0; i < 4; i++) {
      const tor = new THREE.Mesh(new THREE.TorusGeometry(2.6 + i * 0.5, 0.04, 4, 40, Math.PI * 0.9), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }));
      tor.rotation.x = Math.PI / 2;
      tor.position.y = 2.6 + i * 0.3;
      root.add(tor);
      swirl.push(tor);
    }
    return {
      root,
      update(B, lx, ly) {
        const k = Math.min(1, (B.storm ?? 100) / 100), calm = !!B.beaten;
        const s = calm ? 0.35 : 0.85 + 0.45 * k;
        body.scale.setScalar(s);
        body.position.y = 3.4 * (0.7 + 0.3 * s) + Math.sin(B.t * 1.6) * 0.2;
        const dk = 1 - 0.35 * k;
        cloudA.color.setRGB(0.54 * dk + 0.2, 0.6 * dk + 0.2, 0.7 * dk + 0.22);
        cloudB.color.setRGB(0.42 * dk + 0.15, 0.48 * dk + 0.16, 0.6 * dk + 0.18);
        mouth.scale.y = 0.3 + 0.6 * k;
        swirl.forEach((t, i) => { t.rotation.z = B.t * (1.4 + i * 0.4) * (i % 2 ? -1 : 1); t.material.opacity = calm ? 0 : 0.12 + 0.4 * k; t.scale.setScalar(0.7 + 0.5 * k); });
        icicles.forEach((ic, i) => { ic.scale.y = 0.6 + 0.6 * k + Math.sin(B.t * 3 + i) * 0.05; });
        shadow.scale.set(s, s, 1);
        if (!calm) turnToward(body, Math.atan2(lx - B.x, ly - B.y), 0.08);
        setFlash(B.flash > 0, B.wind > 0 ? 0.25 : 0);
      }
    };
  }

  if (kind === 'screen') {
    // THE BIG SCREEN: a phone the size of a house, on a stand, always counting up.
    const shadow = K.disc(2.6, 0x0a0c14, 0.4);
    root.add(shadow);
    const body = G();
    root.add(body);
    const frameM = tr(flat(0x14161e));
    body.add(m(box(3.6, 0.5, 2.0), frameM, 0, 0.25, 0));
    body.add(m(box(0.5, 1.6, 0.5), frameM, 0, 1.2, 0));
    const tilt = G(0, 1.9, 0);
    body.add(tilt);
    tilt.add(m(box(4.0, 5.0, 0.4), frameM, 0, 2.5, 0));
    const S = screenTexture(THREE);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.5), new THREE.MeshBasicMaterial({ map: S.tex }));
    screen.position.set(0, 2.5, 0.21);
    tilt.add(screen);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.5), new THREE.MeshBasicMaterial({ color: 0x2a3040 }));
    back.position.set(0, 2.5, -0.21);
    back.rotation.y = Math.PI;
    tilt.add(back);
    const badge = G(1.9, 4.9, 0.25);
    badge.add(m(cyl(0.45, 0.45, 0.14, 16), lit(0xe8443a)));
    badge.children[0].rotation.x = Math.PI / 2;
    badge.add(m(box(0.1, 0.36, 0.05), lit(0xffffff), 0, 0.06, 0.09), m(box(0.1, 0.1, 0.05), lit(0xffffff), 0, -0.2, 0.09));
    tilt.add(badge);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), new THREE.MeshBasicMaterial({ color: 0xa0d2ff, transparent: true, opacity: 0.18, depthWrite: false }));
    halo.position.set(0, 2.5, -0.3);
    tilt.add(halo);
    return {
      root,
      update(B, lx, ly) {
        const n = Math.floor(B.count || 1);
        const txt = B.beaten ? '0' : n > 99999 ? '99,999+' : n.toLocaleString('en-US');
        S.draw({ mode: B.beaten ? 'sunset' : B.down ? 'down' : 'on', text: txt });
        badge.visible = !B.beaten;
        badge.scale.setScalar(1 + Math.sin(B.t * 8) * 0.06);
        halo.material.opacity = B.beaten ? 0.3 : 0.14 + 0.06 * Math.sin(B.t * 5);
        halo.material.color.setHex(B.beaten ? 0xffc080 : 0xa0d2ff);
        tilt.rotation.x = -0.12 + (B.wind > 0 ? Math.sin(B.t * 30) * 0.02 : 0);
        body.position.y = B.flash > 0 ? 0.08 : 0;
        if (!B.beaten) turnToward(body, Math.atan2(lx - B.x, ly - B.y), 0.04);
        setFlash(B.flash > 0, 0);
      }
    };
  }

  // THE WEIGHT OF EVERYTHING: lists, emails and dark hallways, piled into one wobbling shape.
  const shadow = K.disc(2.6, 0x0a0614, 0.4);
  root.add(shadow);
  const body = G();
  root.add(body);
  const pose = G();
  body.add(pose);
  const blobs = [];
  for (const [x, y, z, r, c] of [[-1.1, 1.1, 0, 1.3, 0x3a2e52], [1.1, 1.0, 0, 1.35, 0x33284a], [0, 2.5, 0, 1.6, 0x41345c], [-0.6, 4.1, -0.1, 1.15, 0x3a2e52], [0.7, 4.4, -0.2, 1.0, 0x463a62]]) {
    const b = m(ico(r, 1), tr(flat(c)), x, y, z);
    pose.add(b);
    blobs.push({ b, y });
  }
  const paper = flat(0xf4ecd8), phone = flat(0x1a1c22), glow = lit(0xa6d4ff);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, y = 1.2 + (i % 4) * 0.9;
    const sheet = m(box(0.5, 0.65, 0.04), i % 3 ? paper : phone, Math.cos(a) * 1.35, y, Math.sin(a) * 1.25);
    sheet.rotation.set(0.3 * Math.sin(i), -a + Math.PI / 2, 0.4 * Math.cos(i * 1.7));
    pose.add(sheet);
    if (!(i % 3)) { const sc = m(box(0.4, 0.5, 0.02), glow, 0, 0, 0.03); sheet.add(sc); }
  }
  const face = G(0, 2.7, 1.45);
  pose.add(face);
  const eyeM = lit(0xb48cff);
  for (const x of [-1, 1]) {
    face.add(m(new THREE.SphereGeometry(0.34, 8, 6), lit(0xfff8e7), x * 0.5, 0, 0));
    face.add(m(new THREE.SphereGeometry(0.15, 6, 5), eyeM, x * 0.5, 0.02, 0.24));
    const brow = m(box(0.7, 0.14, 0.14), lit(0x1a1226), x * 0.5, 0.42, 0.1);
    brow.rotation.z = x * -0.32;
    face.add(brow);
  }
  const mouth = m(ico(0.4, 0), lit(0x1a1226), 0, -0.7, 0.05);
  mouth.scale.set(1.3, 0.5, 0.3);
  face.add(mouth);
  return {
    root,
    update(B, lx, ly) {
      const up = B.hopT > 0 ? Math.sin((1 - B.hopT / 0.95) * Math.PI) * 4 : 0;
      pose.position.y = up;
      blobs.forEach(({ b, y }, i) => { b.position.y = y + Math.sin(B.t * 2.2 + i) * 0.12 * (1 + i * 0.2); });
      eyeM.color.setHex(B.phase === 3 ? 0xe8443a : 0xb48cff);
      const k = Math.max(0.4, 1 - up * 0.12);
      shadow.scale.set(k, k, 1);
      const sq = B.flash > 0 ? 0.92 : 1;
      pose.scale.set(1 / sq, sq, 1 / sq);
      turnToward(body, Math.atan2(lx - B.x, ly - B.y), 0.08);
      setFlash(B.flash > 0, B.wind > 0 ? 0.3 : 0);
    }
  };
}
