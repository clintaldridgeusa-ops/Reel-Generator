// Convex live GPU clips (Dec 2026, Clint: "You know what 95% takes now"). Four clips that sit between the Cycles films:
//   cxFerro  — the stable-fluids engine in a ferrofluid costume: black mirror liquid on bone stock (or black stock, studio strips).
//              A magnet wanders and pulls the liquid; the density field grows a hex field of spikes.
//              kick = spikes pop up · bass "blah" = the magnet drops in close, one crown stands for the whole note · snare = droplets thrown
//              highs = strip-light sparkle · drop = every spike at full height, the pool thrown outward
//   cxJelly  — the game's checker clip rebuilt on the GPU at output res: a checker sphere in a checker tunnel, box-filtered (crisp) edges.
//              The outline keeps the three-lobe wobble as jelly: damped springs; bass bulges, kicks knock and contract, it overshoots
//              and settles; lobes turn slowly; soft specular, orange/violet rim. drop = the big knock
//   cxGyroid — the game's gyroid() (porous chrome shell, hot core through the holes) drawn with Canvas2D at output size
//   cxPlate  — our own self-drawing sheet of the Convex Assembly (the 8-layer hero model): parts draw in on the beat, callouts land
//              on kicks, exploded spacing breathes with the bass, live spectrum, scope and ray-trace panels (FIG. C: rays bend through the objective lens, focal length = bass). Variants: cyanotype / parchment.
//              Drawn with Canvas2D at output size and uploaded, so the lines stay sharp at 1080p.
import { build } from "../glsl/chunks.js";
import { Fluid } from "../sim/fluid.js";
import { ConvexClips } from "./convex-clips.js";

/* ---------------- cxFerro ---------------- */
const FERRO = `uniform sampler2D tDye; uniform float uSp, uHy, uHi, uDark, uGrid, uT; uniform vec2 uMagP;
// The pool is a height field over the dye texture, ray-marched from a low three-quarter camera so the spikes read as spikes.
float D(vec2 uv){ return texture(tDye,uv).r; }
vec2 hexg(vec2 p){ vec2 r=vec2(1.,1.732), h=r*.5; vec2 a=mod(p,r)-h, b=mod(p-h,r)-h; return dot(a,a)<dot(b,b)?a:b; }
const float ASP=2.2222;
float Hh(vec2 uv){ if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return 0.; float d=D(uv); float pool=smoothstep(.06,.3,d);
  vec2 g=hexg(uv*vec2(ASP,1.)*uGrid); float r=length(g)*2.;                        // r: 0 at the cell centre, 1 at the edge
  float amp=sat((min(d,.9)-.16)*1.3)*uSp*smoothstep(.55,.25,length((uv-uMagP)*vec2(ASP,1.))); float cone=amp*pow(max(0.,1.-r),2.2);            // sharp cones that stand up with the field
  return pool*.025+d*.02+cone*.1; }
vec3 nrm(vec2 uv){ vec2 e=vec2(.0012,0.); float hx=Hh(uv+e.xy)-Hh(uv-e.xy), hz=Hh(uv+e.yx)-Hh(uv-e.yx); return normalize(vec3(-hx/(2.*e.x*ASP),1.,-hz/(2.*e.x))); }
vec3 envF(vec3 r){   // black studio, two tall softboxes left and right, one overhead strip, faint coloured bounce on black stock
  float sx=exp(-pow((r.x-.62)*5.,2.))*smoothstep(-.1,.4,r.y)*3.2+exp(-pow((r.x+.7)*6.,2.))*smoothstep(0.,.5,r.y)*2.;
  float top=exp(-pow((r.z-.35)*6.,2.))*smoothstep(.5,.9,r.y)*1.2;
  vec3 c=vec3(sx+top+.015); c+=mix(vec3(1.,.5,.15),vec3(.55,.25,1.),step(0.,r.x))*smoothstep(.2,-.1,r.y)*.25*uDark; return c; }
void main(){ float asp=uRes.x/uRes.y; vec2 q=(vUv-.5)*vec2(asp,1.);
  vec3 ta=vec3(.5*ASP,0.,.52), ro=ta+vec3(sin(uT*.07)*.15,.5,-.95); vec3 f=normalize(ta-ro), rt=normalize(cross(vec3(0,1,0),f)), up=cross(f,rt);
  vec3 rd=normalize(f*2.1+rt*q.x+up*q.y);
  float tf=-ro.y/rd.y; float t=max(0.,(ro.y-.17)/-rd.y), hit=0., ls=0.;   /* start at the top of the tallest spike */ vec3 p;
  for(int i=0;i<160;i++){ p=ro+rd*t; float h=Hh(vec2(p.x/ASP,p.z)); float dh=p.y-h; if(dh<.0006){ hit=1.; break; } if(t>tf) break; ls=clamp(dh*.2,.0005,.02); t+=ls; }
  if(hit>0.){ float a=t-ls,b=t; for(int i=0;i<7;i++){ float m=(a+b)*.5; vec3 pm=ro+rd*m; if(pm.y<Hh(vec2(pm.x/ASP,pm.z))) b=m; else a=m; } t=b; } else t=tf;
  p=ro+rd*t; vec2 uv=vec2(p.x/ASP,p.z); float d=D(uv);
  float m=smoothstep(.05,.09,d)*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  float sh=smoothstep(.02,.3,texture(tDye,uv+vec2(-.008,.02)).r);
  vec3 paper=mix(vec3(.84,.82,.78),vec3(.016,.015,.018),uDark); paper*=1.-sh*(.5-.3*uDark); paper*=exp(-t*.25)*1.15;
  vec3 n=nrm(uv), r=reflect(rd,n); float fr=.05+.95*pow(1.-max(dot(-rd,n),0.),5.);
  vec3 liq=vec3(.004)+envF(r)*(.12+.88*fr)*(.85+.5*uHi);
  vec3 c=mix(paper,liq,m);
  c+=uDark*vec3(1.,.45,.12)*exp(-length((uv-uMagP)*vec2(ASP,1.))*6.)*.1*(1.-m);
  c=mix(c,mix(vec3(.84,.82,.78),vec3(.016),uDark)*.7,smoothstep(1.2,2.4,t));   // far fog into the stock
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`;

