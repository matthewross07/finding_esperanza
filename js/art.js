// All the drawing: people, Esper, friends, enemies, bosses, trees and buildings.
import { C, ctx, useCtx, TAU, ell, circ, rr, poly, star, heart, flame, txt, shade, isoX, isoY, isoBox, mulberry } from './core.js';
export const AT = { t: 0 };

/* ---------------- people ---------------- */
export const PEOPLE = {
  mom: { name: 'Mom', skin: '#f2cdb4', hair: '#9a4a2a', style: 'pony', cap: '#2fa3a0', brim: '#1f8a78', glasses: 'sun', top: '#cfcac2', stripes: true, pants: '#3c4a5a', item: 'wand', col: '#d9562a', cloak: '#4e6e5e' },
  dad: { name: 'Dad', skin: '#f2c6a6', hair: '#5a3a22', style: 'curlycap', cap: '#d9d9d6', brim: '#c2c2be', glasses: 'sunW', top: '#1f5f8a', hood: true, pants: '#4a4a5a', item: 'staff', col: '#2f78b0', cloak: '#4a4a62' },
  kid: { name: 'Soren', skin: '#f6d2bb', hair: '#8a6240', style: 'kid', top: '#1f2f5a', sleeve: '#2a6fa8', collar: '#2f5a3a', pants: '#3a4a6a', freckles: true, scale: .8, item: 'sword', col: '#c98a12', cloak: '#8a4a36' },
  mark: { name: 'Mark', skin: '#f2c8a8', hair: '#a8865a', style: 'side', glasses: 'round', top: '#2f4a3a', pants: '#b5a27a', item: 'scalpel', col: '#3fa37a' },
  scott: { name: 'Scott', skin: '#f0c4a2', hair: '#4a3020', style: 'curly', beard: '#4a3020', top: '#a9c49a', pants: '#6a7a8a', item: 'gavel', scale: 1.08, col: '#6a8a5a' },
  sean: { name: 'Sean', skin: '#f2c8a8', hair: '#8a7058', style: 'bald', glasses: 'round', mustache: '#8a6a4a', top: '#2f3033', pants: '#2a3a5a', item: 'knife', col: '#5a5a7a' },
  etan: { name: 'Etan', skin: '#eec09c', hair: '#3a2a22', style: 'buzz', glasses: 'rect', beard: '#3a2a22', top: '#4a4a4c', apron: true, beret: '#8a2a3a', pants: '#2a2a32', item: 'ladle', col: '#8a2a3a' },
};
export const OUTFITS = [
  { name: 'Adventure cloaks' },
  { name: 'Leaf Cloaks', top: '#5aa04a', cape: '#3f7a34', leaf: true },
  { name: 'Ranger Gear', top: '#8a5a32', cape: '#2f6b45', belt: true },
  { name: 'Golden Armor', top: '#f2c040', cape: '#d6453a', gold: true },
  { name: 'Royal Robes', top: '#6a3fa0', cape: '#c0392b', trim: true },
  { name: 'Moonlight Cloaks', top: '#5f7f98', cape: '#7a5aa8' },
  { name: 'Snow Parkas', top: '#e4ebf2', cape: '#4f86b0', belt: true, fur: true },
  { name: 'Desert Wraps', top: '#e2c48c', cape: '#c8643a' },
  { name: 'City Jackets', top: '#3c424e', cape: '#2a2e38', scarf: true },
];

/* ---------------- shared limb helper ---------------- */
function limb(x1, y1, a1, l1, a2, l2, w, col) {
  const kx = x1 + Math.sin(a1) * l1, ky = y1 + Math.cos(a1) * l1, fx = kx + Math.sin(a2) * l2, fy = ky + Math.cos(a2) * l2;
  C.strokeStyle = col; C.lineWidth = w; C.lineCap = 'round'; C.lineJoin = 'round'; C.beginPath(); C.moveTo(x1, y1); C.lineTo(kx, ky); C.lineTo(fx, fy); C.stroke(); return [fx, fy];
}
const a01 = v => Math.max(0, Math.min(1, v));
const POSE = { _: [.3, 1.15, .5, .28], staff: [.35, .9, .08, .1], broom: [.35, .9, .08, .1], hanger: [.15, .5, Math.PI, .3], gavel: [.3, 1.15, .3, .2] };
// Swings: the item's angle from behind the shoulder to out in front, and the upper arm with it.
const SWING = { _: [-.55, 2.05, 2.6, .9], staff: [-.95, 1.72, 2.3, 1.2], gavel: [-.8, 2.2, 2.8, .9] };
function drawItem(item, glow = 0) {
  C.lineCap = 'round';
  if (item === 'none') return;
  if (item === 'wand') { C.strokeStyle = '#aab2c0'; C.lineWidth = 2.6; C.beginPath(); C.moveTo(2.6, 5.4); C.quadraticCurveTo(0, 7, 0, 3); C.lineTo(0, -15); C.stroke(); C.strokeStyle = '#eef2f8'; C.lineWidth = 1; C.beginPath(); C.moveTo(.5, 2); C.lineTo(.5, -14); C.stroke(); const tw = .5 + .5 * Math.sin(AT.t * 5); C.fillStyle = `rgba(255,240,180,${.3 + .25 * glow})`; circ(0, -18, 7 + tw + glow * 4); C.fillStyle = '#fff3b0'; star(0, -18, 4.8 + tw * .6 + glow * 2); C.fillStyle = '#fff'; circ(0, -18, 1.2); }
  else if (item === 'hanger') { C.strokeStyle = '#c4cad4'; C.lineWidth = 1.4; C.lineJoin = 'round'; C.beginPath(); C.arc(0, -13, 2, Math.PI * .2, Math.PI * 1.5, true); C.lineTo(0, -8); C.lineTo(-9, 0); C.lineTo(9, 0); C.lineTo(0, -8); C.stroke(); }
  else if (item === 'staff') {
    const pu = .5 + .5 * Math.sin(AT.t * 3), gl = Math.min(1, glow);
    C.strokeStyle = '#4e3420'; C.lineWidth = 3.8; C.beginPath(); C.moveTo(.6, 33); C.quadraticCurveTo(2.2, -6, -.6, -38); C.stroke();
    C.strokeStyle = '#7a5636'; C.lineWidth = 1.1; C.beginPath(); C.moveTo(1.4, 30); C.quadraticCurveTo(2.8, -6, .2, -36); C.stroke();
    C.strokeStyle = '#2e2014'; C.lineWidth = 4.4; C.beginPath(); C.moveTo(.9, 4); C.lineTo(1.2, -3); C.stroke();
    C.strokeStyle = '#4e3420'; C.lineWidth = 2.6; C.beginPath(); C.moveTo(-.6, -38); C.bezierCurveTo(-8, -41, -7.5, -52, -1, -53); C.bezierCurveTo(4, -53.5, 6.5, -49, 4.6, -45.5); C.stroke();
    C.strokeStyle = '#3e2a1a'; C.lineWidth = 1.6; C.beginPath(); C.moveTo(-.6, -38); C.quadraticCurveTo(3.4, -39.5, 3.6, -42.5); C.stroke();
    C.save(); C.globalCompositeOperation = 'lighter'; const hr = 9 + pu * 1.5 + gl * 9, hg = C.createRadialGradient(-.6, -46, 0, -.6, -46, hr); hg.addColorStop(0, `rgba(200,232,255,${.55 + .35 * gl})`); hg.addColorStop(1, 'rgba(160,210,255,0)'); C.fillStyle = hg; circ(-.6, -46, hr); C.restore();
    C.fillStyle = '#cfeaff'; C.beginPath(); C.moveTo(-.6, -51); C.lineTo(2.8, -46); C.lineTo(-.6, -41.4); C.lineTo(-4, -46); C.closePath(); C.fill(); C.fillStyle = '#ffffff'; poly([-.6, -50, 1.4, -46.4, -.6, -46, -2.4, -46.6]);
    C.fillStyle = '#6a9a4a'; ell(3, -30, 2.4, 1.2);
  }
  else if (item === 'broom') { C.strokeStyle = '#8a6a3a'; C.lineWidth = 2.6; C.beginPath(); C.moveTo(0, 22); C.lineTo(0, -34); C.stroke(); C.fillStyle = '#c8a860'; poly([-5, 21, 5, 21, 7.5, 33, -7.5, 33]); C.fillStyle = '#8a6a3a'; C.fillRect(-5, 20, 10, 2.2); C.strokeStyle = '#a8883a'; C.lineWidth = .8; for (let i = -5; i <= 5; i += 2.5) { C.beginPath(); C.moveTo(i * .8, 23); C.lineTo(i * 1.4, 33); C.stroke(); } }
  else if (item === 'sword') { C.fillStyle = 'rgba(255,230,150,.28)'; ell(0, -11, 5, 11); C.strokeStyle = '#c89a60'; C.lineWidth = 3.2; C.beginPath(); C.moveTo(0, -2); C.lineTo(0, -19); C.stroke(); C.strokeStyle = '#ffe9a8'; C.lineWidth = 1; C.beginPath(); C.moveTo(.8, -3); C.lineTo(.8, -18); C.stroke(); C.strokeStyle = '#6b4a2e'; C.lineWidth = 2.6; C.beginPath(); C.moveTo(-4, -2); C.lineTo(4, -2); C.stroke(); }
  else if (item === 'toysword') { C.strokeStyle = '#c89a60'; C.lineWidth = 3.2; C.beginPath(); C.moveTo(0, -2); C.lineTo(0, -19); C.stroke(); C.strokeStyle = '#6b4a2e'; C.lineWidth = 2.6; C.beginPath(); C.moveTo(-4, -2); C.lineTo(4, -2); C.stroke(); }
  else if (item === 'scalpel') { C.strokeStyle = '#e8eef2'; C.lineWidth = 1.8; C.beginPath(); C.moveTo(0, 0); C.lineTo(0, -11); C.stroke(); C.fillStyle = '#9ad8ff'; star(0, -12, 2.6); }
  else if (item === 'gavel') { C.strokeStyle = '#6b4022'; C.lineWidth = 3.4; C.beginPath(); C.moveTo(0, 2); C.lineTo(0, -22); C.stroke(); C.fillStyle = '#82502c'; rr(-9, -29, 18, 10, 3); C.fillStyle = '#c89a58'; rr(-9, -26, 2.5, 4, 1); rr(6.5, -26, 2.5, 4, 1); }
  else if (item === 'ladle') { C.strokeStyle = '#b8bcc0'; C.lineWidth = 2.2; C.beginPath(); C.moveTo(0, 2); C.lineTo(0, -17); C.stroke(); C.fillStyle = '#b8bcc0'; ell(0, -19, 4.5, 3); C.fillStyle = '#8fd86a'; ell(0, -19.6, 3, 1.4); }
  else if (item === 'knife') { C.fillStyle = '#d8dde0'; poly([-1.2, 0, 1.2, 0, 0, -12]); }
}
// A person in 3/4 side view standing at (x,y). f = 1 faces right, -1 left. About 72px tall at scale 1.
export function drawPerson(p, x, y, f, w, moving, atk, o = {}) {
  const s = (p.scale || 1) * (o.scale || 1) * 1.15, of = OUTFITS[o.outfit || 0], kid = (p.scale || 1) < .9, hs = kid ? 1.14 : 1;
  C.save(); C.translate(x, y); if (o.alpha != null) C.globalAlpha = a01(o.alpha);
  C.fillStyle = 'rgba(12,24,16,.3)'; ell(0, 0, 12 * s, 4.5 * s); C.scale(s * f, s);
  const mv = typeof moving === 'number' ? moving : moving ? 1 : 0, ap = o.ap != null ? o.ap : atk > 0 ? a01(1 - atk / .2) : -1, ae = ap >= 0 ? 1 - (1 - ap) ** 3 : 0;
  C.rotate((o.lean || 0) + .05 * mv + (ap >= 0 ? .1 * Math.sin(ap * Math.PI) : 0));
  const sw = Math.sin(w) * mv, bob = Math.abs(Math.cos(w)) * 1.4 * mv + Math.sin(AT.t * 2 + x * .01) * .35 * (1 - mv);
  const top = of.top || p.top, topD = shade(top, -.3), sleeve = (!o.outfit && p.sleeve) || top, sleeveD = shade(sleeve, -.3), pants = p.pants, pantsD = shade(pants, -.3), skinD = shade(p.skin, -.16);
  const hipY = -30 - bob, shY = -52 - bob, hy = -61 - bob - (kid ? 1.5 : 0);
  const cape = of.cape || (!o.plain && !o.outfit ? p.cloak : null);
  if (cape) { C.fillStyle = shade(cape, -.12); C.beginPath(); C.moveTo(-4, shY + 2); C.quadraticCurveTo(-12 - 4 * mv - Math.sin(AT.t * 2.2 + x * .02) * .8, hipY, -9 - sw * 2 - 3 * mv, -5); C.lineTo(4, -7); C.lineTo(4, shY + 2); C.closePath(); C.fill(); }
  if (p.style === 'pony') { C.strokeStyle = shade(p.hair, -.1); C.lineWidth = 3.6; C.lineCap = 'round'; C.beginPath(); C.moveTo(-5, hy - 3); C.quadraticCurveTo(-11, hy + 3 + sw, -9, hy + 12); C.stroke(); }
  // back leg + arm
  const kb = ph => Math.max(0, Math.sin(w + ph)) * .75 * mv;
  let ft = limb(-1, hipY, -sw * .5, 14, -sw * .5 - kb(1.6), 14, 5.6, pantsD); C.fillStyle = '#241c18'; ell(ft[0] + 2.4, ft[1] - .5, 4, 2);
  limb(-1, shY + 3, sw * .55, 10, sw * .55 + .3, 10, 4.4, sleeveD); 
  // torso
  const g = C.createLinearGradient(-7, 0, 7, 0); g.addColorStop(0, shade(top, -.12)); g.addColorStop(.6, top); g.addColorStop(1, shade(top, -.22));
  C.fillStyle = g; C.beginPath(); C.moveTo(-6, shY); C.quadraticCurveTo(-8, shY + 11, -5.8, hipY + 3); C.lineTo(5.8, hipY + 3); C.quadraticCurveTo(8.2, shY + 10, 6.2, shY); C.quadraticCurveTo(0, shY - 2.5, -6, shY); C.closePath(); C.fill();
  C.fillStyle = pants; rr(-6, hipY - 1, 12, 6, 2);
  if (!o.outfit) {
    if (p.stripes) { C.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 5; i++) C.fillRect(-6, shY + 3 + i * 4, 12, 1.1); }
    if (p.collar) { C.fillStyle = p.collar; poly([-2.5, shY - .5, 2.5, shY - .5, 0, shY + 4]); }
    if (p.sleeve) { C.fillStyle = '#c8d0d8'; C.fillRect(1.2, shY + 1, .9, 18); }
    if (p.hood) { C.fillStyle = topD; ell(-4.5, shY + .5, 4, 2.6); }
    if (p.apron) { C.fillStyle = '#efece4'; rr(-1, shY + 4, 8, hipY - shY + 6, 2); C.strokeStyle = '#efece4'; C.lineWidth = 1; C.beginPath(); C.moveTo(0, shY + 4); C.lineTo(-2, shY); C.stroke(); }
  } else {
    if (of.gold) { C.fillStyle = 'rgba(255,245,190,.55)'; rr(-4, shY + 2, 4, 9, 2); C.fillStyle = '#9a6a10'; C.fillRect(-6, hipY - 2, 12, 2.2); }
    if (of.trim) { C.fillStyle = '#d9a83a'; C.fillRect(-.8, shY, 1.6, hipY - shY + 3); C.fillRect(-6, hipY - 1, 12, 2); }
    if (of.belt) { C.fillStyle = '#3a2416'; C.fillRect(-6, hipY - 2, 12, 2.6); C.fillStyle = '#c8a050'; C.fillRect(-1.2, hipY - 2.4, 2.4, 3.2); }
    if (of.fur) { C.fillStyle = '#ffffff'; ell(0, shY + .6, 7.6, 2.8); ell(-4.6, shY + 1.2, 4, 3); }
    if (of.scarf) { C.fillStyle = '#d6453a'; rr(-5.6, shY - .8, 11.2, 3.2, 1.5); C.fillRect(2, shY + 1.4, 2.6, 8); }
    if (of.leaf) { C.fillStyle = 'rgba(40,80,30,.5)'; for (let i = 0; i < 4; i++) ell(-3 + i * 2, shY + 5 + i * 4, 2.6, 1.4); }
  }
  // front leg
  ft = limb(1, hipY, sw * .5, 14, sw * .5 - kb(1.6 + Math.PI), 14, 5.6, pants); C.fillStyle = '#2e2420'; ell(ft[0] + 2.4, ft[1] - .5, 4.2, 2.1);
  // neck + head
  C.fillStyle = skinD; rr(-1.8, shY - 4.5, 4, 5.5, 1.5);
  C.save(); C.translate(1, hy); C.scale(hs, hs);
  C.fillStyle = p.skin; ell(0, 0, 7.4, 8.4); C.fillStyle = 'rgba(90,45,30,.16)'; C.beginPath(); C.ellipse(0, 0, 7.4, 8.4, 0, Math.PI * .5, Math.PI * 1.35); C.fill(); C.fillStyle = skinD; ell(-2.4, .8, 1.6, 2.3);
  C.fillStyle = p.hair;
  switch (p.style) {
    case 'pony': ell(-4, -1, 3.6, 6); break;
    case 'curlycap': for (const [a, b, r] of [[-6.5, -1, 2.6], [-5.6, 2.8, 2.4], [-6.8, -4.6, 2.3], [-3, 5, 2], [4.5, -1.5, 1.6]]) circ(a, b, r); break;
    case 'kid': C.beginPath(); C.arc(0, -1, 8.1, Math.PI * .92, Math.PI * 2.04); C.fill(); C.save(); C.translate(4, -5.6); C.rotate(.32); ell(0, 0, 5.2, 2.5); C.restore(); ell(-3, -6, 5.6, 3); ell(-5.6, .5, 2.6, 4.6); C.fillStyle = 'rgba(255,235,200,.16)'; ell(-1, -7.4, 3.6, 1.2); break;
    case 'side': C.beginPath(); C.arc(0, -1.2, 7.9, Math.PI * .98, Math.PI * 2.02); C.fill(); ell(3.4, -6.6, 4.6, 1.9); ell(-5.6, 0, 2, 3.4); break;
    case 'curly': for (let i = 0; i < 7; i++) circ(-6 + i * 2.3, -7.4 - Math.sin(i * 1.3) * 1.2, 2.9); circ(-6.6, -2, 2.6); circ(-6, 1.8, 2.3); break;
    case 'bald': C.fillStyle = 'rgba(255,255,255,.28)'; ell(-1, -5.6, 3.4, 1.8); C.fillStyle = 'rgba(110,90,70,.35)'; ell(-5.4, .6, 2.2, 3.2); break;
    case 'buzz': C.globalAlpha *= .85; C.beginPath(); C.arc(0, -.8, 7.8, Math.PI * 1.02, Math.PI * 1.88); C.fill(); C.globalAlpha = o.alpha != null ? a01(o.alpha) : 1; break;
  }
  if (p.beard) { C.fillStyle = p.beard; C.beginPath(); C.ellipse(1.4, 3.2, 6.2, 5, 0, .05, Math.PI - .2); C.fill(); }
  if (p.cap) { C.fillStyle = p.cap; C.beginPath(); C.arc(0, -2.2, 8.1, Math.PI, TAU); C.fill(); C.fillStyle = shade(p.cap, -.15); C.fillRect(-8, -2.6, 16, 1.2); C.fillStyle = p.brim; ell(7.4, -2.4, 5.4, 1.7); }
  if (p.beret) { C.fillStyle = p.beret; C.save(); C.translate(-.6, -6.6); C.rotate(-.22); ell(0, 0, 8.6, 3.4); circ(0, -3, 1.2); C.restore(); }
  if (o.outfit === 3) { C.fillStyle = '#d9a83a'; C.fillRect(-7.5, -6, 15, 1.8); } else if (o.outfit === 4) { C.fillStyle = '#d9a83a'; poly([-4, -7, -3, -11, -1, -8, 1, -12, 3, -8, 5, -11, 6, -7]); }
  // face
  if (p.glasses === 'sun' || p.glasses === 'sunW') { C.fillStyle = '#16161c'; rr(2.2, -2, 3.8, 2.8, 1); rr(6.4, -2, 2.6, 2.6, 1); C.fillRect(5.6, -1.6, 1.2, .7); if (p.glasses === 'sunW') { C.strokeStyle = '#eeeeee'; C.lineWidth = .7; C.strokeRect(2.2, -2, 3.8, 2.8); } C.fillStyle = 'rgba(255,255,255,.35)'; C.fillRect(2.8, -1.6, 1.2, .6); }
  else { C.fillStyle = '#2a2026'; ell(3.9, -.8, .85, 1.1); ell(7.3, -.8, .7, 1); C.strokeStyle = shade(p.hair, -.1); C.lineWidth = .8; C.beginPath(); C.moveTo(2.6, -2.9); C.lineTo(5, -3.1); C.moveTo(6.4, -3.1); C.lineTo(8.1, -2.8); C.stroke(); if (p.glasses) { C.strokeStyle = '#2a2026'; C.lineWidth = .8; if (p.glasses === 'round') { C.beginPath(); C.arc(3.9, -.8, 2, 0, TAU); C.moveTo(9.1, -.8); C.arc(7.4, -.8, 1.7, 0, TAU); C.stroke(); } else { C.strokeRect(2.1, -2.3, 3.7, 2.8); C.strokeRect(6.1, -2.3, 2.8, 2.8); } } }
  C.fillStyle = skinD; poly([7.2, -.4, 9.3, 2, 7.4, 2.3]);
  if (p.freckles) { C.fillStyle = 'rgba(170,100,60,.75)'; for (const [a, b] of [[3, 2], [4.6, 2.6], [6.2, 2.2]]) circ(a, b, .42); }
  if (p.mustache) { C.fillStyle = p.mustache; ell(6.2, 3.3, 2.5, .85); }
  C.strokeStyle = '#7a3a2e'; C.lineWidth = .8; C.beginPath(); C.moveTo(4.4, 4.6); C.quadraticCurveTo(6, 5.3, 7.4, 4.4); C.stroke();
  C.restore();
  // front arm with item
  // The front arm holds its item in a resting pose, swings it along the forearm on an attack, then settles back.
  const it = o.item || p.item, ps = !it || it === 'none' ? null : POSE[it] || POSE._, iU = ps ? ps[0] - sw * ps[3] : -sw * .55, iL = ps ? ps[1] - sw * ps[3] : iU + .35, iR = ps ? ps[2] : 0;
  let aU = iU, aL = iL, rot = iR; if (o.phone) { aU = 2.2; aL = 3.05; } else if (ap >= 0) { const s1 = a01(ap / .62), e = 1 - (1 - s1) ** 3, r = ap > .62 ? (ap - .62) / .38 : 0, rs = r * r * (3 - 2 * r), q = SWING[it] || SWING._, sU = q[2] + (q[3] - q[2]) * e, sL = sU + .3 * (1 - e) - .12, sR = q[0] + (q[1] - q[0]) * e; aU = sU + (iU - sU) * rs; aL = sL + (iL - sL) * rs; rot = sR + (iR - sR) * rs; }
  const hand = limb(1, shY + 3, aU, 10, aL, 9.5, 4.6, sleeve);
  if (o.phone) { C.fillStyle = 'rgba(150,200,255,.25)'; ell(7, hy, 10, 10); C.save(); C.translate(hand[0], hand[1] - 2); C.rotate(-.25); C.fillStyle = '#1a1c22'; rr(-2.8, -5.2, 5.6, 9.4, 1.2); C.fillStyle = '#a6d4ff'; rr(-2.1, -4.4, 4.2, 7.4, .8); C.restore(); }
  else { C.save(); C.translate(hand[0], hand[1]); C.rotate(rot); drawItem(it, ap >= 0 ? Math.sin(Math.min(1, ap / .62) * Math.PI) : 0); C.restore(); }
  C.fillStyle = p.skin; circ(hand[0], hand[1], 2.3);
  C.restore();
}

