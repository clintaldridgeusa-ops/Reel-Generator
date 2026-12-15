// EXENTERATE (B side) — a CT scan of a boombox. The machine is seen as an X-ray volume; a scan plane sweeps through
// it on the beat and lights up each cross-section in amber. On the drop the boombox is exenterated: its guts
// (speakers, cassette, reels, batteries, board) slide out along their axes and hang in the air, then ease back in.
import { build } from "../glsl/chunks.js";
import { Camera } from "../core/camera.js";
const SCENE = build(`uniform float uScan, uEx, uSpin, uReel; uniform mat3 uRot;
const vec3 XR=vec3(.55,.8,1.), AMB=vec3(1.,.55,.12);
// part ids: 1 shell, 2 speakers, 3 cassette, 4 reels, 5 batteries, 6 board
vec2 box(vec3 p){ float e=uEx; vec2 r=vec2(1e3,0.);
  vec3 q=p; float shell=sdRBox(q,vec3(1.,.5,.26),.08); shell=max(shell,-sdRBox(q,vec3(.94,.44,.2),.06)); // hollow
  float grille=max(abs(length(vec2(abs(q.x)-.58,q.y+.02))-.3)-.01,abs(q.z-.26)-.02); shell=min(shell,grille);
  shell=min(shell,max(abs(length(vec2(q.x,q.y-.62))-.42)-.03,-(q.y-.5))*1.+max(0.,abs(q.z)-.05)); // handle
  r=opU(r,vec2(shell,1.));
  vec3 s=q; s.x=abs(s.x)-.58; s.z-=.1+e*.9; s.x+=e*.4; float cone=max(abs(length(s.xy)-(.26-.25*(s.z+.1)))-.012,abs(s.z+.04)-.09); cone=min(cone,sdCyl(s.xzy-vec3(0.,-.12,0.),.1,.05)); // cone + magnet
  r=opU(r,vec2(cone,2.));
  vec3 c=q-vec3(0.,.2+e*.85,.05); float cas=sdRBox(c,vec3(.25,.16,.03),.01); cas=max(cas,-sdRBox(c,vec3(.23,.14,.02),.01)); r=opU(r,vec2(cas,3.));
  vec3 rl=c; rl.x=abs(rl.x)-.1; rl.xy=rot(uReel)*rl.xy; float reel=max(abs(length(rl.xy)-.045-.02*e)-.012,abs(rl.z)-.012); float spk; vec2 pr=pmod(rl.xy,6.,spk); reel=min(reel,max(sdBox2(pr-vec2(.03,0.),vec2(.02,.004)),abs(rl.z)-.01));
  // the tape itself: a ribbon that unspools between the reels on the drop
  vec3 tp=c-vec3(0.,-.09-e*.5,0.); float tape=max(abs(tp.y+.12*e*sin(tp.x*8.+uTime*2.))-.002,abs(tp.x)-.2-e*.6); tape=max(tape,abs(tp.z)-.008); r=opU(r,vec2(min(reel,tape),4.));
  vec3 b=q-vec3(0.,-.33-e*.8,0.); b.x=b.x-.16*clamp(floor(b.x/.16+.5),-2.,2.); float bat=sdCyl(b.yxz,.055,.15); bat=sdCyl(b.xzy,.055,.065); r=opU(r,vec2(bat,5.));
  vec3 pb=q-vec3(0.,0.,-.12-e*.9); float board=sdBox(pb,vec3(.8,.35,.01)); vec2 g=abs(fract(pb.xy*vec2(14.,10.))-.5); float chip=sdBox(vec3(abs(pb.x)-.2,pb.y-.05,pb.z-.03),vec3(.1,.07,.02)); board=min(board,chip);
  r=opU(r,vec2(board,6.)); return r; }
float dens(float m){ return m==1.?.22:m==2.?1.1:m==3.?.9:m==4.?1.6:m==5.?2.6:1.; }
vec3 partCol(float m){ return m==5.?vec3(1.,.9,.8):m==4.?vec3(.8,.95,1.):m==2.?vec3(.7,.85,1.):XR; }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv); vec3 lo=uRot*ro, ld=uRot*rd; // object space
  vec3 col=vec3(.004,.006,.01); float depth=0.;
  // X-ray: integrate material density along the ray inside the bounding box
  vec3 bmin=vec3(-2.2,-1.6,-1.6), bmax=vec3(2.2,1.9,1.6); vec3 t0=(bmin-lo)/ld, t1=(bmax-lo)/ld; vec3 tn=min(t0,t1), tf=max(t0,t1); float a=max(max(tn.x,tn.y),max(tn.z,0.)), b=min(min(tf.x,tf.y),tf.z);
  if(b>a){ float acc=0.; vec3 tint=vec3(0.); float st=(b-a)/60.; float t=a+st*h21(gl_FragCoord.xy);
    for(int i=0;i<60;i++){ vec3 p=lo+ld*t; vec2 h=box(p); float inside=smoothstep(.006,-.006,h.x); float edge=exp(-abs(h.x)*120.)*.5; float w=(inside*dens(h.y)+edge)*st*3.;
      acc+=w; tint+=partCol(h.y)*w; t+=st; }
    col+=(tint/max(acc,1e-3))*(1.-exp(-acc*1.3))*1.; depth=a+(b-a)*.5; }
  // the scan plane: a moving slice in object space; its cross-section glows amber
  float ts=(uScan-lo.z)/ld.z; if(ts>0.){ vec3 sp=lo+ld*ts; if(abs(sp.x)<1.25&&abs(sp.y)<.95){ vec2 h=box(sp); float cont=exp(-abs(h.x)*160.); float fill=smoothstep(.004,-.004,h.x);
      col+=AMB*(cont*2.5+fill*.18*(.6+.4*sin(sp.y*300.))); col+=AMB*.012; float fr=max(abs(sp.x)-1.25,abs(sp.y)-.95); col+=AMB*exp(-abs(fr)*200.)*.6;
      vec2 gg=abs(fract(sp.xy*5.)-.5); col+=AMB*.02*step(.485,max(gg.x,gg.y)); } }
  o=vec4(col,depth); }`, ["hash", "noise", "sdf", "cam"]);
