// =====================================================================
// mi-equipo.js — pestaña "Mi equipo" y "los 3 más cerca de generar comisión" del panel-pagos
// [V22 2026-12-15] Lee la RPC equipo_umbral(p_token) (V22). NO recalcula nada:
//  - cumple / cerrado / umbral del sueldo (ud, un) vienen de los scripts
//  - la meta del regalo la arma el servidor con las mismas tablas que mi-progreso
//  - los diamantes ocultos ya NO llegan del servidor (solo pct_dm)
// La página solo resta meta − real.
// Si la RPC falla o no existe todavía, la pestaña se queda como antes (tarjetas de contratos).
// Depende de comun.js (sb, esc, MESES) y de ESTADO / abrirContrato de panel-pagos.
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

  function limpiarCache() { cache = null; }
  window.MiEquipo = { cargarEquipo, cargarCerca, toggle, limpiarCache };
})();
