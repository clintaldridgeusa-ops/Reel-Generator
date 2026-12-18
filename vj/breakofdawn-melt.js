// Break of Dawn: bdMelt, the melting zebra smiley rebuilt HD (Clint 12/18: loves the layering + the splash, hates the low res and the
// diagonal slab background -> black void; "something fun in the corners" with his window/star-flower icon). Own code.
//   A thick smiley disc whose extruded slices (white stripes) fan out as the head sways in 3D: bass spreads them, kicks snap them shut.
//   Eyes hold live warped zebra stripes; on kicks the zebra liquid erupts out of the eyes as metaball drops (they neck off, arc under
//   gravity and fall back in); big hits throw a crown; pulls suck every drop back. The chin drips slowly, faster on the drops.
//   Corners: his window icon pops open, one corner per 4 beats around the frame; all four at once on a drop.
import { build } from "../glsl/chunks.js";
import { BD_PULLS } from "./breakofdawn-live.js";
import { BD_ICONS } from "../assets/img/bd-icons.js";

const ND = 18;
const FS = `uniform float uT, uTilt, uSpread, uBass, uDrip, uDawn; uniform vec2 uSway, uC; uniform vec4 uD[${ND}]; uniform vec4 uWin[4]; uniform sampler2D tI;
float smin(float a, float b, float k){ float h=sat(.5+.5*(b-a)/k); return mix(b,a,h)-k*h*(1.-h); }
float ell(vec2 p, vec2 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-5); }
float zeb(vec2 p){ p*=22.; float f=sin(p.x*.5+sin(p.y*.7+uT*.7)*2.2)+sin(p.y*.6-uT*.42+cos(p.x*.4+uT*.2)*1.8)+uBass*.6; return sin(f*8.+uT*1.5); }
vec2 eyeC(float s){ return vec2(s<.5?-.105:.095,.085); }
void main(){ vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y; float px=1./uRes.y;
  vec3 col=vec3(0.);
  vec3 cream=mix(vec3(.97,.96,.94),vec3(1.,.86,.7),uDawn*.7), ink=vec3(0.);
  vec2 hp=rot(uTilt)*(p-uC); float R=.29;
  // extruded slices, back to front: white stripe rims fanning out along the sway
  for(int k=9;k>=1;k--){ float fk=float(k); vec2 o=uSway*fk*uSpread; float d=length((hp-o)*vec2(1.,1.04))-R;
    float c=smoothstep(px,-px,d); col=mix(col, (k%2==1)?cream*(1.-fk*.05):ink, c); }
  // front face + chin drips (smooth union), white rim line so it reads on black
  float face=length(hp*vec2(1.,1.04))-R;
  for(int j=0;j<5;j++){ float fj=float(j), x=-.17+fj*.085+.02*sin(fj*3.1), L=uDrip*(.35+.65*fract(fj*.618+.2))*(.06+.05*sin(fj*1.7+1.));
    vec2 q=hp-vec2(x,-R*.93-L*.5); float cap=length(vec2(q.x,max(abs(q.y)-L*.5,0.)))-.016*(1.+.4*step(q.y,-L*.5+.02));
    face=smin(face,cap,.035); }
  col=mix(col,ink,smoothstep(px,-px,face));
  col=mix(col,cream,smoothstep(px*1.2,-px*1.2,abs(face)-.0035));
  // the smile: stacked stripes of decreasing width
  vec2 sq=hp-vec2(-.005,.0); float sa=clamp(atan(sq.y,sq.x),-2.77,-.37), sd=length(sq-.165*vec2(cos(sa),sin(sa)));
  for(int k=0;k<6;k++){ float w=.024-float(k)*.0036; col=mix(col,(k%2==0)?cream:ink,smoothstep(px,-px,sd-w)); }
  // eyes + zebra liquid: eye ellipses merged with the flying drops (metaballs), filled with live stripes
  float liq=1e3;
  for(int s=0;s<2;s++){ liq=min(liq,ell(hp-eyeC(float(s)),vec2(.052,.078))); }
  for(int i=0;i<${ND};i++){ vec4 d=uD[i]; if(d.z<=0.) continue; vec2 q=hp-d.xy; float st=clamp(d.w,1.,2.2);
    float dd=length(q*vec2(st,1./st))-d.z; liq=smin(liq,dd,.03); }
  float z=zeb(hp); float zs=smoothstep(-1.,1.,z/max(fwidth(z),1e-4));
  float inL=smoothstep(px,-px,liq);
  col=mix(col,mix(ink,cream,zs),inL);
  col=mix(col,cream,smoothstep(px*1.2,-px*1.2,abs(liq)-.003));
  // corner popups: his window icon (atlas cell 3), sharp fields
  for(int k=0;k<4;k++){ vec4 w=uWin[k]; if(w.z<=.001) continue; vec2 q=(p-w.xy)/w.z; q=rot(w.w)*q;
    if(abs(q.x)<.5&&abs(q.y)<.5){ vec2 uv=vec2((3.+q.x+.5)/4.,.5-q.y); vec4 t=texture(tI,uv);
      float aS=sat((t.r-.5)/max(fwidth(t.r),1e-4)+.5), aF=min(sat((t.g-.5)/max(fwidth(t.g),1e-4)+.5),aS);
      col=mix(col,ink,aS); col=mix(col,cream,aF); } }
  o=vec4(col,1.); }`;

