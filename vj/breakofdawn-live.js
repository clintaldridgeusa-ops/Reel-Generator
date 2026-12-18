// Break of Dawn live clips (Clint's 12/18 review). Own code.
//   bdGrid — the square grid from the game's night-mode clip, rebuilt razor sharp on the GPU at output resolution.
//            Cells flip like flip-disc panels on springs, in a wave, every 2 beats; selection handles pop on the hats;
//            a dim back grid moves slower (parallax); the kick contracts it; on each "pull" (the bass boom that collapses
//            into itself) the grid is sucked into the centre; in each of the four breakdowns the camera zooms into a cell
//            and finds the grid again inside it (self-similar, one level per breakdown); cells warm from cream to dawn.
import { build } from "../glsl/chunks.js";

// song map (Break of Dawn, 130 BPM): pulls = [start s, hold s]; breakdown zooms start 96 s + 16 beats * k
export const BD_PULLS = [[51.7, 1.4], [96.0, 1.4], [162.5, 12.5]];
export const BD_BREAKS = [103.4, 110.8, 118.2, 125.5];

const GRID = `uniform float uZ, uLv, uPull, uKick, uHat, uDawn, uBt, uSpb; uniform vec2 uSway;
const float ROWS=6.;
float st(vec2 id, float lv, float n){ if(id.x>=-1.&&id.x<=0.&&id.y>=-1.&&id.y<=0.) return 0.;   // the 2x2 around the zoom corner stays dark: the void the pull falls into
  return step(.58, h21(id*1.37+vec2(lv*17.31, n*3.17))); }
// one cell layer: returns (coverage, shade, handle) for grid coords g at level lv
vec3 layer(vec2 g, float lv){
  vec2 id=floor(g), f=g-id; float bt=uBt, n=floor(bt/2.), u=bt-n*2.;
  float s1=st(id,lv,n), s0=st(id,lv,n-1.);
  float dl=h21(id+lv*7.)*.35+fract((id.x*.07+id.y*.11)+lv*.3)*.45;     // a rolling wave with a little scatter
  float t=max(0.,u-dl); float pk=s1==s0?1.:1.-exp(-6.5*t)*cos(9.*t);   // spring: snaps over, overshoots, settles
  float a=PI*clamp(pk,0.,1.2), w=abs(cos(a)); float on=a<PI*.5?s0:s1;
  vec2 d=abs(f-.5); vec2 fw=fwidth(g);
  float hw=.5*w; float bx=smoothstep(hw+fw.x*.5,hw-fw.x*.5,d.x)*smoothstep(.5+fw.y*.5,.5-fw.y*.5,d.y);
  float ln=1.6*fw.y;                                                    // ink line, ~1.6 px at any zoom
  float edge=max(smoothstep(ln,0.,hw-d.x),smoothstep(ln,0.,.5-d.y));
  float cov=bx*on, shade=(.55+.45*w)*(1.-edge*.85);
  // selection handle on the top-left corner of some lit cells
  float hd=0.; if(s1>.5&&h21(id+n*.5+lv)<.22){ vec2 hc=abs(f-vec2(0.,1.)); float hs=(.055+.03*uHat)*min(1.,pk);
    float hb=smoothstep(hs+fw.x,hs-fw.x,max(hc.x,hc.y)), he=smoothstep(hs+fw.x,hs-fw.x,max(hc.x,hc.y))-smoothstep(hs-ln+fw.x,hs-ln-fw.x,max(hc.x,hc.y));
    hd=hb*(1.+he); }
  return vec3(cov,shade,hd); }
void main(){ vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  // the pull: the frame is sucked into the centre and twisted, darkest at the core
  float r=length(p), pl=uPull; p=rot(pl*1.4*exp(-r*2.5))*p*(1.+pl*(3.2*exp(-r*r*5.)+.5)); p*=1.+.022*uKick;
  vec3 cream=vec3(.95,.92,.86), dawn=mix(vec3(1.,.55,.42),vec3(1.,.86,.55),sat(gl_FragCoord.y/uRes.y));
  vec3 lit=mix(cream,dawn,uDawn*.75);
  // back grid: bigger, dimmer, softer, moves less (parallax)
  vec2 gb=(p+uSway*.35)*3.+vec2(.5); vec2 fb=abs(fract(gb)-.5); vec2 wb=fwidth(gb)*2.5;
  float bl=max(smoothstep(.5-wb.x,.5,fb.x),smoothstep(.5-wb.y,.5,fb.y)); float bf=step(.72,h21(floor(gb)+floor(uBt/8.)*.37));
  vec3 col=vec3(.012,.012,.016)+lit*(bl*.07+bf*.035);
  // front grid, with the zoom into the next level (self-similar at x6)
  vec2 q=(p+uSway)/uZ; vec2 g0=q*ROWS, g1=g0*ROWS;
  vec3 L0=layer(g0,uLv), L1=layer(g1,uLv+1.);
  float vis1=smoothstep(1.4,3.5,uZ), a0=1.-smoothstep(3.,6.,uZ);       // the finer grid comes up behind; the big cells thin out as we pass through them
  col=mix(col,lit*L1.y,L1.x*vis1);
  col=mix(col,lit*L0.y,L0.x*a0);
  float hd=max(L0.z*a0, L1.z*vis1); col=mix(col,lit,clamp(hd,0.,1.)); col=mix(col,vec3(.02),clamp(hd-1.,0.,1.));
  col*=1.-pl*.9*exp(-r*r*18.);                                         // the void at the core of the pull
  col*=1.-.25*smoothstep(.55,1.1,length((gl_FragCoord.xy-.5*uRes)/uRes.y));
  o=vec4(col,1.); }`;

