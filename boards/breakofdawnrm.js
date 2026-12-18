// BREAK OF DAWN (B side) — a flyover across op-art hills that runs the length of the track. It starts as a black and
// white zebra-striped night; as the song plays the sun comes up and the stripes take on the dawn. A ring of
// pixel pointing-hand cursors turns in the sky like a clock that only points one way: forward.
import { build } from "../glsl/chunks.js";
import { Camera } from "../core/camera.js";
const SCENE = build(`uniform float uProg, uFly, uWarp; uniform vec3 uSunDir;
float H(vec2 q){ float h=pow(ridged3(vec3(q*.09,0.),5),1.6)*7.; h+=fbm2(q*.5,3)*.5-1.; return h; }
vec2 map(vec3 p){ return vec2((p.y-H(p.xz))*.4,1.); }
vec3 dawn(float y, float pr){ // sky ramp keyed by progress: night -> indigo -> rose -> gold
  vec3 night=mix(vec3(.0),vec3(.06),y), ind=mix(vec3(.12,.1,.35),vec3(.02,.02,.08),y), rose=mix(vec3(.95,.35,.4),vec3(.18,.12,.4),y), gold=mix(vec3(1.,.62,.25),vec3(.3,.5,.95),y);
  vec3 c=mix(night,ind,smoothstep(.15,.4,pr)); c=mix(c,rose,smoothstep(.4,.7,pr)); return mix(c,gold,smoothstep(.7,.95,pr)); }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv); float y=sat(rd.y*2.5);
  vec3 sky=dawn(y,uProg); float sd=max(dot(rd,uSunDir),0.); vec3 sunC=mix(vec3(1.,.35,.2),vec3(1.,.9,.7),uProg);
  sky+=sunC*(pow(sd,1500.)*14.+pow(sd,40.)*.35)*smoothstep(.25,.6,uProg);
  // night stars on the op-art sky: concentric rings around the zenith, fading as dawn comes
  float ring=step(.5,fract(length(rd.xz/max(rd.y,.05))*1.5-uFly*.02)); sky=mix(sky,sky+.1,ring*(1.-smoothstep(.3,.6,uProg))*y);
  vec3 col=sky; float depth=60.;
  vec2 h=march(ro,rd,70.,1.,150);
  if(h.x>0.){ vec3 p=ro+rd*h.x; depth=h.x; vec3 n=calcN(p,.01*h.x*.1+.002);
    // zebra contour stripes that melt with the warp
    float hh=p.y+.25*sin(p.x*.4+uWarp)+.25*sin(p.z*.3-uWarp*.7); float st=fract(hh*3.2); float aa=fwidth(hh*3.2)*1.5; float zeb=smoothstep(.5-aa,.5+aa,st)*smoothstep(1.,1.-aa,st)+smoothstep(aa,0.,st);
    zeb=1.-sat(zeb); vec3 ink=vec3(.02), page=vec3(.92);
    vec3 tint=mix(vec3(1.),dawn(.3,uProg)*1.6+.2,smoothstep(.2,.8,uProg)); vec3 base=mix(ink,page*tint,zeb);
    float dif=max(dot(n,uSunDir),0.); float lit=mix(.7,.35+.9*dif,smoothstep(.3,.8,uProg));
    col=base*lit; col+=sunC*pow(1.-max(dot(-rd,n),0.),5.)*.6*smoothstep(.4,.9,uProg);
    col=mix(col,dawn(.05,uProg)+sunC*pow(sd,8.)*.5*smoothstep(.3,.7,uProg),(1.-exp(-h.x*.02))*.85); }
  o=vec4(col*1.2,depth); }`, ["hash", "noise", "rm", "cam"]);
// pixel pointing-hand cursor, 12x16, original sprite
const HAND = ["....##......", "...#..#.....", "...#..#.....", "...#..#.....", "...#..###...", "...#..#..##.", ".###..#..#.#", "#..#..#..#..#", "#..#........#", ".#..........#", "..#.........#", "..#........#.", "...#.......#.", "...#......#..", "....#.....#..", "....######..."];
export default {
  id: "breakofdawnrm", n: "B1", title: "BREAK OF DAWN", track: "Break of Dawn", energy: .45, phrase: 96,
  concept: "A flyover across op-art hills that runs the length of the track. It starts as a black-and-white zebra-striped night; as the song plays the sun comes up and the stripes take on the dawn. A ring of pixel pointing-hand cursors turns in the sky, a clock that only points forward.",
  tech: "ridged heightfield raymarch, contour zebra stripes with analytic AA and a melt warp, sky ramp keyed to track progress, sun disc + scatter, aerial perspective into the dawn colour, sprite cursors on the type layer",
  post: { exposure: 1.05, bloom: .6, halation: .3, halTint: [1, .6, .4], vignette: .5, grain: .04, aperture: .25, focus: 10, sat: 1 },
  create(E) { const gx = E.gx, pS = gx.program(SCENE, "breakofdawn"), cam = new Camera({ pos: [0, 6.5, 0], ta: [0, 5, -10], k: .8, hand: .02 });
    let fly = 0, warp = 0, prog = 0; const progOf = (ctx) => { const a = E.audio; if (a && a.el && a.el.duration) return a.el.currentTime / a.el.duration; return (ctx.S.beat % 384) / 384; };
    return { progs: [pS],
      frame(ctx, out) { const { c, S, dt, t } = ctx; const pg = progOf(ctx); prog = Math.abs(pg - prog) > .1 ? pg : prog + (pg - prog) * Math.min(1, dt * 2);
        fly += dt * (2.5 + S.hype * 6 + (S.drop < 2 ? 8 * (2 - S.drop) : 0)); warp += dt * (.2 + S.bass * .8);
        const x = Math.sin(fly * .03) * 6, z = -fly; const gy = 6.5 + Math.sin(fly * .05) * 1.2;
        const U = { ...c, ...cam.update({ pos: [x, gy, z], ta: [x + Math.sin(fly * .03 + .5) * 3, gy - 1.6, z - 10], focal: 1.5, roll: Math.cos(fly * .03) * .12 }, t, dt, S) };
        const sa = -.06 + prog * .24; gx.pass(pS, out, { ...U, uProg: prog, uFly: fly, uWarp: warp, uSunDir: [0, Math.sin(sa), -Math.cos(sa)] }); return out; },
      overlay(g, ctx) { const W = g.canvas.width, Hh = g.canvas.height, s = Math.max(2, Math.round(Hh / 270)), cx = W * .5, cy = Hh * .22, R = Hh * .16, n = 12, t = ctx.t;
        const p = prog, ink = p < .5 ? "rgba(240,240,240,.85)" : `rgba(${255},${Math.round(200 + 40 * p)},${Math.round(150 + 60 * p)},.85)`;
        for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t * (.15 + ctx.S.hype * .3); const x = cx + Math.cos(a) * R * 1.6, y = cy + Math.sin(a) * R * .55;
          g.save(); g.translate(x, y); g.rotate(a + 1.57); g.fillStyle = ink; const k = .4 + .6 * Math.max(0, Math.sin(a)); g.globalAlpha = .25 + .75 * k;
          for (let r = 0; r < 16; r++) for (let q = 0; q < 12; q++) if (HAND[r][q] === "#") g.fillRect((q - 6) * s, (r - 8) * s, s, s); g.restore(); } } }; }
};
