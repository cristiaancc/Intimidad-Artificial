/* Higueras 2.0: el cubo de la maqueta (15 × 15 × 15 cm, con QR en cinco caras) gira, se detiene en la
   isometría de la lámina (−1, 1, −1) y se deshace en píxeles que revelan el render. Después queda la lámina
   viva: marco de terminal, escenas que resaltan su artefacto, zoom profundo y rayos X opcional. */
window.PaginaAxo = (() => {
  const SEC = () => document.getElementById('v-axo');
  const $ = s => SEC().querySelector(s);
  const $$ = s => [...SEC().querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dec = (b, T) => { const t = atob(b), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return new T(u.buffer); };
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const IW = 10790, IH = 8342, BASEW = 2400;          // recorte del recuadro det[00] de la lámina (px a 300 ppp)
  const ORIGEN = [1545.4885, 477.11, 0];

  /* ---------- textos de la lámina ---------- */
  const CAB = [
    "> blender --background IA_MODELO_INTEGRAL.blend --python motor_higueras.py --render AXO_RENDER_A0",
    "  motor_higueras v5.0 · escena 'HIGUERAS_2.0' · 8 escenas · 7 especies · 6 parámetros",
    "  render 14043 × 9933 · 300 ppp · cámara paralela (−1, 1, −1) · "
  ];
  const ESC = [   // códigos de la web; datos de la lámina
    ['P01', 'RESCOLDO', '×H02 · afin 0.74', 'z=+27.07 · d=54.6 m', 'C 40→22 °C · R 41 dB', .74],
    ['P02a', 'PLAÑIDERAS', '×H03 · afin 0.68', 'z=+27.47 · borde', '3 circuitos · ∩ = ∅', .68],
    ['P03', 'SAVIA', '×H02 · afin 0.81', 'd=23.6 m', 'A 14 m³ · U 564', .81],
    ['P04', 'LO VELLO', '×H06 · afin 0.70', 'patio · d=27.9 m', 'U 0 · M 99', .70],
    ['P05', 'ADRA', '×H07 · afin 0.72', 'extremo · P2–P6', 'M 20 años · G 5.0', .72],
    ['P06', 'HILIO', '×H04 · afin 0.66', 'cubierta · maniobra', 'G 0.4 · aire', .66],
    ['P07', 'ESTANCIERA', '×H05 · afin 0.77', 'z=+33.87…+46.67', 'U 120 · R 45 dB', .77],
    ['P08', 'DIÁSPORA', '×H08 · afin 0.69', 'z=+46.67 · cubierta', 'G 7.9 → pilares', .69]
  ];
  const DER = [
    ['>>> modelo.info()', ['IA_MODELO_INTEGRAL.3dm', '394,07 MB · 26.548 objetos', 'base: HIGUERAS 2.0 (62 MB)', 'capas 00–08 · 12 retiradas · 99', 'cubierta inclinada → 12 (83)', 'forjados P1–P8 + bajo cubierta', '+21.07 … +46.67 · 3,20 m']],
    ['>>> estructura.check()', ['53 montantes con receptor', '  32 en forjados · 21 en CALLE', '13 redes registradas', 'dobles alturas: viga HEB 200', 'hueco E3 abierto en +46.67', 'Adra: giro +41.005° · +37.39 m', 'Estanciera: giro 180°']],
    ['>>> camara.get()', ['paralela · isométrica SE', 'dir (−1, 1, −1)', 'pos (1740.69, 271.31, 225.62)', 'frustum ±84 × ±57.505', 'cerca 1 · lejos 800', 'solape de siluetas 0.938']],
    ['>>> especies.habbo()', ['H02 sala lineal ······ x2', 'H03 cuba dieléctrica · x1', 'H04 torre de datos ··· x1', 'H05 cabina exoestr. ·· x1', 'H06 central térmica ·· x1', 'H07 banco baterías ··· x1', 'H08 nodo de red ······ x1']]
  ];
  const PAR = [['PARAM_C', '#FA290A', 'CALOR', 'retorno H02 reutilizado'], ['PARAM_R', '#555555', 'RUIDO', 'descanso ≤ 41 dB'], ['PARAM_G', '#FF9E1A', 'APOYO', 'máx 7.9 kN/m² → pilares'],
    ['PARAM_A', '#409EFF', 'AGUA', '43.9 m³/año · 0 cruces'], ['PARAM_U', '#6BDB38', 'USO', '772 personas'], ['PARAM_M', '#E0218A', 'MATERIA', 'media 38 años']];
  const CIERRE = [">>> motor.render('HIGUERAS_2.0')  # 8 escenas · 0 descartes pendientes", "    colocar() → 8/8 · admitir() → 8/8 · mostrar() → 8/8 · reparto(80, 20) → aplazado"];
  const REDES = [
    ['red_calor', 'Intercambio térmico y calor recuperado', '#e65d1c', -.9],
    ['red_agua', 'Agua fría, ACS y retorno', '#3f56c8', 1],
    ['red_agua_gris', 'Pluviales, grises, saneamiento, tratamiento y riego', '#22918b', 1.1],
    ['red_aire', 'Ventilación, extracción y disipación', '#a07d74', -.6],
    ['red_energia', 'Energía, datos, sensores y control', '#9aa82a', 1.6]
  ];

  let ini = false, activo = false, Z = null, CUBO = null, TES = null, BASE = null;
  let W = 1, H = 1, M = { x: 0, y: 0, w: 1, h: 1 }, movil = false;
  const v = { s: 1, tx: 0, ty: 0, s0: 1 };
  let introId = 0, enIntro = false, foco = null, fijo = null;

  /* ---------- montaje del DOM ---------- */
  function montarDOM() {
    const izq = $('.h2izq');
    izq.innerHTML = `<h4 class="fan oc">&gt;&gt;&gt; higueras.escenas()</h4><p class="com oc"># 8 de 8 · hide_render = False</p>` +
      ESC.map(e => `<button type="button" class="esc oc" data-k="${e[0]}"><span class="ok">✓</span><b>${esc(e[0].replace('a', ''))} ${esc(e[1])}</b><span>${esc(e[2])}</span><span class="dim">${esc(e[3])} · ${esc(e[4])}</span><span class="bar"><i data-w="${e[5]}"></i><u></u></span></button>`).join('') +
      `<p class="pie oc">│ UMBRAL 0.62<br>media 0.73 · mín 0.66 (HILIO)<br>máx 0.81 (SAVIA)</p>`;
    $('.h2der').innerHTML = DER.map(([t, ls]) => `<h4 class="fan oc">${esc(t)}</h4><div class="com">${ls.map(l => `<div class="oc">${esc(l)}</div>`).join('')}</div>`).join('') +
      `<span class="verif oc"><b class="fan">VERIFICADO</b>8/8 ✓ · 0 errores · exit 0<br><span style="opacity:.85">sha1(HIGUERAS_2.0) = 9f3a1c07e2</span></span>`;
    $('.h2bajo').innerHTML = `<h4 class="fan oc" style="margin:0 .4em 0 0;font:700 1.2em var(--mono);color:var(--r);align-self:center">&gt;&gt;&gt; motor.balance()</h4>` +
      PAR.map(p => `<span class="par oc"><em style="background:${p[1]}">${p[0]}</em><span><b>${p[2]}</b><span style="color:${p[1] === '#555555' ? '#000' : p[1]}">${esc(p[3])}</span></span></span>`).join('');
    $('.h2cierre').innerHTML = `<div class="oc c1">${esc(CIERRE[0])}</div><div class="oc c2"><b class="fan">Process finished with exit code 0</b><span># nada que corregir: cada escena está donde quiere estar</span></div>`;
    $$('.esc').forEach(b => {
      b.onmouseenter = b.onfocus = () => resaltar(b.dataset.k);
      b.onmouseleave = b.onblur = () => resaltar(fijo);
      b.onclick = () => irArtefacto(b.dataset.k);
    });
    // vista de la lámina
    const vis = $('.esc-vista'); vis.style.width = IW + 'px'; vis.style.height = IH + 'px';
    vis.innerHTML = `<img class="base" alt="" src="h2/base.webp" width="${IW}" height="${IH}" style="width:${IW}px;height:${IH}px;left:0;top:0">
      <svg viewBox="0 0 ${IW} ${IH}" width="${IW}" height="${IH}"><path class="velo" d="" style="display:none"/><path class="borde" d=""/></svg>`;
    BASE = vis.querySelector('img.base');
  }
  function irArtefacto(k) { try { sessionStorage.setItem('abrirArtefacto', k); } catch (e) {} location.hash = '#artefactos'; }

  /* ---------- maquetación ---------- */
  function maquetar() {
    const sec = SEC(); W = sec.clientWidth || innerWidth; H = sec.clientHeight || innerHeight; movil = W < 760;
    const fs = parseFloat(getComputedStyle(sec).fontSize) || 12;
    const term = $('.h2term'), izq = $('.h2izq'), der = $('.h2der'), bajo = $('.h2bajo'), cie = $('.h2cierre');
    let x0, x1, y0, y1;
    if (!movil) {
      const lw = izq.offsetWidth, rw = der.offsetWidth, top = 14 + fs * 1.38 * 3 + 10, lh = fs * 1.38;
      x0 = 30 + lw + 54; x1 = W - 30 - rw - 34; y0 = top + fs * 3.6; y1 = H - (54 + lh * 2.4 + 10 + lh * 2.6) - 30;
    } else {
      x0 = 12; x1 = W - 12; y0 = 10 + 9.5 * 1.38 * 5 + 40; y1 = H - 120;
    }
    const aw = x1 - x0, ah = y1 - y0, asp = IW / IH;
    let w = aw, h = aw / asp; if (h > ah) { h = ah; w = h * asp; }
    M = { x: Math.round(x0 + (aw - w) / 2), y: Math.round(y0 + (movil ? 0 : 0)), w: Math.round(w), h: Math.round(h) };
    const mc = $('.marco'); Object.assign(mc.style, { left: M.x + 'px', top: M.y + 'px', width: M.w + 'px', height: M.h + 'px' });
    if (!movil) {
      const ct = M.y - fs * 2.4, lh = fs * 1.38, pb = 54 + lh * 2.4 + 10;
      Object.assign(izq.style, { top: ct + 'px', bottom: pb + 'px', height: '' });
      Object.assign(der.style, { top: ct + 'px', bottom: pb + 'px' });
      Object.assign(bajo.style, { left: '44px', right: '44px', bottom: '54px', top: '', maxWidth: '' });
      Object.assign(cie.style, { left: (M.x - 8) + 'px', width: (M.w + 16) + 'px', right: '', top: (M.y + M.h + 28) + 'px', bottom: '' });
      bajo.classList.toggle('corto', W < 1380);
    } else {
      Object.assign(izq.style, { top: (M.y + M.h + 22) + 'px', bottom: '58px', height: '' });
      Object.assign(bajo.style, { left: '12px', right: '12px', bottom: '', top: (M.y + M.h + 116) + 'px', maxWidth: '' });
    }
    // reglas: x00…x08 y y00…y06 como en la lámina (paso mayor 1180 px de la lámina, 4 menores)
    const ppx = M.w / IW, paso = 1180 * ppx;
    const rx = $('.regla.x'), ry = $('.regla.y');
    rx.style.setProperty('--tick', (paso / 4) + 'px'); ry.style.setProperty('--tickY', (paso / 4) + 'px');
    rx.innerHTML = Array.from({ length: 9 }, (_, i) => `<s style="left:${8 + i * paso + 3}px;top:6px">x0${i}</s>`).join('');
    ry.innerHTML = Array.from({ length: 7 }, (_, i) => `<s style="top:${8 + i * paso + 2}px;right:16px">y0${i}</s>`).join('');
    // encuadre de la imagen
    v.s0 = Math.min(M.w / IW, M.h / IH);
    encajar(true);
  }
  function encajar(ya) { meta.s = v.s0; meta.tx = (M.w - IW * v.s0) / 2; meta.ty = (M.h - IH * v.s0) / 2; if (ya) { Object.assign(v, { s: meta.s, tx: meta.tx, ty: meta.ty }); aplicarVista(); } else animarVista(); }
  const meta = { s: 1, tx: 0, ty: 0 };

  /* ---------- vista con zoom y teselas ---------- */
  const teselas = new Map();
  function aplicarVista() {
    $('.esc-vista').style.transform = `translate(${v.tx}px,${v.ty}px) scale(${v.s})`;
    pedirTeselas(); if (rx.on) rx.sucio = true;
  }
  let animV = 0;
  function animarVista() {
    cancelAnimationFrame(animV);
    const paso = () => {
      const a = .22; v.s += (meta.s - v.s) * a; v.tx += (meta.tx - v.tx) * a; v.ty += (meta.ty - v.ty) * a;
      const fin = Math.abs(meta.s - v.s) / meta.s < 1e-3 && Math.abs(meta.tx - v.tx) < .5 && Math.abs(meta.ty - v.ty) < .5;
      if (fin) Object.assign(v, meta);
      aplicarVista(); if (!fin && activo) animV = requestAnimationFrame(paso);
    };
    if (quieto) { Object.assign(v, meta); aplicarVista(); } else animV = requestAnimationFrame(paso);
  }
  let tesP = 0;
  function pedirTeselas() {
    if (tesP || !TES) return;
    tesP = requestAnimationFrame(() => {
      tesP = 0;
      const pr = Math.min(devicePixelRatio || 1, 2), s = v.s * pr;
      if (s < BASEW / IW * 1.15) return;
      const lv = s > .52 ? 0 : 1, T = lv ? 1024 : 512;
      const X0 = -v.tx / v.s, Y0 = -v.ty / v.s, X1 = (M.w - v.tx) / v.s, Y1 = (M.h - v.ty) / v.s;
      for (const [i, j] of TES[lv]) {
        if ((i + 1) * T < X0 || i * T > X1 || (j + 1) * T < Y0 || j * T > Y1) continue;
        const k = lv + '_' + i + '_' + j; if (teselas.has(k)) continue;
        const im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = `h2/t${k}.webp`;
        Object.assign(im.style, { left: i * T + 'px', top: j * T + 'px', width: (Math.min(T, IW - i * T) + .6) + 'px', zIndex: lv ? 1 : 2 });
        $('.esc-vista').insertBefore(im, $('.esc-vista svg')); teselas.set(k, im);
      }
    });
  }
  function zoomEn(f, cx, cy) {
    const s1 = Math.max(v.s0, Math.min(1.6, meta.s * f));
    const X = (cx - meta.tx) / meta.s, Y = (cy - meta.ty) / meta.s;
    meta.s = s1; meta.tx = cx - X * s1; meta.ty = cy - Y * s1; limitar(); animarVista();
  }
  function limitar() {
    const w = IW * meta.s, h = IH * meta.s;
    meta.tx = w <= M.w ? (M.w - w) / 2 : Math.min(0, Math.max(M.w - w, meta.tx));
    meta.ty = h <= M.h ? (M.h - h) / 2 : Math.min(0, Math.max(M.h - h, meta.ty));
  }

  /* ---------- resaltar artefactos ---------- */
  const caminos = {};
  let hitCtx = null;
  function resaltar(k) {
    foco = k || null;
    const velo = $('.velo'), borde = $('.borde');
    if (!foco || !Z || !Z.arts[foco]) { velo.style.display = 'none'; borde.setAttribute('d', ''); }
    else { velo.setAttribute('d', `M0 0H${IW}V${IH}H0Z` + Z.arts[foco].d); velo.style.display = ''; borde.setAttribute('d', Z.arts[foco].d); }
    $$('.esc').forEach(b => b.classList.toggle('on', b.dataset.k === foco));
  }
  function artEn(X, Y) {
    if (!Z) return null;
    if (!hitCtx) hitCtx = document.createElement('canvas').getContext('2d');
    const orden = Object.entries(Z.arts).sort((a, b) => a[1].area - b[1].area);
    for (const [k, a] of orden) {
      const b = a.box; if (X < b[0] || X > b[2] || Y < b[1] || Y > b[3]) continue;
      const p = caminos[k] || (caminos[k] = new Path2D(a.d));
      if (hitCtx.isPointInPath(p, X, Y)) return k;
    }
    return null;
  }
  function etiqueta(k, x, y) {
    const e = $('.etq');
    if (!k) { e.style.display = 'none'; return; }
    const d = ESC.find(r => r[0] === k), a = (window.ARTEFACTOS || []).find(a => a.key === k);
    e.innerHTML = `<b>${esc(k.replace('a', ''))}</b> ${esc(a ? a.nombre : d[1])} · ${esc(d[2])}<a href="#artefactos" data-k="${k}">ver →</a>`;
    e.querySelector('a').onclick = ev => { ev.preventDefault(); irArtefacto(k); };
    e.style.display = 'block';
    const ew = e.offsetWidth, eh = e.offsetHeight;
    e.style.left = Math.min(x, M.w - ew - 20) + 'px'; e.style.top = Math.min(y, M.h - eh - 20) + 'px';
  }

  /* ---------- interacción en la lámina ---------- */
  function eventos() {
    const caja = $('.caja'), ptrs = new Map(); let arr = null, pinza = null, mov = 0;
    const loc = e => { const r = caja.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    caja.addEventListener('pointerdown', e => {
      if (e.target.closest('button,a')) return;
      caja.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, loc(e)); mov = 0;
      if (ptrs.size === 1) { const [x, y] = loc(e); arr = { x, y, tx: meta.tx, ty: meta.ty }; }
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinza = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: meta.s, X: ((a[0] + b[0]) / 2 - meta.tx) / meta.s, Y: ((a[1] + b[1]) / 2 - meta.ty) / meta.s }; arr = null; }
    });
    caja.addEventListener('pointermove', e => {
      const [x, y] = loc(e);
      if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [x, y]);
      if (pinza && ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        meta.s = Math.max(v.s0, Math.min(1.6, pinza.s * d / Math.max(10, pinza.d)));
        meta.tx = (a[0] + b[0]) / 2 - pinza.X * meta.s; meta.ty = (a[1] + b[1]) / 2 - pinza.Y * meta.s;
        limitar(); Object.assign(v, meta); aplicarVista(); mov = 99; return;
      }
      if (arr) {
        const dx = x - arr.x, dy = y - arr.y; mov = Math.max(mov, Math.abs(dx) + Math.abs(dy));
        if (mov > 4) { caja.classList.add('arr'); meta.tx = arr.tx + dx; meta.ty = arr.ty + dy; limitar(); Object.assign(v, meta); aplicarVista(); }
        return;
      }
      if (e.pointerType === 'mouse' && !enIntro) {
        const k = artEn((x - v.tx) / v.s, (y - v.ty) / v.s);
        if (k !== foco) resaltar(k || fijo);
        etiqueta(k, x, y); caja.style.cursor = k ? 'var(--cp)' : '';
      }
    });
    const fin = e => {
      const [x, y] = loc(e);
      if (arr && mov <= 4 && e.type === 'pointerup' && !enIntro) {
        const k = artEn((x - v.tx) / v.s, (y - v.ty) / v.s);
        if (e.pointerType === 'mouse') { if (k) irArtefacto(k); }
        else { fijo = k; resaltar(k); etiqueta(k, x, y); }
      }
      ptrs.delete(e.pointerId); if (ptrs.size < 2) pinza = null; if (!ptrs.size) { arr = null; caja.classList.remove('arr'); }
    };
    caja.addEventListener('pointerup', fin); caja.addEventListener('pointercancel', fin);
    caja.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !arr) { resaltar(fijo); etiqueta(null); } });
    caja.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = loc(e); zoomEn(Math.exp(-Math.max(-1, Math.min(1, e.deltaY * .0016))), x, y); }, { passive: false });
    caja.addEventListener('dblclick', e => { const [x, y] = loc(e); zoomEn(2, x, y); });
    $$('.zm').forEach(b => b.onclick = () => { const z = +b.dataset.z; if (!z) encajar(); else zoomEn(z, M.w / 2, M.h / 2); });
    $('.bt.rx').onclick = () => rayos(!rx.on);
    $('.h2saltar').onclick = () => saltar();
    $('.h2otra').onclick = () => intro();
    addEventListener('resize', () => { if (!activo) return; if (enIntro) saltar(); maquetar(); if (rx.on) rx.sucio = true; });
  }

  /* ---------- rayos X de las redes (opcional) ---------- */
  const rx = { on: false, R: null, S: null, C: null, sucio: true, t: { value: 0 }, raf: 0, red: {} };
  function matPulso(col, k, vel) {
    return new THREE.ShaderMaterial({
      uniforms: { t: rx.t, col: { value: new THREE.Color(col).convertSRGBToLinear() }, k: { value: k }, v: { value: vel } },
      vertexShader: 'attribute float s;varying float vS;varying vec3 vP;void main(){vP=position;vS=s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 vP;varying float vS;uniform float t,k,v;uniform vec3 col;
        void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));float sh=.62+.38*abs(dot(n,normalize(vec3(.4,-.6,.8))));
        float s=fract((vS+vP.z)*k-t*v);float p=smoothstep(0.,.05,s)*(1.-smoothstep(.05,.32,s));
        vec3 c=mix(col*sh,vec3(1.,.97,.9),p*.75);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`,
      extensions: { derivatives: true }, side: THREE.DoubleSide
    });
  }
  function tubos(d, r, lados) {
    const lens = dec(d.n, Uint16Array), P = dec(d.p, Int16Array), pos = [], ss = [], idx = [];
    let o = 0; const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), b = new THREE.Vector3(), tmp = new THREE.Vector3();
    for (const n of lens) {
      const pts = []; for (let i = 0; i < n; i++) pts.push(new THREE.Vector3(P[(o + i) * 3] / d.q, P[(o + i) * 3 + 1] / d.q, P[(o + i) * 3 + 2] / d.q)); o += n;
      if (pts.length < 2) continue;
      let acc = 0; N.set(0, 0, 0);
      for (let i = 0; i < pts.length; i++) {
        if (i > 0) acc += pts[i].distanceTo(pts[i - 1]);
        T.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize();
        if (N.lengthSq() === 0) { tmp.set(Math.abs(T.z) < .9 ? 0 : 1, 0, Math.abs(T.z) < .9 ? 1 : 0); N.crossVectors(T, tmp).normalize(); }
        else N.sub(tmp.copy(T).multiplyScalar(N.dot(T))).normalize();
        B.crossVectors(T, N); const base = pos.length / 3;
        for (let j = 0; j < lados; j++) { const a = j / lados * Math.PI * 2; b.copy(pts[i]).addScaledVector(N, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r); pos.push(b.x, b.y, b.z); ss.push(acc); }
        if (i > 0) for (let j = 0; j < lados; j++) { const j2 = (j + 1) % lados, p0 = base - lados; idx.push(p0 + j, p0 + j2, base + j, p0 + j2, base + j2, base + j); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(ss, 1));
    g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    return g;
  }
  async function rayos(on) {
    rx.on = on; $('.marco').classList.toggle('rx-on', on); $('.bt.rx').setAttribute('aria-pressed', on);
    if (!on) { cancelAnimationFrame(rx.raf); return; }
    if (!rx.R) {
      rx.R = new THREE.WebGLRenderer({ canvas: $('.h2rx'), antialias: true, alpha: true });
      rx.R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      rx.S = new THREE.Scene(); rx.C = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1200);
      const loc = new THREE.Vector3(1740.69 - ORIGEN[0], 271.31 - ORIGEN[1], 225.62);
      rx.C.up.set(0, 0, 1); rx.C.position.copy(loc); rx.C.lookAt(loc.clone().add(new THREE.Vector3(-1, 1, -1)));
      $('.leyrx').innerHTML = REDES.map(r => `<button type="button" aria-pressed="true" data-r="${r[0]}"><i style="background:${r[2]}"></i>${esc(r[1])}</button>`).join('');
      $$('.leyrx button').forEach(b => b.onclick = () => { const g = rx.red[b.dataset.r], on2 = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on2); if (g) g.visible = on2; });
      for (const r of REDES) {
        const tubo = r[0] !== 'red_aire';
        fetch('axo/' + r[0] + (tubo ? '_l' : '') + '.json').then(x => x.json()).then(d => {
          let g;
          if (tubo) g = tubos(d, .16, 6);
          else {
            const p = d.parts[0], vv = dec(p.v, Int16Array), pos = new Float32Array(vv.length); for (let i = 0; i < vv.length; i++) pos[i] = vv[i] / d.q;
            g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(dec(p.i, p.w === 2 ? Uint16Array : Uint32Array), 1));
          }
          const me = new THREE.Mesh(g, matPulso(r[2], .12, r[3])); rx.red[r[0]] = me; rx.S.add(me); rx.sucio = true;
        }).catch(() => {});
      }
    }
    const bucle = now => {
      if (!rx.on || !activo) return; rx.raf = requestAnimationFrame(bucle);
      rx.t.value = quieto ? 0 : now / 1000;
      const sc = Z.reg[0] * 20, ox = Z.reg[1], oy = Z.reg[2], HH = 57.50390625;
      const X0 = -v.tx / v.s, X1 = (M.w - v.tx) / v.s, Y0 = -v.ty / v.s, Y1 = (M.h - v.ty) / v.s;
      Object.assign(rx.C, { left: (X0 - ox) / sc - 84, right: (X1 - ox) / sc - 84, top: HH - (Y0 - oy) / sc, bottom: HH - (Y1 - oy) / sc });
      rx.C.updateProjectionMatrix(); rx.R.setSize(M.w, M.h, false); rx.R.render(rx.S, rx.C);
    };
    rx.raf = requestAnimationFrame(bucle);
  }

  /* ---------- el cubo ---------- */
  const cb = { R: null, S: null, C: null, G: null, qr: [] };
  function montarCubo() {
    cb.R = new THREE.WebGLRenderer({ canvas: $('.h2cubo'), antialias: true, alpha: true });
    cb.R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); cb.R.outputEncoding = THREE.sRGBEncoding;
    cb.S = new THREE.Scene(); cb.G = new THREE.Group(); cb.S.add(cb.G);
    cb.S.add(new THREE.HemisphereLight(0xffffff, 0xb9b6b0, .82));
    const sol = new THREE.DirectionalLight(0xffffff, .5); sol.position.set(.3, -1, 1.4); cb.S.add(sol);
    const caja = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: new THREE.Color('#f3f2ef').convertSRGBToLinear() }));
    cb.G.add(caja);
    cb.G.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.001, 1.001, 1.001)), new THREE.LineBasicMaterial({ color: 0x222222 })));
    const negro = new THREE.MeshBasicMaterial({ color: 0x141414, side: THREE.DoubleSide });
    for (const c of CUBO.caras) {
      const vv = dec(c.v, Int16Array), pos = new Float32Array(vv.length);
      for (let i = 0; i < vv.length; i += 3) { pos[i] = vv[i] / 1500; pos[i + 1] = vv[i + 1] / 1500; pos[i + 2] = (vv[i + 2] / 10 - 75) / 150; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(dec(c.i, Uint16Array), 1));
      const me = new THREE.Mesh(g, negro); cb.G.add(me); cb.qr.push(me);
    }
    cb.C = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50);
    cb.C.up.set(0, 0, 1); cb.C.position.set(1, -1, 1).multiplyScalar(10); cb.C.lookAt(0, 0, 0);
  }
  function camCubo() {   // el cubo, centrado en el marco, ocupa ~40 % de su alto
    const k = M.h * .42 / 1.633, cx = M.x + M.w / 2, cy = M.y + M.h / 2;
    Object.assign(cb.C, { left: -cx / k, right: (W - cx) / k, top: cy / k, bottom: -(H - cy) / k });
    cb.C.updateProjectionMatrix(); cb.R.setSize(W, H, false);
  }
  // módulos negros de los QR de las tres caras visibles en la isometría (+x, −y, +z)
  function modulos() {
    const out = [], P = new THREE.Vector3();
    const pr = (x, y, z) => { P.set(x, y, z).project(cb.C); return [(P.x + 1) / 2 * W, (1 - P.y) / 2 * H]; };
    for (const c of CUBO.caras) {
      const vis = (c.eje === 2 && c.pos > 0) || (c.eje === 0 && c.pos > 0) || (c.eje === 1 && c.pos < 0); if (!vis) continue;
      const o = [0, 1, 2].filter(a => a !== c.eje), cs = c.lado / c.N;
      for (let i = 0; i < c.N; i++) for (let j = 0; j < c.N; j++) {
        if (c.bits[i * c.N + j] !== '1') continue;
        const q = [];
        for (const [di, dj] of [[0, 0], [0, 1], [1, 1], [1, 0]]) {
          const p = [0, 0, 0]; p[c.eje] = c.pos; p[o[0]] = c.lo[0] + (j + dj) * cs; p[o[1]] = c.lo[1] + (i + di) * cs;
          q.push(pr(p[0] / 150, p[1] / 150, (p[2] - 75) / 150));
        }
        out.push({ q, c: [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2] });
      }
    }
    return out;
  }
  function hexagono() {
    const pts = []; const P = new THREE.Vector3();
    for (let i = 0; i < 8; i++) { P.set(i & 1 ? .5 : -.5, i & 2 ? .5 : -.5, i & 4 ? .5 : -.5).project(cb.C); pts.push([(P.x + 1) / 2 * W, (1 - P.y) / 2 * H]); }
    const cx = pts.reduce((a, p) => a + p[0], 0) / 8, cy = pts.reduce((a, p) => a + p[1], 0) / 8;
    // silueta: 6 vértices más alejados del centro, ordenados por ángulo empezando arriba a la izquierda
    const s = pts.map(p => ({ p, d: Math.hypot(p[0] - cx, p[1] - cy), a: Math.atan2(p[1] - cy, p[0] - cx) })).sort((a, b) => b.d - a.d).slice(0, 6).sort((a, b) => a.a - b.a);
    // empezar en el vértice superior izquierdo (ángulo ~ −150°)
    let k0 = 0, best = 9; s.forEach((x, i) => { const d = Math.abs(x.a + 2.6); if (d < best) { best = d; k0 = i; } });
    const pj = (x, y, z) => { P.set(x, y, z).project(cb.C); return [(P.x + 1) / 2 * W, (1 - P.y) / 2 * H]; };
    const n0 = pj(.5, -.5, .5), dentro = [pj(-.5, -.5, .5), pj(.5, .5, .5), pj(.5, -.5, -.5)];
    return { pts: [...s.slice(k0), ...s.slice(0, k0)].map(x => x.p), c: n0, dentro };
  }

  /* ---------- cabecera de terminal ---------- */
  function barra(n) { return '[' + '█'.repeat(n) + ' '.repeat(12 - n) + '] ' + Math.round(n / 12 * 100) + ' %'; }
  function cabecera(lineas, estado) {
    $('.h2term .l').textContent = lineas.join('\n');
    $('.h2term .e').innerHTML = estado;
  }
  const ESTADO_OK = `<b class="fan">ESTADO: COMPLETADO</b>\nerrores 0 · avisos 0 · rechazadas 0\n21/12/2026 05:40 · Madrid · UTC+01:00`;
  const ESTADO_R = `<b class="fan cur">ESTADO: RENDERIZANDO </b>\nerrores 0 · avisos 0 · rechazadas 0\n21/12/2026 05:40 · Madrid · UTC+01:00`;

  /* ---------- aparición de los paneles ---------- */
  function paneles(ya) {
    const oc = $$('.oc');
    oc.forEach(e => e.classList.remove('ve')); $$('.bar i').forEach(i => i.style.width = '0');
    const show = (e, ms) => ya ? e.classList.add('ve') : setTimeout(() => e.classList.add('ve'), ms);
    $$('.h2izq .oc').forEach((e, i) => show(e, 120 + i * 110));
    $$('.h2der .oc').forEach((e, i) => show(e, 200 + i * 45));
    $$('.h2bajo .oc').forEach((e, i) => show(e, 900 + i * 90));
    $$('.h2cierre .oc').forEach((e, i) => show(e, 1500 + i * 260));
    $$('.bar i').forEach((b, i) => ya ? (b.style.transition = 'none', b.style.width = (b.dataset.w * 100) + '%', b.offsetWidth, b.style.transition = '') : setTimeout(() => b.style.width = (b.dataset.w * 100) + '%', 420 + i * 110));
  }

  /* ---------- la intro: cubo → píxeles → lámina ---------- */
  function finalizar() {
    enIntro = false; const sec = SEC();
    sec.classList.remove('intro', 'trans');
    $('.h2cubo').style.opacity = 0; $('.h2fx').style.opacity = 0;
    $('.h2saltar').hidden = true; $('.h2otra').hidden = false;
    cabecera([CAB[0], CAB[1], CAB[2] + barra(12)], ESTADO_OK);
  }
  function saltar() { introId++; finalizar(); paneles(true); }

  async function intro() {
    const id = ++introId; enIntro = true;
    const sec = SEC(), fx = $('.h2fx'), ctx = fx.getContext('2d');
    sec.classList.add('intro'); sec.classList.remove('trans');
    $$('.oc').forEach(e => e.classList.remove('ve')); $$('.bar i').forEach(i => i.style.width = '0');
    resaltar(null); etiqueta(null); if (rx.on) rayos(false); encajar(true);
    $('.h2saltar').hidden = false; $('.h2otra').hidden = true;
    const pr = Math.min(devicePixelRatio || 1, 2); fx.width = W * pr; fx.height = H * pr; ctx.setTransform(pr, 0, 0, pr, 0, 0); ctx.clearRect(0, 0, W, H);
    fx.style.opacity = 1; fx.style.transition = '';
    const cc = $('.h2cubo'); cc.style.transition = ''; cc.style.opacity = 0;
    camCubo(); cb.qr.forEach(q => q.visible = true);
    if (quieto) { saltar(); return; }
    // 1 · cabecera tecleada y cubo girando
    const t0 = performance.now(), DUR = 4700, VUELTAS = Math.PI * 4;
    let escrito = ['', '', ''];
    const giro = now => {
      if (id !== introId) return;
      const t = (now - t0) / DUR, e = Math.min(1, t);
      // tecleo
      const L = [CAB[0], CAB[1], CAB[2]], tiempos = [[0, .3], [.3, .5], [.5, .6]];
      escrito = L.map((l, i) => { const [a, b] = tiempos[i]; const f = Math.max(0, Math.min(1, (e - a) / (b - a))); return l.slice(0, Math.round(l.length * f)); });
      const n = Math.max(0, Math.min(12, Math.floor((e - .6) / .38 * 12)));
      if (e >= .6) escrito[2] = CAB[2] + barra(n);
      cabecera(escrito, ESTADO_R);
      // cubo: entra, gira dos vueltas y frena en la isometría
      const k = 1 - Math.pow(1 - e, 3);
      cb.G.rotation.z = -VUELTAS * (1 - k);
      cb.G.rotation.x = Math.sin(e * Math.PI) * .22 * (1 - e);
      cb.G.position.z = Math.sin(e * Math.PI * 2) * .03 * (1 - e);
      const ap = Math.min(1, (now - t0) / 500); cc.style.opacity = ap; cb.G.scale.setScalar(.85 + .15 * ease(ap));
      cb.R.render(cb.S, cb.C);
      if (t < 1) requestAnimationFrame(giro); else transformar(id);
    };
    requestAnimationFrame(giro);
  }

  async function transformar(id) {
    if (id !== introId) return;
    const sec = SEC(), fx = $('.h2fx'), ctx = fx.getContext('2d'), cc = $('.h2cubo');
    cb.G.rotation.set(0, 0, 0); cb.G.position.set(0, 0, 0); cb.G.scale.setScalar(1); cb.R.render(cb.S, cb.C);
    await espera(380); if (id !== introId) return;
    const mods = modulos(), hex = hexagono();
    // rejilla de bloques sobre el encuadre de la imagen, solo donde el render tiene algo
    const fw = IW * v.s0, fh = IH * v.s0, fx0 = M.x + (M.w - fw) / 2, fy0 = M.y + (M.h - fh) / 2;
    const bs = Math.max(8, fw / (movil ? 34 : 58)), nc = Math.ceil(fw / bs), nr = Math.ceil(fh / bs);
    const muestra = document.createElement('canvas'); muestra.width = nc; muestra.height = nr;
    const mctx = muestra.getContext('2d'); mctx.drawImage(BASE, 0, 0, nc, nr);
    const px = mctx.getImageData(0, 0, nc, nr).data, bloques = [];
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
      const i = (r * nc + c) * 4, lum = (px[i] + px[i + 1] + px[i + 2]) / 3;
      if (lum < 249) bloques.push({ c, r, x: fx0 + c * bs, y: fy0 + r * bs, hecho: false });
    }
    const cxm = M.x + M.w / 2, cym = M.y + M.h / 2;
    const ang = (x, y, cx, cy) => Math.atan2(y - cy, x - cx);
    mods.forEach(m => { m.a = ang(m.c[0], m.c[1], hex.c[0], hex.c[1]); m.d = Math.hypot(m.c[0] - hex.c[0], m.c[1] - hex.c[1]); });
    bloques.forEach(b => { b.a = ang(b.x + bs / 2, b.y + bs / 2, cxm, cym); b.d = Math.hypot(b.x - cxm, b.y - cym); });
    const ms = [...mods].sort((a, b) => a.a - b.a), bl = [...bloques].sort((a, b) => a.a - b.a);
    ms.forEach((m, i) => {
      const b = bl[Math.floor(i / ms.length * bl.length)]; m.b = b;
      m.del = m.d / (M.h * .3) * 380 + Math.random() * 420; m.dur = 800 + Math.random() * 500;
      const dx = b.x - m.c[0], dy = b.y - m.c[1], L = Math.hypot(dx, dy) || 1; m.arc = [-dy / L, dx / L, (Math.random() - .5) * L * .35];
    });
    const resto = bloques.filter(b => !ms.some(m => m.b === b)).sort((a, b) => a.d - b.d);
    // lienzo con lo ya revelado
    const pr = Math.min(devicePixelRatio || 1, 2), rev = document.createElement('canvas'); rev.width = W * pr; rev.height = H * pr;
    const rctx = rev.getContext('2d'); rctx.setTransform(pr, 0, 0, pr, 0, 0);
    const sx = BASEW / fw;
    const revelar = b => { if (b.hecho) return; b.hecho = true; rctx.drawImage(BASE, (b.x - fx0) * sx, (b.y - fy0) * sx, bs * sx, bs * sx, b.x, b.y, bs + .5, bs + .5); };
    // el marco: el hexágono del cubo se estira hasta el recuadro
    const R6 = [[M.x, M.y], [M.x + M.w / 2, M.y], [M.x + M.w, M.y], [M.x + M.w, M.y + M.h], [M.x + M.w / 2, M.y + M.h], [M.x, M.y + M.h]];
    // hex.pts: sup-izq, sup, sup-der, inf-der, inf, inf-izq (orden por ángulo)
    sec.classList.add('trans'); sec.classList.remove('intro');
    cb.qr.forEach(q => q.visible = false); cb.R.render(cb.S, cb.C);
    cc.style.transition = 'opacity .7s'; requestAnimationFrame(() => cc.style.opacity = 0);
    const T0 = performance.now(), TOT = 3300;
    const paso = now => {
      if (id !== introId) return;
      const t = now - T0, k = Math.min(1, t / TOT);
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(rev, 0, 0, W, H);
      // marco que se estira
      const km = ease(Math.min(1, t / 1500));
      ctx.strokeStyle = '#FA2100'; ctx.lineWidth = 1.6; ctx.beginPath();
      hex.pts.forEach((p, i) => { const q = R6[i], x = p[0] + (q[0] - p[0]) * km, y = p[1] + (q[1] - p[1]) * km; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.closePath(); ctx.stroke();
      if (km < 1) {   // aristas interiores del cubo que se apagan
        ctx.globalAlpha = 1 - km; ctx.strokeStyle = '#222'; ctx.lineWidth = 1; ctx.beginPath();
        const c0 = hex.c; hex.dentro.forEach(p => { ctx.moveTo(c0[0], c0[1]); ctx.lineTo(p[0], p[1]); });
        ctx.stroke(); ctx.globalAlpha = 1;
      }
      // módulos en vuelo
      ctx.fillStyle = '#141414';
      for (const m of ms) {
        const u = (t - m.del) / m.dur;
        if (u >= 1) { if (!m.b.hecho) revelar(m.b); if (u < 1.35) { const z = 1 - (u - 1) / .35; ctx.globalAlpha = z * .9; ctx.fillStyle = '#FA2100'; ctx.fillRect(m.b.x + bs * (1 - z) / 2, m.b.y + bs * (1 - z) / 2, bs * z, bs * z); ctx.globalAlpha = 1; ctx.fillStyle = '#141414'; } continue; }
        const e = u <= 0 ? 0 : ease(u), b = m.b, arc = Math.sin(e * Math.PI) * m.arc[2];
        const tq = [[b.x, b.y], [b.x + bs, b.y], [b.x + bs, b.y + bs], [b.x, b.y + bs]];
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const x = m.q[i][0] + (tq[i][0] - m.q[i][0]) * e + m.arc[0] * arc, y = m.q[i][1] + (tq[i][1] - m.q[i][1]) * e + m.arc[1] * arc;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.closePath(); ctx.fill();
      }
      // el resto del render aparece en barrido desde el centro
      if (t > 1500) { const f = Math.min(1, (t - 1500) / (TOT - 1700)); const n = Math.floor(resto.length * f); for (let i = 0; i < n; i++) revelar(resto[i]); }
      if (k < 1) requestAnimationFrame(paso);
      else {
        bloques.forEach(revelar); ctx.clearRect(0, 0, W, H); ctx.drawImage(rev, 0, 0, W, H);
        finalizar(); paneles(false);
        fx.style.transition = 'opacity .8s'; fx.style.opacity = 1; requestAnimationFrame(() => fx.style.opacity = 0);
      }
    };
    requestAnimationFrame(paso);
  }

  /* ---------- entrada ---------- */
  async function montar() {
    montarDOM(); eventos();
    const [z, c, t] = await Promise.all([fetch('h2/zonas.json').then(r => r.json()), fetch('h2/cubo.json').then(r => r.json()), fetch('h2/teselas.json').then(r => r.json())]);
    Z = z; CUBO = c; TES = t;
    montarCubo();
    if (!BASE.complete) await new Promise(r => { BASE.onload = r; BASE.onerror = r; });
  }
  let listo = null;
  return {
    async entrar() {
      activo = true;
      const sec = SEC(); sec.classList.add('intro');
      if (!ini) { ini = true; listo = montar(); }
      maquetar();
      await listo; if (!activo) return;
      maquetar(); intro();
    },
    salir() { activo = false; introId++; enIntro = false; cancelAnimationFrame(rx.raf); }
  };
})();
