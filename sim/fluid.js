// REEL sim/fluid.js — stable-fluids solver (semi-Lagrangian advection, vorticity confinement, Jacobi pressure).
// Structure follows the well-known Stam method; written from scratch for REEL (reference studied: PavelDoGreat/WebGL-Fluid-Simulation, MIT).
// The board drives it with splat() calls and/or a GLSL force field: `vec2 fieldForce(vec2 uv)` (added to velocity each step).
import { build } from "../glsl/chunks.js";
const H = ["hash", "noise", "curl"];
export class Fluid {
  constructor(gx, w, h, dyeW, dyeH, { field = "vec2 fieldForce(vec2 uv){ return vec2(0.); }" } = {}) { this.gx = gx;
    const o = { half: true }; this.vel = gx.pingpong(w, h, o); this.dye = gx.pingpong(dyeW, dyeH, o); this.pres = gx.pingpong(w, h, o); this.div = gx.target(w, h, o); this.curlT = gx.target(w, h, o);
    const P = (s, n) => gx.program(build(s, H), n);
    this.pAdv = P(`uniform sampler2D tVel, tSrc; uniform vec2 uTexel; uniform float uDt, uDiss; void main(){ vec2 c=vUv-uDt*texture(tVel,vUv).xy*uTexel; vec4 r=texture(tSrc,c)/(1.+uDiss*uDt); o=(any(isnan(r))||any(isinf(r)))?vec4(0):r; }   /* a NaN cell never heals: it would sit there as a black square */`, "fAdv");
    this.pCurl = P(`uniform sampler2D tVel; uniform vec2 uTexel; void main(){ float L=texture(tVel,vUv-vec2(uTexel.x,0)).y, R=texture(tVel,vUv+vec2(uTexel.x,0)).y, T=texture(tVel,vUv+vec2(0,uTexel.y)).x, B=texture(tVel,vUv-vec2(0,uTexel.y)).x; o=vec4(.5*(R-L-T+B),0,0,1); }`, "fCurl");
    this.pVort = P(`uniform sampler2D tVel, tCurl; uniform vec2 uTexel; uniform float uCurl, uDt; ${field}
void main(){ float L=texture(tCurl,vUv-vec2(uTexel.x,0)).x, R=texture(tCurl,vUv+vec2(uTexel.x,0)).x, T=texture(tCurl,vUv+vec2(0,uTexel.y)).x, B=texture(tCurl,vUv-vec2(0,uTexel.y)).x, C=texture(tCurl,vUv).x;
  vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L)); f/=length(f)+1e-4; f*=uCurl*C; f.y*=-1.; vec2 v=texture(tVel,vUv).xy+(f+fieldForce(vUv))*uDt; o=vec4(clamp(v,-1000.,1000.),0,1); }`, "fVort");
    this.pDiv = P(`uniform sampler2D tVel; uniform vec2 uTexel; void main(){ float L=texture(tVel,vUv-vec2(uTexel.x,0)).x, R=texture(tVel,vUv+vec2(uTexel.x,0)).x, T=texture(tVel,vUv+vec2(0,uTexel.y)).y, B=texture(tVel,vUv-vec2(0,uTexel.y)).y;
  vec2 C=texture(tVel,vUv).xy; if(vUv.x-uTexel.x<0.)L=-C.x; if(vUv.x+uTexel.x>1.)R=-C.x; if(vUv.y+uTexel.y>1.)T=-C.y; if(vUv.y-uTexel.y<0.)B=-C.y; o=vec4(.5*(R-L+T-B),0,0,1); }`, "fDiv");
    this.pPres = P(`uniform sampler2D tP, tDiv; uniform vec2 uTexel; void main(){ float L=texture(tP,vUv-vec2(uTexel.x,0)).x, R=texture(tP,vUv+vec2(uTexel.x,0)).x, T=texture(tP,vUv+vec2(0,uTexel.y)).x, B=texture(tP,vUv-vec2(0,uTexel.y)).x; o=vec4((L+R+B+T-texture(tDiv,vUv).x)*.25,0,0,1); }`, "fPres");
    this.pGrad = P(`uniform sampler2D tP, tVel; uniform vec2 uTexel; void main(){ float L=texture(tP,vUv-vec2(uTexel.x,0)).x, R=texture(tP,vUv+vec2(uTexel.x,0)).x, T=texture(tP,vUv+vec2(0,uTexel.y)).x, B=texture(tP,vUv-vec2(0,uTexel.y)).x; o=vec4(texture(tVel,vUv).xy-vec2(R-L,T-B),0,1); }`, "fGrad");
    this.pSplat = P(`uniform sampler2D tSrc; uniform vec2 uPt; uniform vec3 uCol; uniform float uRad, uAsp; void main(){ vec2 p=vUv-uPt; p.x*=uAsp; vec3 s=exp(-dot(p,p)/uRad)*uCol; o=vec4(texture(tSrc,vUv).xyz+s,1); }`, "fSplat");
    this.pScale = P(`uniform sampler2D tSrc; uniform float uK; void main(){ o=texture(tSrc,vUv)*uK; }`, "fScale"); }
  get progs() { return [this.pAdv, this.pCurl, this.pVort, this.pDiv, this.pPres, this.pGrad, this.pSplat, this.pScale]; }
  splat(c, x, y, dx, dy, col, rad = .0025) { const asp = this.gx.canvas.width / this.gx.canvas.height;
    this.gx.pass(this.pSplat, this.vel.write, { ...c, tSrc: this.vel.read, uPt: [x, y], uCol: [dx, dy, 0], uRad: rad, uAsp: asp }); this.vel.swap();
    this.gx.pass(this.pSplat, this.dye.write, { ...c, tSrc: this.dye.read, uPt: [x, y], uCol: col, uRad: rad, uAsp: asp }); this.dye.swap(); }
  step(c, dt, { curl = 25, iters = 20, velDiss = .2, dyeDiss = .6, presDecay = .8 } = {}) { const gx = this.gx, tx = [1 / this.vel.w, 1 / this.vel.h];
    gx.pass(this.pCurl, this.curlT, { ...c, tVel: this.vel.read, uTexel: tx });
    gx.pass(this.pVort, this.vel.write, { ...c, tVel: this.vel.read, tCurl: this.curlT, uTexel: tx, uCurl: curl, uDt: dt }); this.vel.swap();
    gx.pass(this.pDiv, this.div, { ...c, tVel: this.vel.read, uTexel: tx });
    gx.pass(this.pScale, this.pres.write, { ...c, tSrc: this.pres.read, uK: presDecay }); this.pres.swap();
    for (let i = 0; i < iters; i++) { gx.pass(this.pPres, this.pres.write, { ...c, tP: this.pres.read, tDiv: this.div, uTexel: tx }); this.pres.swap(); }
    gx.pass(this.pGrad, this.vel.write, { ...c, tP: this.pres.read, tVel: this.vel.read, uTexel: tx }); this.vel.swap();
    gx.pass(this.pAdv, this.vel.write, { ...c, tVel: this.vel.read, tSrc: this.vel.read, uTexel: tx, uDt: dt, uDiss: velDiss }); this.vel.swap();
    gx.pass(this.pAdv, this.dye.write, { ...c, tVel: this.vel.read, tSrc: this.dye.read, uTexel: tx, uDt: dt, uDiss: dyeDiss }); this.dye.swap(); }
}
