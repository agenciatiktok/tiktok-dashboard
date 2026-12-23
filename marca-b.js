// [MARCA 2026-12-23] VERTEX LIVE en Mis datos y Mis batallas, solo jugadores B0.
// Toma el contrato del mismo historial que usa Mi progreso. A, sin dato o error: la página queda igual.
async function marcaPorToken(token) {
    try {
        const filas = await rpcTodo('datos_mi_historial', { p_token: token });
        const ultima = filas.filter(f => f.fecha_datos).sort((a, b) => a.fecha_datos < b.fecha_datos ? -1 : 1).pop();
        if (!ultima || !String(ultima.contrato || '').toUpperCase().startsWith('B0')) return;
        const V = '?v=20261223e';
        const poner = (tag, attrs) => document.head.appendChild(Object.assign(document.createElement(tag), attrs));
        poner('link', { rel: 'icon', href: 'logos/favicon.ico' + V });
        poner('link', { rel: 'icon', type: 'image/svg+xml', href: 'logos/favicon.svg' + V });
        poner('link', { rel: 'apple-touch-icon', href: 'logos/favicon-180.png' + V });
        poner('link', { rel: 'stylesheet', href: 'vertex-tokens.css' + V });
        poner('link', { rel: 'stylesheet', href: 'marca.css' + V });
        poner('script', { src: 'marca.js' + V });
    } catch (e) { console.error('marca:', e); }
}