/* ---------------- cxJelly ---------------- */
// The game's checker clip rebuilt on the GPU: a checker sphere turning inside a checker tunnel. The sphere's outline keeps the game's
// three-lobe wobble, now a damped spring (jelly): bass sets how far it wants to bulge, kicks knock it, it overshoots and settles.
const JELLY = `uniform float uR, uJ, uJ2, uLob, uRot, uZ, uHy, uInv, uRim, uSpec, uFlash;
// box-filtered checker: p in cell units, w = the pixel footprint; returns 0..1 coverage of the light cells
float chk(vec2 p, vec2 w){ w=max(w,vec2(1e-4)); vec2 i=2.*(abs(fract((p-.5*w)*.5)-.5)-abs(fract((p+.5*w)*.5)-.5))/w; return .5-.5*i.x*i.y; }
void main(){ float asp=uRes.x/uRes.y; vec2 p=(vUv-.5)*vec2(asp,1.);
  float a=atan(p.y,p.x), r0=length(p), px=1./uRes.y;
  float wob=1.+uJ*sin(3.*a+uLob)+uJ2*sin(2.*a-uLob*1.7);       // the jelly outline: three lobes plus a softer two-lobe sway
  float r=r0*wob, R=uR;
  vec3 col;
  // tunnel: angular cells x depth rings, rushing outward; fog to black toward the vanishing point
  float a2=atan(-p.y,-p.x); float da=min(fwidth(a),fwidth(a2));   /* no derivative spike on the atan seam */
  float dd=.556/max(r0,1e-3)+uZ; vec2 tq=vec2(a*12./PI, dd*4.), tw=vec2(da*12./PI, fwidth(dd)*4.);
  float tc=chk(tq+vec2(0.,0.), tw); tc=mix(tc,1.-tc,uInv);
  float near=smoothstep(R*1.0,R*1.0+.24,r0);                   // contact shadow round the sphere
  float far=exp(-max(dd-uZ-1.,0.)*.55);                         // depth fog
  vec3 lt=vec3(.93,.91,.86), dk=vec3(.018,.014,.026);
  col=mix(dk,lt*(.4+.6*uHy),tc)*mix(.12,1.,near)*far*mix(.4,1.,smoothstep(R,1.,r0));   /* deep walls darker, near walls lit */
  col+=vec3(1.,.54,.16)*.05*exp(-r0*3.)*(1.-near*.6);            // the sphere's warm spill on the near walls
  // sphere
  float fw=fwidth(r);
  float inS=smoothstep(R+fw*.75,R-fw*.75,r);
  if(inS>0.){ vec2 q=p*wob; float z=sqrt(max(R*R-dot(q,q),0.)); vec3 n=normalize(vec3(q,z));
    float lon=atan(q.x,z)+uRot, lat=asin(clamp(q.y/R,-1.,1.)); vec2 sq=vec2(lon,lat)*8./PI;
    float sc=chk(sq,fwidth(sq)); sc=mix(sc,1.-sc,uInv);
    vec3 base=mix(vec3(.03,.025,.035),vec3(.95,.93,.88),sc);
    vec3 L=normalize(vec3(-.55,.6,.75)), V=vec3(0.,0.,1.), H=normalize(L+V);
    float dif=.3+.7*max(dot(n,L),0.), sp=pow(max(dot(n,H),0.),28.)*uSpec+pow(max(dot(n,H),0.),4.)*.08;
    float fr=pow(1.-n.z,3.);
    vec3 rim=mix(vec3(1.,.54,.16),vec3(.6,.3,1.),smoothstep(-.6,.6,n.x-n.y));   // orange from the lower left, violet from the upper right
    vec3 s=base*dif*(.55+.45*n.z)+vec3(1.,.97,.92)*sp+rim*fr*uRim+uFlash*vec3(1.,.6,.25)*.25;
    col=mix(col,s,inS); }
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.); }`;