export default {
  id: "exenterate", n: "B4", title: "EXENTERATE", track: "Exenterate", energy: .8, phrase: 48,
  concept: "A CT scan of a boombox. The machine floats as an X-ray volume while a scan plane sweeps through it on the beat, lighting each cross-section in amber. On the drop the boombox is exenterated: speakers, cassette, reels, batteries and board slide out along their axes and hang in the air, the tape unspooling between them, then everything eases back home.",
  tech: "density-integrated X-ray volume over a multi-part SDF (60 steps, jittered), per-part attenuation + tint, analytic scan-plane slice with contour glow and fill, spring-driven explode on the drop, HUD on the type layer",
  post: { exposure: 1.2, bloom: .8, halation: .3, halTint: [1, .6, .2], vignette: .55, grain: .05, ca: .2, sat: 1 },
  create(E) { const gx = E.gx, pS = gx.program(SCENE, "exenterate"), cam = new Camera({ pos: [0, .3, 4.2], ta: [0, 0, 0], k: 1, hand: .006 });
    let ex = 0, ev = 0, spin = 0, scan = 0, reel = 0, slice = 0;
    return { progs: [pS],
      frame(ctx, out) { const { c, S, dt, t } = ctx; const tgt = S.drop < 6 ? 1 : 0; ev += ((tgt - ex) * 40 - ev * 9) * dt; ex += ev * dt;
        spin += dt * (.18 + S.hype * .25); reel += dt * (2 + S.hype * 6);
        const ph = (S.beat % 4 + S.phase) / 4; scan = Math.cos(ph * Math.PI * 2) * .9; slice = Math.floor((scan + 1) * 256);
        const ca = Math.cos(spin), sa = Math.sin(spin), ct = Math.cos(.35), st = Math.sin(.35);
        const rot = [ca, -sa * st, sa * ct, 0, ct, st, -sa, -ca * st, ca * ct]; // yaw then a fixed tilt (column-major mat3)
        const U = { ...c, ...cam.update({ pos: [0, .2, 4.3 - S.hype * .6 + ex * .8], ta: [0, .05, 0], focal: 1.9 }, t, dt, S) };
        gx.pass(pS, out, { ...U, uScan: scan, uEx: Math.max(0, ex), uSpin: spin, uReel: reel, uRot: rot }); return out; },
      overlay(g, ctx) { const W = g.canvas.width, H = g.canvas.height, s = H / 1080; g.save(); g.fillStyle = "rgba(255,170,60,.8)"; g.font = `${15 * s}px ui-monospace, Menlo, monospace`;
        g.fillText(`SLICE ${String(slice).padStart(3, "0")} / 512    ${(scan * 120).toFixed(1)} mm`, 50 * s, 60 * s); g.fillText(ex > .3 ? "EXENTERATE" : "SCAN", 50 * s, 84 * s);
        g.fillText(`${Math.round(ctx.S.bpm || 144)} BPM`, W - 160 * s, 60 * s); g.restore(); } }; }
};
