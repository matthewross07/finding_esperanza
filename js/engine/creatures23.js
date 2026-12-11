// The creatures of the Snowy Mountains and the City. Each one borrows a way of moving from the
// wood (charge, dive, armoured shell) or uses the new one, 'lob': it keeps its distance and throws.
// Builders add meshes to `pose` and return the parts that actors3d.js animates.

export const SPECIES23 = {
  icebat:     { name: 'Ice Bat',       tip: 'Ice Bat. It circles high, then dives at you. After a dive it flops on the snow, dizzy. That is your moment.' },
  yeti:       { name: 'Grumbly Yeti',  tip: 'Grumbly Yeti. It stamps, then barrels forward in a straight line. Roll sideways, then hit its back.' },
  snowroller: { name: 'Snow Roller',   tip: 'Snow Roller. Its icicle nose shrugs off hits from the front. A third-swing finisher knocks it over.' },
  snowman:    { name: 'Grumpy Snowman', tip: 'Grumpy Snowman. It stays back and lobs snowballs. Watch for the ring on the ground, then close in.' },
  pigeon:     { name: 'Pushy Pigeon',  tip: 'Pushy Pigeon. It flutters round, then swoops. After a swoop it waddles about, open to a hit.' },
  scooter:    { name: 'Rush Hour',     tip: 'Rush Hour. Always late. It rings its bell, then zooms straight at you. Step aside.' },
  buzzer:     { name: 'Buzz Bug',      tip: 'Buzz Bug. Its glass back shrugs off hits from the front. A third-swing finisher flips it.' },
  popup:      { name: 'Pop-Up',        tip: 'Pop-Up. It springs up and throws notifications. Dodge the ring, then close it for good.' }
};

export const PAL23 = {
  icebat:     { body: 0x8fc4e8, belly: 0xdff2ff, dark: 0x4a6a9a, eye: 0xb8f4ff },
  yeti:       { body: 0xbccde4, belly: 0x4a6aa4, dark: 0x22304e, eye: 0xffd060 },
  snowroller: { body: 0xd6e2f0, belly: 0x9cb2d0, dark: 0x262c38, eye: 0xff9a3a },
  snowman:    { body: 0xe4ecf6, belly: 0xb8c8de, dark: 0x22222c, eye: 0x1c1c24 },
  pigeon:     { body: 0x9aa0b4, belly: 0xc8ccd8, dark: 0x5a6074, eye: 0xff9a3a },
  scooter:    { body: 0x8a8a9a, belly: 0xd8d4cc, dark: 0x3a3a48, eye: 0xffe070 },
  buzzer:     { body: 0x2c2e38, belly: 0x4a4e5c, dark: 0x16181e, eye: 0x7af0ff },
  popup:      { body: 0xf0f2f6, belly: 0x4a8ae8, dark: 0x2c3a5a, eye: 0xff4a4a }
};

