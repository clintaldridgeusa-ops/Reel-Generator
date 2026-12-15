// REEL post/post.js — the finishing stack every board goes through.
// scene (linear HDR, alpha = view depth or 0) → [DOF] → bloom (dual-filter pyramid) → grade → screen (sRGB)
// Grade is per board (controlled palettes): exposure, tonemap, lift/gamma/gain, saturation, split tone, halation, CA, vignette, grain.
import { build } from "../glsl/chunks.js";
const HALF = { half: true };
export const POST_DEFAULTS = { exposure: 1, bloom: .6, bloomKnee: .8, halation: .35, halTint: [1, .45, .2], ca: .4, vignette: .35, grain: .04,
  lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1], sat: 1, splitShadow: [0, 0, 0], splitHigh: [0, 0, 0], tonemap: 1, aperture: 0, focus: 4, flash: 0, dim: 0 };

const DOWN = build(`uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uKnee, uFirst;
vec3 pre(vec3 c){ if(uFirst<.5) return c; float l=max(c.r,max(c.g,c.b)); float s=sat((l-uKnee+.25)/.5); s=s*s*.5; return c*max(s, l-uKnee)/max(l,1e-4); }
void main(){ vec2 h=uTexel*.5; vec3 c=pre(texture(tSrc,vUv).rgb)*4.;
  c+=pre(texture(tSrc,vUv-h).rgb)+pre(texture(tSrc,vUv+h).rgb)+pre(texture(tSrc,vUv+vec2(h.x,-h.y)).rgb)+pre(texture(tSrc,vUv-vec2(h.x,-h.y)).rgb);
  o=vec4(c/8.,1.); }`);
const UP = build(`uniform sampler2D tSrc, tBase; uniform vec2 uTexel;
void main(){ vec2 h=uTexel*.5; vec3 c=vec3(0);
  c+=texture(tSrc,vUv+vec2(-h.x*2.,0.)).rgb+texture(tSrc,vUv+vec2(h.x*2.,0.)).rgb+texture(tSrc,vUv+vec2(0.,-h.y*2.)).rgb+texture(tSrc,vUv+vec2(0.,h.y*2.)).rgb;
  c+=(texture(tSrc,vUv+vec2(-h.x,h.y)).rgb+texture(tSrc,vUv+vec2(h.x,h.y)).rgb+texture(tSrc,vUv+vec2(h.x,-h.y)).rgb+texture(tSrc,vUv+vec2(-h.x,-h.y)).rgb)*2.;
  o=vec4(c/12.+texture(tBase,vUv).rgb,1.); }`);
// depth of field: golden-angle gather, CoC from alpha depth
const DOF = build(`uniform sampler2D tSrc; uniform float uAperture, uFocus;
float coc(float d){ return d<=0.?0.:clamp(abs(d-uFocus)/max(d,1e-3)*uAperture,0.,1.); }
void main(){ vec4 c0=texture(tSrc,vUv); float r0=coc(c0.a); if(uAperture<=0.){ o=c0; return; }
  vec3 acc=c0.rgb; float w=1.; float R=r0*uRes.y*.035; const float GA=2.39996323;
  for(int i=1;i<36;i++){ float fi=float(i); float r=sqrt(fi/36.)*R; vec2 off=vec2(cos(fi*GA),sin(fi*GA))*r/uRes; vec4 s=texture(tSrc,vUv+off); float rs=coc(s.a)*uRes.y*.035;
    float ww=smoothstep(r-1.,r+1.,max(rs, s.a>c0.a?R:0.)); acc+=s.rgb*ww; w+=ww; }
  o=vec4(acc/w,c0.a); }`);