/* ---------------- cxPlate (Canvas2D at output size) ---------------- */
const PARTS = ["OBJECTIVE LENS", "POROUS SHELL", "CAPILLARY RING", "OP-ART SPHERE", "FERRO CROWN", "RESONATOR RINGS", "PLASMA CORE", "MENISCUS CAP"];
const GAP = [-4.6, -3.3, -2.25, -1.2, 0, 1.15, 2.2, 3.5];   // same layer stations as tools/blender/convex.py
const LOOK = [{ bg: "#0d2a52", bg2: "#081c3a", ink: "rgba(232,240,255,", acc: "#ff8a2a", grid: "rgba(160,200,255,.10)", font: "ui-monospace, Menlo, Consolas, monospace", it: "" },
  { bg: "#e9dcbd", bg2: "#d8c59c", ink: "rgba(58,36,18,", acc: "#a8321e", grid: "rgba(90,60,30,.10)", font: "Georgia, 'Times New Roman', serif", it: "italic " }];

function plateDraw(g, W, H, st, a) {
  const L = LOOK[window.CX_LOOK ?? st.look], S = a.S, u = H / 432, P = a.P, hy = a.hy;
  const ink = al => L.ink + al + ")";
  // stock
  const bg = g.createRadialGradient(W * .5, H * .45, H * .1, W * .5, H * .5, W * .7); bg.addColorStop(0, L.bg); bg.addColorStop(1, L.bg2); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  if (L === LOOK[1]) { for (const s of st.stains) { const sg = g.createRadialGradient(s[0] * W, s[1] * H, 0, s[0] * W, s[1] * H, s[2] * H); sg.addColorStop(0, "rgba(120,80,30,.10)"); sg.addColorStop(.8, "rgba(120,80,30,.04)"); sg.addColorStop(1, "rgba(120,80,30,0)"); g.fillStyle = sg; g.fillRect(0, 0, W, H); } }
  g.strokeStyle = L.grid; g.lineWidth = 1; const gs = 24 * u; g.beginPath(); for (let x = (W / 2) % gs; x < W; x += gs) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = (H / 2) % gs; y < H; y += gs) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
  // border + title block
  g.strokeStyle = ink(.7); g.lineWidth = 1.5 * u; g.strokeRect(14 * u, 14 * u, W - 28 * u, H - 28 * u); g.lineWidth = .7 * u; g.strokeRect(20 * u, 20 * u, W - 40 * u, H - 40 * u);
  // everything boxed sits on the sheet grid: edges on grid lines, sizes in whole cells (no free-floating "web page" boxes)
  const gx0 = (W / 2) % gs, gy0 = (H / 2) % gs, rowB = gy0 + Math.floor((H - 24 * u - gy0) / gs) * gs, rowT = rowB - 3 * gs;
  const tbW = 13 * gs, tbH = 3 * gs, tbX = gx0 + Math.floor((W - 24 * u - tbW - gx0) / gs) * gs, tbY = rowT; g.lineWidth = 1 * u; g.strokeRect(tbX, tbY, tbW, tbH);
  g.beginPath(); g.moveTo(tbX, tbY + 1.5 * gs); g.lineTo(tbX + tbW, tbY + 1.5 * gs); g.moveTo(tbX + 8 * gs, tbY + 1.5 * gs); g.lineTo(tbX + 8 * gs, tbY + tbH); g.stroke();
  g.fillStyle = ink(.92); g.font = `${L.it}700 ${19 * u}px ${L.font}`; g.textBaseline = "middle"; g.fillText("CONVEX ASSEMBLY", tbX + 10 * u, tbY + .75 * gs);
  g.font = `${L.it}${10 * u}px ${L.font}`; g.fillStyle = ink(.75); g.fillText(`SHEET 3/5  1:1  REV ${"ABCDEFG"[st.rev % 7]}`, tbX + 10 * u, tbY + 2.25 * gs); g.fillText(`${(S.bpm || 143).toFixed(1)} BPM`, tbX + 8 * gs + 10 * u, tbY + 2.25 * gs);
  // the assembly: side elevation along a horizontal axis
  const cy = H * .47, sc = 64 * u, cx = W * .5 - 20 * u;
  st.ex += ((1 + .22 * P * hy + (S.noteK === "blah" ? .45 * S.note : 0) + (S.drop < 1.2 ? .8 * Math.exp(-S.drop * 2) : 0)) - st.ex) * .18;
  const X = i => cx + GAP[i] * sc * .92 * st.ex;
  const rev = i => Math.max(0, Math.min(1, st.draw * 9 - i));   // part i draws in over its own slice of the reveal
  const dash = (len, q) => { if (q >= 1) g.setLineDash([]); else g.setLineDash([len * q, 1e5]); };
  // axis
  g.strokeStyle = ink(.5); g.lineWidth = 1 * u; g.setLineDash([18 * u, 5 * u, 3 * u, 5 * u]); g.beginPath(); g.moveTo(40 * u, cy); g.lineTo(W - 40 * u, cy); g.stroke(); g.setLineDash([]);
  const R = [.95, .78, .7, .5, .82, .62, .5, .55];
  for (let i = 0; i < 8; i++) { const q = rev(i); if (q <= 0) continue; const x = X(i), r = R[i] * sc, pop = st.pop[i];
    g.save(); g.translate(x, cy - pop * 10 * u); g.strokeStyle = ink(.95); g.lineWidth = (1.6 + pop * 1.2) * u; dash(r * 12, q);
    g.beginPath();
    if (i === 0) { g.moveTo(0, -r); g.quadraticCurveTo(-r * .32, 0, 0, r); g.quadraticCurveTo(r * .32, 0, 0, -r); }   // biconvex lens
    else if (i === 1) { g.arc(0, 0, r, 0, 7); g.moveTo(r * .8, 0); g.arc(0, 0, r * .8, 0, 7); }
    else if (i === 2) { g.ellipse(0, 0, r * .18, r, 0, 0, 7); g.moveTo(r * .12, 0); g.ellipse(0, 0, r * .06, r * .9, 0, 0, 7); }
    else if (i === 3) { g.arc(0, 0, r, 0, 7); }
    else if (i === 4) { g.arc(0, 0, r * .55, 0, 7); }
    else if (i === 5) { for (let k = 0; k < 3; k++) { const rr = r * (1 - k * .22); g.moveTo(rr * .14, 0); g.ellipse(0, 0, rr * .14, rr, 0, 0, 7); } }
    else if (i === 6) { g.arc(0, 0, r, 0, 7); g.moveTo(r * .55, 0); g.arc(0, 0, r * .55, 0, 7); }
    else { g.moveTo(-r * .12, -r); g.quadraticCurveTo(r * .35, 0, -r * .12, r); g.lineTo(-r * .12, -r); }
    g.stroke(); g.setLineDash([]);
    if (q >= 1) {   // detail once the outline is in
      g.lineWidth = .8 * u; g.strokeStyle = ink(.6); g.beginPath();
      if (i === 1) for (let k = 0; k < 16; k++) { const an = k / 16 * 6.283 + st.spin * .3, rr = r * .9; g.moveTo(Math.cos(an) * rr + 4 * u, Math.sin(an) * rr); g.arc(Math.cos(an) * rr, Math.sin(an) * rr, 4 * u, 0, 7); }
      if (i === 3) { for (let k = 1; k < 6; k++) { const w = Math.abs(Math.cos(k / 6 * Math.PI + st.spin)) * r; g.moveTo(w, 0); g.ellipse(0, 0, w, r, 0, 0, 7); } for (let k = -2; k <= 2; k++) { const y = k / 3 * r, w = Math.sqrt(Math.max(0, r * r - y * y)); g.moveTo(-w, y); g.lineTo(w, y); } }
      if (i === 4) { for (let k = 0; k < 18; k++) { const an = k / 18 * 6.283 + st.spin, sp = r * (.55 + (.18 + .5 * ((S.spec && S.spec[k]) || 0)) * (1 + pop)); g.moveTo(Math.cos(an - .09) * r * .55, Math.sin(an - .09) * r * .55); g.lineTo(Math.cos(an) * sp, Math.sin(an) * sp); g.lineTo(Math.cos(an + .09) * r * .55, Math.sin(an + .09) * r * .55); } }
      if (i === 6) { for (let k = 0; k < 7; k++) { const an = k / 7 * 6.283 - st.spin * 2; g.moveTo(0, 0); g.lineTo(Math.cos(an) * r * .5, Math.sin(an) * r * .5); } }
      g.stroke();
      if (i === 6) { const cg = g.createRadialGradient(0, 0, 0, 0, 0, r * .55); cg.addColorStop(0, L.acc); cg.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = .25 + .5 * P; g.fillStyle = cg; g.beginPath(); g.arc(0, 0, r * .55, 0, 7); g.fill(); g.globalAlpha = 1; }
    }
    g.restore();
    // callout: leader up or down, numbered bubble, label. It lands on this part's kick.
    const cq = Math.max(0, Math.min(1, st.call[i])); if (cq <= 0) continue;
    const up = i % 2 === 0, ly = up ? cy - r - 40 * u - (i % 4 === 0 ? 26 * u : 0) : cy + r + 32 * u   /* lower callouts stay clear of the dimension line */, ty = cy + (up ? -r : r) - pop * 10 * u;
    g.strokeStyle = ink(.85); g.lineWidth = 1 * u; g.beginPath(); g.moveTo(x, ty); g.lineTo(x, ty + (ly - ty) * cq); g.stroke();
    g.fillStyle = ink(1); g.beginPath(); g.arc(x, ty, 2.4 * u, 0, 7); g.fill();
    if (cq >= 1) { g.beginPath(); g.arc(x, ly, 11 * u, 0, 7); g.fillStyle = L.bg; g.fill(); g.strokeStyle = st.flash[i] > .1 ? L.acc : ink(.95); g.lineWidth = (1.2 + st.flash[i] * 2) * u; g.stroke();
      g.fillStyle = ink(.95); g.textAlign = "center"; g.font = `${L.it}700 ${11 * u}px ${L.font}`; g.fillText(String(i + 1).padStart(2, "0"), x, ly + .5 * u);
      const lft = i === 3; g.textAlign = lft ? "right" : "left"; g.font = `${L.it}${10.5 * u}px ${L.font}`; g.fillText(PARTS[i], x + (lft ? -16 : 16) * u, ly + (up ? -4 : 4) * u); g.textAlign = "left"; }   /* 04 reads to the left: the ferro crown's spikes own the space to its right */
  }
  // dimension line between first and last station (ticks flash on hats)
  if (st.draw > .95) { const y = rowT - 14 * u, x0 = X(0), x1 = X(7), lab = `${(8.1 * st.ex).toFixed(2)} u  OVERALL`; g.font = `${L.it}${10 * u}px ${L.font}`; const gw = g.measureText(lab).width / 2 + 8 * u, xm = (x0 + x1) / 2;   /* drafting style: the figure breaks the line */
    g.strokeStyle = ink(.7); g.lineWidth = 1 * u; g.beginPath(); g.moveTo(x0, y); g.lineTo(xm - gw, y); g.moveTo(xm + gw, y); g.lineTo(x1, y); g.moveTo(x0, y - 6 * u); g.lineTo(x0, y + 6 * u); g.moveTo(x1, y - 6 * u); g.lineTo(x1, y + 6 * u); g.stroke();
    for (let i = 0; i < 8; i++) { const x = X(i); if (Math.abs(x - xm) < gw) continue; g.strokeStyle = i === st.hatI ? L.acc : ink(.5); g.lineWidth = (i === st.hatI ? 2 : 1) * u; g.beginPath(); g.moveTo(x, y - 4 * u); g.lineTo(x, y + 4 * u); g.stroke(); }
    g.fillStyle = ink(.85); g.textAlign = "center"; g.font = `${L.it}${10 * u}px ${L.font}`; g.fillText(lab, xm, y); g.textAlign = "left"; }
  // panels on the grid, one cell apart: FIG. A spectrum, FIG. B scope, FIG. C ray trace through the objective lens
  const px = gx0 + Math.ceil((32 * u - gx0) / gs) * gs, py = rowT, ph = 3 * gs, nC = Math.max(3, Math.min(8, Math.floor(((tbX - gs - px) / gs - 2) / 3))), pw = nC * gs;
  const head = (x, w, long, short, right) => { g.font = `${L.it}${9 * u}px ${L.font}`; const rw = right ? g.measureText(right).width + 10 * u : 0;
    g.fillStyle = ink(.7); g.fillText(g.measureText(long).width + rw < w - 12 * u ? long : short, x + 6 * u, py + 9 * u);
    if (right) { g.textAlign = "right"; g.fillStyle = L.acc; g.fillText(right, x + w - 6 * u, py + 9 * u); g.textAlign = "left"; } };
  for (let k = 0; k < 2; k++) { const x = px + k * (pw + gs); g.strokeStyle = ink(.6); g.lineWidth = 1 * u; g.strokeRect(x, py, pw, ph);
    head(x, pw, k ? "FIG. B  PRESSURE / TIME" : "FIG. A  RESPONSE / FREQ", k ? "FIG. B" : "FIG. A");
    g.strokeStyle = k ? L.acc : ink(.95); g.lineWidth = 1.4 * u; g.beginPath();
    for (let j = 0; j <= 60; j++) { const f = j / 60, yy = k ? Math.sin(f * 6.283 * (2 + (S.beat % 4)) + a.now * 6) * (.15 + .6 * (S.bass || 0)) * Math.sin(f * Math.PI) : ((S.spec && S.spec[Math.min(17, f * 18 | 0)]) || 0) * .85 - .4;
      const X2 = x + 6 * u + f * (pw - 12 * u), Y2 = py + ph * .58 - yy * ph * .4; j ? g.lineTo(X2, Y2) : g.moveTo(X2, Y2); } g.stroke(); }
  rayPanel(g, px + 2 * (pw + gs), py, pw, ph, st, a, L, ink, u, head);
  // drop: a red-pencil circle and a note around the core
  if (S.drop < 4 && st.draw > .95) { const q = Math.min(1, S.drop / .5), x = X(6); g.strokeStyle = L.acc; g.lineWidth = 2.4 * u; g.setLineDash([360 * u * q, 1e5]); g.beginPath(); g.ellipse(x, cy, 1.2 * sc, .9 * sc, -.2, 0, 6.6); g.stroke(); g.setLineDash([]);
    if (q >= 1) { g.fillStyle = L.acc; g.font = `${L.it}700 ${14 * u}px ${L.font}`; const msg = "CRITICAL  ·  DO NOT FOCUS HERE", mw = g.measureText(msg).width; g.fillText(msg, Math.min(x + 1.25 * sc, W - 34 * u - mw), cy - 1.05 * sc); } }
}

