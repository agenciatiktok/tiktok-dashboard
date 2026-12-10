// =====================================================================
// umbral-vista.js — vista compartida de la Matriz Umbral  [UMBRAL 2026-12-09]
// La usan matriz-umbral.html y la pestaña Jugadores de batallas-operador.html.
//
// - SOLO PINTA lo que trae umbral_matriz(token). cumple / cerrado / pct / rachas
//   vienen de los scripts. Lo único que se resta aquí es "faltan" (umbral − real)
//   para el último mes, que es una resta de lo que ya viene, no una regla nueva.
// - Agrupa por CONTRATO UNIDO: el nombre (n) ya viene unificado por la RPC
//   (A001 y su par B002 → JAVACO), así que un bloque = un contrato real con
//   todos sus códigos A/B.
// - Rojo solo con cumple=false y cerrado=true; mes abierto neutro ⏳; sin renglón "—".
// Requiere esc() y MESES de comun.js.
// =====================================================================
(function(){
  // estilos de la vista (iguales en las dos páginas)
  (function(){
    const st = document.createElement('style');
    st.textContent = `
table.umb{border-collapse:separate;border-spacing:0;width:max-content;min-width:100%}
table.umb th,table.umb td{padding:7px 10px;border-bottom:1px solid var(--border);white-space:nowrap;font-size:13px}
table.umb th{position:sticky;top:0;background:var(--surface);z-index:5;text-align:center;font-size:12px}
table.umb td.u,table.umb th.u{position:sticky;left:0;background:var(--surface);z-index:6;text-align:left;min-width:170px}
table.umb th.u{z-index:8}
table.umb td.k{color:var(--muted);font-size:12px}
table.umb td.c{text-align:center}
table.umb td.m{text-align:center;min-width:128px;font-variant-numeric:tabular-nums}
table.umb td.ok{background:rgba(37,244,238,.14);color:#25f4ee}
table.umb td.bad{background:rgba(255,77,103,.22);color:#ff8a9b;font-weight:700}
table.umb td.open{background:rgba(255,255,255,.07)}
table.umb td.nd{color:var(--muted);text-align:center}
table.umb td.n{text-align:right}
table.umb td.falta{color:#ffd400;font-weight:700;text-align:center}
table.umb tr.gh td{background:#1d2b2b;border-top:2px solid #00f2ea;padding:10px;position:sticky;left:0}
table.umb .gn{font-size:15px;font-weight:700;color:#fff}
table.umb .gc{font-size:12px;color:#00f2ea;margin-left:6px;font-weight:700}
table.umb .gs{font-size:12px;color:var(--muted);margin-left:10px}
table.umb .tag{font-size:10px;padding:1px 5px;border-radius:6px;border:1px solid var(--border);color:var(--muted)}
`;
    document.head.appendChild(st);
  })();
  function hm(n){ return Math.floor(n/60) + 'h ' + String(n%60).padStart(2,'0') + 'm'; }
  function mesLabel(k){ const p = k.split('-'); return MESES[Number(p[1])-1] + ' ' + p[0]; }

  function celda(x){
    if (!x) return '<td class="m nd">—</td>';
    const hay = x.d != null && x.n != null;
    const t = hay ? (x.d + 'd / ' + hm(x.n)) : '—';
    if (x.c == null) return '<td class="m nd">' + t + '</td>';
    if (x.x !== true) return '<td class="m open">⏳ ' + t + '</td>';
    if (x.c === true) return '<td class="m ok">✅ ' + t + '</td>';
    return '<td class="m bad">❌ ' + t + '</td>';
  }
  function faltan(x){
    if (!x || x.c === true || x.d == null || x.n == null || x.ud == null || x.un == null) return x && x.c === true ? '<td class="k">—</td>' : '<td class="k">—</td>';
    const fd = Math.max(0, x.ud - x.d), fm = Math.max(0, x.un - x.n);
    if (!fd && !fm) return '<td class="k">—</td>';
    return '<td class="falta">' + (fd ? fd + 'd' : '') + (fd && fm ? ' / ' : '') + (fm ? hm(fm) : '') + '</td>';
  }

  // Estado del ultimo mes con datos: {mes, abierto, corte}. Abierto = algun renglon con cerrado=false.
  function estadoMes(data){
    const ult = (data.meses || []).slice().sort().pop() || null;
    let abierto = false;
    for (const j of (data.jugadores || [])) { const x = (j.m||{})[ult]; if (x && x.x === false) { abierto = true; break; } }
    let corte = null;
    for (const k in (data.corte || {})) { const c = data.corte[k]; if (c && c.mes === ult && c.corte_dia) corte = Math.max(corte || 0, c.corte_dia); }
    return { mes: ult, abierto, corte };
  }
  function etiquetaMes(data){
    const e = estadoMes(data); if (!e.mes) return '';
    return e.abierto ? mesLabel(e.mes) + ' · en curso' + (e.corte ? ' (datos al día ' + e.corte + ')' : '')
                     : mesLabel(e.mes) + ' · mes cerrado';
  }

  // Agrupa jugadores por contrato unido (n). Devuelve [{nombre, codigos[], jugadores[]}]
  function grupos(jugs){
    const g = new Map();
    for (const j of jugs) {
      const k = j.n || j.c;
      if (!g.has(k)) g.set(k, { nombre: k, codigos: new Set(), jugadores: [] });
      const x = g.get(k); x.codigos.add(j.c); x.jugadores.push(j);
    }
    return [...g.values()]
      .map(x => ({ nombre: x.nombre, codigos: [...x.codigos].sort(), jugadores: x.jugadores }))
      .sort((a,b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
  }

  // opts: { meses: 'ultimo' | 'todos', colapsado: bool }
  function render(el, data, jugs, opts){
    opts = opts || {};
    const todos = (data.meses || []).slice().sort();
    const ult = todos[todos.length - 1];
    const meses = opts.meses === 'todos' ? todos.slice().reverse() : (ult ? [ult] : []);
    const conFalta = opts.meses !== 'todos' && estadoMes(data).abierto;  // 'Le falta' solo sirve con el mes abierto
    if (!jugs.length) { el.innerHTML = '<div class="vacio">Sin resultados</div>'; return; }
    const gs = grupos(jugs);
    // los codigos del encabezado salen de TODO el contrato, no solo de lo filtrado
    const codsTodos = new Map(); for (const g of grupos(data.jugadores || [])) codsTodos.set(g.nombre, g.codigos);
    const ncol = 2 + meses.length + (opts.meses === 'todos' ? 3 : (conFalta ? 1 : 0));
    let h = '<table class="umb"><thead><tr><th class="u">Usuario</th><th>Sist.</th>' +
      meses.map(k => '<th>' + esc(mesLabel(k)) + '</th>').join('') +
      (opts.meses === 'todos' ? '<th>% cumpl.</th><th>Racha fallando</th><th>Racha máx.</th>' : (conFalta ? '<th>Le falta</th>' : '')) +
      '</tr></thead>';
    for (const g of gs) {
      let ok = 0, bad = 0, open = 0;
      for (const j of g.jugadores) { const x = (j.m||{})[ult]; if (!x || x.c == null) continue; if (x.x !== true) open++; else if (x.c) ok++; else bad++; }
      h += '<tbody class="grp"><tr class="gh"><td colspan="' + ncol + '">' +
        '<span class="gn">' + esc(g.nombre) + '</span> <span class="gc">' + (codsTodos.get(g.nombre) || g.codigos).map(esc).join(' + ') + '</span>' +
        ' <span class="gs">' + g.jugadores.length + (g.jugadores.length === 1 ? ' jugador' : ' jugadores') + ' · ✅ ' + ok + ' · ❌ ' + bad + (open ? ' · ⏳ ' + open : '') + '</span></td></tr></tbody><tbody>';
      const js = g.jugadores.slice().sort((a,b) => (a.o ?? 1e9) - (b.o ?? 1e9) || String(a.u).localeCompare(String(b.u)));
      for (const j of js) {
        h += '<tr><td class="u" title="' + esc(j.id) + '">' + esc(j.u) + (j.p ? '' : ' <span class="tag">no presente</span>') + '</td>' +
          '<td class="k c">' + esc(j.s) + ' · ' + esc(j.c) + '</td>' +
          meses.map(k => celda((j.m||{})[k])).join('') +
          (opts.meses === 'todos'
            ? '<td class="n">' + (j.pct == null ? '—' : Number(j.pct).toFixed(1) + '%') + '</td><td class="n">' + (j.ra ?? '—') + '</td><td class="n">' + (j.rm ?? '—') + '</td>'
            : (conFalta ? faltan((j.m||{})[ult]) : '')) +
          '</tr>';
      }
      h += '</tbody>';
    }
    el.innerHTML = h + '</table>';
  }

  window.UmbralVista = { render, grupos, mesLabel, hm, estadoMes, etiquetaMes };
})();
