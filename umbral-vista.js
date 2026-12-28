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
// - [UPDATE 2026-12-09] JERARQUÍA (llave 'jer' de la RPC, sale de jerarquia_contratos):
//   primero LÍDERES (👑, de red más grande a más chica) con sus AGENTES debajo
//   (↳ "agente de X"), al final INDEPENDIENTES. Cada bloque dice su papel en texto.
// - [2026-12-10] Jugadores de cada bloque: de mas dias a menos dias (ultimo mes).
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
table.umb td.ok{background:rgba(0,222,219,.14);color:#00DEDB}
table.umb td.bad{background:rgba(240,68,56,.22);color:#ff7a70;font-weight:700}
table.umb td.open{background:rgba(255,255,255,.07)}
table.umb td.nd{color:var(--muted);text-align:center}
table.umb td.n{text-align:right}
table.umb td.falta{color:#FFB020;font-weight:700;text-align:center}
table.umb td.listo{color:var(--cyan,#00DEDB);font-weight:700;text-align:center}
.umbf{display:flex;flex-wrap:wrap;gap:8px;padding:10px 0;position:sticky;left:0}
.umbf button{font:inherit;font-size:17px;font-weight:700;padding:10px 14px;border-radius:10px;border:2px solid var(--muted,#888);background:transparent;color:inherit;cursor:pointer}
.umbf button[aria-pressed="true"]{border:3px solid var(--cyan,#00DEDB);color:var(--cyan,#00DEDB);text-decoration:underline}
.umbf button[aria-pressed="true"]::before{content:"● "}
table.umb tr.gh td{background:#1d2b2b;border-top:2px solid #00DEDB;padding:10px;position:sticky;left:0}
table.umb .gn{font-size:15px;font-weight:700;color:#fff}
table.umb .gc{font-size:12px;color:#00DEDB;margin-left:6px;font-weight:700}
table.umb .gs{font-size:12px;color:var(--muted);margin-left:10px}
table.umb tr.gh.lider td{background:#2b2610;border-top:3px solid #FFB020}
table.umb tr.gh.agente td{background:#16222a;border-top:1px solid #4a6b7a}
table.umb tr.gh.agente td .gi{padding-left:26px;display:inline-block}
table.umb tr.gh.indep td{background:#1f1f24;border-top:2px solid #777}
table.umb tr.sec td{background:#000;color:#fff;font-weight:800;font-size:13px;letter-spacing:1px;padding:12px 10px;position:sticky;left:0;border-top:2px solid #fff}
table.umb .rol{font-size:11px;font-weight:800;padding:2px 7px;border-radius:6px;margin-left:8px;letter-spacing:.5px}
table.umb .rol.l{background:#FFB020;color:#000}
table.umb .rol.a{background:#9fd8ff;color:#000}
table.umb .rol.i{background:#ddd;color:#000}
table.umb .red{display:block;font-size:12px;color:#ffe680;margin-top:4px}
table.umb tr.ag td.u{padding-left:26px}
.arb{max-width:820px}
.arb details{border:2px solid var(--vx-border);border-radius:12px;background:var(--vx-surface);margin-bottom:8px}
.arb details details{margin:0 8px 8px 14px;background:var(--vx-bg)}
.arb summary{display:flex;align-items:center;gap:10px;min-height:48px;padding:10px 12px;cursor:pointer;list-style:none}
.arb summary::-webkit-details-marker{display:none}
.arb summary::before{content:"▶";flex:none;font-size:16px;color:var(--vx-primary)}
.arb details[open]>summary::before{content:"▼"}
.arb .an{flex:1;min-width:0;overflow-wrap:anywhere}
.arb .an b{display:block;font-size:18px}
.arb .an small,.arb .aj small{display:block;font-size:14px;color:var(--vx-text-muted)}
.arb .ac2{flex:none;text-align:right;font-size:14px}
.arb .ac2 b{display:block;font-size:18px;white-space:nowrap}
.arb .aj{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;padding:10px 14px;border-top:1px solid var(--vx-border)}
.arb .aj>div{min-width:0;overflow-wrap:anywhere;font-size:16px}
.arb .ae{font-size:16px;font-weight:700;white-space:nowrap}
.arb .ae.si{color:var(--vx-primary)}
.arb .sec2{margin:18px 0 8px;font-size:16px;font-weight:700}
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
  // Ya llego a su minimo: misma regla para "✅ Listo" y para los botones
  function yaListo(x){
    if (x && x.c === true) return true;
    return !!x && x.d != null && x.n != null && x.ud != null && x.un != null && x.d >= x.ud && x.n >= x.un;
  }
  let FILTRO = 'faltan';   // botones del operador: faltan | listos | todos
  function faltan(x){
    const listo = '<td class="listo">✅ Listo</td>';
    if (yaListo(x)) return listo;
    if (!x || x.d == null || x.n == null || x.ud == null || x.un == null) return '<td class="k">—</td>';
    const fd = Math.max(0, x.ud - x.d), fm = Math.max(0, x.un - x.n);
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

  // Arbol de contratos unidos con la jerarquia (data.jer). Usa TODOS los jugadores
  // para saber nombres/codigos/padres; 'jugs' (lo filtrado) para lo que se pinta.
  function arbol(data, jugs){
    const nodos = new Map(), codNom = new Map();
    const nodo = n => { if (!nodos.has(n)) nodos.set(n, { nombre: n, codigos: new Set(), jugadores: [], padre: null, hijos: [] }); return nodos.get(n); };
    for (const j of (data.jugadores || [])) { const n = j.n || j.c; nodo(n).codigos.add(j.c); codNom.set(j.c, n); }
    const jer = data.jer || {};
    for (const c in jer) {
      const e = jer[c] || {}; if (!e.rn) continue;
      const hijo = codNom.get(c) || e.n || c;
      if (hijo === e.rn) continue;
      const h = nodo(hijo); h.codigos.add(c);
      const p = nodo(e.rn); if (e.r) p.codigos.add(e.r);
      if (!h.padre) h.padre = e.rn;
    }
    // evita ciclos: si subiendo regreso a mi mismo, corto
    for (const x of nodos.values()) {
      let p = x.padre, n = 0; while (p && n < 20) { if (p === x.nombre) { x.padre = null; break; } p = (nodos.get(p) || {}).padre; n++; }
    }
    for (const x of nodos.values()) if (x.padre && nodos.has(x.padre)) nodos.get(x.padre).hijos.push(x); else x.padre = null;
    for (const j of jugs) nodo(j.n || j.c).jugadores.push(j);
    return nodos;
  }
  function cuenta(js, ult){
    let ok = 0, bad = 0, open = 0;
    for (const j of js) { const x = (j.m||{})[ult]; if (!x || x.c == null) continue; if (x.x !== true) open++; else if (x.c) ok++; else bad++; }
    return { n: js.length, ok, bad, open };
  }
  function red(x){ let js = x.jugadores.slice(); for (const h of x.hijos) js = js.concat(red(h)); return js; }
  function txt(c){ return c.n + (c.n === 1 ? ' jugador' : ' jugadores') + ' · ✅ ' + c.ok + ' · ❌ ' + c.bad + (c.open ? ' · ⏳ ' + c.open : ''); }

  // opts: { meses: 'ultimo' | 'todos' }
  // Apodo a un lado del usuario; solo si la página lo manda y es distinto del usuario
  function apodoDe(j, opts){
    const n = String((opts.apodos || {})[j.id] || '').trim();
    const igual = n.replace(/^@/, '').toLowerCase() === String(j.u).replace(/^@/, '').toLowerCase();
    return n && !igual ? ' <span class="apx">' + esc(n) + '</span>' : '';
  }

  function render(el, data, jugs, opts){
    opts = opts || {};
    const todos = (data.meses || []).slice().sort();
    const ult = todos[todos.length - 1];
    const meses = opts.meses === 'todos' ? todos.slice().reverse() : (ult ? [ult] : []);
    const conFalta = opts.meses !== 'todos' && estadoMes(data).abierto;  // 'Le falta' solo sirve con el mes abierto
    // [2026-12-23] opts.filtro (operador): Les falta / Ya cumplieron / Todos. Sin dato cuenta como "Les falta".
    let barra = '';
    const conectar = () => el.querySelectorAll('.umbf button').forEach(b => b.onclick = () => { FILTRO = b.dataset.f; render(el, data, jugs, opts); el.scrollTop = 0; });
    let lista = jugs;
    if (opts.filtro && conFalta && jugs.length) {
      const listos = jugs.filter(j => yaListo((j.m||{})[ult])), faltanL = jugs.filter(j => !yaListo((j.m||{})[ult]));
      barra = '<div class="umbf">' + [['faltan','⏳ Les falta',faltanL],['listos','✅ Ya cumplieron',listos],['todos','👥 Todos',jugs]]
        .map(b => '<button type="button" data-f="' + b[0] + '" aria-pressed="' + (FILTRO === b[0]) + '">' + b[1] + ' (' + b[2].length + ')</button>').join('') + '</div>';
      lista = FILTRO === 'listos' ? listos : FILTRO === 'faltan' ? faltanL : jugs;
    }
    if (!lista.length) { el.innerHTML = barra + '<div class="vacio">' + (barra ? 'Nadie en esta lista' : 'Sin resultados') + '</div>'; conectar(); return; }
    const nodos = arbol(data, lista);
    const full = arbol(data, data.jugadores || []);   // conteo real de agentes aunque haya filtro
    const nAg = n => ((full.get(n) || {}).hijos || []).filter(k => red(k).length > 0).length;
    const ncol = 2 + meses.length + (opts.meses === 'todos' ? 3 : (conFalta ? 1 : 0));
    const tam = x => red(x).length;
    const orden = (a,b) => tam(b) - tam(a) || String(a.nombre).localeCompare(String(b.nombre), 'es');
    const raices = [...nodos.values()].filter(x => !x.padre && tam(x) > 0);
    const lideres = raices.filter(x => x.hijos.some(h => tam(h) > 0)).sort(orden);
    const indeps = raices.filter(x => !x.hijos.some(h => tam(h) > 0)).sort(orden);

    let h = '<table class="umb"><thead><tr><th class="u">Usuario</th><th>Agencia</th>' +
      meses.map(k => '<th>' + esc(mesLabel(k)) + '</th>').join('') +
      (opts.meses === 'todos' ? '<th>% cumpl.</th><th>Racha fallando</th><th>Racha máx.</th>' : (conFalta ? '<th>Le falta</th>' : '')) +
      '</tr></thead>';
    const filas = (x, esAg) => {
      let r = '<tbody>';
      // [2026-12-10] de MAS dias a MENOS dias en el ultimo mes (empate: mas minutos); sin dato al final
      const dd = j => { const m = (j.m||{})[ult]; return m && m.d != null ? m.d : -1; };
      const nn = j => { const m = (j.m||{})[ult]; return m && m.n != null ? m.n : -1; };
      // [2026-12-23] orden:'asc' (operador): por agencia y de MENOS a MAS; sin dato va arriba. Sin la opcion, igual que antes.
      const js = x.jugadores.slice().sort(opts.orden === 'asc'
        ? (a,b) => String(a.ag || '').localeCompare(String(b.ag || '')) || dd(a) - dd(b) || nn(a) - nn(b) || String(a.u).localeCompare(String(b.u))
        : (a,b) => dd(b) - dd(a) || nn(b) - nn(a) || String(a.u).localeCompare(String(b.u)));
      for (const j of js) {
        r += '<tr' + (esAg ? ' class="ag"' : '') + '><td class="u" title="' + esc(j.id) + '">' + esc(j.u) + apodoDe(j, opts) + (j.p ? '' : ' <span class="tag">no presente</span>') + '</td>' +
          '<td class="k c" title="' + esc(j.s + ' · ' + j.c) + '">' + esc(j.ag || '—') + '</td>' +
          meses.map(k => celda((j.m||{})[k])).join('') +
          (opts.meses === 'todos'
            ? '<td class="n">' + (j.pct == null ? '—' : Number(j.pct).toFixed(1) + '%') + '</td><td class="n">' + (j.ra ?? '—') + '</td><td class="n">' + (j.rm ?? '—') + '</td>'
            : (conFalta ? faltan((j.m||{})[ult]) : '')) +
          '</tr>';
      }
      return r + '</tbody>';
    };
    const cab = (x, cls, rol, extra) =>
      '<tbody class="grp"><tr class="gh ' + cls + '"><td colspan="' + ncol + '"><span class="gi">' +
      '<span class="gn" title="' + esc([...x.codigos].sort().join(' + ')) + '">' + esc(x.nombre) + '</span>' +
      rol + ' <span class="gs">' + (x.jugadores.length ? txt(cuenta(x.jugadores, ult)) : 'sus jugadores no entran en este filtro') + '</span>' + (extra || '') +
      '</span></td></tr></tbody>';
    const pintaAgente = (x, padre) => {
      const hs = x.hijos.filter(k => tam(k) > 0).sort(orden);
      let r = cab(x, 'agente', ' <span class="rol a">↳ AGENTE DE ' + esc(padre) + '</span>' +
        (nAg(x.nombre) ? ' <span class="rol l">LÍDER DE ' + nAg(x.nombre) + '</span>' : ''));
      r += filas(x, true);
      for (const k of hs) r += pintaAgente(k, x.nombre);
      return r;
    };
    if (lideres.length) {
      h += '<tbody><tr class="sec"><td colspan="' + ncol + '">👑 LÍDERES Y SUS AGENTES</td></tr></tbody>';
      for (const L of lideres) {
        const hs = L.hijos.filter(k => tam(k) > 0).sort(orden);
        h += cab(L, 'lider', ' <span class="rol l">👑 LÍDER · ' + nAg(L.nombre) + (nAg(L.nombre) === 1 ? ' agente' : ' agentes') + '</span>',
          '<span class="red">Toda su red: ' + txt(cuenta(red(full.get(L.nombre) || L), ult)) + '</span>');
        h += filas(L, false);
        for (const k of hs) h += pintaAgente(k, L.nombre);
      }
    }
    if (indeps.length) {
      h += '<tbody><tr class="sec"><td colspan="' + ncol + '">INDEPENDIENTES (no dependen de nadie)</td></tr></tbody>';
      for (const x of indeps) { h += cab(x, 'indep', ' <span class="rol i">INDEPENDIENTE</span>'); h += filas(x, false); }
    }
    el.innerHTML = barra + h + '</table>';
    conectar();
  }

  // [ARBOL 2026-12-27] Misma informacion que render(), por niveles que se abren: lider > agente > jugadores.
  // "Cumplen" usa yaListo(), la misma regla de la tabla. Los conteos son de TODO el contrato aunque haya filtro.
  let ARB_F = 'todos';
  const ARB_AB = new Set();   // ramas que abrio el usuario
  function renderArbol(el, data, jugs, opts){
    opts = opts || {};
    const est = estadoMes(data), ult = est.mes, mes = j => (j.m||{})[ult], listo = j => yaListo(mes(j));
    const listos = jugs.filter(listo), faltanL = jugs.filter(j => !listo(j));
    const lista = ARB_F === 'listos' ? listos : ARB_F === 'faltan' ? faltanL : jugs;
    const barra = '<div class="umbf">' + [['todos','👥 Todos',jugs],['faltan', est.abierto ? '⏳ Les falta' : '❌ No cumplieron',faltanL],['listos','✅ Cumplen',listos]]
      .map(b => '<button type="button" data-f="' + b[0] + '" aria-pressed="' + (ARB_F === b[0]) + '">' + b[1] + ' (' + b[2].length + ')</button>').join('') + '</div>';
    const full = arbol(data, data.jugadores || []), nodos = arbol(data, lista);
    const tam = x => red(x).length, todosDe = x => red(full.get(x.nombre) || x);
    const orden = (a,b) => todosDe(b).length - todosDe(a).length || String(a.nombre).localeCompare(String(b.nombre), 'es');
    const cumplen = js => '<span class="ac2"><b>' + js.filter(listo).length + ' de ' + js.length + '</b>cumplen</span>';
    const estado = j => {
      const x = mes(j);
      if (yaListo(x)) return '<span class="ae si">✅ CUMPLE</span>';
      if (!x || x.d == null || x.n == null) return '<span class="ae">— SIN DATOS</span>';
      if (x.x === true) return '<span class="ae">❌ NO CUMPLIÓ</span>';
      if (x.ud == null || x.un == null) return '<span class="ae">⏳ EN CURSO</span>';
      const fd = Math.max(0, x.ud - x.d), fm = Math.max(0, x.un - x.n);
      return '<span class="ae">⏳ LE FALTA ' + (fd ? fd + (fd === 1 ? ' día' : ' días') : '') + (fd && fm ? ' y ' : '') + (fm ? hm(fm) : '') + '</span>';
    };
    const val = (j,k) => { const x = mes(j); return x && x[k] != null ? x[k] : -1; };
    const filas = js => js.slice().sort((a,b) => val(a,'d') - val(b,'d') || val(a,'n') - val(b,'n') || String(a.u).localeCompare(String(b.u))).map(j => {
      const x = mes(j), hay = x && x.d != null && x.n != null;
      return '<div class="aj"><div><b>@' + esc(String(j.u).replace(/^@/, '')) + '</b>' + apodoDe(j, opts) +
        '<small>' + (hay ? x.d + (x.d === 1 ? ' día' : ' días') + ' · ' + hm(x.n) + (x.ud != null && x.un != null ? ' (mínimo ' + x.ud + ' días y ' + hm(x.un).replace(' 00m', '') + ')' : '') : 'sin datos del mes') + '</small></div>' + estado(j) + '</div>';
    }).join('');
    const caja = (clave, titulo, nota, js, cuerpo) => '<details data-k="' + esc(clave).replace(/"/g,'&quot;') + '"' + (opts.abrir || ARB_AB.has(clave) ? ' open' : '') + '><summary><span class="an"><b>' +
      titulo + '</b><small>' + nota + '</small></span>' + cumplen(js) + '</summary>' + cuerpo + '</details>';
    const rama = (x, ruta) => {
      const clave = ruta + '/' + x.nombre, todos = todosDe(x), f = full.get(x.nombre) || x;
      const hijos = x.hijos.filter(k => tam(k) > 0).sort(orden), nAg = f.hijos.filter(k => tam(k) > 0).length;
      const nota = esc([...f.codigos].sort().join(' + ')) + (nAg ? ' · 👑 líder de ' + nAg + (nAg === 1 ? ' agente' : ' agentes') : '') +
        (tam(x) !== todos.length ? ' · se ven ' + tam(x) : '');
      const cuerpo = !nAg ? filas(x.jugadores)
        : (x.jugadores.length ? caja(clave + '/*', 'Jugadores directos', 'sin agente de por medio', f.jugadores, filas(x.jugadores)) : '') + hijos.map(k => rama(k, clave)).join('');
      return caja(clave, esc(x.nombre), nota, todos, cuerpo);
    };
    const raices = [...nodos.values()].filter(x => !x.padre && tam(x) > 0).sort(orden);
    const esLider = x => ((full.get(x.nombre) || x).hijos).some(k => tam(k) > 0);
    const lid = raices.filter(esLider), ind = raices.filter(x => !esLider(x));
    el.innerHTML = barra + (lista.length ? '<div class="arb"><div class="umbf"><button type="button" data-todo="1">▼ Abrir todo</button><button type="button" data-todo="0">▶ Cerrar todo</button></div>' +
      (lid.length ? '<div class="sec2">👑 Líderes y sus agentes</div>' + lid.map(x => rama(x, '')).join('') : '') +
      (ind.length ? '<div class="sec2">Independientes (no dependen de nadie)</div>' + ind.map(x => rama(x, '')).join('') : '') + '</div>'
      : '<div class="vacio">Nadie en esta lista</div>');
    el.querySelectorAll('.umbf button[data-f]').forEach(b => b.onclick = () => { ARB_F = b.dataset.f; renderArbol(el, data, jugs, opts); });
    el.querySelectorAll('button[data-todo]').forEach(b => b.onclick = () => el.querySelectorAll('details').forEach(d => {
      d.open = b.dataset.todo === '1'; if (d.open) ARB_AB.add(d.dataset.k); else ARB_AB.delete(d.dataset.k); }));
    el.querySelectorAll('summary').forEach(s => s.addEventListener('click', () => { const d = s.parentNode; if (d.open) ARB_AB.delete(d.dataset.k); else ARB_AB.add(d.dataset.k); }));
  }

  // Lista para los <select> de contrato, en el mismo orden que la tabla
  function opcionesContrato(data){
    const nodos = arbol(data, data.jugadores || []);
    const tam = x => red(x).length, orden = (a,b) => tam(b) - tam(a) || String(a.nombre).localeCompare(String(b.nombre), 'es');
    const out = [];
    const add = (x, pref) => { out.push({ nombre: x.nombre, etiqueta: pref + x.nombre + ' (' + [...x.codigos].sort().join(' + ') + ')' });
      x.hijos.filter(k => tam(k) > 0).sort(orden).forEach(k => add(k, pref ? pref : '   ↳ ')); };
    const raices = [...nodos.values()].filter(x => !x.padre && tam(x) > 0).sort(orden);
    raices.filter(x => x.hijos.some(h => tam(h) > 0)).forEach(x => add(x, ''));
    raices.filter(x => !x.hijos.some(h => tam(h) > 0)).forEach(x => add(x, ''));
    return out;
  }
  // Nombres que caen bajo un contrato (el mismo + toda su red), para filtrar por lider
  function redDe(data, nombre){
    const nodos = arbol(data, data.jugadores || []); const x = nodos.get(nombre); const s = new Set();
    const rec = y => { s.add(y.nombre); y.hijos.forEach(rec); }; if (x) rec(x); else s.add(nombre); return s;
  }

  // Agencias matriz presentes (Vertex Live, Romero, Parkson LATAM, HX...), de mas jugadores a menos
  function agencias(data){ const m = new Map(); for (const j of (data.jugadores||[])) if (j.ag) m.set(j.ag, (m.get(j.ag)||0)+1);
    return [...m.entries()].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0],'es')).map(x => x[0]); }
  window.UmbralVista = { render, renderArbol, grupos, opcionesContrato, redDe, agencias, mesLabel, hm, estadoMes, etiquetaMes };
})();
