// REEL VJ mixer — a two-deck video mixer for Canvas2D clip sets (the game's Brack Box wall, grown up).
// Deck A plays the current clip, deck B the incoming one, deck C an overlay layer in a blend mode.
// Clips draw on 2D canvases at `res`× the wall size; the GPU does the transition, overlay, feedback and FX rack.
// A director reads the track (hype, drops) and runs four sections — intro, build, peak, breakdown — each with its own
// clip pool, cut speed, transition set and FX intensity. Hard cuts only on drops.
import { build } from "../glsl/chunks.js";
import { Fluid } from "../sim/fluid.js";
import { ReactionDiffusion } from "../sim/rd.js";

export const TRANS = ["fade", "dissolve", "iris", "melt", "punch", "slices", "diff", "wipe", "mosaic", "luma", "ripple", "glitch", "zoom", "blinds", "doors", "ink", "flow", "chrome", "burn", "wash", "rot", "shatter", "echo", "swarm", "quartz", "stencil", "grid"];   // quartz/stencil: eXit (stencil reads a wordmark field from set.transTex); wash/rot are engine-driven (fluid / reaction-diffusion mask), only via set.transAdd
export const BLENDS = ["screen", "multiply", "difference", "add", "overlay", "exclusion", "lighten"];

const SECT = {
  // gaps are in beats and always land on phrase lines (multiples of 8 or 16), so cuts fall on 2/4/8-bar boundaries
  intro:     { gaps: [16, 16, 32], trans: ["fade", "dissolve", "luma", "ripple", "wipe", "ink"], dur: [3, 6], fx: .3, over: .25, fb: .35, kal: .1 },
  build:     { gaps: [16, 16, 32, 8], trans: ["wipe", "slices", "iris", "melt", "mosaic", "dissolve", "ripple", "diff", "luma", "blinds", "doors", "ink"], dur: [1.4, 3.2], fx: .65, over: .45, fb: .45, kal: .3 },
  peak:      { gaps: [8, 16, 16, 8], trans: ["punch", "glitch", "slices", "diff", "iris", "zoom", "mosaic", "melt", "wipe", "dissolve", "luma", "blinds", "doors", "ink"], dur: [.35, 1.6], fx: 1, over: .55, fb: .55, kal: .4 },
  breakdown: { gaps: [16, 32, 16], trans: ["fade", "luma", "ripple", "melt", "dissolve", "wipe", "ink"], dur: [3, 7], fx: .35, over: .4, fb: .65, kal: .15 },
};

