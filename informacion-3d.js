/* Visores 3D de «Información de Higueras»: la vivienda de cada escena y el despiece del edificio. Necesita THREE (r128). */
(() => {
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const dec = (b, T) => { const t = atob(b), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return new T(u.buffer); };
  const cache = {};
  async function cargar(url, prog) {
    if (cache[url]) return cache[url];
    const r = await fetch(url), tot = +r.headers.get('Content-Length') || 0, rd = r.body.getReader(), tr = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; tr.push(value); n += value.length; prog && prog(n, tot); }
    return (cache[url] = JSON.parse(new TextDecoder().decode(await new Blob(tr).arrayBuffer())));
  }
  function geo(p, q) {
    const v = dec(p.v, Int16Array), pos = new Float32Array(v.length);
    for (let i = 0; i < v.length; i++) pos[i] = v[i] / q;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(dec(p.i, p.w === 2 ? Uint16Array : Uint32Array), 1));
    g.computeVertexNormals();
    const n = g.attributes.normal.array; for (let i = 0; i < n.length; i += 3) if (!(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2] > 0.5)) { n[i] = 0; n[i + 1] = 0; n[i + 2] = 1; }
    return g;
  }
  function luces(S) {
    S.add(new THREE.HemisphereLight(0xffffff, 0xd2cdc4, 0.8));
    const L = new THREE.DirectionalLight(0xffffff, 0.45); L.position.set(-0.5, -1, 1.5); S.add(L);
  }
  // cada objeto baja a su sitio en su turno (aT) y destella en rojo
  function animar(mat, U) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uT = U.uT; sh.uniforms.uDrop = U.uDrop;
      sh.vertexShader = 'attribute float aT;\nuniform float uT;\nuniform float uDrop;\nvarying float vP;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n float pP = clamp((uT - aT) / 0.5, 0.0, 1.0); vP = pP; float eE = 1.0 - pow(1.0 - pP, 3.0); transformed.z += (1.0 - eE) * uDrop;');
      sh.fragmentShader = 'varying float vP;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (vP <= 0.0) discard;')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.2, 0.2), (1.0 - smoothstep(0.5, 1.0, vP)) * 0.7);');
    };
    mat.customProgramCacheKey = () => 'anim-esc';
  }
  const base = n => String(n).replace(/\s*\(.*\)$/, '');

  /* ---------- la vivienda de una escena: cámara fija de Here y los objetos entrando ---------- */
  window.ESC3D = {
    abrir(canvas, key, est, onPick, prevKey) {
      let vivo = true, R, S, C, U, t0, fin = 10, grupo, d, mallas = [], yaw = 0, pitch = 0, drag = null, cam;
      const render = () => {
        if (!vivo) return; requestAnimationFrame(render);
        if (!R || !canvas.isConnected) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (canvas.width !== Math.round(w * R.getPixelRatio())) { R.setSize(w, h, false); C.aspect = w / h; ajusteFov(); C.updateProjectionMatrix(); }
        const T = quieto ? fin : (performance.now() - t0) / 1000;
        U.uT.value = T;
        const sw = quieto ? 0 : Math.sin(performance.now() / 1000 * 0.22) * 0.12;
        colocar(sw + yaw, pitch);
        R.render(S, C);
      };
      const ajusteFov = () => { const hf = 2 * Math.atan(18 / cam.lens); C.fov = 2 * Math.atan(Math.tan(hf / 2) / C.aspect) * 180 / Math.PI; C.fov = Math.min(C.fov, 100); };
      let P0, TG;
      const colocar = (a, b) => {
        const v = P0.clone().sub(TG), r = v.length();
        const az = Math.atan2(v.y, v.x) + a, el = Math.asin(Math.max(-1, Math.min(1, v.z / r))) + b;
        C.position.set(TG.x + r * Math.cos(el) * Math.cos(az), TG.y + r * Math.cos(el) * Math.sin(az), TG.z + r * Math.sin(el));
        C.lookAt(TG);
      };
      (async () => {
        try {
          d = await cargar('info/' + key + '.json', (n, t) => { est.textContent = 'Cargando la vivienda… ' + (n / 1e6).toFixed(1) + (t ? ' de ' + (t / 1e6).toFixed(1) : '') + ' MB'; });
        } catch (e) { est.textContent = 'No se ha podido cargar la vivienda.'; return; }
        if (!vivo) return;
        est.hidden = true;
        R = new THREE.WebGLRenderer({ canvas, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setClearColor(0xffffff);
        S = new THREE.Scene(); luces(S);
        U = { uT: { value: 0 }, uDrop: { value: 0.9 } };
        grupo = new THREE.Group(); S.add(grupo);
        // calendario: lo heredado de la escena anterior entra rápido; lo nuevo, uno a uno
        const INFO = window.INFO, objs = d.objs, ids = Object.keys(objs).map(Number);
        const previo = {};
        if (prevKey) { Object.assign(previo, INFO.muebles[prevKey] || {}); Object.entries(INFO.objetos[prevKey] || {}).forEach(([k, v]) => previo[k] = (previo[k] || 0) + v); }
        const vistos = {}, her = [], nue = [];
        ids.filter(i => objs[i][1] === 'mueble' || objs[i][1] === 'objeto').sort((a, b) => (objs[a][1] === 'mueble' ? 0 : 1) - (objs[b][1] === 'mueble' ? 0 : 1) || objs[a][2] - objs[b][2] || objs[a][3] - objs[b][3])
          .forEach(i => { const n = base(objs[i][0]); vistos[n] = (vistos[n] || 0) + 1; (vistos[n] <= (previo[n] || 0) ? her : nue).push(i); });
        const T = {};
        her.forEach((i, k) => T[i] = 0.25 + (her.length > 1 ? k / (her.length - 1) : 0) * 1.1);
        const paso = Math.min(0.22, 8 / Math.max(1, nue.length)), t1 = her.length ? 1.9 : 0.4;
        nue.forEach((i, k) => T[i] = t1 + k * paso);
        fin = t1 + nue.length * paso + 0.6;
        for (const p of d.parts) {
          const g = geo(p, d.q);
          const anim = p.kind === 'mueble' || p.kind === 'objeto';
          let mat;
          const col = new THREE.Color(`rgb(${p.col[0]},${p.col[1]},${p.col[2]})`);
          mat = new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide, transparent: p.op < 1, opacity: p.op, depthWrite: p.op >= 1 });
          if (anim) {
            const ob = dec(p.o, Uint16Array), aT = new Float32Array(ob.length);
            for (let i = 0; i < ob.length; i++) aT[i] = T[ob[i]] ?? 0.2;
            g.setAttribute('aT', new THREE.BufferAttribute(aT, 1)); g.setAttribute('aObj', new THREE.BufferAttribute(new Float32Array(ob), 1));
            animar(mat, U);
          }
          const m = new THREE.Mesh(g, mat); grupo.add(m); if (anim) mallas.push(m);
        }
        cam = d.camara || { pos: [0, -6, 1.6], dir: [0, 1, -0.1], lens: 16 };
        C = new THREE.PerspectiveCamera(70, 1.5, 0.05, 400); C.up.set(0, 0, 1);
        P0 = new THREE.Vector3(...cam.pos); TG = P0.clone().add(new THREE.Vector3(...cam.dir).multiplyScalar(4.5));
        ajusteFov(); colocar(0, 0);
        t0 = performance.now() + 150;
        render();
        // girar arrastrando; pulsar un mueble abre su ficha
        let mov = false;
        canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, a: yaw, b: pitch }; mov = false; canvas.setPointerCapture(e.pointerId); });
        canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) mov = true; yaw = drag.a - dx / 260; pitch = Math.max(-0.5, Math.min(0.35, drag.b + dy / 400)); });
        const fin2 = e => {
          if (drag && !mov && onPick) {
            const r = canvas.getBoundingClientRect(), ray = new THREE.Raycaster();
            ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, C);
            const hit = ray.intersectObjects(mallas, false).find(h => (h.object.geometry.attributes.aT.array[h.face.a] ?? 0) <= U.uT.value);
            if (hit) { const id = hit.object.geometry.attributes.aObj.array[hit.face.a], o = objs[id]; if (o) onPick(o[1] === 'mueble' ? o[0] : null, base(o[0]), e.clientX, e.clientY); }
          }
          drag = null;
        };
        canvas.addEventListener('pointerup', fin2); canvas.addEventListener('pointercancel', () => drag = null);
      })();
      return { repetir() { t0 = performance.now(); }, cerrar() { vivo = false; if (R) { R.dispose(); R.forceContextLoss && R.forceContextLoss(); } } };
    }
  };

  /* ---------- despiece del edificio: gira despacio; la vivienda de la escena se ilumina ---------- */
  const COL = { estructura: 0xb8b5ae, CUBIERTA: 0x935333 };
  const ESC_COL = ['#b5c06d', '#396c6a', '#e8341c', '#dd7f9e', '#292b75', '#b0a26a', '#42371f'];
  let DS = null;
  window.DESP3D = {
    async abrir(canvas, tip, i) {
      if (DS) { DS.vivo = true; DS.loop(); this.escena(i); return; }
      DS = { vivo: true, sel: i };
      const est = canvas.parentElement.querySelector('.ev-est');
      let d;
      try { d = await cargar('info/despiece.json', (n, t) => { est.textContent = 'Cargando el edificio… ' + (n / 1e6).toFixed(1) + (t ? ' de ' + (t / 1e6).toFixed(1) : '') + ' MB'; }); }
      catch (e) { est.textContent = 'No se ha podido cargar el edificio.'; return; }
      est.hidden = true;
      const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      const S = new THREE.Scene(); luces(S);
      const G = new THREE.Group(); S.add(G);
      const vols = [], piezas = [];
      const rot = {}; (d.rotulos || []).forEach(r => { if (r.t) rot[r.capa.split('::').pop()] = r.t; });
      for (const p of d.parts) {
        const g = geo(p, d.q), capa = p.capa, leaf = capa.split('::').pop();
        let col, op = 1, vol = capa.startsWith('VOLUMENES');
        if (vol) { const k = +(/E(\d)/.exec(leaf) || [0, 1])[1] - 1; col = new THREE.Color(ESC_COL[k]); op = 0.28; }
        else if (capa.startsWith('INSTALACIONES') || capa === 'TROZO') col = new THREE.Color(`rgb(${p.col[0]},${p.col[1]},${p.col[2]})`);
        else col = new THREE.Color(capa === 'CUBIERTA' ? COL.CUBIERTA : COL.estructura);
        const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide, transparent: vol, opacity: op, depthWrite: !vol }));
        const nombre = vol ? (window.INFO.escenas[+(/E(\d)/.exec(leaf) || [0, 1])[1] - 1] || {}).key : null;
        m.userData = { capa, txt: vol ? null : (rot[leaf] || leaf.charAt(0) + leaf.slice(1).toLowerCase()), vol: nombre };
        G.add(m); piezas.push(m); if (vol) vols.push(m);
      }
      const C = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000); C.up.set(0, 0, 1);
      const sz = d.size, R0 = Math.hypot(sz[0], sz[1]) / 2;
      const fit = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
        R.setSize(w, h, false);
        const hh = Math.max(sz[2] * 0.56 + R0 * 0.3, R0 * 1.05 * h / w) * 1.02;
        C.left = -hh * w / h; C.right = hh * w / h; C.top = hh; C.bottom = -hh; C.updateProjectionMatrix();
      };
      C.position.set(-160, -200, 120); C.lookAt(0, 0, 0);
      new ResizeObserver(fit).observe(canvas); fit();
      let giro = -0.4, ult = 0, arr = null;
      DS.loop = () => {
        if (!DS.vivo) return; requestAnimationFrame(DS.loop);
        const now = performance.now(), dt = ult ? Math.min(0.1, (now - ult) / 1000) : 0; ult = now;
        if (!quieto && !arr) giro += dt * 0.09;
        G.rotation.z = giro; R.render(S, C);
      };
      this.escena = k => { DS.sel = k; vols.forEach((m, j) => { const on = m.userData.vol === (window.INFO.escenas[k] || {}).key; m.material.opacity = on ? 0.95 : 0.22; m.renderOrder = on ? 2 : 1; }); };
      this.escena(i);
      // arrastrar para girar; pasar el ratón nombra la pieza
      const ray = new THREE.Raycaster();
      canvas.addEventListener('pointerdown', e => { arr = { x: e.clientX, g: giro }; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener('pointermove', e => {
        if (arr) { giro = arr.g + (e.clientX - arr.x) / 180; return; }
        const r = canvas.getBoundingClientRect();
        ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, C);
        const h = ray.intersectObjects(piezas, false)[0];
        if (h) { const u = h.object.userData; tip.hidden = false; tip.textContent = u.vol ? 'Vivienda de la escena ' + u.vol : u.txt; tip.style.left = (e.clientX - r.left + 12) + 'px'; tip.style.top = (e.clientY - r.top + 12) + 'px'; }
        else tip.hidden = true;
      });
      const up = () => arr = null; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('pointerleave', () => tip.hidden = true);
      DS.loop();
    },
    escena() {},
    pausa() { if (DS) DS.vivo = false; }
  };
})();