/* ---------------- Esperanza ---------------- */
export function drawDog(x, y, f, w, moving, alpha, hop, hat, sc = .88) {
  C.save(); C.translate(x, y); if (alpha < 1) C.globalAlpha = Math.max(0, alpha);
  C.fillStyle = 'rgba(12,24,16,.28)'; ell(0, 0, 21 * sc, 5 * sc); C.translate(0, -(hop || 0)); C.scale(f * sc, sc); C.translate(0, 7);
  const g = moving ? w * 1.4 : 0, b = moving ? Math.abs(Math.sin(g)) * 1.4 : 0, wag = Math.sin(AT.t * 13) * .35;
  const CR = '#efe5d8', CRd = '#cdbca8', M1 = '#9c624a', M2 = '#c29072', M3 = '#6e3e2c', PINK = '#d8407e';
  const leg = (hx, ph, col, hind) => { const a = moving ? Math.sin(g + ph) * .55 : 0; limb(hx, -20 - b, a, 6, a + (hind ? -.45 : .1), 7.2, 3.8, col); };
  leg(-12, Math.PI, CRd, true); leg(10, 0, CRd, false);
  // tail
  C.save(); C.translate(-17, -27 - b); C.rotate(-.35 + wag); const tg = C.createLinearGradient(0, 0, -14, 0); tg.addColorStop(0, M2); tg.addColorStop(1, CR); C.fillStyle = tg; C.beginPath(); C.moveTo(0, -3); C.quadraticCurveTo(-9, -8, -15, -3); C.quadraticCurveTo(-9, 2, 0, 3); C.closePath(); C.fill(); C.restore();
  // body
  C.fillStyle = M2; C.beginPath(); C.moveTo(-18, -25 - b); C.bezierCurveTo(-10, -32 - b, 6, -32 - b, 13, -30 - b); C.quadraticCurveTo(19, -26 - b, 17, -19 - b); C.quadraticCurveTo(2, -16 - b, -13, -19 - b); C.quadraticCurveTo(-19, -20 - b, -18, -25 - b); C.closePath(); C.fill();
  C.fillStyle = M1; ell(-8, -27 - b, 7, 3.6); ell(3, -28.6 - b, 4.5, 2.4); C.fillStyle = M3; for (const [a, c, r] of [[-11, -25, 1.6], [-4, -29, 1.3], [6, -26, 1.2], [-14, -23, 1.1], [0, -24, 1]]) ell(a, c - b, r * 1.4, r);
  C.fillStyle = CR; C.beginPath(); C.moveTo(10, -30 - b); C.quadraticCurveTo(19, -27 - b, 17, -19 - b); C.quadraticCurveTo(10, -18 - b, 7, -22 - b); C.closePath(); C.fill(); ell(-2, -18.6 - b, 9, 2.2);
  C.strokeStyle = 'rgba(80,45,30,.35)'; C.lineWidth = .8; for (let i = 0; i < 9; i++) { const bx = -15 + i * 3.4; C.beginPath(); C.moveTo(bx, -30.5 - b + Math.abs(i - 4) * .3); C.lineTo(bx - 1.5, -28.5 - b + Math.abs(i - 4) * .3); C.stroke(); }
  C.strokeStyle = PINK; C.lineWidth = 2.6; C.beginPath(); C.moveTo(8, -31 - b); C.lineTo(10.5, -19 - b); C.moveTo(-1, -30.5 - b); C.lineTo(9, -30.5 - b); C.stroke();
  leg(-10, 0, CR, true); leg(12, Math.PI, CR, false);
  // neck + head
  C.fillStyle = CR; C.beginPath(); C.moveTo(10, -31 - b); C.quadraticCurveTo(14, -40 - b, 19, -41 - b); C.lineTo(21, -33 - b); C.quadraticCurveTo(17, -27 - b, 13, -26 - b); C.closePath(); C.fill();
  if (hat === 'bandana') { C.fillStyle = '#b83a32'; poly([12, -34 - b, 20, -34 - b, 16, -27 - b]); }
  C.fillStyle = M2; ell(19.5, -40.5 - b, 6.2, 5.4);
  C.fillStyle = CR; C.beginPath(); C.moveTo(21, -46 - b); C.quadraticCurveTo(22.5, -41 - b, 23, -38 - b); C.lineTo(31, -37.5 - b); C.quadraticCurveTo(32, -35 - b, 30, -34 - b); C.lineTo(22, -33.6 - b); C.quadraticCurveTo(19.5, -38 - b, 20, -46 - b); C.closePath(); C.fill();
  C.fillStyle = M1; ell(17.5, -41 - b, 3, 2.6); C.fillStyle = M3; ell(16, -38.6 - b, 1.3, 1);
  C.fillStyle = M1; poly([15.5, -44 - b, 16.5, -51 - b, 20.5, -45.5 - b]); C.fillStyle = M3; poly([16.5, -51 - b, 18.8, -49.5 - b, 17.6, -48 - b]);
  C.fillStyle = '#9a6a5c'; ell(31, -37.4 - b, 1.7, 1.3); C.strokeStyle = 'rgba(70,40,30,.6)'; C.lineWidth = .7; C.beginPath(); C.moveTo(30, -34.4 - b); C.lineTo(25, -34.2 - b); C.stroke();
  C.fillStyle = '#9fd2ee'; ell(22.2, -40.6 - b, 1.35, 1.1); C.fillStyle = '#1d1416'; circ(22.5, -40.6 - b, .55); C.fillStyle = 'rgba(255,255,255,.8)'; circ(22, -41.1 - b, .3);
  if (moving || hop) { C.fillStyle = '#e08090'; ell(27, -33 - b, 1.4, 1.9); }
  if (hat === 'party') { C.fillStyle = '#d85a8a'; poly([16, -45 - b, 22, -46 - b, 18.5, -56 - b]); C.fillStyle = '#e8c04a'; circ(18.5, -56.5 - b, 1.8); }
  else if (hat === 'crown') { C.fillStyle = '#d9a83a'; poly([16, -45 - b, 16, -50 - b, 18, -48 - b, 19.5, -51.5 - b, 21, -48 - b, 23, -50 - b, 23, -45 - b]); }
  else if (hat === 'flowers') { for (let i = 0; i < 4; i++) { C.fillStyle = ['#e8a0b8', '#f0e0a0', '#ffffff', '#c8a8e8'][i]; circ(16 + i * 2.3, -45.5 - b - Math.sin(i / 3 * Math.PI) * 1.6, 1.4); } }
  C.restore();
}

