// REEL core/gl.js — thin WebGL2 runtime: programs with parallel compile + reflected uniforms,
// float render targets, ping-pong pairs, fullscreen passes, geometry draws. No dependencies.
const VS_FULL = `#version 300 es
layout(location=0) in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos*.5+.5; gl_Position = vec4(aPos,0.,1.); }`;

export class Program {
  constructor(gx, fs, vs = VS_FULL, name = "prog") {
    const gl = gx.gl; this.gx = gx; this.name = name; this.fsSrc = fs;
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    this.vs = mk(gl.VERTEX_SHADER, vs); this.fs = mk(gl.FRAGMENT_SHADER, fs);
    this.p = gl.createProgram(); gl.attachShader(this.p, this.vs); gl.attachShader(this.p, this.fs); gl.linkProgram(this.p);
    this.u = null; this.err = null;
  }
  // non-blocking when KHR_parallel_shader_compile is present
  get done() { const P = this.gx.par; return !P || this.gx.gl.getProgramParameter(this.p, P.COMPLETION_STATUS_KHR); }
  get ok() {
    if (this.u) return true; if (this.err) return false;
    const gl = this.gx.gl;
    if (!gl.getProgramParameter(this.p, gl.LINK_STATUS)) {
      this.err = (gl.getShaderInfoLog(this.fs) || "") + (gl.getShaderInfoLog(this.vs) || "") + gl.getProgramInfoLog(this.p);
      console.error(`[REEL] ${this.name} failed:\n${this.err}\n${numbered(this.fsSrc, this.err)}`); return false;
    }
    this.u = {}; const n = gl.getProgramParameter(this.p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(this.p, i), nm = a.name.replace(/\[0\]$/, ""); this.u[nm] = { loc: gl.getUniformLocation(this.p, a.name), type: a.type, size: a.size }; }
    return true;
  }
  set(name, v) {
    const e = this.u[name]; if (!e || v === undefined) return; const gl = this.gx.gl, L = e.loc;
    switch (e.type) {
      case gl.FLOAT: e.size > 1 ? gl.uniform1fv(L, v) : gl.uniform1f(L, v); break;
      case gl.FLOAT_VEC2: gl.uniform2fv(L, v); break;
      case gl.FLOAT_VEC3: gl.uniform3fv(L, v); break;
      case gl.FLOAT_VEC4: gl.uniform4fv(L, v); break;
      case gl.INT: case gl.BOOL: e.size > 1 ? gl.uniform1iv(L, v) : gl.uniform1i(L, +v); break;
      case gl.FLOAT_MAT3: gl.uniformMatrix3fv(L, false, v); break;
      case gl.FLOAT_MAT4: gl.uniformMatrix4fv(L, false, v); break;
      case gl.SAMPLER_2D: case gl.SAMPLER_3D: case gl.INT_SAMPLER_2D: {
        const tex = v && v.tex ? v.tex : v; const unit = this._unit++;
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(e.type === gl.SAMPLER_3D ? gl.TEXTURE_3D : gl.TEXTURE_2D, tex); gl.uniform1i(L, unit); break; }
    }
  }
  use(uniforms) { const gl = this.gx.gl; gl.useProgram(this.p); this._unit = 0; for (const k in uniforms) this.set(k, uniforms[k]); }
}
function numbered(src, err) { const lines = src.split("\n"), bad = new Set([...String(err).matchAll(/0:(\d+)/g)].map(m => +m[1]));
  return [...bad].map(l => `${l}: ${lines[l - 1]}`).join("\n"); }

export class Target {
  constructor(gx, w, h, o = {}) {
    const gl = gx.gl; this.gx = gx; this.w = w; this.h = h; this.o = o;
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    const fl = o.float !== false && gx.float, half = o.half !== false;
    const [ifmt, type] = !fl ? [gl.RGBA8, gl.UNSIGNED_BYTE] : half ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA32F, gl.FLOAT];
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, gl.RGBA, type, o.data || null);
    const filt = o.nearest || (fl && !half && !gx.f32lin) ? gl.NEAREST : gl.LINEAR, wrap = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    if (o.depth) { this.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.rb); }   // mesh boards
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  dispose() { const gl = this.gx.gl; gl.deleteTexture(this.tex); gl.deleteFramebuffer(this.fbo); this.rb && gl.deleteRenderbuffer(this.rb); }
}
export class PingPong {
  constructor(gx, w, h, o) { this.a = new Target(gx, w, h, o); this.b = new Target(gx, w, h, o); this.w = w; this.h = h; }
  get read() { return this.a; } get write() { return this.b; }
  swap() { [this.a, this.b] = [this.b, this.a]; }
  dispose() { this.a.dispose(); this.b.dispose(); }
}

export class GX {
  constructor(canvas, o = {}) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: !!o.preserve, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 unavailable");
    this.gl = gl; this.canvas = canvas;
    this.float = !!gl.getExtension("EXT_color_buffer_float"); this.f32lin = !!gl.getExtension("OES_texture_float_linear");
    this.par = gl.getExtension("KHR_parallel_shader_compile");
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.emptyVao = gl.createVertexArray();
    this.lost = false; canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); this.lost = true; });
  }
  program(fs, name, vs) { return new Program(this, fs, vs, name); }
  target(w, h, o) { return new Target(this, w, h, o); }
  pingpong(w, h, o) { return new PingPong(this, w, h, o); }
  bind(t) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null); if (t) gl.viewport(0, 0, t.w, t.h); else if (this.vp) gl.viewport(...this.vp); else gl.viewport(0, 0, this.canvas.width, this.canvas.height); }
  get screen() { return this.vp ? [this.vp[2], this.vp[3]] : [this.canvas.width, this.canvas.height]; }
  // fullscreen pass: prog, target (null = screen), uniforms
  pass(prog, target, u = {}, blend) { if (!prog.ok) return; const gl = this.gl; this.bind(target); gl.bindVertexArray(this.vao);
    if (blend === "add") { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }   // accumulate (e.g. multi-pass supersampling)
    else if (blend === "over") { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); }   // premultiplied colour over what is there (keeps the target alpha)
    prog.use({ uRes: target ? [target.w, target.h] : this.screen, ...u }); if (!target && this.vp) { gl.enable(gl.SCISSOR_TEST); gl.scissor(...this.vp); } gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); }
  // attribute-less draw (geometry generated from gl_VertexID): particles, ribbons, instanced shapes
  draw(prog, target, u, mode, count, blend) { if (!prog.ok) return; const gl = this.gl; this.bind(target); gl.bindVertexArray(this.emptyVao);
    if (blend === "add") { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); } else if (blend === "alpha") { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
    prog.use({ uRes: [target ? target.w : this.canvas.width, target ? target.h : this.canvas.height], ...u }); gl.drawArrays(mode, 0, count); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao); }
  clear(t, c = [0, 0, 0, 0]) { const gl = this.gl; this.bind(t); gl.clearColor(...c); gl.clear(gl.COLOR_BUFFER_BIT); }
  texture(src, o = {}) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (src) this.upload(t, src); return t; }
  upload(t, src) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
  get allDone() { return true; }
}
export { VS_FULL };
