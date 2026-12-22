/* Visor de artefactos: construye el modelo con texturas a partir del JSON extraído de Rhino
   y lo agrupa por fases de obra para animar el proceso constructivo. Necesita THREE (r128). */
window.ART3D = (() => {
  const FASES = [
    'Apeos, cortes y anclajes',
    'Estructura principal',
    'Estructura secundaria y uniones',
    'Forjados, suelos y cerramientos',
    'Instalaciones',
    'Equipamiento y uso',
    'Vegetación, agua y atmósfera'
  ];
  // orden genérico de obra deducido del nombre de cada capa (se prueba de arriba abajo)
  const REGLAS = [
    [5, /^(taller|escena)\b/i],
    [4, /^instalaciones|soluci[oó]n nutritiva/i],
    [0, /^placas( \d+)?$|^armaduras/i],
    [1, /vigas/i],
    [2, /^cables|bridas/i],
    [3, /^vientos/i],
    [3, /velas de sombra|lamas de sombra/i],
    [6, /hoja|musgo|brote|tallo|sauce|junco|follaje|flor|rama|salvia|amapol|\bpasto|espiga|hierba|avena|inflorescen|pradera|brizna|enredader|cesped|pastizal|sustrato|tierra|humedad|lamina de agua|l[aá]mina|cascada|espuma|bruma|roc[ií]o|agua superficial|^sombra$|^luz$|aire$|vientos|cosecha|polen$/i],
    [0, /corte|rotura|roto|anclaj|placas? base|husillo|perno|bancada|cimient|esperas|losa existente|apeo/i],
    [4, /ida|retorno|vuelta|tuber|riego|drenaj|consumo|primario|bajante|colector|derivaci|capilar|conducto|impulsi|instalaci|potencia|filtro|dep[oó]sito|cuba|maquinaria|bomba|motor|polipasto|luminari|foco|rociador|nebuliz|pasamuro|embudo|captador|carril|carro|rail|solar|volante|rejilla|camisas de paso|agua$|metal$|marco$|^agua|cables?$/i],
    [5, /taller|escena|mesa|rack|organos|[oó]rgano|flauta|tubos de polen|carill|kit|silla|banco de|mural|telar|torno|serigraf|caballete|lavadero|acopio|secadero|biotritur|criba|clasificaci|desmontaje|textiles|tornillería y herrajes|guirnalda|cuadros? de obra|escenario|capsula|c[aá]psula/i],
    [3, /forjado|viguet|bovedill|hormig|tramex|pelda|escalera|baranda|barandill|rodapi|tabl[oó]n|tabla|malla|membrana|tela|vela|toldo|lama|cubierta|cortina|vidrio|ladrillo|arcilla|cubeta|cama|bancal|canal|cuna|pasarela|canto|piel|celos[ií]a|plataforma|bandeja|jardiner|maceta|drenante|chapa|calado|rojo$|escarlata|lenguet|inox$/i],
    [2, /tornill|tuerca|junta|grapa|abrazadera|nudo|casquillo|uni[oó]n|brida|horquilla|tensor|tirante|atado|costura|refuerzo|collar|riostra|diagonal|travesa|larguero|brochal|nervio|zanca|aro|placas?$|placas \d|perfiles|soportes/i],
    [1, /p[oó]rtico|montante|pilar|m[aá]stil|cercha|viga|andamio|arco|costilla|gr[uú]a|colina|puntal|estructura|marco|tubo|celos[ií]a|roseta/i]
  ];
  let SEQ = null;
  const usar = s => { SEQ = s || null; };
  const nombres = () => SEQ ? SEQ.map(x => x[0]) : FASES;
  const corto = l => l.split('::').pop().replace(/^P\d+a?_(R\d+_)?/, '').replace(/^\d+\s+/, '').trim();
  function fase(layer) {
    if (SEQ) { const c = corto(layer); for (let i = 0; i < SEQ.length; i++) if (SEQ[i][1].test(c)) return i; return SEQ.length - 1; }
    const s = corto(layer) + ' ' + (layer.includes('::') ? '' : '');
    for (const [f, re] of REGLAS) if (re.test(s)) return f;
    return 3;
  }
  const dec = (b, T) => { const t = atob(b), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return new T(u.buffer); };

  function construir(d, opt = {}) {
    const g = new THREE.Group(), q = d.q, texs = {};
    const loader = new THREE.TextureLoader();
    const tex = id => {
      if (!id || !d.tex[id]) return null;
      if (!texs[id]) {
        const t = loader.load('data:image/jpeg;base64,' + d.tex[id]);
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
        if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
        texs[id] = t;
      }
      return texs[id];
    };
    for (const p of d.parts) {
      if (opt.sinCtx && p.ctx) continue;
      const v = dec(p.v, Int16Array), idx = dec(p.i, p.w === 2 ? Uint16Array : Uint32Array);
      const pos = new Float32Array(v.length);
      for (let i = 0; i < v.length; i++) pos[i] = v[i] / q;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeVertexNormals();
      { const n = geo.attributes.normal.array; for (let i = 0; i < n.length; i += 3) if (!(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2] > 0.5)) { n[i] = 0; n[i + 1] = 0; n[i + 2] = 1; } }
      const map = tex(p.tex);
      if (map) { // proyección en caja, 1 repetición por metro
        const n = geo.attributes.normal.array, uv = new Float32Array(pos.length / 3 * 2);
        for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
          const ax = Math.abs(n[i]), ay = Math.abs(n[i + 1]), az = Math.abs(n[i + 2]);
          if (az >= ax && az >= ay) { uv[j] = pos[i]; uv[j + 1] = pos[i + 1]; }
          else if (ax >= ay) { uv[j] = pos[i + 1]; uv[j + 1] = pos[i + 2]; }
          else { uv[j] = pos[i]; uv[j + 1] = pos[i + 2]; }
        }
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      }
      if (p.ctx) { // Higueras existente: gris translúcido para leer los apoyos
        const mc = new THREE.MeshLambertMaterial({ color: 0xc9c6c0, side: THREE.DoubleSide, transparent: true, opacity: 0.42, depthWrite: false });
        const mm = new THREE.Mesh(geo, mc); mm.userData = { ctx: true, op: 0.42 }; mm.renderOrder = -1; g.add(mm);
        if (!opt.sinAristas) { const ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), new THREE.LineBasicMaterial({ color: 0x8e8b86, transparent: true, opacity: 0.55 })); ed.userData = { ctx: true, op: 0.55 }; g.add(ed); }
        continue;
      }
      if (opt.anim && p.o) {
        const ob = dec(p.o, Uint16Array);
        geo.setAttribute('aObj', new THREE.BufferAttribute(new Float32Array(ob), 1));
        geo.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(ob.length).fill(1e6), 1));
      }
      const negro = !map && p.col[0] + p.col[1] + p.col[2] < 20;
      const col = negro ? new THREE.Color(0x5c5f64) : new THREE.Color(`rgb(${p.col[0]},${p.col[1]},${p.col[2]})`);
      const mat = new THREE.MeshLambertMaterial({ color: map ? 0xffffff : col, map, side: THREE.DoubleSide, transparent: p.op < 0.99, opacity: p.op, depthWrite: p.op >= 0.99 });
      if (opt.anim && p.o) animar(mat, opt.U);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData = { fase: fase(p.layer), capa: p.layer };
      g.add(mesh);
    }
    return g;
  }

  // cada pieza baja a su sitio cuando llega su turno (aT) y destella en rojo al colocarse
  function animar(mat, U) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uT = U.uT; sh.uniforms.uDrop = U.uDrop;
      sh.vertexShader = 'attribute float aT;\nuniform float uT;\nuniform float uDrop;\nvarying float vP;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n float pP = clamp((uT - aT) / 0.55, 0.0, 1.0); vP = pP; float eE = 1.0 - pow(1.0 - pP, 3.0); transformed.z += (1.0 - eE) * uDrop;');
      sh.fragmentShader = 'varying float vP;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (vP <= 0.0) discard;')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.2, 0.2), (1.0 - smoothstep(0.55, 1.0, vP)) * 0.75);');
    };
    mat.customProgramCacheKey = () => 'anim';
  }

  // calendario de montaje: fases en orden de obra y, dentro de cada una, pieza a pieza de abajo arriba
  function calendario(d, g, PRE = 1.4) {
    const faseObj = {};
    for (const p of d.parts) { if (p.ctx || !p.o) continue; const f = fase(p.layer), ob = dec(p.o, Uint16Array); for (const o of ob) if (!(o in faseObj)) faseObj[o] = f; }
    const porFase = {};
    for (const o in faseObj) (porFase[faseObj[o]] = porFase[faseObj[o]] || []).push(+o);
    const T = {}, tramos = []; let t = PRE;
    for (const f of Object.keys(porFase).map(Number).sort((a, b) => a - b)) {
      const L = porFase[f], ob = d.objs || {};
      // de abajo arriba y por zonas: se completa un sector antes de pasar al siguiente (la cámara puede seguirlo)
      const cel = Math.max(...d.size) / 5, hz = Math.max(1, d.size[2] / 4);
      const clave = o => { const A = ob[o] || [0, 0, 0], zc = Math.floor((A[0] + d.size[2] / 2) / hz), yc = Math.floor((A[2] + d.size[1] / 2) / cel), xc = Math.floor((A[1] + d.size[0] / 2) / cel); return [zc, yc, yc % 2 ? -xc : xc, A[0]]; };
      const K = {}; L.forEach(o => K[o] = clave(o));
      L.sort((a, b) => { const A = K[a], B = K[b]; return (A[0] - B[0]) || (A[1] - B[1]) || (A[2] - B[2]) || (A[3] - B[3]); });
      const D = Math.min(4.5, Math.max(1.3, 0.9 + 0.25 * Math.sqrt(L.length)));
      L.forEach((o, i) => { T[o] = t + (L.length > 1 ? i / (L.length - 1) : 0) * (D - 0.6); });
      tramos.push({ f, t0: t, t1: t + D, n: L.length }); t += D;
    }
    g.traverse(m => { const a = m.geometry && m.geometry.attributes.aObj; if (!a) return; const at = m.geometry.attributes.aT; for (let i = 0; i < a.count; i++) at.array[i] = T[a.array[i]] ?? PRE; at.needsUpdate = true; });
    const orden = Object.entries(T).map(([o, tt]) => [tt, +o]).sort((a, b) => a[0] - b[0]);
    return { tramos, fin: t + 0.6, orden };
  }

  // escena axonométrica: cámara ortográfica desde el suroeste
  function escena(canvas, opts = {}) {
    const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opts.keep });
    R.setPixelRatio(opts.dpr || Math.min(devicePixelRatio || 1, 2));
    if ('outputEncoding' in R) R.outputEncoding = THREE.sRGBEncoding;
    const S = new THREE.Scene();
    S.add(new THREE.HemisphereLight(0xffffff, 0xcfc8bc, 0.72));
    const sol = new THREE.DirectionalLight(0xffffff, 0.5); sol.position.set(-0.6, -1, 1.4); S.add(sol);
    const C = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
    C.up.set(0, 0, 1);
    return { R, S, C };
  }
  function encuadrar(C, R, obj, w, h, margen = 1.08, ang = -0.65, elev = 0.62, caja = null) {
    const dist = 200;
    C.position.set(Math.sin(ang) * Math.cos(elev) * dist, -Math.cos(ang) * Math.cos(elev) * dist, Math.sin(elev) * dist);
    C.lookAt(0, 0, 0); C.updateMatrixWorld();
    const box = caja || new THREE.Box3().setFromObject(obj), pts = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) pts.push(new THREE.Vector3(x, y, z).applyMatrix4(C.matrixWorldInverse));
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    let hw = (x1 - x0) / 2 * margen, hh = (y1 - y0) / 2 * margen;
    if (hw / hh > w / h) hh = hw * h / w; else hw = hh * w / h;
    C.left = cx - hw; C.right = cx + hw; C.top = cy + hh; C.bottom = cy - hh;
    C.updateProjectionMatrix(); R.setSize(w, h, false);
  }
  return { FASES, fase, corto, construir, escena, encuadrar, calendario, usar, nombres };
})();