// FIG. C: parallel light enters from the left, bends through the objective lens (smooth curves, no kinks) and meets at the focus.
// The focal length rides the bass on a spring; one ray per beat carries the accent and a flowing dash; the focus point pulses on the kick.
function rayPanel(g, x, y, w, h, st, a, L, ink, u, head) {
  const S = a.S, P = a.P, bt = Math.floor(S.beat), N = 7;
  if (st.f === undefined) { st.f = .55; st.fv = 0; }
  st.fv += ((.62 - .38 * (S.bass || 0) - .1 * P) - st.f) * .08; st.fv *= .8; st.f = Math.max(.18, Math.min(.8, st.f + st.fv));
  g.strokeStyle = ink(.6); g.lineWidth = 1 * u; g.strokeRect(x, y, w, h);
  const top = y + 17 * u, bot = y + h - 11 * u, ax = (top + bot) / 2, bh = (bot - top) / 2, lx = x + w * .3, lh = bh * .92, span = x + w - 4 * u - lx, fx = lx + st.f * span;
  head(x, w, "FIG. C  OBJECTIVE / RAY TRACE", "FIG. C", `f ${(st.f * 50).toFixed(1)}`);
  g.save(); g.beginPath(); g.rect(x + u, top - 3 * u, w - 2 * u, bot - top + 6 * u); g.clip();
  g.strokeStyle = ink(.35); g.lineWidth = .8 * u; g.setLineDash([7 * u, 3 * u, 1.5 * u, 3 * u]); g.beginPath(); g.moveTo(x + 4 * u, ax); g.lineTo(x + w - 4 * u, ax); g.stroke(); g.setLineDash([]);
  const pop = st.pop[0] || 0, lw = lh * (.3 + .04 * pop);   // the lens is part 01: it pops on its own beat like the elevation does
  for (let k = 0; k < N; k++) { const hk = (k / (N - 1) * 2 - 1) * lh * .78, y0 = ax + hk, hot = k === bt % N;
    const dx = fx - lx, dy = ax - y0, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, s = Math.min(lw * 1.6, 14 * u);
    let xe = x + w - 2 * u, ye = ax; if (Math.abs(uy) > 1e-4) { const xm = fx + bh * Math.abs(ux / uy); xe = Math.min(xe, xm); ye = ax + (xe - fx) * uy / ux; }
    g.beginPath(); g.moveTo(x + 2 * u, y0); g.lineTo(lx - s, y0); g.quadraticCurveTo(lx, y0, lx + ux * s, y0 + uy * s); g.lineTo(xe, ye);
    if (hot) { g.strokeStyle = L.acc; g.lineWidth = 1.6 * u; g.setLineDash([9 * u, 5 * u]); g.lineDashOffset = -((S.beat || 0) + (S.phase || 0)) * 14 * u; }
    else { g.strokeStyle = ink(.62); g.lineWidth = .9 * u; g.setLineDash([]); }
    g.stroke(); }
  g.setLineDash([]); g.lineDashOffset = 0;
  g.strokeStyle = ink(.95); g.lineWidth = 1.3 * u; g.beginPath(); g.moveTo(lx, ax - lh); g.quadraticCurveTo(lx - lw * 2, ax, lx, ax + lh); g.quadraticCurveTo(lx + lw * 2, ax, lx, ax - lh); g.stroke();
  g.fillStyle = L.acc; g.beginPath(); g.arc(fx, ax, (2 + 2.6 * P) * u, 0, 7); g.fill();
  g.restore();
  // f dimension under the band: lens to focus, ticks at both ends
  const dy2 = y + h - 5 * u; g.strokeStyle = ink(.55); g.lineWidth = .8 * u; g.beginPath(); g.moveTo(lx, dy2); g.lineTo(fx, dy2); g.moveTo(lx, dy2 - 3 * u); g.lineTo(lx, dy2 + 3 * u); g.moveTo(fx, dy2 - 3 * u); g.lineTo(fx, dy2 + 3 * u); g.stroke();
}

