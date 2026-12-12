// Conquest AI preview: spiral galaxy WebGL layer.
// Modeled on the GetLayers "Spiral Galaxy" 3D scene (two-arm spiral, bright core fading outward
// over a dark void), recoloured to Conquest AI blue/silver. Hand-written raw WebGL, no libraries.
const canvas = document.getElementById('galaxy');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gl = canvas.getContext('webgl', { antialias: false, alpha: true, powerPreference: 'high-performance' });
if (gl) start(gl);

function start(gl) {
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  const still = reduce || /swiftshader|llvmpipe|software/i.test(renderer);
  const mobile = innerWidth < 760;
  const N = mobile ? 16000 : 52000;
  const STARS = mobile ? 1500 : 3000;
  const total = N + STARS;
  const pos = new Float32Array(total * 3), col = new Float32Array(total * 3), size = new Float32Array(total);
  const core = [1.0, 0.95, 0.86], mid = [0.12, 0.48, 1.0], edge = [0.55, 0.42, 1.0];
  const ARMS = 2, R = 6.0;
  let s = 1337; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) {
    const r = Math.pow(rnd(), 1.3) * R;
    const branch = ((i % ARMS) / ARMS) * Math.PI * 2;
    const spin = r * 1.05;
    const sp = (p) => Math.pow(rnd(), 2.6) * (rnd() < 0.5 ? 1 : -1) * p * (0.35 + r * 0.16);
    pos[i*3] = Math.cos(branch + spin) * r + sp(1);
    pos[i*3+1] = sp(0.35) * (1.2 - r / R);
    pos[i*3+2] = Math.sin(branch + spin) * r + sp(1);
    const t = r / R, a = Math.min(1, t * 2.4), b = Math.max(0, t * 1.6 - 0.6);
    const br = 0.32 + 0.68 * Math.min(1, t * 3.2);
    for (let k = 0; k < 3; k++) col[i*3+k] = ((core[k] * (1 - a) + mid[k] * a) * (1 - b) + edge[k] * b) * br;
    size[i] = (1.0 + rnd() * 2.2) * (1.4 - t * 0.6);
  }
  for (let j = 0; j < STARS; j++) {
    const i = N + j, u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, rr = 18 + rnd() * 30, q = Math.sqrt(1 - u*u);
    pos[i*3] = rr * q * Math.cos(th); pos[i*3+1] = rr * u; pos[i*3+2] = rr * q * Math.sin(th);
    const w = 0.55 + rnd() * 0.45; col[i*3] = w * 0.8; col[i*3+1] = w * 0.86; col[i*3+2] = w;
    size[i] = 0.8 + rnd() * 1.6;
  }
  const vs = 'attribute vec3 p;attribute vec3 c;attribute float s;uniform mat4 pv;uniform float t;uniform float dpr;uniform vec2 off;varying vec3 vc;' +
    'void main(){vec3 q=p;float r=length(p.xz);if(r<7.0){float a=t*(0.9/(r+1.4));float cs=cos(a),sn=sin(a);q.xz=mat2(cs,-sn,sn,cs)*p.xz;}' +
    'vec4 m=pv*vec4(q,1.0);gl_Position=m+vec4(off*m.w,0.0,0.0);gl_PointSize=max(1.0,s*dpr*(9.0/m.w));vc=c;}';
  const fs = 'precision mediump float;varying vec3 vc;void main(){vec2 d=gl_PointCoord-0.5;float l=length(d);float a=pow(max(0.0,1.0-l*2.0),2.4);gl_FragColor=vec4(vc*a*0.8,a);}';
  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  const buf = (data, name, n) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); };
  buf(pos, 'p', 3); buf(col, 'c', 3); buf(size, 's', 1);
  const uPV = gl.getUniformLocation(prog, 'pv'), uT = gl.getUniformLocation(prog, 't'), uD = gl.getUniformLocation(prog, 'dpr'), uO = gl.getUniformLocation(prog, 'off');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);

  let W = 0, H = 0, dpr = 1;
  const resize = () => { dpr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.75); W = innerWidth; H = innerHeight; canvas.width = W * dpr; canvas.height = H * dpr; gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(uD, dpr); };
  addEventListener('resize', resize, { passive: true }); resize();

  let mx = 0, my = 0, tx = 0, ty = 0, scroll = 0, sTarget = 0;
  addEventListener('pointermove', (e) => { tx = (e.clientX / W - 0.5); ty = (e.clientY / H - 0.5); }, { passive: true });
  const onScroll = () => { const max = Math.max(1, document.documentElement.scrollHeight - H); sTarget = scrollY / max; };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const persp = (f, a, n, fa) => { const t = 1 / Math.tan(f / 2), nf = 1 / (n - fa); return [t/a,0,0,0, 0,t,0,0, 0,0,(fa+n)*nf,-1, 0,0,2*fa*n*nf,0]; };
  const look = (e, c) => { let z = [e[0]-c[0], e[1]-c[1], e[2]-c[2]]; let l = Math.hypot(...z); z = z.map(v => v / l);
    let x = [z[2], 0, -z[0]]; l = Math.hypot(...x) || 1; x = x.map(v => v / l); const y = [z[1]*x[2]-z[2]*x[1], z[2]*x[0]-z[0]*x[2], z[0]*x[1]-z[1]*x[0]];
    return [x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -(x[0]*e[0]+x[1]*e[1]+x[2]*e[2]), -(y[0]*e[0]+y[1]*e[1]+y[2]*e[2]), -(z[0]*e[0]+z[1]*e[1]+z[2]*e[2]), 1]; };
  const mul = (a, b) => { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let v = 0; for (let k = 0; k < 4; k++) v += a[k*4+j] * b[i*4+k]; o[i*4+j] = v; } return o; };

  let visible = true, t0 = performance.now(), raf = 0;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible && !raf) raf = requestAnimationFrame(frame); });
  function frame(now) {
    raf = 0;
    const t = still ? 6 + scroll * 4 : (now - t0) / 1000;
    if (still) { mx = tx; my = ty; scroll = sTarget; }
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05; scroll += (sTarget - scroll) * 0.08;
    // Scroll story: tilted overview -> swoop closer and flatter -> pull back wide.
    const elev = 5.2 - scroll * 3.4 + my * 1.2, dist = 11.5 - Math.sin(scroll * Math.PI) * 4.0;
    const ang = 0.6 + scroll * 2.2 + mx * 0.5;
    const eye = [Math.cos(ang) * dist, elev, Math.sin(ang) * dist];
    const aspect = W / H;
    gl.uniform2f(uO, W > 900 ? 0.38 : 0.12, W > 900 ? 0.0 : -0.32);
    const pv = mul(persp(aspect < 1 ? 1.1 : 0.85, aspect, 0.1, 200), look(eye, [0, 0, 0]));
    gl.uniformMatrix4fv(uPV, false, new Float32Array(pv)); gl.uniform1f(uT, t);
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, total);
    if (!still && visible) raf = requestAnimationFrame(frame);
  }
  const go = () => { raf = requestAnimationFrame(frame); };
  const idle = (fn) => ('requestIdleCallback' in window) ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300);
  if (document.readyState === 'complete') idle(go); else addEventListener('load', () => idle(go), { once: true });
  if (still) { let last = 0; addEventListener('scroll', () => { const n = performance.now(); if (!raf && n - last > 250) { last = n; raf = requestAnimationFrame(frame); } }, { passive: true }); }
}
