// REEL sim/particles.js — GPU particle system. State lives in float textures (pos.xyz+life, vel.xyz+seed).
// The board injects GLSL: `vec3 force(vec3 p, vec3 v, float seed, float life)`, `vec4 spawn(float seed)` (xyz, life),
// and `vec4 shadeP(vec3 p, vec3 v, float seed, float life)` (rgb, size). Rendered as soft points, additive, depth-scaled.
import { build } from "../glsl/chunks.js";
export class Particles {
  constructor(gx, { side = 256, force, spawn, shade, chunks = [] }) {
    this.gx = gx; this.side = side; this.n = side * side; const o = { half: false, nearest: true };
    this.pos = gx.pingpong(side, side, o); this.vel = gx.pingpong(side, side, o);
    const common = ["hash", "noise", "curl", "sdf", ...chunks];
    this.pVel = gx.program(build(`uniform sampler2D tPos, tVel; uniform float uDt;
${force}
${spawn}
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 P=texelFetch(tPos,c,0), V=texelFetch(tVel,c,0); float seed=V.w;
  if(uFrame<2){ o=vec4(0.,0.,0.,h21(vec2(c)+.5)); return; }
  if(P.w<=0.){ o=vec4(0.,0.,0.,seed); return; }
  vec3 v=V.xyz+force(P.xyz,V.xyz,seed,P.w)*uDt; o=vec4(v,seed); }`, common), "pVel");
    this.pPos = gx.program(build(`uniform sampler2D tPos, tVel; uniform float uDt, uLifeRate;
${spawn}
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 P=texelFetch(tPos,c,0), V=texelFetch(tVel,c,0); float seed=V.w;
  if(uFrame<2||P.w<=0.){ vec4 s=spawn(h21(vec2(c)+fract(uTime*.137)*91.)); o=vec4(s.xyz, s.w*(.3+.7*h21(vec2(c).yx+3.))); return; }
  o=vec4(P.xyz+V.xyz*uDt, P.w-uDt*uLifeRate); }`, common), "pPos");
    const VS = build(`uniform sampler2D tPos, tVel; uniform int uSide; uniform float uSizeK; out vec4 vCol; out float vSz;
${shade}
void main(){ ivec2 c=ivec2(gl_VertexID%uSide, gl_VertexID/uSide); vec4 P=texelFetch(tPos,c,0), V=texelFetch(tVel,c,0);
  vec3 f=normalize(uCamTa-uCamPos), r=normalize(cross(f,vec3(sin(uCamLens.y),cos(uCamLens.y),0.))), u=cross(r,f); vec3 q=P.xyz-uCamPos; float z=dot(q,f);
  vec4 sh=shadeP(P.xyz,V.xyz,V.w,P.w); vCol=vec4(sh.rgb*smoothstep(0.,.15,P.w),1.);
  if(z<.05||P.w<=0.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
  vec2 s=vec2(dot(q,r),dot(q,u))*uCamLens.x/z; s.x*=uRes.y/uRes.x; gl_Position=vec4(s*2.,0.,1.);
  float px=sh.a*uCamLens.x/z*uRes.y*uSizeK; vSz=px; gl_PointSize=clamp(px,1.,64.); vCol.rgb*=min(1.,px*px)/max(1.,px*px*.08); }`, ["hash", "noise", "curl", "sdf", "cam", ...chunks], { vert: true });
    const FS = build(`in vec4 vCol; in float vSz; void main(){ vec2 d=gl_PointCoord-.5; float r=length(d)*2.; float a=smoothstep(1.,.0,r); a*=a; o=vec4(vCol.rgb*a,1.); }`, [], { noVaryings: true });
    this.pDraw = gx.program(FS, "pDraw", VS);
  }
  get progs() { return [this.pVel, this.pPos, this.pDraw]; }
  step(common, dt, lifeRate = .2, extra = {}) { const u = { ...common, ...extra, uDt: dt, uLifeRate: lifeRate };
    this.gx.pass(this.pVel, this.vel.write, { ...u, tPos: this.pos.read, tVel: this.vel.read }); this.vel.swap();
    this.gx.pass(this.pPos, this.pos.write, { ...u, tPos: this.pos.read, tVel: this.vel.read }); this.pos.swap(); }
  draw(target, common, sizeK = .5, extra = {}) { const gl = this.gx.gl; this.gx.draw(this.pDraw, target, { ...common, ...extra, tPos: this.pos.read, tVel: this.vel.read, uSide: this.side, uSizeK: sizeK }, gl.POINTS, this.n, "add"); }
}
