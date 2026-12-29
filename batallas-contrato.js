// =====================================================================
// batallas-contrato.js — Batallas dentro del Panel de Pagos (token de CONTRATO)
// [BATALLAS 2026-12-09]
//
// El contrato (agente) puede:
//   - VER las batallas de sus jugadores (su contrato + su par A/B + los que le reportan).
//   - PEDIR una batalla: jugador, fecha, hora (del país del jugador), país/estado, tipo, notas.
//     Siempre queda "Pendiente"; un operador busca rival y la confirma.
//   - CAMBIAR o CANCELAR solo mientras está "Pendiente" y con la anticipación mínima.
//   Una vez "Sin rival" o "Confirmada", ya está en manos del operador: solo la ve.
// La página NO decide nada de esto: lo valida la base (batalla_crear / batalla_cambiar v6).
// El admin no usa esta vista: tiene batallas-operador.html.
// Usa ESTADO.token (panel-pagos), sb y esc (comun.js).
// =====================================================================
(function(){
  const ETQ = {pendiente:'⏳ Pendiente', sin_rival:'🔎 Buscando rival', confirmada:'✅ Confirmada', hecha:'🏁 Hecha', cancelada:'✖ Cancelada'};
  const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  let CAT = null, JUGS = [], BATS = [], ANTIC = 60, EDIT = null, acIdx = 0, acLista = [];
  // [V7 2026-12-10] pais del rival: codigo (MX) -> bandera + nombre; texto viejo ("Honduras") igual
  const NOM_PAIS = {MX:'México', US:'Estados Unidos', CA:'Canadá', ES:'España'};
  function paisRival(c){
    const zs = ((CAT&&CAT.zonas)||[]).filter(z=>z.pais===c);
    if(!zs.length) return c;
    const base = zs.find(z=>!z.estado);
    return (zs[0].bandera||'')+' '+(NOM_PAIS[c]||(base?base.etiqueta:c));
  }

  const css = document.createElement('style');
  css.textContent = `
#bcBtn{margin-left:8px}
body:has(#bcView:not(.hidden)) #btnMoneda{display:none} /* aquí no hay montos y tapaba botones */
#bcView{position:fixed;inset:0;background:#000;z-index:500;overflow:auto;padding:16px}
#bcView .bc-in{max-width:900px;margin:0 auto}
#bcView .bc-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
#bcView h2{margin:0;color:#00DEDB;font-size:22px}
#bcView .bc-nota{color:#cfcfcf;font-size:14px;background:#141414;border:1px solid #2a2a2a;border-radius:10px;padding:10px 12px;margin:8px 0 14px}
#bcView .bc-dia{margin:16px 0 6px;font-weight:700;color:#00DEDB;border-bottom:1px solid #2a2a2a;padding-bottom:4px}
#bcView .bc-b{background:#141414;border:1px solid #2a2a2a;border-radius:10px;padding:10px 12px;margin-bottom:8px}
#bcView .bc-l1{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
#bcView .bc-h{font-weight:700;font-size:18px}
#bcView .bc-s{color:#bdbdbd;font-size:13px}
#bcView .bc-est{font-size:13px;font-weight:700;padding:2px 8px;border-radius:12px;border:1px solid #555}
#bcView .bc-est.pendiente{color:#FFB020;border-color:#FFB020}
#bcView .bc-est.sin_rival{color:#ff7a70;border-color:#ff7a70}
#bcView .bc-est.confirmada{color:#00DEDB;border-color:#00DEDB}
#bcView .bc-acc{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
#bcView .bc-mini{background:#1d1d1d;border:1px solid #444;color:#fff;padding:7px 12px;border-radius:20px;cursor:pointer;font:inherit;font-size:14px}
#bcView .bc-mini.d{border-color:#F04438;color:#ff7a70}
#bcView .bc-vacio{color:#bdbdbd;text-align:center;padding:30px}
#bcForm{background:#141414;border:2px solid #00DEDB;border-radius:12px;padding:14px;margin-bottom:14px;position:relative}
#bcForm label{display:block;font-size:13px;color:#bdbdbd;margin:10px 0 3px}
#bcForm input,#bcForm select,#bcForm textarea{width:100%;background:#1d1d1d;border:1px solid #444;color:#fff;font:inherit;padding:9px 11px;border-radius:10px}
#bcForm input:focus,#bcForm select:focus,#bcForm textarea:focus{outline:2px solid #FFB020}
#bcMsg{position:fixed;left:10px;right:10px;top:10%;z-index:9999;background:#141414;border:2px solid #00DEDB;border-radius:14px;padding:14px;max-width:560px;margin:auto}
#bcMsg textarea{width:100%;margin-top:8px;font-size:14px}
#bcMsg.hidden{display:none}
.bc-aviso{font-size:13px;font-weight:700;color:#FFB020;margin-top:6px}
#bcForm .g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#bcForm .err{color:#ff7a70;min-height:18px;margin-top:8px;font-size:15px;font-weight:700;white-space:normal;overflow-wrap:anywhere;line-height:1.35}
#bcForm .err:not(:empty){background:rgba(240,68,56,.12);border:1px solid #F04438;border-radius:8px;padding:8px 10px}
#bcAc,#bcRivAc{display:none;position:static;margin-top:4px;background:#1d1d1d;border:1px solid #00DEDB;border-radius:10px;max-height:240px;overflow:auto}
#bcAc.on,#bcRivAc.on{display:block}
#bcAc div,#bcRivAc div{padding:9px 11px;cursor:pointer;border-bottom:1px solid #2a2a2a}
#bcAc div.sel,#bcAc div:hover,#bcRivAc div.sel,#bcRivAc div:hover{background:rgba(0,222,219,.18)}
#bcToast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#000;border:2px solid #00DEDB;padding:10px 16px;border-radius:20px;z-index:600;display:none;max-width:90vw}
#bcToast.mal{border-color:#F04438;color:#ff7a70}
/* [MOVIL paso 1 2026-12-27] */
@media (max-width:760px){
  #bcForm input:not([type=checkbox]):not([type=hidden]), #bcForm select, #bcForm textarea { min-height:44px; }
  #bcView button { min-height:44px; }
  #bcAc div, #bcRivAc div { min-height:44px; }
  #bcMsg textarea { font-size:16px; }
}
@media (max-width:520px){ #bcForm .g2 { grid-template-columns:1fr; } }
`;
  document.head.appendChild(css);

  function $(id){ return document.getElementById(id); }
  function escA(v){ return esc(v == null ? '' : v).replace(/"/g,'&quot;'); }
  function toast(t, mal){ const e=$('bcToast'); e.textContent=t; e.className=mal?'mal':''; e.style.display='block'; clearTimeout(toast.t); toast.t=setTimeout(()=>e.style.display='none', mal?7000:4000); }
  async function rpc(fn, args){ const {data,error}=await sb.rpc(fn, Object.assign({p_token: ESTADO.token}, args||{})); if(error) throw error; return data; }
  function errTxt(e){ return String((e && e.message) || e); }
  function hoy(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function usr(u){ const s=String(u||'').replace(/^@/,''); return s ? '@'+s : '(sin usuario)'; }
  function diaLabel(f){ const [y,m,d]=f.split('-').map(Number); const dt=new Date(y,m-1,d); return DIAS[dt.getDay()].replace(/^./,c=>c.toUpperCase())+' '+d+' de '+MESES[m-1]; }

  // ---------- estructura ----------
  function montar(){
    if ($('bcView')) return;
    const v = document.createElement('div'); v.id='bcView'; v.className='hidden';
    v.innerHTML = `<div class="bc-in">
      <div class="bc-top"><h2>⚔️ Batallas de mis jugadores</h2>
        <div><button class="btn" id="bcNueva">+ Pedir batalla</button> <button class="btn btn-secondary" id="bcCerrar">← Volver</button></div></div>
      <div class="bc-nota" id="bcNota"></div>
      <div id="bcForm" class="hidden">
        <b id="bcFormT">Pedir batalla</b>
        <div id="bcJugRow" style="position:relative"><label>Jugador (escribe su usuario)</label>
          <input id="bcJugQ" autocomplete="off" placeholder="Empieza a escribir…"><input type="hidden" id="bcJug"><div id="bcAc"></div></div>
        <div class="g2"><div><label>Fecha</label><input type="date" id="bcFecha"></div>
          <div><label>Hora del país del jugador (opcional)</label><input type="time" id="bcHora"></div></div>
        <div class="g2"><div><label>País / estado del jugador</label><select id="bcZona"></select></div>
          <div><label>Tipo</label><select id="bcTipo"></select></div></div>
        <div class="g2"><div><label>Rival</label><select id="bcRivTipo">
            <option value="">Sin rival (que el operador lo busque)</option>
            <option value="ag">Es de mi grupo</option>
            <option value="ext">NO es de la agencia</option></select></div>
          <div id="bcRivNivBox"><label>Nivel del rival (opcional)</label><input type="number" id="bcRivNiv" min="0" max="999" placeholder="Ej. 25"></div></div>
        <div class="g2" id="bcRivBox" style="display:none"><div style="position:relative"><label id="bcRivL">Rival</label>
            <input id="bcRival" autocomplete="off"><input type="hidden" id="bcRivalId"><div id="bcRivAc"></div></div>
          <div id="bcPaisRBox"><label>País del rival</label><select id="bcPaisR"></select></div></div>
        <div class="g2"><div><label>Reto</label><select id="bcRetoSi"><option value="">Sin reto</option><option value="si">Con reto</option></select></div>
          <div><label id="bcRetosL" style="display:none">¿Cuál reto?</label><input id="bcRetos" placeholder="Ej. La Cagada de la Gaviota" style="display:none"></div></div>
        <label id="bcConfRow" style="display:none;margin-top:10px;font-size:15px;font-weight:700;color:#FFB020;cursor:pointer">
          <input type="checkbox" id="bcConf" style="width:auto;margin-right:8px;transform:scale(1.3)">✅ Ya está cuadrada con el rival: confirmarla yo</label>
        <label>Notas para el operador (opcional)</label><textarea id="bcNotas" rows="2"></textarea>
        <div class="err" id="bcErr"></div>
        <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="bcGuardar" style="flex:1">Enviar</button><button class="btn btn-secondary" id="bcCancelarForm">Cancelar</button></div>
      </div>
      <div id="bcLista"></div>
      <div id="bcMsg" class="hidden"><b>Mensaje para tu grupo</b><textarea id="bcMsgTxt" rows="10" readonly></textarea>
        <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="bcMsgCopy" style="flex:1">📋 Copiar</button><button class="btn btn-secondary" id="bcMsgCerrar">Cerrar</button></div></div>
    </div><div id="bcToast"></div>`;
    document.body.appendChild(v);
    if (window.HoraAMPM) HoraAMPM.montar('bcHora');   // [FIX 2026-12-09] AM/PM en celulares
    const sePuede = () => !window.Atras || !Atras.cancelar || Atras.cancelar('bcForm'); // [2026-12-23] pregunta si hay algo sin guardar
    $('bcCerrar').onclick = () => { if (sePuede()) v.classList.add('hidden'); };
    $('bcNueva').onclick = abrirNueva;
    $('bcCancelarForm').onclick = () => { if (sePuede()) $('bcForm').classList.add('hidden'); };
    $('bcGuardar').onclick = guardar;
    // [2026-12-10] el error se ve completo y la pantalla se mueve hasta el (celular)
    new MutationObserver(() => { const e=$('bcErr'); if(e.textContent) e.scrollIntoView({block:'center', behavior:'smooth'}); })
      .observe($('bcErr'), {childList:true, characterData:true, subtree:true});
    $('bcLista').addEventListener('click', accion);
    $('bcJugQ').addEventListener('input', () => { $('bcJug').value=''; acIdx=0; acPintar(); });

    $('bcJugQ').addEventListener('keydown', e => {
      if(!$('bcAc').classList.contains('on')) return;
      if(e.key==='ArrowDown'){e.preventDefault();acIdx=Math.min(acIdx+1,acLista.length-1);acPintar();}
      else if(e.key==='ArrowUp'){e.preventDefault();acIdx=Math.max(acIdx-1,0);acPintar();}
      else if(e.key==='Enter'){e.preventDefault(); if(acLista[acIdx]) acElegir(acLista[acIdx]);}
      else if(e.key==='Escape'){$('bcAc').classList.remove('on');}
    });
    $('bcAc').addEventListener('mousedown', e => { const d=e.target.closest('div[data-i]'); if(d){ e.preventDefault(); acElegir(acLista[Number(d.dataset.i)]); } });
    // [V10 2026-12-10] rival: de mi grupo (buscador) o de fuera (texto)
    $('bcRivTipo').addEventListener('change', () => {
      const t=$('bcRivTipo').value, o = t==='ag' && EDIT && EDIT.rival_id_tiktok ? EDIT : {};   // regresó a "de mi grupo": lo que ya tenía
      $('bcRival').value = t==='ext' ? nomFuera(EDIT) : ''; $('bcRivalId').value='';
      $('bcRivNiv').value = o.rival_nivel!=null ? o.rival_nivel : ''; paisesRival(o.pais_rival||''); rivTipo();
    });
    $('bcRetoSi').addEventListener('change', retoVer);
    $('bcMsgCerrar').onclick = () => $('bcMsg').classList.add('hidden');
    $('bcMsgCopy').onclick = async () => { try{ await navigator.clipboard.writeText($('bcMsgTxt').value); toast('Mensaje copiado'); }catch(e){ $('bcMsgTxt').select(); toast('Selecciona y copia a mano', true); } };
    $('bcRival').addEventListener('input', () => { $('bcRivalId').value=''; rvIdx=0; rvPintar(); });

    $('bcRival').addEventListener('keydown', e => {
      if(!$('bcRivAc').classList.contains('on')) return;
      if(e.key==='ArrowDown'){e.preventDefault();rvIdx=Math.min(rvIdx+1,rvLista.length-1);rvPintar();}
      else if(e.key==='ArrowUp'){e.preventDefault();rvIdx=Math.max(rvIdx-1,0);rvPintar();}
      else if(e.key==='Enter'){e.preventDefault(); if(rvLista[rvIdx]) rvElegir(rvLista[rvIdx]);}
      else if(e.key==='Escape'){$('bcRivAc').classList.remove('on');}
    });
    $('bcRivAc').addEventListener('mousedown', e => { const d=e.target.closest('div[data-i]'); if(d){ e.preventDefault(); rvElegir(rvLista[Number(d.dataset.i)]); } });
    document.addEventListener('click', e => { if(!e.target.closest('#bcRivBox')) $('bcRivAc').classList.remove('on'); });
  }

  // ---------- rival ----------
  let rvIdx = 0, rvLista = [];
  function retoVer(){ const si=$('bcRetoSi').value==='si'; $('bcRetos').style.display=si?'block':'none'; $('bcRetosL').style.display=si?'block':'none'; if(!si) $('bcRetos').value=''; }
  // [FUERA 2026-12-27] rival que NO es de la agencia: solo nombre, y opcional
  const RIVAL_FUERA = 'Rival de fuera';
  const mismoNombre = (x,y) => [x,y].map(v=>String(v||'').trim().replace(/^@/,'').toLowerCase()).reduce((m,n)=>m===n);
  function nomFuera(b){ return b && b.rival && !b.rival_id_tiktok && b.rival!==RIVAL_FUERA ? b.rival : ''; }
  function rivTipo(){
    const t=$('bcRivTipo').value;
    $('bcConfRow').style.display = t ? 'block' : 'none'; if(!t) $('bcConf').checked=false;
    $('bcRivBox').style.display = t ? 'grid' : 'none';
    $('bcRivNivBox').style.display = $('bcPaisRBox').style.display = t==='ag' ? '' : 'none';
    $('bcRivL').textContent = t==='ag' ? 'Rival de mi grupo (escribe su usuario)' : 'Nombre del rival (opcional)';
    $('bcRival').placeholder = t==='ag' ? 'Empieza a escribir…' : 'Si lo dejas vacío: '+RIVAL_FUERA;
    $('bcRivAc').classList.remove('on');
  }
  function rvPintar(){
    const box=$('bcRivAc');
    if($('bcRivTipo').value!=='ag'){ box.classList.remove('on'); return; }
    const q=$('bcRival').value.trim().toLowerCase().replace(/^@/,''), yo = EDIT ? EDIT.id_tiktok : $('bcJug').value;
    if(q.length<2){ box.classList.remove('on'); rvLista=[]; return; }   // [2026-12-10] desde 2 letras
    rvLista=JUGS.filter(j=>j.id_tiktok!==yo && [j.usuario,j.apodo,j.nombre_poster,j.id_tiktok].some(v=>v&&String(v).toLowerCase().includes(q))).slice(0,5);
    if(!rvLista.length){ box.innerHTML='<div>Nadie de tu grupo con ese nombre</div>'; box.classList.add('on'); return; }
    rvIdx=Math.min(Math.max(rvIdx,0),rvLista.length-1);
    box.innerHTML=rvLista.map((j,i)=>'<div data-i="'+i+'" class="'+(i===rvIdx?'sel':'')+'">'+esc(usr(j.usuario))+(j.apodo?' · '+esc(j.apodo):'')+'</div>').join('');
    box.classList.add('on');
  }
  function rvElegir(j){ $('bcRivalId').value=j.id_tiktok; $('bcRival').value=usr(j.usuario)+(j.apodo?' · '+j.apodo:''); $('bcRivAc').classList.remove('on'); }
  function paisesRival(actual){
    const m=new Map();
    for(const z of ((CAT&&CAT.zonas)||[])){ if(!m.has(z.pais)) m.set(z.pais,{c:z.pais,b:z.bandera||'',n:NOM_PAIS[z.pais]||(z.estado?z.pais:z.etiqueta)}); if(!z.estado&&!NOM_PAIS[z.pais]) m.get(z.pais).n=z.etiqueta; }
    const orden={MX:0,US:2,CA:3,ES:4}, lugar=c=>orden[c]??1; // [2026-12-23] México, Latinoamérica, EE. UU., Canadá, España
    const xs=[...m.values()].sort((a,b)=>lugar(a.c)-lugar(b.c)||a.n.localeCompare(b.n,'es'));
    let h='<option value="">—</option>'+xs.map(x=>'<option value="'+escA(x.c)+'">'+esc(x.b+' '+x.n)+'</option>').join('');
    if(actual && !m.has(actual)) h+='<option value="'+escA(actual)+'">'+esc(actual)+'</option>';
    $('bcPaisR').innerHTML=h; $('bcPaisR').value=actual||'';
  }

  function acPintar(){
    const q=$('bcJugQ').value.trim().toLowerCase().replace(/^@/,''), box=$('bcAc');
    if(q.length<2){ box.classList.remove('on'); acLista=[]; return; }   // [2026-12-10] desde 2 letras
    acLista=JUGS.filter(j=>[j.usuario,j.apodo,j.nombre_poster,j.id_tiktok].some(v=>v&&String(v).toLowerCase().includes(q))).slice(0,5);
    if(!acLista.length){ box.innerHTML='<div>Sin coincidencias</div>'; box.classList.add('on'); return; }
    acIdx=Math.min(Math.max(acIdx,0),acLista.length-1);
    box.innerHTML=acLista.map((j,i)=>'<div data-i="'+i+'" class="'+(i===acIdx?'sel':'')+'">'+esc(usr(j.usuario))+(j.apodo?' · '+esc(j.apodo):'')+'</div>').join('');
    box.classList.add('on');
  }
  function acElegir(j){ $('bcJug').value=j.id_tiktok; $('bcJugQ').value=usr(j.usuario)+(j.apodo?' · '+j.apodo:''); $('bcAc').classList.remove('on'); }

  // ---------- abrir ----------
  async function abrir(){
    montar();
    $('bcView').classList.remove('hidden');
    $('bcForm').classList.add('hidden');
    $('bcLista').innerHTML='<div class="bc-vacio">Cargando…</div>';
    try{
      if(!CAT){
        const s = await rpc('batallas_sesion'); const ses = Array.isArray(s)?s[0]:s;
        ANTIC = Number(ses && ses.anticipacion_min) || 60;
        CAT = await rpc('batallas_catalogos');
        $('bcTipo').innerHTML=(CAT.tipos||[]).map(t=>'<option value="'+escA(t.clave)+'">'+esc(t.etiqueta)+'</option>').join('');
        $('bcZona').innerHTML='<option value="">— elige —</option>'+opcionesZonas(CAT.zonas,z=>z.pais+'|'+(z.estado||''),null,true);
        JUGS = await rpc('batallas_jugadores') || [];
      }
      $('bcNota').innerHTML = 'Pide con <b>'+ANTIC+' minutos</b> o más de anticipación. ¿Ya tienes rival? Ponlo y confírmala.'
        + '<details><summary style="cursor:pointer;min-height:44px;line-height:44px;color:#00DEDB">Ver reglas</summary>Si ya la cuadraste con el rival (de tu grupo o de fuera), ponlo y <b>confírmala tú</b>; si no, un operador le busca rival. Pendiente: la puedes cambiar o cancelar. Confirmada: ya no se cambia; solo la cancelas si tú la confirmaste.</details>';
      await cargar();
    }catch(e){ $('bcLista').innerHTML='<div class="bc-vacio">No se pudo cargar: '+esc(errTxt(e))+'</div>'; }
  }

  async function cargar(){
    const desde=new Date(); desde.setDate(desde.getDate()-7);
    BATS = await rpc('batallas_listar', {p_desde: desde.toISOString().slice(0,10)}) || [];
    pintar();
  }

  function pintar(){
    if(!BATS.length){ $('bcLista').innerHTML='<div class="bc-vacio">No hay batallas recientes de tus jugadores.</div>'; return; }
    let h='', dia=null;
    for(const b of BATS){
      if(b.fecha!==dia){ dia=b.fecha; h+='<div class="bc-dia">'+esc(diaLabel(b.fecha))+'</div>'; }
      const loc = b.hora_local ? b.hora_local.slice(11) : null;
      const editable = b.estatus==='pendiente';
      const conRival = !!(b.rival || b.rival_id_tiktok);
      const confPorMi = b.estatus==='confirmada' && (b.ultimo_por_tipo==='contrato' || (!b.ultimo_por_tipo && b.asignada_por_tipo==='contrato'));
      const rival = b.rival ? 'vs '+(b.rival_apodo?esc(b.rival_apodo)+' ':'')+esc(b.rival_id_tiktok?'@'+String(b.rival).replace(/^@/,''):b.rival)+(b.pais_rival?' ('+esc(paisRival(b.pais_rival))+')':'') : '';
      const tipo = ((CAT&&CAT.tipos)||[]).find(t=>t.clave===b.tipo); const tipoTxt = tipo ? tipo.etiqueta : (b.tipo||'');
      h+='<div class="bc-b"><div class="bc-l1">'+
        '<span class="bc-h">'+(b.hora_mexico?'🇲🇽 '+esc(b.hora_mexico):(!b.hora_utc && ['pendiente','sin_rival'].includes(b.estatus) && b.fecha < new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City'}).format(new Date()) ? '⚠️ Vencida (sin hora)' : 'Hora por confirmar'))+'</span>'+
        (loc?'<span class="bc-s">'+esc(loc)+' hora de '+esc(b.pais_jugador)+(b.estado_jugador?'/'+esc(b.estado_jugador):'')+'</span>':'')+
        '<b>'+esc(usr(b.usuario))+'</b>'+
        '<span class="bc-est '+escA(b.estatus)+'">'+esc(ETQ[b.estatus]||b.estatus)+'</span></div>'+
        '<div class="bc-s">'+[esc(tipoTxt), rival, b.retos?'🎯 Reto: '+esc(b.retos):'', b.notas?'📝 '+esc(b.notas):''].filter(Boolean).join(' · ')+'</div>'+
        (editable ? '<div class="bc-aviso">'+(conRival?(b.hora_utc?'⏳ Rival puesto: confírmala tú o espera al operador':'⏳ Rival puesto: ponle hora para poder confirmarla'):'⏳ Esperando que un operador le busque rival')+'</div>' : '')+
        (editable
          ? '<div class="bc-acc">'+(conRival&&b.hora_utc?'<button class="bc-mini" data-a="conf" data-id="'+b.id+'">✅ Confirmar</button>':'')+'<button class="bc-mini" data-a="edit" data-id="'+b.id+'">✏️ Cambiar</button><button class="bc-mini d" data-a="cancel" data-id="'+b.id+'">Cancelar</button></div>'
          : (b.estatus==='confirmada'
              ? '<div class="bc-acc"><button class="bc-mini" data-a="msg" data-id="'+b.id+'">📋 Mensaje</button>'+(confPorMi?'<button class="bc-mini d" data-a="cancel" data-id="'+b.id+'">Cancelar</button>':'')+'</div>'+
                (confPorMi?'':'<div class="bc-s" style="margin-top:6px">La confirmó un operador: para cambios, avísale.</div>')
              : (b.estatus==='sin_rival' ? '<div class="bc-s" style="margin-top:6px">Para cambios, avisa a un operador.</div>' : '')))+
        '</div>';
    }
    $('bcLista').innerHTML=h;
  }

  // ---------- formulario ----------
  function limpiar(){ ['bcJug','bcJugQ','bcHora','bcNotas','bcRival','bcRivalId','bcRivNiv','bcRetos'].forEach(i=>$(i).value=''); $('bcRivTipo').value=''; $('bcRetoSi').value=''; retoVer(); $('bcConf').checked=false; paisesRival(''); rivTipo(); $('bcZona').value=''; $('bcErr').textContent=''; $('bcFecha').value=hoy(); if($('bcTipo').options.length) $('bcTipo').value=$('bcTipo').options[0].value; }
  function abrirNueva(){
    EDIT=null; limpiar();
    $('bcFormT').textContent='Pedir batalla'; $('bcGuardar').textContent='Enviar';
    $('bcJugRow').style.display='block';
    $('bcForm').classList.remove('hidden'); $('bcJugQ').focus();
  }
  function abrirEditar(b){
    EDIT=b; limpiar();
    $('bcFormT').textContent='Cambiar batalla de '+usr(b.usuario); $('bcGuardar').textContent='Guardar cambios';
    $('bcJugRow').style.display='none';
    $('bcFecha').value = b.hora_local ? b.hora_local.slice(0,10) : b.fecha;
    $('bcHora').value  = b.hora_local ? b.hora_local.slice(11,16) : '';
    $('bcZona').value  = (b.pais_jugador||'')+'|'+(b.estado_jugador||'');
    $('bcTipo').value  = b.tipo || $('bcTipo').value;
    $('bcNotas').value = b.notas || '';
    $('bcRivTipo').value = b.rival_id_tiktok ? 'ag' : (b.rival ? 'ext' : ''); rivTipo();
    if(b.rival_id_tiktok){ $('bcRivalId').value=b.rival_id_tiktok; $('bcRival').value=usr(b.rival)+(b.rival_apodo?' · '+b.rival_apodo:''); }
    else $('bcRival').value = nomFuera(b);
    $('bcRivNiv').value = b.rival_nivel!=null ? b.rival_nivel : '';
    paisesRival(b.pais_rival||'');
    $('bcRetoSi').value = b.retos ? 'si' : ''; retoVer(); $('bcRetos').value = b.retos || '';
    $('bcForm').classList.remove('hidden'); window.scrollTo(0,0); $('bcView').scrollTop=0;
  }

  async function guardar(){
    const btn=$('bcGuardar'); if(btn.disabled) return;
    $('bcErr').textContent='';
    if(!EDIT && !$('bcJug').value) return $('bcErr').textContent='Elige el jugador de la lista';
    if(!$('bcFecha').value) return $('bcErr').textContent='Falta la fecha';
    if(window.HoraAMPM && HoraAMPM.incompleta('bcHora')) return $('bcErr').textContent='Completa la hora (hora, minutos y AM/PM) o déjala vacía';
    if(!$('bcZona').value) return $('bcErr').textContent='Elige el país (y estado si aplica) del jugador';
    const [pais, estado] = $('bcZona').value.split('|');
    const rt=$('bcRivTipo').value, rid=$('bcRivalId').value, rtxt=$('bcRival').value.trim(), nivS=$('bcRivNiv').value.trim();
    if(rt==='ag' && !rid) return $('bcErr').textContent='Elige al rival de la lista (o cambia a "NO es de la agencia")';
    if(rt==='ag' && nivS!=='' && !/^\d{1,3}$/.test(nivS)) return $('bcErr').textContent='Nivel del rival: número de 0 a 999';
    const niv = nivS==='' ? null : Number(nivS), pr = rt==='ag' ? $('bcPaisR').value : '';
    const fuera = rtxt || RIVAL_FUERA;   // [FUERA 2026-12-27] nombre opcional
    const reto = $('bcRetoSi').value==='si' ? $('bcRetos').value.trim() : '';
    if($('bcRetoSi').value==='si' && !reto) return $('bcErr').textContent='Escribe cuál es el reto (o elige Sin reto)';
    const conf = !!rt && $('bcConf').checked;
    if(conf && !$('bcHora').value) return $('bcErr').textContent='Para confirmarla falta la hora';
    btn.disabled=true;
    try{
      if(!EDIT){
        await rpc('batalla_crear', { p_id_tiktok:$('bcJug').value, p_fecha:$('bcFecha').value, p_hora:$('bcHora').value||null,
          p_pais:pais, p_estado:estado||null, p_tipo:$('bcTipo').value, p_notas:$('bcNotas').value||null,
          p_rival: rt==='ext' ? fuera : null, p_rival_id_tiktok: rt==='ag' ? rid : null,
          p_rival_nivel: rt==='ag' ? niv : null, p_pais_rival: pr || null, p_retos: reto || null,
          p_estatus: conf ? 'confirmada' : 'pendiente' });
        toast(conf ? 'Batalla confirmada. Ya puedes compartir el mensaje con tu grupo.' : (rt ? 'Batalla pedida con rival. Confírmala tú o espera al operador.' : 'Batalla pedida. Un operador le buscará rival.'));
      } else {
        const b=EDIT, c={};
        const fa=b.hora_local?b.hora_local.slice(0,10):b.fecha, ho=b.hora_local?b.hora_local.slice(11,16):'';
        if($('bcFecha').value!==fa) c.fecha=$('bcFecha').value;
        if($('bcHora').value!==ho) c.hora=$('bcHora').value;
        if(pais!==b.pais_jugador || (estado||'')!==(b.estado_jugador||'')){ c.pais=pais; c.estado=estado||''; }
        if($('bcTipo').value!==(b.tipo||'')) c.tipo=$('bcTipo').value;
        if($('bcNotas').value!==(b.notas||'')) c.notas=$('bcNotas').value;
        if(rt==='ag'){ if(rid!==(b.rival_id_tiktok||'')) c.rival_id_tiktok=rid; }
        else if(rt==='ext'){ if(fuera!==b.rival || b.rival_id_tiktok){ c.rival=fuera; c.rival_id_tiktok=''; } }
        else if(b.rival || b.rival_id_tiktok){ c.rival=''; c.rival_id_tiktok=''; }
        // [FUERA 2026-12-27] de fuera ya no se piden nivel ni país: los que ya tenía la batalla se quedan.
        // Se quitan si cambió el rival (eran de otra persona). Solo @ o mayúsculas no cuenta como cambio.
        if(rt==='ext'){
          if(b.rival && (b.rival_id_tiktok || !mismoNombre(fuera,b.rival))){ if(b.rival_nivel!=null) c.rival_nivel=''; if(b.pais_rival) c.pais_rival=''; }
        } else if(rt==='ag'){
          if(niv!==(b.rival_nivel==null?null:b.rival_nivel)) c.rival_nivel = niv===null ? '' : niv;
          if(pr!==(b.pais_rival||'')) c.pais_rival=pr;
        }
        if(reto!==(b.retos||'')) c.retos=reto;
        if(conf) c.estatus='confirmada';
        if(!Object.keys(c).length){ $('bcForm').classList.add('hidden'); toast('Sin cambios'); return; }
        await rpc('batalla_cambiar', { p_id:b.id, p_cambios:c });
        toast(c.estatus==='confirmada' ? 'Batalla confirmada. Ya puedes compartir el mensaje con tu grupo.' : 'Cambios guardados');
      }
      $('bcForm').classList.add('hidden');
      await cargar();
    }catch(e){ $('bcErr').textContent = errTxt(e); }
    finally{ btn.disabled=false; }
  }

  async function accion(ev){
    const bt=ev.target.closest('button[data-a]'); if(!bt) return;
    const b=BATS.find(x=>x.id===Number(bt.dataset.id)); if(!b) return;
    if(bt.dataset.a==='edit') return abrirEditar(b);
    if(bt.dataset.a==='msg'){
      try{ const t=await rpc('batalla_mensaje',{p_id:b.id}); $('bcMsgTxt').value=t||''; $('bcMsg').classList.remove('hidden'); }
      catch(e){ toast(errTxt(e), true); }
      return;
    }
    if(bt.dataset.a==='conf'){
      if(!confirm('¿Confirmar la batalla de '+usr(b.usuario)+' vs '+(b.rival||'')+'? Ya no la podrás cambiar (solo cancelar).')) return;
      bt.disabled=true;
      try{ await rpc('batalla_cambiar',{p_id:b.id,p_cambios:{estatus:'confirmada'}}); toast('Batalla confirmada. Ya puedes compartir el mensaje con tu grupo.'); await cargar(); }
      catch(e){ toast(errTxt(e), true); bt.disabled=false; }
      return;
    }
    if(bt.dataset.a==='cancel'){
      if(!confirm('¿Cancelar la batalla de '+usr(b.usuario)+'?')) return;
      bt.disabled=true;
      try{ await rpc('batalla_cambiar',{p_id:b.id,p_cambios:{estatus:'cancelada'}}); toast('Batalla cancelada'); await cargar(); }
      catch(e){ toast(errTxt(e), true); bt.disabled=false; }
    }
  }

  // ---------- [V18.2 2026-12-15] el botón del encabezado se quitó: Batallas vive en la pestaña "⚔️ Batallas" de panel-pagos ----------
  // (la pestaña llama BatallasContrato.abrir()). La lógica de batallas no cambia.
  function ponerBoton(){ /* sin botón en el encabezado */ }
  // el panel decide el tipo al entrar: se revisa cuando la app se muestra
  const obs = new MutationObserver(() => { if(!$('app').classList.contains('hidden')) ponerBoton(); else { const b=$('bcBtn'); if(b) b.remove(); CAT=null; JUGS=[]; const v=$('bcView'); if(v) v.classList.add('hidden'); } });
  window.addEventListener('DOMContentLoaded', () => { const app=$('app'); if(app) obs.observe(app, {attributes:true, attributeFilter:['class']}); });
  window.BatallasContrato = { abrir };
})();