// ---------- pass 1: decks → transition → overlay → feedback (written to a ping-pong, so the next frame can feed back) ----------
const MIX = build(`uniform sampler2D tA, tB, tC, tPrev, tM; uniform float uK, uSeed, uOvA, uFb, uFz, uFr; uniform int uKind, uBlend, uKal; uniform vec3 uAcc;
vec3 A(vec2 u){ return texture(tA,u).rgb; } vec3 B(vec2 u){ return texture(tB,u).rgb; }
float inb(vec2 u){ return step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.); }
float lum(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
vec3 trans(vec2 uv){
  float k=uK, E=k<.5?2.*k*k:1.-pow(-2.*k+2.,2.)/2., asp=uRes.x/uRes.y; vec2 p=(uv-.5)*vec2(asp,1.);
  if(k>=1.) return B(uv);
  if(k<=0.) return A(uv);   /* no transition running: the last kind must not keep drawing (dissolve left 6% black blocks with A==B) */
  if(uKind==0) return mix(A(uv),B(uv),E);                                                          // fade
  if(uKind==1){ float h=h21(floor(uv*vec2(20.,9.))+uSeed); vec3 a=A(uv), b=B(uv);                 // dissolve: wall-sized blocks, edges flash difference
    return h<E ? b : h<E+.06 ? abs(a-b) : a; }
  if(uKind==2){ float R=E*1.35, d=length(p); vec3 c=d<R?B(uv):A(uv);                              // iris with an accent ring
    return mix(c,uAcc,smoothstep(.006+.03*(1.-E),0.,abs(d-R))*step(E,.995)); }
  if(uKind==3){ float n=h11(floor(uv.x*60.)+uSeed), off=max(0.,(1.-E*(1.+n))*1.2);                 // melt: columns drip down
    return uv.y>=off ? B(vec2(uv.x,uv.y-off)) : A(uv); }
  if(uKind==4){ float sb=.5+.5*E, sa=1.+E*2.5; vec2 ub=(uv-.5)/sb+.5, ua=(uv-.5)/sa+.5;             // punch: old frame flies at you, new one lands
    return mix(B(ub)*inb(ub), A(ua), 1.-E); }
  if(uKind==5){ float i=floor((1.-uv.y)*12.), kk=sat(E*1.6-i*.05), dir=mod(i,2.)<.5?-1.:1.;        // slices slide in from alternating sides
    vec2 ub=vec2(uv.x-(1.-kk)*dir,uv.y); return inb(ub)>0. ? B(ub) : A(uv); }
  if(uKind==6){ vec3 a=A(uv), b=B(uv), c=mix(a,abs(a-b),sin(E*PI)); return mix(c,b,E*E*E); }        // difference flash
  if(uKind==7){ float n=uv.x*.75+(1.-uv.y)*.25+(vnoise(uv*vec2(9.,4.)+uSeed)-.5)*.18, th=E*1.4-.2;   // wipe: inked diagonal edge
    vec3 c=n<th?B(uv):A(uv); return mix(c,uAcc,smoothstep(.02,0.,abs(n-th))*step(E,.995)); }
  if(uKind==8){ float bs=1.+sin(E*PI)*42.; vec2 q=(floor(uv*uRes/bs)+.5)*bs/uRes;                    // mosaic up, swap, mosaic down
    return E<.5 ? A(q) : B(q); }
  if(uKind==9){ float l=lum(B(uv)), th=E*1.25-.12; vec3 c=l<th?B(uv):A(uv);                          // luma key: the new clip's shadows arrive first
    return mix(c,uAcc,smoothstep(.04,0.,abs(l-th))*.7*step(E,.995)); }
  if(uKind==10){ float d=length(p); vec2 off=normalize(p+1e-4)*sin(d*38.-E*24.)*.018*sin(E*PI);    // ripple
    float r=E*1.6; return mix(A(uv+off),B(uv+off),1.-smoothstep(r-.1,r,d)); }   // the new clip grows out from the centre
  if(uKind==11){ float bd=floor(uv.y*26.), st=floor(E*14.), h=h21(vec2(bd,st+uSeed));                // glitch cut: rows tear, rgb splits, cut lands
    float dx=(h-.5)*.35*sin(E*PI); vec2 u=uv+vec2(dx,0.); bool nb=h21(vec2(bd*1.7,st))<E;
    vec3 c=vec3(nb?B(u+vec2(.01,0.)).r:A(u+vec2(.01,0.)).r, nb?B(u).g:A(u).g, nb?B(u-vec2(.01,0.)).b:A(u-vec2(.01,0.)).b); return c; }
  if(uKind==13){ float bx=fract(uv.x*10.), w=E*1.15-.08*h11(floor(uv.x*10.)+uSeed); return bx<w ? B(uv) : A(uv); }   // blinds open across the frame
  if(uKind==14){ float o=E*.5; vec2 ua=uv+vec2(uv.x<.5?o:-o,0.);                                     // doors: the old frame splits and slides off
    return abs(uv.x-.5)<o ? B(uv) : mix(A(ua),vec3(0.),.25*E); }
  if(uKind==15){ float n=fbm2(uv*vec2(asp,1.)*3.+uSeed,5)+.35*(1.-length(p)), th=1.25-E*1.5;           // ink blot: the new clip bleeds in from the middle, inked edge
    vec3 c=n>th?B(uv):A(uv); return mix(c,vec3(.07,.06,.09),smoothstep(.035,0.,abs(n-th))*step(E,.995)); }
  if(uKind==16){ vec2 w=vec2(fbm2(uv*vec2(asp,1.)*2.2+uSeed+E*1.3,4),fbm2(uv*vec2(asp,1.)*2.2+uSeed+7.3-E*1.3,4))-.5; float s=sin(E*PI);   // fluid fade: both clips flow, the new one bleeds in along the current
    vec2 ua=uv+w*.16*s, ub=uv-w*.1*s; float n=fbm2((uv+w*.5)*vec2(asp,1.)*2.6+uSeed,5), th=E*1.35-.2;
    vec3 c=mix(A(ua),B(ub),smoothstep(n-.07,n+.07,th)); return c+uAcc*exp(-abs(n-th)*38.)*.55*s; }
  if(uKind==17){ float n=fbm2(vec2(uv.x*7.+uSeed,uSeed),3), off=max(0.,(1.-E*(1.25+n*.6))*1.15), y=uv.y-off;   // chrome melt: the old clip pours down, a mirror bead on its lip
    vec3 c=uv.y>=off?B(vec2(uv.x,y)):A(uv); float lip=exp(-abs(uv.y-off)*uRes.y*.08)*step(.001,off)*step(E,.995);
    return c*(1.-.6*lip)+vec3(.95,.96,1.)*lip*(.6+.4*sin(uv.x*90.+E*20.)); }
  if(uKind==18){ float l=lum(A(uv))*.6+fbm2(uv*vec2(asp,1.)*4.+uSeed,4)*.7, th=E*1.5-.15, e=th-l;   // bloom burn: bright parts burn away first, edges glow white-hot to accent
    vec3 c=e>0.?B(uv):A(uv); float g=exp(-abs(e)*24.)*step(E,.995); return c+mix(uAcc,vec3(1.,.95,.8),g*g)*g*1.6; }
  if(uKind==19){ vec2 e=1./vec2(textureSize(tM,0)); float d=texture(tM,uv).r, m=d*.8+E*1.15-.38;    // ink wash: a live fluid sim is the matte; the new clip arrives where the ink is
    float g=length(vec2(texture(tM,uv+vec2(e.x,0.)).r-texture(tM,uv-vec2(e.x,0.)).r,texture(tM,uv+vec2(0.,e.y)).r-texture(tM,uv-vec2(0.,e.y)).r));
    vec3 c=mix(A(uv),B(uv),smoothstep(.47,.53,m)); return mix(c,vec3(.02,.015,.015),smoothstep(.07,0.,abs(m-.5))*step(E,.995)*.85)+uAcc*sat(g*6.)*.35*sin(E*PI); }
  if(uKind==20){ float r=texture(tM,uv).g, m=r*1.6+E*1.3-.42+(vnoise(uv*vec2(asp,1.)*30.)-.5)*.06;     // rot: reaction-diffusion coral eats the old clip
    vec3 c=m>.5?B(uv):A(uv)*(1.-.5*smoothstep(.2,.5,m)); return mix(c,uAcc*.35+vec3(.05,.04,.02),smoothstep(.06,0.,abs(m-.5))*step(E,.995)); }
  if(uKind==21){ vec2 q=uv*vec2(asp,1.)*4.5, ci=floor(q); float bd=9.; vec3 col=B(uv); float sh=0.;   // shatter: voronoi shards of the old clip shrink, spin and fall away
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=ci+vec2(i,j), cj=g+.5+.4*(vec2(h21(g+uSeed),h21(g*1.7+uSeed))-.5);
      float hj=h21(g*2.3+uSeed), t=sat(E*1.6-hj*.6), s=max(.001,1.-t*t*1.1), a=(hj-.5)*6.*t*t;
      vec2 mj=cj+vec2((cj.x-asp*2.25)*.12, -t*t*1.6)*t; vec2 src=cj+rot(-a)*((q-mj)/s);
      float own=1e9; for(int jj=-1;jj<=1;jj++) for(int ii=-1;ii<=1;ii++){ vec2 g2=floor(src)+vec2(ii,jj), c2=g2+.5+.4*(vec2(h21(g2+uSeed),h21(g2*1.7+uSeed))-.5); own=min(own,length(src-c2)); }
      float dj=length(src-cj); if(dj<=own+1e-4 && s>.002 && dj<bd){ bd=dj; vec2 su=src/vec2(asp,1.)/4.5; col=A(su)*(1.-.35*t); sh=t; } }
    return col; }
  if(uKind==22){ float s=sin(E*PI); vec2 q=(uv-.5)*(1.-.045*s); q=rot(.035*s)*q; vec3 pv=texture(tPrev,q+.5).rgb*.93;   // echo: the feedback engine; the old clip leaves a trail of copies that shrink back into the new one
    vec3 c=mix(A(uv),B(uv),smoothstep(.25,.85,E)); return max(c,pv*s); }
  if(uKind==23){ return mix(A(uv),B(uv),E)*(1.-.88*sin(E*PI)); }                                                   // swarm: the frame goes dark; the particles (drawn after) carry the picture across
  if(uKind==24){ float n=7., i=floor(uv.x*n), fx=fract(uv.x*n)-.5, g=sin(E*PI);                    // quartz: glass shafts rise like a graph, the new clip bent through them
    float top=E*1.75-(h11(i*3.7+uSeed)*.3+abs(i-3.)*.07); if(uv.y>top) return A(uv);
    vec3 b=B(uv+vec2(-fx*abs(fx)*.12*g/n*4.,.02*g*sin(uv.y*7.+i)));
    float st=h21(vec2(floor(gl_FragCoord.x/2.),floor(gl_FragCoord.y/38.)+i*7.));
    vec3 tint=mix(vec3(1.,.42,.08),vec3(.5,.18,1.),sat(uv.y*1.1+.15*sin(i*2.1+uSeed)))*(.7+.5*st);
    vec3 rod=mix(b,b*.7+tint*.55,.65*g);
    rod+=vec3(1.,.9,.8)*(smoothstep(.43,.5,abs(fx))*.55+smoothstep(.014,0.,abs(uv.y-top))*1.2)*g;    // edges + the cap catch the light
    for(int j=0;j<6;j++){ float fj=float(j), hx=h11(i*7.3+fj*3.1+uSeed)-.5, dir=mod(fj,2.)<.5?1.:-1.;   // light runs up and down the fine grain (Clint 12/17): saturated yellow/orange and violet->orange
      float lx=smoothstep(3.2/uRes.x*n,.6/uRes.x*n,abs(fx-hx*.8)); float lg=smoothstep(14./uRes.x*n,0.,abs(fx-hx*.8));
      float y0=fract(h11(i*1.7+fj*5.3)+dir*(uTime*(.45+.35*h11(fj+i))+uBeat.x*.07))*1.6-.3, dy=(uv.y-y0)*dir;
      float tail=smoothstep(-.42,0.,dy)*smoothstep(.02,0.,dy);
      vec3 lc=mod(fj,2.)<.5?mix(vec3(1.,.9,.05),vec3(1.,.35,.0),sat(-dy/.42)):mix(vec3(.6,.1,1.),vec3(1.,.4,.05),sat(-dy/.42));
      float a2=tail*g*step(uv.y,top); rod=mix(rod,lc*(1.3+.8*uBeat.z),sat(lx*a2)); rod+=lc*lg*lg*a2*.35; }
    return rod; }
  if(uKind==25){ float x1=.97, wv=.46/asp, s1=sat(E/.3), f2=sat((E-.62)/.38);                        // stencil: his wordmark runs up the right edge, its letters open onto the new clip, then it floods
    vec2 lu=vec2((uv.y-.04)/.92,(x1-uv.x)/wv); float L=0.; if(lu.x>0.&&lu.x<1.&&lu.y>0.&&lu.y<1.){ vec2 l=texture(tM,lu).rg; L=fract(uSeed)<.5?l.r:l.g; }
    float let=smoothstep(.48,.52,L)*step(lu.x,s1), key=smoothstep(.4,.43,L)*(1.-smoothstep(.47,.5,L))*step(lu.x,s1);
    float edge=mix(1.05,-.15,f2*f2)+(fbm2(vec2(uv.y*6.,uSeed),3)-.5)*.12*sin(f2*PI);
    float m=max(let,smoothstep(edge-.01,edge+.01,uv.x));
    vec3 c=mix(A(uv),B(uv),m); return mix(c,vec3(.95,.9,.8),key*(1.-f2)); }
  if(uKind==26){ float R=6., ln=1.6/uRes.y*R; vec2 g=vec2((uv.x-.5)*asp,uv.y-.5)*R; vec2 id=floor(g), f=g-id;   // grid (Break of Dawn): cells of the new clip flip in on springs, flashing its colours first (colour cue)
    vec3 cue=vec3(.9); float cs=-1.; for(int i=0;i<16;i++){ vec3 q=B(vec2(.125+.25*mod(float(i),4.),.125+.25*floor(float(i)/4.))); float sv=max(q.r,max(q.g,q.b))-min(q.r,min(q.g,q.b))+.2*lum(q); if(sv>cs){ cs=sv; cue=q; } } cue=mix(cue,cue/max(.001,max(cue.r,max(cue.g,cue.b))),.7);   // the incoming clip's most vivid colour (16 probes), pushed toward full brightness
    float h=h21(id*1.37+floor(uSeed*97.)), t0=h*.72+fract((id.x*.07+id.y*.11))*.1, t=max(0.,(E-t0)/.22);
    float pk=t>0.?1.-exp(-5.5*t)*cos(8.*t):0., w=abs(cos(PI*clamp(pk,0.,1.15)*.5+PI*.5)), on=step(.001,t);
    vec2 d=abs(f-.5); float hw=.5*min(1.,pk*1.08), bx=on*step(d.x,hw)*step(d.y,.5);
    float edge=bx*max(step(hw-ln,d.x),step(.5-ln,d.y))*(1.-sat(t-1.));
    vec3 cell=mix(cue,B(uv),smoothstep(.25,.85,t)), c=mix(A(uv),cell,bx);
    vec2 hc=abs(f-vec2(0.,1.)); float hs=.07*sat(t*3.)*(1.-sat(t-1.)), hb=step(max(hc.x,hc.y),hs)*on;
    c=mix(c,vec3(.02),edge); c=mix(c,cue,hb); c=mix(c,vec3(.02),hb*step(hs-ln,max(hc.x,hc.y)));
    return c; }
  vec3 c=vec3(0.); float z=sin(E*PI)*.25;                                                         // zoom blur through the cut
  for(int i=0;i<10;i++){ vec2 u=(uv-.5)*(1.-z*float(i)/10.)+.5; c+=E<.5?A(u):B(u); } return c/10.;
}
vec3 blend(vec3 a, vec3 b){
  if(uBlend==0) return 1.-(1.-a)*(1.-b);
  if(uBlend==1) return a*b;
  if(uBlend==2) return abs(a-b);
  if(uBlend==3) return min(a+b,1.);
  if(uBlend==4) return mix(2.*a*b,1.-2.*(1.-a)*(1.-b),step(.5,a));
  if(uBlend==5) return a+b-2.*a*b;
  return max(a,b); }
void main(){ vec2 uv=vUv;
  if(uKal>0 && uv.x>.5) uv.x=1.-uv.x;                       // mirror fold (left half onto the right)
  if(uKal>1 && uv.y<.5) uv.y=1.-uv.y;                       // and top onto the bottom
  vec3 c=trans(uv);
  if(uOvA>0.){ float g=(uBlend==0||uBlend==3||uBlend==6)?1.-.8*smoothstep(.45,.85,lum(c)):1.; c=mix(c,blend(c,texture(tC,uv).rgb),uOvA*g); }   // brightening blends back off on pale frames
  if(uFb>0.){ float asp=uRes.x/uRes.y; vec2 q=(vUv-.5)*vec2(asp,1.); q=rot(uFr)*q/uFz; vec2 u=q/vec2(asp,1.)+.5;
    vec3 pv=texture(tPrev,u).rgb*.92; c=mix(c,max(c,pv),uFb*(1.-.85*smoothstep(.45,.9,lum(c)))); }   // trails: last frame a little bigger, a little turned (held back on pale frames so they don't wash white)
  o=vec4(c,1.); }`, ["hash", "noise"]);

