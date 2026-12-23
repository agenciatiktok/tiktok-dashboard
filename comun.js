// =====================================================================
// comun.js — código compartido por index.html, panel-pagos.html y
// mi-progreso.html.  [COMUN 2026-12-05]
//
// SOLO funciones que eran IDÉNTICAS en las páginas (comparadas antes de
// moverlas). Aquí no hay reglas de negocio: cumple, umbrales, caprichos y
// escalera siguen en cada página.
//
// Se carga justo después de supabase-js y ANTES del <script> de la página.
// Al cambiar este archivo, sube el ?v= en las 7 páginas que lo cargan (index, panel-pagos, mi-progreso, matriz-umbral, batallas-operador, mi-ficha, mis-batallas) (caché de GitHub Pages).
// =====================================================================

// ---- Cliente Supabase (llave publishable: es pública, la misma de siempre)
const SUPA_URL = 'https://lequmcmudzzilxlessoz.supabase.co';
const SUPA_KEY = 'sb_publishable_1-Oy5oE0ZUUIZzphlJwCQg_l84NuR3T';
const sb = supabase.createClient(SUPA_URL, SUPA_KEY);

// ---- [V16 2026-12-10] Lectura por RPC con token. usuarios_tiktok, reportes_contratos y
// resumen_contratos se cierran a la llave pública (v16b): las páginas ya no leen esas tablas
// directo. Pagina de 1000 en 1000 igual que antes. Si la RPC falla (token, permiso), lanza error.
async function rpcTodo(fn, args) {
    let all = [], off = 0;
    while (true) {
        const { data, error } = await sb.rpc(fn, args).range(off, off + 999);
        if (error) throw error;
        if (!data || !data.length) break;
        all = all.concat(data);
        if (data.length < 1000) break;
        off += 1000;
    }
    return all;
}

const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

