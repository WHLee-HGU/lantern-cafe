import * as T from './vendor/three.module.min.js';
import {paper} from './paper.js';

// A humpback made from cross sections. Local +X points at the rostrum, +Y at
// the back. A single spine carries the skin, dorsal fin, flukes and starmap.
export function buildWhale(scene) {
  const {sin, cos, abs, sqrt, PI} = Math, tau = 2 * PI;
  const {lerp, smoothstep: ramp} = T.MathUtils;
  const color = hex => new T.Color(hex);
  let seed = 8614;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const whale = new T.Group();
  whale.name = 'Starbound humpback';
  const spine = [], step = 1.5;
  for (let i = 0; i < 9; i++) {
    const bone = new T.Bone();
    if (i) bone.position.x = -step;
    (spine[i-1] || whale).add(bone);
    spine.push(bone);
  }
  whale.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(spine);
  const skin = paper({
    vertexColors: true, lift: .075, scale: .17, emissive: 0x091132
  });
  const ink = new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide, toneMapped: false});
  const halo = new T.MeshBasicMaterial({
    vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false,
    blending: T.AdditiveBlending, toneMapped: false, forceSinglePass: true
  });
  // Merge the small details by material. Vertices forward of the shoulders
  // are rigid, each vertex aft is influenced by its two nearest vertebrae.
  function batch() {
    const pos = [], rgb = [], faces = [];
    function vertex(p, c) {
      pos.push(p.x, p.y, p.z);
      rgb.push(c.r, c.g, c.b);
      return pos.length / 3 - 1;
    }
    function loft(rows, cols, sample) {
      const start = pos.length / 3;
      for (let i = 0; i <= rows; i++) {
        for (let j = 0; j < cols; j++) {
          vertex(...sample(i / rows, j / cols));
          if (i === rows) continue;
          const a = start + i * cols + j, b = start + i * cols + (j+1)%cols;
          faces.push(a,b,a+cols, b,b+cols,a+cols);
        }
      }
    }
    function finish(name, material, parent = whale, deform = true) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
      g.setIndex(faces);
      if (!material.isMeshBasicMaterial) g.computeVertexNormals();
      let mesh;
      if (deform) {
        const indices = [], weights = [];
        for (let i = 0; i < pos.length; i += 3) {
          const depth = T.MathUtils.clamp(-pos[i]/step, 0, spine.length - 1);
          const k = Math.min(Math.floor(depth), spine.length - 2);
          indices.push(k,k+1,0,0);
          weights.push(1-(depth-k), depth-k, 0,0);
        }
        g.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4));
        g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
        mesh = new T.SkinnedMesh(g, material);
        mesh.bind(skeleton, new T.Matrix4());
        // A fixed local envelope covers every stroke, even across a turn, and
        // avoids reskinning thousands of vertices on the CPU for culling.
        mesh.boundingSphere = new T.Sphere(new T.Vector3(), 15);
      } else mesh = new T.Mesh(g, material);
      mesh.name = name;
      parent.add(mesh);
      return mesh;
    }
    return {vertex, faces, loft, finish};
  }

  // Stations: longitudinal position, top, keel, half-beam.
  const stations = [
    [-9.4,.18,.18,0],[-8.8,.47,-.07,.34],[-8,.53,-.18,.36],
    [-6.4,.73,-.45,.48],[-5.1,1.03,-.67,.67],[-4.3,1.2,-.84,.86],
    [-2,1.63,-1.32,1.32],[.1,1.94,-1.78,1.74],[1.9,1.98,-2.05,1.93],
    [3.6,1.81,-2.13,1.95],[5,1.56,-2.04,1.85],[6.5,1.41,-1.67,1.62],
    [7.7,1.39,-1.29,1.29],[8.8,1.3,-.78,.93],[9.54,1.15,-.23,.54],
    [9.9,.9,.14,.29],[10,.55,.55,0]
  ];
  const profile = new T.CubicInterpolant(stations.map(s => s[0]), stations.flatMap(s => s.slice(1)), 3);
  const lip = x => 2.1 - 1.04 * ramp(x, 3.78, 7.2) + .4 * ramp(x, 7.9, 10);
  const indigo = color(0x101d51), cobalt = color(0x345bab), teal = color(0x428bb7);
  const brass = color(0xffbc54), ivory = color(0xffe0ab), blueGrey = color(0x727ca2);
  const body = batch(), lights = batch(), glows = batch(), fins = [];
  function surface(x, angle, offset = 0) {
    const [top, bottom, width] = profile.evaluate(x);
    return new T.Vector3(x, .5*(top+bottom) + (.5*(top-bottom)+offset)*cos(angle),
      (width+offset)*sin(angle));
  }
  body.loft(120, 144, (u, v) => {
    // Cosine spacing preserves the blunt rounded muzzle. Remap latitude so
    // the grooves converge at the jaw instead of cutting across it.
    const x = .3 - 9.7*cos(u*PI), split = lip(x), h = abs(2*v-1);
    const a = h <= .5 ? 2*h*split : lerp(split, PI, 2*h-1);
    const throat = ramp(x,-2.9,2.4) * (1-ramp(x,9.8,10));
    const pleat = h > .5 ? Math.pow(.5+.5*cos((h-.5)*18*tau),4)*throat : 0;
    const p = surface(x, (v < .5 ? -1 : 1)*a, -.045*pleat);
    const cloud = .5+.21*sin(2.6*x+3*sin(4*a+x))+.18*cos(7*a-1.2*x)+.11*sin(18*a+x*3);
    const c = indigo.clone().lerp(cobalt, .07 + .48*cloud + .3*ramp(a, .45, 1.7))
      .lerp(teal, .6*ramp(cloud,.59,.97)).lerp(blueGrey,.25*ramp(-x,4,8));
    const belly = ramp(h,.49,.69) * ramp(x, -7.9, .7);
    c.lerp(blueGrey, belly).lerp(ivory, belly*(.85+.15*cloud)).multiplyScalar((1+.48*belly)*(1-.44*pleat));
    return [p,c];
  });

  // Swept dorsal hump. The flukes are paired horizontal foils with a central
  // V notch and scalloped edges. Their span sits across the swimming plane.
  body.loft(16, 20, (u,v) => {
    const r = (1-u)**1.5, a = v*tau;
    return [new T.Vector3(-4.16-1.12*u+.99*r*cos(a), .93+.97*u, -.31*r*sin(a)),
      indigo.clone().lerp(cobalt,u).lerp(brass,ramp(u,.88,1))];
  });
  for (const s of [-1,1]) {
    body.loft(38, 20, (u,v) => {
      const a = v*tau, tip = sqrt(1-u);
      const w = (.68+.54*sin(PI*u)+.29*ramp(u,0,.22))*tip;
      const x = -8.77 - 1.95*u*u + w*cos(a) - .055*sin(35*u)*Math.max(0,-cos(a))*tip;
      const p = new T.Vector3(x, .19 + .39*u*u + s*.32*sin(a)*tip, s*4.12*u);
      const c = cobalt.clone().lerp(teal,.3*u).lerp(indigo, ramp(cos(a),-.7,.6)*.66)
        .lerp(blueGrey,.8*ramp(-s*sin(a),.1,.8)).lerp(brass,ramp(u-.07*cos(a),.54,.98));
      return [p,c];
    });
    // Each pectoral pivots independently at the shoulder. Gold seams follow
    // its sweep and the knobs on the outer leading edge.
    const fin = batch();
    fin.loft(64, 24, (u,v) => {
      const a = v*tau, edge = cos(a), side = s*sin(a);
      const tip = sqrt(1-u), width = (.65+.81*sin(PI*u)+.4*u)*tip;
      const chord = width*edge + .12*tip*Math.max(0, edge)**4*sin(57*u);
      const p = new T.Vector3(-4.76*u**1.37 + .81*chord,
        -2.46*u - .46*sin(PI*u) + .26*side*tip + .17*chord,
        s*(5.1*u - u*u + .56*chord + .21*side*tip));
      const seam = Math.min(abs(u-.4+.036*edge),abs(u-.59-.045*edge),abs(u-.79+.04*edge));
      const gold = Math.max(1-ramp(seam,.006,.024), ramp(edge,.83,.99)*.72, ramp(u,.66,.96));
      return [p, indigo.clone().lerp(cobalt,.8*u+.13).lerp(blueGrey,.8*ramp(-side,0,.98))
        .lerp(brass,gold).lerp(ivory,ramp(u,.92,1))];
    });
    const paddle = fin.finish('Gold-stitched flipper', skin, whale, false);
    paddle.position.set(2.75,-.2,s*1.57);
    paddle.userData.side = s;
    fins.push(paddle);
  }

  function oval(layer, p, rx, ry, rz, tint) {
    layer.loft(8,12,(u,v) => {
      const a = v*tau, b = (u-.5)*PI;
      return [new T.Vector3(p.x+rx*sin(b), p.y+ry*cos(a)*cos(b), p.z+rz*sin(a)*cos(b)), tint];
    });
  }
  const jaw = [], black = color(0x080d27), white = color(0xfff8db);
  for (const s of [1,-1]) {
    const eye = surface(4.41, s*1.68, .01);
    oval(body,eye,.39,.24,.12,indigo);
    eye.z += s*.083;
    oval(lights,eye,.237,.163,.087,brass);
    eye.z += s*.026;
    oval(lights,eye,.187,.14,.095,black);
    eye.add(new T.Vector3(.06,.055,s*.089));
    oval(lights,eye,.045,.044,.025,white);
    for (let k = 0; k < 9; k++) {
      const x = 5.85 + k*.441, r = .091-.034*random();
      oval(body,surface(x,s*(lip(x)-.19),-.012),r*1.34,r,r,cobalt);
      if (s > 0 && k < 7) oval(body,surface(x+.2,0),r,r*.78,r,indigo);
    }
    for (let k = 0; k <= 30; k++) {
      const x = 3.77+6.23*sin((s > 0 ? k : 30-k)*PI/60);
      if (k || s > 0) jaw.push(surface(x,s*lip(x),.009));
    }
  }
  const mouth = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(jaw),96,.036,6),
    new T.MeshBasicMaterial({color: black}));
  whale.add(mouth);
  body.finish('Indigo mantle and pleated throat',skin);

  // Pinholes and filaments follow the same surface and bone weights as the
  // skin, including through the tail stroke. All halos share one draw call.
  const dark = color(0), ice = color(0xa3ddff);
  function star(x,a,r,bright) {
    const [top,bottom] = profile.evaluate(x), radius = (top-bottom)*.5;
    const tint = bright ? white : random() < .5 ? ice : ivory;
    function disk(layer, size, n, raise, center, edge, flare) {
      const c = layer.vertex(surface(x,a,raise),center);
      for (let k = 0; k < n; k++) {
        const b = k*tau/n, w = size * (flare && k%2 ? .36 : 1);
        layer.vertex(surface(x+w*cos(b), a+w*sin(b)/radius, raise),edge);
        layer.faces.push(c,c+k+1,c+1+(k+1)%n);
      }
    }
    disk(lights,r,bright?8:6,.034,tint,tint,bright);
    if (bright) disk(glows,2.4*r,12,.024,brass,dark,false);
  }
  function thread(x,a,y,b) {
    const segments = Math.ceil(14*abs(x-y)+12*abs(a-b));
    for (let k = 0; k <= segments; k++) {
      const px = lerp(x,y,k/segments), pa = lerp(a,b,k/segments);
      const start = lights.vertex(surface(px,pa-.008,.021),brass);
      lights.vertex(surface(px,pa+.008,.021),brass);
      if (k < segments && k%4 !== 3) lights.faces.push(start,start+1,start+2,start+2,start+1,start+3);
    }
  }
  for (const side of [-1,1]) {
    const map = [[-4.88,1.38],[-3.26,.96],[-2.34,1.38],[-1.1,.84],[.08,.98],[.8,1.31],[2.34,.99],[3.06,.68]];
    map.forEach(([x,a],i) => {
      star(x,a*side,.115+.064*random(),true);
      if (i) thread(x,a*side,map[i-1][0],map[i-1][1]*side);
    });
    for (let i = 0; i < 186; i++) {
      const x = -7.88+17.23*random(), a = (.08+random()*.86)*lip(x);
      if (x > 3.94 && x < 4.88 && a > 1.41) continue;
      star(x,side*a,.013+.046*random()**3,false);
    }
  }
  lights.finish('Sewn constellations',ink);
  glows.finish('Starlight',halo);
  scene.add(whale);

  // Travel tangent to an elliptical orbit around the entire archipelago.
  // A dorsoventral travelling wave builds behind the shoulders, with a
  // delayed reversal of the fluke angle, as in a real cetacean upstroke.
  function update(t) {
    const orbit = .019*t, beat = .83*t-.34;
    whale.position.set(65*sin(orbit), 8+.57*sin(.33*t)+.26*sin(.64*t), 16-45*cos(orbit));
    halo.opacity = .56+.19*cos(1.42*t);
    whale.rotation.set(.17+.14*sin(.38*t), -Math.atan2(45*sin(orbit),65*cos(orbit)),
      .077*cos(.33*t)+.027*sin(beat), 'YZX');
    let previous = 0;
    for (let i = 0; i < spine.length; i++) {
      const angle = (.029+.045*i)*sin(beat-.39*i) - .17*ramp(i,5,7)*cos(beat-.39*i);
      spine[i].rotation.set(.021+.04*sin(beat-.22*i+2.36), .009*sin(.41*t-.27*i), angle-previous);
      previous = angle;
    }
    for (const fin of fins) {
      const s = fin.userData.side;
      fin.rotation.x = s*(.087+.145*sin(.5*t+.57*s));
      fin.rotation.y = .056*s*sin(.38*t+.98*s);
      fin.rotation.z = .047*cos(.63*t+.35*s);
    }
  }
  update(0);
  return update;
}