export function BreakOfDawnLive(gx) {
  const pG = gx.program(build(GRID, ["hash"]), "bdGrid");
  const progs = [pG];
  const env = (tt, a, hold) => { const u = tt - a; return u < 0 ? 0 : u < .12 ? u / .12 : u < hold ? 1 - .15 * (u - .12) / hold : Math.max(0, .85 * (1 - (u - hold) / .9)); };
  const gs = { kick: 0, hat: 0, sx: 0, sy: 0, vx: 0, vy: 0, last: 0 };
  const clips = {
    bdGrid(T, d) { const S = d.S, tt = S.tt ?? d.now, dt = Math.min(.05, Math.max(0, d.now - (gs.last || d.now))); gs.last = d.now; const spb = 60 / (S.bpm || 130);
      gs.kick = Math.max(gs.kick * Math.exp(-dt * 9), S.kick ? 1 : 0, d.P > .8 ? d.P : 0); gs.hat = Math.max(gs.hat * Math.exp(-dt * 14), S.hatP || 0);
      // camera sway on a spring, nudged by noise + bass: both layers move, at different rates (parallax)
      const tx = Math.sin(d.now * .23) * .06 + Math.sin(d.now * .51 + 1.3) * .03, ty = Math.sin(d.now * .19 + 2.) * .03;
      gs.vx += ((tx - gs.sx) * 18 - gs.vx * 6) * dt; gs.vy += ((ty - gs.sy) * 18 - gs.vy * 6) * dt; gs.sx += gs.vx * dt; gs.sy += gs.vy * dt;
      let pull = 0; for (const [a, h] of BD_PULLS) pull = Math.max(pull, env(tt, a, h)); if (h0(window.BD_PULL)) pull = window.BD_PULL;
      if (h0(S.tt) && pull > 0) { const sl = 1 + .5 * Math.sin(tt * Math.PI * 2 / spb / 2); pull *= tt > 162 ? .7 + .3 * sl : 1; }   // the long pull pulses slowly
      // breakdown zooms: one full level per breakdown (x6), eased over its 16 beats
      let lv = 0, zp = 0; for (const a of BD_BREAKS) { const u = (tt - a) / (16 * spb); if (u >= 1) lv++; else if (u > 0) zp = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
      if (h0(window.BD_ZOOM)) zp = window.BD_ZOOM;
      const Z = Math.pow(6, zp), dawn = h0(S.tt) ? Math.min(1, S.tt / (S.dur || 251)) : .3;
      gx.pass(pG, T, { uRes: [T.w, T.h], uZ: Z, uLv: lv, uPull: pull, uKick: gs.kick, uHat: gs.hat, uDawn: dawn, uBt: S.beat + S.phase, uSpb: spb, uSway: [gs.sx, gs.sy] }); } };
  const h0 = v => typeof v === "number" && isFinite(v);
  const ok = n => progs.every(p => p.done && p.ok);
  return { progs, ok, clips };
}
