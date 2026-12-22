/* Detalles constructivos de cada artefacto: tres recuadros que aparecen en las esquinas del montaje
   cuando se coloca su fase; al pulsarlos se abre la sección acotada con su leyenda y el nudo en 3D. */
window.DETA = (() => {
  const POS = ['tr', 'br', 'bl'];
  const cache = {};
  let st = null;          // { key, d (modelo), lista, cajas, t (instantes), visibles }
  let V = null;           // visor 3D del detalle
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dec = (b, T) => { const t = atob(b), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return new T(u.buffer); };

  function capaHTML() {
    const w = document.querySelector('#ficha .f3dw');
    let lay = w.querySelector('.dcapa');
    if (!lay) {
      lay = document.createElement('div'); lay.className = 'dcapa';
      lay.innerHTML = '<svg class="dlin" aria-hidden="true"></svg>';
      w.appendChild(lay);
    }
    return lay;
  }
  function limpiar() {
    const lay = document.querySelector('#ficha .dcapa');
    if (lay) lay.innerHTML = '<svg class="dlin" aria-hidden="true"></svg>';
    st = null;
  }

  async function preparar(a, d, cal) {
    limpiar();
    let lista;
    try {
      lista = cache[a.key] || (cache[a.key] = await (await fetch('det/' + a.key + '.json')).json());
    } catch (e) { return; }
    const lay = capaHTML();
    // instante en que aparece cada recuadro: al terminar la fase de su capa
    const t = lista.map(x => {
      const f = ART3D.fase(x.capa), tr = cal.tramos.find(y => y.f === f);
      return tr ? tr.t1 : cal.fin;
    });
    const cajas = lista.map((x, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'dcaja ' + POS[i];
      b.setAttribute('aria-label', 'Detalle constructivo ' + x.n + ': ' + x.titulo);
      b.innerHTML = `<span class="dmini">${x.svg}</span><span class="dpie"><i>${x.n}</i>${esc(x.titulo)}</span>`;
      b.onclick = e => { e.stopPropagation(); abrir(a, x); };
      lay.appendChild(b);
      return b;
    });
    st = { key: a.key, d, lista, cajas, t, vis: lista.map(() => false) };
  }

  // cada fotograma: mostrar los recuadros según el montaje y dibujar la línea hasta el nudo
  const v3 = () => new THREE.Vector3();
  function cuadro(T, F) {
    if (!st || !F || !F.grupo) return;
    const lay = document.querySelector('#ficha .dcapa'); if (!lay) return;
    const svg = lay.querySelector('.dlin'), r = lay.getBoundingClientRect();
    let html = '';
    st.lista.forEach((x, i) => {
      const on = T >= st.t[i];
      if (on !== st.vis[i]) { st.vis[i] = on; st.cajas[i].classList.toggle('on', on); }
      if (!on) return;
      const p = new THREE.Vector3(x.centro[0] - st.d.center[0], x.centro[1] - st.d.center[1], x.centro[2] - st.d.center[2]);
      F.grupo.localToWorld(p); p.project(F.C);
      const px = (p.x + 1) / 2 * r.width, py = (1 - p.y) / 2 * r.height;
      const bb = st.cajas[i].getBoundingClientRect();
      const bx = (POS[i][1] === 'l' ? bb.right : bb.left) - r.left, by = (POS[i][0] === 't' ? bb.bottom : bb.top) - r.top;
      const ax = POS[i][1] === 'l' ? bx - 14 : bx + 14;
      html += `<path d="M${ax.toFixed(1)} ${by.toFixed(1)}L${px.toFixed(1)} ${py.toFixed(1)}"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="9"/><text x="${px.toFixed(1)}" y="${(py + 4).toFixed(1)}">${x.n}</text>`;
    });
    svg.innerHTML = html;
  }

  // ------- ventana del detalle -------
  function ventana() {
    let w = document.getElementById('fdet');
    if (w) return w;
    w = document.createElement('div'); w.id = 'fdet'; w.hidden = true; w.dataset.ventana = '1';
    w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
    w.innerHTML = `<div class="dbox"><div class="dsec"></div><div class="dlado"><div class="d3w"><canvas aria-label="El nudo en el modelo, recortado"></canvas><p class="d3n">el nudo en el modelo</p></div><div class="dtx"></div></div>
      <button class="dcerrar" type="button" aria-label="Cerrar el detalle" style="border:1.5px dashed #ff3434">×</button><nav class="dnav"><button type="button" data-d="-1" aria-label="Detalle anterior">←</button><button type="button" data-d="1" aria-label="Detalle siguiente">→</button></nav></div>`;
    document.body.appendChild(w);
    w.querySelector('.dcerrar').onclick = cerrar;
    w.addEventListener('click', e => { if (e.target === w) cerrar(); });
    w.querySelectorAll('.dnav button').forEach(b => b.onclick = () => {
      if (!st || !w._x) return; const i = st.lista.indexOf(w._x), j = (i + +b.dataset.d + st.lista.length) % st.lista.length;
      abrir(w._a, st.lista[j]);
    });
    addEventListener('keydown', e => { if (!w.hidden && e.key === 'Escape') { e.stopImmediatePropagation(); cerrar(); } }, true);
    return w;
  }
  async function abrir(a, x) {
    const w = ventana();
    w._a = a; w._x = x;
    w.querySelector('.dsec').innerHTML = x.svg;
    w.querySelector('.dtx').innerHTML = `<p class="cod">${a.key} · ${esc(a.nombre)} · detalle ${x.n} de 3</p><h3>${esc(x.titulo)}</h3>
      <ol class="dley">${x.leyenda.map(([n, t, e]) => `<li><i>${n}</i><b>${esc(t)}</b>${e ? `<span>${esc(e)}</span>` : ''}</li>`).join('')}</ol>
      <p class="dtexto">${esc(x.texto)}</p><p class="nota">Detalle propuesto a partir de las capas y medidas del modelo; medidas en mm salvo indicación.</p>`;
    w.hidden = false; document.body.classList.add('det-on');
    w.querySelector('.dcerrar').focus({ preventScroll: true });
    w.querySelector('.dsec svg').classList.add('dib');
    await visor(w.querySelector('.d3w canvas'), a.key, x.n);
  }
  function cerrar() {
    const w = document.getElementById('fdet'); if (!w) return;
    w.hidden = true; document.body.classList.remove('det-on');
    if (V) V.on = false;
  }
  const c3 = {};
  async function visor(cv, key, n) {
    if (!V) {
      const e = ART3D.escena(cv, { dpr: Math.min(devicePixelRatio || 1, 2) });
      V = { ...e, g: null, giro: 0, on: true };
      const loop = now => {
        requestAnimationFrame(loop);
        if (!V.on || !V.g) return;
        const dt = V.ult ? Math.min(0.1, (now - V.ult) / 1000) : 0.016; V.ult = now;
        if (!V.arr) V.giro += dt * 0.25;
        V.g.rotation.z = V.giro;
        V.R.render(V.S, V.C);
      };
      requestAnimationFrame(loop);
      let p = null;
      cv.addEventListener('pointerdown', ev => { p = { x: ev.clientX, g: V.giro }; V.arr = true; cv.setPointerCapture(ev.pointerId); });
      cv.addEventListener('pointermove', ev => { if (p) V.giro = p.g + (ev.clientX - p.x) / 120; });
      const fin = () => { p = null; V.arr = false; }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
      new ResizeObserver(() => encaje()).observe(cv);
    }
    V.on = true;
    if (V.g) { V.S.remove(V.g); V.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); V.g = null; }
    const id = key + '-' + n;
    let d;
    try { d = c3[id] || (c3[id] = await (await fetch('det/' + id + '.json')).json()); } catch (e) { return; }
    const w = document.getElementById('fdet'); if (!w || w.hidden || w._x.n !== n) return;
    const g = new THREE.Group(), q = d.q;
    for (const p of d.partes) {
      const v = dec(p.v, Int16Array), pos = new Float32Array(v.length);
      for (let i = 0; i < v.length; i++) pos[i] = v[i] / q;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setIndex(new THREE.BufferAttribute(dec(p.i, p.w === 2 ? Uint16Array : Uint32Array), 1));
      geo.computeVertexNormals();
      const ex = p.cat === 'existente', lam = p.cat === 'lamina' || p.cat === 'vidrio' || p.cat === 'agua';
      const col = new THREE.Color(`rgb(${p.col[0]},${p.col[1]},${p.col[2]})`);
      if (!ex) col.lerp(new THREE.Color(0xffffff), 0.3);
      const m = new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide, transparent: ex || lam || p.op < 1, opacity: ex ? 0.35 : lam ? 0.75 : Math.max(0.4, p.op), depthWrite: !(ex || lam) });
      g.add(new THREE.Mesh(geo, m));
      if (p.e) {
        const e = dec(p.e, Int16Array);
        if (e.length) {
          const ep = new Float32Array(e.length); for (let i = 0; i < e.length; i++) ep[i] = e[i] / q;
          const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
          g.add(new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: ex ? 0xb5b5b5 : 0x222226, transparent: true, opacity: ex ? 0.5 : 0.55 })));
        }
      }
    }
    // caja del recorte, en rojo punteado
    const h = d.h, bg = new THREE.BoxGeometry(2 * h[0], 2 * h[1], 2 * h[2]);
    const bl = new THREE.LineSegments(new THREE.EdgesGeometry(bg), new THREE.LineDashedMaterial({ color: 0xff3434, dashSize: 0.04 * Math.max(...h), gapSize: 0.03 * Math.max(...h) }));
    bl.computeLineDistances(); g.add(bl);
    V.g = g; V.S.add(g); V.caja = new THREE.Box3(new THREE.Vector3(-h[0], -h[1], -h[2]), new THREE.Vector3(h[0], h[1], h[2]));
    encaje();
  }
  function encaje() {
    if (!V || !V.g) return;
    const cv = V.R.domElement, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    let L = 1e9, Rr = -1e9, Tp = -1e9, Bt = 1e9;
    for (let i = 0; i < 8; i++) {
      const c = V.caja.clone().applyMatrix4(new THREE.Matrix4().makeRotationZ(i / 8 * Math.PI * 2));
      ART3D.encuadrar(V.C, V.R, V.g, w, h, 1.05, undefined, undefined, c);
      L = Math.min(L, V.C.left); Rr = Math.max(Rr, V.C.right); Tp = Math.max(Tp, V.C.top); Bt = Math.min(Bt, V.C.bottom);
    }
    const cx = (L + Rr) / 2, cy = (Tp + Bt) / 2; let hw = (Rr - L) / 2, hh = (Tp - Bt) / 2;
    if (hw / hh > w / h) hh = hw * h / w; else hw = hh * w / h;
    V.C.left = cx - hw; V.C.right = cx + hw; V.C.top = cy + hh; V.C.bottom = cy - hh; V.C.updateProjectionMatrix();
  }
  return { preparar, cuadro, limpiar, cerrar, abierto: () => { const w = document.getElementById('fdet'); return w && !w.hidden; } };
})();
