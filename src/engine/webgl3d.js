// Lightweight WebGL 3D Renderer for Bronze Chronicles
// Supports lit blocky geometry with procedural Brick-Bronze-style surface patterns,
// animated water, emissive glows, sky gradients, and 3D billboard sprites.

const BOX_VS = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec2 aUV;

uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uModel;
uniform vec3 uScale;

varying vec3 vWorldPos;
varying vec3 vNorm;
varying vec2 vUV;
varying vec3 vLocalPos;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vNorm = normalize(mat3(uModel) * aNorm);
  vUV = aUV;
  vLocalPos = aPos * uScale;
  gl_Position = uProj * uView * wp;
}
`;

const BOX_FS = `
precision mediump float;

varying vec3 vWorldPos;
varying vec3 vNorm;
varying vec2 vUV;
varying vec3 vLocalPos;

uniform vec4 uColor;
uniform float uPattern; // 0=plain, 1=studs, 2=grass, 3=brick, 4=wood, 5=water, 6=roof, 7=emissive
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uFogColor;
uniform float uFogStart;
uniform float uFogEnd;
uniform vec3 uCamPos;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 n = normalize(vNorm);
  vec3 base = uColor.rgb;

  // World-aligned planar coordinates for crisp repeating details
  vec2 tileXZ = vWorldPos.xz;
  vec2 tileWall = abs(n.x) > 0.5 ? vWorldPos.zy : vWorldPos.xy;

  if (uPattern > 0.5 && uPattern < 1.5) {
    // Roblox-style plastic studs on top faces
    if (n.y > 0.55) {
      vec2 cell = fract(tileXZ * 1.25) - 0.5;
      float d = length(cell);
      float ring = smoothstep(0.28, 0.24, d) - smoothstep(0.20, 0.16, d);
      float topCap = smoothstep(0.22, 0.18, d);
      base += topCap * 0.045 - ring * 0.08;
    } else {
      // Subtle block edge bevel
      vec2 edge = abs(vUV - 0.5);
      float bevel = smoothstep(0.45, 0.5, max(edge.x, edge.y));
      base -= bevel * 0.06;
    }
  } else if (uPattern > 1.5 && uPattern < 2.5) {
    // Grass turf with subtle studs + organic color variation
    if (n.y > 0.55) {
      vec2 cell = fract(tileXZ * 1.25) - 0.5;
      float d = length(cell);
      float stud = smoothstep(0.26, 0.20, d) * 0.035;
      float patchNoise = hash21(floor(tileXZ * 2.0));
      base += (patchNoise - 0.5) * 0.07 + stud;
    } else {
      // Dirt side rim
      base *= 0.86;
    }
  } else if (uPattern > 2.5 && uPattern < 3.5) {
    // Cobblestone / Brick pattern
    vec2 p = n.y > 0.55 ? tileXZ * 1.1 : tileWall * 1.2;
    float row = floor(p.y);
    float xOff = mod(row, 2.0) * 0.5;
    vec2 f = fract(vec2(p.x + xOff, p.y));
    float mortar = step(0.06, f.x) * step(0.08, f.y);
    float shade = (hash21(vec2(floor(p.x + xOff), row)) - 0.5) * 0.09;
    base = mix(base * 0.68, base + shade, mortar);
  } else if (uPattern > 3.5 && uPattern < 4.5) {
    // Wood planks
    vec2 p = n.y > 0.55 ? tileXZ : tileWall;
    float plank = fract(p.y * 2.2);
    float seam = smoothstep(0.05, 0.1, plank);
    float grain = sin(p.x * 9.0 + floor(p.y * 2.2) * 3.1) * 0.03;
    base = mix(base * 0.72, base + grain, seam);
  } else if (uPattern > 4.5 && uPattern < 5.5) {
    // Animated shimmering water
    float w1 = sin(tileXZ.x * 2.4 + uTime * 2.2) * cos(tileXZ.y * 2.1 - uTime * 1.7);
    float w2 = sin((tileXZ.x + tileXZ.y) * 3.8 - uTime * 3.0);
    float crest = smoothstep(0.55, 0.95, w1 * 0.6 + w2 * 0.4);
    base = mix(base, vec3(0.75, 0.94, 1.0), crest * 0.42);
  } else if (uPattern > 5.5 && uPattern < 6.5) {
    // Roof shingles
    vec2 p = tileXZ * 2.2;
    float row = floor(p.y);
    vec2 f = fract(vec2(p.x + mod(row, 2.0) * 0.5, p.y));
    float line = smoothstep(0.08, 0.16, f.y) * smoothstep(0.04, 0.1, f.x);
    base = mix(base * 0.74, base + (f.y - 0.5) * 0.06, line);
  }

  vec3 lit;
  if (uPattern > 6.5) {
    // Emissive / Unlit glow
    lit = base;
  } else {
    float ndl = max(dot(n, normalize(uSunDir)), 0.0);
    // Warm sunlit diffuse + sky/ground hemisphere ambient
    vec3 skyAmb = vec3(0.54, 0.62, 0.74);
    vec3 gndAmb = vec3(0.32, 0.30, 0.28);
    vec3 amb = mix(gndAmb, skyAmb, n.y * 0.5 + 0.5);
    vec3 sunCol = vec3(1.0, 0.95, 0.86);
    lit = base * (amb * 0.82 + sunCol * ndl * 0.74);
  }

  float dist = length(uCamPos - vWorldPos);
  float fogF = clamp((dist - uFogStart) / max(1.0, uFogEnd - uFogStart), 0.0, 1.0);
  vec3 finalCol = mix(lit, uFogColor, fogF * 0.88);

  gl_FragColor = vec4(finalCol, uColor.a);
}
`;

const SPRITE_VS = `
attribute vec2 aCorner;
uniform mat4 uProj;
uniform mat4 uView;
uniform vec3 uWorldPos;
uniform vec2 uSize;
uniform vec3 uCamRight;
uniform vec3 uCamUp;

