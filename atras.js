// [V46 2026-12-21] Escape = "Cancelar" y flecha de atrás = un paso atrás (ventana -> pestaña -> salir)
// Cada página registra sus "capas" de abajo hacia arriba. El historial lleva una entrada por capa abierta.
(function(){
  const capas = [];
  let hist = 0, volviendo = false, sinVentana = null;
  if (history.state && history.state.nx) history.replaceState(null, ''); // tras recargar, el historial empieza en cero
  const $ = id => document.getElementById(id);
  const abiertas = () => capas.filter(c => { try { return !!c.abierta(); } catch(e) { return false; } });

  function sync(){
    for (const c of capas) if (c.sucio && !abiertas().includes(c)) c.sucio = false;
    if (volviendo) return;
    const d = abiertas().length;
    if (d > hist) { for (let i = hist + 1; i <= d; i++) history.pushState({nx:i}, ''); hist = d; }
    else if (d < hist) { volviendo = true; history.go(d - hist); }
  }

  function cerrar(c){
    if (c.sucio && !window.confirm('Tienes cambios sin guardar. ¿Cerrar y perderlos?')) return false;
    c.sucio = false; c.cerrar(); return true;
  }

  window.addEventListener('popstate', e => {
    hist = (e.state && e.state.nx) || 0;
    if (volviendo) { volviendo = false; sync(); return; }
    let a = abiertas();
    while (a.length > hist) {
      if (!cerrar(a[a.length - 1])) break;
      const b = abiertas();
      if (b.length >= a.length) break;
      a = b;
    }
    sync();
  });

  // Escape solo cierra ventanas (no cambia de pestaña). Si hay una lista de sugerencias abierta, cierra primero la lista.
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.repeat || e.isComposing) return;
    if (document.body.classList.contains('vxAbierto')) return; // [MARCA] con el menú ☰ abierto, Escape solo cierra el menú
    if (document.querySelector('.ac.on, #bcAc.on, #bcRivAc.on') && e.target.tagName === 'INPUT') return;
    const a = abiertas(), c = a[a.length - 1];
    if (!c || !c.ventana) { if (sinVentana) { e.preventDefault(); sinVentana(); } return; }
    e.preventDefault();
    if (c.pagina && hist) { history.back(); return; } // popstate pregunta y sale
    cerrar(c); sync();
  }, true);

  // Marca "hay algo escrito" solo en ventanas con formulario
  const tocado = e => {
    if (!e.isTrusted) return;
    let pagina = false;
    for (const c of capas) if (c.form && $(c.form) && $(c.form).contains(e.target) && (c.pagina || abiertas().includes(c))) { c.sucio = true; pagina = pagina || !!c.pagina; }
    if (pagina) sync(); // una página con algo escrito no cambia el DOM: hay que avisar al historial
  };
  document.addEventListener('input', tocado, true);
  document.addEventListener('change', tocado, true);

  let pendiente = false;
  new MutationObserver(() => {
    if (pendiente) return;
    pendiente = true;
    queueMicrotask(() => { pendiente = false; sync(); });
  }).observe(document.documentElement, {subtree:true, childList:true, attributes:true, attributeFilter:['class','style','aria-selected']});

  // Página que es un formulario (Mis datos, Pedir batalla): Escape o atrás regresan; si hay algo escrito, preguntan antes.
  function formulario(form, salir){
    const c = { pagina:true, ventana:true, form:form, abierta:() => !!c.sucio, cerrar:salir };
    capas.push(c); sinVentana = salir;
  }

  // [2026-12-23] "← Volver" (Mis datos y Mis batallas): pregunta si hay algo sin guardar, igual que el menú ☰
  let saliendo = false; // ya dijo que sí: no preguntar dos veces
  window.addEventListener('pageshow', () => { saliendo = false; });
  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('#volver') && !window.Atras.puedeSalir()) e.preventDefault();
  }, true);

  window.Atras = {
    capa(c){ capas.push(c); },
    formulario,
    // [MARCA] antes de salir por el menú ☰: si hay algo escrito sin guardar, pregunta
    puedeSalir(){
      if (saliendo || !capas.some(c => c.pagina && c.sucio)) return true;
      return saliendo = window.confirm('Tienes cambios sin guardar. ¿Salir y perderlos?');
    },
    // [2026-12-23] botón "Cancelar" de una ventana con formulario: mismo aviso que Escape. true = ya se puede cerrar
    cancelar(form){ const c = capas.find(x => x.form === form && abiertas().includes(x)); return !c || cerrar(c); },
    limpio(){ for (const c of capas) if (c.pagina) c.sucio = false; sync(); } // ya se guardó
  };
})();