/* ---------------- forest creatures ---------------- */
const TOAD = ['#7a8a4a', '#5f7a5a', '#5a7040', '#8a7448', '#5a5068'];
function drawToad(col, fl, dark, t, sc, crown) {
  const base = fl ? '#e8f0dc' : col, d = shade(base, -.32), l = shade(base, .2);
  C.fillStyle = d; ell(-10 * sc, -5 * sc, 7 * sc, 4.5 * sc); ell(9 * sc, -3 * sc, 3.2 * sc, 3 * sc);
  const g = C.createRadialGradient(-3 * sc, -16 * sc, 2 * sc, 0, -10 * sc, 18 * sc); g.addColorStop(0, l); g.addColorStop(1, d); C.fillStyle = g; C.beginPath(); C.ellipse(0, -10 * sc, 16 * sc, 10.5 * sc, -.08, 0, TAU); C.fill();
  C.fillStyle = shade(base, .45); C.beginPath(); C.ellipse(3 * sc, -5 * sc, 11 * sc, 4 * sc, 0, 0, Math.PI); C.fill();
  C.fillStyle = 'rgba(30,30,15,.3)'; for (const [a, b, r] of [[-8, -14, 1.4], [-3, -17, 1.2], [-11, -9, 1.1], [2, -14, 1], [-6, -10, 1.3], [5, -17, .9]]) circ(a * sc, b * sc, r * sc);
  for (const ex of [5, 10]) { C.fillStyle = l; circ(ex * sc, -18 * sc, 3.4 * sc); C.fillStyle = dark ? '#d84a6a' : '#d9b040'; circ((ex + .6) * sc, -18.4 * sc, 2.2 * sc); C.fillStyle = '#111'; ell((ex + .7) * sc, -18.4 * sc, 1.6 * sc, .7 * sc); }
  C.strokeStyle = 'rgba(30,20,10,.6)'; C.lineWidth = 1 * sc; C.beginPath(); C.moveTo(15 * sc, -9 * sc); C.quadraticCurveTo(8 * sc, -7 * sc, 2 * sc, -9.5 * sc); C.stroke();
  if (crown) { C.fillStyle = '#d9a83a'; C.save(); C.translate(-2 * sc, -20 * sc); poly([-8 * sc, 0, -8 * sc, -7 * sc, -4 * sc, -4 * sc, 0, -9 * sc, 4 * sc, -4 * sc, 8 * sc, -7 * sc, 8 * sc, 0]); C.fillStyle = '#b8304a'; circ(0, -3 * sc, 1.4 * sc); C.restore(); }
}
/* ---------------- creatures of the later lands ---------------- */
const W = (fl, c) => fl ? '#ffffff' : c;
const shadow = (rx, ry) => { C.fillStyle = 'rgba(12,24,16,.25)'; ell(0, 0, rx, ry); };
const windGlow = (e, y, rx, ry) => { if (e.wind > 0) { C.fillStyle = `rgba(255,80,60,${.22 + .18 * Math.sin(AT.t * 30)})`; ell(0, y, rx, ry); } };
const legs = (xs, t, col, y0 = -7, len = 7) => { C.strokeStyle = col; C.lineWidth = 2.2; C.lineCap = 'round'; xs.forEach((x, i) => { const a = Math.sin(t * 12 + i * Math.PI) * 3; C.beginPath(); C.moveTo(x, y0); C.lineTo(x + a, y0 + len); C.stroke(); }); };
const eyes = (x, y, r = 1.3, gap = 5) => { C.fillStyle = '#1a1410'; circ(x, y, r); circ(x + gap, y, r); };
const SKINS = {
  // Enchanted Forest
  pixie(e, fl, t) { shadow(8, 3); C.translate(0, -40 + Math.sin(t * 4) * 5); C.scale(e.face, 1); const wf = Math.sin(t * 22);
    C.fillStyle = 'rgba(255,200,245,.24)'; circ(0, 0, 17); C.fillStyle = 'rgba(232,242,255,.75)'; C.save(); C.rotate(-.5 - wf * .4); ell(-9, -6, 9, 4); C.restore(); C.save(); C.rotate(.3 + wf * .4); ell(-9, 4, 7, 3.2); C.restore();
    C.fillStyle = W(fl, '#ff8ed2'); circ(0, 0, 6.5); C.fillStyle = W(fl, '#ffe0f4'); circ(1.5, -1.5, 3.4); eyes(1.5, -1.5, .9, 3); C.fillStyle = '#fff6c8'; star(-12 - (t * 30 % 10), 3, 2.2); star(-9 - (t * 22 % 12), -5, 1.6); },
  mouse(e, fl, t) { shadow(17, 5); C.scale(e.face, 1); windGlow(e, -9, 24, 13); const g = W(fl, '#9aa2ae'), spin = t * (e.wind > 0 || e.chg > 0 ? 26 : 5);
    C.strokeStyle = '#d8a0a8'; C.lineWidth = 1.6; C.beginPath(); C.moveTo(-13, -7); C.quadraticCurveTo(-23, -15, -19, -3); C.stroke();
    C.save(); C.translate(-4, -17); C.strokeStyle = '#d8b25a'; C.lineWidth = 2; C.beginPath(); C.moveTo(0, 4); C.lineTo(0, -3); C.stroke(); C.scale(Math.cos(spin) || .1, 1); C.beginPath(); C.ellipse(0, -7, 5, 4, 0, 0, TAU); C.stroke(); C.restore();
    C.fillStyle = g; ell(-1, -9, 14, 8.5); poly([8, -15, 17, -8, 8, -2]); C.fillStyle = W(fl, '#b8bec8'); circ(6, -17, 5); C.fillStyle = '#e8b0b8'; circ(6, -17, 2.8); C.fillStyle = '#e86a8a'; circ(17, -8, 1.7); C.fillStyle = '#1a1410'; circ(10, -10, 1.4);
    C.strokeStyle = 'rgba(60,66,78,.5)'; C.lineWidth = 1; C.beginPath(); C.moveTo(-4, -17); C.lineTo(-4, -1); C.stroke(); C.fillStyle = '#3a3e46'; circ(-8, -2, 3); circ(6, -2, 3); },
  puffcap(e, fl, t) { const b = Math.abs(Math.sin(t * 5)) * 2, sq = e.wind > 0 ? .7 : 1; shadow(12, 4); C.fillStyle = '#b8a888'; ell(-4, -1, 3.4, 1.8); ell(4, -1, 3.4, 1.8);
    C.fillStyle = W(fl, '#f3ead8'); rr(-6, -15 - b, 12, 15, 5); C.fillStyle = W(fl, '#5a3aa0'); ell(0, -14 - b, 15, 3.4); C.fillStyle = W(fl, '#8a6ae0'); C.beginPath(); C.ellipse(0, -14 - b, 15, 12 * sq, 0, Math.PI, TAU); C.fill();
    C.fillStyle = '#fff'; circ(-6, -19 - b, 2.2); circ(4, -22 * sq - b, 1.8); circ(8, -17 - b, 1.4); eyes(-2.5, -8 - b); if (e.wind > 0) { C.fillStyle = '#1a1410'; circ(0, -5 - b, 1.6); C.fillStyle = 'rgba(200,170,255,.55)'; circ(0, -30 - b, 4 + (1 - e.wind / .55) * 7); } },
  thornhog(e, fl, t) { shadow(16, 5); C.scale(e.face, 1); legs([-8, -2, 5, 10], t, '#4e3a28', -5, 5); C.fillStyle = '#4e3a28'; for (let i = 0; i < 8; i++) poly([-15 + i * 3.4, -12, -13 + i * 3.4, -23 - (i % 2) * 2.5 + Math.abs(i - 4) * .9, -10.5 + i * 3.4, -12]);
    C.fillStyle = W(fl, '#7a5a3e'); ell(-2, -10, 14, 8.5); C.fillStyle = W(fl, '#dcbc94'); ell(10, -8, 6.5, 5.5); C.fillStyle = '#1a1410'; circ(16, -8, 1.6); circ(10, -10, 1.2); C.fillStyle = '#ff9ad8'; circ(-6, -22, 2.2); C.fillStyle = '#ffe27a'; circ(2, -24, 2); circ(-6, -22, .8); },
  // Snowy Mountains
  icebat(e, fl, t) { shadow(9, 3); C.translate(0, -38 + Math.sin(t * 4) * 4); C.scale(e.face, 1); const wf = Math.sin(t * 16);
    C.fillStyle = W(fl, '#a8d0ee'); poly([0, -2, -16, -11 - wf * 6, -21, -1 - wf * 3, -13, 1, -8, 6]); poly([0, -2, 14, -11 - wf * 6, 19, -1 - wf * 3, 11, 2, 6, 6]);
    C.fillStyle = W(fl, '#6a98c8'); ell(0, 2, 6, 7); poly([-4, -3, -5.5, -11, -1, -4]); poly([4, -3, 5.5, -11, 1, -4]); C.fillStyle = '#eef6ff'; circ(-1, 0, 1.6); circ(3.4, 0, 1.6); C.fillStyle = '#1a2a4a'; circ(-.6, 0, .8); circ(3.8, 0, .8); C.fillStyle = '#fff'; poly([0, 4, 1, 7, 2, 4]); },
  snowroller(e, fl, t) { shadow(15, 5); C.scale(e.face, 1); windGlow(e, -12, 22, 16); const roll = t * (e.chg > 0 ? 15 : e.wind > 0 ? 0 : 3);
    C.strokeStyle = '#5e4632'; C.lineWidth = 2; C.beginPath(); C.moveTo(-9, -15); C.lineTo(-17, -23); C.moveTo(-14, -20); C.lineTo(-18, -18); C.stroke();
    C.fillStyle = W(fl, '#f4f8fd'); circ(0, -12, 12.5); C.fillStyle = 'rgba(150,190,230,.4)'; C.beginPath(); C.arc(0, -12, 12.5, .2, Math.PI - .2); C.fill(); C.save(); C.translate(0, -12); C.rotate(roll); C.strokeStyle = 'rgba(140,180,220,.7)'; C.lineWidth = 1.6; C.beginPath(); C.arc(0, 0, 8, 0, 1.4); C.stroke(); C.beginPath(); C.arc(0, 0, 5, 3, 4.4); C.stroke(); C.restore();
    eyes(4, -14, 1.6, 5); C.strokeStyle = '#1a1410'; C.lineWidth = 1.4; C.beginPath(); C.moveTo(2, -18); C.lineTo(6, -16.5); C.moveTo(11, -17.5); C.lineTo(7.5, -16.5); C.stroke(); },
  snowman(e, fl, t) { const b = Math.abs(Math.sin(t * 4)) * 1.5; shadow(12, 4); C.scale(e.face, 1); C.fillStyle = W(fl, '#f4f8fd'); circ(0, -8, 9); circ(0, -20 - b, 6.5); C.fillStyle = 'rgba(150,190,230,.35)'; C.beginPath(); C.arc(0, -8, 9, .3, Math.PI - .3); C.fill();
    C.fillStyle = '#d6453a'; rr(-6.5, -15.5 - b, 13, 3, 1.5); C.fillRect(3, -14 - b, 3, 7); C.fillStyle = '#3a4a6a'; rr(-5, -30 - b, 10, 5.5, 1.5); C.fillRect(-7, -25.5 - b, 14, 1.6); eyes(-1, -21.5 - b, 1.1, 4); C.fillStyle = '#e8842a'; poly([4, -20 - b, 11, -18.6 - b, 4, -17.6 - b]);
    C.strokeStyle = '#5e4632'; C.lineWidth = 1.8; C.beginPath(); C.moveTo(-8, -11); C.lineTo(-15, -15); if (e.wind > 0) { C.moveTo(7, -12); C.lineTo(12, -24); } else { C.moveTo(7, -11); C.lineTo(14, -8); } C.stroke(); if (e.wind > 0) { C.fillStyle = '#fff'; circ(12.5, -27, 4); } },
  yeti(e, fl, t) { shadow(15, 5); C.scale(e.face, 1); legs([-6, 6], t, '#b8c8dc', -4, 4); C.fillStyle = '#c8b890'; poly([-5, -22, -7, -28, -2, -23]); poly([6, -23, 9, -29, 10, -22]);
    C.fillStyle = W(fl, '#e6eef6'); for (const [x, y, r] of [[-6, -11, 9], [5, -12, 9.5], [0, -18, 8.5], [-2, -7, 8]]) circ(x, y, r); C.fillStyle = 'rgba(160,190,220,.5)'; for (let i = 0; i < 5; i++) poly([-10 + i * 5, -6, -8 + i * 5, -2, -6 + i * 5, -6]);
    C.fillStyle = W(fl, '#9ab4d0'); ell(6, -13, 5.5, 4.8); eyes(4.5, -14, 1.2, 3.6); C.fillStyle = '#fff'; poly([4, -10.5, 5, -8.5, 6, -10.5]); poly([7, -10.5, 8, -8.5, 9, -10.5]); },
  // Fiery Desert
  vulture(e, fl, t) { shadow(11, 3.5); C.translate(0, -40 + Math.sin(t * 3) * 4); C.scale(e.face, 1); const wf = Math.sin(t * 9);
    C.fillStyle = W(fl, '#5e4632'); C.save(); C.rotate(-.25 - wf * .45); poly([-2, -2, -20, -13, -25, -6, -17, -1]); C.restore(); C.save(); C.rotate(.2 + wf * .45); poly([-4, 0, -17, 10, -22, 6, -13, 1]); C.restore();
    C.fillStyle = W(fl, '#4a3828'); ell(0, 0, 10.5, 6); poly([-9, 0, -18, 3, -17, -2]); C.fillStyle = '#efe6d6'; circ(7, -2, 4.2); C.fillStyle = W(fl, '#e0a090'); circ(10.5, -5.5, 3.8); C.fillStyle = '#e8c04a'; poly([13, -6.5, 18, -4, 13, -3.4]); C.fillStyle = '#1a1410'; circ(11.2, -6.2, .9); },
  tumble(e, fl, t) { shadow(15, 5); C.scale(e.face, 1); windGlow(e, -12, 22, 16); C.save(); C.translate(0, -12); C.rotate(t * (e.chg > 0 ? 15 : 2.5)); C.strokeStyle = W(fl, '#a8824a'); C.lineWidth = 1.5; for (let i = 0; i < 7; i++) { C.beginPath(); C.ellipse(0, 0, 12.5, 3.5 + i * 1.3, i * .9, 0, TAU); C.stroke(); } C.strokeStyle = W(fl, '#7a5a2e'); for (let i = 0; i < 6; i++) { const a = i * 1.05; C.beginPath(); C.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); C.lineTo(Math.cos(a + .5) * 13, Math.sin(a + .5) * 13); C.stroke(); } C.restore();
    C.fillStyle = '#fff'; circ(3, -13, 2.8); circ(9, -12, 2.5); C.fillStyle = '#1a1410'; circ(3.8, -13, 1.2); circ(9.6, -12, 1.1); },
  cactus(e, fl, t) { const b = Math.abs(Math.sin(t * 4)) * 1.5, g = W(fl, '#6aa85a'); shadow(11, 4); C.scale(e.face, 1); C.fillStyle = '#4a7a3e'; ell(-3, -1, 3, 1.6); ell(4, -1, 3, 1.6);
    C.fillStyle = g; rr(-6, -23 - b, 12, 23, 6); rr(-13, -15 - b, 8, 4, 2); rr(-13, -21 - b, 4, 9, 2); rr(5, -12 - b, 9, 4, 2); rr(10, -19 - b, 4, 10, 2); C.strokeStyle = 'rgba(30,70,30,.35)'; C.lineWidth = 1; C.beginPath(); C.moveTo(-2, -21 - b); C.lineTo(-2, -3); C.moveTo(2.5, -21 - b); C.lineTo(2.5, -3); C.stroke();
    C.fillStyle = '#f07a9a'; circ(0, -24 - b, 2.8); C.fillStyle = '#ffd76a'; circ(0, -24 - b, 1.1); eyes(-1.5, -14 - b, 1.2, 4); if (e.wind > 0) { C.strokeStyle = '#f4f0e0'; C.lineWidth = 1.2; for (let i = 0; i < 9; i++) { const a = -Math.PI + i * Math.PI / 8; C.beginPath(); C.moveTo(Math.cos(a) * 8, -13 - b + Math.sin(a) * 12); C.lineTo(Math.cos(a) * 14, -13 - b + Math.sin(a) * 18); C.stroke(); } } },
  scorpion(e, fl, t) { shadow(17, 5); C.scale(e.face, 1); const c = W(fl, '#c8822a'), d = W(fl, '#8a5418'); C.strokeStyle = d; C.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const a = Math.sin(t * 14 + i * 2) * 2.5; C.beginPath(); C.moveTo(-6 + i * 5, -5); C.lineTo(-9 + i * 5 + a, -1); C.lineTo(-10 + i * 5 + a, 1); C.stroke(); }
    C.strokeStyle = c; C.lineWidth = 3.6; C.lineCap = 'round'; C.beginPath(); C.moveTo(-10, -7); C.bezierCurveTo(-21, -10, -19, -26, -7, -23 + Math.sin(t * 4)); C.stroke(); C.fillStyle = d; poly([-8, -26 + Math.sin(t * 4), -1, -21 + Math.sin(t * 4), -8, -20 + Math.sin(t * 4)]);
    C.fillStyle = c; ell(-2, -6, 10, 5); ell(8, -6.5, 5, 4); C.fillStyle = d; for (let i = 0; i < 3; i++) C.fillRect(-7 + i * 4, -10, 1.2, 8); C.fillStyle = c; ell(15, -10, 4.4, 2.8); ell(15, -3, 4.4, 2.8); C.fillStyle = d; poly([17, -11.5, 21, -10, 17, -9]); poly([17, -4.5, 21, -3, 17, -2]); eyes(8, -8, 1, 2.6); },
  // The City
  pigeon(e, fl, t) { shadow(9, 3); C.translate(0, -34 + Math.sin(t * 5) * 3); C.scale(e.face, 1); const wf = Math.sin(t * 20);
    C.fillStyle = W(fl, '#6e7482'); C.save(); C.rotate(-.3 - wf * .5); poly([-2, -2, -15, -12, -18, -5, -11, -1]); C.restore(); C.fillStyle = W(fl, '#8a8f9c'); ell(0, 0, 10, 6.5); poly([-8, 0, -17, 4, -16, -2]);
    C.fillStyle = W(fl, '#6a9a8a'); ell(6, -2.5, 4.2, 4.4); C.fillStyle = W(fl, '#8a6aa8'); ell(6.4, -1, 3.6, 2.4); C.fillStyle = W(fl, '#8a8f9c'); circ(9, -6, 4); C.fillStyle = '#e8a040'; poly([12.4, -6.6, 16.5, -5.4, 12.4, -4.4]); C.fillStyle = '#e86a2a'; circ(10, -6.6, 1.3); C.fillStyle = '#1a1410'; circ(10.2, -6.6, .6);
    C.fillStyle = W(fl, '#5e6472'); C.save(); C.rotate(.2 + wf * .5); poly([-3, 0, -14, 9, -17, 5, -10, 1]); C.restore(); },
  scooter(e, fl, t) { shadow(18, 5); C.scale(e.face, 1); windGlow(e, -12, 24, 18); if (e.chg > 0) { C.strokeStyle = 'rgba(255,255,255,.6)'; C.lineWidth = 1.5; for (let i = 0; i < 3; i++) { C.beginPath(); C.moveTo(-16 - i * 4, -6 - i * 6); C.lineTo(-26 - i * 4, -6 - i * 6); C.stroke(); } }
    C.fillStyle = '#22252c'; circ(-10, -4, 4.2); circ(11, -4, 4.2); C.fillStyle = '#8a8f98'; circ(-10, -4, 1.6); circ(11, -4, 1.6); C.fillStyle = W(fl, '#3ac0a0'); rr(-12, -9, 21, 3.6, 1.6); C.strokeStyle = W(fl, '#c8ccd4'); C.lineWidth = 2.6; C.lineCap = 'round'; C.beginPath(); C.moveTo(10, -7); C.lineTo(6.5, -27); C.moveTo(2, -27); C.lineTo(11, -28); C.stroke();
    C.fillStyle = '#1e2028'; rr(4, -24, 7, 6, 2); C.fillStyle = '#ffe27a'; circ(6.2, -21, 1.5); circ(9.4, -21, 1.5); C.strokeStyle = '#1e2028'; C.lineWidth = 1.4; C.beginPath(); C.moveTo(4.5, -24.6); C.lineTo(7.4, -23.4); C.moveTo(11, -24.6); C.lineTo(8.4, -23.4); C.stroke(); },
  popup(e, fl, t) { shadow(10, 3); C.translate(0, -32 + Math.sin(t * 3) * 3); C.scale(e.face, 1); C.fillStyle = 'rgba(20,30,50,.25)'; rr(-13, -8, 28, 19, 5); C.fillStyle = W(fl, '#f4f7fb'); rr(-14, -10, 28, 19, 5); poly([-5, 8, 2, 8, -4, 14]);
    C.fillStyle = W(fl, '#4a8ae0'); rr(-14, -10, 28, 6, 5); C.fillRect(-14, -7, 28, 3); C.fillStyle = 'rgba(60,80,110,.4)'; C.fillRect(-10, 3, 14, 1.4); eyes(-5, -1, 1.5, 7); C.strokeStyle = '#1a1410'; C.lineWidth = 1.3; C.beginPath(); C.moveTo(-7.5, -4.4); C.lineTo(-3.6, -3); C.moveTo(4.6, -4.4); C.lineTo(.6, -3); C.stroke();
    const br = 5 + (e.wind > 0 ? 2 + Math.sin(AT.t * 30) * 1.5 : 0); C.fillStyle = '#e8443a'; circ(13, -10, br); C.fillStyle = '#fff'; C.fillRect(12.2, -13, 1.6, 4); circ(13, -7.2, .9); },
  buzzer(e, fl, t) { const j = Math.sin(t * 34) * .9; shadow(13, 4.5); C.scale(e.face, 1); legs([-4, 4], t, '#2a2e38', -5, 5); C.strokeStyle = 'rgba(255,255,255,.55)'; C.lineWidth = 1.3; for (const sd of [-1, 1]) { C.beginPath(); C.arc(sd * 12 + j, -15, 4, sd > 0 ? -.8 : Math.PI - .8, sd > 0 ? .8 : Math.PI + .8); C.stroke(); }
    C.translate(j, 0); C.fillStyle = W(fl, '#1e2028'); rr(-8.5, -27, 17, 23, 3.6); C.fillStyle = W(fl, '#a6d4ff'); rr(-7, -25, 14, 18, 2.2); eyes(-3.4, -18, 1.5, 6.8); C.strokeStyle = '#1a1410'; C.lineWidth = 1.4; C.beginPath(); C.moveTo(-5.6, -21.4); C.lineTo(-1.6, -20); C.moveTo(5.6, -21.4); C.lineTo(1.6, -20); C.moveTo(-3.5, -12); C.lineTo(-1.2, -13.5); C.lineTo(1.2, -12); C.lineTo(3.5, -13.5); C.stroke();
    C.fillStyle = '#e8443a'; circ(7.5, -26, 3); C.strokeStyle = '#2a2e38'; C.lineWidth = 2; C.beginPath(); C.moveTo(-8.5, -14); C.lineTo(-13, -10); C.moveTo(8.5, -14); C.lineTo(13, -10); C.stroke(); },
};
export function drawEnemy(e, x, y) {
  const fl = e.flash > 0, dk = e.dark, t = e.t; C.save(); C.translate(x, y);
  if (SKINS[e.type]) SKINS[e.type](e, fl, t);
  else if (e.type === 'crow') {
    C.fillStyle = 'rgba(12,24,16,.22)'; ell(0, 0, 11, 3.5); C.translate(0, -38 + Math.sin(t * 4) * 4); C.scale(e.face, 1);
    const wf = Math.sin(t * 15), bd = fl ? '#e8e8f0' : dk ? '#2a2236' : e.tint || '#1c1e26', hl = dk ? '#4a3a6a' : '#3a4a68';
    C.fillStyle = shade(bd, .1); C.save(); C.rotate(-.3 - wf * .5); poly([-2, -2, -18, -14 - wf * 4, -22, -8, -14, -2]); C.restore();
    C.fillStyle = bd; poly([-10, 0, -19, 3, -18, -3]); ell(0, 0, 11, 5.5); circ(9, -3, 4.2);
    C.fillStyle = hl; ell(-2, -2.4, 7, 1.4);
    C.fillStyle = '#3a3a42'; poly([12, -4.5, 18, -2.6, 12, -1.6]);
    C.fillStyle = dk ? '#e04a7a' : '#d8d0b0'; circ(10, -4, 1); C.fillStyle = '#000'; circ(10.2, -4, .5);
    C.fillStyle = shade(bd, .05); C.save(); C.rotate(.2 + wf * .5); poly([-4, 0, -16, 10 + wf * 4, -20, 6, -12, 1]); C.restore();
  } else if (e.type === 'slime') {
    const hp = e.hop; C.fillStyle = 'rgba(12,24,16,.24)'; ell(0, 0, 15 - hp * 4, 4.5); C.translate(0, -hp * 16); C.scale(e.face, 1 + hp * .08);
    drawToad(dk ? '#5a5068' : e.tint || TOAD[e.z % TOAD.length], fl, dk, t, 1, false);
  } else if (e.type === 'beetle') {
    C.fillStyle = 'rgba(12,24,16,.26)'; ell(0, 0, 20, 5.5); C.scale(e.face, 1);
    if (e.wind > 0) { C.fillStyle = `rgba(255,80,60,${.22 + .18 * Math.sin(AT.t * 30)})`; ell(2, -10, 26, 14); }
    const lg = Math.sin(t * 16) * 2; C.strokeStyle = '#1a1410'; C.lineWidth = 1.4; for (const lx of [-9, -2, 5]) { C.beginPath(); C.moveTo(lx, -7); C.lineTo(lx - 4 + lg, -3); C.lineTo(lx - 5 + lg, 0); C.stroke(); }
    const sh = fl ? '#e8e0d8' : dk ? '#2e2440' : e.tint ? shade(e.tint, -.25) : '#2a1c14', g = C.createLinearGradient(0, -20, 0, -4); g.addColorStop(0, shade(sh, .35)); g.addColorStop(1, sh); C.fillStyle = g; ell(-3, -11, 15, 8);
    C.strokeStyle = 'rgba(0,0,0,.5)'; C.lineWidth = .8; C.beginPath(); C.moveTo(-17, -11); C.lineTo(11, -11); C.stroke(); C.fillStyle = 'rgba(255,255,255,.18)'; ell(-6, -15, 7, 1.6);
    C.fillStyle = shade(sh, .1); ell(12, -11, 5.5, 5); C.fillStyle = sh; ell(17, -11, 3.6, 3.2);
    C.strokeStyle = dk ? '#4a3a6a' : '#4a2a18'; C.lineWidth = 2.2; C.lineCap = 'round'; for (const s of [-1, 1]) { C.beginPath(); C.moveTo(19, -11 + s * 1.5); C.quadraticCurveTo(27, -11 + s * 6, 28, -11 + s * 1); C.stroke(); }
    C.fillStyle = dk ? '#e04a7a' : '#c8a060'; circ(18.5, -13, .8);
  } else {
    // wild boar
    const r = Math.sin(t * 11), b = Math.abs(r) * 1.2; C.fillStyle = 'rgba(12,24,16,.26)'; ell(0, 0, 17, 4.5); C.scale(e.face, 1);
    const hide = fl ? '#e8dcd0' : dk ? '#3e3448' : e.tint || '#4e3a2c', hideD = shade(hide, -.35);
    for (const [lx, ph, col] of [[-9, Math.PI, hideD], [8, 0, hideD], [-7, 0, hide], [10, Math.PI, hide]]) { const a = Math.sin(t * 11 + ph) * .45; limb(lx, -9 - b, a, 5, a, 5, 3, col === hide ? shade(hide, -.15) : col); }
    const g = C.createLinearGradient(0, -24, 0, -6); g.addColorStop(0, shade(hide, .15)); g.addColorStop(1, hideD); C.fillStyle = g; C.beginPath(); C.ellipse(-1, -15 - b, 15, 8.5, 0, 0, TAU); C.fill();
    C.strokeStyle = hideD; C.lineWidth = 1; for (let i = 0; i < 9; i++) { C.beginPath(); C.moveTo(-12 + i * 2.6, -22.6 - b + Math.abs(i - 3) * .25); C.lineTo(-13 + i * 2.6, -25.6 - b + Math.abs(i - 3) * .25); C.stroke(); }
    C.fillStyle = shade(hide, .05); C.beginPath(); C.moveTo(10, -21 - b); C.quadraticCurveTo(20, -18 - b, 23, -13 - b); C.lineTo(23, -9 - b); C.quadraticCurveTo(15, -8 - b, 9, -11 - b); C.closePath(); C.fill();
    C.fillStyle = fl ? '#fff' : '#8a6a5c'; ell(23.2, -11 - b, 1.6, 2.2); C.fillStyle = '#efe6d6'; C.beginPath(); C.moveTo(19, -10 - b); C.quadraticCurveTo(22, -12 - b, 21, -15 - b); C.lineTo(20.2, -11.5 - b); C.closePath(); C.fill();
    C.fillStyle = hideD; poly([11, -20 - b, 12, -26 - b, 15, -20.5 - b]); C.fillStyle = dk ? '#e04a7a' : '#140c08'; circ(16, -16.5 - b, .9);
    C.strokeStyle = hideD; C.lineWidth = 1; C.beginPath(); C.moveTo(-15, -17 - b); C.quadraticCurveTo(-19, -18 - b, -18, -14 - b); C.stroke();
  }
  C.restore();
  if (e.hp < e.max) { const hy = y - ((e.ai || e.type) === 'crow' || e.type === 'popup' ? 62 : 44); C.fillStyle = 'rgba(20,30,20,.45)'; rr(x - 15, hy, 30, 4, 2); C.fillStyle = '#d9534f'; rr(x - 15, hy, 30 * Math.max(0, e.hp / e.max), 4, 2); }
}

