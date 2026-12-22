/* Querencia Computada: la máquina coloca los ocho artefactos sobre Higueras.
   Lámina limpia + acetato encima; la secuencia reconstruye cada decisión y termina en el error. */
window.PaginaQuerencia = (() => {
  const D = window.QC, W = D.W, H = D.H, NS = 'http://www.w3.org/2000/svg';
  const $ = s => document.querySelector('#v-querencia ' + s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PAR = [['C', 'calor', '°C', 18, 40, '#fa2100'], ['R', 'ruido', 'dB', 30, 80, '#555555'], ['G', 'apoyo', 'kN/m²', 0, 10, '#ff9e1a'],
               ['A', 'agua', 'm³/año', 0, 20, '#409eff'], ['U', 'uso', 'pers.', 0, 600, '#6bdb38'], ['M', 'materia', 'años', 0, 99, '#e0218a']];
  const P0 = { C: .34, R: .06, G: .22, A: .14, U: .14, M: .10 };
  const PESO = { ...P0 };
  const norm = (i, v) => Math.max(0, Math.min(1, (v - PAR[i][3]) / (PAR[i][4] - PAR[i][3])));
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let ini = false, activo = false, run = 0, fin = false;
  const vista = { x: W / 2, y: H / 2, z: 1 };   // centro en coordenadas de lámina y zoom sobre el encaje
  let base = 1;                                  // px de pantalla por unidad de lámina con zoom 1
  let anim = null;                               // animación de cámara
  let miRun = 0, salto = false;
  const corte = () => miRun !== run;
  const rapido = () => salto || quieto;

  // ---------- cámara ----------
  // zona libre de la pantalla (sin la columna de la izquierda)
  const libre = () => { const s = $('.qs'), w = s.clientWidth, h = s.clientHeight; return matchMedia('(max-width:900px)').matches ? [0, 50, w, h * .5] : [Math.min(380, w * .32), 58, w - 16, h - 60]; };
  function encaje() {
    const [x0, y0, x1, y1] = libre();
    base = Math.min((x1 - x0) / W, (y1 - y0) / H);
  }
  function aplicar() {
    const s = $('.qs'); const w = s.clientWidth, h = s.clientHeight, k = base * vista.z;
    $('.qw').style.transform = `translate(${w / 2 - vista.x * k}px,${h / 2 - vista.y * k}px) scale(${k})`;
    situar();
  }
  const aPant = (x, y) => { const s = $('.qs'); const k = base * vista.z; return [s.clientWidth / 2 + (x - vista.x) * k, s.clientHeight / 2 + (y - vista.y) * k]; };
  function volar(caja, dur = 1100) {
    const s = $('.qs'); const w = s.clientWidth, h = s.clientHeight;
    const [x0, y0, x1, y1] = caja, pad = 1.18, [f0, g0, f1, g1] = libre();
    const z = Math.max(1, Math.min(5, Math.min((f1 - f0) / ((x1 - x0) * pad), (g1 - g0) / ((y1 - y0) * pad)) / base));
    const k = base * z;
    const de = { ...vista }, a = { x: (x0 + x1) / 2 - ((f0 + f1) / 2 - w / 2) / k, y: (y0 + y1) / 2 - ((g0 + g1) / 2 - h / 2) / k, z };
    if (quieto || dur === 0 || rapido()) { Object.assign(vista, a); limitar(); aplicar(); return Promise.resolve(); }
    return new Promise(res => {
      const t0 = performance.now(); anim = { res };
      const paso = now => {
        if (!anim) return res();
        const t = Math.min(1, (now - t0) / dur), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        // zoom en espacio logarítmico para que el vuelo sea suave
        vista.z = Math.exp(Math.log(de.z) + (Math.log(a.z) - Math.log(de.z)) * e);
        vista.x = de.x + (a.x - de.x) * e; vista.y = de.y + (a.y - de.y) * e;
        aplicar();
        if (t < 1) requestAnimationFrame(paso); else { anim = null; res(); }
      };
      requestAnimationFrame(paso);
    });
  }
  function limitar() { vista.z = Math.max(0.9, Math.min(8, vista.z)); vista.x = Math.max(0, Math.min(W, vista.x)); vista.y = Math.max(0, Math.min(H, vista.y)); }
  function mover() {
    const s = $('.qs'), P = new Map(); let ini = null, movido = false;
    const rel = e => { const r = s.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const zoomEn = (f, px, py) => { const k = base * vista.z, lx = vista.x + (px - s.clientWidth / 2) / k, ly = vista.y + (py - s.clientHeight / 2) / k; vista.z *= f; limitar(); const k2 = base * vista.z; vista.x = lx - (px - s.clientWidth / 2) / k2; vista.y = ly - (py - s.clientHeight / 2) / k2; limitar(); aplicar(); };
    s.addEventListener('wheel', e => { e.preventDefault(); anim = null; const [x, y] = rel(e); zoomEn(Math.exp(-e.deltaY * 0.0015), x, y); }, { passive: false });
    s.addEventListener('pointerdown', e => { if (e.button) return; P.set(e.pointerId, rel(e)); movido = false; ini = { x: vista.x, y: vista.y, z: vista.z, p: [...P.values()].map(q => q.slice()) }; });
    s.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId)) return; P.set(e.pointerId, rel(e)); const q = [...P.values()];
      if (q.length === 1 && ini.p.length === 1) {
        const dx = q[0][0] - ini.p[0][0], dy = q[0][1] - ini.p[0][1];
        if (!movido && Math.hypot(dx, dy) < 5) return;
        if (!movido) { movido = true; anim = null; s.classList.add('arr'); try { s.setPointerCapture(e.pointerId); } catch (_) { } }
        const k = base * vista.z; vista.x = ini.x - dx / k; vista.y = ini.y - dy / k; limitar(); aplicar();
      } else if (q.length >= 2 && ini.p.length >= 2) {
        movido = true; anim = null;
        const d0 = Math.hypot(ini.p[0][0] - ini.p[1][0], ini.p[0][1] - ini.p[1][1]), d1 = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]);
        zoomEn((ini.z * d1 / d0) / vista.z, (q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2);
      }
    });
    const finP = e => { P.delete(e.pointerId); s.classList.remove('arr'); if (P.size) ini = { x: vista.x, y: vista.y, z: vista.z, p: [...P.values()].map(q => q.slice()) }; };
    s.addEventListener('pointerup', finP); s.addEventListener('pointercancel', finP);
    s.addEventListener('click', e => { if (movido) { e.stopPropagation(); movido = false; } }, true);
    s.addEventListener('mousedown', e => e.preventDefault());
    s.addEventListener('dblclick', e => { const [x, y] = rel(e); zoomEn(2, x, y); });
  }

  // ---------- capa SVG sobre la lámina ----------
  const el = (tag, at = {}, par) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (par) par.appendChild(e); return e; };
  let G = {};
  function prepSVG() {
    const svg = $('.qw svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = '';
    G = { ejes: el('g', { class: 'ejes' }, svg), cand: el('g', { class: 'cand' }, svg), hilos: el('g', { class: 'hilos' }, svg), cruz: el('g', { class: 'cruz' }, svg), hot: el('g', { class: 'hot' }, svg) };
    // niveles del alzado (eje z → G)
    D.niv.forEach(([z, n, y]) => {
      el('line', { x1: 330, x2: 2975, y1: y, y2: y, class: 'niv' }, G.ejes);
    });
    // anillos alrededor de H02 (eje d → C, R)
    for (let d = 10; d <= 60; d += 10) el('circle', { cx: D.h02[0], cy: D.h02[1], r: d * D.pxm, class: 'anillo' }, G.ejes);
    for (let d = 2.5; d <= 60; d += 2.5) if (d % 10) el('circle', { cx: D.h02[0], cy: D.h02[1], r: d * D.pxm, class: 'anillo fino' }, G.ejes);
    cruz(D.h02[0], D.h02[1], 10, G.ejes, 'h02');
  }
  function cruz(x, y, r, par, cls = '') {
    const g = el('g', { class: 'mira ' + cls, transform: `translate(${x} ${y})` }, par);
    el('circle', { r }, g);
    el('path', { d: `M${-r * 1.6} 0H${-r * .45}M${r * .45} 0H${r * 1.6}M0 ${-r * 1.6}V${-r * .45}M0 ${r * .45}V${r * 1.6}` }, g);
    return g;
  }
  function esquinas(b, par, cls = '') {
    const [x0, y0, x1, y1] = b, l = Math.min(26, (x1 - x0) / 4, (y1 - y0) / 4);
    return el('path', { class: 'esq ' + cls, d: `M${x0} ${y0 + l}V${y0}H${x0 + l}M${x1 - l} ${y0}H${x1}V${y0 + l}M${x1} ${y1 - l}V${y1}H${x1 - l}M${x0 + l} ${y1}H${x0}V${y1 - l}` }, par);
  }

  // ---------- etiquetas en pantalla ancladas a la lámina ----------
  const anclas = []; // {el, x, y, dx, dy}
  function ancla(html, x, y, cls, dx = 0, dy = 0) {
    const d = document.createElement('div'); d.className = 'qa ' + cls; d.innerHTML = html;
    $('.qlab').appendChild(d); const a = { el: d, x, y, dx, dy }; anclas.push(a); situarUno(a); return a;
  }
  function situarUno(a) { const [px, py] = aPant(a.x, a.y); a.el.style.transform = `translate(${(px + a.dx).toFixed(1)}px,${(py + a.dy).toFixed(1)}px)`; }
  function situar() { anclas.forEach(situarUno); hilos(); }
  function borrarAnclas() { anclas.splice(0).forEach(a => a.el.remove()); }

  // hilos de los parámetros a la escena actual (en pantalla)
  let objetivo = null;
  function hilos() {
    const svg = $('.qlin'); if (!svg) return;
    if (!objetivo) { svg.innerHTML = ''; return; }
    const r = $('.qs').getBoundingClientRect();
    let h = '';
    PAR.forEach((p, i) => {
      if (objetivo.v[i] <= 0.001) return;
      const s = document.querySelector(`#v-querencia .qsock[data-k="${p[0]}"] .pin`); if (!s) return;
      const b = s.getBoundingClientRect(), x0 = b.left + b.width / 2 - r.left, y0 = b.top + b.height / 2 - r.top;
      objetivo.pts.forEach(([x, y]) => {
        const [x1, y1] = aPant(x, y);
        h += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)}C${(x0 + 220).toFixed(1)} ${y0.toFixed(1)} ${(x1 - 160).toFixed(1)} ${(y1 + 60).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${p[5]}" stroke-width="${(0.6 + objetivo.v[i] * 1.6).toFixed(2)}"/>`;
      });
    });
    svg.innerHTML = h;
  }

  // ---------- terminal ----------
  const term = () => $('.qterm pre');
  function linea(t, cls = '') {
    const s = document.createElement('span'); s.className = 'l ' + cls; s.textContent = t + '\n'; term().appendChild(s);
    term().scrollTop = term().scrollHeight; return s;
  }
  async function teclear(t, cls = '', vel = 14) {
    const s = document.createElement('span'); s.className = 'l ' + cls; term().appendChild(s);
    if (rapido()) { s.textContent = t + '\n'; term().scrollTop = term().scrollHeight; return; }
    for (let i = 0; i <= t.length; i += 2) { s.textContent = t.slice(0, i); term().scrollTop = term().scrollHeight; await espera(vel); if (corte()) { s.textContent = t + '\n'; return; } }
    s.textContent = t + '\n';
  }
  const espera = ms => new Promise(r => setTimeout(r, rapido() ? 0 : ms));

  // ---------- parámetros ----------
  function prepSockets() {
    $('.qpar').innerHTML = `<p class="qh">motor_higueras.nodos <span># 6 sockets · 3 con eje (z, d) · 3 sin eje</span></p>` +
      PAR.map((p, i) => `<div class="qsock" data-k="${p[0]}" style="--c:${p[5]}"><b>PARAM_${p[0]}</b><span class="nm">${p[1].toUpperCase()} · ${p[3]}–${p[4]} ${p[2]}</span>
        <span class="bar"><i></i></span><span class="val">—</span><span class="pin"></span>${'AUM'.includes(p[0]) ? '<em>∅ sin eje</em>' : `<em>eje ${p[0] === 'G' ? 'z' : 'd'}</em>`}</div>`).join('');
    document.querySelectorAll('#v-querencia .qsock').forEach(s => {
      s.addEventListener('mouseenter', () => resaltarEje(s.dataset.k));
      s.addEventListener('mouseleave', () => resaltarEje(null));
      s.addEventListener('focus', () => resaltarEje(s.dataset.k)); s.tabIndex = 0;
      s.addEventListener('blur', () => resaltarEje(null));
    });
  }
  function resaltarEje(k) {
    const svg = $('.qw svg');
    svg.classList.toggle('ejeG', k === 'G'); svg.classList.toggle('ejeD', k === 'C' || k === 'R');
    $('.qpar').classList.toggle('sinEje', !!k && 'AUM'.includes(k));
  }
  function mostrarVector(e) {
    PAR.forEach((p, i) => {
      const s = document.querySelector(`#v-querencia .qsock[data-k="${p[0]}"]`);
      const v = e ? norm(i, e.vec[i]) : 0;
      s.querySelector('.bar i').style.width = (v * 100) + '%';
      s.querySelector('.val').textContent = e ? `${e.vec[i]} ${p[2]}` : '—';
      s.classList.toggle('on', !!e && v > 0.001);
    });
  }

  // ---------- fórmula del motor (motor_higueras.py) para los pesos ----------
  const G_ADM = { '46.67': 4.0, '17.87': 6.5, '14.6': 10.0 };
  const gadm = z => G_ADM[String(+z.toFixed(2))] ?? 5.0;
  function f(e, z, d, w) {
    const v = e.vec.map((x, i) => norm(i, x));
    const C = 40 - 0.30 * d, R = 76 - 20 * Math.log10(Math.max(d, 1));
    let s = w.C * norm(0, C) + w.G * (v[2] * 10 <= gadm(z) ? 1 : 0) + w.A * v[3] + w.U * v[4] + w.M * v[5];
    s -= w.R * norm(1, R);
    return s;
  }
  const afinCon = (e, w) => { const a = f(e, e.z, e.d, P0); return a > 0 ? e.afin * f(e, e.z, e.d, w) / a : e.afin; };
  const descCon = (e, w) => { const a = f(e, e.desc.z, e.desc.d, P0); return a > 0 ? e.desc.afin * f(e, e.desc.z, e.desc.d, w) / a : e.desc.afin; };
  function prepPesos() {
    const box = $('.qpesos');
    box.innerHTML = `<p class="qh">PESO = { <span># los seis campos de la memoria</span></p>` + PAR.map(p => `<label style="--c:${p[5]}"><b>'${p[0]}'</b><input type="range" min="0" max="0.6" step="0.01" value="${P0[p[0]]}" data-k="${p[0]}"><span>${P0[p[0]].toFixed(2)}</span></label>`).join('') +
      `<p class="qh">}</p><div class="qres"></div><button type="button" class="qrest">restablecer</button>`;
    box.querySelectorAll('input').forEach(i => i.addEventListener('input', () => { PESO[i.dataset.k] = +i.value; i.nextElementSibling.textContent = (+i.value).toFixed(2); resPesos(); }));
    box.querySelector('.qrest').onclick = () => { Object.assign(PESO, P0); box.querySelectorAll('input').forEach(i => { i.value = P0[i.dataset.k]; i.nextElementSibling.textContent = P0[i.dataset.k].toFixed(2); }); resPesos(); };
    resPesos();
  }
  function resPesos() {
    const box = $('.qpesos .qres');
    box.innerHTML = D.esc.map(e => {
      const a = afinCon(e, PESO); let h = `<div class="r"><span>${esc(e.NOM)}</span><i style="width:${Math.max(0, Math.min(1, a)) * 100}%"></i><b>${a.toFixed(2)}</b></div>`;
      if (e.desc) {
        const b = descCon(e, PESO);
        h += `<div class="r d${b > a ? ' gana' : ''}"><span>↳ descartado</span><i style="width:${Math.max(0, Math.min(1, b)) * 100}%"></i><b>${b.toFixed(2)}</b></div>`;
        if (b > a) h += `<p class="aviso"># el descartado gana (${b.toFixed(2)} > ${a.toFixed(2)})<br># ELEGIDO igualmente: la máquina no corrige; decide</p>`;
      }
      return h;
    }).join('');
  }

  // ---------- secuencia ----------
  async function secuencia() {
    miRun = ++run; fin = false; salto = false;
    document.querySelector('#v-querencia').classList.remove('fin');
    term().innerHTML = ''; borrarAnclas(); G.cand.innerHTML = ''; G.cruz.innerHTML = ''; G.hilos.innerHTML = ''; G.hot.innerHTML = '';
    acetato(0, true); mostrarVector(null); objetivo = null; hilos();
    $('.qw svg').classList.add('vacia');
    encaje(); await volar([0, 0, W, H], 0);
    await teclear('> blender --background IA_MODELO_INTEGRAL.blend --python motor_higueras.py', 'cmd', 10); if (corte()) return;
    await teclear(' motor_higueras v5.0 · leyendo MONTAJE_FINAL (alzado + planta) · 8 escenas · 7 especies', 'g'); if (corte()) return;
    const bar = linea(' Control_R9b.csv: 604 bases · [░░░░░░░░░░░] 0 %', 'g');
    for (let i = 1; i <= 11; i++) { await espera(70); if (corte()) return; bar.textContent = ` Control_R9b.csv: 604 bases · [${'█'.repeat(i)}${'░'.repeat(11 - i)}] ${Math.round(i / 11 * 94)} %\n`; }
    $('.qw svg').classList.remove('vacia');
    await espera(500); if (corte()) return;
    for (const e of D.esc) { await escena(e); if (corte()) return; }
    await final();
  }

  async function escena(e) {
    const dets = e.dets.map(n => ({ n, ...D.dets[n] }));
    let caja = [1e9, 1e9, -1e9, -1e9];
    const ext = b => { caja = [Math.min(caja[0], b[0]), Math.min(caja[1], b[1]), Math.max(caja[2], b[2]), Math.max(caja[3], b[3])]; };
    dets.forEach(d => ext(d.box));
    if (e.desc) ext([e.desc.x - 40, e.desc.y - 40, e.desc.x + 260, e.desc.y + 40]);
    const flight = volar(caja, 1200);
    linea('');
    await teclear(`>>> motor('${e.id}', '${e.esp}')   # ${e.NOM} · ${e.espn}`, 'cmd');
    await flight; if (corte()) return;
    mostrarVector(e);
    objetivo = { v: e.vec.map((x, i) => norm(i, x)), pts: dets.map(d => d.c) }; hilos();
    await teclear(e.motor[0], 'g'); if (corte()) return;
    // búsqueda: los candidatos aparecen y parpadean
    const etq = dets.map(d => ancla(`<b>det[${d.n}]</b> ${esc(e.NOM)}<span class="af">afin 0.00</span>`, d.box[0], d.box[1], 'det', 0, -26));
    dets.forEach(d => esquinas(d.box, G.cand, 'busca'));
    const rnd = (a, b) => a + Math.random() * (b - a);
    const sondas = [];
    for (let k = 0; k < (rapido() ? 0 : 16); k++) {
      for (const d of dets) {
        const [x0, y0, x1, y1] = d.box, w = rnd(5, 12);
        const r = el('rect', { x: rnd(x0, x1), y: rnd(y0, y1), width: w, height: w, class: 'sonda ' + ['r', 'k', 'b'][k % 3] }, G.cand);
        sondas.push(r); setTimeout(() => r.classList.add('fuera'), 380);
      }
      etq.forEach(a => a.el.querySelector('.af').textContent = 'afin ' + (Math.random() * e.afin).toFixed(2));
      await espera(70); if (corte()) return;
    }
    sondas.forEach(r => r.remove());
    // los candidatos reales de la lámina se quedan
    for (const d of dets) for (const [x, y, w, c] of d.sq) el('rect', { x: x - w / 2, y: y - w / 2, width: w, height: w, stroke: c || '#fa2100', class: 'cq' }, G.cand);
    // descartado
    if (e.desc) {
      const m = cruz(e.desc.x - 26, e.desc.y + 4, 14, G.cruz, 'desc');
      const a = ancla(`<span class="t">${esc(e.desc.t[0])}</span><br><span class="c">${esc(e.desc.t[1])}</span>`, e.desc.x, e.desc.y, 'descq', 0, -6);
      await teclear(`cand.  ${e.desc.t[0].replace('descartado · ', '')}`, 'g'); if (corte()) return;
      await espera(900); if (corte()) return;
      a.el.classList.add('tachado'); m.classList.add('tachado');
      await teclear(`       ${e.desc.t[2]}`, 'r'); if (corte()) return;
      await espera(400);
    }
    // elegido: miras y cajas
    for (const d of dets) { cruz(d.c[0], d.c[1], 18, G.cruz, 'elegida'); esquinas(d.box, G.cruz, 'fija'); }
    etq.forEach(a => { a.el.querySelector('.af').innerHTML = `✓ colocado · afin ${e.afin.toFixed(2)} = max`; a.el.classList.add('ok'); });
    for (const l of e.motor.slice(1)) { await teclear(l, l.startsWith('ELEGIDO') ? 'ok' : 'g', 8); if (corte()) return; }
    // justificación (líneas #)
    const ia = ancla('', e.ia.x, e.ia.y, 'ia', 0, -4);
    for (const t of e.ia.t) {
      const s = document.createElement('span'); s.className = t.startsWith('#') ? 'c' : 't'; ia.el.appendChild(s); ia.el.appendChild(document.createElement('br'));
      if (rapido()) { s.textContent = t; continue; }
      for (let i = 0; i <= t.length; i += 2) { s.textContent = t.slice(0, i); await espera(9); if (corte()) return; }
      s.textContent = t;
    }
    linea(`✓ ${e.NOM} colocado · hide_render=False`, 'ok');
    await espera(1500); if (corte()) return;
    objetivo = null; hilos();
    // se recogen las etiquetas; quedan las miras y los candidatos en la lámina
    borrarAnclas();
  }

  async function final() {
    mostrarVector(null); objetivo = null; hilos();
    await volar([0, 0, W, H], 1300); if (corte()) return;
    linea('');
    await teclear('8/8 colocadas · RES SAV PLA EST ADR HIL DIA VEL · hide_render=False', 'ok'); if (corte()) return;
    await espera(500);
    // el acetato completo se posa sobre la lámina
    borrarAnclas(); G.cand.innerHTML = ''; G.cruz.innerHTML = '';
    acetato(+$('.qctl input').value || 90);
    await espera(900); if (corte()) return;
    await teclear('>>> reparto(80, 20)   # intervención / permanencia', 'cmd'); if (corte()) return;
    await espera(600); if (corte()) return;
    for (const t of ['Traceback (most recent call last):', '  File "motor_higueras.py", line 129, in <module>', '    reparto(80, 20)   # intervención / permanencia', '  File "motor_higueras.py", line 111, in reparto', '    return magnitud_comun(intervenir, permanecer)']) linea(t, 'r');
    await espera(300);
    linea("ValueError: 'permanecer' no es una magnitud", 'err');
    $('.qerr').hidden = false;
    document.querySelector('#v-querencia').classList.add('fin');
    fin = true; interactivo();
  }

  // ---------- después: explorar ----------
  function interactivo() {
    G.hot.innerHTML = '';
    D.esc.forEach(e => e.dets.forEach(n => {
      const d = D.dets[n];
      const g = el('g', { class: 'hs', tabindex: 0, role: 'button', 'aria-label': `${e.nom}: ver cómo decidió la máquina` }, G.hot);
      el('circle', { cx: d.c[0], cy: d.c[1], r: 30 }, g);
      el('rect', { x: d.box[0], y: d.box[1], width: d.box[2] - d.box[0], height: d.box[3] - d.box[1] }, g);
      g.addEventListener('click', () => ficha(e));
      g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ficha(e); } });
      g.addEventListener('mouseenter', () => { mostrarVector(e); objetivo = { v: e.vec.map((x, i) => norm(i, x)), pts: e.dets.map(k => D.dets[k].c) }; hilos(); });
      g.addEventListener('mouseleave', () => { mostrarVector(null); objetivo = null; hilos(); });
    }));
    glitch();
  }
  let gT = null;
  function glitch() {
    clearTimeout(gT);
    if (!activo || !fin || quieto) return;
    const [x, y, t] = D.glitch[Math.floor(Math.random() * D.glitch.length)];
    const a = ancla(esc(t), x, y, 'glitch', 0, -10);
    setTimeout(() => { a.el.remove(); const i = anclas.indexOf(a); if (i >= 0) anclas.splice(i, 1); }, 650);
    gT = setTimeout(glitch, 2500 + Math.random() * 4000);
  }
  function ficha(e) {
    const f = $('.qficha'), slug = e.nom.toLowerCase().replace(/\s+/g, '_').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const arbol = (cab, filas) => `<p class="cab">${esc(cab)}</p><ul>${filas.map((r, i) => `<li><span>${i === filas.length - 1 ? '└─' : '├─'}</span><div>${r}</div></li>`).join('')}</ul>`;
    f.innerHTML = `<button type="button" class="qx" aria-label="Cerrar">×</button>
      <p class="cod">${e.id} · ${e.esp} · ${esc(e.espn)}</p><h3>${esc(e.nom)}</h3>
      <p class="mat">${esc(e.mat)}</p>
      <div class="vec">${PAR.map((p, i) => `<span style="--c:${p[5]}"><b>${p[0]}</b><i style="width:${norm(i, e.vec[i]) * 100}%"></i><em>${e.vec[i]}</em></span>`).join('')}</div>
      ${arbol(`${slug}.__dict__  # 6`, e.dic.map(esc))}
      ${arbol(`${slug}.ramas()  # ${e.ramas.length}`, e.ramas.map(([w, v]) => `<b>${esc(w)}</b> → <span class="${/UNK|Error|None|∉|∅/.test(v) ? 'x' : ''}">${esc(v)}</span>`))}
      <p class="cab">IA » justificación</p><p class="just">${e.ia.t.slice(1).map(esc).join('<br>')}</p>
      ${e.desc ? `<p class="cab">candidato descartado</p><p class="just tach">${esc(e.desc.t[0])}</p><p class="just">${esc(e.desc.t[1])}<br>${esc(e.desc.t[2])}</p>` : ''}
      <a class="qver" href="#artefactos" data-k="${e.key}">ver ${esc(e.nom)} en Artefactos →</a>`;
    f.hidden = false; $('.qpesos').hidden = true; $('.qctl .qpes').setAttribute('aria-pressed', 'false');
    f.querySelector('.qx').onclick = () => { f.hidden = true; };
    f.querySelector('.qver').onclick = () => { try { sessionStorage.setItem('abrirArtefacto', e.key); } catch (_) { } };
    const b = [1e9, 1e9, -1e9, -1e9]; e.dets.forEach(n => { const x = D.dets[n].box; b[0] = Math.min(b[0], x[0]); b[1] = Math.min(b[1], x[1]); b[2] = Math.max(b[2], x[2]); b[3] = Math.max(b[3], x[3]); });
    volar(b, 900);
  }

  // ---------- acetato ----------
  function acetato(v, inst) {
    const a = $('.qace');
    a.style.transition = inst ? 'none' : 'opacity 1.2s';
    a.style.opacity = v / 100;
  }

  function montar() {
    const s = $('.qs');
    mover();
    prepSVG(); prepSockets(); prepPesos();
    new ResizeObserver(() => { encaje(); limitar(); aplicar(); }).observe(s);
    $('.qctl input').addEventListener('input', ev => { if (fin) acetato(+ev.target.value, true); ev.target.nextElementSibling.textContent = ev.target.value + ' %'; });
    $('.qctl .qsalta').onclick = () => { salto = true; };
    $('.qctl .qrep').onclick = () => { $('.qerr').hidden = true; $('.qficha').hidden = true; secuencia(); };
    $('.qctl .qpes').onclick = () => { const p = $('.qpesos'); p.hidden = !p.hidden; if (!p.hidden) $('.qficha').hidden = true; $('.qctl .qpes').setAttribute('aria-pressed', !p.hidden); };
    $('.qzoom').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; anim = null; if (+b.dataset.z === 0) volar([0, 0, W, H], 700); else { const s2 = $('.qs'); vista.z *= +b.dataset.z > 0 ? 1.5 : 1 / 1.5; limitar(); aplicar(); } });
    // imágenes: primero la ligera, luego la grande
    const hi = (img, src) => { const i = new Image(); i.onload = () => { img.src = src; }; i.src = src; };
    hi($('.qbase'), 'qc/base.webp'); hi($('.qace'), 'qc/acetato.webp');
    addEventListener('keydown', ev => { if (activo && ev.key === 'Escape') $('.qficha').hidden = true; });
  }
  function entrar() {
    activo = true;
    if (!ini) { ini = true; montar(); }
    encaje(); aplicar();
    $('.qerr').hidden = true; $('.qficha').hidden = true;
    secuencia();
  }
  function salir() { activo = false; run++; anim = null; clearTimeout(gT); }
  return { entrar, salir };
})();
