// [MARCA 2026-12-23b] VERTEX LIVE. Jugadores: solo B0. Panel: admin o quien tenga B (propio o par).
// Contratos que NO llevan marca, sea su lado A o B (decisión de Ángel).
const SIN_MARCA = ['A003', 'B030'];
let marcaPuesta = false;
const esB0 = c => String(c || '').toUpperCase().startsWith('B0');
const sinMarca = c => SIN_MARCA.includes(String(c || '').toUpperCase());

function ponerMarca() {
    if (marcaPuesta) return;
    marcaPuesta = true;
    const V = '?v=20261223n';
    const poner = (tag, attrs) => document.head.appendChild(Object.assign(document.createElement(tag), attrs));
    poner('link', { rel: 'icon', href: 'logos/favicon.ico' + V });
    poner('link', { rel: 'icon', type: 'image/svg+xml', href: 'logos/favicon.svg' + V });
    poner('link', { rel: 'apple-touch-icon', href: 'logos/favicon-180.png' + V });
    poner('link', { rel: 'stylesheet', href: 'vertex-tokens.css' + V });
    poner('link', { rel: 'stylesheet', href: 'marca.css' + V });
    poner('script', { src: 'marca.js' + V });
}

function marcaJugador(contrato) {
    if (esB0(contrato) && !sinMarca(contrato)) ponerMarca();
}

// Panel de pagos. Si en la misma pestaña entra alguien sin marca después de alguien con marca, se recarga.
function marcaPanel(esAdmin, contrato, par) {
    const lleva = esAdmin || (!sinMarca(contrato) && !sinMarca(par) && (esB0(contrato) || esB0(par)));
    if (!lleva) { if (marcaPuesta) location.reload(); return; }
    const header = document.querySelector('#app header');
    if (header && !header.querySelector('.vxLogoHead')) {
        const img = (cls, src) => Object.assign(document.createElement('img'), { className: cls, src: 'logos/' + src + '.svg?v=20261223a', alt: 'VERTEX LIVE' });
        const logos = [img('vxLogoHead vx-osc', 'logo-horizontal-oscuro'), img('vxLogoHead vx-cla', 'logo-horizontal-claro'), img('vxIso', 'isotipo')];
        logos.forEach(i => { i.hidden = true; });
        header.prepend(...logos);
        ponerMarca();
        // se muestran cuando ya cargó marca.css (sin ella saldrían a tamaño completo)
        document.querySelector('link[href^="marca.css"]').addEventListener('load', () => logos.forEach(i => { i.hidden = false; }));
    } else ponerMarca();
}

async function marcaPorToken(token) {
    try {
        const filas = await rpcTodo('datos_mi_historial', { p_token: token });
        const ultima = filas.filter(f => f.fecha_datos).sort((a, b) => a.fecha_datos < b.fecha_datos ? -1 : 1).pop();
        if (ultima) marcaJugador(ultima.contrato);
    } catch (e) { console.error('marca:', e); }
}