/* ---------------- bosses ---------------- */
export function drawKingSlime(B, x, y) {
  const t = AT.t, fl = B.flash > 0, hop = B.hop || 0, k = Math.min(1, hop);
  C.save(); C.translate(x, y); C.fillStyle = 'rgba(12,24,16,.3)'; ell(0, 0, 74 - hop * 18, 20);
  C.translate(0, -Math.sin(k * Math.PI) * 90); if (B.wind > 0) { C.fillStyle = `rgba(255,90,60,${.14 + .1 * Math.sin(t * 22)})`; ell(0, -40, 90, 55); }
  const f = B.x > (B.hx1 ?? B.x) ? -1 : 1; C.scale(f, 1 + Math.sin(t * 2.4) * .02);
  drawToad('#6e7e46', fl, false, t, 4.4, true);
  C.restore();
  if (!B.beaten) { C.fillStyle = '#b83a32'; rr(x - 34, y - 140 - (hop ? 70 : 0), 68, 22, 11); txt('Lv 30', x, y - 129 - (hop ? 70 : 0), 15, '#fff', 'center', 700); }
}
export function drawBramble(B, x, y) {
  const calm = B.beaten, t = AT.t, fl = B.flash > 0; C.save(); C.translate(x, y); C.fillStyle = 'rgba(12,24,16,.34)'; ell(0, 4, 112, 32);
  if (!calm && B.wind > 0) { C.fillStyle = `rgba(255,90,60,${.12 + .1 * Math.sin(t * 22)})`; ell(0, -100, 120, 130); }
  const br = calm ? Math.sin(t) * 1.2 : Math.sin(t * 2.2) * 2.5, bark = fl ? '#d8c8b0' : '#5e4630', barkD = shade(bark, -.35), barkL = shade(bark, .2);
  // roots
  C.strokeStyle = barkD; C.lineCap = 'round'; for (const [a, l, w] of [[-1, 90, 16], [-.5, 70, 13], [1, 92, 16], [.45, 66, 12], [0, 50, 12]]) { C.lineWidth = w; C.beginPath(); C.moveTo(a * 20, -10); C.quadraticCurveTo(a * l * .7, -6, a * l, 2 + Math.abs(a) * 6); C.stroke(); }
  // branch arms
  const sw = calm ? .55 : (B.wind > 0 ? -.6 : Math.sin(t * 1.4) * .2);
  for (const s of [-1, 1]) { C.save(); C.translate(s * 48, -128 - br); C.rotate(s * (.55 + sw)); C.strokeStyle = barkD; C.lineWidth = 15; C.beginPath(); C.moveTo(0, 0); C.quadraticCurveTo(s * 36, 6, s * 46, 52); C.stroke(); C.lineWidth = 6; C.beginPath(); C.moveTo(s * 30, 10); C.lineTo(s * 52, 4); C.moveTo(s * 42, 34); C.lineTo(s * 60, 40); C.stroke(); C.restore(); }
  // trunk
  const g = C.createLinearGradient(-62, 0, 62, 0); g.addColorStop(0, barkL); g.addColorStop(.45, bark); g.addColorStop(1, barkD); C.fillStyle = g;
  C.beginPath(); C.moveTo(-66, -4); C.bezierCurveTo(-58, -60, -62, -130, -48, -180 - br); C.lineTo(46, -182 - br); C.bezierCurveTo(60, -128, 56, -58, 68, -4); C.closePath(); C.fill();
  C.strokeStyle = 'rgba(25,15,8,.45)'; C.lineWidth = 2; for (let i = 0; i < 11; i++) { const bx = -52 + i * 10.5; C.beginPath(); C.moveTo(bx, -172 - br); C.bezierCurveTo(bx + 6, -130, bx - 6, -70, bx + 3, -8); C.stroke(); }
  C.fillStyle = 'rgba(110,140,60,.55)'; for (const [a, b2, rx, ry] of [[-46, -60, 14, 22], [-40, -140, 10, 14], [38, -40, 10, 12], [-20, -16, 16, 6]]) ell(a, b2 - br, rx, ry);
  // crown
  const lc = calm ? ['#8aa868', '#4f7a3e', '#2a4a26'] : ['#b89a58', '#6a6a3a', '#34361e'];
  for (const [cx, cy, r] of [[-60, -186, 34], [58, -188, 34], [-24, -214, 38], [26, -218, 36], [0, -196, 40], [-82, -160, 22], [84, -164, 22]]) { const gg = C.createRadialGradient(cx - r * .3, cy - br - r * .4, r * .1, cx, cy - br, r); gg.addColorStop(0, lc[0]); gg.addColorStop(.5, lc[1]); gg.addColorStop(1, lc[2]); C.fillStyle = gg; circ(cx, cy - br, r); }
  C.fillStyle = 'rgba(10,20,8,.25)'; for (let i = 0; i < 40; i++) { const a = i * 2.4, d = (i * 7) % 70; ell(Math.cos(a) * d, -196 - br + Math.sin(a) * d * .5, 3, 1.6); }
  // face in the bark
  const fy = -118 - br;
  C.fillStyle = 'rgba(20,10,5,.75)'; ell(-24, fy, 14, 10); ell(24, fy, 14, 10); C.fillStyle = barkD; ell(-24, fy - 9, 17, 5); ell(24, fy - 9, 17, 5);
  if (calm) { C.strokeStyle = '#2a1a10'; C.lineWidth = 3; C.beginPath(); C.arc(-24, fy - 2, 8, .3, Math.PI - .3); C.moveTo(32, fy - 2); C.arc(24, fy - 2, 8, .3, Math.PI - .3); C.stroke(); C.fillStyle = 'rgba(20,10,5,.6)'; ell(0, fy + 40, 16, 5); }
  else { const eye = B.phase === 3 ? '#ff7a3a' : '#f0c048'; C.fillStyle = eye; C.shadowColor = eye; C.shadowBlur = 12; ell(-22, fy + 1, 5, 4); ell(22, fy + 1, 5, 4); C.shadowBlur = 0; C.fillStyle = 'rgba(15,8,4,.85)'; C.beginPath(); C.ellipse(0, fy + 42, 22, 11, 0, 0, TAU); C.fill(); C.fillStyle = 'rgba(240,160,60,.25)'; ell(0, fy + 44, 14, 5); }
  C.restore();
  if (!calm) { C.fillStyle = '#b83a32'; rr(x - 34, y - 290 - br, 68, 24, 12); txt('Lv 99', x, y - 278 - br, 16, '#fff', 'center', 700); }
  else txt('z', x + 44, y - 200 - ((t * 20) % 30), 20, '#fff8e7', 'center', 600, 4);
}

