/* Página Artefactos: cubos de puntos a la deriva y ficha con el montaje animado en 3D */
window.PaginaArtefactos = (() => {
  const RED = '#ff3434';
  const PAL = ['#ff3434', '#2f5bff', '#0fa36b', '#8a3dff', '#ff8a00', '#ff3fa4', '#00a0c0', '#1c1c22'];
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let campo, cuerpos = [], ultimo = 0, iniciado = false, activo = false;

  /* ---------- cubo de puntos ---------- */
  function dibujarCubo(cv, S, color = RED) {
    const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = cv.height = Math.round(S * d);
    const c = cv.getContext('2d'); c.scale(d, d); c.fillStyle = color;
    const a = S * 0.47, cx = S / 2, cy = S / 2, k = Math.cos(Math.PI / 6);
    const P = { t: [cx, cy - a], ur: [cx + a * k, cy - a / 2], lr: [cx + a * k, cy + a / 2], b: [cx, cy + a], ll: [cx - a * k, cy + a / 2], ul: [cx - a * k, cy - a / 2], o: [cx, cy] };
    const linea = (p, q, paso, r) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / paso));
      for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, y = p[1] + (q[1] - p[1]) * i / n; c.fillRect(x - r / 2, y - r / 2, r, r); }
    };
    [['t', 'ur'], ['ur', 'lr'], ['lr', 'b'], ['b', 'll'], ['ll', 'ul'], ['ul', 't']].forEach(([p, q]) => linea(P[p], P[q], 5, 2));
    [['o', 'ul'], ['o', 'ur'], ['o', 'b']].forEach(([p, q]) => linea(P[p], P[q], 9, 1.6));
    // racimos en los vértices
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const v of ['t', 'ur', 'lr', 'b', 'll', 'ul']) for (let i = 0; i < 9; i++) { const r = 2 + rnd() * 7, ang = rnd() * 6.28; c.fillRect(P[v][0] + Math.cos(ang) * r - 1, P[v][1] + Math.sin(ang) * r - 1, 2, 2); }
  }

  function tam() { return Math.round(Math.min(250, Math.max(130, Math.min(innerWidth, innerHeight * 1.6) * 0.17))); }

  function montar() {
    campo = document.getElementById('campo');
    campo.innerHTML = '';
    const S = tam(), W = campo.clientWidth, H = campo.clientHeight;
    cuerpos = [];
    ARTEFACTOS.forEach((a, i) => {
      const el = document.createElement('button');
      el.className = 'cubo' + (a.proximamente ? ' prox' : '');
      el.type = 'button';
      el.setAttribute('aria-label', a.proximamente ? 'Artefacto P07, próximamente' : a.nombre + ', abrir ficha');
      el.style.width = el.style.height = S + 'px';
      el.innerHTML = `<span class="in"><canvas></canvas>${a.proximamente ? '' : `<img src="art/${a.key}.webp" alt="" draggable="false">`}</span><span class="nom"><small>${a.key}</small>${a.nombre}</span>`;
      dibujarCubo(el.querySelector('canvas'), S);
      campo.appendChild(el);
      const ang = Math.random() * 6.28, vel = 10 + Math.random() * 10;
      const b = { el, a, r: S / 2, S, ci: 0, x: 0, y: 0, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, para: false };
      // posición inicial sin solapes
      for (let t = 0; t < 200; t++) {
        b.x = b.r + Math.random() * Math.max(1, W - 2 * b.r); b.y = b.r + Math.random() * Math.max(1, H - 2 * b.r);
        if (!cuerposPrevios(i).some(o => Math.hypot(o.x - b.x, o.y - b.y) < o.r + b.r + 8)) break;
      }
      el.addEventListener('pointerenter', () => { b.para = true; el.classList.add('hov'); });
      el.addEventListener('pointerleave', () => { b.para = false; el.classList.remove('hov'); });
      el.addEventListener('focus', () => { b.para = true; el.classList.add('hov'); });
      el.addEventListener('blur', () => { b.para = false; el.classList.remove('hov'); });
      if (!a.proximamente) el.addEventListener('click', () => abrir(a));
      cuerpos.push(b);
    });
    colocar();
  }
  const cuerposPrevios = i => cuerpos.slice(0, i);

  function choque(b) {
    b.ci = (b.ci + 1 + Math.floor(Math.random() * (PAL.length - 2))) % PAL.length;
    const col = PAL[b.ci];
    dibujarCubo(b.el.querySelector('canvas'), b.S, col);
    b.el.style.setProperty('--cc', col);
    b.el.classList.remove('golpe'); void b.el.offsetWidth; b.el.classList.add('golpe');
    if (window.SON) SON.play('choque', { i: b.ci });
  }
  function colocar() { for (const b of cuerpos) b.el.style.transform = `translate(${b.x - b.r}px,${b.y - b.r}px)`; }

  function paso(t) {
    if (!activo) return;
    const dt = Math.min(0.05, (t - (ultimo || t)) / 1000); ultimo = t;
    if (!quieto) {
      const W = campo.clientWidth, H = campo.clientHeight;
      for (const b of cuerpos) {
        if (b.para) continue;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
        if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
        if (b.y > H - b.r) { b.y = H - b.r; b.vy = -Math.abs(b.vy); }
      }
      for (let i = 0; i < cuerpos.length; i++) for (let j = i + 1; j < cuerpos.length; j++) {
        const p = cuerpos[i], q = cuerpos[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), m = (p.r + q.r) * 0.86;
        if (d > 0 && d < m) {
          const nx = dx / d, ny = dy / d, sol = (m - d) / 2;
          if (!p.para) { p.x -= nx * sol; p.y -= ny * sol; }
          if (!q.para) { q.x += nx * sol; q.y += ny * sol; }
          const vp = p.vx * nx + p.vy * ny, vq = q.vx * nx + q.vy * ny;
          if (vp - vq > 0) { p.vx += (vq - vp) * nx; p.vy += (vq - vp) * ny; q.vx += (vp - vq) * nx; q.vy += (vp - vq) * ny; choque(p); choque(q); }
        }
      }
      colocar();
    }
    requestAnimationFrame(paso);
  }

  /* ---------- ficha con montaje 3D ---------- */
  const cache = {};
  let F = null; // {R,S,C,grupo,fases,t0,parado}
  async function cargar(key, prog) {
    if (cache[key]) return cache[key];
    const r = await fetch('art/' + key + '.json');
    const total = +r.headers.get('Content-Length') || 0, rd = r.body.getReader(), trozos = [];
    let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; trozos.push(value); n += value.length; prog(n, total); }
    const txt = new TextDecoder().decode(await new Blob(trozos).arrayBuffer());
    return (cache[key] = JSON.parse(txt));
  }

  function textoFicha(a, d) {
    const z0 = d.center[2] - d.size[2] / 2, z1 = d.center[2] + d.size[2] / 2;
    const fmt = x => x.toLocaleString('es-ES', { maximumFractionDigits: 1 });
    const porFase = {};
    for (const p of d.parts) {
      if (p.ctx) continue;
      const f = ART3D.fase(p.layer), n = ART3D.corto(p.layer).replace(/\s*\(.*\)$/, '');
      (porFase[f] = porFase[f] || {})[n] = Math.max((porFase[f] || {})[n] || 0, p.obj);
    }
    const fases = Object.keys(porFase).map(Number).sort((x, y) => x - y);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    return {
      fases,
      html: `<p class="cod">${a.key} · nace de ${esc(a.fusion)}</p><h3>${esc(a.nombre)}</h3>
      <p class="dat">${a.datos.map(([v, u]) => `<b>${esc(v)}</b> ${esc(u)}`).join('<br>')}<br><b>${fmt(d.size[0])} × ${fmt(d.size[1])} × ${fmt(d.size[2])} m</b> de envolvente · <b>${z0 >= 0 ? '+' : ''}${fmt(z0)} a +${fmt(z1)} m</b></p>
      <p>${esc(a.texto)}</p>
      <h4>Proceso constructivo</h4>
      <ol class="fases"><li class="ex"><span class="b">Higueras existente</span><span>Forjados, pilares y apoyos del edificio donde se ancla, en gris.</span></li>${fases.map(f => `<li data-f="${f}"><button type="button">${ART3D.nombres()[f]}</button><span>${Object.entries(porFase[f]).map(([n, c]) => esc(n) + (c > 1 ? ' ×' + c : '')).join(' · ')}</span></li>`).join('')}</ol>
      <p class="nota">Texto y fases deducidos de las capas del modelo de Rhino.</p>`
    };
  }

  async function abrir(a) {
    ART3D.usar(a.secuencia);
    const box = document.getElementById('ficha'), cv = document.getElementById('f3d'), txt = document.getElementById('ftxt'), est = document.getElementById('fest');
    box.hidden = false; document.body.classList.add('ficha-on');
    txt.innerHTML = `<p class="cod">${a.key}</p><h3>${a.nombre}</h3>`; est.textContent = 'Cargando modelo…'; est.hidden = false;
    box.querySelector('.fcerrar').focus();
    if (F && F.grupo) { F.S.remove(F.grupo); F.grupo = null; }
    let d;
    try { d = await cargar(a.key, (n, t) => { est.textContent = 'Cargando modelo… ' + (n / 1e6).toFixed(1) + (t ? ' de ' + (t / 1e6).toFixed(1) : '') + ' MB'; }); }
    catch (e) { est.textContent = 'No se ha podido cargar el modelo.'; return; }
    if (box.hidden) return;
    const info = textoFicha(a, d);
    txt.innerHTML = info.html;
    est.hidden = true;
    if (!F) { const e = ART3D.escena(cv); F = { ...e }; arrastre(cv); requestAnimationFrame(dibujar); }
    const U = { uT: { value: 0 }, uDrop: { value: Math.min(3, Math.max(...d.size) * 0.14) } };
    const g = ART3D.construir(d, { anim: true, U });
    const cal = ART3D.calendario(d, g);
    const caja = new THREE.Box3(); g.children.forEach(m => { if (!m.userData.ctx) caja.expandByObject(m); });
    const piv = new THREE.Group(); piv.add(g); F.S.add(piv); F.grupo = piv; F.giro = 0; F.U = U; F.cal = cal; F.caja = caja; F.objs = d.objs || {}; 
    ajustar();
    txt.querySelectorAll('.fases li[data-f]').forEach(li => li.querySelector('button').onclick = () => { F.hasta = cal.tramos.findIndex(x => x.f === +li.dataset.f); });
    F.hasta = null; F.t0 = performance.now() + 200;
    if (window.DETA) DETA.preparar(a, d, cal);
  }
  const DUR = 1.5;
  function ajustar() {
    if (!F || !F.grupo) return;
    const cv = document.getElementById('f3d'), w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    // encuadre que sirve para cualquier giro: se prueba la caja girada y se toma la mayor
    let L = 1e9, Rr = -1e9, Tp = -1e9, Bt = 1e9;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, c = F.caja.clone().applyMatrix4(new THREE.Matrix4().makeRotationZ(a));
      ART3D.encuadrar(F.C, F.R, F.grupo, w, h, 1.12, undefined, undefined, c);
      L = Math.min(L, F.C.left); Rr = Math.max(Rr, F.C.right); Tp = Math.max(Tp, F.C.top); Bt = Math.min(Bt, F.C.bottom);
    }
    const cx = (L + Rr) / 2, cy = (Tp + Bt) / 2; let hw = (Rr - L) / 2, hh = (Tp - Bt) / 2;
    if (hw / hh > w / h) hh = hw * h / w; else hw = hh * w / h;
    F.C.left = cx - hw; F.C.right = cx + hw; F.C.top = cy + hh; F.C.bottom = cy - hh; F.C.updateProjectionMatrix();
    F.base = { x: (F.C.left + F.C.right) / 2, y: (F.C.top + F.C.bottom) / 2, hh: (F.C.top - F.C.bottom) / 2, as: (F.C.right - F.C.left) / (F.C.top - F.C.bottom) };
    
    F.grupo.rotation.z = F.giro;
  }
  function arrastre(cv) {
    let p = null;
    cv.addEventListener('pointerdown', e => { p = { x: e.clientX, g: F.giro }; F.arr = true; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (p && F) { F.giro = p.g + (e.clientX - p.x) / 160; } });
    const fin = () => { p = null; if (F) F.arr = false; }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  }
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  function dibujar(now) {
    requestAnimationFrame(dibujar);
    if (!F || !F.grupo || document.getElementById('ficha').hidden) return;
    const cal = F.cal;
    let T = quieto ? cal.fin : (now - F.t0) / 1000;
    if (F.hasta != null && F.hasta >= 0) T = cal.tramos[F.hasta].t1 + 0.6;
    F.U.uT.value = Math.max(0, T);
    const k = Math.min(1, Math.max(0, T / 0.8));
    F.grupo.children[0].children.forEach(m => { if (m.userData.ctx) m.material.opacity = m.userData.op * k; });
    let actual = null;
    for (const tr of cal.tramos) if (T >= tr.t0) actual = tr.f;
    if (T > cal.fin) actual = null;
    document.querySelectorAll('#ftxt .fases li[data-f]').forEach(li => li.classList.toggle('on', +li.dataset.f === actual));
    const ex = document.querySelector('#ftxt .fases li.ex'); if (ex) ex.classList.toggle('on', T < (cal.tramos[0] ? cal.tramos[0].t0 : 0));
    const fl = document.getElementById('ffase');
    fl.textContent = T < (cal.tramos[0] ? cal.tramos[0].t0 : 0) ? 'Higueras existente' : actual != null ? ART3D.nombres()[actual] : '';
    F.grupo.rotation.z = F.giro;
    camara(T, now);
    F.R.render(F.S, F.C);
    if (window.DETA) DETA.cuadro(T, F);
  }
  /* la axonometría gira despacio mientras se monta (se detiene mientras la arrastras) */
  function camara(T, now) {
    const dt = F.ult ? Math.min(0.1, (now - F.ult) / 1000) : 0.016; F.ult = now;
    if (!quieto && !F.arr) F.giro += dt * 0.13;
  }
  function cerrar() {
    if (window.DETA) { if (DETA.abierto()) { DETA.cerrar(); return; } DETA.limpiar(); }
    document.getElementById('ficha').hidden = true; document.body.classList.remove('ficha-on');
  }

  function entrar() {
    activo = true;
    if (!iniciado) {
      iniciado = true; montar();
      document.querySelector('#ficha .fcerrar').onclick = cerrar;
      document.getElementById('frep').onclick = () => { if (F) { F.hasta = null; F.t0 = performance.now(); } };
      document.getElementById('ficha').addEventListener('click', e => { if (e.target.id === 'ficha') cerrar(); });
      addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
      let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (activo) { const W = campo.clientWidth, H = campo.clientHeight; for (const b of cuerpos) { b.x = Math.min(Math.max(b.x, b.r), W - b.r); b.y = Math.min(Math.max(b.y, b.r), H - b.r); } colocar(); } ajustar(); }, 120); });
      new ResizeObserver(ajustar).observe(document.getElementById('f3d'));
    }
    ultimo = 0; requestAnimationFrame(paso);
    try {
      const k = sessionStorage.getItem('abrirArtefacto');
      if (k) { sessionStorage.removeItem('abrirArtefacto'); const a = (window.ARTEFACTOS || []).find(x => x.key === k); if (a && !a.proximamente) setTimeout(() => abrir(a), 450); }
    } catch (_) { }
  }
  function salir() { activo = false; cerrar(); }
  return { entrar, salir };
})();
