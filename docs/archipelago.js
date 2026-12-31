import * as T from './vendor/three.module.min.js';

// Seats stay in the central café. These six grounded plinths occupy the outer islands.
export const islandBlocks = [
  [-32.6, -3.55, 2.24], [-35.25, 2.35, 1.53], [-27.6, 3.3, 1.34],
  [32.4, -3.5, 2.03], [34.7, 2.24, 1.33], [28, 3.6, 1.05],
];

const PI = Math.PI, TAU = 2 * PI, { sin, cos } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);
const Y = V(0, 1, 0), Z = V(0, 0, 1);
const rgb = c => new T.Color(c);
const spin = (axis, angle) => new T.Quaternion().setFromAxisAngle(axis, angle);
const face = (a, b) => new T.Quaternion().setFromUnitVectors(a, b);
const polar = (p, a, r, h = 0) => V(p.x + r * cos(a), p.y + h, p.z + r * sin(a));
const up = (p, h) => V(p.x, p.y + h, p.z);
const gold = 0xe3a85b, brass = 0xb27139, light = 0xffdf91, ink = 0x19203e;
const jade = 0x245561, bay = 0x143344, copper = 0x8f492f;

// Tileable scratches and mineral flecks, and a soft falloff shared by all
// contact shadows and lantern pools. Identical on every visitor's screen.
function texture(sample, n = 128) {
  const bytes = new Uint8ClampedArray(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [v, a = 255] = sample((i + .5) / n, (j + .5) / n);
    bytes.set([v, v, v, a], 4 * (j * n + i));
  }
  const tex = new T.DataTexture(new Uint8Array(bytes.buffer), n, n);
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = tex.needsUpdate = true;
  return tex;
}

function palette(random) {
  const falloff = texture((u, v) => [255, 255 * Math.max(0, 1 - 4 * ((u - .5) ** 2 + (v - .5) ** 2)) ** 2.7]);
  const grain = texture((u, v) => {
    const s = u * 44 + sin(TAU * v) * .43 + sin(u * TAU * 5 + v * TAU) * .18;
    return [214 + 12 * sin(s * TAU) + 20 * sin(.25 * s * TAU) - 68 * random() ** 12];
  });
  const stone = texture((u, v) => [217 + 16 * sin(45 * u + 3 * cos(30 * v)) + random() * 32 - 84 * random() ** 9]);
  stone.repeat.set(5, 5);
  const lit = opts => new T.MeshLambertMaterial(opts);
  const unlit = opts => new T.MeshBasicMaterial({ toneMapped: false, ...opts });
  return {
    rock: lit({ flatShading: true }), wood: lit({ map: grain }),
    stone: lit({ map: stone }), paint: lit({}),
    alloy: new T.MeshStandardMaterial({ metalness: .25, roughness: .37, emissive: 0x281208 }),
    line: unlit({ side: T.DoubleSide }), glow: unlit({}),
    shade: unlit({ map: falloff, transparent: true, depthWrite: false, opacity: .68 }),
    pool: unlit({ map: falloff, transparent: true, depthWrite: false, opacity: .55, blending: T.AdditiveBlending }),
  };
}

