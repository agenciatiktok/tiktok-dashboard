// =====================================================================
// como-usar.js — [2026-12-23] "❓ Cómo usar" dentro de la página + aviso mensual del regalo.
// Lo cargan mi-progreso, index, panel-pagos y batallas-operador, DESPUÉS de comun.js y atras.js.
//
//  - Se abre encima de la misma página: el enlace personal (token) no viaja a otro lado.
//  - [V53] "equipo" es la página Mi equipo, que ven los jugadores con llave propia.
//  - Sin base de datos: no lee ni guarda nada en Supabase. No recibe el token.
//  - Un solo texto por rol. Lo único que cambia con la marca es "Toca ☰" o "Toca el botón".
//  - Los ejemplos son dibujos hechos con HTML y datos inventados: no hay imágenes que actualizar.
//  - NO poner metas, montos, porcentajes ni diamantes de nadie en estos textos.
//
//  Plazo del regalo (decisión de Ángel, 2026-12-23):
//    se entrega del 20 al 30 del mes siguiente y se reclama hasta el último día del mes
//    siguiente a la entrega. La página muestra la fecha YA calculada, no la regla.
//
//  Si cambia el TEXTO del aviso, sube VERSION_AVISO: así todos lo vuelven a ver una vez.
// =====================================================================
(function () {
  const VERSION_AVISO = '1';
  const LLAVE = 'aviso_visto';
  const WHATSAPP = 'https://wa.me/5215659842514';
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  // ---------- fechas ----------
  function hoy() { // año y mes de hoy en Mérida (mes: 0 a 11)
    try {
      const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Merida', year: 'numeric', month: '2-digit' }).format(new Date()).split('-').map(Number);
      if (p[0] > 2000 && p[1] >= 1 && p[1] <= 12) return { y: p[0], m: p[1] - 1 };
    } catch (e) { /* respaldo abajo */ }
    const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() };
  }
  const mas = (f, n) => { const t = f.y * 12 + f.m + n; return { y: Math.floor(t / 12), m: t % 12 }; };
  const ultimoDia = f => new Date(f.y, f.m + 1, 0).getDate();
  function plazo(f) { // f = mes en que se ganó el regalo
    const e = mas(f, 1), r = mas(f, 2);
    return { mes: MES[f.m], entrega: `del 20 al ${Math.min(30, ultimoDia(e))} de ${MES[e.m]}`, limite: `${ultimoDia(r)} de ${MES[r.m]}` };
  }
  const cerrado = () => mas(hoy(), -1); // el último mes cerrado, no el que está en curso

  // ---------- aviso: una vez al mes por persona, y otra si cambia el texto ----------
  // quien = 'j' + id del jugador, o 'c' + contrato. Nunca el token.
  const sello = () => { const h = hoy(); return `${h.y}-${h.m + 1}|${VERSION_AVISO}`; };
  function leer() {
    for (const s of ['localStorage', 'sessionStorage']) {
      try { const o = JSON.parse(window[s].getItem(LLAVE) || 'null'); if (o && typeof o === 'object') return o; } catch (e) { /* siguiente */ }
    }
    return {};
  }
  function visto(quien) { return !!quien && leer()[quien] === sello(); }
  function marcar(quien) {
    if (!quien) return;
    const o = leer(), s = sello(), limpio = {};
    Object.keys(o).forEach(k => { if (o[k] === s) limpio[k] = s; }); // lo de otros meses ya no sirve
    limpio[quien] = s;
    for (const a of ['localStorage', 'sessionStorage']) {
      try { window[a].setItem(LLAVE, JSON.stringify(limpio)); return; } catch (e) { /* siguiente */ }
    }
  }
  function lineasAviso(tipo) {
    const p = plazo(cerrado()), eq = tipo === 'equipo';
    return [
      ['🎁', `${eq ? `El regalo de <b>${p.mes}</b> de tus jugadores` : `Tu regalo de <b>${p.mes}</b>`} se entrega <b>${p.entrega}</b>.`],
      ['⚠️', `Si no ${eq ? '' : 'te '}llega, reclámalo hasta el <b>${p.limite}</b>. Después se pierde. No se junta con otros meses.`],
      ['💬', `¿Algo mal o dudas? ${eq ? 'Avisa a tu manager. Si no tienes, a la agencia.' : 'Avisa a tu agente.'}`]
    ];
  }
  function pintarAviso(id, tipo) {
    const el = document.getElementById(id);
    if (!el) return;
    estilos();
    el.innerHTML = lineasAviso(tipo).map(l => `<p class="cu-av"><span aria-hidden="true">${l[0]}</span><span>${l[1]}</span></p>`).join('')
      + `<button type="button" class="cu-link">❓ Ver cómo usar tu página</button>`;
    el.querySelector('.cu-link').onclick = () => abrir(tipo);
  }

  // ---------- dibujos de ejemplo (datos inventados) ----------
  const dib = (texto, html) => `<div class="cu-dib" role="img" aria-label="Ejemplo: ${texto}">${html}</div>`;
  const bt = (t, c) => `<span class="cu-bt ${c || ''}">${t}</span>`;
  const campo = (e, v) => `<span class="cu-ca"><small>${e}</small><span>${v}</span></span>`;
  const menu = (xs) => conMenu()
    ? dib('menú con ' + xs.map(x => x.replace(/^\S+ /, '')).join(', '), `<span class="cu-menu">${bt('☰', 'cu-hamb')}${xs.map(x => bt(x)).join('')}</span>`)
    : dib('botones ' + xs.map(x => x.replace(/^\S+ /, '')).join(', '), `<span class="cu-fila">${xs.map(x => bt(x)).join('')}</span>`);
  const TARJETA = dib('tarjeta de un mes parcial con días, horas y diamantes',
    `<span class="cu-fila cu-sep"><b>Diciembre 2026</b>${bt('Parcial', 'cu-ama')}</span><span class="cu-tres">${campo('Días', '6')}${campo('Horas', '12h 10min')}${campo('💎 Diamantes', '31,000')}</span>
     <span class="cu-falta">⏳ Faltan <i></i> días y/o <i></i> h para calificar.</span>`);
  const TABLA = dib('tabla de jugadores con sus días y horas',
    '<table><tr><th>Usuario</th><th>Días</th><th>Horas</th></tr><tr><td>jugador_uno</td><td>15</td><td>36h 10min</td></tr><tr><td>jugador_dos</td><td>12</td><td>28h 10min</td></tr></table>');

  // ---------- textos por rol ----------
  const conMenu = () => !!document.querySelector('.vxBurger') && window.matchMedia('(max-width:760px)').matches;
  const ir = x => conMenu() ? `Toca <b>☰</b> → <b>${x}</b>` : `Toca el botón <b>${x}</b>`;
  const SALIR = 'Si usas un celular prestado, toca <b>Salir</b> al terminar.';
  const INICIO = eq => dib('botones de la pantalla de inicio', `<span class="cu-fila">${['⚔️ Batallas', '💵 Pagos de mis jugadores', '👥 Copiar enlace de mi grupo'].concat(eq ? ['🤝 Mi equipo'] : []).map(x => bt(x)).join('')}</span>`);

  const ROLES = {
    jugador: () => ({
      titulo: 'Tu página de jugador', dudas: 'Escríbele a tu agente.', reglas: 'jugador', estados: 'jugador', ofrece: true,
      pasos: [
        ['Entra con tu enlace', 'Ábrelo en tu celular. Una vez al mes sale un aviso: léelo y toca <b>Entendido</b>. <b>El enlace es solo tuyo: no lo compartas.</b>', ''],
        ['Mira cómo vas', `Cada quien tiene su propia meta. Tu avance sale en la tarjeta del mes. <b>¿Dudas de tu meta? Pregúntale a tu agente.</b>
          <span class="cu-dos"><span>${bt('Parcial', 'cu-ama')} es un avance: puede cambiar.</span><span>${bt('Cerrado', 'cu-cia')} es lo que cuenta.</span></span>`, TARJETA],
        ['Encuentra lo demás', conMenu() ? 'Toca <b>☰</b> arriba a la izquierda. Ahí están <b>Mis batallas</b> y <b>Mis datos</b>.' : 'Los botones <b>Mis batallas</b> y <b>Mis datos</b> están arriba de tu página.', menu(['⚔️ Mis batallas', '📝 Mis datos'])],
        ['Llena tus datos', `${ir('Mis datos')}. Pon tu nombre para el póster, tu país y tu horario. Es opcional. Al terminar, toca <b>Guardar</b>.`,
          dib('nombre para el póster y país', campo('Nombre para tu póster', 'Jugador Ejemplo') + campo('País y estado', '🇲🇽 México - Yucatán'))],
        ['Pide una batalla', `${ir('Mis batallas')}. Elige fecha, zona y hora (<b>la hora es obligatoria</b>) y toca <b>Pedir batalla</b>. Queda <b>pendiente</b> hasta que la atiendan.`,
          dib('fecha, zona y hora de la batalla', campo('Fecha', '28/12/2026') + campo('Tu zona', 'México - Yucatán') + campo('Hora', '8:00 PM') + bt('Pedir batalla', 'cu-lleno'))]
      ]
    }),
    equipo: () => ({ // página "Mi equipo" (index): la ven los jugadores [V53]
      titulo: 'Así va tu equipo', dudas: 'Escríbele a tu agente.', reglas: '',
      pasos: [
        ['Mira cómo van todos', `Ahí salen los días y las horas de cada quien. Para encontrar a alguien, escribe su usuario en el buscador.`, TABLA],
        ['Elige el mes', '<b>Mes en curso</b> es un avance: puede cambiar. Lo que cuenta es <b>Mes cerrado</b>.', dib('botones de meses', `<span class="cu-fila">${bt('Diciembre 2026')}${bt('Noviembre 2026')}</span>`)],
        ['El enlace cambia cada mes', 'Cambia con cada cierre de mes. Cuando ya no abra, pídele el nuevo a tu agente. <b>Lo tuyo (tu regalo y tus batallas) está en tu enlace personal.</b>', '']
      ]
    }),
    agente: () => ({
      titulo: 'Tu página de agente', dudas: 'Escríbele a tu manager. Si no tienes, a la agencia.', reglas: 'equipo', estados: 'agente',
      pasos: [
        ['Entra con tu enlace', `Ábrelo en tu celular: queda guardado ahí. <b>El enlace es solo tuyo: no lo mandes a grupos ni a tus jugadores.</b> ${SALIR} Al entrar ves <b>¿Qué quieres hacer?</b>: toca un botón. Para regresar, toca <b>← Inicio</b>.`, INICIO(false)],
        ['Revisa a tus jugadores', `Toca <b>💵 Pagos de mis jugadores</b>. Ahí ves los días y las horas de cada uno. Arriba, en <b>Periodo</b>, eliges la fecha. Si el mes no ha cerrado, es un avance: puede cambiar.
          <span class="cu-ojo">¿Ves <b>“No pagado”</b>? Márcalo solo si TÚ entregas el regalo y ya lo entregaste, en el mes cerrado. Si lo entrega alguien más, no lo toques.</span>`, TABLA],
        ['Mándale su enlace a cada quien', 'En esa misma pantalla, toca <b>📋 Copiar</b> en el jugador (en computadora está al final de su renglón). Pégalo en el <b>chat privado</b> de ese jugador, <b>nunca en un grupo</b>. <b>Antes de enviarlo, revisa que diga el usuario de ese jugador.</b> Ahí ve su avance, llena sus datos y pide batallas.<span class="cu-ojo">👥 <b>¿Quieres que vean cómo van todos?</b> En el Inicio, toca <b>Copiar enlace de mi grupo</b>. <b>Ese sí va en tu grupo.</b> Cambia con cada cierre de mes. Si alguien se va antes, toca <b>Cambiarlo ahora</b> (está en Pagos).</span>',
          dib('botón Copiar de un jugador', campo('jugador_uno', bt('📋 Copiar')))],
        ['Pide una batalla', `Toca <b>⚔️ Batallas</b> → <b>+ Pedir batalla</b>. Pon la fecha y la hora: <b>las dos son obligatorias</b>. Pídela con tiempo: la página te dice el mínimo. <b>¿Ya tienes rival?</b> Ponlo y confírmala tú. Si no, un operador lo busca.`,
          dib('jugador y fecha de la batalla', campo('Jugador', '@jugador_uno') + campo('Fecha', '28/12/2026') + campo('Hora del país del jugador', '8:00 PM'))],
        ['Entiende tu pago', `En el Inicio, arriba, toca <b>Ver explicación de tu pago</b>: ahí dice de dónde sale.`, dib('botón Ver explicación de tu pago', bt('📄 Ver explicación de tu pago'))]
      ]
    }),
    manager: () => ({
      titulo: 'Tu página de manager', dudas: 'Escríbele a la agencia.', reglas: 'equipo', estados: 'agente',
      pasos: [
        ['Entra con tu enlace', `Ábrelo en tu celular: queda guardado ahí. <b>El enlace es solo tuyo: no lo mandes a grupos, a tus agentes ni a tus jugadores.</b> ${SALIR} Al entrar ves <b>¿Qué quieres hacer?</b>: toca un botón. Para regresar, toca <b>← Inicio</b>.`, INICIO(true)],
        ['Mira a tu equipo', `Toca <b>🤝 Mi equipo</b>. Sale una tarjeta por agente: cuántos cumplen y cuántos faltan. Toca <b>Ver</b> para ver a cada jugador. Siempre es el mes en curso.
          <span class="cu-ojo"><b>Cumplen:</b> ya generan comisión para el agente. El regalo del jugador va aparte.</span>
          <b>Lo que gana un agente es privado: no lo compartas con otro.</b>`,
          dib('tarjeta de un agente con 8 jugadores, 5 cumplen y 3 faltan', `<b>Agente Uno</b><span>8 jugadores · ✔ 5 cumplen · ◷ 3 faltan</span><span class="cu-fila">${bt('Abrir contrato')}${bt('Ver', 'cu-lleno')}</span>`)],
        ['Marca el regalo que ya entregaste', `Toca <b>💵 Pagos de mis jugadores</b>. <span class="cu-ojo"><b>Arriba, en Periodo, elige el mes CERRADO que pagaste.</b> La página abre en el mes en curso: ese no lo marques.</span>
          En cada jugador busca <b>Regalo pagado</b> (en computadora, desliza la tabla a la derecha). <b>Márcalo solo cuando ya lo entregaste:</b> queda guardado con la fecha y el jugador lo ve en su página. ¿Te equivocaste? Tócalo otra vez y corrígelo.`,
          dib('periodo cerrado y botones No pagado y Pagado', campo('Periodo', '30 nov 2026') + campo('Regalo pagado', bt('⬜ No pagado') + ' ' + bt('✅ Pagado', 'cu-cia')))],
        ['Si tú le pagas a tu agente', `La entrega te toca a ti. Cuando ya se la hiciste, ve a <b>Mi equipo</b> → <b>Abrir contrato</b>, <b>elige el mes cerrado que pagaste</b> y márcala arriba, en el Inicio de ese contrato. Tu agente lo ve en su página.
          <span class="cu-ojo">¿También entregas los regalos de sus jugadores? Márcalos ahí mismo, en <b>Pagos de sus jugadores</b>.</span>`, ''],
        ['Enlaces y batallas', 'En <b>Pagos de mis jugadores</b>, el botón <b>📋 Copiar</b> da el enlace de cada jugador: mándalo a su <b>chat privado</b> y <b>revisa antes que diga su usuario</b>. En <b>⚔️ Batallas</b> puedes pedir una batalla: la fecha y la hora son obligatorias.<span class="cu-ojo">👥 <b>¿Quieres que vean cómo van todos?</b> En el Inicio, toca <b>Copiar enlace de mi grupo</b>. <b>Ese sí va en tu grupo.</b> Cambia con cada cierre de mes. Si alguien se va antes, toca <b>Cambiarlo ahora</b> (está en Pagos).</span>', '']
      ]
    }),
    operador: () => ({
      titulo: 'Tu página de operador', dudas: 'Escríbele a la agencia.', reglas: '', estados: 'operador',
      pasos: [
        ['Entra con tu token', `Queda guardado en este dispositivo. <b>Es solo tuyo: no lo compartas.</b> ${SALIR}`, ''],
        ['Empieza por “Por atender”', 'La página abre ahí y se actualiza sola. Primero salen las que ya tienen rival y falta confirmar. Para ver solo un grupo, toca <b>Falta rival</b> o <b>Falta confirmar</b>.', dib('filtros Por atender, Falta rival y Falta confirmar', `<span class="cu-fila">${bt('⚠️ Por atender 3', 'cu-ama')}${bt('🔎 Falta rival 2')}${bt('🟢 Falta confirmar 1')}</span>`)],
        ['El botón grande es lo que sigue', 'Cada batalla trae un botón grande: tócalo y listo. Lo demás está en <b>✏️ Editar, cancelar y más</b>.', ''],
        ['Busca rival', 'Toca <b>📋 Copiar mensaje para buscar rival</b> y pégalo en tu grupo de WhatsApp. Cuando lo publiques, toca <b>📣 Ya lo publiqué</b>. Para pedir apoyo con todas las que faltan, toca <b>📣 Copiar: faltan rivales</b>.', dib('botones Copiar mensaje y Ya lo publiqué', `<span class="cu-fila">${bt('📋 Copiar mensaje para buscar rival', 'cu-cia')}${bt('📣 Ya lo publiqué')}</span>`)],
        ['Pon el rival y confirma', `Toca <b>🔎 Ponerle rival</b> (o <b>Ya tengo rival</b>), pon el rival y la hora: el estatus cambia solo a <b>Confirmada</b>. Toca <b>Guardar</b>. Si el rival todavía no acepta, regrésalo a <b>Pendiente</b>.
          <span class="cu-ojo"><b>¿El rival es de la agencia?</b> Elige “Es de la agencia” y tócalo en la lista. Si lo escribes como de fuera, no sale en los avisos.<br><b>¿No es de la agencia?</b> Basta con su nombre. Si no lo sabes, déjalo vacío y queda como “Rival de fuera”.</span>
          La hora se pone en la del país del jugador; la página muestra también la de México.`,
          dib('rival de la agencia elegido de la lista', campo('Rival', 'Es de la agencia') + campo('Rival de la agencia', '@jugador_dos ✔'))],
        ['Ciérrala', 'Cuando pase la batalla, toca <b>🏁 Marcar como hecha</b>, solo si sí se hizo. Si ya no va, abre <b>Editar, cancelar y más</b> y toca <b>Cancelar</b>. No la dejes abierta.', dib('botón Marcar como hecha', `<span class="cu-fila">${bt('🏁 Marcar como hecha')}</span>`)],
        ['Mira quién ya cumplió', 'Entra a <b>Jugadores</b>. Toca un líder para ver a sus agentes, y un agente para ver a sus jugadores. Cada uno dice si <b>cumple</b> el mínimo de días y horas o cuánto <b>le falta</b>. Para un solo jugador, usa <b>Buscar</b>.', dib('un líder con 31 de 40 jugadores que cumplen', `<span>▼ <b>Líder Uno</b> · 31 de 40 cumplen</span><span>▶ <b>Agente Uno</b> · 9 de 12 cumplen</span>`)]
      ]
    })
  };

  // ---------- qué significa cada estado de una batalla [2026-12-28] ----------
  // Los nombres e íconos son los que ve cada rol en su página. Si cambian allá, se cambian aquí y en las guías de agentes.
  const ESTADOS = {
    jugador: [
      ['⏳', 'Pendiente', 'Ya la pediste. Todavía falta algo: rival, hora o que la confirmen.'],
      ['⚠️', 'Sin rival por ahora', 'Te estamos buscando rival.'],
      ['✅', 'Confirmada', 'Ya hay rival y hora. Prepárate para ese día.'],
      ['🏁', 'Hecha', 'Ya pasó y sí se hizo.'],
      ['🚫', 'Cancelada', 'Ya no va.']],
    agente: [
      ['⏳', 'Pendiente', 'Todavía falta algo: rival, hora o confirmarla. La puedes cambiar o cancelar.'],
      ['🔎', 'Buscando rival', 'Un operador le está buscando rival. Para cambios, avísale.'],
      ['✅', 'Confirmada', 'Ya hay rival y hora. Ya no se cambia: solo la cancelas si tú la confirmaste.'],
      ['🏁', 'Hecha', 'Ya pasó y sí se hizo.'],
      ['✖', 'Cancelada', 'Ya no va.']],
    operador: [
      ['⏳', 'Pendiente', 'Todavía falta algo: rival, hora o que el rival acepte.'],
      ['🔎', 'Sin rival', 'Se sigue buscando rival. No la uses si ya hay uno, aunque sea de fuera.'],
      ['✅', 'Confirmada', 'Ya hay rival y hora. En esta página ninguna se guarda sin hora.'],
      ['🏁', 'Hecha', 'Ya pasó y sí se hizo.'],
      ['✖', 'Cancelada', 'Ya no va.']]
  };
  function estadosHtml(cual) {
    if (!cual) return '';
    return `<section id="cuEstados"><h3>⚔️ Qué significa cada estado de una batalla</h3>
      <ul class="cu-lista">${ESTADOS[cual].map(x => `<li><span aria-hidden="true">${x[0]}</span><span><b>${x[1]}.</b> ${x[2]}</span></li>`).join('')}</ul></section>`;
  }

  function reglasHtml(tipo) {
    if (!tipo) return '';
    const eq = tipo === 'equipo', a = plazo(mas(cerrado(), -1)), b = plazo(cerrado());
    const linea = p => `<li><b>${p.mes[0].toUpperCase() + p.mes.slice(1)}:</b> se entrega ${p.entrega}. Se reclama hasta el <b>${p.limite}</b>.</li>`;
    return `<section class="cu-reglas" id="cuReglas"><h3>📋 Las reglas completas</h3>
      <p><b>📅 Datos.</b> Se actualizan varias veces al mes. La página dice hasta qué día van. Revísalos y avisa pronto si algo no cuadra.</p>
      <p><b>🎁 Regalos.</b> ${eq ? 'Los de tus jugadores se entregan' : 'Se entregan'} al mes siguiente:</p><ul>${linea(a)}${linea(b)}</ul>
      <p><b>⚠️ No se juntan.</b> El regalo de un mes no se suma con el de otro. Si no se reclama a tiempo, se pierde.</p></section>`;
  }

  // ---------- qué te ofrecemos (solo jugador) [2026-12-23] ----------
  // Textos de los flyers 1 y 3, generales: sin metas, montos, % ni forma de pago (cada jugador tiene la suya).
  // La clase es sábados 2:00 PM de México. Si cambia, se cambia aquí Y en config_global (clase_semanal_dia / clase_semanal_hora, que usa Muse).
  const CLASE = { dia: 6, horaUTC: 20 }; // 2:00 PM CDMX = 20:00 UTC todo el año (México ya no cambia de horario)
  function claseAqui() { // la próxima clase en la hora del celular; vacío si es la misma de México o si no se puede saber
    try {
      const d = new Date(); d.setUTCHours(CLASE.horaUTC, 0, 0, 0);
      d.setUTCDate(d.getUTCDate() + (CLASE.dia - d.getUTCDay() + 7) % 7);
      const f = z => new Intl.DateTimeFormat('es-MX', { weekday: 'long', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: z }).formatToParts(d);
      const v = (p, t) => (p.find(x => x.type === t) || {}).value || '';
      const txt = z => { const p = f(z); return `${v(p, 'weekday')} ${v(p, 'hour')}:${v(p, 'minute')} ${/^a/i.test(v(p, 'dayPeriod')) ? 'AM' : 'PM'}`; };
      const aqui = txt(undefined);
      return aqui === txt('America/Mexico_City') ? '' : ` En la hora de tu celular: <b>${aqui}</b>.`;
    } catch (e) { return ''; }
  }
  function ofrecemosHtml() {
    const li = xs => `<ul class="cu-lista">${xs.map(x => `<li><span aria-hidden="true">${x[0]}</span><span><b>${x[1]}</b> ${x[2]}</span></li>`).join('')}</ul>`;
    return `<section id="cuOfrece"><h3>🤝 Qué te ofrecemos</h3>
      <p><b>Es gratis. Nunca te pedimos tu contraseña. No te quitamos nada de lo que ganas en TikTok.</b></p>
      ${li([
        ['🎧', 'Asesoría.', 'Consejos sobre tu contenido, tu presentación y tu iluminación, y para llegar a tu meta del mes.'],
        ['📈', 'Crecimiento.', 'Ideas para ganar seguidores y que tu gente participe más.'],
        ['🛡️', 'Reportes y restricciones.', 'Mándale la captura a tu agente. Te orientamos y le damos seguimiento, siempre dentro de las normas de TikTok. La decisión final es de TikTok.'],
        ['⚔️', 'Batallas.', 'Te ayudamos a buscar rival y a programarlas. Pídelas con tiempo.'],
        ['🎓', 'Clase semanal.', `Sábados, <b>2:00 PM de México (CDMX)</b>.${claseAqui()} Para resolver dudas y aprender. Es por Google Meet. Pídele el enlace a tu agente.`],
        ['👥', 'Comunidad.', 'Actividades para conocer a otros creadores.']
      ])}
      <h3 class="cu-no">✖ Lo que NO ofrecemos</h3>
      ${li([
        ['✖', 'Mandarte regalos en tus lives.', 'Eso lo decide quien te ve. No es lo mismo que tu regalo del mes.'],
        ['✖', 'Préstamos ni adelantos.', ''],
        ['✖', 'Likes.', 'Dependen de tu comunidad y tu contenido.'],
        ['✖', 'Resolver problemas personales', 'o pleitos que no tengan que ver con tu cuenta.'],
        ['✖', 'Estar siempre en tus lives.', 'El apoyo es a distancia. Si tu agente entra, es decisión suya.']
      ])}
      <p><b>Tu crecimiento depende de tu constancia.</b> Te acompañamos, pero los lives los haces tú.</p></section>`;
  }

  // ---------- ventana ----------
  let vista = null, rolActual = '', antes = null, dibujado = '', reloj = null, enAtras = false;
  const abierta = () => !!vista && !vista.hidden;
  const firma = () => [rolActual, conMenu(), api.soporte].join('|');
  function pintar() {
    const r = ROLES[rolActual]();
    dibujado = firma();
    vista.querySelector('.cu-in').innerHTML = `<h2 id="cuTit">${r.titulo}</h2><p class="cu-sub">Lo que necesitas saber, en ${r.pasos.length} pasos.</p>
      ${r.ofrece ? '<div class="cu-ir"><button type="button" data-ir="cuOfrece">🤝 Qué te ofrecemos ↓</button><button type="button" data-ir="cuReglas">📋 Reglas ↓</button></div>' : ''}
      ${r.pasos.map((p, i) => `<section><h3><span class="cu-n">${i + 1}</span>${p[0]}</h3><div class="cu-tx">${p[1]}</div>${p[2]}</section>`).join('')}
      ${estadosHtml(r.estados)}
      ${r.ofrece ? ofrecemosHtml() : ''}
      ${reglasHtml(r.reglas)}
      <div class="cu-dudas"><b>¿Dudas?</b>${r.dudas}${api.soporte ? ` También está el <a href="${WHATSAPP}" target="_blank" rel="noopener">WhatsApp General (+52 1 56 5984 2514)</a>.` : ''}</div>${r.pasos.some(p => p[2]) ? '<p class="cu-sub">Los dibujos son un ejemplo, no son datos reales.</p>' : ''}
      <button type="button" class="cu-cerrar cu-abajo">✕ Cerrar</button>`;
  }
  function abrir(rol) {
    if (!ROLES[rol] || abierta()) return;
    estilos();
    rolActual = rol;
    if (!vista) {
      vista = document.createElement('div');
      vista.id = 'cuVista'; vista.hidden = true;
      vista.setAttribute('role', 'dialog'); vista.setAttribute('aria-modal', 'true'); vista.setAttribute('aria-labelledby', 'cuTit');
      vista.innerHTML = '<div class="cu-barra"><b>❓ Cómo usar</b><button type="button" class="cu-cerrar">✕ Cerrar</button></div><div class="cu-in"></div>';
      vista.addEventListener('click', e => {
        if (e.target.closest('.cu-cerrar')) return cerrar();
        const ir = e.target.closest('[data-ir]'), sec = ir && document.getElementById(ir.dataset.ir);
        if (sec) sec.scrollIntoView(); // sin # en la dirección, para no tocar el historial
      });
      document.body.appendChild(vista);
    }
    // se registra al abrir, no al cargar: así queda encima de las otras capas y "atrás" la cierra primero
    if (!enAtras && window.Atras) { window.Atras.capa({ ventana: true, abierta, cerrar }); enAtras = true; }
    pintar();
    antes = document.activeElement;
    [...document.body.children].forEach(n => { if (n !== vista && !n.inert) { n.inert = true; n.dataset.cuInert = '1'; } });
    document.body.classList.add('cuAbierto');
    vista.hidden = false; vista.scrollTop = 0;
    vista.querySelector('.cu-cerrar').focus();
    // la marca puede terminar de cargar, o el celular girar, con la ventana abierta
    reloj = setInterval(() => { if (firma() !== dibujado) pintar(); }, 700);
  }
  function cerrar() {
    if (!abierta()) return;
    clearInterval(reloj);
    vista.hidden = true;
    document.body.classList.remove('cuAbierto');
    document.querySelectorAll('[data-cu-inert]').forEach(n => { n.inert = false; delete n.dataset.cuInert; });
    if (antes && antes.isConnected && antes.focus) antes.focus();
  }
  if (!window.Atras) window.addEventListener('keydown', e => { if (e.key === 'Escape' && abierta()) cerrar(); });

  // ---------- estilos ----------
  function estilos() {
    if (document.getElementById('cuCss')) return;
    const s = document.createElement('style'); s.id = 'cuCss';
    s.textContent = `
#cuVista,.cu-av,.cu-link{--cu-fondo:var(--bg,#0a0a0a);--cu-caja:var(--surface,var(--panel,#161616));--cu-letra:var(--text,var(--white,#fff));--cu-borde:var(--border,#5a5a5a);--cu-ac:#00DEDB;--cu-am:#ffcc00;}
body.light #cuVista,body.light .cu-av,body.light .cu-link,.light .cu-link{--cu-ac:#006b66;--cu-am:#7a4b00;}
body.cuAbierto{overflow:hidden;}
#cuVista[hidden]{display:none;}
#cuVista{position:fixed;inset:0;z-index:10050;overflow-y:auto;background:var(--cu-fondo);color:var(--cu-letra);font-size:19px;line-height:1.5;font-style:normal;text-align:left;}
#cuVista .cu-barra{position:sticky;top:0;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 16px;background:var(--cu-fondo);border-bottom:2px solid var(--cu-ac);font-size:20px;}
#cuVista .cu-cerrar{font:inherit;font-size:18px;font-weight:700;padding:10px 18px;border-radius:10px;border:2px solid var(--cu-letra);background:var(--cu-caja);color:var(--cu-letra);cursor:pointer;}
#cuVista .cu-abajo{width:100%;margin-top:18px;padding:14px;}
#cuVista .cu-in{max-width:640px;margin:0 auto;padding:22px 18px 60px;}
#cuVista h2{font-size:30px;line-height:1.2;margin:0 0 6px;color:var(--cu-letra);}
#cuVista h3{display:flex;align-items:center;gap:12px;font-size:23px;line-height:1.25;margin:0 0 10px;color:var(--cu-letra);}
#cuVista p{margin:0 0 12px;}
#cuVista .cu-sub{font-size:17px;margin:12px 0;}
#cuVista section{border-top:2px solid var(--cu-borde);padding:20px 0;}
#cuVista section{scroll-margin-top:64px;}
#cuVista .cu-ir{display:grid;gap:10px;margin:16px 0 20px;}
#cuVista .cu-ir button{font:inherit;font-weight:700;padding:13px 16px;border:2px solid var(--cu-ac);border-radius:10px;background:none;color:var(--cu-ac);text-align:left;cursor:pointer;}
#cuVista .cu-lista{list-style:none;margin:0 0 20px;padding:0;}
#cuVista .cu-lista li{display:flex;gap:12px;margin-bottom:14px;}
#cuVista .cu-lista li>span:first-child{flex:none;width:28px;text-align:center;}
#cuVista .cu-n{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#00DEDB;color:#0a0a0a;font-weight:700;font-size:22px;}
#cuVista .cu-ojo{display:block;margin:12px 0;padding:10px 14px;border-left:5px solid var(--cu-am);background:var(--cu-caja);}
#cuVista .cu-dos{display:grid;gap:8px;margin-top:12px;}
#cuVista .cu-dib{display:grid;gap:10px;margin-top:14px;padding:14px;border:2px solid var(--cu-borde);border-radius:12px;background:var(--cu-caja);font-size:17px;}
#cuVista .cu-fila{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}
#cuVista .cu-sep{justify-content:space-between;}
#cuVista .cu-tres{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;}
#cuVista .cu-menu{display:grid;gap:8px;max-width:260px;}
#cuVista .cu-bt{display:inline-block;padding:7px 14px;border:2px solid var(--cu-borde);border-radius:10px;font-weight:700;color:var(--cu-letra);}
#cuVista .cu-hamb{justify-self:start;font-size:22px;line-height:1.1;border-color:var(--cu-letra);}
#cuVista .cu-ama{border-color:var(--cu-am);color:var(--cu-am);}
#cuVista .cu-cia{border-color:var(--cu-ac);color:var(--cu-ac);}
#cuVista .cu-lleno{background:#00DEDB;border-color:#00DEDB;color:#0a0a0a;}
#cuVista .cu-ca{display:block;padding:8px 12px;border:1px solid var(--cu-borde);border-radius:8px;}
#cuVista .cu-ca small{display:block;font-size:15px;}
#cuVista .cu-falta{color:var(--cu-am);}
#cuVista .cu-falta i{display:inline-block;width:26px;height:14px;border-radius:4px;background:#8c8c8c;}
#cuVista table{width:100%;border-collapse:collapse;}
#cuVista th,#cuVista td{padding:8px 6px;font-size:16px;font-style:normal;text-align:left;text-transform:none;letter-spacing:0;color:var(--cu-letra);background:none;border:0;border-bottom:1px solid var(--cu-borde);}
#cuVista .cu-reglas ul{margin:0 0 12px;padding-left:22px;}
#cuVista .cu-reglas li{margin-bottom:8px;}
#cuVista a{color:var(--cu-ac);font-weight:700;text-decoration:underline;}
#cuVista .cu-dudas{padding:16px 18px;border:3px solid var(--cu-ac);border-radius:12px;}
#cuVista .cu-dudas b{display:block;font-size:22px;}
.cu-av{display:flex;gap:12px;margin:0 0 16px;font-size:19px;line-height:1.5;color:var(--cu-letra);text-align:left;}
.cu-link{display:block;width:100%;margin-top:4px;padding:12px;border:2px solid var(--cu-ac);border-radius:10px;background:none;color:var(--cu-ac);font:inherit;font-size:17px;font-weight:700;text-decoration:underline;cursor:pointer;}`;
    document.head.appendChild(s);
  }

  // soporte: enseña el WhatsApp General. Solo lo prenden mi-progreso e index, si el contrato no lo tiene oculto (A002/B003).
  const api = window.ComoUsar = { abrir, cerrar, visto, marcar, pintarAviso, soporte: false, _plazo: plazo };
  try { sessionStorage.removeItem('reglas_ok'); } catch (e) { /* la versión anterior guardaba ahí el token */ }
})();
