// =====================================================================
// comun.js — código compartido por index.html, panel-pagos.html y
// mi-progreso.html.  [COMUN 2026-12-05]
//
// SOLO funciones que eran IDÉNTICAS en las páginas (comparadas antes de
// moverlas). Aquí no hay reglas de negocio: cumple, umbrales, caprichos y
// escalera siguen en cada página.
//
// Se carga justo después de supabase-js y ANTES del <script> de la página.
// Al cambiar este archivo, sube el ?v= en las 5 páginas que lo cargan (index, panel-pagos, mi-progreso, matriz-umbral, batallas-operador) (caché de GitHub Pages).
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

// ---- [V18 2026-12-13] Cinta de versión y última actualización (todas las páginas)
// Lee datos_ultima_actualizacion() (pública: solo lado, corte y hora; sin datos sensibles).
// "Datos al" = fecha del corte. "Actualizado" = momento real en que se subieron los datos
// (hora de Mérida), aunque el corte sea de un día antes. Si la RPC falla NO se muestra
// la cinta y la página sigue normal. Para cambiar la versión: solo VERSION_PAGINA.
const VERSION_PAGINA = 'V18.1';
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
async function cintaVersion(soloLado) { // soloLado: 'A' | 'B' | undefined (ambos)
    try {
        if (document.getElementById('cintaVersion')) return;
        const { data, error } = await sb.rpc('datos_ultima_actualizacion');
        if (error || !data || !data.length) return;
        const NOMBRE = { A: 'Nexus', B: 'Vertex' };
        const filas = data.filter(r => !soloLado || r.lado === soloLado);
        if (!filas.length) return;
        if (!document.getElementById('cintaVersionCss')) {
            const st = document.createElement('style');
            st.id = 'cintaVersionCss';
            st.textContent = '#cintaVersion{background:#1d1d1d;color:#fff;border-bottom:2px solid #00f2ea;padding:8px 12px;'
                + 'font:15px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;display:flex;flex-wrap:wrap;gap:4px 18px;align-items:center}'
                + '#cintaVersion b{color:#00f2ea}#cintaVersion .cv-ver{color:#000;background:#00f2ea;font-weight:bold;padding:1px 8px;border-radius:6px}';
            document.head.appendChild(st);
        }
        const div = document.createElement('div');
        div.id = 'cintaVersion';
        const partes = filas.map(r =>
            `<span>${NOMBRE[r.lado] || r.lado}: datos al <b>${esc(_cintaFecha(r.corte))}</b> · actualizado <b>${esc(_cintaMomento(r.actualizado_en))}</b></span>`);
        div.innerHTML = `<span class="cv-ver">${esc(VERSION_PAGINA)}</span>${partes.join('')}`;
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
// Cada página puede pasar su lado antes de DOMContentLoaded: window.CINTA_LADO = 'A' | 'B'
// [V18.1] Si la página todavía no sabe su lado (jugador/contrato), define window.CINTA_DIFERIDA = true y
// llama cintaVersion(lado) ella misma cuando ya cargó sus datos.
document.addEventListener('DOMContentLoaded', () => { if (window.CINTA_DIFERIDA) return; cintaVersion(window.CINTA_LADO); });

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