// ---------- pass 2: the FX rack, at screen resolution ----------
const FX = build(`uniform float uEcg; uniform vec3 uEcgC;
// heart monitor trace: P wave, QRS spike, T wave per beat; amplitude rides the kick and the hype
float ecgW(float f){ return .12*exp(-pow((f-.1)/.03,2.))-.18*exp(-pow((f-.2)/.012,2.))+1.*exp(-pow((f-.235)/.014,2.))-.32*exp(-pow((f-.27)/.014,2.))+.22*exp(-pow((f-.48)/.05,2.)); }
uniform sampler2D tSrc; uniform vec2 uShake; uniform float uInv; uniform float uRot; uniform float uFx, uZoom, uSplit, uGhost, uGlitch, uGSeed, uHue, uStrobe, uFlash, uDim, uScan, uLines, uDuo, uPost, uGrain; uniform vec3 uDuoA, uDuoB;
vec3 hue(vec3 c, float a){ vec3 y=mat3(.299,.596,.211,.587,-.274,-.523,.114,-.322,.312)*c; float h=atan(y.z,y.y)+a, ch=length(y.yz);
  return mat3(1.,1.,1.,.956,-.272,-1.106,.621,-.647,1.703)*vec3(y.x,ch*cos(h),ch*sin(h)); }
void main(){ vec2 uv=(vUv-.5)*(1.-uZoom); uv.x*=uRes.x/uRes.y; uv=rot(uRot)*uv; uv.x/=uRes.x/uRes.y; uv+=.5+uShake;
  if(uGlitch>0.){ float bd=floor(uv.y*uLines/6.), h=h21(vec2(bd,uGSeed)); if(h<.22) uv.x+=(h21(vec2(bd*3.1,uGSeed+1.))-.5)*.14*uGlitch; }
  vec2 s=vec2(uSplit,0.);
  vec3 c=vec3(texture(tSrc,uv+s).r, texture(tSrc,uv).g, texture(tSrc,uv-s).b);
  if(uGhost>0.) c=mix(c,abs(c-texture(tSrc,uv-vec2(uGhost*.012,0.)).rgb),.22*uGhost);
  if(uHue!=0.) c=hue(c,uHue);
  if(uDuo>0.){ float l=dot(c,vec3(.299,.587,.114)); c=mix(c,mix(uDuoA,uDuoB,smoothstep(.15,.85,l)),uDuo); }   // duotone in two of the board's colours
  if(uPost>0.){ c=mix(c,floor(c*4.+.5)/4.,uPost); }                                                           // poster steps
  if(uInv>0.) c=mix(c,1.-c,uInv);                                                                   // bar-line invert (hit boards)
  if(uEcg>0.){ float bg=1.-smoothstep(.04,.2,dot(c,vec3(.299,.587,.114)));   /* drawn on the dark background only, so it sits behind the subject */
    for(int L=0;L<3;L++){   /* three monitor lanes, one per band: bass = one beat per complex, mids = two, highs = four; a quiet band flatlines */
      float per=L==0?1.:L==1?.5:.25, base=L==0?.2:L==1?.52:.82, lv=L==0?uAud.y:L==1?uAud.z:uAud.w;
      vec3 col=L==0?uEcgC:L==1?vec3(1.,.55,.08):vec3(.92,.88,.8);
      float span=2., xb=vUv.x*span, head=mod(uBeat.x+uBeat.y+float(L)*.37,span), age=mod(head-xb,span), amp=(L==0?.12:.07)*(.25+1.4*lv)*(.8+.4*uBeat.w);
      float st=.004*per, d=1e3; for(int i=-4;i<=4;i++){ float xx=xb+float(i)*st; float y=base+ecgW(fract(xx/per))*amp; d=min(d,length(vec2(float(i)*st/span*uRes.x/uRes.y,vUv.y-y))); }   /* sample step follows the lane, so the fast lanes keep solid strokes */
      float ln=exp(-d*d*uRes.y*uRes.y*.25)+exp(-d*uRes.y*.08)*.25, fade=exp(-age*1.6)*step(age,span-.05)+smoothstep(.06,0.,age)*1.5;
      c+=col*ln*fade*bg*uEcg*(L==0?1.:.7); } }
  c+=uStrobe+uFlash;
  c+=(h21(gl_FragCoord.xy+float(uFrame%97)*7.)-.5)*uGrain;                      // grain
  c*=1.-uScan*step(fract(vUv.y*uLines/3.),.333);                             // the wall is still a screen
  c*=1.-uDim;
  o=vec4(max(c,0.),0.); }`, ["hash"]);

