// Filtro "Remastered": pós-processamento da imagem 640x480 do jogo em WebGL.
// Só muda a aparência (cores, contraste, contornos e ampliação nítida); a jogabilidade
// continua toda no canvas original, que segue recebendo os cliques por cima.
(function () {
  const VS = `attribute vec2 p; varying vec2 uv;
void main() { uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

  const FS = `precision mediump float;
varying vec2 uv;
uniform sampler2D tex;
uniform vec2 src;      // 640x480
uniform float amt;     // 0 = original, 1 = remastered
uniform float sharp;   // nitidez dos contornos

const vec3 W = vec3(.299, .587, .114);

// Catmull-Rom com 9 leituras bilineares: amplia sem borrar os traços do desenho
vec3 cubic(vec2 t) {
  vec2 sp = t * src, tc = floor(sp - .5) + .5, f = sp - tc;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f));
  vec2 w1 = 1. + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (.5 + f * (2. - 1.5 * f));
  vec2 w3 = f * f * (-.5 + .5 * f);
  vec2 w12 = w1 + w2, o12 = w2 / w12;
  vec2 t0 = (tc - 1.) / src, t3 = (tc + 2.) / src, t12 = (tc + o12) / src;
  vec3 r =
    (texture2D(tex, vec2(t0.x, t0.y)).rgb * w0.x + texture2D(tex, vec2(t12.x, t0.y)).rgb * w12.x + texture2D(tex, vec2(t3.x, t0.y)).rgb * w3.x) * w0.y +
    (texture2D(tex, vec2(t0.x, t12.y)).rgb * w0.x + texture2D(tex, vec2(t12.x, t12.y)).rgb * w12.x + texture2D(tex, vec2(t3.x, t12.y)).rgb * w3.x) * w12.y +
    (texture2D(tex, vec2(t0.x, t3.y)).rgb * w0.x + texture2D(tex, vec2(t12.x, t3.y)).rgb * w12.x + texture2D(tex, vec2(t3.x, t3.y)).rgb * w3.x) * w3.y;
  return clamp(r, 0., 1.);
}

vec3 grade(vec3 c) {
  // curva em S: sombras mais fundas, cores médias com mais corpo
  vec3 s = c * c * (3. - 2. * c);
  c = mix(c, s, .32);
  float l = dot(c, W);
  // saturação + vibrance (puxa mais as cores apagadas, preserva as já fortes)
  // e limita o ganho para nenhuma cor estourar (mantém a textura das paredes vermelhas etc.)
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = mx - mn;
  float k = 1.18 + .5 * (1. - sat) * smoothstep(.04, .25, mx);
  float kUp = mx > l + .001 ? (1. - l) / (mx - l) : 8.;
  float kDn = mn < l - .001 ? l / (l - mn) : 8.;
  float kMax = min(kUp, kDn);
  k = min(k, mix(1., kMax, .92));
  c = mix(vec3(l), c, max(k, 1.));
  // tons de desenho animado: sombras puxando para roxo/azul, luzes levemente quentes
  float sh = (1. - l) * (1. - l) * smoothstep(0., .18, l);
  c += vec3(.03, -.012, .07) * sh;
  c += vec3(.035, .018, -.025) * smoothstep(.55, 1., l);
  // traços pretos mais firmes
  c *= mix(.72, 1., smoothstep(.03, .2, l));
  return clamp(c, 0., 1.);
}

void main() {
  vec3 base = cubic(uv);
  vec2 px = 1. / src;
  // nitidez adaptativa (realça contornos sem criar halo nas áreas lisas)
  vec3 n = texture2D(tex, uv + vec2(px.x, 0.)).rgb + texture2D(tex, uv - vec2(px.x, 0.)).rgb +
           texture2D(tex, uv + vec2(0., px.y)).rgb + texture2D(tex, uv - vec2(0., px.y)).rgb;
  vec3 d = base - n * .25;
  float edge = clamp(length(d) * 4., 0., 1.);
  vec3 sharpened = clamp(base + d * sharp * (1. - .5 * edge), 0., 1.);
  vec3 c = mix(base, grade(sharpened), amt);
  // vinheta suave, como nas ilustrações
  vec2 q = uv - .5;
  c *= 1. - amt * .16 * smoothstep(.25, .85, length(q * vec2(1.1, 1.)));
  gl_FragColor = vec4(c, 1.);
}`;

  class Fx {
    constructor(canvas, source) {
      this.cv = canvas; this.src = source; this.ok = false; this.on = true;
      const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' })
        || canvas.getContext('experimental-webgl');
      if (!gl) return;
      this.gl = gl;
      const sh = (type, txt) => { const s = gl.createShader(type); gl.shaderSource(s, txt); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      try {
        const pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
        gl.useProgram(pr);
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform2f(gl.getUniformLocation(pr, 'src'), source.width, source.height);
        this.uAmt = gl.getUniformLocation(pr, 'amt'); this.uSharp = gl.getUniformLocation(pr, 'sharp');
        this.ok = true;
      } catch (e) { console.warn('filtro remastered indisponível', e); }
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; this.lost = true; });
    }
    resize(cssW, cssH) {
      if (!this.ok) return;
      // resolução real da tela (limitada para não pesar em celulares)
      let dpr = Math.min(window.devicePixelRatio || 1, 2);
      let w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
      const max = 2560 * 1440; if (w * h > max) { const k = Math.sqrt(max / (w * h)); w = Math.round(w * k); h = Math.round(h * k); }
      if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
      this.cv.style.width = cssW + 'px'; this.cv.style.height = cssH + 'px';
    }
    render() {
      if (!this.ok || !this.on) return;
      const gl = this.gl;
      gl.viewport(0, 0, this.cv.width, this.cv.height);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.src);
      gl.uniform1f(this.uAmt, 1);
      gl.uniform1f(this.uSharp, this.src.width > 640 ? .3 : .55);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  window.CrunchFx = Fx;
})();
