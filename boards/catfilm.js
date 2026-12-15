// 10 CAT SAFETY FILM — "How To Teach Your Cat About Gun Violence" as a deranged 1970s public-information film.
// Seven chapters (each its own shader), an internal chapter director, Swiss typography on the type layer.
// The chapter shaders keep their original self-contained header (they predate the chunk library) and output display-referred colour.
import { Transitions } from "../post/transitions.js";
const HEAD = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform vec2 uRes; uniform float uT,uK,uPh,uP,uB,uHy,uDrop; uniform vec4 uS0,uS1,uS2,uS3;
#define PI 3.14159265
const vec3 OR=vec3(1.,.36,.08); const vec3 CR=vec3(.93,.89,.80);
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float h31(vec3 p3){p3=fract(p3*.1031);p3+=dot(p3,p3.zyx+31.32);return fract((p3.x+p3.y)*p3.z);}
vec3 h33(vec3 p3){p3=fract(p3*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yxz+33.33);return fract((p3.xxy+p3.yxx)*p3.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sdBox(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float sdRBox(vec3 p,vec3 b,float r){return sdBox(p,b-r)-r;}
float sdCyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float sdBox2(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float sdSeg2(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
float fres(float c,float f0){return f0+(1.-f0)*pow(1.-c,5.);}
vec3 camRay(vec3 ro,vec3 ta,vec2 uv,float fl){vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);return normalize(uv.x*r+uv.y*u+fl*f);}
vec3 sbox(vec3 d,vec3 n,vec2 s,vec3 col){float kd=dot(d,n);if(kd<=0.)return vec3(0);vec3 t1=normalize(cross(n,vec3(.0001,1,0))),t2=cross(t1,n);vec2 q=vec2(dot(d,t1),dot(d,t2))/kd;float b=max(abs(q.x)/s.x,abs(q.y)/s.y);return col*smoothstep(1.,.8,b);}
vec3 studio(vec3 d){vec3 c=mix(vec3(.008,.009,.012),vec3(.03,.032,.04),clamp(d.y*.5+.5,0.,1.));
  c+=sbox(d,normalize(vec3(-.5,.75,.45)),vec2(.6,.32),vec3(1.,.96,.9)*5.);
  c+=sbox(d,normalize(vec3(.8,.2,-.55)),vec2(.1,.9),OR*3.5);
  c+=sbox(d,normalize(vec3(.6,.4,.7)),vec2(.25,.15),vec3(.6,.75,1.)*1.2);
  return c;}
vec2 UV(){return (gl_FragCoord.xy-.5*uRes)/uRes.y;}
`;
const RM = `
vec3 nrm(vec3 p){const vec2 k=vec2(1,-1);float e=.0012;return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x);}
float shd(vec3 ro,vec3 rd,float k){float r=1.,t=.02;for(int i=0;i<24;i++){float h=map(ro+rd*t).x;r=min(r,k*h/t);t+=clamp(h,.02,.3);if(r<.002||t>7.)break;}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<=5;i++){float h=.035*float(i);s+=(h-map(p+n*h).x)*w;w*=.7;}return clamp(1.-2.6*s,0.,1.);}
vec2 march(vec3 ro,vec3 rd,float mx,float sf){float t=0.;for(int i=0;i<120;i++){vec2 h=map(ro+rd*t);if(abs(h.x)<.0006*t+.0004)return vec2(t,h.y);t+=h.x*sf;if(t>mx)break;}return vec2(-1.,0.);}
`;

/* ---------- chapter shaders ---------- */
const SH = {};
/* 01 THE GLASS: walnut table, a tumbler of water, a ginger paw doing physics */
  SH.glass = `
int GM=0;
vec3 gLoc(vec3 p){p-=vec3(uS0.x,uS0.y,0.);p.x-=.33;p.xy=rot(uS0.z)*p.xy;p.x+=.33;return p;}
float rrG(float y){return .29+.045*clamp(y,0.,1.);}
float sdG(vec3 q){float r=rrG(q.y),l=length(q.xz);float outer=max(l-r,abs(q.y-.5)-.5);float inner=max(l-(r-.022),.075-q.y);return max(outer,-inner)*.85;}
float sdW(vec3 q){float r=rrG(q.y)-.024;float lv=.08+.52*uS0.w+.035*q.x*sin(uT*4.)*uS1.w;return max(length(q.xz)-r,max(.08-q.y,q.y-lv))*.85;}
float paw(vec3 p,out float bean){vec3 P=uS1.xyz;vec3 A=P+vec3(-2.4,.55,-1.7);float arm=sdCap(p,A,P+vec3(-.2,.04,0.),.19);vec3 q=p-P;float pd=(length(q/vec3(.29,.15,.24))-1.)*.15;float d=smin(arm,pd,.14);bean=1e3;
  for(int i=0;i<4;i++){float fz=(float(i)-1.5)*.105;vec3 tp=q-vec3(.22-abs(fz)*.25,-.035,fz);float toe=length(tp)-.072;d=smin(d,toe,.045);bean=min(bean,length(tp-vec3(.02,-.06,0.))-.035);}return d;}
vec2 map(vec3 p){vec2 r=vec2(sdRBox(p-vec3(-3.,-.15,0.),vec3(4.2,.15,6.),.025),1.);float fl=p.y+2.6;if(fl<r.x)r=vec2(fl,5.);
  float bn;float pw=paw(p,bn);if(pw<r.x)r=vec2(pw,2.);
  vec3 q=gLoc(p);if(GM==0){float g=sdG(q);if(g<r.x)r=vec2(g,3.);}if(GM<=1){float w=sdW(q);if(w<r.x)r=vec2(w,4.);}return r;}
${RM}
vec3 bg(vec3 rd,vec2 uv){vec3 c=studio(rd)*.12+vec3(.01,.008,.007);
  for(int i=0;i<10;i++){float fi=float(i);vec2 bp=vec2(h11(fi*7.13)*2.6-1.3+uS2.x*.25,h11(fi*3.71)*.7-.05);float r=.05+.09*h11(fi*1.9);float d=length(uv-bp);
    vec3 bc=mix(OR,CR,h11(fi*5.3));if(h11(fi*9.1)>.8)bc=vec3(.3,.6,.7);c+=bc*(smoothstep(r,r-.01,d)*.12+smoothstep(.008,0.,abs(d-r+.006))*.08);}return c;}
vec3 shade(vec3 p,vec3 rd,float m){vec3 n=nrm(p);vec3 L=normalize(vec3(-.45,.8,.5));float sh=shd(p+n*.004,L,12.),a=ao(p,n),c=max(dot(-rd,n),0.);vec3 Lr=normalize(vec3(.7,.3,-.6));
  if(m==2.){float bn;paw(p,bn);float st=sin(dot(p,vec3(9.,2.,13.))+fbm(p.xz*5.)*5.);vec3 alb=mix(vec3(.86,.43,.15),vec3(.42,.15,.05),smoothstep(.1,.9,st));alb*=.85+.3*vn(p.xz*90.);if(bn<.012)alb=vec3(.92,.45,.5);
    float w=max((dot(n,L)+.45)/1.45,0.);vec3 col=alb*(w*(.35+.65*sh)*1.7+.12)*a;col+=vec3(1.,.62,.32)*pow(1.-c,3.)*.55;col+=OR*.9*pow(max(dot(n,Lr),0.),2.);return col;}
  vec3 alb=vec3(.03);float spec=.2,f0=.04;
  if(m==1.){float g=fbm(vec2(p.x*1.2+fbm(p.xz*1.5)*2.,p.z*22.));alb=mix(vec3(.13,.06,.03),vec3(.36,.19,.09),g)*(.8+.4*vn(vec2(p.x*40.,p.z*3.)));spec=1.;f0=.05;}
  vec3 R=reflect(rd,n);float fr=fres(c,f0);vec3 col=alb*(max(dot(n,L),0.)*sh*vec3(1.,.95,.88)*1.9+studio(n)*.06+.025)*a;
  col+=OR*.7*pow(max(dot(n,Lr),0.),3.)*a;col+=studio(R)*fr*spec*(.3+.7*sh);return col;}
void main(){vec2 uv=UV();vec3 ta=vec3(.6,.42,0.);float an=uS2.x;vec3 ro=ta+vec3(sin(an)*3.5,.42+uS2.z,cos(an)*3.5)*(1.-uS2.w*.12);vec3 rd=camRay(ro,ta,uv,2.3);
  vec3 col=vec3(0),thr=vec3(1);
  for(int b=0;b<3;b++){vec2 h=march(ro,rd,30.,.9);if(h.x<0.){col+=thr*bg(rd,uv);break;}vec3 p=ro+rd*h.x;
    if(h.y<2.5||h.y>4.5){col+=thr*shade(p,rd,h.y);break;}
    vec3 n=nrm(p);if(dot(n,rd)>0.)n=-n;float c=max(dot(-rd,n),0.);float fr=fres(c,h.y==3.?.07:.03);
    col+=thr*(fr*studio(reflect(rd,n))*1.1+vec3(1.)*pow(max(dot(reflect(rd,n),normalize(vec3(-.45,.8,.5))),0.),120.)*3.);
    vec3 tint=h.y==3.?mix(vec3(1.),vec3(.72,.88,.82),pow(1.-c,1.5)):vec3(.82,.93,.97);thr*=(1.-fr)*tint;
    vec3 rr=refract(rd,n,h.y==3.?.69:.75);if(dot(rr,rr)<.01)rr=reflect(rd,n);rd=normalize(mix(rd,rr,.55));ro=p+rd*.05;GM=h.y==3.?1:2;}
  o=vec4(col,1.);}`;

/* 02 THE STUDENT: one eye, extreme close-up */
  SH.eye = `
void main(){vec2 uv=UV();vec2 c=uv/uS1.x+uS1.yz;float r=length(c),a=atan(c.y,c.x);
  float ex=.6,ey=.47;float e=length(c/vec2(ex,ey))-1.;float top=ey*sqrt(max(0.,1.-(c.x/ex)*(c.x/ex)))*(1.-2.05*uS0.y);float lidD=max(e*.47,c.y-top);
  float fur=vn(vec2(a*70.,r*6.))*.55+vn(vec2(a*170.,r*11.))*.45;float st=smoothstep(.25,.8,sin(a*4.+r*6.5+fbm(c*2.5)*3.5));
  vec3 col=mix(vec3(.62,.32,.11),vec3(.16,.07,.025),st)*(.45+.75*fur)*(.55+.45*smoothstep(1.2,.4,r));
  col+=vec3(1.,.55,.25)*.25*pow(fur,6.)*smoothstep(.0,.3,c.y+.2);
  float IR=.44,t=r/IR;float pw=mix(.03,.33,uS0.x);float pd=length(vec2(c.x/pw,c.y/.41))-1.;
  float fib=fbm(vec2(a*9.,t*2.2)+3.)*.6+vn(vec2(a*60.,t*7.))*.4;
  vec3 iris=mix(vec3(.98,.6,.1),vec3(.5,.68,.16),smoothstep(.3,.95,t));iris*=.5+.85*fib;
  iris=mix(iris,iris*vec3(1.25,.75,.35),smoothstep(.0,.3,t)*(1.-smoothstep(.3,.62,t))*.55);
  iris*=1.-.4*smoothstep(.55,.85,vn(vec2(a*16.,t*6.)));iris*=1.-smoothstep(.82,1.,t)*.9;
  vec3 ec=mix(vec3(.55,.5,.4)*.4,iris,smoothstep(1.03,.99,t));
  float pm=smoothstep(.015,-.015,pd*pw);ec=mix(ec,vec3(.004,.005,.008),pm);ec+=vec3(.0,.3,.25)*pm*exp(-length(c*vec2(3.,1.))*3.)*.12*uS0.x;
  ec*=mix(1.,.18,smoothstep(top-.3,top+.01,c.y));
  vec2 w=c-vec2(-.15,.16);w*=1.+r*r;float box=smoothstep(.006,0.,max(abs(w.x)-.1,abs(w.y)-.065));box*=smoothstep(.0,.006,abs(w.x))*smoothstep(.0,.006,abs(w.y+.01));
  ec+=vec3(1.,.97,.92)*box*1.6;ec+=vec3(1.,.97,.92)*.9*exp(-length(c-vec2(.17,-.2))*60.);
  ec+=vec3(1.,.08,.04)*5.*exp(-length(c-uS0.zw)*110.)+vec3(1.,.1,.05)*.3*exp(-length(c-uS0.zw)*14.);
  ec+=vec3(.06,.07,.08)*smoothstep(.5,1.,t)*fbm(c*8.);
  float m=smoothstep(.004,-.004,lidD);col=mix(col,ec,m);col*=1.-.85*smoothstep(.035,.0,abs(lidD))*(1.-m*.3);
  col+=vec3(1.)*.35*smoothstep(.012,0.,abs(lidD+.012))*smoothstep(.0,.2,c.y)*m;
  o=vec4(col*1.15,1.);}`;

/* 03 SAFETY IS A FEELING: rings of orange-tipped toy pistols, flags out on the beat */
  SH.guns = `
const vec3 PAL[5]=vec3[5](vec3(.92,.88,.8),vec3(.5,.85,.72),vec3(.72,.62,.92),vec3(.96,.55,.66),vec3(.07,.07,.08));
vec3 gL(vec3 p,out vec2 cid){float cz=2.4;float id=floor(p.z/cz+.5);p.z-=id*cz;float dir=mod(id,2.)*2.-1.;p.xy=rot(uS0.y*dir+id*.9)*p.xy;
  float N=8.,sec=2.*PI/N;float a=atan(p.y,p.x);float ai=floor(a/sec+.5);a-=ai*sec;float r=length(p.xy);vec3 q=vec3(r*cos(a)-1.75,r*sin(a),p.z);cid=vec2(id,mod(ai+N,N));return vec3(q.y*dir,q.x,q.z*dir);}
float ext(vec2 cid){float N=8.;float on=abs(mod(cid.y-uS1.x+N*4.,N))<.5?1.:0.;return max(on,uS1.y)*uS0.x;}
vec2 gun(vec3 p,float e){float body=sdRBox(p-vec3(.08,.1,0.),vec3(.48,.12,.085),.04);vec3 q=p-vec3(-.26,-.15,0.);q.xy=rot(-.3)*q.xy;float grip=sdRBox(q,vec3(.1,.21,.08),.05);
  vec3 t=p-vec3(-.02,-.03,0.);float guard=max(max(abs(length(t.xy)-.1)-.017,abs(t.z)-.022),t.y);float trig=sdCap(p,vec3(-.05,.0,0.),vec3(-.02,-.08,0.),.016);
  float ham=sdRBox(p-vec3(-.39,.24,0.),vec3(.05,.045,.03),.015);float sight=sdRBox(p-vec3(.48,.24,0.),vec3(.025,.025,.014),.008);
  float d=smin(body,grip,.05);d=min(d,guard);d=min(d,trig);d=min(d,ham);d=min(d,sight);vec2 r=vec2(d,1.);
  float tip=sdCyl(vec3(p.y-.1,p.x-.6,p.z),.07,.045)-.012;if(tip<r.x)r=vec2(tip,2.);
  if(e>.02){float L=e*.8;float sk=sdCap(p,vec3(.6,.1,0.),vec3(.62+L,.1,0.),.013);if(sk<r.x)r=vec2(sk,4.);vec3 f=p-vec3(.62+L-.2*e,-.04,0.);f.z+=.03*sin(f.x*18.-uT*14.)*e;float fl=sdBox(f,vec3(.2*e,.13*e,.006));if(fl<r.x)r=vec2(fl,3.);}
  return r;}
vec2 map(vec3 p){vec2 cid;vec3 g=gL(p,cid);vec2 r=gun(g,ext(cid));r.x=min(r.x*.8,.6);return r;}
${RM}
vec3 bgc(vec2 uv){return mix(vec3(.006,.007,.012),OR*.35+vec3(.05,.02,.0),exp(-length(uv)*3.2))+vec3(.4,.15,.05)*.05*fbm(uv*3.+uT*.05);}
void main(){vec2 uv=UV();uv=rot(uS0.w)*uv;vec3 ro=vec3(sin(uT*.2)*.35,cos(uT*.17)*.3,uS0.z);vec3 ta=ro+vec3(sin(uT*.13)*.35,cos(uT*.11)*.2,-3.);vec3 rd=camRay(ro,ta,uv,1.5);
  vec2 h=march(ro,rd,26.,1.);vec3 col=bgc(uv);
  if(h.x>0.){vec3 p=ro+rd*h.x,n=nrm(p);vec2 cid;vec3 g=gL(p,cid);float k=h31(vec3(cid,3.));vec3 alb=PAL[int(k*4.99)];
    if(h.y==2.)alb=OR*1.1;if(h.y==4.)alb=vec3(.6);
    if(h.y==3.){float e=ext(cid);vec3 f=g-vec3(.62+e*.8-.2*e,-.04,0.);vec2 fq=f.xy/max(e,.05);float an=atan(fq.y,fq.x);float star=length(fq*vec2(1.,1.4))-(.07+.025*sin(an*11.));alb=star<0.?vec3(.95,.12,.08):vec3(.97,.95,.9);if(star<0.&&star>-.018)alb=vec3(.06);}
    vec3 L=normalize(vec3(.35,.6,.75));float a=ao(p,n),c=max(dot(-rd,n),0.);vec3 R=reflect(rd,n);float fr=fres(c,.045);
    col=alb*(max(dot(n,L),0.)*1.3+.14+studio(n)*.05)*a;col+=pow(max(dot(R,L),0.),70.)*vec3(1.)*1.4;col+=studio(R)*fr*.9;
    col+=OR*1.1*pow(max(dot(n,normalize(vec3(-.8,-.2,-.3))),0.),2.)*a+vec3(.2,.6,.7)*.6*pow(max(dot(n,normalize(vec3(.8,.1,-.2))),0.),2.)*a;
    if(h.y==2.)col+=OR*.4;col=mix(col,bgc(uv),1.-exp(-h.x*.11));}
  o=vec4(col,1.);}`;

/* 04 THE DOT: a black cat, a red laser, haze and window light */
  SH.laser = `
vec3 S=vec3(2.2,5.5,2.4);
float paneM(vec2 yz){vec2 q=vec2((yz.x-1.1)/2.3,(yz.y+2.6)/3.);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 0.;vec2 f=fract(q*vec2(2.,3.));return smoothstep(.0,.04,f.x)*smoothstep(1.,.96,f.x)*smoothstep(.0,.04,f.y)*smoothstep(1.,.96,f.y);}
float cat(vec3 p){vec3 q=p-vec3(uS0.z,0.,uS0.w);q.xz=rot(uS1.x)*q.xz;float j=uS1.y;q.y-=j*.6;
  float body=(length((q-vec3(0.,.3,0.))/vec3(.42+.14*j,.18,.16))-1.)*.16;float head=length(q-vec3(.44+.1*j,.44-.06*j,0.))-.14;float d=smin(body,head,.08);
  d=smin(d,length((q-vec3(.56+.1*j,.41-.06*j,0.))/vec3(.06,.05,.06))-1.,.03);
  for(int s=-1;s<=1;s+=2){float fs=float(s);vec3 e=q-vec3(.44+.1*j,.55-.06*j,.07*fs);d=min(d,sdCap(e,vec3(0.),vec3(-.01,.11,.025*fs),.032));
    d=smin(d,sdCap(q,vec3(.24,.26,.09*fs),vec3(.3+.25*j,.03+.12*j,.09*fs),.045),.04);d=smin(d,sdCap(q,vec3(-.27,.26,.09*fs),vec3(-.3-.3*j,.03+.06*j,.09*fs),.05),.04);}
  float tw=uS1.z;vec3 tp=q-vec3(-.38,.33,0.);vec3 b=vec3(-.22,.12+.1*sin(tw),.12*sin(tw*1.3));float tail=sdCap(tp,vec3(0.),b,.04);vec3 c2=b+vec3(-.12,.22,.16*sin(tw+1.));tail=min(tail,sdCap(tp,b,c2,.034));return smin(d,tail,.03);}
vec2 map(vec3 p){vec2 r=vec2(p.y,1.);float w=p.z+3.6;if(w<r.x)r=vec2(w,3.);float lw=p.x+4.2;if(lw<r.x)r=vec2(lw,3.);float c=cat(p);if(c<r.x)r=vec2(c,2.);return r;}
${RM}
void main(){vec2 uv=UV();vec3 D=vec3(uS0.x,0.,uS0.y);vec3 Cc=vec3(uS0.z,.3,uS0.w);vec3 ta=mix(Cc,D,.35)+vec3(0.,.25,0.);float an=uS2.x;vec3 ro=ta+vec3(sin(an)*3.6,1.1+uS2.y,cos(an)*3.6);vec3 rd=camRay(ro,ta,uv,1.7);
  vec3 Lm=normalize(vec3(-.65,.55,.25));vec2 h=march(ro,rd,25.,.9);float tE=h.x<0.?25.:h.x;vec3 col=vec3(.004,.006,.012);float lz=uS1.w;
  if(h.x>0.){vec3 p=ro+rd*h.x,n=nrm(p);float a=ao(p,n);vec3 wp=p+Lm*((-4.2-p.x)/Lm.x);float win=paneM(wp.yz)*shd(p+n*.004,Lm,16.);
    vec3 l=D+vec3(0.,.03,0.)-p;float dd=dot(l,l);vec3 red=vec3(1.,.06,.04);
    vec3 alb=h.y==2.?vec3(.02):h.y==1.?vec3(.09,.085,.08)*(.7+.5*fbm(p.xz*3.)):vec3(.05,.055,.07);
    col=alb*(vec3(.06,.09,.16)*(.6+.4*n.y)+vec3(.55,.7,1.)*2.2*win*max(dot(n,Lm),0.))*a;
    col+=alb*red*lz*max(dot(n,normalize(l)),0.)*.9/(dd+.05);
    if(h.y==2.){float c=max(dot(-rd,n),0.);col+=vec3(.5,.65,1.)*pow(1.-c,4.)*.35+red*lz*pow(1.-c,3.)*.6/(dd+.3);}
    if(h.y==1.){col+=red*lz*30.*exp(-length(p.xz-D.xz)*70.);col+=vec3(.6,.75,1.)*.04*win*pow(max(dot(reflect(rd,n),Lm),0.),8.);}}
  float dt=tE/56.,jt=h21(gl_FragCoord.xy+fract(uT)*61.)*dt,acc=0.,accM=0.;
  for(int i=0;i<56;i++){vec3 x=ro+rd*(jt+dt*float(i));vec3 pa=x-S,ba=D-S;float hh=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);float dl=length(pa-ba*hh);
    float den=.45+.9*vn3(x*1.3+vec3(0.,uT*.15,uT*.08));acc+=(exp(-dl*dl*1500.)*2.5+exp(-dl*18.)*.05)*den*dt;
    vec3 wp=x+Lm*((-4.2-x.x)/Lm.x);accM+=paneM(wp.yz)*den*dt*step(-4.2,x.x);}
  col+=vec3(1.,.05,.035)*acc*lz*1.6+vec3(.35,.5,.85)*accM*.05;col+=vec3(1.,.1,.05)*lz*.25*exp(-length(rd-normalize(D-ro))*30.);
  o=vec4(col,1.);}`;

/* 05 THE COLLECTION: a gallery corridor of shelves; everything you own, for now */
  SH.tunnel = `
float sdObj(vec3 q,float k){
  if(k<.3){vec3 c=q-vec3(0.,.11,0.);float o=sdCyl(c,.085,.11)-.008;float i=sdCyl(q-vec3(0.,.16,0.),.074,.11);vec3 hq=q-vec3(.1,.11,0.);float hd=length(vec2(length(hq.xy)-.045,hq.z))-.012;return min(max(o,-i),hd);}
  if(k<.55){float r=.075+.05*sin(q.y*9.+1.)+.025*sin(q.y*23.);return max(length(q.xz)-r,abs(q.y-.19)-.19)*.6;}
  if(k<.8)return length(q-vec3(0.,.1,0.))-.1;
  return (length((q-vec3(0.,.095,0.))/vec3(.07,.095,.07))-1.)*.07;}
vec2 map(vec3 p){vec2 r=vec2(p.y,1.);float ce=3.4-p.y;if(ce<r.x)r=vec2(ce,2.);float ax=abs(p.x);float wl=2.4-ax;if(wl<r.x)r=vec2(wl,2.);
  float sy=.7;float li=clamp(floor(p.y/sy+.5),1.,4.);float sb=sdBox(vec3(ax-2.15,p.y-li*sy,0.),vec3(.26,.018,1e3));if(sb<r.x)r=vec2(sb,3.);
  float lo=clamp(floor(p.y/sy),1.,4.);float cz=.7;float zi=floor(p.z/cz);vec3 q=vec3(ax-2.1,p.y-lo*sy-.018,p.z-(zi+.5)*cz);float hh=h31(vec3(zi,lo,sign(p.x)));
  float fu=uS0.w*(.3+.7*hh);q.y-=fu*.42;q.xy=rot(fu*2.*(hh-.5))*q.xy;q.yz=rot(fu*1.5*(h11(hh*9.)-.5))*q.yz;q.xy=rot(uP*.12*step(.65,hh)*sin(uT*28.+hh*9.))*q.xy;
  float ob=sdObj(q,fract(hh*7.3))*.85;if(ob<r.x)r=vec2(ob,4.+fract(hh*13.)*.9);
  float strip=sdBox(vec3(p.x,p.y-3.37,mod(p.z,3.)-1.5),vec3(.07,.02,1.1));if(strip<r.x)r=vec2(strip,6.);return r;}
${RM}
vec3 shadeT(vec3 p,vec3 rd,vec2 h){vec3 n=nrm(p);float a=ao(p,n),c=max(dot(-rd,n),0.);float sz=(floor(p.z/3.)+.5)*3.;vec3 l=vec3(0.,3.3,sz)-p;float dd=dot(l,l);vec3 ln=l/sqrt(dd);
  vec3 lc=vec3(1.,.82,.6)*(1.2+uS0.z*1.6);float dif=max(dot(n,ln),0.)*3.2/(1.+dd*.35);
  if(h.y>5.5)return lc*3.;vec3 alb;float sp=.3;
  if(h.y<1.5){alb=vec3(.035);sp=1.;}else if(h.y<2.5){alb=vec3(.05,.05,.055)*(.8+.3*step(.97,fract(p.z/.7)));}else if(h.y<3.5){alb=vec3(.02);sp=.6;}
  else{float v=h.y-4.;alb=v<.45?vec3(.9,.88,.84):v<.7?OR*.9:vec3(.85,.62,.25);sp=v>.7?1.:.6;}
  vec3 R=reflect(rd,n);float fr=fres(c,h.y>3.5&&h.y-4.>.7?.6:.04);vec3 col=alb*(dif*lc+.04+studio(n)*.03)*a;col+=pow(max(dot(R,ln),0.),40.)*lc*sp*2./(1.+dd*.3)+studio(R)*fr*sp*.3;
  return col;}
void main(){vec2 uv=UV();uv=rot(uS0.y)*uv;vec3 ro=vec3(sin(uT*.31)*.35,1.45+sin(uT*.23)*.1,-uS0.x);vec3 ta=ro+vec3(sin(uT*.21)*.5,-.08,-4.);vec3 rd=camRay(ro,ta,uv,1.4);
  vec2 h=march(ro,rd,40.,.85);vec3 col=vec3(0.);
  if(h.x>0.){vec3 p=ro+rd*h.x;col=shadeT(p,rd,h);
    if(h.y<1.5){vec3 n=vec3(0,1,0);vec3 r2=reflect(rd,n);vec2 h2=march(p+n*.01,r2,20.,.9);if(h2.x>0.)col+=shadeT(p+r2*h2.x,r2,h2)*.32*fres(max(dot(-rd,n),0.),.15)*(.6+.4*fbm(p.xz*4.));}
    col=mix(col,vec3(.012,.01,.009),1.-exp(-h.x*.075));}
  o=vec4(col,1.);}`;

/* 06 THE RULES: an instruction card with a prohibition sign */
  SH.picto = `
float cat2(vec2 p,float sw,vec2 cup){float d=length((p-vec2(-.36,-.1))/vec2(.27,.2))-1.;d*=.2;d=min(d,length(p-vec2(-.1,.17))-.135);
  vec2 e=p-vec2(-.15,.28);d=min(d,max(sdBox2(rot(.25)*e,vec2(.04,.07)),-e.y-.02));e=p-vec2(-.01,.27);d=min(d,max(sdBox2(rot(-.25)*e,vec2(.04,.07)),-e.y-.02));
  d=min(d,sdSeg2(p,vec2(-.6,-.15),vec2(-.72,.08))-.035);d=min(d,sdSeg2(p,vec2(-.72,.08),vec2(-.64,.24))-.03);
  vec2 sh=vec2(-.13,-.04);vec2 pw=mix(sh+vec2(.18,.2),cup+vec2(-.12,.02),sw);d=min(d,sdSeg2(p,sh,pw)-.045);d=min(d,length(p-pw)-.055);
  d=min(d,sdSeg2(p,vec2(-.5,-.24),vec2(-.52,-.3))-.04);return d;}
void main(){vec2 uv=UV();float px=1.5/uRes.y;vec3 paper=CR*(.93+.07*fbm(uv*60.))*(.97+.03*vn(uv*vec2(4.,400.)));vec3 col=paper;
  vec2 hp=uv-vec2(.55,.2);float hd=length(fract(uv*55.)-.5);float hr=.42*smoothstep(.65,.0,length(hp*vec2(.8,1.4)));col=mix(col,OR*.95,smoothstep(hr+.05,hr,hd)*.9);
  vec2 p=(uv-vec2(-.42,.02))*2.15;float s=2.15*px;
  float tab=min(sdBox2(p-vec2(.12,-.33),vec2(.74,.03)),min(sdBox2(p-vec2(-.5,-.6),vec2(.03,.27)),sdBox2(p-vec2(.75,-.6),vec2(.03,.27))));
  float k=uS0.y;vec2 cup=vec2(uS0.w,-.2);if(k>0.){cup=vec2(.86+.35*k,-.2-1.1*k*k);}vec2 cq=p-cup;cq=rot(-k*2.4)*cq;float cd=max(sdBox2(cq,vec2(.075+.015*cq.y/.1,.1)),-sdBox2(cq-vec2(0.,.08),vec2(.055,.05)));
  cd=min(cd,abs(length(cq-vec2(.1,.0))-.045)-.015);
  float d=min(tab,min(cat2(p,uS0.x,cup),cd));
  if(k>0.){for(int i=0;i<3;i++){float fi=float(i);vec2 m=p-cup+vec2(.12+fi*.07,.1+fi*.05);d=min(d,abs(length(m)-.12-fi*.04)-.008+step(.0,m.x)*.2+step(.07,abs(m.y))*.2);}}
  col=mix(col,vec3(.05,.045,.04),smoothstep(s,-s,d));
  float ring=abs(length(p)-1.02)-.075;float sa=PI*.75;vec2 sd=rot(-sa)*p;float sl=max(sdBox2(sd,vec2(1.,.07)),sd.x-(-1.+2.*uS0.z));
  float rr=min(ring,sl);vec3 ink=mix(OR,vec3(.85,.12,.06),.25);col=mix(col,ink,smoothstep(s,-s,rr));
  float band=uv.y+.44;if(band<0.){float st=step(.5,fract((uv.x+uv.y)*9.-uT*.4));col=mix(vec3(.05),OR,st);}
  col=mix(col,vec3(.05),smoothstep(s,-s,abs(uv.x-.06)-.002)*step(-.4,uv.y)*step(uv.y,.42));
  o=vec4(col*vec3(.98,.97,.96),1.);}`;

/* 07 CONSEQUENCES: bullet time, the glass suspended in pieces */
  SH.shatter = `
float CS=.42;
vec2 map(vec3 p){float R=uS0.x;vec3 id=floor(p/CS);vec3 q=p-(id+.5)*CS;vec3 h=h33(id+uS0.y);vec3 cc=(id+.5)*CS;float L=length(cc);float d=1e3,m=0.;
  if(h.x>.3&&L<R&&L>R*.22){vec3 rq=q-(h-.5)*CS*.28;float ang=uT*.12*(h.y-.5)+h.z*6.;rq.xy=rot(ang+h.x*5.)*rq.xy;rq.yz=rot(ang*1.3+h.y*4.)*rq.yz;float sz=.04+.085*h.z;
    d=max(sdBox(rq,vec3(sz,sz*.85,.0045)),dot(rq.xy,normalize(vec2(1.,1.2+h.y)))-sz*.35);m=1.;
    if(h.x>.88){d=length(q-(h-.5)*CS*.28)-.015-.025*h.y;m=2.;}}
  d=min(d,CS*.5-max(abs(q.x),max(abs(q.y),abs(q.z)))+.008);return vec2(d,m);}
${RM}
vec3 env2(vec3 d,vec3 bd){vec3 c=studio(d)*.7;float k=max(dot(d,bd),0.);c+=mix(OR,CR,.35)*(pow(k,40.)*7.+pow(k,6.)*.5);return c;}
void main(){vec2 uv=UV();float an=uS0.z;vec3 ro=vec3(sin(an)*3.3,.5*sin(an*.7),cos(an)*3.3);vec3 rd=camRay(ro,vec3(0.),uv,1.6);vec3 bd=-normalize(ro);
  float a=atan(uv.y,uv.x);vec3 col=mix(vec3(.006,.006,.01),mix(OR,CR,.3)*.6,exp(-length(uv)*2.6));col+=OR*.25*pow(max(fbm(vec2(a*5.,uT*.1)),0.),3.)*exp(-length(uv)*1.5);
  col+=vec3(.9)*step(.9985,h21(floor(gl_FragCoord.xy/2.)))*.3;
  float t=0.;vec3 thr=vec3(1.);
  for(int b=0;b<2;b++){vec2 h=march(ro,rd,12.,.8);if(h.x<0.)break;vec3 p=ro+rd*h.x,n=nrm(p);if(dot(n,rd)>0.)n=-n;float c=max(dot(-rd,n),0.);float fr=fres(c,h.y==2.?.03:.08);
    vec3 tr;float e0=h.y==2.?.75:.69;for(int k=0;k<3;k++){vec3 rr=refract(rd,n,e0-.012+.012*float(k));if(dot(rr,rr)<.01)rr=reflect(rd,n);tr[k]=env2(rr,bd)[k];}
    vec3 s=env2(reflect(rd,n),bd)*fr+tr*(1.-fr)*.85+OR*.5*pow(1.-c,3.);col=mix(col,s,thr.x);thr*=.0;break;}
  o=vec4(col,1.);}`;


export default {
  id: "catfilm", n: "10", title: "CAT SAFETY FILM", energy: .7, phrase: 128, manual: false, aspect: 16 / 9,
  concept: "How To Teach Your Cat About Gun Violence, as a 1970s public-information film gone wrong. Seven chapters: a raymarched glass and a ginger paw, one enormous eye, rings of orange-tipped toy pistols, a laser dot in volumetric haze, a gallery corridor of everything you own, an instruction card and a bullet-time shatter on the drop. It's all held together by deadpan Swiss typography.",
  tech: "7 raymarched / 2D SDF chapter shaders, glass refraction with water, volumetric laser + window light, polar-repeated toy instancing, chapter director with phrase-aligned GPU transitions, canvas type layer",
  post: { exposure: 1, bloom: .7, halation: .35, vignette: .4, grain: .04, gamma: [.4545, .4545, .4545], tonemap: 0, ca: .5 },
  create(E) { const gx = E.gx, XT = new Transitions(gx); const PR = {}; for (const k of Object.keys(SH)) PR[k] = gx.program(HEAD + SH[k], "cat_" + k);
    let tA = null, tB = null; const mk = (w, h) => { tA && tA.dispose(); tB && tB.dispose(); tA = gx.target(w, h); tB = gx.target(w, h); };
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ez = x => { x = cl(x); return x * x * (3 - 2 * x); };
    const bump = (k, b, w) => Math.exp(-((k - b) * (k - b)) / w);
    const ACC = { gr: 0, gz: 0, tz: 0, la: 0, lt: 0, cx: 0, cz: 0, ch: 0, dx: 0, dz: 0, tx2: 0, tz2: 0 };
    const CH = {
      picto: { n: "06", t: "THE RULES", cap: "A CAT MAY NOT PUSH A CUP. A CAT WILL PUSH A CUP.", len: 16, hot: 0,
        u(s, k) { const cyc = k % 16, sw = Math.max(bump(cyc % 2, 0, .08), bump(cyc % 2, 2, .08)); const cx = .3 + .52 * ez(cyc / 13); const fall = cl((cyc - 13) / 2.2);
          return [[cl(sw * (cyc < 13.2 ? 1 : 0)), fall, ez(k / 2), cx], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; } },
      eye: { n: "02", t: "THE STUDENT", cap: "SHE HAS ALREADY DECIDED.", len: 16, hot: 0,
        u(s, k) { const dil = cl(.12 + s.B * .55 + (s.dropS < 3 ? (1 - s.dropS / 3) * .5 : 0)); const bl = Math.max(bump(k % 16, 8, .02), s.dropS < .4 ? 1 - s.dropS / .4 : 0);
          const sac = Math.floor(k / 2), sx = (Math.sin(sac * 12.9898) * 43758.5453 % 1) * .03, sy = (Math.sin(sac * 78.233) * 43758.5453 % 1) * .02;
          return [[dil, cl(bl), Math.sin(s.now * 1.7) * .22 + Math.sin(s.now * 4.3) * .05, Math.cos(s.now * 1.3) * .2], [1.05 + .1 * Math.sin(s.now * .12) + s.P * .02 + ez(k / 16) * .12, sx, sy, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; } },
      glass: { n: "01", t: "THE GLASS", cap: "GRAVITY IS A RUMOR UNTIL SOMEONE CHECKS.", len: 32, hot: 1,
        u(s, k) { const c = k % 32; let gx = .1; for (const b of [8, 12, 16, 20, 24]) gx += .19 * ez((c - b) / .45);
          const tilt = c > 25 ? Math.min(1.7, ((c - 25) / 3) ** 2 * 1.7) : 0, fy = c > 27.3 ? -(((c - 27.3) / 1.1) ** 2) : 0;
          let near = 0; for (const b of [8, 12, 16, 20, 24]) near = Math.max(near, bump(c, b - .1, .5)); near = Math.max(near, ez((c - 6) / 2) * (c < 26 ? .25 : 0));
          const px = gx + tilt * .15 - .33 - .3 - .55 * (1 - near), py = .15 + .12 * (1 - near);
          return [[gx + tilt * .12, fy, tilt, cl(1 - tilt * .7)], [px, py, 0, near], [.32 + .1 * Math.sin(s.now * .13) + k * .004, 0, Math.sin(s.now * .1) * .08, s.P * .35], [0, 0, 0, 0]]; } },
      guns: { n: "03", t: "SAFETY IS A FEELING", cap: "ALL PROPS ORANGE-TIPPED. NO CATS WERE ARMED.", len: 32, hot: 1,
        u(s, k) { const pop = s.ph < .12 ? s.ph / .12 : Math.max(0, 1 - (s.ph - .45) / .5);
          return [[pop, ACC.gr, -ACC.gz, Math.sin(s.now * .2) * .12 + (s.dropS < 2 ? (1 - s.dropS / 2) * .3 : 0)], [Math.floor(k) % 8, s.hy > .8 && Math.floor(k) % 4 === 0 ? 1 : 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; } },
      laser: { n: "04", t: "THE DOT", cap: "THE DOT IS NOT A FRIEND. THE DOT IS NOT AN ENEMY. THE DOT IS.", len: 32, hot: 1,
        u(s, k) { const j = Math.max(bump(k % 8, 7, .25), s.dropS < 1.2 ? Math.sin(Math.PI * s.dropS / 1.2) : 0);
          return [[ACC.dx, ACC.dz, ACC.cx, ACC.cz], [ACC.ch, j, s.now * 3, 1], [Math.atan2(ACC.cx, 3) * .3 + .55 + Math.sin(s.now * .07) * .3, Math.sin(s.now * .11) * .2, 0, 0], [0, 0, 0, 0]]; } },
      tunnel: { n: "05", t: "THE COLLECTION", cap: "EVERYTHING YOU OWN IS ON A SHELF. FOR NOW.", len: 32, hot: 1,
        u(s, k) { const fu = s.dropS < 12 ? ez(s.dropS / 1.5) * ez((12 - s.dropS) / 4) : 0;
          return [[ACC.tz, Math.sin(s.now * .19) * .07, s.P * s.hy, fu], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; } },
      shatter: { n: "07", t: "CONSEQUENCES", cap: "THIS IS WHY WE CAN'T HAVE NICE THINGS.", len: 16, hot: 2,
        u(s, k) { return [[.35 + 2.7 * (1 - Math.exp(-k * .1)), dir.seed % 97, s.now * .11 + dir.seed, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; } }
    };
    const dir = { cur: null, b0: 0, t0: 0, nxt: null, nb0: 0, x0: 0, xd: 1, kind: 0, recent: [], seed: 1, lastDrop: 0, lastBeatAt: 0, bi: .55, slate: 0, prevBeats: -1 };
    function pick(hy) { const keys = Object.keys(CH).filter(k => k !== "shatter" && !dir.recent.includes(k) && k !== dir.cur);
      const w = keys.map(k => (CH[k].hot ? .4 + hy * 1.6 : 1.4 - hy)); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < keys.length; i++) { r -= w[i]; if (r <= 0) return keys[i]; } return keys[0]; }
    function go(name, kind, ms, s) { dir.nxt = name; dir.nb0 = s.beats; dir.x0 = s.now; dir.xd = ms / 1000; dir.kind = kind; dir.recent.push(name); if (dir.recent.length > 3) dir.recent.shift(); }
    function director(s) {
      if (!dir.cur) { dir.cur = "picto"; dir.b0 = s.beats; dir.t0 = s.now; dir.slate = s.now; dir.recent = ["picto"]; dir.seed = 1 + Math.random() * 90; }
      if (s.dropAt !== dir.lastDrop) { dir.lastDrop = s.dropAt; if (s.dropS < .5 && dir.cur !== "shatter" && dir.nxt !== "shatter") { dir.seed = 1 + Math.random() * 90; go("shatter", 4, 380, s); } }
      if (!dir.nxt && s.beats !== dir.prevBeats && s.beats - dir.b0 >= CH[dir.cur].len) go(pick(s.hy), [0, 1, 2, 3][Math.random() * 4 | 0], (900 + Math.random() * 1300) * (1.3 - s.hy * .5), s);
      dir.prevBeats = s.beats;
      if (dir.nxt && s.now - dir.x0 >= dir.xd) { dir.cur = dir.nxt; dir.b0 = dir.nb0; dir.t0 = dir.x0; dir.nxt = null; dir.slate = s.now; } }


    let lastNow = 0;
    const B = { progs: [...Object.values(PR), XT.p], resize(w, h) { mk(w, h); },
      frame(ctx, out) { if (!tA) mk(ctx.w, ctx.h); const S0 = ctx.S, now = ctx.t, dt = ctx.dt;
        const s = { now, ph: S0.phase, P: S0.pulse, B: S0.bass, hy: S0.hype, beats: S0.beat, dropAt: Math.round((ctx.t - S0.drop) * 4), dropS: S0.drop, tc: [ctx.t] };
        director(s);
        ACC.gr += dt * (.15 + s.hy * .55) + (s.ph < .1 ? dt * s.P * 1.5 : 0); ACC.gz += dt * (.5 + s.hy * 1.8); ACC.tz += dt * (.6 + s.hy * 2.4);
        if (Math.floor(s.beats) !== ACC.lb) { ACC.lb = Math.floor(s.beats); ACC.tx2 = (Math.random() - .5) * 4.2; ACC.tz2 = -2.6 + Math.random() * 3.6; }
        const kd = 1 - Math.exp(-dt * 14); ACC.dx += (ACC.tx2 - ACC.dx) * kd; ACC.dz += (ACC.tz2 - ACC.dz) * kd;
        const kc = 1 - Math.exp(-dt * 2.2), ox = ACC.cx, oz = ACC.cz; ACC.cx += (ACC.dx - .6 - ACC.cx) * kc; ACC.cz += (ACC.dz - ACC.cz) * kc;
        if (Math.hypot(ACC.cx - ox, ACC.cz - oz) > dt * .05) { const want = -Math.atan2(ACC.cz - oz, ACC.cx - ox); let d = want - ACC.ch; d = Math.atan2(Math.sin(d), Math.cos(d)); ACC.ch += d * (1 - Math.exp(-dt * 6)); }
        const kA = s.beats - dir.b0 + s.ph;
        const run = (name, k, tgt) => { const S = CH[name].u(s, k), p = PR[name]; gx.pass(p, tgt, { uT: now, uK: k, uPh: s.ph, uP: s.P, uB: s.B, uHy: s.hy, uDrop: s.dropS, uS0: S[0], uS1: S[1], uS2: S[2], uS3: S[3] }); };
        if (!dir.nxt) { run(dir.cur, kA, out); return out; }
        run(dir.cur, kA, tA); run(dir.nxt, s.beats - dir.nb0 + s.ph, tB); const x = cl((now - dir.x0) / dir.xd);
        XT.run(tA, tB, out, x, ["burn", "zoom", "glitch", "whip", "flash"][dir.kind], dir.seed, ctx.c); return out; },
      overlay(g, ctx) { const S0 = ctx.S; tx = g; T = g.canvas; const sc = Math.min(T.height / 576, T.width / 1024); g.save(); g.scale(sc, sc); const Wv = T.width / sc, Hv = T.height / sc;
        typeLayer({ now: ctx.t, ph: S0.phase, beats: S0.beat, dropS: S0.drop, tc: [ctx.t] }, Wv, Hv); g.restore(); } };
    let tx = null, T = null;
  const SANS = '"Helvetica Neue", "Arial Black", "Arial", sans-serif', MONO = '"Consolas", "Courier New", monospace';
    function txt(str, x, y, size, wt, col, al, ls) { tx.font = `${wt} ${size}px ${SANS}`; if ("letterSpacing" in tx) tx.letterSpacing = (ls || 0) + "px"; tx.fillStyle = col; tx.globalAlpha = al; tx.fillText(str, x, y); }
    function typeLayer(s, W, H) { const m = 26; tx.textBaseline = "alphabetic";
      const ch = CH[dir.cur], dark = dir.cur === "picto" ? "#141210" : "#efe6d6", acc = "#ff5c14";
      tx.globalAlpha = .75; tx.strokeStyle = dark; tx.lineWidth = 1.5; for (const [x, y, dx, dy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { tx.beginPath(); tx.moveTo(x + dx * 16, y); tx.lineTo(x, y); tx.lineTo(x, y + dy * 16); tx.stroke(); }
      txt("HOW TO TEACH YOUR CAT ABOUT GUN VIOLENCE", m + 24, m + 14, 13, 700, dark, .8, 3);
      const [pos] = s.tc, tc = `${String(pos / 60 | 0).padStart(2, "0")}:${String(pos % 60 | 0).padStart(2, "0")}:${String((pos % 1) * 24 | 0).padStart(2, "0")}`;
      tx.font = `400 15px ${MONO}`; if ("letterSpacing" in tx) tx.letterSpacing = "2px"; tx.fillStyle = dark; tx.globalAlpha = .8; tx.textAlign = "right"; tx.fillText("TC " + tc, W - m - 24, m + 14);
      tx.fillStyle = acc; tx.globalAlpha = .5 + .5 * (s.ph < .25 ? 1 : 0); tx.beginPath(); tx.arc(W - m - 24 - tx.measureText("TC " + tc).width - 14, m + 9, 4, 0, 7); tx.fill();
      txt("SIDE B · REEL 3", W - m - 24, H - m - 8, 13, 700, dark, .8, 3); tx.textAlign = "left";
      txt(ch.n + "   " + ch.t, m + 24, H - m - 8, 13, 700, dark, .8, 3);
      const st = s.now - dir.slate;
      if (st < 3.2 && !dir.nxt) { const a = ez(st / .45), b = ez((3.2 - st) / .5), y0 = H * .62; tx.save(); tx.beginPath(); tx.rect(0, y0 - 150, W, 190); tx.clip();
        const off = (1 - a) * 120 + (1 - b) * -140; txt(ch.n, m + 40, y0 + off, 150, 900, acc, 1, -4); txt(ch.t, m + 250, y0 - 52 + off * 1.15, 46, 900, dark, 1, 1);
        tx.globalAlpha = 1; tx.fillStyle = dark; tx.fillRect(m + 250, y0 - 30 + off * 1.15, 520 * ez((st - .2) / .8) * b, 3); txt("CHAPTER " + ch.n + " OF 07", m + 250, y0 + 2 + off * 1.15, 14, 700, dark, .85, 4); tx.restore(); }
      else if (st > 3.6 && !dir.nxt) { const a = ez((st - 3.6) / .8); txt(ch.cap, m + 24, H - m - 40, 17, 700, dark, .92 * a, 2); }
      if (dir.cur === "guns" && !dir.nxt && st > 3.2 && Math.floor(s.beats - dir.b0) % 4 === 0 && s.ph < .45) { tx.save(); tx.translate(W / 2, H / 2 + 10); tx.rotate(-.12); const sc = 1 + (.45 - s.ph) * .5; tx.scale(sc, sc); tx.textAlign = "center";
        tx.font = `900 130px ${SANS}`; tx.globalAlpha = 1; tx.lineWidth = 10; tx.strokeStyle = "#111"; tx.strokeText("BANG!", 0, 40); tx.fillStyle = acc; tx.fillText("BANG!", 0, 40); tx.restore(); tx.textAlign = "left"; }
      if (dir.cur === "picto" && !dir.nxt) { const x0 = W * .56, k = s.beats - dir.b0; txt("FIG. 6", x0, 120, 64, 900, "#141210", 1, -1);
        const L = ["THE CAT", "THE CUP", "THE EDGE", "DON'T."]; L.forEach((t, i) => { const on = Math.floor(k / 4) % 4 === i; txt(String(i + 1).padStart(2, "0"), x0, 190 + i * 52, 16, 700, on ? acc : "#141210", .9, 2); txt(t, x0 + 46, 196 + i * 52, 34, 900, on ? acc : "#141210", on ? 1 : .85, 0); });
        txt("ISSUED BY THE DEPARTMENT OF THINGS FALLING", x0, H - 108, 13, 700, "#141210", .75, 3); }
      if (dir.cur === "tunnel" && !dir.nxt && st > 3.2) { tx.textAlign = "right"; txt("ITEMS REMAINING: " + (s.dropS < 12 ? "0" : "∞"), W - m - 24, m + 48, 15, 700, acc, .95, 3); tx.textAlign = "left"; }
      tx.globalAlpha = 1; }


    return B; }
};