export function ConvexLive(gx) {
  const gl = gx.gl;
  const pF = gx.program(build(FERRO, ["hash"]), "cxFerro"), pJ = gx.program(build(JELLY, []), "cxJelly");
  const pC = gx.program(build(`uniform sampler2D tC; void main(){ o=vec4(texture(tC,vUv).rgb,1.); }`, []), "cxCopy");
  const F = new Fluid(gx, 128, 58, 960, 432, { field: `uniform vec2 uMag; uniform float uPull; uniform sampler2D tFeDye; vec2 fieldForce(vec2 uv){ float d=texture(tFeDye,uv).r; vec2 q=(uMag-uv)*vec2(2.22,1.); float l=length(q)+.03; return normalize(q)*uPull*min(d,1.2)/(l*l*6.+.4); }` });
  const progs = [pF, pJ, pC, ...F.progs];
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  let fe = null, je = null, pl = null;
  const cv = document.createElement("canvas"), g2 = cv.getContext("2d"), tex = gx.texture(null);
  const gy = ConvexClips(), cvG = document.createElement("canvas"), gG = cvG.getContext("2d"), texG = gx.texture(null);   // cxGyroid: the game's gyroid() drawn at output size
  { const fc = document.createElement("canvas").getContext("2d");   /* fonts are looked up before the first frame: a first lookup mid-set stalled ~100 ms on Windows */
    for (const L of LOOK) for (const w of ["", "700 "]) { const f = `${L.it}${w}12px ${L.font}`; fc.font = f; fc.measureText("CONVEX 0123"); fc.fillText("CONVEX 0123", 0, 12); try { document.fonts && document.fonts.load(f).catch(() => {}); } catch (e) {} } }
  const clips = {
    cxFerro(T, a) { const S = a.S, c = { uRes: [128, 58], uTime: a.now, uFrame: 0 }, bt = Math.floor(S.beat);
      if (!fe || fe.v !== a.v) { fe = { v: a.v, R: rnd(a.v * 811 + 7), lb: bt, ld: S.drop, ls: 0, sp: .3, spV: 0, mag: [.5, .5], dark: a.v % 3 === 2 ? 1 : 0 };
        for (let k = 0; k < 8; k++) F.step(c, 1 / 60, { dyeDiss: 40, velDiss: 40, iters: 2 });
        for (let k = 0; k < 5; k++) F.splat(c, .38 + fe.R() * .24, .35 + fe.R() * .3, 0, 0, [.9, .9, .9], .004); }
      const R = fe.R, t = a.now;
      const blah = (S.noteK === "blah" || S.noteK === "hold") && S.note > .05;
      const tx = blah ? .5 + .05 * Math.sin(S.noteP * 6.283) : .5 + .12 * Math.sin(t * .23) + .04 * Math.sin(t * .61), ty = blah ? .55 : .55 + .1 * Math.sin(t * .31 + 1.3);
      fe.mag[0] += (tx - fe.mag[0]) * .03; fe.mag[1] += (ty - fe.mag[1]) * .03;
      c.uMag = fe.mag; c.uPull = (blah ? 1400 : 600) * (.5 + a.hy); c.tFeDye = F.dye.read;
      // spike height: a spring kicked on the beat, held up by the bass note, maxed on the drop
      const want = .35 + .35 * a.hy + (blah ? .45 * S.note : 0) + (S.drop < 1.5 ? .6 : 0); if (bt !== fe.lb) { fe.lb = bt; fe.spV += .35 + .5 * a.hy; if (a.hy > .4 && R() < .5) F.splat(c, fe.mag[0] + (R() - .5) * .2, fe.mag[1] + (R() - .5) * .3, 0, 0, [.25, .25, .25], .0012); }
      fe.spV += (want - fe.sp) * .12; fe.spV *= .78; fe.sp = Math.max(.05, Math.min(1.25, fe.sp + fe.spV));
      if (S.drop < fe.ld - .5) for (let k = 0; k < 10; k++) { const an = k / 10 * 6.283 + R(); F.splat(c, fe.mag[0], fe.mag[1], Math.cos(an) * 900, Math.sin(an) * 900, [.5, .5, .5], .0025); }
      fe.ld = S.drop;
      if (S.snare && !fe.ls) for (let k = 0; k < 6; k++) { const an = R() * 6.283; F.splat(c, fe.mag[0] + Math.cos(an) * .12, fe.mag[1] + Math.sin(an) * .25, Math.cos(an) * 200, Math.sin(an) * 200, [.3, .3, .3], .00015); }
      fe.ls = S.snare ? 1 : 0;
      F.splat(c, fe.mag[0], fe.mag[1], 0, 0, [.012, .012, .012], .0035);   /* the magnet keeps its pool fed */
      F.step(c, 1 / 60, { curl: .5, iters: 14, velDiss: 4, dyeDiss: .18 });
      gx.pass(pF, T, { uRes: [T.w, T.h], uTime: t, uFrame: 0, tDye: F.dye.read, uSp: fe.sp, uHy: a.hy, uHi: (S.high || 0) * (.4 + a.hy) + (S.hatP || 0) * .5, uDark: fe.dark, uGrid: 17, uT: t, uMagP: fe.mag }); },
    cxJelly(T, a) { const S = a.S, t = a.now, bt = Math.floor(S.beat);
      if (!je || je.v !== a.v) je = { v: a.v, lt: t, lb: bt, ld: S.drop, ls: 0, J: 0, Jv: 0, J2: 0, J2v: 0, B: 0, Bv: 0, rot: 0, z: 0, lob: a.v % 7, fl: 0, sg: 1 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - je.lt)); je.lt = t;   // seeks can send time backwards: clamp
      // three damped springs: J = three-lobe wobble (~2.2 Hz, light damping, so it overshoots), J2 = two-lobe sway, B = breath (scale)
      const spr = (x, v, tgt, f, z) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
      if (bt !== je.lb) { je.lb = bt; je.sg = -je.sg; je.Jv += je.sg * (.45 + .7 * a.hy) * (.6 + .6 * (S.bass || 0)); je.Bv -= .5 + .6 * a.hy; je.fl = Math.max(je.fl, .5 + .5 * a.hy); }   // kick: knock + contract
      if (S.snare && !je.ls) je.J2v += .5 + .5 * a.hy; je.ls = S.snare ? 1 : 0;
      if (S.drop < je.ld - .5) { je.Jv += 2.6; je.J2v -= 1.6; je.Bv -= 2.2; je.fl = 1.6; } je.ld = S.drop;   // drop: the big knock
      [je.J, je.Jv] = spr(je.J, je.Jv, .05 * (S.bass || 0), 2.2, .11); [je.J2, je.J2v] = spr(je.J2, je.J2v, 0, 1.5, .16); [je.B, je.Bv] = spr(je.B, je.Bv, .12 * (S.bass || 0), 3, .28);
      je.J = Math.max(-.2, Math.min(.2, je.J)); je.J2 = Math.max(-.12, Math.min(.12, je.J2)); je.B = Math.max(-.2, Math.min(.3, je.B));
      je.lob += dt * (.3 + .3 * a.hy); je.rot += dt * .8 * (.7 + .5 * a.hy); je.z += dt * (.6 + 1.4 * a.hy); je.fl *= Math.exp(-dt * 6);
      gx.pass(pJ, T, { uRes: [T.w, T.h], uTime: t, uFrame: 0, uR: .3 * (1 + je.B), uJ: je.J, uJ2: je.J2 * .5, uLob: je.lob, uRot: je.rot, uZ: je.z, uHy: a.hy, uInv: a.v % 2, uRim: .3 + .5 * (S.high || 0) + .2 * (S.hatP || 0), uSpec: .55, uFlash: je.fl }); },
    cxGyroid(T, a) { const W = Math.min(T.w, 1920), H = Math.round(W * T.h / T.w);
      if (cvG.width !== W || cvG.height !== H) { cvG.width = W; cvG.height = H; }
      const sc = Math.min(W / 480, H / 216); gG.setTransform(1, 0, 0, 1, 0, 0); gG.globalAlpha = 1; gG.globalCompositeOperation = "source-over"; gG.fillStyle = "#030304"; gG.fillRect(0, 0, W, H);
      gG.setTransform(sc, 0, 0, sc, (W - 480 * sc) / 2, (H - 216 * sc) / 2); gy.bind(gG, a.v, a.S); gG.save(); gy.scenes.gyroid(a.P, a.hy, a.now, a.b); gG.restore();
      gx.upload(texG, cvG); gx.pass(pC, T, { tC: texG }); },
    cxPlate(T, a) { const S = a.S, bt = Math.floor(S.beat), W = Math.min(T.w, 1920), H = Math.round(W * T.h / T.w);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H;
        /* prime: draw both looks fully finished (every panel, label size and the drop callout) once per size, off screen; the first time the
           sheet reached its last stage live it stalled ~200 ms on the 3080 (A3 12/16) */
        for (const lk of [0, 1]) { const R0 = rnd(7), p0 = { v: lk, R: R0, look: lk, b0: 0, draw: 1, ex: 1, pop: new Array(8).fill(.5), call: new Array(8).fill(1), flash: new Array(8).fill(.5), lb: 0, spin: 0, hatI: 0, rev: lk, stains: [0, 1, 2, 3].map(() => [R0(), R0(), .3]) };
          try { plateDraw(g2, W, H, p0, { ...a, v: lk, S: { ...a.S, drop: .8, hat: 1 } }); } catch (e) {} }
        gx.upload(tex, cv); }
      if (!pl || pl.v !== a.v) { const R = rnd(a.v * 331 + 9); pl = { v: a.v, R, look: a.v % 2, b0: S.beat, draw: 0, ex: 1, pop: new Array(8).fill(0), call: new Array(8).fill(0), flash: new Array(8).fill(0), lb: bt, spin: 0, hatI: -1, rev: a.v, stains: [0, 1, 2, 3].map(() => [R(), R(), .2 + R() * .4]) }; }
      pl.draw = Math.min(1, (S.beat - pl.b0 + (S.phase || 0)) / 12);   // the sheet draws itself in over 12 beats
      if (bt !== pl.lb) { pl.lb = bt; const i = bt % 8; pl.pop[i] = 1; if (pl.draw * 9 - i >= 1 && pl.call[i] === 0) pl.call[i] = .01; pl.flash[i] = 1; }
      for (let i = 0; i < 8; i++) { pl.pop[i] *= .86; pl.flash[i] *= .9; if (pl.call[i] > 0 && pl.call[i] < 1) pl.call[i] = Math.min(1, pl.call[i] + .12); }
      if (S.hat) pl.hatI = (pl.hatI + 1) % 8; pl.spin += .004 + .02 * a.hy;
      plateDraw(g2, W, H, pl, a);
      gx.upload(tex, cv); gx.pass(pC, T, { tC: tex }); },
  };
  const need = { cxFerro: [pF, ...F.progs], cxJelly: [pJ], cxPlate: [pC], cxGyroid: [pC] };
  const ok = n => (need[n] || progs).every(p => p.done && p.ok);
  return { progs, ok, clips };
}