// swarm: one particle per cell of the frame; each lifts its pixel off the old clip, flies a swirling path and lands as the new clip's pixel
const SWARM_VS = `#version 300 es
uniform sampler2D tA, tB; uniform float uK, uSeed; uniform vec2 uGrid, uRes; out vec3 vC; out float vA;
float h(float n){ return fract(sin(n*12.9898+uSeed)*43758.5453); }
void main(){ int id=gl_VertexID; float gx=float(id%int(uGrid.x)), gy=float(id/int(uGrid.x)); vec2 home=(vec2(gx,gy)+.5)/uGrid;
  float r=h(float(id)), r2=h(float(id)+.37), E=clamp(uK*1.15-r*.15,0.,1.), s=sin(E*3.14159);
  float a=r2*6.2832+E*(3.+r*4.)*(r<.5?-1.:1.); vec2 off=vec2(cos(a),sin(a))*(.12+.3*r)*pow(s,1.2)+vec2((home.x-.5)*.25,.1-.25*r2)*s;
  vec2 p=home+off; vC=E<.5?texture(tA,home).rgb:texture(tB,home).rgb; vA=smoothstep(0.,.08,s)+step(.92,E)*0.;
  gl_Position=vec4(p*2.-1.,0.,1.); gl_PointSize=max(1.5,uRes.y/uGrid.y*(1.+.8*s)); }`;
const SWARM_FS = `#version 300 es
precision highp float; in vec3 vC; in float vA; out vec4 o; void main(){ vec2 q=gl_PointCoord-.5; float m=smoothstep(.5,.3,length(q)); o=vec4(vC*(1.+.4*vA),m*vA); }`;

const rngOf = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

