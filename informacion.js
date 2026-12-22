/* Información de Higueras · «Mapa de una casa burguesa»: lámina interactiva */
window.PaginaInfo = (() => {
  const D = window.INFO, RED = '#ff3434';
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = s => document.querySelector(s);
  const MAT = {}; D.materiales.forEach(m => MAT[m.k] = m);
  const ESC_IDX = {}; D.escenas.forEach((e, i) => ESC_IDX[e.key] = i);
  // primera escena en que aparece cada material
  const PRIMERA = {};
  D.escenas.forEach((e, i) => (D.mat_escena[e.key] || []).forEach(m => { if (!(m in PRIMERA)) PRIMERA[m] = i; }));
  let mapa = null, estado = 5, iniciado = false;

  /* ---------------- ventanas flotantes (escena, fichas, mediciones) ---------------- */
  let zTop = 30;
  function ventana(cls, html, pos) {
    const w = document.createElement('div');
    w.className = 'iv ' + cls; w.style.zIndex = ++zTop;
    w.innerHTML = `<div class="iv-grip" title="Arrastra para mover"></div><button class="iv-x" type="button" aria-label="Cerrar">×</button>${html}`;
    document.getElementById('v-info').appendChild(w);
    const r = w.getBoundingClientRect();
    const x = pos ? pos[0] : (innerWidth - r.width) / 2, y = pos ? pos[1] : Math.max(20, (innerHeight - r.height) / 2);
    w.style.left = Math.max(6, Math.min(innerWidth - r.width - 6, x)) + 'px'; w.style.top = Math.max(6, Math.min(innerHeight - 60, y)) + 'px';
    w.querySelector('.iv-x').onclick = () => { w.dispatchEvent(new Event('cerrar')); w.remove(); };
    w.addEventListener('pointerdown', () => { w.style.zIndex = ++zTop; });
    let d = null;
    w.addEventListener('pointerdown', e => {
      if (e.target.closest('button,a,canvas,.iv-scroll li')) return;
      if (e.pointerType !== 'mouse' && !e.target.closest('.iv-grip')) return;
      const b = w.getBoundingClientRect(); d = { x: e.clientX - b.left, y: e.clientY - b.top }; w.setPointerCapture(e.pointerId); w.classList.add('mov');
    });
    w.addEventListener('pointermove', e => { if (!d) return; w.style.left = Math.min(innerWidth - 60, Math.max(-w.offsetWidth + 60, e.clientX - d.x)) + 'px'; w.style.top = Math.min(innerHeight - 40, Math.max(0, e.clientY - d.y)) + 'px'; });
    const fin = () => { d = null; w.classList.remove('mov'); }; w.addEventListener('pointerup', fin); w.addEventListener('pointercancel', fin);
    return w;
  }
  function cerrarTodas(cls) { document.querySelectorAll('#v-info .iv' + (cls ? '.' + cls : '')).forEach(w => { w.dispatchEvent(new Event('cerrar')); w.remove(); }); }

  /* ---------------- fichas ---------------- */
  const CAMPOS = [['Fabricante', 'Fabricante'], ['Año', 'Año'], ['País de fabricacion', 'País de fabricación'], ['Materia prima', 'Materia prima'], ['Origen de la materia prima', 'Origen'], ['Transformaciones', 'Transformaciones'], ['Distribuidor', 'Distribuidor'], ['Precio', 'Precio'], ['Dimensiones', 'Dimensiones'], ['Vida util', 'Vida útil']];
  const precio = v => /^\d+(\.\d+)?$/.test(v) ? (+v).toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' €' : v;
  function fichaProducto(bloque, pos) {
    const idx = D.bloque[bloque], f = idx != null ? D.fichas[idx] : null;
    const mats = D.materiales_bloque[bloque] || [];
    const sw = mats.map(m => `<button type="button" class="sw" data-m="${esc(m)}" style="--c:${MAT[m] ? MAT[m].c : '#999'}">${esc(MAT[m] ? MAT[m].n : m)}</button>`).join('');
    const nombre = f ? f.producto : bloque.replace(/^[A-Z]{3}(-\d+)?\s/, '');
    const html = `<p class="iv-cod">${esc(f ? f.estancia + ' · ' + f.pieza : 'Mueble')}</p><h3>${esc(nombre)}</h3>
      ${f ? `<dl>${CAMPOS.filter(([k]) => f[k]).map(([k, n]) => `<dt>${n}</dt><dd>${esc(k === 'Precio' ? precio(f[k]) : f[k])}</dd>`).join('')}</dl>` : '<p class="iv-nota">Sin ficha en la hoja de mobiliario.</p>'}
      ${mats.length ? `<p class="iv-sub">Materiales · pulsa para ver su hilo</p><div class="sws">${sw}</div>` : ''}
      ${f && f.url ? `<p><a href="${esc(f.url)}" target="_blank" rel="noopener">Ver el producto →</a></p>` : ''}`;
    const w = ventana('ficha', html, pos);
    w.querySelectorAll('.sw').forEach(b => b.onclick = () => { resaltarMaterial(b.dataset.m, true); });
    return w;
  }
  function fichaMaterial(m, pos) {
    const mm = MAT[m] || { n: m, c: '#999' };
    const bloques = new Set();
    D.escenas.slice(0, estado + 1).forEach(e => Object.keys(D.muebles[e.key] || {}).forEach(b => { if ((D.materiales_bloque[b] || []).includes(m)) bloques.add(b); }));
    const prim = PRIMERA[m];
    const lista = [...bloques].map(b => { const f = D.bloque[b] != null ? D.fichas[D.bloque[b]] : null; return `<li><button type="button" data-b="${esc(b)}">${esc(f ? f.producto : b.replace(/^[A-Z]{3}(-\d+)?\s/, ''))}</button>${f && f.Fabricante ? `<span>${esc(f.Fabricante)}${f['País de fabricacion'] ? ' · ' + esc(f['País de fabricacion']) : ''}</span>` : ''}</li>`; }).join('');
    const html = `<p class="iv-cod">Material · un hilo</p><h3 style="--c:${mm.c}"><i class="dot"></i>${esc(mm.n)}</h3>
      ${prim != null ? `<p>Llega a la casa en <b>${esc(D.escenas[prim].n)} · ${esc(D.escenas[prim].t)}</b>.</p>` : '<p>Material de la estructura y la obra.</p>'}
      ${lista ? `<p class="iv-sub">Muebles que lo llevan</p><ul class="iv-scroll">${lista}</ul>` : ''}`;
    const w = ventana('ficha', html, pos);
    w.querySelectorAll('[data-b]').forEach(b => b.onclick = e => { const r = w.getBoundingClientRect(); fichaProducto(b.dataset.b, [r.right + 10, r.top]); });
    w.addEventListener('cerrar', () => resaltarMaterial(null));
    return w;
  }
  function fichaMedicion(m, pos) {
    const d = D.mediciones[m]; if (!d) return;
    const html = `<p class="iv-cod">Edificio · Día 0 · ${esc(m)}</p><h3>${esc(d.cifra)}</h3><p class="iv-que">${esc(d.que)}</p>
      <p><b>${esc(d.lugar)}</b>${d.km != null ? ` · ${d.km} km de la obra` : ''}</p>
      <dl>${d.filas.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
      <p class="iv-nota">Mediciones sobre el modelo del edificio; orígenes supuestos para 1967–1975.</p>`;
    return ventana('ficha med', html, pos);
  }

  /* ---------------- mapa Dymaxion ---------------- */
  const BB = [-4, -12, 476, 918]; // x0,y0,x1,y1 de la lámina (marco exterior)
  // en pantalla ancha el mapa se gira 90° y queda en horizontal; en el móvil sigue en vertical
  // vista: centro (cu,cw) en coordenadas de pantalla del mapa (u a la derecha, w hacia abajo) y zoom z
  let girado = null;
  const vista = { cu: 0, cw: 0, z: 1 }; let esc0 = 1, cen = [0, 0];
  const UW = (x, y) => girado ? [y, x] : [x, -y];
  const caja = () => girado ? [BB[1], BB[0], BB[3], BB[2]] : [BB[0], -BB[3], BB[2], -BB[1]];
  function encaje() {
    const box = $('#imap'), W = box.clientWidth, H = box.clientHeight, movil = matchMedia('(max-width:900px)').matches;
    const g = false; if (g !== girado) { girado = g; orientar(); vista.z = 1; }
    const k = caja(), bw = k[2] - k[0], bh = k[3] - k[1];
    const r = box.getBoundingClientRect(), c = $('.icol-b').getBoundingClientRect();
    const aw = movil ? W : c.width, x0 = movil ? 0 : c.left - r.left;
    esc0 = Math.min(aw / bw, (H - (movil ? 10 : 20)) / bh);
    cen = [x0 + aw / 2, H / 2];
    if (vista.z === 1) { vista.cu = (k[0] + k[2]) / 2; vista.cw = (k[1] + k[3]) / 2; }
  }
  function orientar() {
    const svg = $('#imap svg'); if (!svg.firstChild) return;
    svg.querySelector('g.lam').setAttribute('transform', girado ? 'matrix(0 1 1 0 0 0)' : 'scale(1,-1)');
    svg.querySelectorAll('g.etq text').forEach(e => { const [u, w] = UW(+e.dataset.x, +e.dataset.y); e.setAttribute('x', u); e.setAttribute('y', w); });
  }
  // lámina → pantalla
  const sx = (x, y) => cen[0] + (UW(x, y)[0] - vista.cu) * esc0 * vista.z, sy = (x, y) => cen[1] + (UW(x, y)[1] - vista.cw) * esc0 * vista.z;
  function pintarVista() {
    const box = $('#imap'), W = box.clientWidth, H = box.clientHeight, s = esc0 * vista.z;
    $('#imap svg').setAttribute('viewBox', `${vista.cu - cen[0] / s} ${vista.cw - cen[1] / s} ${W / s} ${H / s}`);
    dibujarPuntos();
  }
  function prepMapa(m) {
    const svg = $('#imap svg'), cv = $('#imap canvas');
    const NS = 'http://www.w3.org/2000/svg';
    svg.setAttribute('preserveAspectRatio', 'xMinYMin meet');
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'lam'); svg.appendChild(g);
    const path = P => 'M' + P.map(p => p[0] + ' ' + p[1]).join('L');
    const add = (tag, at, par = g) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); par.appendChild(e); return e; };
    // triangulación Dymaxion (las 20 caras del icosaedro desplegado), recortada al marco
    const defs = add('defs', {}, svg); const cp = add('clipPath', { id: 'imarco' }, defs);
    add('rect', { x: BB[0], y: BB[1], width: BB[2] - BB[0], height: BB[3] - BB[1] }, cp);
    const gt0 = add('g', { 'clip-path': 'url(#imarco)' });
    (m.tri || []).forEach(P => add('path', { d: path(P) + 'Z', class: 'tri', pathLength: 1 }, gt0));
    // hilos
    const gh = add('g', { class: 'hilos' });
    m.hilos.forEach((h, i) => {
      const obra = !['mp', 'fm'].includes(h.e);
      const p = add('path', { d: path(h.p), stroke: h.c, class: 'hilo' + (obra ? ' obra' : ''), 'data-m': h.m, pathLength: 1 }, gh);
      h.el = p; h.obra = obra;
      const hit = add('path', { d: path(h.p), class: 'hit', 'data-m': h.m }, gh); h.hit = hit;
    });
    // puntos
    const gp = add('g', { class: 'pts' });
    m.puntos.filter(p => !p.k.startsWith('z:') && !p.k.startsWith('Sitio')).forEach(p => {
      const c = add('circle', { cx: p.x, cy: p.y, r: Math.max(0.55, Math.min(2.2, p.r || 0.8)), class: 'pt ' + p.k.toLowerCase() }, gp);
      p.el = c;
    });
    // etiquetas fuera de Europa y casa
    const gt = add('g', { class: 'etq' }, svg);
    m.textos.filter(t => /Fuera de Europa|Casa/.test(t.k)).forEach(t => { const e = add('text', { 'data-x': t.x, 'data-y': t.y, class: /Casa/.test(t.k) ? 'casa' : '' }, gt); e.textContent = t.t; });
    // interacción con hilos
    const tip = $('#imap .tip');
    gh.addEventListener('pointermove', e => {
      const mt = e.target.dataset && e.target.dataset.m; if (!mt) return;
      const mm = MAT[mt]; tip.hidden = false; tip.textContent = (mm ? mm.n : mt) + (e.target.classList.contains('hit') && m.hilos.find(h => h.hit === e.target)?.obra ? ' · obra' : '');
      const r = $('#imap').getBoundingClientRect(); tip.style.left = (e.clientX - r.left + 12) + 'px'; tip.style.top = (e.clientY - r.top + 12) + 'px';
      resaltarMaterial(mt);
    });
    gh.addEventListener('pointerleave', () => { tip.hidden = true; if (!fijo) resaltarMaterial(null); });
    gh.addEventListener('click', e => { const mt = e.target.dataset.m; if (!mt) return; const h = m.hilos.find(x => x.hit === e.target); if (h && h.obra) { fichaMedicion(mt === 'Carbón' ? 'Carbón' : mt === 'Petróleo' ? 'Petróleo' : mt === 'Madera' ? 'Madera' : 'Acero', [e.clientX + 14, e.clientY - 60]); return; } resaltarMaterial(mt, true); fichaMaterial(mt, [e.clientX + 14, e.clientY - 80]); });
    mapa = m;
    moverMapa();
    encaje(); orientar(); pintarVista();
    new ResizeObserver(() => { encaje(); pintarVista(); }).observe($('#imap'));
  }
  // arrastrar, rueda, pellizco y botones
  function moverMapa() {
    const box = $('#imap'), P = new Map(); let ini = null, movido = false;
    const lim = () => { vista.z = Math.max(1, Math.min(8, vista.z)); const k = caja(); vista.cu = Math.max(k[0], Math.min(k[2], vista.cu)); vista.cw = Math.max(k[1], Math.min(k[3], vista.cw)); if (vista.z === 1) { vista.cu = (k[0] + k[2]) / 2; vista.cw = (k[1] + k[3]) / 2; } };
    const zoomEn = (f, px, py) => { const s = esc0 * vista.z, lx = vista.cu + (px - cen[0]) / s, ly = vista.cw + (py - cen[1]) / s; vista.z *= f; lim(); const s2 = esc0 * vista.z; vista.cu = lx - (px - cen[0]) / s2; vista.cw = ly - (py - cen[1]) / s2; lim(); pintarVista(); };
    const rel = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    box.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = rel(e); zoomEn(Math.exp(-e.deltaY * 0.0015), x, y); }, { passive: false });
    box.addEventListener('pointerdown', e => { if (e.button) return; if (e.pointerType === 'mouse') e.preventDefault(); P.set(e.pointerId, rel(e)); movido = false; ini = { cu: vista.cu, cw: vista.cw, z: vista.z, p: [...P.values()].map(q => q.slice()) }; });
    box.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId)) return; P.set(e.pointerId, rel(e)); const q = [...P.values()];
      if (q.length === 1 && ini.p.length === 1) {
        const dx = q[0][0] - ini.p[0][0], dy = q[0][1] - ini.p[0][1];
        if (!movido && Math.hypot(dx, dy) < 5) return;
        if (!movido) { movido = true; box.classList.add('arr'); const sel = getSelection(); if (sel) sel.removeAllRanges(); try { box.setPointerCapture(e.pointerId); } catch (_) { } }
        const s = esc0 * vista.z; vista.cu = ini.cu - dx / s; vista.cw = ini.cw - dy / s; lim(); pintarVista();
      } else if (q.length >= 2 && ini.p.length >= 2) {
        movido = true; const d0 = Math.hypot(ini.p[0][0] - ini.p[1][0], ini.p[0][1] - ini.p[1][1]), d1 = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]);
        const f = (ini.z * d1 / d0) / vista.z; zoomEn(f, (q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2);
      }
    });
    const fin = e => { P.delete(e.pointerId); box.classList.remove('arr'); if (P.size) ini = { cu: vista.cu, cw: vista.cw, z: vista.z, p: [...P.values()].map(q => q.slice()) }; };
    box.addEventListener('mousedown', e => e.preventDefault());
    box.addEventListener('pointerup', fin); box.addEventListener('pointercancel', fin);
    box.addEventListener('click', e => { if (movido) { e.stopPropagation(); movido = false; } }, true);
    box.addEventListener('dblclick', e => { const [x, y] = rel(e); zoomEn(2, x, y); });
    document.querySelectorAll('#izoom button').forEach(b => b.addEventListener('click', () => {
      const z = +b.dataset.z; if (!z) { vista.z = 1; lim(); pintarVista(); return; }
      zoomEn(z > 0 ? 1.5 : 1 / 1.5, cen[0], cen[1]);
    }));
  }
  // los continentes y países recorridos como puntos rojos (canvas, misma escala que el svg)
  function dibujarPuntos() {
    if (!mapa) return;
    const box = $('#imap'), cv = $('#imap canvas'), W = box.clientWidth, H = box.clientHeight, dp = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(W * dp) || cv.height !== Math.round(H * dp)) { cv.width = Math.round(W * dp); cv.height = Math.round(H * dp); }
    const s = esc0 * vista.z;
    const c = cv.getContext('2d'); c.setTransform(dp, 0, 0, dp, 0, 0); c.clearRect(0, 0, W, H);
    const r = Math.max(1, s * 0.62), k = s / 10;
    // lámina (x,y)/10 → pantalla, sin girar o girada
    const [ax, ay, bx, by] = girado ? [0, k, k, 0] : [k, 0, 0, -k];
    const ox = cen[0] - vista.cu * s, oy = cen[1] - vista.cw * s;
    c.fillStyle = '#ff343466';
    const T = mapa.tierra; for (let i = 0; i < T.length; i += 2) c.fillRect(ox + ax * T[i] + ay * T[i + 1] - r / 2, oy + bx * T[i] + by * T[i + 1] - r / 2, r, r);
    c.fillStyle = RED; const Rr = mapa.recorridos, r2 = Math.max(1, s * 0.45);
    for (let i = 0; i < Rr.length; i += 2) c.fillRect(ox + ax * Rr[i] + ay * Rr[i + 1] - r2 / 2, oy + bx * Rr[i] + by * Rr[i + 1] - r2 / 2, r2, r2);
  }
  let fijo = null;
  function resaltarMaterial(m, fijar) {
    if (fijar !== undefined) fijo = fijar ? m : null;
    const mm = m || fijo;
    $('#imap').classList.toggle('foco', !!mm);
    if (!mapa) return;
    mapa.hilos.forEach(h => h.el.classList.toggle('on', !!mm && h.m === mm));
    document.querySelectorAll('#ileyenda button').forEach(b => b.classList.toggle('on', b.dataset.m === mm));
  }
  // estado temporal: qué hilos existen hasta la escena i
  function aplicarEstado(i, animar = true) {
    estado = i;
    document.querySelectorAll('#iescenas .esc').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('pas', k < i); });
    document.querySelectorAll('#itiempo button').forEach((b, k) => b.classList.toggle('on', k === i));
    if (!mapa) return;
    mapa.hilos.forEach(h => {
      const p = PRIMERA[h.m];
      const vis = h.obra ? true : (p != null && p <= i);
      const nuevo = !h.obra && p === i;
      h.el.classList.toggle('vis', vis); h.hit.style.display = vis ? '' : 'none';
      h.el.classList.toggle('obra-on', h.obra && i === 0);
      if (vis && nuevo && animar && !quieto) { h.el.classList.remove('dib'); void h.el.getBBox(); h.el.classList.add('dib'); }
      h.el.classList.toggle('nuevo', nuevo);
    });
    mapa.puntos.forEach(p => { if (p.el) p.el.classList.toggle('vis', i > 0 || /madrid/i.test(p.k)); });
    $('#v-info .estado').innerHTML = `<b style="color:${D.escenas[i].color}">${esc(D.escenas[i].n)}</b> · ${esc(D.escenas[i].t)} · ${D.mat_escena[D.escenas[i].key].length} materiales`;
    if (window.DESP3D) DESP3D.escena(i);
  }

  /* ---------------- península ---------------- */
  function prepPeninsula(m) {
    const svg = $('#ipen svg'), NS = 'http://www.w3.org/2000/svg';
    // en la lámina el zoom está girado como el Dymaxion; aquí se endereza con el norte arriba, girando sobre Madrid
    const MAD = [-127.66, 825.54], ANG = 0, ca = Math.cos(ANG * Math.PI / 180), sa = Math.sin(ANG * Math.PI / 180);
    const rot = (x, y) => { const dx = x - MAD[0], dy = y - MAD[1]; return [MAD[0] + dx * ca - dy * sa, MAD[1] + dx * sa + dy * ca]; };
    const B = [-238, 722, -14, 912];
    svg.setAttribute('viewBox', `${B[0]} ${-B[3]} ${B[2] - B[0]} ${B[3] - B[1]}`);
    const g0 = document.createElementNS(NS, 'g'); g0.setAttribute('transform', 'scale(1,-1)'); svg.appendChild(g0);
    const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `rotate(${ANG} ${MAD[0]} ${MAD[1]})`); g0.appendChild(g);
    const add = (tag, at, par = g) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); par.appendChild(e); return e; };
    const path = P => 'M' + P.map(p => p[0] + ' ' + p[1]).join('L');
    // trama de puntos
    let d = ''; const Z = m.zoom_pts; for (let i = 0; i < Z.length; i += 2) d += `M${Z[i] / 10} ${Z[i + 1] / 10}h.45`;
    add('path', { d, class: 'zpts' });
    m.zoom.filter(z => z.t !== 'ruta').forEach(z => add('path', { d: path(z.p), class: 'z ' + (z.t.startsWith('Anillos') ? 'ani' : z.t.startsWith('Borde') ? 'bor' : 'cos') }));
    const gr = add('g', { class: 'rutas' });
    const NOMBRE = { 'Árido': 'Árido', 'Cemento': 'Cemento', 'Yeso': 'Yeso', 'Teja': 'Teja', 'Ladrillo': 'Ladrillo', 'Acero': 'Acero', 'Vidrio': 'Vidrio', 'Madera': 'Madera', 'Petróleo': 'Petróleo', 'Carbón': 'Carbón' };
    m.zoom.filter(z => z.t === 'ruta').forEach(z => { add('path', { d: path(z.p), stroke: z.c, class: 'ruta ' + (z.modo || '').toLowerCase(), 'data-m': NOMBRE[z.m] || z.m }, gr); add('path', { d: path(z.p), class: 'hit', 'data-m': NOMBRE[z.m] || z.m }, gr); });
    m.puntos.filter(p => p.k.startsWith('z:')).forEach(p => add('circle', { cx: p.x, cy: p.y, r: Math.max(0.6, Math.min(1.6, p.r || 1)), class: 'zp' }));
    const gt = add('g', { class: 'zetq', transform: 'scale(1,-1)' }, svg);
    m.textos.filter(t => /Anillos|Llegadas|ZOOM - Puntos/.test(t.k)).forEach(t => { const [u, v] = rot(t.x, t.y); const e = add('text', { x: u, y: -v, class: /Llegadas/.test(t.k) ? 'lleg' : /Anillos/.test(t.k) ? 'ani' : '' }, gt); e.textContent = t.t; });
    const col = {}; m.zoom.filter(z => z.t === 'ruta').forEach(z => col[z.m] = z.c);
    const lst = document.getElementById('ipen-l');
    lst.innerHTML = Object.entries(D.mediciones).map(([k, v]) => `<li><button type="button" data-m="${esc(k)}" style="--c:${col[k] || '#999'}"><b>${esc(k)}</b> ${esc(v.lugar.split(' · ')[0])}${v.km != null ? ' · ' + v.km + ' km' : ''}<span>${esc(v.cifra)}</span></button></li>`).join('');
    lst.addEventListener('pointerover', e => { const b = e.target.closest('button'); const k = b && b.dataset.m; svg.querySelectorAll('.ruta').forEach(r => r.classList.toggle('on', !!k && r.dataset.m === k)); svg.classList.toggle('foco', !!k); });
    lst.addEventListener('pointerleave', () => svg.classList.remove('foco'));
    lst.addEventListener('click', e => { const b = e.target.closest('button'); if (b) fichaMedicion(b.dataset.m, [e.clientX - 340, e.clientY - 40]); });
    const pick = e => e.target.dataset && e.target.dataset.m;
    svg.addEventListener('pointermove', e => { const k = pick(e); svg.querySelectorAll('.ruta').forEach(r => r.classList.toggle('on', !!k && r.dataset.m === k)); svg.classList.toggle('foco', !!k); });
    svg.addEventListener('pointerleave', () => { svg.classList.remove('foco'); });
    svg.addEventListener('click', e => { const k = pick(e); if (k) fichaMedicion(k, [e.clientX - 330, e.clientY + 12]); });
  }

  /* ---------------- escenas ---------------- */
  function prepEscenas() {
    $('#iescenas').innerHTML = D.escenas.map((e, i) => `<button type="button" class="esc" style="--ec:${e.color}" data-i="${i}">
      <img src="info/${e.key}.webp" alt="" loading="lazy"><span class="et"><b>${e.key}</b> ${esc(e.n)} · <i>${esc(e.t)}</i></span></button>`).join('');
    $('#itiempo').innerHTML = D.escenas.map((e, i) => `<button type="button" data-i="${i}" style="--ec:${e.color}">${esc(e.n)}</button>`).join('');
    document.querySelectorAll('#iescenas .esc').forEach(b => {
      b.addEventListener('pointerenter', () => aplicarEstado(+b.dataset.i));
      b.addEventListener('click', () => abrirEscena(+b.dataset.i));
    });
    document.querySelectorAll('#itiempo button').forEach(b => b.onclick = () => aplicarEstado(+b.dataset.i));
  }
  function abrirEscena(i) {
    aplicarEstado(i);
    cerrarTodas('escena');
    const e = D.escenas[i], prev = i ? D.escenas[i - 1].key : null;
    const nuevos = Object.entries(D.muebles[e.key] || {}).filter(([b, n]) => n > ((prev && D.muebles[prev][b]) || 0));
    const nuevosObj = Object.entries(D.objetos[e.key] || {}).filter(([b, n]) => n > ((prev && D.objetos[prev][b]) || 0) && !/peldaño|asa |herraje|base|cabeza|visera|lienzo|repisa|zócalo|cinta|rueda|pie /i.test(b));
    const grupos = {};
    nuevos.forEach(([b, n]) => { const f = D.bloque[b] != null ? D.fichas[D.bloque[b]] : null, nom = f ? f.producto : b.replace(/^[A-Z]{3}(-\d+)?\s/, ''); (grupos[nom] = grupos[nom] || { b, n: 0 }).n += n; });
    const lista = Object.entries(grupos).map(([nom, g]) => `<li><button type="button" data-b="${esc(g.b)}">${esc(nom)}${g.n > 1 ? ' ×' + g.n : ''}</button></li>`).join('');
    const html = `<div class="ev-3d"><canvas aria-label="La vivienda de la escena en 3D: los objetos van entrando; arrastra para girar"></canvas><p class="ev-est">Cargando la vivienda…</p><button type="button" class="ev-rep">↻ Repetir</button></div>
      <div class="ev-txt"><p class="iv-cod" style="color:${e.color}">${e.key} · ${esc(e.n)} · ${esc(e.planta)}</p><h3>${esc(e.t)}</h3><p>${esc(e.texto)}</p>
      ${lista ? `<p class="iv-sub">Entra en esta escena · pulsa para ver su ficha</p><ul class="iv-scroll">${lista}</ul>` : ''}
      ${nuevosObj.length ? `<p class="iv-sub">Y además</p><p class="iv-obj">${nuevosObj.map(([b, n]) => esc(b.toLowerCase()) + (n > 1 ? ' ×' + n : '')).join(' · ')}</p>` : ''}</div>`;
    const w = ventana('escena', html);
    w.style.setProperty('--ec', e.color);
    w.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const r = w.getBoundingClientRect(); fichaProducto(b.dataset.b, [Math.min(innerWidth - 340, r.right + 10), r.top + 40]); });
    const vis = window.ESC3D.abrir(w.querySelector('canvas'), e.key, w.querySelector('.ev-est'), (bloque, nombre, x, y) => {
      if (bloque) fichaProducto(bloque, [x + 14, y - 60]); else { const t = w.querySelector('.ev-est'); t.hidden = false; t.textContent = nombre; clearTimeout(t._t); t._t = setTimeout(() => t.hidden = true, 1800); }
    }, i ? D.escenas[i - 1].key : null);
    w.querySelector('.ev-rep').onclick = () => vis && vis.repetir();
    w.addEventListener('cerrar', () => vis && vis.cerrar());
  }

  /* ---------------- columna derecha ---------------- */
  function prepDerecha() {
    $('#itexto').textContent = D.texto;
    $('#icifras').innerHTML = D.cifras.map(([v, u]) => `<li><b>${esc(v)}</b>${esc(u)}</li>`).join('');
    $('#ileyenda').innerHTML = D.materiales.map(m => `<button type="button" data-m="${esc(m.k)}" style="--c:${m.c}">${esc(m.n)}</button>`).join('');
    document.querySelectorAll('#ileyenda button').forEach(b => {
      b.addEventListener('pointerenter', () => resaltarMaterial(b.dataset.m));
      b.addEventListener('pointerleave', () => resaltarMaterial(null));
      b.onclick = e => { resaltarMaterial(b.dataset.m, true); fichaMaterial(b.dataset.m, [e.clientX - 320, e.clientY - 60]); };
    });
    $('#ikoe-t').textContent = D.koe;
    document.querySelectorAll('#itabs button').forEach(b => b.onclick = () => {
      document.querySelectorAll('#itabs button').forEach(x => x.classList.toggle('on', x === b));
      const ed = b.dataset.t === 'edificio';
      $('#ipen').hidden = ed; $('#ides').hidden = !ed;
      if (ed && window.DESP3D) DESP3D.abrir($('#ides canvas'), $('#ides .tip'), estado);
      if (!ed && window.DESP3D) DESP3D.pausa();
    });
  }
  function prepKoe(m) {
    const svg = $('#ikoe svg'), NS = 'http://www.w3.org/2000/svg';
    svg.setAttribute('viewBox', '-1 -171 42 30');
    const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', 'scale(1,-1)'); svg.appendChild(g);
    m.diagrama.forEach((P, k) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M' + P.map(q => q[0] + ' ' + q[1]).join('L')); p.style.setProperty('--k', k); g.appendChild(p); });
    const gt = document.createElementNS(NS, 'g'); gt.setAttribute('transform', 'scale(1,-1)'); svg.appendChild(gt);
    m.textos.filter(t => /DIAGRAMA/.test(t.k)).forEach(t => { const e = document.createElementNS(NS, 'text'); e.setAttribute('x', t.x); e.setAttribute('y', -t.y); e.textContent = t.t; gt.appendChild(e); });
  }

  async function entrar() {
    if (!iniciado) {
      iniciado = true;
      prepEscenas(); prepDerecha();
      try {
        const m = await (await fetch('info/mapa.json')).json();
        prepMapa(m); prepPeninsula(m); prepKoe(m);
        aplicarEstado(5, false);
      } catch (e) { $('#v-info .estado').textContent = 'No se ha podido cargar el mapa.'; }
    }
  }
  function salir() { cerrarTodas(); if (window.DESP3D) DESP3D.pausa(); }
  return { entrar, salir };
})();