// ---- [V18.2 2026-12-15] Fecha de los datos y versión de la página
// YA NO hay franja arriba. Lee datos_ultima_actualizacion() (pública: solo lado, corte y hora; sin datos sensibles).
//  - datosAlDiaEn(id, lado) -> frase corta "datos al día 13" dentro de un elemento (junto al selector de periodo)
//  - cintaInfoEn(id, lado)  -> detalle para la pestaña Info: versión + por lado "datos al" y "actualizado" (hora de Mérida)
//  - cintaVersion(lado)     -> index y páginas del jugador: solo la frase corta, en una línea chica arriba
// "Datos al" = fecha del corte. "Actualizado" = momento real en que se subieron los datos (hora de Mérida),
// aunque el corte sea de un día antes. Si la RPC falla NO se muestra nada y la página sigue normal.
// Sin alerta por datos viejos (decisión de Ángel). Para cambiar la versión: solo VERSION_PAGINA.
const VERSION_PAGINA = 'V18.4'; // [V18.4 2026-12-15] textos: comisión del agente / incentivo del jugador
const _CINTA_NOMBRE = { A: 'Nexus', B: 'Vertex' };
function _cintaFecha(iso) { // 'YYYY-MM-DD' -> '30 nov 2026' (sin zona horaria: es una fecha, no un momento)
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    if (!m) return '—';
    return `${Number(m[3])} ${MESES[Number(m[2]) - 1].slice(0, 3).toLowerCase()} ${m[1]}`;
}
function _cintaMomento(ts) { // timestamptz -> '2 dic 2026, 5:01 p. m.' en hora de Mérida
    const d = new Date(ts);
    if (isNaN(d)) return '—';
    const fecha = d.toLocaleDateString('es-MX', { timeZone: 'America/Merida', day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '');
    const hora = d.toLocaleTimeString('es-MX', { timeZone: 'America/Merida', hour: 'numeric', minute: '2-digit', hour12: true });
    return `${fecha}, ${hora}`;
}
function _cintaDia(iso) { // 'YYYY-MM-DD' -> 'día 13' (si el corte no es de este mes: 'día 30 nov')
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    if (!m) return '';
    let hoy = '';
    try { hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Merida' }); } catch (e) { hoy = ''; }
    const mismoMes = hoy.slice(0, 7) === `${m[1]}-${m[2]}`;
    return `día ${Number(m[3])}` + (mismoMes ? '' : ` ${MESES[Number(m[2]) - 1].slice(0, 3).toLowerCase()}`);
}
async function cintaDatos(soloLado) { // soloLado: 'A' | 'B' | undefined (ambos). Si falla: []
    try {
        const { data, error } = await sb.rpc('datos_ultima_actualizacion');
        if (error || !data || !data.length) return [];
        return data.filter(r => !soloLado || r.lado === soloLado);
    } catch (e) { console.warn('cintaDatos:', e && e.message); return []; }
}
function cintaFraseCorta(filas) { // un solo corte -> "datos al día 13"; cortes distintos -> "Nexus al día 13 · Vertex al día 12"
    const dias = filas.map(r => _cintaDia(r.corte)).filter(Boolean);
    if (!dias.length) return '';
    if (dias.every(d => d === dias[0])) return `datos al ${dias[0]}`;
    return filas.map(r => `${_CINTA_NOMBRE[r.lado] || r.lado} al ${_cintaDia(r.corte)}`).join(' · ');
}
async function datosAlDiaEn(elId, soloLado) {
    const n = (datosAlDiaEn._n = (datosAlDiaEn._n || 0) + 1); // si cambian de contrato rápido, solo vale la última respuesta
    const el = document.getElementById(elId);
    if (el) el.textContent = '';
    const frase = cintaFraseCorta(await cintaDatos(soloLado));
    const el2 = document.getElementById(elId);
    if (n === datosAlDiaEn._n && el2 && frase) el2.textContent = frase;
}
async function cintaInfoEn(elId, soloLado) {
    const filas = await cintaDatos(soloLado);
    const el = document.getElementById(elId);
    if (!el) return;
    const lineas = filas.map(r => `<div style="margin-top:8px;">${esc(_CINTA_NOMBRE[r.lado] || r.lado)}: datos al <b style="color:#00f2ea;">${esc(_cintaFecha(r.corte))}</b> · actualizado <b style="color:#00f2ea;">${esc(_cintaMomento(r.actualizado_en))}</b></div>`).join('');
    el.innerHTML = `<div style="font-size:18px; line-height:1.5; color:#fff;"><div>Versión de la página: <b style="color:#00f2ea;">${esc(VERSION_PAGINA)}</b></div>${lineas || '<div style="margin-top:8px;">No se pudo leer la fecha de actualización ahora.</div>'}</div>`;
}
async function cintaVersion(soloLado) { // soloLado: 'A' | 'B' | undefined (ambos)
    try {
        if (document.getElementById('datosAlDiaTop')) return;
        const frase = cintaFraseCorta(await cintaDatos(soloLado));
        if (!frase || document.getElementById('datosAlDiaTop')) return;
        const div = document.createElement('div');
        div.id = 'datosAlDiaTop';
        div.style.cssText = 'color:#cfcfcf;padding:6px 12px;font:15px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif';
        div.textContent = frase;
        document.body.insertBefore(div, document.body.firstChild);
    } catch (e) { console.warn('cintaVersion:', e && e.message); }
}
// Lado (A = Nexus, B = Vertex) según el prefijo del contrato. Otro prefijo -> undefined (la cinta muestra ambos lados).
function ladoDeContrato(c) {
    const p = String(c || '').trim().charAt(0).toUpperCase();
    return (p === 'A' || p === 'B') ? p : undefined;
}
// [V18.1] Título de la pestaña: "PAGOS - JAVACO", "MI PROGRESO - @usuario". Sin 'quien' queda solo el nombre de la página.
function ponerTitulo(pagina, quien) {
    try {
        const q = String(quien == null ? '' : quien).trim();
        document.title = q ? (pagina + ' - ' + q) : pagina;
    } catch (e) { console.warn('ponerTitulo:', e && e.message); }
}
// [V21 2026-12-17] Anota la visita (quién entró y cuándo) con la RPC visita_anotar.
// Se llama UNA vez, cuando el token ya se validó. No espera respuesta, no muestra nada y nunca
// lanza error: si falla, la página sigue igual. El token solo viaja a la RPC; no se guarda ni se imprime.
// Páginas que cuentan (las acepta la RPC): mi-progreso, mis-batallas, panel-pagos.
// 'mi-ficha' aún NO cuenta hasta que la RPC la acepte (SQL V27).
function visitaAnotar(pagina, token) {
    try {
        if (!pagina || !token) return;
        sb.rpc('visita_anotar', { p_token: token, p_pagina: pagina }).then(() => {}, () => {});
    } catch (e) { /* la página sigue igual */ }
}
// [V18.2] Ya no se inyecta nada solo al cargar: cada página llama lo suyo cuando conoce su lado
// (panel-pagos y operador: pestaña Info; index y jugador: cintaVersion(lado)). CINTA_LADO / CINTA_DIFERIDA ya no hacen falta.

// ---- Escapar texto antes de pintarlo con innerHTML
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
// panel-pagos lo llama escTxt (mismo código)
function escTxt(s){ return esc(s); }

// ---- Moneda  [REDISENO 2026-12] [MONEDA 2026-12-04] [USD DEFAULT 2026-12-05]
// Tipo de cambio desde config_global (clave tipo_cambio_mxn). Nunca hardcodeado.
// Si no se puede leer, se muestra solo USD y no aparece el botón.
let TIPO_CAMBIO_MXN = null;
async function cargarTipoCambio() {
    try {
        const { data, error } = await sb.from('config_global').select('valor').eq('clave','tipo_cambio_mxn').maybeSingle();
        const v = (!error && data) ? Number(data.valor) : NaN;
        TIPO_CAMBIO_MXN = (isFinite(v) && v > 0) ? v : null;
    } catch (e) { TIPO_CAMBIO_MXN = null; }
}
function fmtNum2(n) { return Math.abs(n).toLocaleString('es-MX', {minimumFractionDigits:2, maximumFractionDigits:2}); }
// Botón global USD | MXN: una sola moneda a la vez, cambia al instante, siempre abre en USD
function aplicarMoneda(m){
    document.body.classList.toggle('moneda-mxn', m === 'MXN');
    const b = document.getElementById('btnMoneda');
    if (b) b.innerHTML = m === 'MXN' ? '<span>USD</span> | <b>MXN</b>' : '<b>USD</b> | <span>MXN</span>';
}
function initMoneda(){
    if (!TIPO_CAMBIO_MXN) return; // sin tipo de cambio: solo USD y sin boton
    if (!document.getElementById('btnMoneda')) {
        const b = document.createElement('button');
        b.id = 'btnMoneda'; b.type = 'button'; b.title = 'Cambiar moneda';
        b.onclick = () => {
            const m = document.body.classList.contains('moneda-mxn') ? 'USD' : 'MXN';
            aplicarMoneda(m);
        };
        document.body.appendChild(b);
    }
    aplicarMoneda('USD'); // siempre abre en USD
}
function fmtMoney(v){
    const n = (v === null || v === undefined || !isFinite(Number(v))) ? 0 : Number(v);
    const signo = n < 0 ? '−' : '';
    const usd = signo + '$' + fmtNum2(n) + ' USD';
    if (!TIPO_CAMBIO_MXN) return usd;
    return '<span class="m-usd">' + usd + '</span><span class="m-mxn">' + signo + '$' + fmtNum2(n * TIPO_CAMBIO_MXN) + ' MXN</span>';
}

// [2026-12-21] Lista de pais/estado por secciones y en orden alfabetico.
// valor(z, i): value de la opcion (i = posicion original). marcada(z): true si va elegida.
function opcionesZonas(zonas, valor, marcada, conBandera) {
    const limpio = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
    // [2026-12-23] orden pedido por Ángel: México, Latinoamérica, EE. UU., Canadá, España
    const secciones = [['México', p => p === 'MX'], ['Latinoamérica', p => !['MX', 'CA', 'US', 'ES'].includes(p)],
        ['Estados Unidos', p => p === 'US'], ['Canadá', p => p === 'CA'], ['España', p => p === 'ES']];
    const todas = (zonas || []).map((z, i) => ({ z: z, i: i }));
    return secciones.map(([titulo, es]) => {
        const xs = todas.filter(x => es(x.z.pais)).sort((a, b) => a.z.etiqueta.localeCompare(b.z.etiqueta, 'es'));
        if (!xs.length) return '';
        return '<optgroup label="' + titulo + '">' + xs.map(x =>
            '<option value="' + limpio(valor(x.z, x.i)) + '"' + (marcada && marcada(x.z) ? ' selected' : '') + '>'
            + limpio((conBandera && x.z.bandera ? x.z.bandera + ' ' : '') + x.z.etiqueta) + '</option>').join('') + '</optgroup>';
    }).join('');
}