varying vec2 vUV;

void main() {
  vec3 wp = uWorldPos
    + uCamRight * (aCorner.x * uSize.x)
    + uCamUp * ((aCorner.y + 0.5) * uSize.y);
  vUV = vec2(aCorner.x + 0.5, 0.5 - aCorner.y);
  gl_Position = uProj * uView * vec4(wp, 1.0);
}
`;

const SPRITE_FS = `
precision mediump float;
varying vec2 vUV;
uniform sampler2D uTex;
uniform vec4 uTint;
uniform float uFlash;

void main() {
  vec4 c = texture2D(uTex, vUV);
  if (c.a < 0.12) discard;
  vec3 rgb = mix(c.rgb * uTint.rgb, vec3(1.0, 1.0, 1.0), uFlash);
  gl_FragColor = vec4(rgb, c.a * uTint.a);
}
`;

const SKY_VS = `
attribute vec2 aPos;
varying vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.9999, 1.0);
}
`;

const SKY_FS = `
precision mediump float;
varying vec2 vUV;
uniform vec3 uTopColor;
uniform vec3 uMidColor;
uniform vec3 uBotColor;
void main() {
  float t = clamp(vUV.y, 0.0, 1.0);
  vec3 col = t > 0.45
    ? mix(uMidColor, uTopColor, (t - 0.45) / 0.55)
    : mix(uBotColor, uMidColor, t / 0.45);
  gl_FragColor = vec4(col, 1.0);
}
`;

// --- Matrix Helpers (column-major Float32Array) ---
export function mat4Identity(out = new Float32Array(16)) {
  out.fill(0);
  out[0] = out[5] = out[10] = out[15] = 1;
  return out;
}

export function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  const out = new Float32Array(16);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

export function mat4LookAt(eye, target, up) {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  const out = new Float32Array(16);
  out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
  out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
  out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[15] = 1;
  return { view: out, right: [xx, xy, xz], up: [yx, yy, yz] };
}

function buildModelMatrix(x, y, z, sx, sy, sz, rx, ry, rz, out) {
  const cx = Math.cos(rx), sxr = Math.sin(rx);
  const cy = Math.cos(ry), syr = Math.sin(ry);
  const cz = Math.cos(rz), szr = Math.sin(rz);

  // R = Ry * Rx * Rz
  const m00 = cy * cz + syr * sxr * szr;
  const m01 = cx * szr;
  const m02 = -syr * cz + cy * sxr * szr;

  const m10 = -cy * szr + syr * sxr * cz;
  const m11 = cx * cz;
  const m12 = syr * szr + cy * sxr * cz;

  const m20 = syr * cx;
  const m21 = -sxr;
  const m22 = cy * cx;

  out[0] = m00 * sx; out[1] = m01 * sx; out[2] = m02 * sx; out[3] = 0;
  out[4] = m10 * sy; out[5] = m11 * sy; out[6] = m12 * sy; out[7] = 0;
  out[8] = m20 * sz; out[9] = m21 * sz; out[10] = m22 * sz; out[11] = 0;
  out[12] = x;       out[13] = y;       out[14] = z;       out[15] = 1;
  return out;
}

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile error');
  }
  return sh;
}

function createProgram(gl, vsSrc, fsSrc) {
  const p = gl.createProgram();
  gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) || 'Program link error');
  }
  return p;
}

function createUnitBoxData() {
  // 24 vertices (4 per face), 36 indices
  const pos = [];
  const norm = [];
  const uv = [];
  const idx = [];
  const faces = [
    // +Y top
    { n: [0, 1, 0], v: [[-0.5, 0.5, -0.5], [-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5]] },
    // -Y bottom
    { n: [0, -1, 0], v: [[-0.5, -0.5, 0.5], [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5]] },
    // +Z front
    { n: [0, 0, 1], v: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
    // -Z back
    { n: [0, 0, -1], v: [[0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5]] },
    // +X right
    { n: [1, 0, 0], v: [[0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5]] },
    // -X left
    { n: [-1, 0, 0], v: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]] },
  ];
  const fuv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  faces.forEach((f, fi) => {
    const base = fi * 4;
    for (let i = 0; i < 4; i++) {
      pos.push(...f.v[i]);
      norm.push(...f.n);
      uv.push(...fuv[i]);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  return {
    pos: new Float32Array(pos),
    norm: new Float32Array(norm),
    uv: new Float32Array(uv),
    idx: new Uint16Array(idx),
  };
}

export class WebGL3D {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL not supported');
    this.gl = gl;

    // Programs
    this.boxProg = createProgram(gl, BOX_VS, BOX_FS);
    this.spriteProg = createProgram(gl, SPRITE_VS, SPRITE_FS);
    this.skyProg = createProgram(gl, SKY_VS, SKY_FS);

    // Box geometry
    const box = createUnitBoxData();
    this.boxPosBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxPosBuf);
    gl.bufferData(gl.ARRAY_BUFFER, box.pos, gl.STATIC_DRAW);

    this.boxNormBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxNormBuf);
    gl.bufferData(gl.ARRAY_BUFFER, box.norm, gl.STATIC_DRAW);

    this.boxUVBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxUVBuf);
    gl.bufferData(gl.ARRAY_BUFFER, box.uv, gl.STATIC_DRAW);

    this.boxIdxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.boxIdxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, box.idx, gl.STATIC_DRAW);

    // Quad geometry for billboards & sky
    this.quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -0.5, -0.5,  0.5, -0.5,  0.5, 0.5,
      -0.5, -0.5,  0.5,  0.5, -0.5, 0.5,
    ]), gl.STATIC_DRAW);

    this.skyBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,  1, -1,  1, 1,
      -1, -1,  1,  1, -1, 1,
    ]), gl.STATIC_DRAW);

    // Uniform / attrib locations
    this.boxLoc = {
      aPos: gl.getAttribLocation(this.boxProg, 'aPos'),
      aNorm: gl.getAttribLocation(this.boxProg, 'aNorm'),
      aUV: gl.getAttribLocation(this.boxProg, 'aUV'),
      uProj: gl.getUniformLocation(this.boxProg, 'uProj'),
      uView: gl.getUniformLocation(this.boxProg, 'uView'),
      uModel: gl.getUniformLocation(this.boxProg, 'uModel'),
      uScale: gl.getUniformLocation(this.boxProg, 'uScale'),
      uColor: gl.getUniformLocation(this.boxProg, 'uColor'),
      uPattern: gl.getUniformLocation(this.boxProg, 'uPattern'),
      uTime: gl.getUniformLocation(this.boxProg, 'uTime'),
      uSunDir: gl.getUniformLocation(this.boxProg, 'uSunDir'),
      uFogColor: gl.getUniformLocation(this.boxProg, 'uFogColor'),
      uFogStart: gl.getUniformLocation(this.boxProg, 'uFogStart'),
      uFogEnd: gl.getUniformLocation(this.boxProg, 'uFogEnd'),
      uCamPos: gl.getUniformLocation(this.boxProg, 'uCamPos'),
    };

    this.spriteLoc = {
      aCorner: gl.getAttribLocation(this.spriteProg, 'aCorner'),
      uProj: gl.getUniformLocation(this.spriteProg, 'uProj'),
      uView: gl.getUniformLocation(this.spriteProg, 'uView'),
      uWorldPos: gl.getUniformLocation(this.spriteProg, 'uWorldPos'),
      uSize: gl.getUniformLocation(this.spriteProg, 'uSize'),
      uCamRight: gl.getUniformLocation(this.spriteProg, 'uCamRight'),
      uCamUp: gl.getUniformLocation(this.spriteProg, 'uCamUp'),
      uTex: gl.getUniformLocation(this.spriteProg, 'uTex'),
      uTint: gl.getUniformLocation(this.spriteProg, 'uTint'),
      uFlash: gl.getUniformLocation(this.spriteProg, 'uFlash'),
    };

    this.skyLoc = {
      aPos: gl.getAttribLocation(this.skyProg, 'aPos'),
      uTopColor: gl.getUniformLocation(this.skyProg, 'uTopColor'),
      uMidColor: gl.getUniformLocation(this.skyProg, 'uMidColor'),
      uBotColor: gl.getUniformLocation(this.skyProg, 'uBotColor'),
    };

    this.textures = new Map();
    this.tmpModel = new Float32Array(16);
    this.activeMode = null;

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
    this.aspect = w / h;
  }

  beginFrame(eye, target, time, sky = null) {
    const gl = this.gl;
    this.resize();

    const s = sky || {
      top: [0.22, 0.52, 0.88],
      mid: [0.58, 0.80, 0.96],
      bot: [0.82, 0.91, 0.98],
      fog: [0.66, 0.83, 0.95],
      fogStart: 36,
      fogEnd: 92,
      sun: [0.55, 0.88, 0.42],
    };
    this.skyCfg = s;
    this.time = time;
    this.camPos = eye;

    gl.clearColor(s.fog[0], s.fog[1], s.fog[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Draw sky gradient backdrop (depth write off)
    gl.depthMask(false);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.skyProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
    gl.enableVertexAttribArray(this.skyLoc.aPos);
    gl.vertexAttribPointer(this.skyLoc.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(this.skyLoc.uTopColor, s.top);
    gl.uniform3fv(this.skyLoc.uMidColor, s.mid);
    gl.uniform3fv(this.skyLoc.uBotColor, s.bot);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disableVertexAttribArray(this.skyLoc.aPos);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);

    this.proj = mat4Perspective((50 * Math.PI) / 180, this.aspect, 0.25, 180);
    const look = mat4LookAt(eye, target, [0, 1, 0]);
    this.view = look.view;
    this.camRight = look.right;
    this.camUp = look.up;
    this.activeMode = null;
  }

  useBoxMode() {
    if (this.activeMode === 'box') return;
    const gl = this.gl;
    gl.useProgram(this.boxProg);
    gl.enable(gl.CULL_FACE);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxPosBuf);
    gl.enableVertexAttribArray(this.boxLoc.aPos);
    gl.vertexAttribPointer(this.boxLoc.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxNormBuf);
    gl.enableVertexAttribArray(this.boxLoc.aNorm);
    gl.vertexAttribPointer(this.boxLoc.aNorm, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxUVBuf);
    gl.enableVertexAttribArray(this.boxLoc.aUV);
    gl.vertexAttribPointer(this.boxLoc.aUV, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.boxIdxBuf);

    gl.uniformMatrix4fv(this.boxLoc.uProj, false, this.proj);
    gl.uniformMatrix4fv(this.boxLoc.uView, false, this.view);
    gl.uniform1f(this.boxLoc.uTime, this.time);
    gl.uniform3fv(this.boxLoc.uSunDir, this.skyCfg.sun);
    gl.uniform3fv(this.boxLoc.uFogColor, this.skyCfg.fog);
    gl.uniform1f(this.boxLoc.uFogStart, this.skyCfg.fogStart);
    gl.uniform1f(this.boxLoc.uFogEnd, this.skyCfg.fogEnd);
    gl.uniform3fv(this.boxLoc.uCamPos, this.camPos);

    this.activeMode = 'box';
  }

  drawBox(x, y, z, sx, sy, sz, color, pattern = 1, ry = 0, rx = 0, rz = 0) {
    this.useBoxMode();
    const gl = this.gl;
    buildModelMatrix(x, y, z, sx, sy, sz, rx, ry, rz, this.tmpModel);
    gl.uniformMatrix4fv(this.boxLoc.uModel, false, this.tmpModel);
    gl.uniform3f(this.boxLoc.uScale, sx, sy, sz);
    gl.uniform4f(
      this.boxLoc.uColor,
      color[0],
      color[1],
      color[2],
      color.length > 3 ? color[3] : 1
    );
    gl.uniform1f(this.boxLoc.uPattern, pattern);
    gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0);
  }

  getTexture(key, canvas) {
    if (this.textures.has(key)) return this.textures.get(key);
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    this.textures.set(key, tex);
    return tex;
  }

  drawBillboard(key, canvas, x, y, z, w, h, tint = [1, 1, 1, 1], flash = 0) {
    const gl = this.gl;
    if (this.activeMode !== 'sprite') {
      gl.useProgram(this.spriteProg);
      gl.disable(gl.CULL_FACE);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.enableVertexAttribArray(this.spriteLoc.aCorner);
      gl.vertexAttribPointer(this.spriteLoc.aCorner, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(this.spriteLoc.uProj, false, this.proj);
      gl.uniformMatrix4fv(this.spriteLoc.uView, false, this.view);
      gl.uniform3fv(this.spriteLoc.uCamRight, this.camRight);
      gl.uniform3fv(this.spriteLoc.uCamUp, this.camUp);
      gl.uniform1i(this.spriteLoc.uTex, 0);
      this.activeMode = 'sprite';
    }
    const tex = this.getTexture(key, canvas);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform3f(this.spriteLoc.uWorldPos, x, y, z);
    gl.uniform2f(this.spriteLoc.uSize, w, h);
    gl.uniform4f(this.spriteLoc.uTint, tint[0], tint[1], tint[2], tint[3]);
    gl.uniform1f(this.spriteLoc.uFlash, flash);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}

export function hexToRgb(hex, alpha = 1) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, alpha];
}
