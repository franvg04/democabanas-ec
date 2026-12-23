/* Recorrido en WebGL: la cámara avanza dentro de cada foto y la niebla cubre el paso a la siguiente.
   window.Cine.iniciar(escena) devuelve un objeto con set(x), x de 0 a 4, o null si no hay WebGL. */
window.Cine = (() => {
  // foco: punto hacia el que avanza la cámara (0-1 desde arriba a la izquierda)
  const ESCENAS = [
    { id: "bosque", foco: [0.555, 0.62], avance: 0.75 },
    { id: "llegada", foco: [0.53, 0.66], avance: 0.42, luz: 1.5 },
    { id: "living", foco: [0.6, 0.45], avance: 0.42, luz: 0.88 },
    { id: "dormitorio", foco: [0.62, 0.52], avance: 0.34 },
  ];
  const VS = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float;varying vec2 v;
uniform sampler2D A,B;uniform vec2 R,sA,sB,cA,cB,M;uniform float m,lA,lB,zA,zB,T,niebla,brasas;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
// encuadre tipo "cover" y avance con profundidad: el fondo crece poco, los bordes pasan de largo
vec3 foto(sampler2D t,vec2 s,vec2 c,float z){
  float rs=R.x/R.y,ri=s.x/s.y;vec2 k=rs>ri?vec2(1.,ri/rs):vec2(rs/ri,1.);
  vec2 o=clamp(c-k*.5,vec2(0.),1.-k);vec2 u=o+vec2(v.x,1.-v.y)*k;
  vec2 d=(u-c)/k;float cerca=smoothstep(.04,.75,length(d*vec2(1.,.85)));
  u=c+(u-c)/(1.04+z*mix(.38,1.,cerca));u+=M*k*mix(.004,.018,cerca);
  return texture2D(t,clamp(u,.001,.999)).rgb;}
void main(){
  vec2 q=vec2(v.x*R.x/R.y,v.y);
  float f=fbm(q*2.2+vec2(T*.035,-T*.012)+fbm(q*3.1-T*.02));
  float mascara=smoothstep(0.,.32,m*1.36-(f*1.25-.12));
  vec3 a=foto(A,sA,cA,zA)*lA;vec3 b=m>0.?foto(B,sB,cB,zB)*lB:a;
  vec3 col=mix(a,b,mascara);
  float paso=sin(m*3.14159);
  vec3 bruma=mix(vec3(.50,.36,.30),vec3(.86,.74,.66),f);
  col=mix(col,bruma,clamp(paso*(.35+f*.95),0.,.94));
  // niebla baja, siempre en movimiento
  float baja=fbm(vec2(q.x*1.6-T*.05,q.y*3.4+T*.015));
  col=mix(col,bruma*.8,clamp(niebla*smoothstep(.36,.82,baja)*(1.15-v.y),0.,.9));
  // sombra para leer el texto
  float som=smoothstep(.85,0.,v.y)*.66+smoothstep(.8,0.,v.x)*.3+smoothstep(.8,1.,v.y)*.3;
  col*=1.-som*(1.-paso*.5);
  // brasas
  vec2 g=q*vec2(9.,6.)-vec2(sin(T*.3)*.3,T*.32);vec2 ig=floor(g),fg=fract(g)-.5;float r=h(ig);
  vec2 o=vec2(sin(T*(.6+r)+r*40.),cos(T*(.5+r)+r*20.))*.28;
  float e=smoothstep(.045,0.,length(fg-o))*step(.86,r)*(.5+.5*sin(T*2.+r*60.));
  col+=vec3(1.,.42,.20)*e*brasas*(1.-paso);
  col+=(h(v*R+fract(T)*91.)-.5)*.028;
  gl_FragColor=vec4(col,1.);}`;

  const cargar = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
  const guion = (src) => new Promise((ok, mal) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = mal; document.head.append(s); });

  function iniciar(escena) {
    const cv = escena.querySelector("canvas");
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) return null;
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; }
      gl.attachShader(pr, o);
    }
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = {}; ["A", "B", "R", "sA", "sB", "cA", "cB", "M", "m", "lA", "lB", "zA", "zB", "T", "niebla", "brasas"].forEach((k) => (u[k] = gl.getUniformLocation(pr, k)));
    gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1);

    const tex = []; let x = 0, vivo = false, visible = true, raf = 0, t0 = 0;
    const raton = { x: 0, y: 0, tx: 0, ty: 0 };
    const medir = () => {
      const d = Math.min(devicePixelRatio || 1, 1.5) * (cv.clientWidth > 1700 ? 0.8 : 1);
      cv.width = Math.round(cv.clientWidth * d); cv.height = Math.round(cv.clientHeight * d); gl.viewport(0, 0, cv.width, cv.height);
    };
    const subir = (im) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
      return { t, s: [im.naturalWidth, im.naturalHeight] };
    };
    const suave = (a) => { a = Math.min(1, Math.max(0, a)); return a * a * (3 - 2 * a); };

    function cuadro(ms) {
      raf = 0; if (!vivo || !visible) return;
      const t = (ms - t0) / 1000;
      raton.x += (raton.tx - raton.x) * 0.045; raton.y += (raton.ty - raton.y) * 0.045;
      const i = Math.min(3, Math.floor(x)), f = x - i;
      // si la siguiente foto todavía no cargó, se queda en la actual
      const a = tex[i] ? i : 0, hay = a === i && i < 3 && tex[i + 1], b = hay ? i + 1 : a;
      const m = hay ? suave((f - 0.52) / 0.48) : 0;
      const z = (k) => ESCENAS[k].avance * Math.max(0, Math.min(1, (x - k + 0.48) / 1.48)) - (k ? 0 : ESCENAS[0].avance * 0.324);
      const entrada = 1 - suave(t / 2.8);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[a].t);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[b].t);
      gl.uniform2f(u.R, cv.width, cv.height);
      gl.uniform2fv(u.sA, tex[a].s); gl.uniform2fv(u.sB, tex[b].s);
      gl.uniform2fv(u.cA, ESCENAS[a].foco); gl.uniform2fv(u.cB, ESCENAS[b].foco);
      gl.uniform2f(u.M, raton.x, raton.y);
      gl.uniform1f(u.m, m); gl.uniform1f(u.lA, ESCENAS[a].luz || 1); gl.uniform1f(u.lB, ESCENAS[b].luz || 1); gl.uniform1f(u.zA, z(a) + entrada * 0.12); gl.uniform1f(u.zB, z(b)); gl.uniform1f(u.T, t + 20);
      const afuera = 1 - suave(x - 1);
      gl.uniform1f(u.niebla, afuera * 0.55 + entrada * 1.1); gl.uniform1f(u.brasas, afuera * 0.9);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(cuadro);
    }
    const seguir = () => { if (!raf && vivo && visible) raf = requestAnimationFrame(cuadro); };

    (async () => {
      const local = location.protocol === "file:"; // con doble clic el navegador no deja usar las fotos en WebGL
      if (local) await guion("js/escenas-local.js");
      const chico = innerWidth <= 820 ? "-m" : "";
      const ruta = (id) => (local ? window.ESCENAS[id] : `img/${id}${chico}.avif`);
      tex[0] = subir(await cargar(ruta("bosque")));
      medir(); vivo = true; t0 = performance.now(); seguir(); escena.classList.add("lista");
      for (let k = 1; k < 4; k++) tex[k] = subir(await cargar(ruta(ESCENAS[k].id)));
    })().catch((e) => { console.error(e); document.documentElement.classList.remove("con-cine"); vivo = false; window.ScrollTrigger?.refresh(); });

    new ResizeObserver(() => vivo && medir()).observe(cv);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); }).observe(escena);
    cv.addEventListener("webglcontextlost", () => { vivo = false; document.documentElement.classList.remove("con-cine"); window.ScrollTrigger?.refresh(); });
    if (matchMedia("(hover: hover) and (pointer: fine)").matches)
      addEventListener("pointermove", (e) => { raton.tx = e.clientX / innerWidth - 0.5; raton.ty = e.clientY / innerHeight - 0.5; }, { passive: true });

    return { set(v) { x = v; } };
  }
  return { iniciar };
})();