export function buildSpecies23(THREE, K, e, pose, M) {
  const { flat, lit, m, G, ico, box, cone, cyl } = K;
  const { bodyM, bellyM, darkM, eyeM, goldM, tr, P } = M;
  const parts = {};
  const t = e.type;
  const wingShape = (sd, pts, mat) => {
    const shp = new THREE.Shape();
    pts.forEach(([x, z], i) => (i ? shp.lineTo(x * sd, z) : shp.moveTo(x * sd, z)));
    const geo = new THREE.ShapeGeometry(shp);
    geo.rotateX(Math.PI / 2);
    return m(geo, mat);
  };
  let glintY = 0.9, glintZ = 0.5, height = 1.1;

  if (t === 'icebat' || t === 'pigeon') {
    const bat = t === 'icebat';
    const fly = G(0, 1.2, 0);
    pose.add(fly);
    parts.fly = fly;
    const torso = m(ico(bat ? 0.22 : 0.25, 1), bodyM);
    torso.scale.set(0.9, bat ? 0.95 : 0.85, bat ? 1.0 : 1.35);
    const chest = m(ico(0.16, 0), bellyM, 0, -0.06, 0.1);
    fly.add(torso, chest);
    const head = G(0, bat ? 0.18 : 0.16, bat ? 0.18 : 0.28);
    head.add(m(ico(bat ? 0.17 : 0.15, 1), bat ? bodyM : darkM));
    if (bat) {
      for (const x of [-1, 1]) {
        const ear = m(cone(0.08, 0.26, 4), bodyM, x * 0.1, 0.2, -0.02);
        ear.rotation.z = x * -0.35;
        head.add(ear, m(new THREE.SphereGeometry(0.045, 6, 5), eyeM, x * 0.075, 0.03, 0.13));
        const fang = m(cone(0.022, 0.08, 4), flat(0xffffff), x * 0.04, -0.09, 0.13);
        fang.rotation.x = Math.PI;
        head.add(fang);
      }
      // Frost on the brow, and a little icicle beard.
      for (let i = 0; i < 3; i++) { const ic = m(cone(0.02, 0.09, 4), flat(0xe8f8ff), -0.05 + i * 0.05, -0.15, 0.08); ic.rotation.x = Math.PI; head.add(ic); }
    } else {
      // A shimmer of green and purple at the neck, an orange eye, a stubby beak.
      const neck = m(ico(0.15, 0), tr(flat(0x5aa888, { em: 0x3a6a8a, ei: 0.25 })), 0, -0.12, -0.06);
      neck.scale.set(1.1, 0.8, 1);
      head.add(neck);
      for (const x of [-0.09, 0.09]) head.add(m(new THREE.SphereGeometry(0.04, 6, 5), eyeM, x, 0.03, 0.09));
      const beak = m(cone(0.04, 0.12, 4), flat(0x3a3440), 0, -0.02, 0.17);
      beak.rotation.x = Math.PI / 2;
      head.add(beak, m(ico(0.03, 0), flat(0xf0e8e0), 0, 0.02, 0.12));
    }
    fly.add(head);
    parts.head = head;
    const wingA = tr(flat(bat ? 0x6aa4d8 : P.dark, { double: true }));
    const wingB = tr(flat(bat ? 0xbfe6ff : P.body, { double: true, alpha: bat ? 0.85 : undefined }));
    parts.wings = [-1, 1].map(sd => {
      const sh = G(sd * 0.14, 0.06, 0.02);
      if (bat) {
        sh.add(wingShape(sd, [[0, -0.12], [0.36, -0.22], [0.46, 0.0], [0.3, 0.06], [0, 0.14]], wingB));
        const tipG = G(sd * 0.42, 0, 0);
        tipG.add(wingShape(sd, [[0, -0.2], [0.4, -0.1], [0.28, 0.0], [0.34, 0.1], [0.16, 0.06], [0, 0.1]], wingA));
        sh.add(tipG);
        fly.add(sh);
        return { sh, elbow: tipG, sd };
      }
      sh.add(wingShape(sd, [[0, -0.2], [0.42, -0.22], [0.48, 0.04], [0.34, 0.18], [0, 0.18]], wingB));
      sh.add(wingShape(sd, [[0.12, -0.06], [0.36, -0.08], [0.36, -0.02], [0.12, 0.0]], tr(flat(0x3a3e4e, { double: true }))));
      const tipG = G(sd * 0.42, 0, 0);
      tipG.add(wingShape(sd, [[0, -0.22], [0.38, -0.12], [0.36, 0.06], [0, 0.12]], wingA));
      sh.add(tipG);
      fly.add(sh);
      return { sh, elbow: tipG, sd };
    });
    if (!bat) {
      const tail = m(cone(0.16, 0.3, 4), darkM, 0, 0.02, -0.4);
      tail.rotation.x = -Math.PI / 2;
      tail.scale.set(1.2, 1, 0.2);
      fly.add(tail);
      for (const x of [-0.06, 0.06]) fly.add(m(box(0.03, 0.12, 0.03), flat(0xe88a9a), x, -0.22, 0));
    }
    if (e.elite) {
      const crown = G(0, 0.17, 0);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; crown.add(m(cone(0.035, 0.12, 4), bat ? flat(0xd8f4ff, { em: 0x6ac8ff, ei: 0.6 }) : goldM, Math.cos(a) * 0.1, 0.06, Math.sin(a) * 0.1)); }
      head.add(crown);
    }
    glintY = 1.4; glintZ = 0.5; height = 1.6;
  } else if (t === 'yeti' || t === 'scooter') {
    if (t === 'yeti') {
      // GRUMBLY YETI: a hill of white fur, a blue face, little horns, arms that drag.
      const furM = bodyM;
      const mass = m(ico(0.48, 1), furM, 0, 0.72, -0.04);
      mass.scale.set(1.0, 1.02, 0.9);
      pose.add(mass);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2, y = 0.5 + (i % 3) * 0.2;
        const tuft = m(cone(0.09, 0.22, 4), furM, Math.cos(a) * 0.46, y, Math.sin(a) * 0.42 - 0.04);
        tuft.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2);
        pose.add(tuft);
      }
      const head = G(0, 1.12, 0.12);
      head.add(m(ico(0.3, 1), furM));
      const face = m(box(0.34, 0.26, 0.1), bellyM, 0, -0.03, 0.24);
      head.add(face);
      for (const x of [-1, 1]) {
        head.add(m(new THREE.SphereGeometry(0.045, 6, 5), eyeM, x * 0.08, 0.03, 0.3));
        const brow = m(box(0.12, 0.035, 0.04), darkM, x * 0.08, 0.09, 0.3);
        brow.rotation.z = x * 0.4;
        head.add(brow);
        const horn = m(cone(0.05, e.elite ? 0.3 : 0.18, 5), flat(0xe8dcc0), x * 0.2, 0.26, 0);
        horn.rotation.z = x * -0.4;
        head.add(horn);
      }
      head.add(m(box(0.16, 0.04, 0.03), darkM, 0, -0.1, 0.3));
      for (const x of [-0.04, 0.04]) { const tooth = m(cone(0.022, 0.06, 4), flat(0xffffff), x, -0.08, 0.31); tooth.rotation.x = Math.PI; head.add(tooth); }
      pose.add(head);
      parts.head = head;
      // Two legs, two long arms; all four swing like the boar's legs.
      parts.legs = [[0.22, 0.0, 0.34, 0.5], [-0.22, 0.0, 0.34, 0.5], [0.46, 0.0, 0.96, 0.9], [-0.46, 0.0, 0.96, 0.9]].map(([x, z, y, len]) => {
        const hip = G(x, y, z);
        hip.add(m(box(0.2, len, 0.2), furM, 0, -len / 2, 0));
        hip.add(m(box(0.22, 0.1, 0.24), bellyM, 0, -len, 0.02));
        pose.add(hip);
        return hip;
      });
      if (e.elite) { const sc = m(new THREE.TorusGeometry(0.34, 0.07, 5, 10), flat(0xd8484a), 0, 0.96, 0.08); sc.rotation.x = Math.PI / 2; pose.add(sc); }
      glintY = 1.3; glintZ = 0.5; height = 1.55;
    } else {
      // RUSH HOUR: a racoon in a scarf on a kick scooter, coffee in one paw, always late.
      const deck = m(box(0.22, 0.05, 0.8), darkM, 0, 0.14, 0);
      pose.add(deck);
      const post = m(cyl(0.025, 0.025, 0.8, 5), flat(0xc0c4cc), 0, 0.52, 0.38);
      post.rotation.x = -0.15;
      const bar = m(cyl(0.022, 0.022, 0.4, 5), flat(0xc0c4cc), 0, 0.9, 0.44);
      bar.rotation.z = Math.PI / 2;
      const bell = m(new THREE.SphereGeometry(0.04, 6, 4), goldM, 0.12, 0.93, 0.44);
      pose.add(post, bar, bell);
      const rider = G(0, 0.18, -0.05);
      const torso = m(ico(0.2, 1), bodyM, 0, 0.32, 0);
      torso.scale.set(1, 1.2, 0.9);
      const scarf = m(cyl(0.16, 0.18, 0.08, 7), tr(flat(e.elite ? 0xf2b632 : 0xd8484a)), 0, 0.52, 0.02);
      const head = G(0, 0.68, 0.06);
      head.add(m(ico(0.16, 1), bodyM));
      const mask = m(box(0.26, 0.07, 0.06), darkM, 0, 0.02, 0.13);
      head.add(mask, m(box(0.08, 0.06, 0.08), bellyM, 0, -0.05, 0.16));
      for (const x of [-1, 1]) {
        head.add(m(new THREE.SphereGeometry(0.03, 6, 5), eyeM, x * 0.06, 0.03, 0.16));
        const ear = m(cone(0.05, 0.1, 4), darkM, x * 0.1, 0.15, 0);
        head.add(ear);
      }
      const cup = m(cyl(0.04, 0.03, 0.1, 6), flat(0xf2ece0), 0.2, 0.42, 0.22);
      const lid = m(cyl(0.042, 0.042, 0.02, 6), flat(0x3a2a20), 0.2, 0.48, 0.22);
      const tail = G(0, 0.25, -0.2);
      for (let i = 0; i < 4; i++) tail.add(m(ico(0.07 - i * 0.008, 0), i % 2 ? darkM : bodyM, 0, i * 0.05, -i * 0.08));
      rider.add(torso, scarf, head, cup, lid, tail);
      pose.add(rider);
      parts.head = head;
      // The wheels stand in for legs, and spin instead of swinging.
      parts.legs = [0.32, -0.32].map(z => {
        const w = G(0, 0.09, z);
        const tyre = m(cyl(0.09, 0.09, 0.06, 8), flat(0x1c1c22), 0, 0, 0);
        tyre.rotation.z = Math.PI / 2;
        w.add(tyre, m(box(0.065, 0.03, 0.03), flat(0xc0c4cc), 0, 0.06, 0));
        pose.add(w);
        return w;
      });
      parts.spin = true;
      glintY = 1.0; glintZ = 0.5; height = 1.2;
    }
  } else if (t === 'snowroller' || t === 'buzzer') {
    const tip = G(0, 0.3, 0);
    pose.add(tip);
    parts.tip = tip;
    if (t === 'snowroller') {
      // SNOW ROLLER: a snowball with a scowl, an icicle nose, and stick legs.
      const ball = m(ico(0.42, 1), bodyM, 0, 0.12, -0.05);
      tip.add(ball);
      for (let i = 0; i < 5; i++) { const lump = m(ico(0.12, 0), bellyM, Math.cos(i * 1.3) * 0.34, 0.2 + (i % 2) * 0.14, Math.sin(i * 1.3) * 0.3 - 0.1); lump.scale.y = 0.6; tip.add(lump); }
      const nose = m(cone(0.12, e.elite ? 0.6 : 0.45, 6), tr(flat(0xbfe8ff, { em: 0x6ac8ff, ei: 0.25 })), 0, 0.12, 0.6);
      nose.rotation.x = Math.PI / 2;
      tip.add(nose);
      for (const x of [-1, 1]) {
        tip.add(m(ico(0.05, 0), darkM, x * 0.13, 0.28, 0.33));
        const brow = m(box(0.14, 0.04, 0.04), darkM, x * 0.13, 0.37, 0.33);
        brow.rotation.z = x * 0.45;
        tip.add(brow);
      }
      if (e.elite) for (let i = 0; i < 3; i++) tip.add(m(cone(0.05, 0.22, 4), flat(0xd8f4ff), -0.15 + i * 0.15, 0.58, -0.05));
      parts.legs = [];
      for (const z of [0.22, -0.22]) for (const sd of [-1, 1]) {
        const hip = G(sd * 0.3, -0.06, z);
        const stick = m(box(0.26, 0.035, 0.035), flat(0x5a3a24), sd * 0.1, -0.1, 0);
        stick.rotation.z = sd * -0.7;
        hip.add(stick);
        tip.add(hip);
        parts.legs.push({ hip, sd });
      }
      glintY = 0.9; glintZ = 0.9; height = 1.05;
    } else {
      // BUZZ BUG: a phone that grew legs. The glass on its back lights up; a red badge blinks.
      const shell = m(box(0.48, 0.12, 0.78), darkM, 0, 0.02, 0);
      const caseRim = m(box(0.52, 0.1, 0.82), bodyM, 0, -0.01, 0);
      const screen = m(box(0.4, 0.02, 0.66), tr(flat(0x3a5a8a, { em: 0x7af0ff, ei: 0.5 })), 0, 0.09, 0);
      const badge = m(cyl(0.07, 0.07, 0.03, 10), lit(0xff4a4a), 0.17, 0.11, 0.3);
      const lens = m(cyl(0.05, 0.05, 0.03, 8), lit(0x9aa4b8), -0.14, 0.11, -0.28);
      tip.add(caseRim, shell, screen, badge, lens);
      parts.badge = badge;
      for (const x of [-1, 1]) {
        tip.add(m(new THREE.SphereGeometry(0.04, 6, 5), eyeM, x * 0.12, 0.05, 0.42));
        const ant = m(cyl(0.01, 0.01, 0.26, 4), bellyM, x * 0.08, 0.18, 0.42);
        ant.rotation.x = 0.6;
        tip.add(ant);
      }
      parts.legs = [];
      for (const z of [0.24, 0, -0.24]) for (const sd of [-1, 1]) {
        const hip = G(sd * 0.27, -0.03, z);
        const seg = m(box(0.24, 0.03, 0.03), bellyM, sd * 0.1, -0.06, 0);
        seg.rotation.z = sd * -0.6;
        hip.add(seg);
        tip.add(hip);
        parts.legs.push({ hip, sd });
      }
      if (e.elite) { const crown = m(cyl(0.14, 0.12, 0.08, 6), goldM, 0, 0.16, 0); tip.add(crown); }
      glintY = 0.7; glintZ = 0.6; height = 0.8;
    }
  } else if (t === 'snowman') {
    // GRUMPY SNOWMAN: three snowballs, a stick arm cocked to throw, a hat pulled down low.
    pose.add(m(ico(0.38, 1), bodyM, 0, 0.36, 0));
    pose.add(m(ico(0.28, 1), bodyM, 0, 0.84, 0));
    const head = G(0, 1.22, 0);
    head.add(m(ico(0.21, 1), bodyM));
    for (const x of [-1, 1]) {
      head.add(m(ico(0.035, 0), darkM, x * 0.07, 0.05, 0.19));
      const brow = m(box(0.09, 0.025, 0.03), darkM, x * 0.07, 0.11, 0.18);
      brow.rotation.z = x * 0.45;
      head.add(brow);
    }
    const nose = m(cone(0.04, 0.2, 5), flat(0xf08a2a), 0, 0, 0.28);
    nose.rotation.x = Math.PI / 2;
    head.add(nose);
    for (let i = 0; i < 4; i++) head.add(m(ico(0.018, 0), darkM, -0.06 + i * 0.04, -0.09 + Math.abs(i - 1.5) * 0.015, 0.19));
    const hat = G(0, 0.2, 0);
    hat.add(m(cyl(0.2, 0.2, 0.03, 8), darkM), m(cyl(0.13, 0.13, 0.22, 8), darkM, 0, 0.12, 0));
    hat.add(m(cyl(0.135, 0.135, 0.04, 8), e.elite ? goldM : tr(flat(0xd8484a)), 0, 0.04, 0));
    hat.rotation.z = 0.15;
    head.add(hat);
    pose.add(head);
    parts.head = head;
    for (let i = 0; i < 3; i++) pose.add(m(ico(0.03, 0), darkM, 0, 0.7 + i * 0.12, 0.27 - Math.abs(i - 1) * 0.02));
    const scarf = m(cyl(0.22, 0.24, 0.09, 8), tr(flat(0xd8484a)), 0, 1.04, 0);
    const tail = m(box(0.08, 0.3, 0.03), tr(flat(0xd8484a)), 0.12, 0.9, 0.2);
    tail.rotation.z = 0.3;
    pose.add(scarf, tail);
    const armL = m(box(0.36, 0.03, 0.03), flat(0x5a3a24), -0.38, 0.9, 0);
    armL.rotation.z = 0.4;
    pose.add(armL);
    const arm = G(0.24, 0.92, 0);
    arm.add(m(box(0.38, 0.03, 0.03), flat(0x5a3a24), 0.18, 0, 0));
    const ball = m(ico(0.08, 1), bellyM, 0.38, 0.03, 0);
    arm.add(ball);
    pose.add(arm);
    parts.arm = arm;
    parts.ball = ball;
    glintY = 1.6; glintZ = 0.3; height = 1.6;
  } else if (t === 'popup') {
    // POP-UP: a box on a spring with a window for a face, an X it never lets you press.
    pose.add(m(box(0.5, 0.36, 0.5), darkM, 0, 0.18, 0));
    pose.add(m(box(0.54, 0.05, 0.54), tr(flat(e.elite ? 0xf2b632 : 0xff7a4a)), 0, 0.37, 0));
    const spring = G(0, 0.38, 0);
    const coils = [];
    for (let i = 0; i < 5; i++) { const c = m(new THREE.TorusGeometry(0.1, 0.02, 4, 10), flat(0xc0c4cc), 0, i * 0.08, 0); c.rotation.x = Math.PI / 2; spring.add(c); coils.push(c); }
    pose.add(spring);
    const head = G(0, 0.85, 0);
    const win = m(box(0.62, 0.46, 0.08), bodyM, 0, 0, 0);
    const bar = m(box(0.62, 0.09, 0.09), bellyM, 0, 0.19, 0);
    const xBtn = m(box(0.07, 0.07, 0.02), lit(0xff4a4a), 0.25, 0.19, 0.05);
    head.add(win, bar, xBtn);
    for (const x of [-1, 1]) head.add(m(new THREE.SphereGeometry(0.05, 6, 5), lit(0x1c1c24), x * 0.12, -0.02, 0.05));
    const mouth = m(box(0.22, 0.04, 0.02), lit(0x1c1c24), 0, -0.12, 0.05);
    head.add(mouth);
    const bang = m(box(0.05, 0.14, 0.02), eyeM, 0, 0.46, 0);
    const dot = m(box(0.05, 0.05, 0.02), eyeM, 0, 0.34, 0);
    head.add(bang, dot);
    pose.add(head);
    parts.head = head;
    parts.spring = spring;
    parts.coils = coils;
    glintY = 1.4; glintZ = 0.3; height = 1.45;
  }
  return { parts, glintY, glintZ, height };
}