/* ---------------- trees (cached sprites) ---------------- */
const cache = new Map();
export function sprite(key, w, h, ox, oy, fn) {
  let s = cache.get(key);
  if (!s) { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); g.translate(ox, oy); useCtx(g); try { fn(); } finally { useCtx(ctx); } s = { c, w, h, ox, oy }; cache.set(key, s); }
  return s;
}
function cluster(cx, cy, r, cols, R) {
  const g = C.createRadialGradient(cx - r * .3, cy - r * .45, r * .1, cx, cy, r * 1.05); g.addColorStop(0, cols[1]); g.addColorStop(1, cols[2]); C.fillStyle = g;
  C.beginPath(); for (let i = 0; i <= 22; i++) { const a = i / 22 * TAU, q = r * (.8 + R() * .3); const px = cx + Math.cos(a) * q, py = cy + Math.sin(a) * q; i ? C.lineTo(px, py) : C.moveTo(px, py); } C.closePath(); C.fill();
  for (let i = 0; i < r * 2.6; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * .92, lx = cx + Math.cos(a) * d, ly = cy + Math.sin(a) * d, lit = (lx - cx) * .7 + (ly - cy) < -r * .1; C.fillStyle = lit ? (R() < .45 ? cols[0] : shade(cols[1], .08)) : 'rgba(8,20,8,.28)'; C.save(); C.translate(lx, ly); C.rotate(R() * TAU); ell(0, 0, 2 + R() * 2.2, 1 + R() * 1.1); C.restore(); }
}
const TREE_COLS = {
  round: [['#a4bc72', '#557f40', '#26462a']], round2: [['#a8b276', '#5c7646', '#2e4628']],
  maple: [['#e8b870', '#b8642c', '#6a3418'], ['#ecd27a', '#c0943a', '#6e5020'], ['#dc8c5c', '#9c462a', '#5e2616']],
  pine: [['#7e9c80', '#2e5848', '#14302a']], snowpine: [['#a8c4be', '#3f6f66', '#1c3c3a']],
  willow: [['#c8b4ff', '#6a4ab0', '#2e1e5a'], ['#8aecd8', '#2a8a8a', '#12404a'], ['#ffb0e0', '#b04a8a', '#4a1e40']], citytree: [['#a8c47a', '#557f40', '#26462a']], tall: [['#92ac6c', '#3c683c', '#1c3a24']], dark: [['#727484', '#3a3c4c', '#1e1e28']], topiary: [['#90b46c', '#4a763e', '#26442a']],
};
// Scenery for the later worlds: giant mushrooms, snowy snags, cacti, palms, rock spires, street lamps, buildings.
const CUSTOM = {
  shroom(R, v) {
    const cap = [['#e86a5a', '#a8322a'], ['#a882ee', '#5a3aa0'], ['#4ad0c0', '#1a7a78'], ['#f4b05a', '#b8642a']][v % 4], h = 74 + (v % 3) * 24, g = C.createLinearGradient(-10, 0, 10, 0); g.addColorStop(0, '#f6eedc'); g.addColorStop(1, '#bfb298');
    C.fillStyle = g; C.beginPath(); C.moveTo(-11, 0); C.quadraticCurveTo(-5, -h * .5, -7, -h); C.lineTo(7, -h); C.quadraticCurveTo(6, -h * .5, 12, 0); C.closePath(); C.fill();
    C.fillStyle = `rgba(255,240,200,.22)`; ell(0, -h + 18, 40, 22);
    C.fillStyle = shade(cap[1], -.25); ell(0, -h, 50, 11); const cg = C.createRadialGradient(-14, -h - 26, 4, 0, -h - 8, 54); cg.addColorStop(0, shade(cap[0], .25)); cg.addColorStop(.6, cap[0]); cg.addColorStop(1, cap[1]); C.fillStyle = cg; C.beginPath(); C.ellipse(0, -h, 50, 38, 0, Math.PI, TAU); C.fill();
    C.fillStyle = 'rgba(255,252,240,.9)'; for (let i = 0; i < 7; i++) { const a = Math.PI + .3 + R() * 2.5, d = 12 + R() * 30; ell(Math.cos(a) * d, -h + Math.sin(a) * d * .7, 3 + R() * 4, 2 + R() * 2.5); }
  },
  bare(R, v, trunk, branch) {
    trunk(64, 6); const tips = [[-34, -100], [30, -112], [-6, -128], [16, -92], [-22, -76]]; for (const [x, y] of tips) branch(0, -52, x, y, 3.6);
    C.strokeStyle = 'rgba(246,250,255,.95)'; C.lineWidth = 3; C.lineCap = 'round'; for (const [x, y] of tips) { C.beginPath(); C.moveTo(x * .55, y * .72 - 6); C.lineTo(x, y - 2); C.stroke(); } C.fillStyle = '#f4f8fd'; ell(0, -2, 22, 6);
  },
  cactus(R, v) {
    const g = C.createLinearGradient(-10, 0, 10, 0); g.addColorStop(0, '#7aa85e'); g.addColorStop(1, '#3f6a3a'); C.fillStyle = g; const h = 84 + (v % 3) * 16;
    rr(-9, -h, 18, h, 9); rr(-30, -h * .62, 11, 30, 5.5); rr(-30, -h * .62 + 20, 26, 10, 5); if (v % 2) { rr(20, -h * .8, 11, 34, 5.5); rr(6, -h * .8 + 24, 25, 10, 5); }
    C.strokeStyle = 'rgba(20,50,20,.3)'; C.lineWidth = 1; for (const x of [-4, 0, 4]) { C.beginPath(); C.moveTo(x, -h + 6); C.lineTo(x, -2); C.stroke(); } if (v % 3 === 0) { C.fillStyle = '#f07a9a'; circ(0, -h - 1, 4); C.fillStyle = '#ffd76a'; circ(0, -h - 1, 1.6); }
  },
  palm(R, v) {
    const tx = 12 + (v % 3) * 6, h = 112 + (v % 2) * 18; C.strokeStyle = '#8a6a44'; C.lineWidth = 9; C.lineCap = 'round'; C.beginPath(); C.moveTo(0, 0); C.quadraticCurveTo(-6, -h * .5, tx, -h); C.stroke();
    C.strokeStyle = 'rgba(60,40,20,.35)'; C.lineWidth = 1.2; for (let i = 1; i < 9; i++) { const t = i / 9, x = 2 * (1 - t) * t * -6 + t * t * tx, y = -h * (2 * (1 - t) * t * .5 + t * t); C.beginPath(); C.moveTo(x - 5, y); C.lineTo(x + 5, y - 1); C.stroke(); }
    for (let i = 0; i < 8; i++) { const a = -Math.PI + i * Math.PI / 7 + (R() - .5) * .2, len = 46 + R() * 14, ex = tx + Math.cos(a) * len, ey = -h + Math.sin(a) * len * .5 + 20; C.fillStyle = i % 2 ? '#4f8a48' : '#6aa85a'; C.beginPath(); C.moveTo(tx, -h); C.quadraticCurveTo(tx + Math.cos(a) * len * .6, -h + Math.sin(a) * len * .7 - 14, ex, ey); C.quadraticCurveTo(tx + Math.cos(a) * len * .5, -h + Math.sin(a) * len * .5 + 2, tx, -h); C.fill(); }
    C.fillStyle = '#6a4a2e'; circ(tx - 3, -h + 3, 4); circ(tx + 4, -h + 4, 4);
  },
  mesa(R, v) {
    const h = 86 + (v % 3) * 34, w = 44; for (const [k, col] of [[1, '#b8602e'], [.72, '#cf7a3e'], [.42, '#e0975a']]) { C.fillStyle = col; C.beginPath(); C.moveTo(-w * (1.08 - k * .1), 0); C.lineTo(-w * (.5 + k * .3), -h * (1.05 - k * .5) - 8); C.lineTo(w * (.4 + k * .3), -h * (1.05 - k * .5) - 14); C.lineTo(w * (1.08 - k * .1), 0); C.closePath(); C.fill(); }
    C.fillStyle = 'rgba(90,40,15,.3)'; poly([6, 0, w * 1.0, 0, w * .7, -h * .55 - 14, 10, -h * .5]); C.strokeStyle = 'rgba(110,50,20,.35)'; C.lineWidth = 1.4; for (let i = 1; i < 5; i++) { C.beginPath(); C.moveTo(-w + i * 4, -i * h * .18); C.lineTo(w - i * 3, -i * h * .18 - 5); C.stroke(); }
  },
  lamp(R, v) {
    C.fillStyle = '#2a2e36'; rr(-6, -6, 12, 6, 2); C.fillRect(-2.2, -128, 4.4, 124); C.fillRect(-2, -130, 24, 4); rr(14, -128, 14, 7, 3);
    const g = C.createRadialGradient(21, -118, 2, 21, -108, 44); g.addColorStop(0, 'rgba(255,224,150,.75)'); g.addColorStop(1, 'rgba(255,224,150,0)'); C.fillStyle = g; ell(21, -104, 40, 46); C.fillStyle = '#fff1c0'; ell(21, -121, 5.5, 2.6);
  },
  bldg(R, v) {
    const h = 112 + (v % 4) * 27, base = ['#5c6678', '#6c5c72', '#4f6c72', '#766a5c', '#5a627c', '#70605a'][v % 6], P = (x, y) => [x, y];
    C.fillStyle = shade(base, .08); poly([0, 0, -54, -27, -54, -27 - h, 0, -h]); C.fillStyle = shade(base, -.22); poly([0, 0, 54, -27, 54, -27 - h, 0, -h]); C.fillStyle = shade(base, .25); poly([0, -h, -54, -27 - h, 0, -54 - h, 54, -27 - h]);
    C.fillStyle = shade(base, -.35); poly([-10, -h - 20, 6, -h - 28, 6, -h - 40, -10, -h - 32]);
    for (let r = 0; r < Math.floor((h - 22) / 23); r++) for (let c = 0; c < 4; c++) for (const sd of [-1, 1]) { const t = (c + .5) / 4, x = sd * 54 * t, y = -27 * t - 16 - r * 23, lit = R() < .55; C.fillStyle = lit ? (R() < .25 ? '#a6d4ff' : '#ffd98a') : 'rgba(20,24,36,.75)'; poly([x - 4.6, y + sd * 2.3, x + 4.6, y - sd * 2.3, x + 4.6, y - sd * 2.3 - 11, x - 4.6, y + sd * 2.3 - 11]); }
    C.fillStyle = 'rgba(20,24,36,.8)'; poly([-34, -17, -22, -11, -22, -31, -34, -37]);
  },
};
export function treeSprite(type, v) {
  return sprite('n' + type + v, 170, 250, 85, 232, () => {
    const R = mulberry(v * 97 + type.length * 13 + 5), tc = TREE_COLS[type] || TREE_COLS.round, cols = tc[v % tc.length];
    C.fillStyle = 'rgba(10,22,14,.34)'; ell(12, 3, 54, 17); C.fillStyle = 'rgba(10,22,14,.2)'; ell(4, 1, 28, 9);
    const bark = type === 'dark' ? '#3a3036' : type === 'tall' ? '#54402e' : '#5e4632', barkD = shade(bark, -.35);
    const trunk = (h, w) => { const g = C.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, shade(bark, .15)); g.addColorStop(1, barkD); C.fillStyle = g; C.beginPath(); C.moveTo(-w - 3, 0); C.quadraticCurveTo(-w, -h * .3, -w * .55, -h); C.lineTo(w * .55, -h); C.quadraticCurveTo(w, -h * .3, w + 3, 0); C.closePath(); C.fill(); C.strokeStyle = 'rgba(20,12,6,.35)'; C.lineWidth = 1; for (let i = 0; i < 5; i++) { const bx = -w * .7 + i * w * .35; C.beginPath(); C.moveTo(bx, -1); C.quadraticCurveTo(bx + (R() - .5) * 3, -h * .5, bx * .6, -h * (.6 + R() * .4)); C.stroke(); } };
    const branch = (x0, y0, x1, y1, wd) => { C.strokeStyle = bark; C.lineWidth = wd; C.lineCap = 'round'; C.beginPath(); C.moveTo(x0, y0); C.quadraticCurveTo((x0 + x1) / 2 + (R() - .5) * 10, (y0 + y1) / 2, x1, y1); C.stroke(); };
    if (CUSTOM[type]) CUSTOM[type](R, v, trunk, branch);
    else if (type === 'pine' || type === 'snowpine') {
      trunk(40, 5);
      for (let i = 0; i < 7; i++) { const yy = -26 - i * 19, wd = 40 - i * 5, g = C.createLinearGradient(-wd, 0, wd, 0); g.addColorStop(0, cols[1]); g.addColorStop(1, cols[2]); C.fillStyle = g; C.beginPath(); C.moveTo(0, yy - 34); for (let k = 0; k <= 8; k++) { const px = -wd + k * wd / 4, py = yy + (k % 2 ? -3 : 3) + (R() - .5) * 3; C.lineTo(px, py); } C.closePath(); C.fill(); C.strokeStyle = 'rgba(160,190,160,.22)'; C.lineWidth = .8; for (let k = 0; k < 10; k++) { const px = -wd * .8 + R() * wd * 1.4, py = yy - 4 - R() * 22; C.beginPath(); C.moveTo(px, py); C.lineTo(px - 3, py + 3); C.stroke(); } if (type === 'snowpine') { C.fillStyle = 'rgba(244,248,255,.94)'; C.beginPath(); C.moveTo(0, yy - 35); C.lineTo(-wd * .6, yy - 9); C.quadraticCurveTo(-wd * .2, yy - 17, 0, yy - 11); C.quadraticCurveTo(wd * .25, yy - 18, wd * .5, yy - 10); C.closePath(); C.fill(); } }
    } else if (type === 'dark') {
      trunk(70, 7); branch(-2, -50, -34, -96, 5); branch(2, -62, 30, -110, 4); branch(0, -70, -6, -120, 4);
      for (const [x, y, r] of [[-34, -100, 16], [30, -112, 18], [-4, -124, 20], [12, -96, 12]]) cluster(x, y, r, cols, R);
    } else if (type === 'topiary') {
      C.fillStyle = '#8a5a3a'; poly([-14, 0, 14, 0, 11, -16, -11, -16]); C.fillStyle = 'rgba(0,0,0,.2)'; poly([2, 0, 14, 0, 11, -16, 2, -16]); C.fillStyle = '#4a3424'; C.fillRect(-3, -40, 6, 26);
      cluster(0, -60, 26, cols, R); cluster(0, -96, 18, cols, R);
    } else {
      const tall = type === 'tall', th = tall ? 100 : 52, off = tall ? -48 : 0; trunk(th, tall ? 7 : 8);
      branch(0, -th * .7, -26, -th - 10 + off * .3, 4); branch(0, -th * .8, 24, -th - 16 + off * .3, 4); branch(0, -th, 2, -th - 30, 3.5);
      const pts = []; for (let i = 0; i < 9; i++) pts.push([(R() - .5) * 64, -82 + off + (R() - .5) * 52, 15 + R() * 11]);
      pts.sort((a, b) => b[1] - a[1]); for (const [x, y, r] of pts) cluster(x, y, r, cols, R);
      if (type === 'willow') { for (let i = 0; i < 16; i++) { const lx = (R() - .5) * 90, ly = -40 + off - R() * 80; C.fillStyle = 'rgba(255,250,220,.9)'; circ(lx, ly, 1.4); C.fillStyle = 'rgba(255,240,200,.18)'; circ(lx, ly, 5); } }
      if (type === 'citytree') { C.fillStyle = '#6a6f78'; poly([-16, 4, 16, 4, 13, -6, -13, -6]); }
      if (type === 'round' && v % 3 === 1) { C.fillStyle = 'rgba(210,90,90,.75)'; for (let i = 0; i < 7; i++) circ(-28 + R() * 56, -92 + R() * 46, 2.2); }
    }
  });
}