export function BreakOfDawnMelt(gx) {
  const gl = gx.gl, pM = gx.program(build(FS, []), "bdMelt"), progs = [pM];
  const tI = gl.createTexture(); let iconsIn = false;
  { const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, tI); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); iconsIn = true; }; im.src = BD_ICONS.atlas; }
  const env = (tt, a, hold) => { const u = tt - a; return u < 0 ? 0 : u < .12 ? u / .12 : u < hold ? 1 - .15 * (u - .12) / hold : Math.max(0, .85 * (1 - (u - hold) / .9)); };
  const sp = x => x <= 0 ? 0 : 1 - Math.exp(-5 * x) * (Math.cos(7 * x) + 5 / 7 * Math.sin(7 * x));
  const drops = [], st = { last: -1, kPrev: 0, spread: 1, sv: 0, drip: 0, T: 0, dropPrev: 999 }, buf = new Float32Array(ND * 4), wb = new Float32Array(16);
  const EYES = [[-.105, .085], [.095, .085]];
  const spawn = (n, pow) => { for (let i = 0; i < n; i++) { if (drops.length >= ND) drops.shift(); const e = EYES[(Math.random() * 2) | 0], a = (Math.random() - .5) * 1.4;
    drops.push({ x: e[0] + Math.sin(a) * .03, y: e[1] + .06, vx: Math.sin(a) * (.12 + .25 * Math.random()) * pow, vy: (.55 + .45 * Math.random()) * pow, r: .012 + .02 * Math.random() * Math.min(1.4, pow) }); } };
  function bdMelt(T, d) { const S = d.S, now = d.now, hy = d.hy || 0, P = d.P || 0, tt = S.tt ?? now, beats = S.beat + (S.phase || 0);
    const dt = st.last < 0 || now < st.last ? 0 : Math.min(.05, now - st.last); if (st.last < 0 || now - st.last > 1) drops.length = 0; st.last = now; st.T += dt;
    let pull = 0; for (const [a, h] of BD_PULLS) pull = Math.max(pull, env(tt, a, h)); if (typeof window.BD_PULL === "number") pull = window.BD_PULL;
    const kick = S.kick || P > .8 ? 1 : 0; if (kick && !st.kPrev) { spawn(3 + Math.round(hy * 3), .9 + hy * .5); st.sv -= 2.5; } st.kPrev = kick;
    const dropHit = (S.drop ?? 999) < st.dropPrev && (S.drop ?? 999) < .2; if (dropHit) spawn(ND, 1.7); st.dropPrev = S.drop ?? 999;
    // drops: gravity, fall back into the eyes; pulls suck them home
    for (let i = drops.length - 1; i >= 0; i--) { const q = drops[i];
      if (pull > .05) { q.vx += (-q.x * 6 - q.vx * 3) * pull * dt; q.vy += ((.08 - q.y) * 6 - q.vy * 3) * pull * dt; } else q.vy -= 1.6 * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; if ((q.y < .1 && q.vy < 0) || q.y < -.6) drops.splice(i, 1); }
    buf.fill(0); drops.forEach((q, i) => buf.set([q.x, q.y, q.r, 1 + Math.min(1.2, Math.abs(q.vy) * 1.4)], i * 4));
    // slice spread: bass opens the stack, kicks snap it shut (spring)
    st.sv += ((.8 + (S.bass || 0) * .9 + hy * .3 - st.spread) * 30 - st.sv * 7) * dt; st.spread += st.sv * dt;
    st.drip = Math.min(1, st.drip + dt * (.02 + ((S.drop ?? 99) < 4 ? .3 : 0)));
    const sw = Math.sin(now * .55) * 1.1, sway = [Math.sin(sw) * .0075, -.0062 - Math.cos(sw) * .0015];
    // corner popups: one corner per 4 beats, clockwise; all four after a drop
    const C = [[-.8, .33], [.8, .33], [.8, -.33], [-.8, -.33]], aspect = T.w / T.h, cur = Math.floor(beats / 4) % 4, all = (S.drop ?? 99) < 3;
    for (let k = 0; k < 4; k++) { const on = all || k === cur, u = on ? sp(((beats % 4) * 60 / (S.bpm || 130)) / .5) : 0, sz = .2 * (all ? sp((S.drop ?? 0) / .5) : u);
      wb.set([Math.sign(C[k][0]) * (aspect / 2 - .16), Math.sign(C[k][1]) * .34, Math.max(0, sz), (k % 2 ? -.08 : .08)], k * 4); }
    const dawn = typeof S.tt === "number" ? Math.min(1, S.tt / (S.dur || 251)) : .3;
    gx.pass(pM, T, { uRes: [T.w, T.h], uT: st.T, uTilt: -.22 + Math.sin(now * .4) * .06, uSpread: Math.min(1.8, Math.max(.2, st.spread)), uBass: S.bass || 0, uDrip: st.drip, uDawn: dawn,
      uSway: sway, uC: [.02, -.06 + P * .006], uD: buf, uWin: wb, tI }); }
  return { progs, ok: () => iconsIn && progs.every(p => p.done && p.ok), clips: { bdMelt } };
}
