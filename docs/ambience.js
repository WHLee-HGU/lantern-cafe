// The cafe artwork and this overlay share a 1672 × 941 coordinate space.
(() => {
  'use strict';
  const tau = 2 * Math.PI;
  let seed = 8479;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Trace individual panes so rain stays behind the frames, books and cushions.
  const panes = [
    [[696,180],[720,79],[772,67],[744,186]],
    [[836,55],[861,0],[989,0],[976,76]],
    [[988,79],[1006,0],[1208,0],[1179,121]],
    [[791,199],[832,66],[963,88],[940,201],[905,197],[899,213]],
    [[951,202],[978,93],[1174,138],[1151,242],[1104,235],[1095,248],[970,229],[970,209]],
    [[1208,125],[1237,0],[1380,0],[1437,17],[1409,179]],
    [[1420,183],[1456,24],[1592,77],[1605,153],[1599,263],[1505,225]],
    [[1456,0],[1576,0],[1590,62],[1458,7]],
    [[1177,259],[1201,144],[1399,199],[1373,326],[1321,317],[1241,292],[1239,273]],
    [[1382,329],[1416,208],[1502,237],[1598,281],[1579,379],[1545,366],[1540,328],[1507,315],[1480,337],[1479,355]],
    [[1637,0],[1672,0],[1672,95],[1649,82]],
    [[1654,104],[1672,117],[1672,305],[1647,288]],
    [[1645,316],[1672,335],[1672,453],[1627,421]]
  ];
  let glass;
  const shower = [0,1,2].map(layer => Array.from({length: 67}, () => ({
    x: 680 + random() * 1050, y: random() * 445,
    speed: 115 + layer * 65 + random() * 55,
    h: 5 + random() * 10 + layer * 2, slant: .09 + random() * .07
  })));
  function rain(ctx,t) {
    if (!glass) {
      glass = new Path2D();
      for (const pane of panes) {
        glass.moveTo(...pane[0]);
        for (let i=1; i<pane.length; i++) glass.lineTo(...pane[i]);
        glass.closePath();
      }
    }
    ctx.save();
    ctx.clip(glass);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#e0efff';
    shower.forEach((drops, i) => {
      ctx.globalAlpha = .09 + i*.043;
      ctx.lineWidth = .75 + i*.22;
      ctx.beginPath();
      for (const drop of drops) {
        const y = (drop.y+t*drop.speed)%445;
        const x = drop.x - drop.slant*y;
        ctx.moveTo(x+drop.slant*drop.h,y-drop.h);
        ctx.lineTo(x,y);
      }
      ctx.stroke();
    });
    ctx.restore();
  }

  const lamps = [
    [269,155,110], [378,67,85], [585,251,75],
    [1511,354,75], [1024,622,98], [135,765,82]
  ];
  const motes = Array.from({length: 32}, (_,i) => {
    const [x,y,r] = lamps[i%lamps.length];
    return {x:x+(random()-.5)*2.9*r, y:y+(random()-.3)*1.8*r,
            phase:tau*random(), speed:.37+random()*.49, r:.56+random()*.87};
  });
  let glow;
  function light(ctx,t,quiet) {
    // The lamps are fixed. Only vary the intensity of their halos.
    if (!glow) glow = lamps.map(([x,y,r]) => {
      const g = ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(255,243,171,.53)');
      g.addColorStop(.27,'rgba(255,195,73,.32)');
      g.addColorStop(.62,'rgba(255,163,56,.12)');
      g.addColorStop(1,'rgba(255,142,37,0)');
      return g;
    });
    lamps.forEach(([x,y,r],i) => {
      const flame = i === lamps.length-1;
      ctx.globalAlpha = quiet ? .57 : flame
        ? .67 + .105*Math.sin(9.1*t) + .07*Math.sin(16.9*t) + .06*Math.sin(3.1*t)
        : .61 + .12*Math.sin(t*1.35+i*2) + .04*Math.sin(t*3.2+i);
      ctx.fillStyle = glow[i];
      ctx.fillRect(x-r,y-r,2*r,2*r);
    });
    if (quiet) return;
    ctx.fillStyle = '#fff1ba';
    for (const m of motes) {
      const p = t*m.speed+m.phase;
      ctx.globalAlpha = .34*(.5+.5*Math.sin(1.6*p));
      ctx.beginPath();
      ctx.arc(m.x+11*Math.cos(p),m.y+18*Math.sin(.63*p),m.r,0,tau);
      ctx.fill();
    }
    // A single glint at the tip of the paper boat.
    const flash = Math.max(0,Math.cos(t*tau/5.9))**30;
    if (flash > .008) {
      ctx.save();
      ctx.translate(1078,531);
      ctx.rotate(.23*Math.sin(t*1.9));
      ctx.scale(.3+flash*.7,.3+flash*.7);
      ctx.globalAlpha = flash*.92;
      ctx.fillStyle = '#fffce0';
      ctx.beginPath();
      ctx.moveTo(0,-12); ctx.lineTo(1.6,-1.6); ctx.lineTo(9,0);
      ctx.lineTo(1.6,1.6); ctx.lineTo(0,12); ctx.lineTo(-1.6,1.6);
      ctx.lineTo(-9,0); ctx.lineTo(-1.6,-1.6);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }

  function steam(ctx,t,x,y,height) {
    ctx.strokeStyle = '#fff9ed';
    ctx.lineCap = 'round';
    for (let i=0; i<2; i++) {
      const p = (t*.29+i*.5)%1;
      const top = y-p*height, wave = Math.sin(t*2.4+i*4);
      const left = x + wave*(3+4*p);
      ctx.globalAlpha = .26*Math.sin(p*Math.PI);
      ctx.lineWidth = 1.6+p*2.2;
      ctx.beginPath();
      ctx.moveTo(left,top);
      ctx.bezierCurveTo(left+10,top-10,left-11,top-15,left+wave*3,top-24);
      ctx.stroke();
    }
  }
  function paint(ctx,timeSeconds,lowMotion) {
    ctx.save();
    if (!lowMotion) rain(ctx,timeSeconds);
    light(ctx,timeSeconds,lowMotion);
    if (!lowMotion) {
      steam(ctx,timeSeconds,918,649,59);
      steam(ctx,timeSeconds+.81,973,658,43);
      steam(ctx,timeSeconds+1.6,1478,393,38);
    }
    ctx.restore();
  }

  // Build a stereo rain bed locally, only after the listener switches it on.
  // Two low-pass noise bands soften the hiss. Sparse, damped taps suggest glass.
  function makeRain(context) {
    const rate = 24000, length = rate*13;
    const buffer = context.createBuffer(2,length,rate);
    for (let channel=0; channel<2; channel++) {
      const samples = buffer.getChannelData(channel);
      let soft=0, deep=0;
      for (let i=0; i<length; i++) {
        const w = random()*2-1;
        soft += .4*(w-soft);
        deep += .076*(w-deep);
        samples[i] = .09*w + .44*soft + .83*deep;
      }
      for (let k=0; k<320; k++) {
        const start = Math.floor(random()*(length-2400));
        const freq = (420+2100*random())*tau/rate;
        const decay = .989+.008*random();
        let amp = .04+.16*random();
        for (let j=0; j<2400 && amp>.0004; j++) {
          samples[start+j] += Math.sin(j*freq)*amp;
          amp *= decay;
        }
      }
    }
    return buffer;
  }

  let sound = null;
  async function toggleRain() {
    if (sound) {
      const {ctx,out,source} = sound;
      sound = null;
      if (source && ctx.state === 'running') {
        const now = ctx.currentTime;
        out.gain.cancelScheduledValues(now);
        out.gain.setTargetAtTime(0,now,.045);
        source.onended = () => ctx.close().catch(()=>{});
        source.stop(now+.28);
      } else if (ctx.state !== 'closed') await ctx.close().catch(()=>{});
      return false;
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    let session;
    try {
      const ctx = new Audio();
      sound = session = {ctx};
      if (ctx.state !== 'running') await ctx.resume();
      if (sound !== session) return !!sound?.source;
      if (ctx.state !== 'running') throw Error('Audio unavailable');
      const source = ctx.createBufferSource();
      source.buffer = makeRain(ctx);
      source.loop = true;
      const out = ctx.createGain();
      const now = ctx.currentTime;
      out.gain.setValueAtTime(0,now);
      out.gain.linearRampToValueAtTime(.078,now+.65);
      source.connect(out);
      out.connect(ctx.destination);
      source.start();
      Object.assign(session,{source,out});
      return true;
    } catch {
      if (sound === session) sound = null;
      if (session && session.ctx.state !== 'closed') await session.ctx.close().catch(()=>{});
      return !!sound?.source;
    }
  }
  function chime(kind) {
    if (!sound?.source || sound.ctx.state !== 'running' || !['sit','stand'].includes(kind)) return;
    const {ctx,out} = sound;
    const notes = kind === 'sit' ? [392,587.33] : [493.88,329.63];
    notes.forEach((pitch,i) => {
      const t = ctx.currentTime+i*.105;
      const osc = ctx.createOscillator(), env = ctx.createGain();
      osc.frequency.value = pitch;
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(i ? .105 : .14,t+.018);
      env.gain.exponentialRampToValueAtTime(.0001,t+.96);
      osc.connect(env);
      env.connect(out);
      osc.start(t); osc.stop(t+1);
    });
  }

  window.cafeAir = {paint,toggleRain,chime};
})();