/* ---------------- props ---------------- */
export function drawChest(c, x, y, sx, sy) {
  const g = c.gold, body = g ? '#f2b632' : '#a8643a', dark = g ? '#c98a12' : '#7a4526', top = g ? '#ffd76a' : '#c07a48', band = g ? '#fff1a8' : '#e0b060';
  if (g && !c.open) { const p = .5 + .5 * Math.sin(AT.t * 3 + x); C.fillStyle = `rgba(255,215,90,${.22 + .18 * p})`; ell(sx, sy - 4, 52 + p * 6, 28 + p * 3); }
  C.fillStyle = 'rgba(20,40,20,.25)'; ell(sx + 2, sy + 2, 30, 12);
  isoBox(x - 22, y - 16, x + 22, y + 16, 22, top, body, dark);
  isoBox(x - 4, y - 17, x + 4, y + 17, 22.5, null, band, shade(band, -.2));
  if (!c.open) { isoBox(x - 23, y - 17, x + 23, y + 17, 10, top, shade(body, .05), shade(dark, .05), 22); C.fillStyle = g ? '#fff' : '#ffd76a'; rr(isoX(x - 23, y) - 4, isoY(x - 23, y) - 30, 8, 9, 2); if (!g) { C.fillStyle = `rgba(255,250,210,${.5 + .5 * Math.sin(AT.t * 4 + x)})`; star(sx + 18, sy - 44, 5); } }
  else { C.fillStyle = '#3a2010'; poly([isoX(x - 20, y - 14), isoY(x - 20, y - 14) - 22, isoX(x - 20, y + 14), isoY(x - 20, y + 14) - 22, isoX(x + 20, y + 14), isoY(x + 20, y + 14) - 22, isoX(x + 20, y - 14), isoY(x + 20, y - 14) - 22]); isoBox(x + 18, y - 17, x + 23, y + 17, 26, top, shade(body, .05), dark, 22); }
}
export function drawCamp(c, sx, sy, active) {
  const f = AT.t * 10 + c.i; C.fillStyle = `rgba(255,170,60,${active ? .28 : .15})`; ell(sx, sy - 4, 54 + Math.sin(f) * 3, 24);
  C.fillStyle = '#8f8f88'; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; ell(sx + Math.cos(a) * 18, sy + Math.sin(a) * 8, 5, 3.5); }
  C.save(); C.translate(sx, sy); C.fillStyle = '#7a4a26'; C.rotate(.4); rr(-15, -3, 30, 6, 3); C.rotate(-.8); rr(-15, -3, 30, 6, 3); C.restore();
  const fh = 20 + Math.sin(f) * 3; C.fillStyle = '#ff8a2a'; flame(sx, sy - 2, 11, fh + 6); C.fillStyle = '#ffd24a'; flame(sx + Math.sin(f * 1.3) * 1.5, sy - 2, 6, fh - 2);
}
export function drawSign(t, sx, sy) { C.font = '600 15px Fredoka, sans-serif'; const w = C.measureText(t).width + 18; C.fillStyle = 'rgba(15,35,20,.2)'; ell(sx, sy, 10, 4); C.fillStyle = '#8a5a32'; rr(sx - 3, sy - 32, 6, 32, 2); C.fillStyle = '#c98f5a'; rr(sx - w / 2, sy - 58, w, 27, 7); C.fillStyle = '#a8703e'; C.fillRect(sx - w / 2, sy - 36, w, 3); txt(t, sx, sy - 45, 15, '#fff8e7', 'center', 600); }
function cyl(cx, cy, r, h, side, top, roof) {
  const sx = isoX(cx, cy), sy = isoY(cx, cy), g = C.createLinearGradient(sx - r, 0, sx + r, 0); g.addColorStop(0, shade(side, .12)); g.addColorStop(1, shade(side, -.18));
  C.fillStyle = g; C.fillRect(sx - r, sy - h, r * 2, h); ell(sx, sy, r, r / 2); C.fillStyle = top; ell(sx, sy - h, r, r / 2);
  if (roof) { C.fillStyle = roof; poly([sx - r - 7, sy - h, sx + r + 7, sy - h, sx, sy - h - r * 2]); ell(sx, sy - h, r + 7, (r + 7) / 2); C.fillStyle = 'rgba(255,255,255,.18)'; poly([sx, sy - h - r * 2, sx - r - 7, sy - h, sx - r * .3, sy - h]); }
  return [sx, sy];
}
function flag(fx, fy, col) { C.strokeStyle = '#6b5a48'; C.lineWidth = 3; C.beginPath(); C.moveTo(fx, fy); C.lineTo(fx, fy - 34); C.stroke(); const wv = Math.sin(AT.t * 4 + fx) * 4; C.fillStyle = col; C.beginPath(); C.moveTo(fx, fy - 34); C.quadraticCurveTo(fx + 14, fy - 30 + wv, fx + 28, fy - 28); C.quadraticCurveTo(fx + 14, fy - 24 + wv, fx, fy - 20); C.closePath(); C.fill(); }
export function drawCastle(K, doorOpen, banners) {
  const { x0, y0, x1, y1 } = K, H = 170, wall = '#efe5cf', wallL = '#f6eedd', wallR = '#d9cdb2';
  cyl(x1, y0, 58, 240, '#e9dfc6', '#f4ecd8', '#d0463a'); flag(isoX(x1, y0), isoY(x1, y0) - 240 - 116, '#4a7fd6');
  isoBox(x0, y0, x1, y1, H, '#e4d8bd', wallL, wallR);
  // stone lines
  C.strokeStyle = 'rgba(160,140,110,.35)'; C.lineWidth = 2;
  for (let z = 24; z < H; z += 26) { C.beginPath(); C.moveTo(isoX(x0, y0), isoY(x0, y0) - z); C.lineTo(isoX(x0, y1), isoY(x0, y1) - z); C.lineTo(isoX(x1, y1), isoY(x1, y1) - z); C.stroke(); }
  for (let i = 0; i < 12; i++) { const t = i / 11, xx = x0, yy = y0 + (y1 - y0) * t; isoBox(xx - 6, yy - 10, xx + 6, yy + 10, 16, '#e9e2cf', '#f4ecd8', '#d8cfb8', H); }
  for (let i = 0; i < 12; i++) { const t = i / 11, xx = x0 + (x1 - x0) * t, yy = y1; isoBox(xx - 10, yy - 6, xx + 10, yy + 6, 16, '#e9e2cf', '#f4ecd8', '#d8cfb8', H); }
  // keep
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; isoBox(mx - 110, my - 110, mx + 90, my + 90, H + 120, '#e4d8bd', wallL, wallR);
  const ksx = isoX(mx - 10, my - 10), ksy = isoY(mx - 10, my - 10) - H - 120; C.fillStyle = '#d0463a'; poly([ksx - 150, ksy + 40, ksx + 150, ksy + 40, ksx, ksy - 90]); C.fillStyle = 'rgba(255,255,255,.16)'; poly([ksx, ksy - 90, ksx - 150, ksy + 40, ksx - 40, ksy + 40]); flag(ksx, ksy - 90, '#f2b632');
  // windows on +y face of keep and walls
  C.fillStyle = '#ffd36a'; for (const t of [.25, .5, .75]) { const xx = mx - 110 + 200 * t, yy = my + 90; rr(isoX(xx, yy) - 9, isoY(xx, yy) - H - 70, 18, 30, 9); }
  for (const t of [.2, .4, .6, .8]) { const xx = x0 + (x1 - x0) * t, yy = y1; rr(isoX(xx, yy) - 8, isoY(xx, yy) - 110, 16, 26, 8); }
  // door on -x face
  const D = (yy, z) => [isoX(x0, yy), isoY(x0, yy) - z], dl = D(my - 50, 0), dr = D(my + 50, 0), dlt = D(my - 50, 92), drt = D(my + 50, 92), dtp = D(my, 140);
  C.fillStyle = doorOpen ? '#2a1a10' : '#6b4428'; C.beginPath(); C.moveTo(dl[0], dl[1]); C.lineTo(dlt[0], dlt[1]); C.quadraticCurveTo(dtp[0], dtp[1], drt[0], drt[1]); C.lineTo(dr[0], dr[1]); C.closePath(); C.fill();
  if (doorOpen) { C.fillStyle = 'rgba(255,220,140,.28)'; const a1 = D(my - 36, 0), a2 = D(my + 36, 0), a3 = D(my + 36, 80), a4 = D(my - 36, 80); poly([a1[0], a1[1], a2[0], a2[1], a3[0], a3[1], a4[0], a4[1]]); }
  else { const m0 = D(my, 0), m1 = D(my, 122); C.strokeStyle = '#4a2a16'; C.lineWidth = 3; C.beginPath(); C.moveTo(m0[0], m0[1]); C.lineTo(m1[0], m1[1]); C.stroke(); const k1 = D(my - 10, 50), k2 = D(my + 10, 50); C.fillStyle = '#f2b632'; circ(k1[0], k1[1], 5); circ(k2[0], k2[1], 5); }
  if (banners) { const cols = ['#4a7fd6', '#e05a7a', '#3fa37a', '#f2b632']; [.15, .32, .68, .85].forEach((t, i) => { const yy = y0 + (y1 - y0) * t, bx = isoX(x0, yy), by = isoY(x0, yy) - 150; C.fillStyle = cols[i]; poly([bx - 11, by, bx + 11, by - 6, bx + 11, by + 54, bx, by + 46, bx - 11, by + 60]); C.fillStyle = '#fff8e7'; circ(bx, by + 22, 5); }); }
  cyl(x0, y0, 52, 220, '#efe5cf', '#f4ecd8', '#d0463a'); flag(isoX(x0, y0), isoY(x0, y0) - 220 - 104, '#4a7fd6');
  cyl(x1, y1, 52, 220, '#e9dfc6', '#f4ecd8', '#d0463a');
  cyl(x0, y1, 58, 240, '#f2e9d4', '#f8f1e2', '#d0463a'); flag(isoX(x0, y1), isoY(x0, y1) - 240 - 116, '#f2b632');
}
export function drawCabin(K) {
  const { x0, y0, x1, y1 } = K, H = 95, log = '#a36a3c', logL = '#b87c48', logR = '#8c5a30', mx = (x0 + x1) / 2;
  const P = (x, y, z) => [isoX(x, y), isoY(x, y) - z];
  // back roof plane
  let a = P(x1, y0, H), b = P(x1, y1, H), c = P(mx, y1, H + 80), d = P(mx, y0, H + 80); C.fillStyle = '#5a5048'; poly([a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]]);
  isoBox(x0, y0, x1, y1, H, null, logL, logR);
  C.strokeStyle = 'rgba(80,45,20,.45)'; C.lineWidth = 2.5; for (let z = 8; z < H; z += 12) { C.beginPath(); C.moveTo(...P(x0, y0, z)); C.lineTo(...P(x0, y1, z)); C.lineTo(...P(x1, y1, z)); C.stroke(); }
  // gable on +y face
  const g1 = P(x0, y1, H), g2 = P(x1, y1, H), g3 = P(mx, y1, H + 80); C.fillStyle = logR; poly([g1[0], g1[1], g2[0], g2[1], g3[0], g3[1]]); C.strokeStyle = 'rgba(80,45,20,.45)'; for (let z = H + 10; z < H + 78; z += 12) { const k = (z - H) / 80, l = P(x0 + (mx - x0) * k, y1, z), r = P(x1 - (x1 - mx) * k, y1, z); C.beginPath(); C.moveTo(...l); C.lineTo(...r); C.stroke(); }
  // window in gable, door + porch on +y face
  const w = P(mx, y1, H + 34); C.fillStyle = '#f4ecd8'; rr(w[0] - 15, w[1] - 14, 30, 26, 3); C.fillStyle = '#3a4a5a'; rr(w[0] - 11, w[1] - 10, 22, 18, 2);
  const dp = P(mx - 20, y1, 0); C.fillStyle = '#5a3a22'; poly([dp[0] - 18, dp[1] + 9, dp[0] + 18, dp[1] - 9, dp[0] + 18, dp[1] - 70, dp[0] - 18, dp[1] - 52]); C.fillStyle = '#f2b632'; circ(dp[0] + 10, dp[1] - 30, 2.5);
  const w2 = P(x0 + 50, y1, 50); C.fillStyle = '#f4ecd8'; poly([w2[0] - 16, w2[1] + 8, w2[0] + 16, w2[1] - 8, w2[0] + 16, w2[1] - 34, w2[0] - 16, w2[1] - 18]); C.fillStyle = '#ffd36a'; poly([w2[0] - 12, w2[1] + 3, w2[0] + 12, w2[1] - 9, w2[0] + 12, w2[1] - 29, w2[0] - 12, w2[1] - 17]);
  // front roof plane (-x side)
  a = P(x0 - 18, y0 - 10, H - 6); b = P(x0 - 18, y1 + 30, H - 6); c = P(mx, y1 + 30, H + 80); d = P(mx, y0 - 10, H + 80); C.fillStyle = '#6b6058'; poly([a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]]);
  C.strokeStyle = 'rgba(0,0,0,.15)'; C.lineWidth = 2; for (let k = .15; k < 1; k += .17) { const p1 = P(x0 - 18 + (mx - x0 + 18) * k, y0 - 10, H - 6 + 86 * k), p2 = P(x0 - 18 + (mx - x0 + 18) * k, y1 + 30, H - 6 + 86 * k); C.beginPath(); C.moveTo(...p1); C.lineTo(...p2); C.stroke(); }
  // porch posts
  for (const xx of [x0 + 10, x1 - 10]) { const p = P(xx, y1 + 26, 0); C.fillStyle = '#7a4a26'; C.fillRect(p[0] - 4, p[1] - 92, 8, 92); }
  const ch = P(x0 + 60, y0 + 60, 0); C.fillStyle = '#8a8a86'; C.fillRect(ch[0] - 10, ch[1] - H - 120, 20, 70);
  const sm = AT.t; C.fillStyle = 'rgba(240,240,240,.35)'; for (let i = 0; i < 3; i++) circ(ch[0] + Math.sin(sm + i) * 6, ch[1] - H - 130 - ((sm * 20 + i * 18) % 54), 7 + i * 2);
}
export function drawWallSeg(x0, y0, x1, y1, H) { isoBox(x0, y0, x1, y1, H, '#e9e2cf', '#ddd4bd', '#c9bfa6'); C.strokeStyle = 'rgba(120,100,80,.25)'; C.lineWidth = 2; for (let z = 18; z < H; z += 22) { C.beginPath(); C.moveTo(isoX(x0, y0), isoY(x0, y0) - z); C.lineTo(isoX(x0, y1), isoY(x0, y1) - z); C.stroke(); } }
export function drawGateTower(x, y) { cyl(x, y, 40, 150, '#e6ddc6', '#f2ead8', '#d0463a'); }
export function drawTowerCyl(x, y, r, h, roof) { cyl(x, y, r, h, '#e6ddc6', '#f2ead8', roof); }
export function drawSecretDoor(sx, sy, lit, t) {
  C.fillStyle = 'rgba(10,10,20,.3)'; ell(sx, sy + 4, 130, 34);
  C.fillStyle = '#5a5a66'; rr(sx - 110, sy - 230, 220, 232, 30); C.fillStyle = '#6e6e7c'; rr(sx - 96, sy - 216, 192, 216, 24);
  C.fillStyle = '#22202e'; C.beginPath(); C.moveTo(sx - 62, sy); C.lineTo(sx - 62, sy - 120); C.arc(sx, sy - 120, 62, Math.PI, 0); C.lineTo(sx + 62, sy); C.closePath(); C.fill();
  C.fillStyle = `rgba(150,90,220,${.25 + .15 * Math.sin(t * 2)})`; C.beginPath(); C.moveTo(sx - 52, sy); C.lineTo(sx - 52, sy - 118); C.arc(sx, sy - 118, 52, Math.PI, 0); C.lineTo(sx + 52, sy); C.closePath(); C.fill();
  for (let i = 0; i < 3; i++) { const a = Math.PI + (i + .9) / 4.8 * Math.PI, px = sx + Math.cos(a) * 84, py = sy - 120 + Math.sin(a) * 84; C.fillStyle = '#3a3a46'; circ(px, py, 11); if (i < lit) { C.fillStyle = `rgba(255,80,110,${.35 + .2 * Math.sin(t * 3 + i)})`; circ(px, py, 18); C.fillStyle = '#ff4a6a'; heart(px, py - 8, 16); } }
  C.fillStyle = '#ffe27a'; circ(sx - 16, sy - 96, 3 + Math.sin(t * 4)); circ(sx + 16, sy - 96, 3 + Math.sin(t * 4));
}
export function drawPortal(sx, sy, t, open) {
  if (open <= 0) return; C.save(); C.translate(sx, sy - 80); C.scale(open, open);
  for (let i = 5; i >= 0; i--) { C.fillStyle = `hsla(${(t * 60 + i * 30) % 360},80%,${60 + i * 5}%,${.25 + i * .08})`; ell(0, 0, 50 + i * 9 + Math.sin(t * 3 + i) * 3, 78 + i * 12); }
  C.fillStyle = 'rgba(255,255,255,.8)'; ell(0, 0, 24, 46); C.restore();
}
export function drawLog(K, sx0, sy0, sx1, sy1) {
  C.fillStyle = 'rgba(15,35,20,.25)'; C.lineCap = 'round'; C.strokeStyle = 'rgba(15,35,20,.25)'; C.lineWidth = 44; C.beginPath(); C.moveTo(sx0 + 6, sy0 + 6); C.lineTo(sx1 + 6, sy1 + 6); C.stroke();
  C.strokeStyle = '#6b4428'; C.lineWidth = 46; C.beginPath(); C.moveTo(sx0, sy0 - 22); C.lineTo(sx1, sy1 - 22); C.stroke();
  C.strokeStyle = '#8a5a32'; C.lineWidth = 30; C.beginPath(); C.moveTo(sx0, sy0 - 28); C.lineTo(sx1, sy1 - 28); C.stroke();
  C.strokeStyle = 'rgba(255,230,190,.2)'; C.lineWidth = 6; C.beginPath(); C.moveTo(sx0, sy0 - 38); C.lineTo(sx1, sy1 - 38); C.stroke();
  C.fillStyle = '#d8b07a'; ell(sx1 + 2, sy1 - 22, 14, 22); C.strokeStyle = '#a8804a'; C.lineWidth = 2; C.beginPath(); C.ellipse(sx1 + 2, sy1 - 22, 8, 13, 0, 0, TAU); C.stroke();
  C.fillStyle = '#5aa04a'; for (let i = 0; i < 6; i++) { const t = i / 5; ell(sx0 + (sx1 - sx0) * t, sy0 + (sy1 - sy0) * t - 44, 9, 5); }
}
export function drawBramble2(sx, sy, v) {
  C.fillStyle = 'rgba(15,35,20,.25)'; ell(sx, sy + 2, 40, 13);
  const cols = ['#3f6a2a', '#4f7f34', '#2f5420']; for (let i = 0; i < 6; i++) { C.fillStyle = cols[(i + v) % 3]; circ(sx - 22 + i * 9, sy - 18 - ((i * 7 + v * 3) % 14), 16); }
  C.strokeStyle = '#7a5a3a'; C.lineWidth = 2; for (let i = 0; i < 6; i++) { C.beginPath(); C.moveTo(sx - 26 + i * 10, sy - 30); C.lineTo(sx - 22 + i * 10, sy - 38); C.stroke(); }
  C.fillStyle = '#d6453a'; circ(sx - 12, sy - 26, 2.5); circ(sx + 10, sy - 34, 2.5); circ(sx + 2, sy - 18, 2.5);
}
export function drawFountain(sx, sy, t) {
  C.fillStyle = 'rgba(15,35,20,.2)'; ell(sx, sy + 8, 92, 40); C.fillStyle = '#cfc6b0'; ell(sx, sy, 86, 42); C.fillStyle = '#e6dfcc'; ell(sx, sy - 8, 86, 40); C.fillStyle = '#6cc3e6'; ell(sx, sy - 8, 72, 32); C.fillStyle = 'rgba(255,255,255,.35)'; ell(sx - 18, sy - 14, 26, 8);
  C.fillStyle = '#e6dfcc'; rr(sx - 9, sy - 62, 18, 56, 5); C.fillStyle = '#cfc6b0'; ell(sx, sy - 62, 22, 8);
  C.strokeStyle = 'rgba(180,230,252,.9)'; C.lineWidth = 4; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * .4, ex = sx + Math.cos(a) * 54, ey = sy - 8 + Math.sin(a) * 22; C.beginPath(); C.moveTo(sx, sy - 66); C.quadraticCurveTo((sx + ex) / 2, sy - 108, ex, ey); C.stroke(); }
}

