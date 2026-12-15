// =====================================================================
// mi-equipo.js — pestaña "Mi equipo" y "los 3 más cerca de generar comisión" del panel-pagos
// [V22 2026-12-15] Lee la RPC equipo_umbral(p_token) (V22). NO recalcula nada:
//  - cumple / cerrado / umbral del sueldo (ud, un) vienen de los scripts
//  - la meta del regalo la arma el servidor con las mismas tablas que mi-progreso
//  - los diamantes ocultos ya NO llegan del servidor (solo pct_dm)
// La página solo resta meta − real.
// Si la RPC falla o no existe todavía, la pestaña se queda como antes (tarjetas de contratos).
// Depende de comun.js (sb, esc, MESES) y de ESTADO / abrirContrato de panel-pagos.
// [V23 2026-12-15] Botón "Datos": el agente/manager llena la ficha de sus jugadores (personas_equipo_fichas / personas_ficha_de / personas_guardar_de).
// =====================================================================
(function () {
  const CACHE_MS = 5 * 60 * 1000;
  let cache = null; // { token, at, data }
  let abiertas = new Set(); // agentes abiertos (se recuerdan al re-renderizar)

  async function datos() {
    const tok = ESTADO.token;
    if (cache && cache.token === tok && Date.now() - cache.at < CACHE_MS) return cache.data;
    const { data, error } = await sb.rpc('equipo_umbral', { p_token: tok });
    if (error || !data || !Array.isArray(data.jugadores)) throw (error || new Error('sin datos'));
    cache = { token: tok, at: Date.now(), data };
    return data;
  }

  // Códigos de la vista abierta: contrato + su par + los que le reportan. El par cuenta como "tú".
  function codigosVista() {
    const base = ESTADO.contratoAbierto;
    const par = ESTADO.parActual || null;
    const subs = (ESTADO.subordinadosActuales || []).map(s => s.contrato);
    return { base, par, subs, todos: [base, par, ...subs].filter(Boolean) };
  }

  const n0 = (v) => (v === null || v === undefined || !isFinite(Number(v))) ? 0 : Number(v);
  function fmtMin(m) { m = Math.max(0, Math.round(n0(m))); return `${Math.floor(m / 60)}h ${m % 60}m`; }
  function falta(fd, fm, fdm) {
    const p = [];
    if (fd > 0) p.push(`${fd}d`);
    if (fm > 0) p.push(fmtMin(fm));
    if (fdm > 0) p.push(`${fdm.toLocaleString('es-MX')} diamantes`);
    return p.join(' y ');
  }
  function faltaSueldo(j) { return { fd: Math.max(0, n0(j.ud) - n0(j.d)), fm: Math.max(0, n0(j.un) - n0(j.mn)) }; }

  // [V18.4] Cada línea dice quién gana. Línea 1 = del agente (empleado). Línea 2 = del jugador.
  // "7d y 15h" sale del umbral REAL del jugador (ud/un del servidor), no está fijo: PARKSON, por ejemplo, usa otro.
  function reglaTxt(j) {
    const un = Math.max(0, Math.round(n0(j.un)));
    const h = Math.floor(un / 60), mm = un % 60;
    return `${n0(j.ud)}d y ${h}h${mm ? ' ' + mm + 'm' : ''}`;
  }

  function lineaSueldo(j, propio) {
    const f = faltaSueldo(j);
    let est;
    if (j.cu === true) est = '<b class="me-ok">✔ CUMPLE</b>';
    else if (j.x === true) est = '<b class="me-no">✖ NO CUMPLIÓ</b> (mes cerrado)';
    else if (f.fd === 0 && f.fm === 0) est = '<b class="me-pend">◷ Ya cubre días y horas</b> · se confirma en el siguiente corte';
    else est = `<b class="me-pend">◷ le falta ${esc(falta(f.fd, f.fm, 0))}</b>`;
    return `<div>💼 ${propio ? 'Tu comisión' : 'Comisión del agente'} (${esc(reglaTxt(j))}): ${est}</div>
      <div class="me-sub">${n0(j.d)} de ${n0(j.ud)} días · ${fmtMin(j.mn)} de ${fmtMin(j.un)}</div>`;
  }

  // % y moneda de cada nivel de la escalera. OJO: son constantes que reflejan escalera_tiktok al 2026-12-15
  // (N1 1% monedas · N2 2% PayPal · N3 3% PayPal). La RPC todavía no los manda. Si Vertex cambia la tabla, actualizar aquí.
  const ESC_TXT = { 1: '1% en monedas', 2: '2% en PayPal', 3: '3% en PayPal' };

  function lineaMeta(j) {
    const m = j.meta || {};
    if (!m.tipo || m.tipo === 'ninguna') return '';
    if (m.tipo === 'escalera' && m.sig == null) return `<div>🎁 Incentivo del jugador: <b>🏆 nivel máximo (nivel ${n0(m.nivel)})</b></div>`;
    // Nexus sin capricho ni diamantes: la meta es igual al sueldo, no se repite
    if (m.tipo === 'nexus' && m.dm == null && m.pct_dm == null && n0(m.d) === n0(j.ud) && n0(m.mn) === n0(j.un)) return '';
    const etiqueta = m.tipo === 'escalera'
      ? `Incentivo del jugador (nivel ${n0(m.sig)}${ESC_TXT[m.sig] ? ', ' + ESC_TXT[m.sig] : ''})`
      : 'Meta de regalo';
    const fd = Math.max(0, n0(m.d) - n0(j.d));
    const fm = Math.max(0, n0(m.mn) - n0(j.mn));
    const fdm = (m.dm != null && j.dm != null) ? Math.max(0, n0(m.dm) - n0(j.dm)) : 0;
    const pct = (m.pct_dm != null) ? Math.max(0, Math.min(100, n0(m.pct_dm))) : null;
    const pctTxt = pct !== null ? ` · ${pct}% de la meta de diamantes` : '';
    if (fd > 0 || fm > 0 || fdm > 0 || (pct !== null && pct < 100)) {
      const txt = falta(fd, fm, fdm);
      return `<div>🎁 ${esc(etiqueta)}: <b class="me-pend">◷ ${txt ? 'le faltan ' + esc(txt) : 'le falta'}</b>${pctTxt}</div>`;
    }
    return `<div>🎁 ${esc(etiqueta)}: <b class="me-ok">✔ la cubre</b>${pctTxt}</div>`;
  }

  function filaJugador(j, propio) {
    const dm = (j.dm != null) ? ` · ${n0(j.dm).toLocaleString('es-MX')} 💎` : '';
    return `<div class="me-jug">
      <div class="me-usr">@${esc(j.u || j.id)}<span class="me-sub">${esc(j.ag || '')}${dm}</span></div>
      ${lineaSueldo(j, propio)}${lineaMeta(j)}
      <div class="me-datos" data-id="${esc(j.id)}"></div>
    </div>`;
  }

  const cumple = (j) => j.cu === true;
  // "cerca": no cumple, mes abierto; orden por días que faltan, luego minutos
  function cercaOrden(a, b) {
    const fa = faltaSueldo(a), fb = faltaSueldo(b);
    return (fa.fd - fb.fd) || (fa.fm - fb.fm) || String(a.u || '').localeCompare(String(b.u || ''));
  }

  function avisoMes(data) {
    const elegido = String(ESTADO.periodoActual || ESTADO.mesActual || '').slice(0, 7);
    const meses = Object.values(data.corte || {}).map(c => c.mes).filter(Boolean);
    const mes = meses.sort().slice(-1)[0];
    if (!mes || !elegido || elegido === mes) return '';
    const [y, mm] = mes.split('-');
    return `<div class="me-aviso">ℹ️ Aquí siempre se ve el mes en curso (${esc(MESES[Number(mm) - 1] || mm)} ${esc(y)}), no el periodo elegido arriba.</div>`;
  }

  // ---------- pestaña Mi equipo ----------
  async function cargarEquipo() {
    const wrap = document.getElementById('miEquipoWrap');
    if (!wrap) return;
    const v = codigosVista();
    let data;
    try { data = await datos(); } catch (e) {
      console.warn('equipo_umbral:', e && e.message);
      wrap.innerHTML = ''; // sin RPC: se quedan las tarjetas de siempre
      return;
    }
    if (ESTADO.contratoAbierto !== v.base || !document.getElementById('miEquipoWrap')) return;
    const viejas = document.getElementById('meTarjetasViejas');
    if (viejas) viejas.classList.add('hidden');

    const grupoDe = (c) => (c === v.par ? v.base : c);
    const grupos = {};
    data.jugadores.filter(j => v.todos.includes(j.c)).forEach(j => {
      const g = grupoDe(j.c);
      (grupos[g] = grupos[g] || { codigo: g, nombre: '', jugs: [] }).jugs.push(j);
      if (!grupos[g].nombre && j.c === g) grupos[g].nombre = j.n || '';
    });
    // agentes sin jugadores presentes también salen (con 0)
    v.subs.forEach(c => { if (!grupos[c]) grupos[c] = { codigo: c, nombre: (data.jer && data.jer[c] && data.jer[c].n) || '', jugs: [] }; });
    const lista = Object.values(grupos).map(g => {
      g.ok = g.jugs.filter(cumple).length;
      g.pend = g.jugs.length - g.ok;
      g.jugs.sort((a, b) => (cumple(a) - cumple(b)) || String(a.u || '').localeCompare(String(b.u || '')));
      g.tu = g.codigo === v.base;
      return g;
    }).sort((a, b) => (b.pend - a.pend) || a.codigo.localeCompare(b.codigo));

    wrap.innerHTML = `${avisoMes(data)}
      <div class="me-busca"><label for="meBusca">🔎 Buscar jugador o agente</label>
        <input id="meBusca" type="search" autocomplete="off" placeholder="@usuario, ID, nombre o código"></div>
      <div id="meLista">${lista.map(tarjeta).join('') || '<p class="smallNote">Sin jugadores en este mes.</p>'}</div>`;
    document.getElementById('meBusca').addEventListener('input', (ev) => filtrar(ev.target.value));
    cargarFichas(false); // [V23] botones "Datos"; si la RPC no está o falla, simplemente no salen
  }

  function tarjeta(g) {
    const abierta = abiertas.has(g.codigo);
    const titulo = g.tu ? `Tus jugadores — ${g.codigo}${ESTADO.parActual ? ' + ' + ESTADO.parActual : ''}` : `${g.nombre && g.nombre !== g.codigo ? g.nombre + ' — ' : ''}${g.codigo}`;
    const btnAbrir = g.tu ? '' : `<button type="button" class="btn btn-secondary me-mini" onclick="abrirContrato('${esc(g.codigo)}')">Abrir contrato</button>`;
    return `<div class="me-card" data-ag="${esc(g.codigo)}" data-busca="${esc((g.codigo + ' ' + (g.nombre || '')).toLowerCase())}">
      <div class="me-head">
        <div><div class="me-tit">${esc(titulo)}</div>
          <div class="me-cnt">${g.jugs.length} jugador${g.jugs.length === 1 ? '' : 'es'} · ✔ ${g.ok} cumplen · ◷ ${g.pend} faltan</div></div>
        <div class="me-acc">${btnAbrir}
          <button type="button" class="btn me-tog" aria-expanded="${abierta}" onclick="MiEquipo.toggle('${esc(g.codigo)}')">${abierta ? 'Ocultar' : 'Ver'}</button></div>
      </div>
      <div class="me-body${abierta ? '' : ' hidden'}">${g.jugs.map(j =>
        `<div data-j="${esc(((j.u || '') + ' ' + j.id).toLowerCase())}">${filaJugador(j, g.tu)}</div>`).join('') || '<p class="smallNote">Sin jugadores este mes.</p>'}</div>
    </div>`;
  }

  function toggle(codigo, forzar) {
    const card = document.querySelector(`.me-card[data-ag="${String(codigo).replace(/[^A-Za-z0-9_-]/g, '')}"]`);
    if (!card) return;
    const body = card.querySelector('.me-body'), b = card.querySelector('.me-tog');
    const abrir = forzar !== undefined ? forzar : body.classList.contains('hidden');
    body.classList.toggle('hidden', !abrir);
    b.setAttribute('aria-expanded', String(abrir)); b.textContent = abrir ? 'Ocultar' : 'Ver';
    if (forzar === undefined) { abrir ? abiertas.add(codigo) : abiertas.delete(codigo); }
  }

  function filtrar(q) {
    q = String(q || '').trim().toLowerCase().replace(/^@/, '');
    document.querySelectorAll('.me-card').forEach(card => {
      const filas = card.querySelectorAll('[data-j]');
      if (!q) {
        card.classList.remove('hidden'); filas.forEach(f => f.classList.remove('hidden'));
        toggle(card.dataset.ag, abiertas.has(card.dataset.ag));
        return;
      }
      const agente = card.dataset.busca.includes(q);
      let alguno = false;
      filas.forEach(f => { const ok = agente || f.dataset.j.includes(q); f.classList.toggle('hidden', !ok); alguno = alguno || ok; });
      card.classList.toggle('hidden', !alguno && !agente);
      toggle(card.dataset.ag, alguno || agente);
    });
  }

  // ---------- Resumen: los 3 más cerca de generar comisión (jugadores del contrato abierto y su par) ----------
  async function cargarCerca() {
    const el = document.getElementById('cerca3');
    if (!el) return;
    const v = codigosVista();
    let data;
    try { data = await datos(); } catch (e) { el.innerHTML = ''; return; }
    if (ESTADO.contratoAbierto !== v.base || !document.getElementById('cerca3')) return;
    const mios = data.jugadores.filter(j => j.c === v.base || (v.par && j.c === v.par));
    const top = mios.filter(j => !cumple(j) && j.x !== true).sort(cercaOrden).slice(0, 3);
    if (!mios.length || !top.length) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="me-cerca"><div class="me-tit">💼 Los 3 más cerca de generar comisión</div>${avisoMes(data)}
      ${top.map(j => { const f = faltaSueldo(j); return `<div class="me-cerca-f">@${esc(j.u || j.id)} — <b class="me-pend">◷ le falta ${esc(falta(f.fd, f.fm, 0) || 'confirmar en el corte')}</b></div>`; }).join('')}</div>`;
  }

  // =====================================================================
  // [V23 2026-12-15] BOTÓN "DATOS" — el agente o manager llena la ficha de sus jugadores.
  // RPC: personas_equipo_fichas (qué le falta a cada uno, sin datos personales)
  //      personas_ficha_de (la ficha; el teléfono llega TAPADO)
  //      personas_guardar_de (guarda; exige p_autorizo = true)
  // El teléfono NUNCA se lee ni se manda tapado: el campo queda vacío y solo se reemplaza.
  // ---------------------------------------------------------------------
  // 🔴 AVISO DE PRIVACIDAD PARA LA CAPTURA POR AGENTE: lo escribe Vertex y lo revisa el abogado.
  // Mientras el texto tenga 🔴, el botón Guardar queda apagado. Para activarlo: poner el texto final y quitar el 🔴.
  const AVISO_AGENTE = '🔴 PENDIENTE: aquí va el aviso de privacidad de la captura por agente (lo redacta Vertex y lo revisa el abogado). Mientras este texto tenga el punto rojo, Guardar queda apagado.';
  const AVISO_LISTO = AVISO_AGENTE.indexOf('🔴') === -1;
  const AUTORIZO_TXT = 'El jugador me autorizó a capturar sus datos';
  const FALTA_TXT = { nombre: 'nombre', pais: 'país', telefono: 'teléfono', cumple: 'cumpleaños' };
  const FRANJAS = [['manana', '🌅 Mañana', '6 am a 12 pm'], ['tarde', '☀️ Tarde', '12 pm a 7 pm'], ['noche', '🌙 Noche', '7 pm a 12 am'], ['madrugada', '🌌 Madrugada', '12 am a 6 am']];
  const FRANJAS_ORDEN = ['madrugada', 'manana', 'tarde', 'noche'];
  const MESES_TXT = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const SIN_CONEXION = 'No se pudo conectar. Intenta de nuevo en un momento.';

  let fichas = null;          // { token, map: { id_tiktok: {faltan, tiene, cap, at} } }
  let fichaAct = null;        // { id, d } la ficha abierta en la ventana
  let guardandoDatos = false; // una llamada a la vez

  async function cargarFichas(forzar) {
    const tok = ESTADO.token;
    if (forzar || !fichas || fichas.token !== tok) {
      try {
        const { data, error } = await sb.rpc('personas_equipo_fichas', { p_token: tok });
        if (error || !data || data.ok !== true || !Array.isArray(data.jugadores)) throw (error || new Error((data && data.error) || 'sin datos'));
        const map = {};
        data.jugadores.forEach(f => { map[String(f.id)] = f; });
        fichas = { token: tok, map };
      } catch (e) { console.warn('personas_equipo_fichas:', e && e.message); fichas = null; }
    }
    pintarDatos();
  }

  function pintarDatos() {
    document.querySelectorAll('#miEquipoWrap .me-datos').forEach(el => {
      const f = fichas && fichas.map[el.dataset.id];
      if (!f) { el.innerHTML = ''; return; }
      const falt = Array.isArray(f.faltan) ? f.faltan : [];
      const txt = falt.length ? `Datos · faltan ${falt.length}` : 'Datos';
      const det = falt.length ? `<span class="me-sub">faltan: ${esc(falt.map(k => FALTA_TXT[k] || k).join(', '))}</span>` : '';
      el.innerHTML = `<button type="button" class="btn btn-secondary me-mini" onclick="MiEquipo.abrirFicha(this.parentNode.dataset.id)">${esc(txt)}</button>${det}`;
    });
  }

  const hora12 = (h) => { const x = h % 24; return (x % 12 === 0 ? 12 : x % 12) + (x < 12 ? ' am' : ' pm'); };
  const $f = (id) => document.getElementById(id);

  function ventana(html) {
    const ov = document.getElementById('modalOverlay');
    if (!ov) return false;
    ov.classList.remove('hidden');
    ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="Datos del jugador"><span class="closeX" onclick="MiEquipo.cerrarFicha()">✕</span>${html}</div>`;
    return true;
  }

  async function llamar(fn, args) {
    try {
      const { data, error } = await sb.rpc(fn, args);
      if (error) return { ok: false, error: SIN_CONEXION };
      return data || { ok: false, error: 'No llegó respuesta. Intenta de nuevo en un momento.' };
    } catch (e) { return { ok: false, error: SIN_CONEXION }; }
  }

  async function abrirFicha(id, avisoOk) {
    id = String(id);
    if (!ventana('<p class="loading">Cargando ficha...</p>')) return;
    const r = await llamar('personas_ficha_de', { p_token: ESTADO.token, p_id_tiktok: id });
    if (!document.getElementById('modalOverlay') || document.getElementById('modalOverlay').classList.contains('hidden')) return; // la cerraron mientras cargaba
    if (!r.ok) {
      ventana(`<h3>📝 Datos del jugador</h3><div class="errBox">${esc(r.error || 'No se pudo abrir la ficha.')}</div>
        <div class="modalActions"><button type="button" class="btn btn-secondary" onclick="MiEquipo.cerrarFicha()">Cerrar</button></div>`);
      return;
    }
    fichaAct = { id, d: r };
    ventana(htmlFicha(r));
    enlazarFicha();
    if (avisoOk) mensaje('ok', avisoOk);
    const p = $f('fdNombre'); if (p) p.focus();
  }

  function cerrarFicha() {
    fichaAct = null;
    if (typeof cerrarModal === 'function') cerrarModal();
  }

  function htmlFicha(r) {
    const f = r.ficha || {};
    const usr = String(r.usuario || '').replace(/^@/, '');
    const apodo = r.apodo ? String(r.apodo).trim() : '';
    const zonas = r.zonas || [];
    const optZona = '<option value="">Elige país y estado…</option>' + zonas.map(z => `<option value="${Number(z.id)}">${esc((z.bandera ? z.bandera + ' ' : '') + z.etiqueta)}</option>`).join('');
    let dias = '<option value="">Día</option>'; for (let i = 1; i <= 31; i++) dias += `<option value="${i}">${i}</option>`;
    const meses = '<option value="">Mes</option>' + MESES_TXT.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
    let od = '<option value="">De…</option>', oh = '<option value="">A…</option>';
    for (let h = 0; h <= 23; h++) od += `<option value="${h}">${hora12(h)}</option>`;
    for (let h = 1; h <= 24; h++) oh += `<option value="${h}">${hora12(h)}${h === 24 ? ' (fin del día)' : ''}</option>`;
    const franjas = FRANJAS.map(x => `<label class="fd-franja"><input type="checkbox" value="${x[0]}" data-fd-franja> <span>${x[1]}<br><span class="smallNote">${x[2]}</span></span></label>`).join('');
    const avisoCls = AVISO_LISTO ? 'fd-aviso' : 'fd-aviso fd-pend';
    const delJugador = (f.cap === 'jugador') ? '<div class="me-aviso">ℹ️ Esta ficha la llenó el propio jugador. Si cambias algo, quedará registrado como capturado por ti.</div>' : '';
    return `<div class="fd-form" id="fdForm" data-id="${esc(r.id || '')}">
      <h3>📝 Datos de ${usr ? '@' + esc(usr) : 'jugador'}</h3>
      <div class="smallNote">Apodo de TikTok${apodo ? ': <b>' + esc(apodo) + '</b>' : ': —'} (solo lectura). Todo es opcional.</div>
      ${delJugador}
      <label for="fdNombre">Nombre real</label>
      <input type="text" id="fdNombre" maxlength="80" autocomplete="off" value="${esc(f.nombre_real || '')}">
      <label for="fdZona">País y estado</label>
      <select id="fdZona">${optZona}</select>
      <label for="fdTel">Teléfono (WhatsApp)</label>
      <div class="fd-tel"><div class="fd-lada" id="fdLada">—</div><input type="tel" id="fdTel" inputmode="numeric" autocomplete="off" maxlength="20"></div>
      <div class="smallNote" id="fdTelNota">Elige primero el país.</div>
      <label>Cumpleaños (sin año)</label>
      <div class="fd-2"><select id="fdDia" aria-label="Día">${dias}</select><select id="fdMes" aria-label="Mes">${meses}</select></div>
      <label for="fdNivel">Nivel de donador (el que se ve en TikTok, de 0 a 50)</label>
      <input type="number" id="fdNivel" min="0" max="50" step="1" inputmode="numeric">
      <label>Horario preferido para sus batallas</label>
      <div class="smallNote" id="fdHorNota">Elige primero el país y estado.</div>
      <div class="fd-2" id="fdFranjas" role="group" aria-label="Franjas del día">${franjas}</div>
      <label>Rango de horas (opcional)</label>
      <div class="fd-2"><select id="fdHDesde" aria-label="Desde la hora">${od}</select><select id="fdHHasta" aria-label="Hasta la hora">${oh}</select></div>
      <div class="${avisoCls}" id="fdAviso"><b>🔐 Aviso de privacidad</b><br>${esc(AVISO_AGENTE)}</div>
      <label class="fd-aut"><input type="checkbox" id="fdAut"> <span>${esc(AUTORIZO_TXT)}</span></label>
      <div id="fdMsg" role="status" aria-live="polite"></div>
      <div class="modalActions">
        <button type="button" class="btn btn-secondary" onclick="MiEquipo.cerrarFicha()">Cancelar</button>
        <button type="button" class="btn" id="fdGuardar" disabled>Guardar</button>
      </div>
    </div>`;
  }

  function zonaSel() {
    const id = Number($f('fdZona').value);
    return ((fichaAct && fichaAct.d.zonas) || []).find(z => Number(z.id) === id) || null;
  }

  function pintarZona() {
    const z = zonaSel(), f = (fichaAct && fichaAct.d.ficha) || {};
    $f('fdLada').textContent = z && z.lada ? z.lada : '—';
    let txt = z && z.digitos ? `Escribe solo el número, sin lada (${z.digitos} dígitos).` : 'Elige primero el país.';
    if (f.tiene_telefono) txt += ` Guardado: ${f.telefono}. Déjalo vacío para conservarlo; si escribes uno, lo reemplaza.`;
    $f('fdTelNota').textContent = txt;
    $f('fdTel').disabled = !z;
    document.querySelectorAll('#fdFranjas input, #fdHDesde, #fdHHasta').forEach(el => { el.disabled = !z; });
    $f('fdHorNota').textContent = z ? `Hora de su zona: ${z.etiqueta}. Puedes marcar varias franjas.` : 'Elige primero el país y estado.';
  }

  function enlazarFicha() {
    const f = (fichaAct && fichaAct.d.ficha) || {};
    $f('fdZona').value = f.zona_id != null ? String(f.zona_id) : '';
    $f('fdDia').value = f.cumple_dia != null ? String(f.cumple_dia) : '';
    $f('fdMes').value = f.cumple_mes != null ? String(f.cumple_mes) : '';
    $f('fdNivel').value = f.nivel_donador != null ? String(f.nivel_donador) : '';
    const fr = f.horario_franjas || [];
    document.querySelectorAll('#fdFranjas input').forEach(el => { el.checked = fr.indexOf(el.value) !== -1; });
    $f('fdHDesde').value = f.horario_desde != null ? String(f.horario_desde) : '';
    $f('fdHHasta').value = f.horario_hasta != null ? String(f.horario_hasta) : '';
    pintarZona();
    $f('fdZona').addEventListener('change', pintarZona);
    $f('fdAut').addEventListener('change', actualizarGuardar);
    $f('fdGuardar').addEventListener('click', guardarFicha);
    actualizarGuardar();
  }

  // Guardar solo se enciende con la casilla marcada y con el aviso completo
  function actualizarGuardar() {
    const b = $f('fdGuardar'), a = $f('fdAut');
    if (!b || !a) return;
    b.disabled = guardandoDatos || !a.checked || !AVISO_LISTO;
    b.textContent = AVISO_LISTO ? 'Guardar' : 'Guardar (se activa cuando el aviso esté completo)';
  }

  function mensaje(tipo, txt) {
    const el = $f('fdMsg'); if (!el) return;
    const ic = tipo === 'ok' ? '✅ ' : (tipo === 'error' ? '❌ ' : 'ℹ️ ');
    el.innerHTML = `<div class="${tipo === 'ok' ? 'okBox' : (tipo === 'error' ? 'errBox' : 'me-aviso')}">${ic}${esc(txt)}</div>`;
  }

  // Solo se manda lo que cambió. El teléfono solo si se escribió uno nuevo (jamás el tapado).
  function camposCambiados() {
    const f = (fichaAct && fichaAct.d.ficha) || {};
    const c = {};
    const nombre = $f('fdNombre').value.trim();
    if (nombre !== (f.nombre_real || '')) c.nombre_real = nombre === '' ? null : nombre;
    const zona = $f('fdZona').value;
    if (zona !== (f.zona_id != null ? String(f.zona_id) : '')) c.zona_id = zona === '' ? null : Number(zona);
    const tel = $f('fdTel').value.trim();
    if (tel !== '') {
      if (tel.indexOf('•') !== -1) return { error: 'El teléfono tapado no se guarda: escribe el número completo o déjalo vacío.' };
      c.telefono = tel;
    }
    const dia = $f('fdDia').value, mes = $f('fdMes').value;
    if (dia !== (f.cumple_dia != null ? String(f.cumple_dia) : '') || mes !== (f.cumple_mes != null ? String(f.cumple_mes) : '')) {
      if ((dia === '') !== (mes === '')) return { error: 'Para el cumpleaños elige día y mes.' };
      c.cumple_dia = dia === '' ? null : Number(dia);
      c.cumple_mes = mes === '' ? null : Number(mes);
    }
    const nivel = $f('fdNivel').value.trim();
    if (nivel !== (f.nivel_donador != null ? String(f.nivel_donador) : '')) {
      if (nivel !== '' && (!/^[0-9]{1,2}$/.test(nivel) || Number(nivel) > 50)) return { error: 'El nivel de donador va de 0 a 50.' };
      c.nivel_donador = nivel === '' ? null : Number(nivel);
    }
    const marcadas = FRANJAS_ORDEN.filter(v => { const el = document.querySelector(`#fdFranjas input[value="${v}"]`); return el && el.checked; });
    const antes = FRANJAS_ORDEN.filter(v => (f.horario_franjas || []).indexOf(v) !== -1);
    const hd = $f('fdHDesde').value, hh = $f('fdHHasta').value;
    if (!$f('fdZona').value && (marcadas.length > 0 || hd !== '' || hh !== '')) return { error: 'Quita el horario antes de borrar el país y estado.' };
    if (marcadas.join() !== antes.join()) c.horario_franjas = marcadas.length ? marcadas : null;
    if (hd !== (f.horario_desde != null ? String(f.horario_desde) : '') || hh !== (f.horario_hasta != null ? String(f.horario_hasta) : '')) {
      if ((hd === '') !== (hh === '')) return { error: 'Para el rango de horas elige la hora de inicio y la de fin.' };
      if (hd !== '' && Number(hd) === Number(hh)) return { error: 'El rango necesita dos horas distintas.' };
      c.horario_desde = hd === '' ? null : Number(hd);
      c.horario_hasta = hh === '' ? null : Number(hh);
    }
    return { campos: c };
  }

  async function guardarFicha() {
    if (guardandoDatos || !fichaAct) return;
    if (!AVISO_LISTO) { mensaje('info', 'Esto se activa cuando el aviso de privacidad esté completo.'); return; }
    if (!$f('fdAut').checked) { mensaje('error', 'Marca la casilla: ' + AUTORIZO_TXT + '.'); return; }
    const x = camposCambiados();
    if (x.error) { mensaje('error', x.error); return; }
    if (!Object.keys(x.campos).length) { mensaje('info', 'No hay cambios que guardar.'); return; }
    const id = fichaAct.id;
    guardandoDatos = true; actualizarGuardar();
    const r = await llamar('personas_guardar_de', { p_token: ESTADO.token, p_id_tiktok: id, p_campos: x.campos, p_autorizo: true });
    guardandoDatos = false;
    if (!r.ok) { actualizarGuardar(); mensaje('error', r.error || 'No se pudo guardar.'); return; }
    if (r.cambios === false) { actualizarGuardar(); mensaje('info', 'No había cambios que guardar.'); return; }
    cargarFichas(true); // actualiza los botones "Datos · faltan N" de atrás
    // se vuelve a leer la ficha; la casilla queda apagada: cada captura necesita su autorización
    if (fichaAct && fichaAct.id === id && $f('fdForm')) abrirFicha(id, 'Guardado.');
  }

  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && $f('fdForm')) cerrarFicha(); });

  function limpiarCache() { cache = null; fichas = null; }
  window.MiEquipo = { cargarEquipo, cargarCerca, toggle, limpiarCache, abrirFicha, cerrarFicha };
})();
