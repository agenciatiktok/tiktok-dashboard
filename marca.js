// [MARCA 2026-12-22] Menú ☰ en vertical (panel-pagos y mi-progreso). No tiene datos ni cálculos:
// cada opción le da click al botón que ya existe en la página.
(function () {
  const app = document.getElementById('app'), header = app && app.querySelector('header, .header');
  if (!header) return;
  const el = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
  const burger = el('button', 'vxBurger'), velo = el('div', 'vxVelo'), menu = el('nav', 'vxMenu');
  burger.type = 'button'; burger.textContent = '☰';
  burger.setAttribute('aria-label', 'Abrir menú'); burger.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Menú');
  header.prepend(burger); document.body.append(velo, menu);

  const visible = n => { for (let x = n; x && x !== app; x = x.parentElement)
    if (x.classList.contains('hidden') || x.style.display === 'none') return false; return true; };
  function cerrar() { document.body.classList.remove('vxAbierto'); burger.setAttribute('aria-expanded', 'false'); }
  function opcion(texto, actual, accion) {
    const b = el('button', ''); b.type = 'button'; b.textContent = texto;
    if (actual) b.setAttribute('aria-current', 'page');
    b.onclick = () => { cerrar(); accion(); window.scrollTo(0, 0); };
    menu.append(b);
  }
  function abrir() {
    menu.innerHTML = ['oscuro', 'claro'].map(t => '<img class="vx-' + (t === 'oscuro' ? 'osc' : 'cla') + '" src="logos/logo-horizontal-' + t + '.svg?v=20261223a" alt="VERTEX LIVE">').join('');
    // Páginas del jugador: las opciones son los botones del encabezado
    const delJugador = header.querySelectorAll('.theme-btn');
    const volver = document.getElementById('volver'); // solo existe en Mis datos y Mis batallas
    if (volver) {
      const enBatallas = location.pathname.includes('mis-batallas');
      const siSePuede = fn => () => { if (!window.Atras || !window.Atras.puedeSalir || window.Atras.puedeSalir()) fn(); };
      const ir = pagina => siSePuede(() => { location.href = pagina + location.search; });
      opcion('📈 Mi progreso', false, siSePuede(() => volver.click()));
      opcion('⚔️ Mis batallas', enBatallas, enBatallas ? () => {} : ir('mis-batallas.html'));
      opcion('📝 Mis datos', !enBatallas, enBatallas ? ir('mi-ficha.html') : () => {});
    } else if (delJugador.length) opcion(document.title.includes('MI EQUIPO') ? '👥 Mi equipo' : '📈 Mi progreso', true, () => {});
    delJugador.forEach(o => { if (visible(o)) opcion(o.textContent.trim(), false, () => o.click()); });
    app.querySelectorAll('.ppTab, #sectionTabs .sectionTab, header > .tabs > .tab').forEach(o => {
      if (!visible(o)) return;
      opcion(o.textContent.trim(), o.getAttribute('aria-selected') === 'true' || o.classList.contains('active') || o.classList.contains('on'), () => o.click());
    });
    const ayuda = document.getElementById('btnComoUsar'); // en las del jugador ya salió arriba (es .theme-btn)
    if (ayuda && !ayuda.classList.contains('theme-btn') && visible(ayuda)) opcion(ayuda.textContent.trim(), false, () => ayuda.click());
    const salir = header.querySelector(':scope > .btn-secondary:not(#btnComoUsar)') || header.querySelector('#btnSalir');
    if (salir) opcion('Salir', false, () => salir.click());
    document.body.classList.add('vxAbierto'); burger.setAttribute('aria-expanded', 'true');
  }
  burger.onclick = abrir; velo.onclick = cerrar;
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('vxAbierto')) { e.stopImmediatePropagation(); cerrar(); }
  }, true);
})();