/* ---------------- story objects ---------------- */
const WHO_GLOW = { kid: '190,160,255', dad: '140,190,255', mom: '255,200,120' };
function memIcon(ic, sx, sy, p) {
  C.save(); C.translate(sx, sy - 8);
  switch (ic) {
    case 'chalk': C.strokeStyle = '#f4f0e8'; C.lineWidth = 1.4; for (const [x, y] of [[-6, 6], [-6, -2], [-12, -10], [0, -10], [-6, -18]]) C.strokeRect(x, y, 10, 8); break;
    case 'paper': C.rotate(-.2); C.fillStyle = '#f4ecd8'; C.fillRect(-7, -12, 14, 20); C.fillStyle = 'rgba(80,60,40,.6)'; C.fillRect(-5, -8, 9, 1); break;
    case 'leaf': C.rotate(.5); C.fillStyle = '#e8a04a'; C.beginPath(); C.ellipse(0, -2, 6, 11, 0, 0, TAU); C.fill(); C.strokeStyle = '#a8642a'; C.lineWidth = 1; C.beginPath(); C.moveTo(0, 9); C.lineTo(0, -12); C.stroke(); break;
    case 'badge': C.fillStyle = '#e8eef4'; rr(-7, -12, 14, 19, 2); C.fillStyle = '#4a7ab0'; C.fillRect(-7, -12, 14, 5); C.fillStyle = '#c8a888'; circ(0, -1, 3.4); C.fillStyle = 'rgba(190,230,255,.5)'; poly([-12, 10, -9, -18, 6, -20, 12, 6]); break;
    case 'thermos': C.fillStyle = '#c8503a'; rr(-5, -16, 10, 24, 3); C.fillStyle = '#d8dce0'; rr(-5, -18, 10, 6, 2); C.fillStyle = 'rgba(255,255,255,.3)'; C.fillRect(-3, -10, 2, 14); break;
    case 'sled': C.strokeStyle = '#c0483a'; C.lineWidth = 3; C.lineCap = 'round'; C.beginPath(); C.moveTo(-12, 4); C.quadraticCurveTo(-16, -4, -10, -6); C.moveTo(-12, 4); C.lineTo(12, 4); C.stroke(); C.fillStyle = '#b8864a'; C.fillRect(-9, -2, 20, 4); break;
    case 'key': C.strokeStyle = '#e8c040'; C.lineWidth = 2.6; C.beginPath(); C.arc(-5, -4, 4.5, 0, TAU); C.moveTo(-.5, -4); C.lineTo(11, -4); C.moveTo(7, -4); C.lineTo(7, 0); C.moveTo(10, -4); C.lineTo(10, -1); C.stroke(); C.strokeStyle = '#d6453a'; C.lineWidth = 1.2; C.beginPath(); C.moveTo(-9, -6); C.quadraticCurveTo(-18, -2, -12, 8); C.stroke(); break;
    case 'calendar': C.fillStyle = '#f4f0e8'; rr(-10, -14, 20, 20, 2); C.fillStyle = '#d6453a'; C.fillRect(-10, -14, 20, 5); C.fillStyle = 'rgba(60,60,80,.7)'; for (let i = 0; i < 9; i++) C.fillRect(-8 + (i % 3) * 6, -7 + ((i / 3) | 0) * 4.4, 4.4, 3); break;
    case 'helmet': C.fillStyle = '#3a7ab8'; C.beginPath(); C.ellipse(0, -2, 11, 9, 0, Math.PI, TAU); C.fill(); C.fillStyle = '#2a5a8a'; C.fillRect(-11, -3, 22, 3); C.fillStyle = 'rgba(200,180,140,.5)'; ell(-3, -7, 5, 2); break;
    case 'drawing': C.rotate(-.1); C.fillStyle = '#fbf6e8'; C.fillRect(-11, -14, 22, 18); C.strokeStyle = '#e8742a'; C.lineWidth = 1.4; for (const [x, h] of [[-6, 9], [-1, 7], [4, 5]]) { C.beginPath(); C.moveTo(x, 1); C.lineTo(x, 1 - h); C.stroke(); C.beginPath(); C.arc(x, -h - 1, 1.6, 0, TAU); C.stroke(); } C.fillStyle = '#b0765c'; ell(8, 0, 2.4, 1.4); break;
    case 'phone': C.rotate(.5); C.fillStyle = '#1a1c22'; rr(-5, -12, 10, 17, 2); C.fillStyle = p > .5 ? '#a6d4ff' : '#4a6a8a'; rr(-4, -11, 8, 13, 1.5); break;
    default: C.fillStyle = '#f0d070'; star(0, 0, 8); C.fillStyle = '#fff6c8'; star(0, 0, 4);
  }
  C.restore();
}
export function drawMemory(m, sx, sy, t) {
  const g = WHO_GLOW[m.who], p = .5 + .5 * Math.sin(t * 2.5 + sx);
  C.fillStyle = `rgba(${g},${.16 + .14 * p})`; ell(sx, sy - 6, 34 + p * 4, 15 + p * 2); C.fillStyle = `rgba(${g},${.35 + .3 * p})`; star(sx + 12, sy - 34 - p * 4, 3.4);
  C.fillStyle = 'rgba(12,24,16,.25)'; ell(sx, sy, 12, 4);
  switch (m.id) {
    case 'kid1': C.fillStyle = '#f0d070'; star(sx, sy - 8, 8); C.fillStyle = '#fff6c8'; star(sx, sy - 8, 4); break;
    case 'dad1': C.save(); C.translate(sx, sy - 4); C.rotate(.5); C.fillStyle = '#1a1c22'; rr(-5, -9, 10, 17, 2); C.fillStyle = p > .5 ? '#a6d4ff' : '#4a6a8a'; rr(-4, -8, 8, 13, 1.5); C.restore(); break;
    case 'mom1': C.save(); C.translate(sx, sy - 10); C.rotate(-.2); C.fillStyle = '#f4ecd8'; C.fillRect(-7, -10, 14, 20); C.fillStyle = 'rgba(80,60,40,.6)'; for (let i = 0; i < 6; i++) C.fillRect(-5, -7 + i * 3, 9 - (i % 3) * 2, .9); C.restore(); break;
    case 'kid2': C.strokeStyle = '#3a3a40'; C.lineWidth = 3; C.beginPath(); C.ellipse(sx, sy - 7, 6, 7, 0, 0, TAU); C.stroke(); C.fillStyle = '#c0c4c8'; circ(sx, sy - 7, 2); break;
    case 'dad2': C.strokeStyle = '#5e4632'; C.lineWidth = 3; C.beginPath(); C.moveTo(sx - 22, sy); C.lineTo(sx - 22, sy - 30); C.moveTo(sx + 22, sy); C.lineTo(sx + 22, sy - 30); C.stroke(); C.strokeStyle = '#c8b48a'; C.lineWidth = 1; C.beginPath(); C.moveTo(sx - 22, sy - 28); C.quadraticCurveTo(sx, sy - 6, sx + 22, sy - 28); C.stroke(); C.fillStyle = '#d6453a'; C.beginPath(); C.moveTo(sx - 18, sy - 25); C.quadraticCurveTo(sx, sy - 4, sx + 18, sy - 25); C.quadraticCurveTo(sx, sy - 12, sx - 18, sy - 25); C.fill(); C.fillStyle = 'rgba(255,255,255,.4)'; C.fillRect(sx - 8, sy - 14, 16, 1.5); break;
    case 'mom2': C.save(); C.translate(sx - 4, sy - 4); C.rotate(-.12); C.fillStyle = '#7a5032'; C.fillRect(-11, -24, 22, 18); C.fillStyle = '#9cc4e8'; C.fillRect(-8, -21, 16, 12); C.fillStyle = '#5a8a4a'; poly([-8, -9, -2, -16, 3, -11, 8, -15, 8, -9]); C.restore(); C.save(); C.translate(sx + 12, sy - 2); C.rotate(.6); C.fillStyle = '#8a5a32'; C.fillRect(-1, -2, 2, 10); C.fillStyle = '#6a6e72'; C.fillRect(-4, -4, 8, 3); C.restore(); break;
    default: memIcon(m.ic, sx, sy, p);
  }
}
export function drawLantern(l, sx, sy, t) {
  if (l.lit) { const p = .5 + .5 * Math.sin(t * 6 + sx); const gg = C.createRadialGradient(sx, sy - 40, 4, sx, sy - 40, 120); gg.addColorStop(0, `rgba(255,210,120,${.45 + .1 * p})`); gg.addColorStop(1, 'rgba(255,210,120,0)'); C.fillStyle = gg; ell(sx, sy - 20, 130, 80); }
  C.fillStyle = 'rgba(12,24,16,.3)'; ell(sx, sy, 12, 4); C.fillStyle = '#3a3430'; C.fillRect(sx - 2.5, sy - 46, 5, 46); C.fillRect(sx - 9, sy - 2, 18, 3);
  C.fillStyle = '#2a2622'; rr(sx - 9, sy - 66, 18, 22, 3); C.fillStyle = l.lit ? '#ffd27a' : '#4a4652'; rr(sx - 6.5, sy - 63, 13, 16, 2);
  if (l.lit) { C.fillStyle = '#fff0c0'; flame(sx, sy - 50, 3, 10); } else { C.fillStyle = `rgba(255,230,160,${.25 + .25 * Math.sin(t * 3)})`; star(sx, sy - 80, 4); }
  C.fillStyle = '#2a2622'; poly([sx - 11, sy - 66, sx + 11, sy - 66, sx, sy - 76]);
}
export function drawTrap(kind, sx, sy, t) {
  if (kind === 'jelly') { C.fillStyle = 'rgba(150,220,120,.32)'; ell(sx, sy - 38, 30 + Math.sin(t * 3) * 1.5, 44); C.strokeStyle = 'rgba(220,255,200,.6)'; C.lineWidth = 2; C.beginPath(); C.ellipse(sx, sy - 38, 30, 44, 0, 0, TAU); C.stroke(); C.fillStyle = 'rgba(255,255,255,.5)'; ell(sx - 12, sy - 60, 6, 10); }
  else if (kind === 'box') { C.fillStyle = 'rgba(248,240,220,.5)'; rr(sx - 30, sy - 84, 60, 86, 5); C.strokeStyle = '#b8a070'; C.lineWidth = 2.5; C.strokeRect(sx - 30, sy - 84, 60, 86); C.fillStyle = '#d6453a'; C.fillRect(sx - 30, sy - 84, 60, 12); C.fillStyle = 'rgba(120,100,70,.5)'; for (let i = 1; i < 3; i++) { C.fillRect(sx - 30 + i * 20, sy - 72, 1.2, 74); C.fillRect(sx - 30, sy - 72 + i * 25, 60, 1.2); } }
  else if (kind === 'ice') { C.fillStyle = 'rgba(190,230,255,.45)'; poly([sx - 30, sy + 4, sx - 34, sy - 60, sx - 10, sy - 92, sx + 22, sy - 86, sx + 34, sy - 40, sx + 28, sy + 4]); C.strokeStyle = 'rgba(255,255,255,.8)'; C.lineWidth = 2; C.beginPath(); C.moveTo(sx - 20, sy - 70); C.lineTo(sx - 6, sy - 40); C.moveTo(sx + 12, sy - 76); C.lineTo(sx + 20, sy - 50); C.stroke(); }
  else if (kind === 'sand') { C.fillStyle = '#c89a58'; ell(sx, sy - 2, 40, 18); C.fillStyle = '#a87a40'; ell(sx, sy - 2, 28 + Math.sin(t * 3) * 2, 12); C.fillStyle = '#d8b070'; ell(sx, sy - 14, 22, 12); ell(sx, sy - 6, 26, 11); }
  else if (kind === 'mute') { C.fillStyle = 'rgba(150,160,180,.42)'; ell(sx, sy - 40, 32 + Math.sin(t * 2) * 1.5, 48); C.strokeStyle = 'rgba(220,226,240,.7)'; C.lineWidth = 2; C.beginPath(); C.ellipse(sx, sy - 40, 32, 48, 0, 0, TAU); C.stroke(); C.fillStyle = '#eef0f6'; poly([sx - 9, sy - 96, sx - 3, sy - 96, sx + 4, sy - 102, sx + 4, sy - 84, sx - 3, sy - 90, sx - 9, sy - 90]); C.strokeStyle = '#d6453a'; C.lineWidth = 2.5; C.beginPath(); C.moveTo(sx - 11, sy - 103); C.lineTo(sx + 9, sy - 83); C.stroke(); }
  else { C.strokeStyle = '#4a3624'; C.lineCap = 'round'; for (let i = 0; i < 5; i++) { C.lineWidth = 5 - i * .6; C.beginPath(); C.moveTo(sx - 18 + i * 9, sy + 4); C.quadraticCurveTo(sx - 10 + i * 5, sy - 18 - i * 4 + Math.sin(t * 2 + i) * 2, sx - 2 + (i % 2 ? 8 : -8), sy - 30 - i * 3); C.stroke(); } C.fillStyle = '#5a7a3a'; ell(sx - 8, sy - 26, 3, 1.6); ell(sx + 9, sy - 34, 3, 1.6); }
}
