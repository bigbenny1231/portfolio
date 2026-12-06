/* v14 hero: exploded-view product assembly + WebGL light field. No libraries. */
(() => {
  const hz = document.querySelector('.hz'); if (!hz) return;
  const stage = hz.querySelector('[data-hz]'), view = hz.querySelector('.hz-view');
  const data = JSON.parse(document.getElementById('hz-data').textContent);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => hz.querySelector(s);
  const shot = $('[data-shot]'), code = $('[data-code]'), chip = $('[data-tag2]'), cap = $('[data-cap]');
  const picks = [...hz.querySelectorAll('.hz-pick')];
  // the caption's 'Live' badge only for products that are actually live (not e.g. 'Launching Dec 11')
  const liveTag = cap.querySelector('.hz-live'), setLive = (d) => { if (liveTag) liveTag.hidden = !/^live\b/i.test(d.status); };
  setLive(data[0]);
  let idx = 0, timers = [], inView = true, visible = true, running = false, glDraw = null;
  // nav state the rest of the site uses
  const navTick = () => document.body.classList.toggle('past-hero', hz.getBoundingClientRect().bottom < 64);
  addEventListener('scroll', navTick, { passive: true }); navTick();
  // preload screens
  const pre = data.map(d => { const im = new Image(); im.decoding = 'async'; return () => { if (!im.src) im.src = d.img; }; });
  setTimeout(() => pre.forEach(f => f()), 1800);

  const hexRgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  let accTarget = hexRgb(data[0].brand), acc = accTarget.slice();

  function apply(i) {
    const d = data[i]; idx = i;
    hz.style.setProperty('--acc', d.brand); accTarget = hexRgb(d.brand); if (glDraw) glDraw();
    shot.src = d.img; shot.alt = `${d.name} on a phone`;
    code.innerHTML = d.code; chip.textContent = d.tags[2];
    hz.querySelectorAll('[data-tag]').forEach(el => { el.textContent = d.tags[+el.dataset.tag]; });
    cap.href = d.href; cap.querySelector('[data-name]').textContent = d.name; cap.querySelector('[data-status]').textContent = d.status; setLive(d);
    picks.forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
  }
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  const redraw = () => { stage.classList.remove('drawing'); void stage.offsetWidth; stage.classList.add('drawing'); };

  // one cycle: exploded drawing -> assemble -> live -> explode + swap -> next
  function cycle(first, drawn) {
    clear(); running = true;
    stage.classList.remove('swap'); // a cycle cut off mid-swap (scrolled away) must not leave the screen blank
    stage.classList.add('is-ex'); if (!drawn) redraw();
    at(first ? 2600 : 2300, () => stage.classList.remove('is-ex'));
    at(first ? 6800 : 6500, () => {
      stage.classList.add('is-ex');
      at(500, () => stage.classList.add('swap'));
      at(850, () => { apply((idx + 1) % data.length); redraw(); });
      at(1150, () => stage.classList.remove('swap'));
      at(1200, () => { if (visible) cycle(false, true); else running = false; });
    });
  }
  let goTok = 0, held = false;
  function go(i) {
    clear(); stage.classList.add('is-ex', 'swap');
    // kept out of timers so scrolling away mid-pick can't cancel it (and leave .swap on); the newest pick wins
    const tok = ++goTok; setTimeout(() => { if (tok !== goTok) return; apply(i); redraw(); stage.classList.remove('swap'); }, 300);
    // a pick hands control to the visitor: show that product built and stop auto-rotating (WCAG 2.2.2)
    held = true; running = false;
    if (!reduce) at(1700, () => stage.classList.remove('is-ex'));
  }
  picks.forEach((b, k) => b.addEventListener('click', () => go(k)));

  if (reduce) { stage.classList.add('is-ex'); }
  else {
    stage.classList.add('enter', 'is-ex');
    setTimeout(() => stage.classList.remove('enter'), 1700);
    cycle(true);
    new IntersectionObserver(es => {
      inView = es[es.length - 1].isIntersecting; visible = inView && !document.hidden;
      if (visible && !running && !held) cycle(false);
      if (!visible) { clear(); running = false; }
    }, { threshold: .15 }).observe(stage);
    document.addEventListener('visibilitychange', () => { visible = inView && !document.hidden; if (!visible) { clear(); running = false; } else if (!running && !held) cycle(false); });
  }

  // pointer tilt (mouse/pen) + gentle scroll tilt on touch
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const step = () => { cx += (tx - cx) * .08; cy += (ty - cy) * .08; stage.style.setProperty('--tx', cx.toFixed(3)); stage.style.setProperty('--ty', cy.toFixed(3)); raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > .002) ? requestAnimationFrame(step) : 0; };
  const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
  if (!reduce) {
    hz.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = view.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * .7))); ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * .7))); kick(); });
    hz.addEventListener('pointerleave', () => { tx = ty = 0; kick(); });
    if (matchMedia('(hover: none)').matches) addEventListener('scroll', () => { const r = hz.getBoundingClientRect(); ty = Math.max(-1, Math.min(1, -r.top / r.height * 1.6)); kick(); }, { passive: true });
  }

  // WebGL light field: accent-tinted nebula, blueprint floor grid, light pool under the device
  const cv = hz.querySelector('.hz-gl');
  const gl = cv && cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return;
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R;uniform float T;uniform vec3 A;uniform vec2 C;uniform vec2 M;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;vec2 q=(uv-C);q.x*=asp;
float t=T*.045;vec2 w=q*1.6+vec2(fb(q*1.3+t),fb(q*1.3-t+4.));float neb=fb(w+M*.15);
float d=length(q*vec2(1.,1.25));float pool=exp(-d*d*3.2);
vec3 col=vec3(.02,.024,.04);col+=A*pow(neb,2.2)*.55*(.35+pool);col+=A*pool*.32;col+=vec3(.6,.65,1.)*pow(neb,6.)*.18;
float hz=C.y-.30;if(uv.y<hz){float y=(hz-uv.y);float z=.06/max(y,.002);vec2 g=vec2((uv.x-C.x)*asp*z*1.4+M.x*.2,z+T*.06);vec2 gf=abs(fract(g)-.5);float line=smoothstep(.47,.5,max(gf.x,gf.y));float fade=smoothstep(0.,.25,y)*exp(-y*2.2)*exp(-abs(uv.x-C.x)*1.4);col+=mix(vec3(.35,.42,1.),A,.4)*line*fade*.5;}
col*=1.-.55*pow(length((uv-.5)*vec2(1.1,1.3)),2.);
float a=clamp(max(col.r,max(col.g,col.b))*1.6,0.,1.);gl_FragColor=vec4(col,a);}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
  const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs); if (!v || !f) return;
  const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (k) => gl.getUniformLocation(pr, k); const uR = U('R'), uT = U('T'), uA = U('A'), uC = U('C'), uM = U('M');
  const small = matchMedia('(max-width: 959px)').matches;
  const scale = Math.min(devicePixelRatio || 1, 2) * (small ? .45 : .5); // soft nebula: ~1 buffer px per CSS px at 2x is plenty
  let W = 0, H = 0, ctr = [.7, .5];
  const size = () => {
    const r = hz.getBoundingClientRect(), nw = Math.max(1, Math.round(r.width * scale)), nh = Math.max(1, Math.round(r.height * scale));
    if (nw !== W || nh !== H) { W = nw; H = nh; cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); } // resizing clears the buffer
    const s = view.getBoundingClientRect(); ctr = [(s.left - r.left + s.width / 2) / r.width, 1 - (s.top - r.top + s.height * .55) / r.height];
  };
  size(); new ResizeObserver(() => { size(); if (glDraw) glDraw(); }).observe(hz);
  let last = 0, t0 = performance.now(), on = true, glRaf = 0, shown = false;
  const frame = (now) => {
    glRaf = 0; if (!on) return;
    if (now - last > (small ? 40 : 22)) {
      last = now; for (let k = 0; k < 3; k++) acc[k] = reduce ? accTarget[k] : acc[k] + (accTarget[k] - acc[k]) * .05;
      gl.uniform2f(uR, W, H); gl.uniform1f(uT, reduce ? 12 : ((now - t0) / 1000) % 900); gl.uniform3f(uA, acc[0], acc[1], acc[2]); gl.uniform2f(uC, ctr[0], ctr[1]); gl.uniform2f(uM, cx, cy);
      gl.drawArrays(gl.TRIANGLES, 0, 3); if (!shown) { shown = true; hz.classList.add('gl-on'); }
    }
    if (!reduce) glRaf = requestAnimationFrame(frame);
  };
  glRaf = requestAnimationFrame(frame);
  if (reduce) glDraw = () => { last = 0; requestAnimationFrame(frame); };
  new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; if (on && !glRaf) { last = 0; glRaf = requestAnimationFrame(frame); } }).observe(hz);
})();
