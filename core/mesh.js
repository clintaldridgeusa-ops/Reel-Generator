// REEL core/mesh.js — meshes for boards that need real geometry: a small GLB reader (our own; positions, normals,
// indices, base colours, node tree), mat4 helpers, and a node-tree drawer that lets a board pose nodes by name.
// Mesh vertex layout: location 0 = position (vec3), location 1 = normal (vec3).
export const M4 = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  look(e, c, up = [0, 1, 0]) { const z = nrm(sub(e, c)), x = nrm(cross(up, z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); },
  // translation * rotation(quaternion) * scale
  trs(t = [0, 0, 0], q = [0, 0, 0, 1], s = [1, 1, 1]) { const [x, y, z, w] = q, o = new Float32Array(16);
    o[0] = (1 - 2 * (y * y + z * z)) * s[0]; o[1] = 2 * (x * y + z * w) * s[0]; o[2] = 2 * (x * z - y * w) * s[0];
    o[4] = 2 * (x * y - z * w) * s[1]; o[5] = (1 - 2 * (x * x + z * z)) * s[1]; o[6] = 2 * (y * z + x * w) * s[1];
    o[8] = 2 * (x * z + y * w) * s[2]; o[9] = 2 * (y * z - x * w) * s[2]; o[10] = (1 - 2 * (x * x + y * y)) * s[2];
    o[12] = t[0]; o[13] = t[1]; o[14] = t[2]; o[15] = 1; return o; },
  euler(x, y, z) { const cx = Math.cos(x / 2), sx = Math.sin(x / 2), cy = Math.cos(y / 2), sy = Math.sin(y / 2), cz = Math.cos(z / 2), sz = Math.sin(z / 2);   // XYZ
    return [sx * cy * cz + cx * sy * sz, cx * sy * cz - sx * cy * sz, cx * cy * sz + sx * sy * cz, cx * cy * cz - sx * sy * sz]; },
  inv(m) { const a = m, o = new Float32Array(16);   // general 4x4 inverse
    const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6];
    const b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d; return o; },
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---------- GLB reader ----------
const COMP = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
export async function loadGLB(gx, url) {
  // url: a .glb, or a .glb.js module whose default export is the GLB in base64 (tools/glb2js.py)
  let buf; if (url.endsWith(".js")) { const b64 = (await import(url)).default, bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); buf = u8.buffer; }
  else buf = await (await fetch(url)).arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546C67) throw new Error("not a GLB: " + url);
  let off = 12, json = null, bin = null;
  while (off < buf.byteLength) { const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len))); else if (type === 0x004E4942) bin = buf.slice(off + 8, off + 8 + len);
    off += 8 + len; }
  const acc = i => { const a = json.accessors[i], bv = json.bufferViews[a.bufferView], T = COMP[a.componentType], n = a.count * NC[a.type];
    return new T(bin, (bv.byteOffset || 0) + (a.byteOffset || 0), n); };
  const gl = gx.gl, toDisp = c => c.slice(0, 3).map(v => Math.pow(v, 1 / 2.2));
  const mats = (json.materials || []).map(m => { const pb = m.pbrMetallicRoughness || {}, e = m.emissiveFactor || [0, 0, 0];
    return { name: m.name, col: toDisp(pb.baseColorFactor || [1, 1, 1, 1]), emis: Math.max(...e) > 0 ? 1 : 0 }; });
  const meshes = json.meshes.map(me => me.primitives.map(p => { const pos = acc(p.attributes.POSITION), nor = acc(p.attributes.NORMAL), idx = acc(p.indices);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    for (const [loc, data] of [[0, pos], [1, nor]]) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0); }
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(gx.vao);
    return { vao, n: idx.length, type: idx instanceof Uint32Array ? gl.UNSIGNED_INT : idx instanceof Uint8Array ? gl.UNSIGNED_BYTE : gl.UNSIGNED_SHORT, mat: mats[p.material] || { col: [1, 1, 1], emis: 0, name: "" } }; }));
  const nodes = json.nodes.map((n, i) => ({ i, name: n.name || "n" + i, mesh: n.mesh, kids: n.children || [], t: n.translation || [0, 0, 0], q: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1], parent: -1 }));
  nodes.forEach(n => n.kids.forEach(k => nodes[k].parent = n.i));
  const roots = (json.scenes[json.scene || 0].nodes);
  return { nodes, meshes, roots, byName: Object.fromEntries(nodes.map(n => [n.name, n])) };
}

// ---------- drawing a posed node tree ----------
// pose[name] = { r:[x,y,z] (euler, after the rest rotation), t:[x,y,z] (added to rest translation), s:number|[x,y,z] }
// deform[name] = { ...uniforms }: the node becomes a deform root; it and every descendant are drawn in its space with those uniforms
export function drawTree(gx, model, target, prog, base, pose = {}, deform = {}, opt = {}) {
  const gl = gx.gl; gx.bind(target); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  const walk = (i, parentW, droot) => { const n = model.nodes[i], P = pose[n.name] || {};
    let local = M4.trs([n.t[0] + (P.t ? P.t[0] : 0), n.t[1] + (P.t ? P.t[1] : 0), n.t[2] + (P.t ? P.t[2] : 0)], n.q, n.s);
    if (P.r) local = M4.mul(local, M4.trs(undefined, M4.euler(...P.r)));
    if (P.s !== undefined) local = M4.mul(local, M4.trs(undefined, undefined, typeof P.s === "number" ? [P.s, P.s, P.s] : P.s));
    if (P.hide) return;
    const W = M4.mul(parentW, local); let dr = droot; if (deform[n.name]) dr = { W, inv: M4.inv(W), u: deform[n.name] };
    if (n.mesh !== undefined) for (const pr of model.meshes[n.mesh]) { if (opt.only && !opt.only(pr.mat)) continue;
      const uM = dr ? dr.W : W, uL = dr ? M4.mul(dr.inv, W) : M4.id(), du = dr ? dr.u : {};
      const draw = (outline) => { prog.use({ ...base, ...du, uM, uL, uCol: P.col || pr.mat.col, uEmis: pr.mat.emis, ...(opt.matU ? opt.matU(pr.mat) : {}), uOut: outline ? (opt.outlineOf ? opt.outlineOf(pr.mat) : (opt.outline ?? .02)) : 0   /* opt.outlineOf(mat): per-material ink width (thin ray/scale lines) */, uInkPass: outline ? 1 : 0 });
        gl.bindVertexArray(pr.vao); gl.drawElements(gl.TRIANGLES, pr.n, pr.type, 0); };
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); draw(false);
      if (!opt.noOutline && !pr.mat.emis) { gl.cullFace(gl.FRONT); draw(true); }
    }
    n.kids.forEach(k => walk(k, W, dr)); };
  model.roots.forEach(r => walk(r, opt.root || M4.id(), null));
  gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(gx.vao);
}