const FINAL = build(`uniform sampler2D tSrc, tBloom, tType; uniform float uExposure, uBloom, uHal, uCA, uVig, uGrain, uSat, uTonemap, uFlash, uDim, uHasType;
uniform vec3 uHalTint, uLift, uGamma, uGain, uSplitS, uSplitH;
vec3 aces(vec3 x){ const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777); const mat3 O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
  vec3 v=I*x; vec3 a=v*(v+.0245786)-.000090537, b=v*(.983729*v+.4329510)+.238081; return clamp(O*(a/b),0.,1.); }
vec3 soft(vec3 c){ return c/(1.+c*.25); }
void main(){ vec2 d=vUv-.5; float ca=uCA*.004*dot(d,d)*4.;
  vec3 c=vec3(texture(tSrc,vUv+d*ca).r, texture(tSrc,vUv).g, texture(tSrc,vUv-d*ca).b);
  vec3 bl=texture(tBloom,vUv).rgb; c+=bl*uBloom; c+=bl*uHalTint*uHal*smoothstep(0.,1.5,bl.r+bl.g);
  c*=uExposure; c+=uFlash;
  c = uTonemap>1.5 ? soft(c) : uTonemap>.5 ? aces(c) : clamp(c,0.,1.);
  float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uSat);
  c+=uSplitS*(1.-l)*(1.-l)*.15+uSplitH*l*l*.15;
  c=pow(max(vec3(0.),c*uGain+uLift*(1.-c)),1./uGamma);
  c*=1.-uVig*smoothstep(.2,.95,length(d*vec2(1.,.8))*1.4); c*=1.-uDim;
  c=pow(c,vec3(1./2.2));
  c+=(h21(gl_FragCoord.xy+fract(uTime*13.)*97.)-.5)*uGrain + (h21(gl_FragCoord.xy*1.7+3.)-.5)/255.;
  if(uHasType>.5){ vec4 t=texture(tType,vec2(vUv.x,vUv.y)); c=mix(c,t.rgb,t.a); }
  o=vec4(c,1.); }`, ["hash"]);

export class Post {
  constructor(gx) { this.gx = gx; this.p = { down: gx.program(DOWN, "bloomDown"), up: gx.program(UP, "bloomUp"), dof: gx.program(DOF, "dof"), fin: gx.program(FINAL, "final") }; this.levels = []; this.w = 0; }
  get progs() { return Object.values(this.p); }
  resize(w, h) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.levels.forEach(l => l.dispose()); this.levels = []; this.dofT && this.dofT.dispose();
    let lw = w >> 1, lh = h >> 1; for (let i = 0; i < 6 && lw > 8; i++) { this.levels.push(this.gx.target(lw, lh, HALF)); lw >>= 1; lh >>= 1; }
    this.ups = this.levels.slice(0, -1).map(l => this.gx.target(l.w, l.h, HALF)); this.dofT = this.gx.target(w, h, HALF); }
  run(src, P, common, typeTex) { const gx = this.gx, p = { ...POST_DEFAULTS, ...P }; this.resize(src.w, src.h);
    let s = src; if (p.aperture > 0) { gx.pass(this.p.dof, this.dofT, { ...common, tSrc: src, uAperture: p.aperture, uFocus: p.focus }); s = this.dofT; }
    let prev = s; this.levels.forEach((L, i) => { gx.pass(this.p.down, L, { ...common, tSrc: prev, uTexel: [1 / prev.w, 1 / prev.h], uKnee: p.bloomKnee, uFirst: i === 0 ? 1 : 0 }); prev = L; });
    let up = this.levels[this.levels.length - 1]; for (let i = this.levels.length - 2; i >= 0; i--) { gx.pass(this.p.up, this.ups[i], { ...common, tSrc: up, tBase: this.levels[i], uTexel: [1 / up.w, 1 / up.h] }); up = this.ups[i]; }
    gx.pass(this.p.fin, null, { ...common, tSrc: s, tBloom: up, tType: typeTex || up, uHasType: typeTex ? 1 : 0, uExposure: p.exposure, uBloom: p.bloom * .25, uHal: p.halation, uHalTint: p.halTint, uCA: p.ca, uVig: p.vignette, uGrain: p.grain,
      uSat: p.sat, uTonemap: p.tonemap, uLift: p.lift, uGamma: p.gamma, uGain: p.gain, uSplitS: p.splitShadow, uSplitH: p.splitHigh, uFlash: p.flash, uDim: p.dim }); }
}