export function createMixer(E, set, opt = {}) {
  const gx = E.gx, res = opt.res || 2, W = set.W, H = set.H, CW = W * res, CH = H * res;
  const pM = gx.program(MIX, "vjMix"), pF = gx.program(FX, "vjFx"), gpu = set.gpu || { clips: {}, progs: [] };
  // engine transitions (only boards that add them through set.transAdd pay for the sims): wash = stable fluids, rot = Gray-Scott
  const ENG = (set.transAdd || []).concat(set.transOnly || []), eng = {};   /* a forced engine kind with no sim falls back to flow (engOk) */
  if (ENG.includes("wash")) eng.wash = new Fluid(gx, 64, 29, 320, 144);
  if (ENG.includes("rot")) eng.rot = new ReactionDiffusion(gx, 256, 116, { fk: "vec2 fk(vec2 uv){ return vec2(.0545,.062); }", seed: "uniform vec4 uSd[6]; float seedB(vec2 uv){ float s=0.; for(int i=0;i<6;i++){ vec2 d=(uv-uSd[i].xy)*vec2(2.2,1.); s=max(s,step(length(d),uSd[i].z)); } return s; }" });
  const ecgOn = k => { const L = set.ecg || []; if (!L.length || !vj) return 0; const a = L.includes(vj.cur) ? 1 : 0, b = vj.nxt ? (L.includes(vj.nxt) ? 1 : 0) : a; return a + (b - a) * (vj.nxt ? k : 0); };
  const pSw = ENG.includes("swarm") ? gx.program(SWARM_FS, "vjSwarm", SWARM_VS) : null;
  const engProgs = [...(pSw ? [pSw] : []), ...(eng.wash ? eng.wash.progs : []), ...(eng.rot ? eng.rot.progs : [])], engOk = k => k === "swarm" ? !!(pSw && pSw.done && pSw.ok) : !["wash", "rot"].includes(k) ? true : !!eng[k] && (k === "wash" ? eng.wash.progs : eng.rot.progs).every(p => p.done && p.ok);
  let engT0 = -1, engSd = null, black = null;
  function engine(t, S) {   // steps the sim behind the running transition and returns its texture for tM
    const k = vj.kind, c = { uRes: [64, 29], uTime: t, uFrame: 0 }; if (!eng[k]) return black;
    if (k === "wash") { const F = eng.wash, R = rngOf((vj.seed * 1000) | 0);
      if (engT0 !== vj.t0) { engT0 = vj.t0; for (let i = 0; i < 6; i++) F.step(c, 1 / 60, { dyeDiss: 60, velDiss: 60, iters: 2 }); engSd = [];
        for (let i = 0; i < 4; i++) engSd.push([.15 + R() * .7, .15 + R() * .7, R() * 6.28]); }
      const e = Math.min(1, (t - vj.t0) / vj.dur), sp = 260 / Math.max(.4, vj.dur);
      for (const [x, y, a] of engSd) F.splat(c, x, y, Math.cos(a + e * 3) * sp, Math.sin(a + e * 3) * sp, [.5, .5, .5], .002 + .02 * e);
      if (S.kick) F.splat(c, Math.random(), Math.random(), (Math.random() - .5) * 600, (Math.random() - .5) * 600, [1, 1, 1], .004);   // kicks throw extra ink into the matte
      F.step(c, 1 / 60, { curl: 30, iters: 10, velDiss: .5, dyeDiss: .05 }); return F.dye.read; }
    const D = eng.rot, cR = { uRes: [256, 116], uTime: t };
    if (engT0 !== vj.t0) { engT0 = vj.t0; const R = rngOf((vj.seed * 1000) | 0), sd = []; for (let i = 0; i < 6; i++) sd.push(R(), R(), .012 + R() * .02, 0); engSd = sd; D.step({ ...cR, uFrame: 0, uSd: sd }, 2); }
    const dt = Math.min(.1, Math.max(.008, t - (engine.lt ?? t - .016))); engine.lt = t;   // steps follow wall time so the coral front keeps pace with the transition on slow GPUs
    D.step({ ...cR, uFrame: 99999, uSd: engSd }, Math.round((14 + 40 / Math.max(.5, vj.dur)) * dt * 60)); return D.tex; }
  const mk = () => { const c = document.createElement("canvas"); c.width = CW; c.height = CH; return c; };
  const cv = { A: mk(), B: mk(), C: mk() }, tex = { A: gx.texture(null), B: gx.texture(null), C: gx.texture(null) }, tx = { ...tex };
  // GPU clips (3D) render straight into a deck target instead of a 2D canvas
  // opt.hd: GPU decks and the mix buffer follow the output size (sharp 3D at full screen res); Canvas2D decks stay at W*res and are filtered up
  let MW = CW, MH = CH; const gT = {}; const gpuTarget = k => gT[k] || (gT[k] = gx.target(MW, MH, { float: false, depth: true }));
  let pp = gx.pingpong(MW, MH, { float: false });
  let aaLvl = opt.hd ? 2 : 1, aaN = 0;   // HD clips take 2 samples while the frame budget allows it
  const fit = (w, h) => { const sc = Math.min(1, (window.VJ_HDMAX || opt.hdMax || 1920) / w); w = Math.round(w * sc); h = Math.round(h * sc); if (!opt.hd || (w === MW && h === MH)) return; MW = w; MH = h; for (const k in gT) { gT[k].dispose(); delete gT[k]; } pp.dispose(); pp = gx.pingpong(MW, MH, { float: false }); };
  const clean = set.clean || [];
  const names = [...Object.keys(set.scenes), ...Object.keys(gpu.clips)], acc = (set.accents || ["#ff8a2a"]).map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
  let vj = null, rnd = Math.random, lastDrop = null, hs = 0, fxS = .3, flashAt = -9, hadDrop = false;
  const pick = (a) => a[rnd() * a.length | 0];
  // clip rules: no mirror fold on clips with text or one-sided framing, late clips wait, busy clips never stack on each other
  const noMirror = set.noMirror || [], minBeat = set.minBeat || {}, busy = set.busy || [];
  // luminance of each clip (per inverted/normal), measured once from its deck; pale pairs don't get stacked, pale inversions are skipped
  const LUM = {}, probe = document.createElement("canvas"); probe.width = 16; probe.height = 8; const pg = probe.getContext("2d", { willReadFrequently: true });
  const measure = (c, key) => { if (LUM[key] !== undefined) return; pg.drawImage(c, 0, 0, 16, 8); const d = pg.getImageData(0, 0, 16, 8).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; LUM[key] = s / (d.length / 4) / 255; };
  const inv = (name, v) => v % 5 === 0 && !(set.noInv || []).includes(name) && !(LUM[name + "|i"] > .72);
  const lumOf = (name, v) => LUM[name + (inv(name, v) ? "|i" : "|n")];
  const bags = {}; const bagPick = sect => { const X = SECT[sect]; let b = bags[sect]; if (!b || !b.length) { b = bags[sect] = (set.transOnly || X.trans.concat(set.transAdd || [])).slice().sort(() => rnd() - .5); if (vj && b[b.length - 1] === vj.kind) b.unshift(b.pop()); } return b.pop(); };
  const seen = new Set(), warmed = new Set(); let warmF = 0, primed = false;   // clips drawn at least once (first draws pay one-off canvas/texture setup)
  const draw = (k, name, v, P, hy, now, b, S) => { seen.add(name);
    if (gpu.clips[name]) { const T = gpuTarget(k); gpu.clips[name](T, { P, hy, now, b, v, beat: S.beat, phase: S.phase, S, aa: aaLvl }); tx[k] = T.tex; return; }
    tx[k] = tex[k]; const c = cv[k], g = c.getContext("2d"); g.setTransform(res, 0, 0, res, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.shadowBlur = 0;
    set.bind(g, v, S); g.save(); set.scenes[name](P, hy, now, b); g.restore(); const iv = inv(name, v);
    if (iv) { g.globalCompositeOperation = "difference"; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over"; }   // some versions come out inverted
    measure(c, name + (iv ? "|i" : "|n")); gx.upload(tex[k], c); };
  const section = S => { const sinceDrop = S.drop * (S.bpm || 120) / 60;
    if (hadDrop && sinceDrop < 32 && hs > .5) return "peak"; if (hs > .7) return "peak"; if (hs > .4) return "build"; return hadDrop ? "breakdown" : "intro"; };
  const choose = (hot, S) => { const pool = names.filter(k => !vj.recent.includes(k) && k !== vj.over && k !== vj.cur && k !== vj.nxt && !(vj.saveFavs && (set.dropFavs || []).includes(k)) && (S ? S.beat >= (minBeat[k] || 0) : true) && (!gpu.clips[k] || gpu.ok(k)) && !(set.cue && k in set.cue && !(vj.plays || {})[k]) && !(set.noRandom && set.noRandom.includes(k)) && !(set.afterFirst && set.afterFirst.includes(k) && !(vj.plays || {})[k]) && !(set.maxPlays && set.maxPlays[k] != null && ((vj.plays || {})[k] || 0) >= set.maxPlays[k])), p1 = pool.length ? pool : names.filter(k => k !== vj.cur && k !== vj.nxt && !(set.cue && k in set.cue && !(vj.plays || {})[k]) && !(set.noRandom && set.noRandom.includes(k)) && !(set.afterFirst && set.afterFirst.includes(k) && !(vj.plays || {})[k]) && !(set.noRandom && set.noRandom.includes(k)) && !(set.afterFirst && set.afterFirst.includes(k) && !(vj.plays || {})[k]) && !(set.maxPlays && set.maxPlays[k] != null && ((vj.plays || {})[k] || 0) >= set.maxPlays[k]) && (!gpu.clips[k] || gpu.ok(k))), p2 = hot ? p1.filter(k => set.hot.includes(k)) : p1, L = p2.length ? p2 : p1;   /* recent + maxPlays can empty a small pool: fall back to anything ready */
    if (set.weight) { const w = L.map(set.weight), tot = w.reduce((a, c) => a + c, 0); let r = rnd() * tot; for (let i = 0; i < L.length; i++) { r -= w[i]; if (r <= 0) return L[i]; } } return pick(L); };
  const crispK = () => { const C = set.crisp || []; if (!C.length) return 0; return (C.includes(vj.cur) ? (vj.nxt ? 1 - (vj.kNow ?? 0) : 1) : 0) + (vj.nxt && C.includes(vj.nxt) ? (vj.kNow ?? 0) : 0); };   /* set.crisp: hero clips that get no grain at all */
  function go(t, S, hot, kind, dur) {
    const X = SECT[vj.sect]; if (vj.nxt) { vj.cur = vj.nxt; vj.cv = vj.nv; vj.nxt = null; }
    const n = vj.forceNext && vj.forceNext !== vj.cur ? vj.forceNext : choose(hot, S); vj.forceNext = null; vj.nxt = n; vj.plays = vj.plays || {}; vj.plays[n] = (vj.plays[n] || 0) + 1; vj.nv = 1 + (rnd() * 1e6 | 0); vj.t0 = t; vj.kind = (set.transInto && set.transInto[n]) || kind || window.VJ_TRANS || bagPick(vj.sect);   /* set.transInto {clip: kind}: a clip always opens with its transition */ vj.seed = rnd() * 100; if (!engOk(vj.kind)) vj.kind = "flow";
    const XD = (set.durs && set.durs[vj.sect]) || X.dur; vj.dur = window.VJ_DUR || dur || XD[0] + rnd() * (XD[1] - XD[0]); if (set.transMin && set.transMin[vj.kind]) vj.dur = Math.max(vj.dur, set.transMin[vj.kind]);   /* set.transMin: per-kind minimum seconds (eXit stencil holds the name) */   /* set.durs: per-board [lo, hi] seconds per section (A3: long liquid mixes) */ vj.recent.push(n); if (vj.recent.length > Math.min(set.recentN || 4, names.length - 2)) vj.recent.shift();
    fxRoll(X, n); vj.acc = pick(acc);
    vj.over = null; vj.overLock = false; if (rnd() < X.over && !busy.includes(n)) { const op = names.filter(k => k !== n && k !== vj.cur && !busy.includes(k) && !(set.noOverlay || []).includes(k) && S.beat >= (minBeat[k] || 0) && (!gpu.clips[k] || gpu.ok(k))), o = op.length ? pick(op) : null; if (o) { vj.over = o; vj.ov = 1 + (rnd() * 1e6 | 0); vj.om = BLENDS.indexOf(pick(set.blends || BLENDS)); vj.overTo = S.beat + 8 + (rnd() * 3 | 0) * 8; } }
  }
  // feedback, mirror and hue get re-rolled on cuts and on phrase lines in between, so long holds still move
  function fxRoll(X, n) { const hot = vj.sect === "peak" || vj.sect === "build"; vj.duo = hot && rnd() < .22 ? .55 + rnd() * .35 : 0; vj.post = hot && !vj.duo && rnd() < .15 ? .6 : 0;
    vj.duoA = pick(acc).map(v => v * .35); vj.duoB = pick(acc).map(v => Math.min(1, v * 1.1 + .1)); vj.fb = rnd() < X.fb ? .45 + rnd() * .4 : 0; vj.fz = 1.008 + rnd() * .035; vj.fr = (rnd() - .5) * .03;
    vj.kal = rnd() < X.kal && !noMirror.includes(n) ? 1 + (rnd() * 2 | 0) : 0; vj.hue = vj.sect === "peak" && rnd() < .35 ? (rnd() - .5) * 1.2 : 0; }
  const nextAt = (beat, gap) => { const u = gap >= 16 ? 16 : 8; return Math.ceil((beat + gap) / u) * u; };
  function reset(S) { rnd = rngOf((Math.floor(S.beat / 8) * 2654435761) >>> 0 || 7); const first = S.beat < 16 ? set.first : pick(names);
    vj = { cur: first, cv: 1, nxt: null, nv: 0, t0: 0, dur: 1, kind: "fade", seed: 0, at: Math.ceil((S.beat + (S.beat < 16 && set.firstAt ? set.firstAt : 4)) / 8) * 8,   /* set.firstAt: beats the opening clip holds */ recent: [first], fxAt: 0, fb: 0, fz: 1.02, fr: 0, kal: 0, over: null, ov: 0, om: 0, overTo: 0, acc: acc[0], hue: 0, sect: "intro" };
    lastDrop = S.drop; hs = S.hype; hadDrop = S.drop < 900 && S.beat > 64; vj.fxAt = nextAt(S.beat, 16); }
  const api = {
    progs: [pM, pF, ...engProgs, ...gpu.progs], get state() { return vj; },
    frame(ctx, out) {
      const { t, dt, S, c } = ctx; if (!vj) reset(S); fit(out.w, out.h); if (opt.hd && ++aaN % 60 === 0 && E.dtAvg) aaLvl = E.dtAvg > (E.refMs || 16.7) * 1.15 ? 1 : E.dtAvg < (E.refMs || 16.7) * 1.02 ? 2 : aaLvl;
      if (t < vj.t0) vj.t0 = t; if (t < flashAt) flashAt = -9;   // time went backwards (seek / loop export): no stale transition or flash
      hs += (S.hype - hs) * Math.min(1, dt * 1.5); vj.sect = section(S); const X = SECT[vj.sect]; fxS += (X.fx - fxS) * Math.min(1, dt * .8);
      const dropped = S.drop < lastDrop - .5; lastDrop = S.drop; if (S.drop > 900) hadDrop = false;   // a looping track starts its arc again
      if (dropped && set.dropFavs && (set.dropAlways || rnd() < .6)) vj.forceNext = pick(set.dropFavs.filter(k => !gpu.clips[k] || gpu.ok(k)).concat(set.dropAlways ? [] : [null]));   /* set.dropAlways: every drop lands on a fav */   // some clips are built for the drop
      const onFav = dropped && (set.dropStay || set.dropFavs || []).find(k => k === vj.nxt || k === vj.cur);   // a drop clip already up: the drop lands on it, no cut away
      if (onFav) { vj.forceNext = null; hadDrop = true; vj.lastCut = S.beat; vj.sect = "peak"; vj.cur = onFav; if (vj.nxt === onFav) vj.cv = vj.nv; vj.nxt = null; vj.over = null; vj.kal = 0; vj.fb = .5; vj.at = nextAt(S.beat, set.dropHold || 8); flashAt = t; }
      else if (dropped && set.dropTransFrom && set.dropTransFrom[vj.cur] && !vj.nxt) { const [dk, dd, dn] = set.dropTransFrom[vj.cur]; hadDrop = true; vj.lastCut = S.beat; vj.sect = "peak"; if (dn) vj.forceNext = dn; go(t, S, false, dk, dd); vj.fb = 0; vj.at = nextAt(S.beat, set.dropHold || 16); }   /* set.dropTransFrom {clip: [kind, sec, nextClip]}: a scripted clip leaves on the drop by its own exit (BoD: monitor -> nmHands, folder cover -> doors) */
      else if (dropped) { hadDrop = true; vj.lastCut = S.beat; vj.sect = "peak"; go(t, S, true, pick(set.dropTrans || ["punch", "glitch", "zoom", "iris"]), .2 + rnd() * .25); vj.fb = .7; vj.at = nextAt(S.beat, set.dropHold || 16); flashAt = t; }   /* set.dropTrans / set.dropHold (beats to the next cut): opt-in, defaults unchanged */
      if (dropped && set.dropClean) vj.over = null;   /* set.dropClean: the hit lands on the drop clip alone */
      if (dropped && set.dropOver) { const d = set.dropOver(Math.round(S.tt ?? t)); if (d) vj.ovPend = { d, at: S.beat + (d[3] || 0) }; }
      if (vj.ovPend && S.beat >= vj.ovPend.at) { const d = vj.ovPend.d; vj.ovPend = null; vj.over = d[0]; vj.ov = 1 + (rnd() * 1e6 | 0); vj.om = BLENDS.indexOf(d[1]); vj.overTo = S.beat + (d[2] || 16); vj.overLock = true; }   /* d[3]: beats after the hit, so the drop itself lands clean */   /* set.dropOver(dropTime) -> [clip, blend, beats, delayBeats]: a signature layer combo locked onto that drop */
      // set.follow: a one-shot that leads somewhere (the heart dive ends in the pipe maze) plays out in full, then hands over to its follower
      if (vj.cur !== vj.curK) { vj.curK = vj.cur; vj.curB = S.beat; }
      const fol = set.follow && set.follow[vj.cur];
      if (fol && !vj.nxt) { if (S.beat - vj.curB < fol.after) vj.at = Math.max(vj.at, vj.curB + fol.after + 1);
        else if ((!gpu.clips[fol.next] || gpu.ok(fol.next))) { vj.forceNext = fol.next; go(t, S, false, fol.trans || "fade", fol.dur ?? .35); vj.lastCut = S.beat; vj.at = nextAt(S.beat, fol.hold || 16); } }   /* follow.hold: beats the follower rides (opt-in) */
      if (vj.over && S.beat >= vj.overTo) { vj.over = null; vj.overLock = false; }
      const dropSoon = (S.nextDrop ?? 999) * (S.bpm || 120) / 60 < 8;   // the drop gets the cut: don't spend one just before it
      const toDrop = (S.nextDrop ?? 999) * (S.bpm || 120) / 60, held = S.beat - (vj.lastCut ?? S.beat);
      // a long hold before a drop still gets one quick cut, as long as it finishes 2 beats before the hit
      const squeeze = !set.noSqueeze && !set.dropPlan && !(set.hold && set.hold[vj.cur]) && dropSoon && held >= 24 && toDrop >= 4 && !vj.nxt;   /* set.noSqueeze: long holds ride into the drop (A3) */
      vj.saveFavs = dropSoon;   // drop clips are saved for the hit itself
      if (dropSoon && vj.at <= S.beat && !squeeze) vj.at = S.beat + 1;
      // drop-built clips (set.preDrop, e.g. doors that open on the hit) get cut in a few bars before half the drops
      const dKey = Math.round(t + (S.nextDrop ?? 999));
      if (set.preDrop && dropSoon && toDrop >= 3 && !vj.nxt && vj.pdKey !== dKey) { vj.pdKey = dKey; const pd = set.preDrop.filter(k => k !== vj.cur && (!gpu.clips[k] || gpu.ok(k)));
        const useIt = pd.length && !vj.pdLast && rnd() < .6; vj.pdLast = useIt;   // never the same trick two drops running
        if (useIt) { vj.forceNext = pick(pd); vj.saveFavs = false; go(t, S, false, "fade", Math.min(1, (toDrop - 2) * 60 / (S.bpm || 120))); vj.lastCut = S.beat; vj.at = S.beat + 16; } }
      /* set.dropAfter(dropTime) -> [clip, beatsAfter, holdBeats, avoidNext[]]: a feature clip that follows a drop's hero clip, once per drop */
      if (set.dropAfter && S.drop < 900) { const lT = Math.round((S.tt ?? t) - S.drop), da = set.dropAfter(lT), bA = S.drop * (S.bpm || 120) / 60;
        if (da && bA >= da[1] && bA < da[1] + 8 && vj.daKey !== lT && !vj.nxt && (!gpu.clips[da[0]] || gpu.ok(da[0]))) { vj.daKey = lT; if (vj.cur !== da[0]) { vj.forceNext = da[0]; go(t, S, false, "iris", .9); } (da[3] || []).forEach(k => vj.recent.includes(k) || vj.recent.push(k)); vj.lastCut = S.beat; vj.at = S.beat + (da[2] || 24); } }   /* da[3]: clips kept out of the very next pick */
      /* set.endWith = [clip, trackSec]: from that playhead time to the end, one clip closes the track (no more cuts) */
      if (set.endWith) { const [ec, es] = set.endWith; if ((S.tt ?? 0) < es) vj.endK = 0; else { vj.at = Math.max(vj.at, S.beat + 1); if (!vj.endK && !vj.nxt && (!gpu.clips[ec] || gpu.ok(ec))) { vj.endK = 1; if (vj.cur !== ec) { vj.forceNext = ec; vj.saveFavs = false; go(t, S, false, "fade", 1.2); } vj.lastCut = S.beat; } } }
      /* set.dropPlan(dropTime) -> [[clip, beatsBefore, fadeSec?], ...]: a scripted run-up into each drop. Inside the widest window no random cuts happen;
         each entry cuts in once when the drop is that many beats away (seek-safe: only the tightest open window fires). */
      const pT = Math.round((S.tt ?? t) + (S.nextDrop ?? 999)), plan = set.dropPlan && (S.nextDrop ?? 999) < 900 ? set.dropPlan(pT) : null;   /* S.tt = track playhead (seek-safe); engine t is wall time */
      if (plan && plan.length && toDrop <= Math.max(...plan.map(p => p[1]))) { vj.at = Math.max(vj.at, S.beat + 1);
        let e = null; for (const p of plan) if (toDrop <= p[1] && (!e || p[1] < e[1])) e = p;
        const key = pT + ":" + e[0];
        if (vj.planKey !== key && !vj.nxt && toDrop >= 1 && (!gpu.clips[e[0]] || gpu.ok(e[0]))) { vj.planKey = key; if (vj.cur !== e[0]) { vj.forceNext = e[0]; vj.saveFavs = false; go(t, S, false, "fade", e[2] ?? .8); } vj.lastCut = S.beat; } }
      /* set.cue = { clip: beat }: a once-per-track feature scene, cut in on that beat (never random-picked before it; cap repeats with set.maxPlays), held set.hold[clip] beats */
      if (set.cue && !vj.nxt) for (const k in set.cue) if (!(vj.plays || {})[k] && S.beat >= set.cue[k] && S.beat < set.cue[k] + 16 && k !== vj.cur && (!gpu.clips[k] || gpu.ok(k))) { vj.forceNext = k; vj.saveFavs = false; go(t, S, false, "fade", 2.5); vj.lastCut = S.beat; vj.at = S.beat + ((set.hold && set.hold[k]) || 32); vj.fxAt = nextAt(S.beat, 16); console.log("VJ cue " + k + " @beat " + S.beat.toFixed(1)); break; }
      if (set.until && set.until[vj.cur] && !vj.nxt && !dropSoon) { const u = set.until[vj.cur];   /* set.until {clip: {done(), max}}: the clip holds until it says it is done (max beats), then cuts on the next beat */
        if (!u.done() && held < (u.max || 96)) vj.at = Math.max(vj.at, S.beat + 1); else if (vj.uK !== vj.lastCut) { vj.uK = vj.lastCut; vj.at = Math.min(vj.at, S.beat + 2); } }
      if (vj.nxt && set.preDrop && set.preDrop.includes(vj.nxt) && dropSoon) {}
      else if (squeeze) { go(t, S, false, null, Math.min(1.2, (toDrop - 2) * 60 / (S.bpm || 120))); vj.lastCut = S.beat; vj.at = S.beat + 16; }
      else if (S.beat >= vj.at && !vj.nxt && !dropSoon) { vj.lastCut = S.beat; go(t, S, vj.sect === "peak" && rnd() < .5); vj.at = nextAt(S.beat, pick((set.gaps && set.gaps[vj.sect]) || X.gaps)); vj.fxAt = nextAt(S.beat, 16); }
      else if (S.beat >= vj.fxAt) { if (rnd() < .5 || held >= 24) fxRoll(X, vj.cur); vj.fxAt = nextAt(S.beat, held >= 24 ? 8 : 16); }
      if (vj.over && !vj.overLock) { const a = lumOf(vj.cur, vj.cv), o = lumOf(vj.over, vj.ov); if (a > .55 && o > .55) vj.over = null; }   // two pale layers stacked = mush
      if (noMirror.includes(vj.cur) || (vj.nxt && noMirror.includes(vj.nxt)) || (vj.over && noMirror.includes(vj.over))) vj.kal = 0;
      if (opt.force && names.includes(opt.force())) { vj.cur = opt.force(); vj.nxt = null; vj.over = null; }
      if (window.VJ_GO && !vj.nxt && names.includes(window.VJ_GO)) { vj.forceNext = window.VJ_GO; window.VJ_GO = null; go(t, S, false); }   /* debug: start a transition into this clip now (with VJ_TRANS / VJ_DUR) */
      { const fo = window.VJ_OVER; if (fo) { if (vj.over !== fo[0]) vj.ov = 7; vj.over = fo[0]; vj.om = BLENDS.indexOf(fo[1]); vj.overTo = S.beat + 99; vj.overLock = true; } }   /* debug: force an overlay [clip, blend] */
      if (vj.over && (clean.includes(vj.cur) || clean.includes(vj.nxt))) vj.over = null;   // HD clips are shown on their own
      if (window.VJ_RAW) { vj.fb = 0; vj.kal = 0; vj.over = null; vj.hue = 0; vj.duo = 0; vj.post = 0; }   // debug: clips as drawn, no mixer FX
      S.sect = vj.sect;   // clips can read the section (hit boards go dark in breaks)
      const P = S.pulse, hy = S.hype, b = S.bass, now = t;
      if (!primed) { primed = true;   /* first frame only: every deck pays its one-off setup now, not on its first cut (3080, 12/16: 150 ms on the first B-deck cut, 100 ms on a late first draw) */
        const cn = Object.keys(set.scenes).find(n => !(set.noWarm || []).includes(n));
        for (const d of ["B", "C"]) { if (cn) draw(d, cn, 1, P, hy, now, b, S); gpuTarget(d); } gpuTarget("A");   // B/C canvases get their first raster + texture upload; GPU deck targets are allocated
        const bl = black || (black = gx.target(4, 4));
        for (let i = 0; i < TRANS.length; i++) gx.pass(pM, pp.write, { ...c, uRes: [MW, MH], tA: tx.A, tB: tx.B, tC: tx.C, tPrev: pp.read.tex, tM: bl, uK: .5, uKind: i, uSeed: 0, uOvA: .5, uBlend: i % 7, uFb: .5, uFz: 1.01, uFr: 0, uKal: 0, uAcc: acc[0] }); }   // every transition kind runs once (the frame's own mix pass overwrites this target)
      draw("A", vj.cur, vj.cv, P, hy, now, b, S); let k = 1;
      if (vj.nxt) { k = Math.min(1, (t - vj.t0) / vj.dur); vj.kNow = k; draw("B", vj.nxt, vj.nv, P, hy, now, b, S); }
      if (vj.over) draw("C", vj.over, vj.ov, P, hy, now, b, S);
      else if (!vj.nxt && ++warmF % 2 === 0) { let wv = 0; const w = names.find(n => { if ((set.noWarm || []).includes(n) || (gpu.clips[n] && !gpu.ok(n))) return false; wv = [1, 2, 5].find(v => !warmed.has(n + "|" + v)) || 0; return wv > 0; }); if (w) { warmed.add(w + "|" + wv); const lg = window.VJ_WARMLOG; if (lg) { gx.gl.finish(); } const t0 = lg ? performance.now() : 0; draw("C", w, wv, P, hy, now, b, S); if (lg) { gx.gl.finish(); console.log("VJ_WARM " + w + "|" + wv + " " + (performance.now() - t0).toFixed(1) + " ms at " + now.toFixed(2)); } } }   /* window.VJ_WARMLOG = 1: time each warm draw (finds which clip pays a first-use cost) */   /* warm-up covers variants too: v 2 = alternate look, v 5 = inverted (its first luma readback stalled ~350 ms on the 3080, A3 12/16) */   /* warm-up: while nothing else is mixing, pre-draw one unseen clip into the idle overlay deck every 3rd frame, so a clip's first cut never hitches (3080: 100-217 ms on first hmMaw / hmOcto) */
      gx.pass(pM, pp.write, { ...c, uRes: [MW, MH], tA: tx.A, tB: vj.nxt ? tx.B : tx.A, tC: tx.C, tPrev: pp.read.tex, tM: vj.nxt && eng[vj.kind] ? engine(t, S) : (vj.nxt && set.transTex && set.transTex(vj.kind)) || (black || (black = gx.target(4, 4))), uK: vj.nxt ? k : 0, uKind: TRANS.indexOf(vj.kind), uSeed: vj.seed,
        uOvA: vj.over ? (vj.overLock ? .72 : .45 + .35 * Math.sin(now * .6)) : 0, uBlend: vj.om, uFb: vj.fb * (.4 + .6 * hy) * (clean.includes(vj.cur) ? .25 : 1) * ((set.noFb || []).includes(vj.cur) ? 0 : 1),   /* set.noFb: no trails at all (Break of Dawn grid stays razor sharp) */ uFz: vj.fz, uFr: vj.fr, uKal: vj.kal, uAcc: vj.acc });
      if (vj.nxt && vj.kind === "swarm" && pSw && k < 1) { const gl = gx.gl, GW = 192, GH = Math.round(192 * MH / MW); gx.bind(pp.write); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        pSw.use({ tA: tx.A, tB: tx.B, uK: k, uSeed: vj.seed, uGrid: [GW, GH], uRes: [MW, MH] }); gl.bindVertexArray(gx.vao); gl.drawArrays(gl.POINTS, 0, GW * GH); gl.disable(gl.BLEND); }
      pp.swap(); if (vj.nxt && k >= 1) { vj.cur = vj.nxt; vj.cv = vj.nv; vj.nxt = null; }
      const hard = P > .85 && hy > .6, gseed = Math.floor(t * 30);
      const clA = clean.includes(vj.cur) ? 1 : 0, clB = vj.nxt ? (clean.includes(vj.nxt) ? 1 : 0) : clA, cl = clA + (clB - clA) * (vj.nxt ? k : 0), dirty = 1 - cl;   // HD clips skip the screen-wall FX
      // hit boards (set.hit): the bass shakes the wall, the kick punches in, the bar line inverts at the peak, the breaks go near black and
      // the last two beats before a drop are a held breath of darkness
      let hitDim = -1, shake = [0, 0], zoomX = 0, invX = 0, rotX = 0;
      if (set.hit) { const dropE = S.drop < 900 ? Math.max(0, 1 - S.drop / .6) : 0, sh = (S.bass * S.bass * (.3 + hy) * .012 * P + dropE * .02) * fxS;
        shake = [(rnd() - .5) * sh, (rnd() - .5) * sh * .6]; zoomX = (.05 * P * hy + .08 * dropE) * fxS;
        invX = vj.sect === "peak" && S.beat % 8 === 0 && S.phase < .07 && !(lumOf(vj.cur, vj.cv) > .55) ? 1 : 0;
        if (toDrop > 0 && toDrop < 2) hitDim = .97 * Math.min(1, (2 - toDrop) * 5);
        else if (hy < .5) hitDim = Math.min(vj.sect === "intro" ? .3 : .62, (.5 - hy) * 1.6);
        // bass voice (scanned notes): a blah swells and turns the wall for exactly as long as it's held (direction flips each note),
        // full-section bar notes breathe, short bums punch; the wall inhales (pulls back, darkens) just before a blah or tease,
        // and a tease (setup that cuts off) snaps back with a damped wobble
        if (S.noteK && S.noteK !== vj.nK0) { vj.nDir = -(vj.nDir || 1); } vj.nK0 = S.note > 0 ? S.noteK : "";
        const nt = S.note || 0, nd = vj.nDir || 1;
        if (S.noteK === "blah") { const sp = Math.exp(-(S.noteP || 0) * 9); zoomX += (.06 + .13 * sp) * nt; rotX = nd * (.07 * sp + .05 * (S.noteP || 0)) * nt; if (hitDim >= 0) hitDim *= 1 - .8 * nt; }   /* not scaled by the section: the blahs live in the quiet intro and must still hit; sharp attack, then a slow twist */
        else if (S.noteK === "hold") { zoomX += .022 * nt * fxS; rotX = nd * .012 * nt * fxS; }
        else if (S.noteK === "bum" || S.noteK === "tease") zoomX += (.03 + .04 * Math.exp(-(S.noteP || 0) * 9)) * nt;
        if (S.noteIn < .45) { const inh = 1 - S.noteIn / .45; zoomX -= .045 * inh * fxS; hitDim = Math.max(hitDim, .35 * inh); }
        if (S.tease > 0) { const u = 1 - S.tease; zoomX += .05 * S.tease * Math.sin(u * 22) * fxS; rotX += nd * .02 * S.tease * Math.sin(u * 17) * fxS; }
        if (S.snareP > .5) shake = [shake[0] + (rnd() - .5) * .006 * S.snareP * hy * fxS, shake[1]]; }
      gx.pass(pF, out, { ...c, uEcg: ecgOn(k), uEcgC: [1, .12, .08], tSrc: pp.read.tex, uFx: fxS, uZoom: .03 * P * fxS * hy + zoomX, uShake: shake, uInv: invX, uRot: rotX, uSplit: (.0015 + .006 * P * hy) * fxS * dirty, uGhost: P > .7 && hy > .5 ? P * fxS * dirty : 0, uGrain: (.11 - .08 * cl) * (1 - crispK()),
        uGlitch: hard ? hy * fxS * dirty : 0, uGSeed: gseed, uHue: vj.hue * fxS * dirty * (.5 + .5 * Math.sin(t * .4)), uStrobe: (P > .9 && hy > .78 && S.beat % 2 === 0 && vj.sect === "peak" && !(lumOf(vj.cur, vj.cv) > .6)) ? .12 * fxS : 0,
        uFlash: Math.max(0, 1 - (t - flashAt) / .35) * ((gpu.clips[vj.cur] || (vj.nxt && gpu.clips[vj.nxt])) ? .18 : 1) * (Math.max(lumOf(vj.cur, vj.cv) || 0, vj.nxt ? lumOf(vj.nxt, vj.nv) || 0 : 0) > .5 ? .1 : .55), uDuo: (vj.duo || 0) * fxS * dirty, uDuoA: vj.duoA || [0, 0, 0], uDuoB: vj.duoB || [1, 1, 1], uPost: (vj.post || 0) * fxS * dirty, uDim: hitDim >= 0 ? hitDim : hy < .5 ? Math.min(vj.sect === "intro" ? .14 : .3, (.5 - hy) * .9) * (opt.dim ?? 1) : 0, uScan: .14 * dirty, uLines: H });
      return out; },
  };
  return api;
}
