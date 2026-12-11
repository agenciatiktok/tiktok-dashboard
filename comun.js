// =====================================================================
// comun.js — código compartido por index.html, panel-pagos.html y
// mi-progreso.html.  [COMUN 2026-12-05]
//
// SOLO funciones que eran IDÉNTICAS en las páginas (comparadas antes de
// moverlas). Aquí no hay reglas de negocio: cumple, umbrales, caprichos y
// escalera siguen en cada página.
//
// Se carga justo después de supabase-js y ANTES del <script> de la página.
// Al cambiar este archivo, sube el ?v= en las 3 páginas (caché de GitHub Pages).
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
