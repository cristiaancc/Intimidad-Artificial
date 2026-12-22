// Sonidos de la web: sintetizados al momento con Web Audio, sin archivos.
// window.SON.play(nombre, opciones) · nombres: clic, tic, abrir, cerrar, pagina, choque
(function () {
  let ctx = null, master = null, seco = null, on = true;
  try { const v = localStorage.getItem('ia-sonido'); if (v === '0') on = false; } catch (_) { }
  const ultimo = {};
  // sala: reverberación larga y suave hecha a mano, para que todo suene como en una nave
  function sala(c) {
    const n = Math.floor(c.sampleRate * 0.9), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 4) * (i < 400 ? i / 400 : 1); } }
    return b;
  }
  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      ctx = new C();
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; lp.Q.value = 0.3;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
      const out = ctx.createGain(); out.gain.value = 3.6;
      master = ctx.createGain(); master.gain.value = 1;
      const rev = ctx.createConvolver(); rev.buffer = sala(ctx);
      const wet = ctx.createGain(); wet.gain.value = 0.12; seco = ctx.createGain(); seco.gain.value = 1;
      master.connect(seco); master.connect(rev); rev.connect(wet);
      seco.connect(lp); wet.connect(lp); lp.connect(comp); comp.connect(out); out.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // nota limpia y corta, con un armónico suave (entre marimba y botón de madera)
  function nota(f, t, dur, peak, ataque = 0.004) {
    [[1, 1], [2, 0.12], [3.98, 0.03]].forEach(([m, a], k) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), d = dur / (1 + k * 1.5);
      o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak * a, t + ataque);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.05);
    });
  }
  const N = [523.25, 587.33, 659.25, 698.46, 783.99, 880];
  const S = {
    clic() { nota(587.33, ctx.currentTime, 0.18, 0.11); },
    tic(o) { const k = (o && o.k) || 0; nota(N[Math.abs(k) % N.length] * 1.0, ctx.currentTime, 0.11, 0.07, 0.003); },
    abrir() { const t = ctx.currentTime; nota(659.25, t, 0.16, 0.08); nota(880, t + 0.06, 0.22, 0.07); },
    cerrar() { const t = ctx.currentTime; nota(783.99, t, 0.14, 0.07); nota(587.33, t + 0.06, 0.2, 0.07); },
    pagina() { const t = ctx.currentTime; nota(392, t, 0.35, 0.07, 0.02); nota(523.25, t + 0.09, 0.4, 0.05, 0.02); },
    choque(o) { const k = ((o && o.i) || 0) % N.length; nota(N[k] / 2, ctx.currentTime, 0.2, 0.05, 0.006); }
  };
  const ESPERA = { tic: 50, clic: 70, choque: 220, pagina: 400, abrir: 80, cerrar: 80 };
  function play(n, o) {
    if (!on || !S[n]) return; const now = performance.now();
    if (ultimo[n] && now - ultimo[n] < (ESPERA[n] || 50)) return; ultimo[n] = now;
    if (!ac()) return; try { S[n](o); } catch (_) { }
  }
  function set(v, guardar = true) {
    on = !!v; if (guardar) try { localStorage.setItem('ia-sonido', on ? '1' : '0'); } catch (_) { }
    document.querySelectorAll('.son-btn').forEach(b => { b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on); });
    document.querySelectorAll('iframe').forEach(f => { try { f.contentWindow.postMessage({ sonido: on }, '*'); } catch (_) { } });
  }
  window.SON = { play, set, get on() { return on; } };
  addEventListener('message', e => { if (e.data && typeof e.data.sonido === 'boolean') set(e.data.sonido, false); });

  // pulsaciones: enlaces suenan a «clic»; el resto de cosas pulsables, a «tic»
  document.addEventListener('pointerdown', e => {
    if (e.button) return; const el = e.target;
    if (!(el instanceof Element) || el.closest('.son-btn')) return;
    if (el.closest('a[href]')) { play('clic'); return; }
    let x = el; while (x && x !== document.documentElement) {
      if (x.matches('button,[role=button],[role=tab],select,input,label,summary') || /pointer/.test(getComputedStyle(x).cursor)) {
        const r = x.getBoundingClientRect(); play('tic', { k: Math.floor(r.left / 37 + r.top / 53) }); return;
      }
      x = x.parentElement;
    }
  }, true);
  // ventanas flotantes que aparecen y desaparecen
  const esVentana = n => n.nodeType === 1 && n.matches && n.matches('.iv,.card,.pop,.win,.ventana,[data-ventana]');
  new MutationObserver(ms => {
    let a = 0, c = 0;
    ms.forEach(m => {
      if (m.type === 'childList') { m.addedNodes.forEach(n => esVentana(n) && a++); m.removedNodes.forEach(n => esVentana(n) && c++); }
      else if (m.attributeName === 'hidden' && m.target.matches('#ficha,[data-ventana]')) m.target.hidden ? c++ : a++;
    });
    if (a) play('abrir'); else if (c) play('cerrar');
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });

  // botón para silenciar (solo en la página principal)
  if (window.top === window) addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'son-btn';
    b.innerHTML = '<span>sonido</span>'; b.title = 'Activar o silenciar los sonidos';
    b.addEventListener('click', () => { set(!on); if (on) play('abrir'); });
    document.body.appendChild(b); set(on, false);
    addEventListener('hashchange', () => play('pagina'));
  });
})();