// Use a single instanced draw for each shared shape / material combination.
function batch(parent, mat, shapes) {
  const sets = new Map();
  function add(shape, material, pos, size, col, q = null) {
    const key = shape + '/' + material;
    if (!sets.has(key)) sets.set(key, { shape, material, list: [] });
    const m = new T.Matrix4().compose(pos, q ?? new T.Quaternion(), V(...size));
    sets.get(key).list.push([m, rgb(col)]);
  }
  function rod(a, b, r, col, mat = 'paint', shape = 'pole') {
    const dir = b.clone().sub(a), l = dir.length();
    if (l < .0001) return;
    add(shape, mat, a.clone().lerp(b, .5), [r, l, r], col, face(Y, dir.normalize()));
  }
  function disk(p, r, h, col, mat = 'paint', axis = Y) {
    add('disk', mat, p, [r, h, r], col, face(Y, axis));
  }
  function ring(p, r, col, axis = Y, wide = false) {
    add(wide ? 'broad' : 'thin', 'line', p, [r, r, r], col, face(Z, axis));
  }
  function bead(p, r, col, mat = 'glow') { add('bead', mat, p, [r, r, r], col); }
  function wash(p, x, z, col = 0x110c25, lit = false) {
    add('plane', lit ? 'pool' : 'shade', p, [x, z, 1], col, face(Z, Y));
  }
  function flush() {
    for (const [key, {shape, material, list}] of sets) {
      const mesh = new T.InstancedMesh(shapes[shape], mat[material], list.length);
      mesh.name = key;
      list.forEach(([m, c], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, c); });
      parent.add(mesh);
    }
    sets.clear();
  }
  return { add, rod, disk, ring, bead, wash, flush };
}

// A single colored triangle soup for irregular cliff faces, flowers and tracery.
function painter(parent, material, name) {
  const vertices = [], colors = [];
  function tri(a, b, c, ca, cb = ca, cc = ca) {
    vertices.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (const color of [ca, cb, cc]) {
      const k = color.isColor ? color : rgb(color);
      colors.push(k.r, k.g, k.b);
    }
  }
  function star(p, size, c, axis = Y, points = 4) {
    const q = face(Y, axis);
    const pt = i => {
      const r = i % 2 ? size * .27 : size;
      return V(cos(i * PI / points) * r, 0, sin(i * PI / points) * r).applyQuaternion(q).add(p);
    };
    for (let i = 0; i < 2 * points; i++) tri(p, pt(i), pt(i + 1), 0xfff2c1, c, c);
  }
  function flush() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    mesh.name = name;
    parent.add(mesh);
    vertices.length = colors.length = 0;
  }
  return { tri, star, flush };
}

// Warm, camera-facing radiance without point lights or a post-processing pass.
function lightCloud(parent, halos, time) {
  const mat = new T.ShaderMaterial({
    uniforms: { uTime: time }, transparent: true, depthWrite: false,
    blending: T.AdditiveBlending, toneMapped: false,
    vertexShader: `
      uniform float uTime;
      varying vec2 xy;
      varying vec3 tint;
      void main() {
        vec3 center = instanceMatrix[3].xyz;
        float size = instanceMatrix[0].x;
        float phase = 6.73 * center.x + 13.1 * center.z;
        float blink = .86 + .14 * sin(2.8 * uTime + phase);
        if (size < .32) {
          center += vec3(.23*sin(.43*uTime+phase),.34*cos(.67*uTime+phase),.21*sin(.52*uTime-phase));
          blink *= .52 + .48 * sin(1.4*uTime + phase);
        }
        vec4 mv = modelViewMatrix * vec4(center,1.);
        mv.xy += position.xy * size;
        gl_Position = projectionMatrix * mv;
        tint = blink * instanceColor;
        xy = position.xy * 2.;
      }`,
    fragmentShader: `
      varying vec2 xy;
      varying vec3 tint;
      void main(){
        float d = length(xy);
        float power = max(0.,1.-d);
        gl_FragColor = vec4(tint, .54*power*power*power + .62*exp(-250.*d*d));
        #include <colorspace_fragment>
      }`,
  });
  const sprites = new T.InstancedMesh(new T.PlaneGeometry(), mat, halos.length);
  sprites.name = 'Lantern haze and fireflies';
  halos.forEach(([p, size, c], i) => {
    sprites.setMatrixAt(i, new T.Matrix4().makeScale(size, size, size).setPosition(p));
    sprites.setColorAt(i, rgb(c));
  });
  parent.add(sprites);
}

