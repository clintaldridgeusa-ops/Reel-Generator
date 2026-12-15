// REEL glsl/chunks.js — shader chunk library. Every chunk: { deps:[...], src }.
// build(body, [chunks]) resolves deps in order, dedupes, and prepends the header.
// Conventions (see CLAUDE.md): uRes/uTime/uFrame always present; audio in uAud (sub,bass,mid,high),
// beat in uBeat (count, phase 0..1, pulse, hype), uDrop = seconds since last drop, uLoop = (phase 0..1, seconds).
export const C = {};
C.header = { deps: [], src: `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec2 vUv; out vec4 o;
uniform vec2 uRes; uniform float uTime; uniform int uFrame;
uniform vec4 uAud; uniform vec4 uBeat; uniform float uDrop; uniform vec2 uLoop;
#define PI 3.14159265359
#define TAU 6.28318530718
vec2 UV(){ return (gl_FragCoord.xy - .5*uRes) / uRes.y; }
float sat(float x){ return clamp(x,0.,1.); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
` };
C.hash = { deps: [], src: `
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h31(vec3 q){ q=fract(q*.1031); q+=dot(q,q.zyx+31.32); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec3 h33(vec3 q){ q=fract(q*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yxx)*q.zyx); }
` };
// gradient noise (own implementation of the classic Perlin-style lattice gradient method)
C.noise = { deps: ["hash"], src: `
vec3 g3(vec3 p){ return normalize(h33(p)*2.-1.); }
float gnoise(vec3 p){ vec3 i=floor(p), f=fract(p), u=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(dot(g3(i),f),dot(g3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(g3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(g3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
             mix(mix(dot(g3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(g3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(g3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(g3(i+1.),f-1.),u.x),u.y),u.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float fbm3(vec3 p, int oct){ float a=.5, s=0.; for(int i=0;i<8;i++){ if(i>=oct) break; s+=a*gnoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
float fbm2(vec2 p, int oct){ float a=.5, s=0.; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<8;i++){ if(i>=oct) break; s+=a*vnoise(p); p=m*p; a*=.5; } return s; }
float ridged3(vec3 p, int oct){ float a=.5, s=0., w=1.; for(int i=0;i<8;i++){ if(i>=oct) break; float n=1.-abs(gnoise(p)); n*=n*w; w=sat(n*2.); s+=a*n; p=p*2.07+vec3(3.1,1.3,7.7); a*=.5; } return s; }
// Worley/cellular: x = F1, y = F2
vec2 worley3(vec3 p){ vec3 i=floor(p), f=fract(p); float d1=8., d2=8.;
  for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec3 b=vec3(x,y,z); vec3 r=b+h33(i+b)-f; float d=dot(r,r); if(d<d1){d2=d1;d1=d;} else if(d<d2) d2=d; }
  return sqrt(vec2(d1,d2)); }
` };
// seamless loops: sample noise on a circle so t=0 and t=1 are identical
C.loop = { deps: ["noise"], src: `
vec2 loopCircle(float r){ float a=uLoop.x*TAU; return vec2(cos(a),sin(a))*r; }
float loopNoise(vec2 p, float r){ vec2 c=loopCircle(r); return gnoise(vec3(p+c.x, c.y)); }
` };
C.curl = { deps: ["noise"], src: `
vec3 pot(vec3 p){ return vec3(gnoise(p), gnoise(p+vec3(31.4,7.1,-12.2)), gnoise(p+vec3(-19.7,53.3,4.9))); }
vec3 curl3(vec3 p){ const float e=.05; vec3 dx=vec3(e,0,0), dy=vec3(0,e,0), dz=vec3(0,0,e);
  vec3 px0=pot(p-dx), px1=pot(p+dx), py0=pot(p-dy), py1=pot(p+dy), pz0=pot(p-dz), pz1=pot(p+dz);
  return vec3((py1.z-py0.z)-(pz1.y-pz0.y), (pz1.x-pz0.x)-(px1.z-px0.z), (px1.y-px0.y)-(py1.x-py0.x))/(2.*e); }
vec2 curl2(vec2 p, float t){ const float e=.01; float n1=gnoise(vec3(p+vec2(0,e),t)), n2=gnoise(vec3(p-vec2(0,e),t)), n3=gnoise(vec3(p+vec2(e,0),t)), n4=gnoise(vec3(p-vec2(e,0),t));
  return vec2(n1-n2, -(n3-n4))/(2.*e); }
` };
// domain warping: q = fbm(p), r = fbm(p+q) — returns warped coordinate and the two warp fields
C.warp = { deps: ["noise"], src: `
vec3 warp3(vec3 p, float amt, int oct, out vec3 q, out vec3 r){
  q=vec3(fbm3(p,oct), fbm3(p+vec3(5.2,1.3,2.8),oct), fbm3(p+vec3(1.7,9.2,4.1),oct));
  r=vec3(fbm3(p+amt*q+vec3(8.3,2.8,1.1),oct), fbm3(p+amt*q+vec3(2.1,6.5,7.3),oct), fbm3(p+amt*q+vec3(4.4,1.9,3.3),oct));
  return p+amt*r; }
` };
C.sdf = { deps: [], src: `
float sdSphere(vec3 p,float r){ return length(p)-r; }
float sdBox(vec3 p,vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }
float sdRBox(vec3 p,vec3 b,float r){ return sdBox(p,b-r)-r; }
float sdTorus(vec3 p,vec2 t){ return length(vec2(length(p.xz)-t.x,p.y))-t.y; }
float sdCyl(vec3 p,float r,float h){ vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float sdCap(vec3 p,vec3 a,vec3 b,float r){ vec3 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/dot(ba,ba)); return length(pa-ba*h)-r; }
float sdCone(vec3 p,vec3 a,vec3 b,float ra,float rb){ vec3 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/dot(ba,ba)); return length(pa-ba*h)-mix(ra,rb,h); }
float sdEll(vec3 p,vec3 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/k1; }
float sdOcta(vec3 p,float s){ p=abs(p); return (p.x+p.y+p.z-s)*.57735027; }
float sdGyroid(vec3 p,float s,float th){ p*=s; return abs(dot(sin(p),cos(p.zxy)))/s-th; }
float smin(float a,float b,float k){ float h=sat(.5+.5*(b-a)/k); return mix(b,a,h)-k*h*(1.-h); }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
vec2 opU(vec2 a,vec2 b){ return a.x<b.x?a:b; }
// polar repetition around z: returns sector index in .z of the out param
vec2 pmod(vec2 p,float n,out float id){ float s=TAU/n, a=atan(p.y,p.x)+s*.5; id=floor(a/s); a=mod(a,s)-s*.5; return vec2(cos(a),sin(a))*length(p); }
vec3 rep(vec3 p,vec3 c){ return p-c*floor(p/c+.5); }
float sdBox2(vec2 p,vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float sdSeg2(vec2 p,vec2 a,vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa-ba*sat(dot(pa,ba)/dot(ba,ba))); }
` };
// raymarch kit — needs the board to define: vec2 map(vec3 p)  (x = distance, y = material id)
C.rm = { deps: [], src: `
vec2 map(vec3 p);
vec2 march(vec3 ro, vec3 rd, float tmax, float relax, int steps){ float t=0.; for(int i=0;i<256;i++){ if(i>=steps) break; vec2 h=map(ro+rd*t); if(abs(h.x)<.0005*t+.0003) return vec2(t,h.y); t+=h.x*relax; if(t>tmax) break; } return vec2(-1.,0.); }
vec3 calcN(vec3 p, float e){ const vec2 k=vec2(1,-1); return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x); }
float softShadow(vec3 ro, vec3 rd, float k, float tmax){ float r=1., t=.02, ph=1e10; for(int i=0;i<40;i++){ float h=map(ro+rd*t).x; float y=h*h/(2.*ph); float d=sqrt(max(h*h-y*y,0.)); r=min(r,k*d/max(t-y,1e-4)); ph=h; t+=clamp(h,.015,.35); if(r<.002||t>tmax) break; } return sat(r); }
float calcAO(vec3 p, vec3 n, float s){ float o=0., w=1.; for(int i=1;i<=5;i++){ float h=s*float(i); o+=(h-map(p+n*h).x)*w; w*=.72; } return sat(1.-3.*o); }
float thick(vec3 p, vec3 n, float s){ float o=0.; for(int i=1;i<=4;i++){ float h=s*float(i); o+=max(0.,-map(p-n*h).x); } return sat(1.-o/(s*4.)); }
` };
// camera: matches core/camera.js uniforms
C.cam = { deps: [], src: `
uniform vec3 uCamPos, uCamTa; uniform vec2 uCamLens; // (focal length, roll)
vec3 camRay(vec2 uv){ vec3 f=normalize(uCamTa-uCamPos), r=normalize(cross(f,vec3(sin(uCamLens.y),cos(uCamLens.y),0.))), u=cross(r,f); return normalize(uv.x*r+uv.y*u+uCamLens.x*f); }
` };
C.light = { deps: [], src: `
float fres(float c, float f0){ return f0+(1.-f0)*pow(1.-c,5.); }
float ggx(vec3 n, vec3 v, vec3 l, float rough){ vec3 h=normalize(v+l); float a=rough*rough, a2=a*a, nh=max(dot(n,h),0.); float d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d+1e-5)*max(dot(n,l),0.); }
// thin-film interference tint (soap / oil / beetle shell)
vec3 thinFilm(float c, float thick){ float d=thick*(1.-.6*c); return .5+.5*cos(TAU*(d*vec3(1.,1.18,1.37)+vec3(0.,.33,.67))); }
// area softbox in direction space
vec3 softbox(vec3 d, vec3 n, vec2 s, vec3 col){ float kd=dot(d,n); if(kd<=0.) return vec3(0); vec3 t1=normalize(cross(n,vec3(.0001,1,0))), t2=cross(t1,n); vec2 q=vec2(dot(d,t1),dot(d,t2))/kd; return col*smoothstep(1.,.75,max(abs(q.x)/s.x,abs(q.y)/s.y)); }
float hgPhase(float c, float g){ float g2=g*g; return (1.-g2)/(4.*PI*pow(1.+g2-2.*g*c,1.5)); }
` };
C.color = { deps: [], src: `
vec3 cosPal(float t, vec3 a, vec3 b, vec3 c, vec3 d){ return a+b*cos(TAU*(c*t+d)); }
vec3 toLin(vec3 c){ return pow(c, vec3(2.2)); }
vec3 hex3(float r,float g,float b){ return toLin(vec3(r,g,b)/255.); }
// OKLab mix: perceptual blends that do not go muddy
vec3 lin2ok(vec3 c){ float l=.4122214708*c.r+.5363325363*c.g+.0514459929*c.b, m=.2119034982*c.r+.6806995451*c.g+.1073969566*c.b, s=.0883024619*c.r+.2817188376*c.g+.6299787005*c.b;
  l=pow(max(l,0.),1./3.); m=pow(max(m,0.),1./3.); s=pow(max(s,0.),1./3.);
  return vec3(.2104542553*l+.7936177850*m-.0040720468*s, 1.9779984951*l-2.4285922050*m+.4505937099*s, .0259040371*l+.7827717662*m-.8086757660*s); }
vec3 ok2lin(vec3 c){ float l=c.x+.3963377774*c.y+.2158037573*c.z, m=c.x-.1055613458*c.y-.0638541728*c.z, s=c.x-.0894841775*c.y-1.2914855480*c.z; l=l*l*l; m=m*m*m; s=s*s*s;
  return vec3(4.0767416621*l-3.3077115913*m+.2309699292*s, -1.2684380046*l+2.6097574011*m-.3413193965*s, -.0041960863*l-.7034186147*m+1.7076147010*s); }
vec3 okMix(vec3 a, vec3 b, float t){ return ok2lin(mix(lin2ok(a),lin2ok(b),t)); }
// 4-stop palette ramp in OKLab (stops passed as uniforms by boards)
vec3 ramp4(float t, vec3 a, vec3 b, vec3 c, vec3 d){ t=sat(t)*3.; return t<1.?okMix(a,b,t):t<2.?okMix(b,c,t-1.):okMix(c,d,t-2.); }
` };

// build(body, chunks, {vert}) — vert: vertex-stage header (no vUv/o/UV()).
export function build(body, names = [], opt = {}) {
  const seen = new Set(), out = [];
  const add = n => { if (seen.has(n)) return; const c = C[n]; if (!c) throw new Error("no chunk " + n); c.deps.forEach(add); seen.add(n); out.push(c.src); };
  add("header"); names.forEach(add);
  let head = out[0]; if (opt.vert) head = head.replace("in vec2 vUv; out vec4 o;", "").replace(/vec2 UV\(\)\{[^\n]*\n/, "");
  if (opt.noVaryings) head = head.replace("in vec2 vUv; ", "");
  return head + out.slice(1).join("\n") + "\n" + body;
}
