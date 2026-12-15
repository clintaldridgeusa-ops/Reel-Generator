// REEL post/transitions.js — GPU transitions between two HDR frames. Kinds chosen per musical moment.
import { build } from "../glsl/chunks.js";
export const KINDS = ["burn", "zoom", "glitch", "whip", "luma", "flash", "melt", "iris"];
const FS = build(`uniform sampler2D tA, tB; uniform float uX, uSeed; uniform int uKind;
vec3 A(vec2 u){ return texture(tA,u).rgb; } vec3 B(vec2 u){ return texture(tB,u).rgb; }
float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
void main(){ vec2 uv=vUv; float k=uX, E=k*k*(3.-2.*k); vec3 c;
  if(uKind==0){ float n=fbm2(uv*vec2(4.,2.2)+uSeed,5)*.8+uv.x*.2; float e=k*1.35-.18; float m=smoothstep(e-.035,e,n); c=mix(B(uv),A(uv),m); c+=vec3(1.,.45,.15)*smoothstep(.05,0.,abs(n-e))*4.*step(.01,k)*step(k,.99); }
  else if(uKind==1){ vec2 d=uv-.5; vec3 a=vec3(0), b=vec3(0); for(int i=0;i<12;i++){ float f=float(i)/12.; a+=A(.5+d/(1.+E*E*3.*(1.+f*.3))); b+=B(.5+d*(1.+(1.-E)*(1.-E)*1.5*(1.+f*.2))); } c=mix(a,b,smoothstep(.4,.6,k))/12.; c+=exp(-abs(k-.5)*12.)*1.2; }
  else if(uKind==2){ vec2 bl=floor(uv*vec2(18.,10.)); float h=h21(bl+floor(uTime*14.)); float sw=step(h,k*1.25-.12); vec2 of=vec2((h21(bl+3.)-.5)*.3*sin(k*PI),0.);
    vec3 a=vec3(A(uv+of).r,A(uv).g,A(uv-of).b), b=vec3(B(uv-of).r,B(uv).g,B(uv+of).b); c=mix(a,b,sw); }
  else if(uKind==3){ float bl=.22*sin(k*PI); c=vec3(0); for(int i=0;i<16;i++){ float f=(float(i)/15.-.5)*bl; float x=uv.x+E+f; c+= x<1. ? A(vec2(x,uv.y)) : B(vec2(x-1.,uv.y)); } c/=16.; }
  else if(uKind==4){ float l=sat(lum(B(uv))*.7+fbm2(uv*3.+uSeed,3)*.3); c=mix(A(uv),B(uv),smoothstep(l+.08,l,1.-k*1.15)); }
  else if(uKind==5){ c = k<.12 ? A(uv)+vec3(k*25.) : B(uv)+vec3(pow(1.-(k-.12)/.88,5.)*3.); }
  else if(uKind==6){ float n=h21(vec2(floor(uv.x*70.),uSeed)); float y=uv.y+max(0.,(E*(1.+n*1.2)))*1.2; c = y>1. ? B(uv) : A(vec2(uv.x,y)); c+=vec3(.6,.3,.1)*smoothstep(.03,0.,abs(y-1.))*step(.01,k); }
  else { vec2 d=(uv-.5)*vec2(uRes.x/uRes.y,1.); float r=length(d), R=E*1.25; float w=.02+.05*sin(k*PI); c = r<R ? B(uv+d*(R-r)*.05) : A(uv-d*.04*E); c+=vec3(1.,.8,.6)*smoothstep(w,0.,abs(r-R))*1.5*sin(k*PI); }
  o=vec4(c,1.); }`, ["hash", "noise"]);
export class Transitions { constructor(gx) { this.gx = gx; this.p = gx.program(FS, "transitions"); }
  run(a, b, out, x, kind, seed, common) { this.gx.pass(this.p, out, { ...common, tA: a, tB: b, uX: x, uKind: Math.max(0, KINDS.indexOf(kind)), uSeed: seed }); } }