export function buildArchipelago(scene) {
  const root = new T.Group();
  root.name = 'Moon Garden and Meridian Observatory';
  scene.add(root);
  let seed = 7829;
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  const rand = (a, b) => a + (b - a) * random();
  const pick = colors => colors[Math.floor(random() * colors.length)];
  const time = { value: 0 }, halos = [], rotors = [];
  const halo = (p, size, color) => halos.push([p, size, color]);
  const mat = palette(random);
  const shapes = {
    box: new T.BoxGeometry(), plane: new T.PlaneGeometry(),
    pole: new T.CylinderGeometry(1, 1, 1, 7),
    stem: new T.CylinderGeometry(.62, 1, 1, 7),
    cone: new T.ConeGeometry(1, 1, 8),
    disk: new T.CylinderGeometry(1, 1, 1, 32),
    broad: new T.RingGeometry(.952, 1, 64),
    thin: new T.RingGeometry(.988, 1, 80),
    bead: new T.IcosahedronGeometry(1, 0),
    ball: new T.SphereGeometry(1, 20, 12),
    cloud: new T.IcosahedronGeometry(1, 1),
    crystal: new T.OctahedronGeometry(1),
    torus: new T.TorusGeometry(1, .026, 6, 48),
    floor: new T.CylinderGeometry(7.5, 7.52, .24, 80),
  };
  const b = batch(root, mat, shapes);
  const { add, rod, disk, ring, bead, wash } = b;
  const stone = painter(root, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'Basalt strata');
  const decor = painter(root, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), 'Inlay and flowers');
  const petalMat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  petalMat.onBeforeCompile = shader => {
    shader.uniforms.uTime = time;
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position;
      float breeze = uTime * .92 + position.x * 1.6 + position.z * .69;
      transformed.x += .046 * sin(breeze - position.y * 1.1);
      transformed.z += .032 * cos(breeze * 1.17 - position.y * .84);
    `);
  };
  const petals = painter(root, petalMat, 'Wisteria racemes');
  const box = (p, size, col, material = 'paint', angle = 0) => add('box', material, p, size, col, spin(Y, angle));
  const jewel = (p, w, h, c) => add('crystal', 'glow', p, [w, h, w], c);

  function lantern(p, size, color) {
    const at = h => up(p, h * size);
    rod(at(-.24), at(.24), .165 * size, color, 'glow');
    rod(at(.205), at(.42), .26 * size, jade, 'paint', 'cone');
    rod(at(-.225), at(-.30), .19 * size, brass, 'alloy', 'stem');
    for (const h of [-.225,.22]) rod(at(h - .024), at(h + .024), .235 * size, gold, 'alloy');
    for (let i = 0; i < 4; i++) {
      const side = polar(p, i * PI / 2 + .3, .173 * size);
      rod(up(side, -.22 * size), up(side, .22 * size), .014 * size, brass, 'alloy');
    }
    bead(at(.41), .07 * size, light);
    halo(p, 2.18 * size, color);
  }

  function bridge(sign) {
    const color = sign < 0 ? 0xffbc86 : 0xffcf80;
    for (let i = 0; i < 32; i++) {
      const x = sign * (10 + (i + .5) * 14 / 32);
      box(V(x, -.084, 0), [.427, .163, rand(3.57, 3.69)], pick([0x975134,0xaf6138,0xa75b38,0x965138,0xbf7443]), 'wood');
      if (i % 4 === 1) {
        for (const z of [-1.43, 1.43]) bead(V(x, .002, z), .035, gold, 'alloy');
      }
    }
    const mid = sign * 17;
    box(V(mid, .003, 0), [14,.009,.028], 0xffce7b, 'glow');
    for (let i = 0; i < 7; i++) {
      const p = V(sign * (11 + 2 * i), .013, 0);
      decor.star(p, i === 3 ? .38 : .206, light);
      if (i === 3) ring(p, .48, gold, Y, true);
    }
    for (const side of [-1, 1]) {
      const z = side * 1.76;
      box(V(mid, -.23, z * .82), [14.08,.36,.27], 0x593137, 'wood');
      box(V(mid, -.032, z), [14,.21,.15], 0x592b27, 'wood');
      box(V(mid, .02, side * 1.598), [14,.025,.041], gold, 'alloy');
      box(V(mid, .91, z), [14,.093,.102], 0xae663c, 'wood');
      box(V(mid, .963, z), [14,.015,.055], light, 'glow');
      for (let i = 0; i <= 8; i++) {
        const x = sign * (10 + i * 1.75);
        const post = V(x, 0, z), tall = !(i % 4);
        const top = tall ? 1.64 : 1.025, w = tall ? .18 : .11;
        box(up(post, (top - .29) / 2), [w,top + .29,w], 0x503138, 'wood');
        for (const h of [.13, .84, top]) box(up(post, h), [w + .035,.082,w + .035], gold, 'alloy');
        if (tall) {
          lantern(up(post, 1.925), 1.06, color);
          wash(V(x, .018, z * .74), 3.7, 3.95, 0xff9638, true);
        } else bead(up(post, 1.081), .093, gold, 'alloy');
        if (i === 8) continue;
        for (const upper of [true, false]) {
          const sag = upper ? .25 : .41;
          let prev;
          for (let j = 0; j <= 6; j++) {
            const p = V(x + sign * j * 1.75 / 6, (upper ? .71 : -.19) - sag * sin(j * PI / 6), z);
            if (prev) rod(prev, p, upper ? .021 : .012, upper ? 0xe1aa69 : 0xf9b755, upper ? 'alloy' : 'glow');
            if (!upper && j === 3) {
              const end = up(p, -rand(.15,.53));
              rod(p, end, .014, brass, 'alloy');
              jewel(end, .073, .16, light);
              halo(end, .64, 0xffac39);
            }
            prev = p;
          }
        }
      }
    }
  }

  function cliff(sign) {
    const garden = sign < 0, center = V(sign * 31, 0, 0);
    add('floor', 'stone', up(center, -.12), [1,1,1], garden ? 0x486c59 : 0x36405c);
    const n = 44, layers = [
      [7.49,-.07,0,0], [7.62,-.56,.36,.42], [7.12,-1.35,.45,.58],
      [5.64,-2.62,.8,.69], [4.14,-3.45,1.18,1.16], [1.81,-5.51,.78,.72], [.07,-6.27,.05,.01]
    ];
    const colors = garden
      ? [0x41624f,0x36494e,0x61465c,0x443754,0x342950,0x292045,0x221d39]
      : [0x484060,0x44334e,0x493250,0x333351,0x252646,0x1a2243,0x191f34];
    let prev;
    layers.forEach(([r,h,rx,ry], layer) => {
      const row = Array.from({length:n}, (_, i) => polar(center, TAU * i / n + layer * .041, r + rand(-rx,rx), h - ry * random()));
      if (prev) for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const c1 = rgb(colors[layer - 1]).multiplyScalar(rand(.74, 1.24));
        const c2 = rgb(colors[layer]).multiplyScalar(rand(.7, 1.14));
        stone.tri(prev[i],prev[j],row[i],c1,c1,c2);
        stone.tri(row[i],prev[j],row[j],c2,c1,c2);
      }
      prev = row;
    });
    for (let i = 0; i < 40; i++) {
      const angle = i * TAU / 40 + rand(-.045,.045);
      const base = polar(center, angle, rand(4.9,6.97), -1.45);
      const tip = polar(base, angle, rand(-1.15,.04), -rand(1.74,4.48));
      rod(base,tip,rand(.41,1.03),pick([0x3e3453,0x554063,0x4d3654,0x272547]),'rock','cone');
      if (i % 2) {
        let p = polar(center, angle, 7.36, -.39);
        const length = rand(2.6,6.75);
        for (let j = 1; j <= 8; j++) {
          const point = polar(p, angle + rand(-.9,.9), rand(-.38,.08), -length / 8);
          rod(p, point, .068 - j * .007, 0x593849, 'paint', 'stem');
          if (j < 6 && garden) bead(point, rand(.065,.15), pick([0x438168,0x38706f,0x758455]), 'rock');
          p = point;
        }
        const g = up(p, -rand(.44,1.78));
        const c = garden ? 0xe8b5fc : 0xffce68;
        rod(p,g,.013,garden ? 0xad7dda : 0xe0a462,'glow');
        jewel(g,.085,.31,c);
        halo(g,1.02,c);
      }
    }
    if (!garden) {
      for (const y of [-.22,-.34]) ring(up(center, y),7.58,gold);
      for (let i = 0; i < 64; i++) {
        const a = i * TAU / 64;
        box(polar(center,a,7.47,-.28), [.26,.45,.71], i%4 ? 0x27405a : gold, i%4 ? 'paint' : 'alloy', -a);
      }
    }
    for (let i = 0; i < 55; i++) {
      const p = polar(center, rand(0,TAU), rand(2,8), rand(.5,4.2));
      halo(p,rand(.09,.31),pick(garden ? [0xffd98c,0xff99db,0x9fffea] : [0xdbebff,0xffcd86]));
    }
    return center;
  }

  function flowers(p, h) {
    const hue = pick([0xfba3cf,0xffdd80,0x9fbdff,0xefc7ff,0xffffdf]);
    for (let k = 0; k < 7; k++) {
      const a = TAU * random(), base = polar(p,a,h * .41);
      const tip = polar(base,a,h * rand(.4,1.1),h * rand(.6,1.5));
      decor.tri(base,polar(base,a + 1.57,h * .32),tip,0x143c49,0x26574c,pick([0x9abb78,0x5fb394,0x78b9a6]));
    }
    const bud = up(p,h * 1.4);
    decor.tri(p,V(p.x + .018,p.y,p.z),bud,0x48995b);
    for (let k = 0; k < 5; k++) {
      decor.tri(bud,polar(bud,k * TAU/5,.098,.069),polar(bud,k * TAU/5+.94,.103,.068),light,hue,hue);
    }
  }

  function wisteria(base, scale, phase) {
    const local = (x,y,z) => V(x,y,z).multiplyScalar(scale).add(base);
    const trunk = [base,local(.21,1.1,.10),local(-.14,2.08,-.05),local(.27,2.94,-.12),local(.36,3.9,.04)];
    for (let i = 1; i < trunk.length; i++) rod(trunk[i-1],trunk[i],(.59-i*.093)*scale, i%2?0x5a2e44:0x673542,'rock','stem');
    for (let k = 0; k < 9; k++) {
      const a = k * TAU/9 + phase;
      rod(trunk[1],polar(base,a,rand(.6,1.48)*scale),.24*scale,0x633447,'rock','cone');
      const start = trunk[k % 3 + 2];
      const bend = polar(start,a,scale*1.1,scale*rand(.25,.58));
      const end = polar(bend,a+.31,scale*rand(.53,1.57),scale*rand(.42,1.06));
      rod(start,bend,.208*scale,0x5f3145,'rock','stem');
      rod(bend,end,.129*scale,0x824459,'rock','stem');
      const flowerLevel = (end.y - base.y)/scale;
      const cap = pick(flowerLevel > 4.85 ? [0xf29de4,0xd493f9,0xf79bd2] : [0xb973d8,0x995cc9,0xb66ad9]);
      for (let j = 0; j < 5; j++) {
        const q = polar(end, TAU*j/5, .72*scale, rand(-.08,.34)*scale);
        add('cloud','rock',q,[.94*scale,.61*scale,.96*scale],j%2 ? cap : 0x9758bd);
        add('bead','rock',up(q,.33*scale),[.73*scale,.53*scale,.73*scale],rgb(cap).lerp(rgb(0xffc6f0),rand(.15,.68)));
      }
      for (let j = 0; j < 26; j++) {
        const top = polar(end, TAU*j/26, rand(.69,1.59)*scale, .08*scale);
        const length = rand(.82,2.3)*scale;
        const tint = rgb(pick([0x9754d1,0xba75e8,0xd876db,0x9374ed]));
        const foot = rgb(pick([0xffc6ef,0xf7dafe,0xb0cdff]));
        let prev = top;
        for (let m = 1; m <= 6; m++) {
          const f=m/6;
          const pt = V(top.x+sin(f*3+j)*scale*.09,top.y-length*f,top.z+cos(f*2+j)*scale*.085);
          const width = scale * (.24 - f*.19), c = tint.clone().lerp(foot,f*f);
          for (let d = 0; d < 3; d++) {
            const v = TAU*d/3+f+j;
            petals.tri(polar(prev,v,width),polar(prev,v+2.13,width),up(pt,-width*.91),c,c,foot);
          }
          prev = pt;
        }
        if (!(j%6)) halo(prev,.5*scale,0xf4c0ff);
      }
      if (k % 3 === 0) {
        const charm = up(end,-scale*rand(1.7,2.38));
        rod(end,charm,.012,gold,'alloy');
        lantern(charm,scale*.71,0xffce7a);
      }
    }
  }

  function garden(center) {
    for (let i = 0; i < 3; i++) {
      const [x,z,r] = islandBlocks[i], p = V(x,0,z);
      wash(up(p,.014),r*3.8,r*3.4);
      for (let j=0; j < 3; j++) {
        const level = r - j*.124;
        disk(up(p,.1+j*.2),level,.2,j===1?0x635c7d:0x9691a3,'stone');
        disk(up(p,.19+j*.2),level+.006,.033,j===1?gold:0xc8bca6,'alloy');
      }
      const top = up(p,.63);
      disk(top,r-.31,.09,0x496e58,'stone');
      for (let k=0;k<45;k++) flowers(polar(top,TAU*k/45,rand(.31,r-.3),.04),rand(.13,.36));
      wisteria(top,[1.27,.84,.68][i],i);
      wash(up(p,.022),6.1,5.6,0xcf6bfc,true);
    }
    for (let i=0; i < 94; i++) {
      const a = i * TAU/94;
      if (cos(a)>.93) continue;
      const p=polar(center,a,7.18,.02), r=rand(.21,.48);
      add('cloud','rock',p,[r, rand(.14,.36),r],pick([0x27575a,0x496955,0x597857]));
      for (let j=0;j<3;j++) flowers(polar(center,a+j*.03,rand(6.52,7.06),.09),rand(.17,.42));
    }
    for (let i = 0; i < 14; i++) {
      const p = V(-24.45 - i*.97, .008, sin(i*.73)*.28);
      const r = rand(.56,.75);
      add('disk','stone',p,[r,.024,r*1.42],pick([0x928c99,0x92858e,0xa29c99]),spin(Y,rand(-.4,.4)));
      if (i%2===1) decor.star(up(p,.018),.18,0xffcf9a);
    }
    // An illuminated crescent rises just outside the far rim.
    const cen = V(-37.18,3.35,-4.1), right=V(.73,0,-.69);
    const moon = (t,inner) => cen.clone().addScaledVector(right,(inner ? .61 : 0)+(inner?1.61:1.88)*cos(t)).addScaledVector(Y,(inner?1.61:1.88)*sin(t));
    const cross = (1.88**2 - 1.61**2 + .61**2) / (2 * .61);
    const outerArc = PI - Math.acos(cross / 1.88), innerArc = PI - Math.acos((cross - .61) / 1.61);
    let u,v;
    for (let i=0;i<=48;i++) {
      const t=(i/48)*2-1;
      const a=moon(PI+t*outerArc,false), b=moon(PI+t*innerArc,true);
      if (i) { decor.tri(u,a,v,0xffcf70,0xffdf8e,0xffffc0); decor.tri(a,b,v,0xffdf8e,0xfff9c1,0xffffc1); }
      u=a;v=b;
    }
    halo(cen,6,0xffc37a);
  }

  function observatory(center) {
    const at = (i,y) => V(islandBlocks[i][0],y,islandBlocks[i][1]);
    for (const r of [1.12,1.33,3.47,3.58,5.93,6.2,7.04,7.23]) ring(up(center,.012),r,r>4?0xbf8b54:0xedbf75);
    for (let i=0;i<48;i++) {
      const a = TAU*i/48;
      box(polar(center,a,6.65,.009),[i%4?.26:.56,.012,.035],gold,'glow',-a);
      if (i%4===0) {
        decor.star(polar(center,a,5.52,.018),.23,gold);
        box(polar(center,a,2.4,.006),[2.22,.01,.016],0xba7c47,'glow',-a);
      }
    }
    decor.star(up(center,.022),1.12,0xf3b652,Y,8);
    ring(up(center,.024),.46,light,Y,true);
    for(let i=0;i<8;i++) {
      const a=i*TAU/8 + .13;
      let prev;
      for (let j=0;j<6;j++) {
        const p=polar(center,a+j*.098,rand(3.85,5.1),.022);
        if(prev) rod(prev,p,.012,0xd8b877,'glow');
        bead(p,rand(.038,.071),0xfeedb6);
        prev=p;
      }
    }
    for(let i=3;i<6;i++) {
      const r=islandBlocks[i][2],base=at(i,0);
      wash(up(base,.025),r*3.64,r*3.64);
      for (let j=0;j<3;j++) {
        disk(up(base,.113+j*.22),r*(1-.102*j),.22,j===1?jade:bay);
        disk(up(base,.22+j*.22),r*(1.005-.102*j),.043,gold,'alloy');
      }
      ring(up(base,.68),r*.7,light);
    }

    // The great refractor. All brass collars share the optical axis.
    const pivot = at(3,3.05), axis = V(-.76,.55,.45).normalize();
    const side = axis.clone().cross(Y).normalize();
    const high = side.clone().cross(axis).normalize();
    const along = t => pivot.clone().addScaledVector(axis,t);
    disk(at(3,1.13),.86,.98,jade);
    for (const h of [.72,.82,1.45,1.57]) disk(at(3,h),.98,.077,gold,'alloy');
    for(const s of [1,-1]) {
      const axle = pivot.clone().addScaledVector(side,.86*s);
      rod(at(3,1.31),axle,.224,brass,'alloy');
      disk(axle,.48,.24,gold,'alloy',side);
      disk(axle.clone().addScaledVector(side,s*.154),.36,.082,jade,'paint',side);
      disk(axle.clone().addScaledVector(side,s*.21),.218,.078,gold,'alloy',side);
      decor.star(axle.clone().addScaledVector(side,s*.263),.19,light,side,8);
    }
    for (const [a,d,r,c] of [[-2.42,-1.91,.19,brass],[-1.91,-1.17,.42,jade],[-1.17,1.08,.65,bay],[1.08,2.66,.78,jade],[2.66,3.57,.946,0x182d4b]]) {
      disk(along((a+d)/2),r,d-a,c,c===brass?'alloy':'paint',axis);
      for (const j of [a+.02,a+.16,d-.18,d-.025]) disk(along(j),r+.045,.069,gold,'alloy',axis);
    }
    for(let i=0;i<14;i++){
      const v=side.clone().multiplyScalar(cos(i*TAU/14)*.781).addScaledVector(high,sin(i*TAU/14)*.781);
      rod(along(1.28).add(v),along(2.52).add(v),.022,brass,'alloy');
    }
    disk(along(3.597),.89,.11,gold,'alloy',axis);
    disk(along(3.66),.79,.042,0x163e70,'glow',axis);
    for(let j=0;j<6;j++) disk(along(3.69+j*.009),.75-j*.105,.009,rgb(0x235b8b).lerp(rgb(0x7ff4fc),j/6),'glow',axis);
    halo(along(3.86),3.46,0x75dcff);
    decor.star(along(3.77),.41,0x94fcff,axis);
    const finder=high.clone().multiplyScalar(.96);
    rod(along(-1.24).add(finder),along(.53).add(finder),.098,jade);
    for(const t of [-.82,.28]){
      rod(along(t),along(t).add(finder),.05,gold,'alloy');
      disk(along(t).add(finder),.157,.144,gold,'alloy',axis);
    }
    // Meridian arch and filigree, skyward along the rear edge.
    const origin = at(3,1.49); origin.z-=1.2;
    const arc = (a,r) => V(origin.x+cos(a)*r,origin.y+sin(a)*r,origin.z);
    for (const side of [-1,1]) {
      const corner=arc(side<0?PI:0,1.58);
      rod(up(corner,-1.5),corner,.177,jade);
      for (const h of [-1.32,-.38,-.15,0]) disk(up(corner,h),.23,.12,gold,'alloy');
    }
    for (let i=0;i<=42;i++) {
      const a=i*PI/42;
      if(i) for(const r of [1.53,1.79]) rod(arc(a,r),arc(a-PI/42,r),.043,gold,'alloy');
      rod(arc(a,1.53),arc(a,i%6?1.73:1.995),.021,i%6?gold:light,'glow');
      if(!(i%6)) { bead(arc(a,2.01),.083,light); halo(arc(a,2.01),.83,0xffad42); }
    }

    const sun=at(4,2.22), orbit=new T.Group();
    rod(at(4,.69),sun,.133,brass,'alloy');
    orbit.position.copy(sun);
    root.add(orbit);
    const arm = batch(orbit,mat,shapes);
    add('ball','glow',sun,[.337,.337,.337],0xffca6c);
    halo(sun,3.18,0xffb347);
    wash(at(4,.70),1.7,1.7,0xffbf67,true);
    for(let k=0;k<4;k++) {
      const r=.61+k*.229, q=spin(Y,k*1.1).multiply(spin(V(1,0,0),.48+k*.43));
      arm.add('torus','alloy',V(0,0,0),[r,r,r],gold,q);
      const p=V(r*cos(k*2.38),r*sin(k*2.38),0).applyQuaternion(q), rad=.077+k*.028;
      arm.add('ball','paint',p,[rad,rad,rad],[0xff8b72,0x71ced9,0xd793de,0x7ebff3][k]);
      if(k===3) arm.add('torus','glow',p,[.268,.268,.268],light,q);
    }
    arm.flush();
    rotors.push(orbit);
    const sundial=at(5,1.12);
    disk(at(5,.876),.45,.39,jade);
    disk(sundial,.75,.125,gold,'alloy');
    disk(up(sundial,.07),.71,.058,ink);
    const dial=up(sundial,.103);
    ring(dial,.62,light,Y,true);
    decor.star(dial,.55,light,Y,8);
    const gem=up(dial,.48);
    jewel(gem,.16,.36,0x8bf5ff);
    halo(gem,1.66,0x47cefb);
    for(let i=0;i<20;i++){
      const a=TAU*i/20;
      if (cos(a)<-.92) continue;
      const p=polar(center,a,7.28);
      rod(p,up(p,.53),.087,jade);
      bead(up(p,.53),.121,gold,'alloy');
      if(!(i%4)) lantern(up(p,.91),.68,light);
    }
  }

  // Separate batches let the renderer cull the far island and its footbridge.
  bridge(-1); b.flush();
  garden(cliff(-1));
  b.flush(); stone.flush(); decor.flush(); petals.flush();
  bridge(1); b.flush();
  observatory(cliff(1));
  b.flush(); stone.flush(); decor.flush();
  lightCloud(root,halos,time);
  return seconds => {
    time.value = seconds;
    for (const rotor of rotors) rotor.rotation.y = seconds * .23;
  };
}
