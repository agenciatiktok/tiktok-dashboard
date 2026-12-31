// =====================================================================
// hora-ampm.js — selector de hora a prueba de celulares  [FIX 2026-12-09]
// El <input type="time"> nativo en algunos celulares (navegador de WhatsApp/TikTok)
// no deja cambiar AM/PM. Esto lo cambia por 3 listas: Hora (1-12) · Min · AM/PM.
// El input original se queda (oculto) con el MISMO id y su .value sigue dando/recibiendo
// "HH:MM" en 24 h, así que el resto del código no cambia.
// .value = '' mientras la hora esté en "—".
// [V66 2026-12-30] Vacío = Hora "—" · 00 · PM. Con la hora en "—" no hay hora, aunque 00 y PM estén marcados.
// [V69 2026-12-30] Sin opciones "Min" ni "AM/PM": minutos 00-55 y solo AM o PM.
// =====================================================================
(function(){
  const st = document.createElement('style');
  st.textContent = '.hampm{display:flex;gap:6px}.hampm select{flex:1;min-width:0}'
    // [2026-12-23] en cel la hora va en su propio renglón: en media columna no se leía el número elegido
    + '@media (max-width:760px){.g2 > div:has(> .hampm){grid-column:1/-1}}';
  document.head.appendChild(st);
  const pad = n => String(n).padStart(2,'0');
  function montar(id){
    const inp = document.getElementById(id);
    if (!inp || inp.dataset.hampm) return;
    inp.dataset.hampm = '1';
    inp.type = 'hidden';
    const box = document.createElement('div'); box.className = 'hampm';
    const sh = document.createElement('select'), sm = document.createElement('select'), sa = document.createElement('select');
    sh.innerHTML = '<option value="">—</option>' + Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'</option>').join('');
    sm.innerHTML = Array.from({length:12},(_,i)=>'<option value="'+pad(i*5)+'">'+pad(i*5)+'</option>').join('');
    sa.innerHTML = '<option value="AM">AM</option><option value="PM">PM</option>';
    sh.setAttribute('aria-label','Hora'); sm.setAttribute('aria-label','Minutos'); sa.setAttribute('aria-label','AM o PM');
    box.append(sh, sm, sa); inp.after(box);
    const proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    function leer(){
      if (!sh.value || !sm.value || !sa.value) return '';
      let h = Number(sh.value) % 12; if (sa.value === 'PM') h += 12;
      return pad(h) + ':' + sm.value;
    }
    function poner(v){
      [...sm.options].forEach(o => { if (Number(o.value) % 5) o.remove(); }); // quita el minuto raro (8:52) de la batalla anterior
      const m = /^(\d{1,2}):(\d{2})/.exec(String(v || ''));
      if (!m) { sh.value = ''; sm.value = '00'; sa.value = 'PM'; return; }
      const h24 = Number(m[1]);
      sh.value = String(h24 % 12 === 0 ? 12 : h24 % 12);
      if (![...sm.options].some(o => o.value === m[2])) sm.add(new Option(m[2], m[2]));
      sm.value = m[2];
      sa.value = h24 >= 12 ? 'PM' : 'AM';
    }
    Object.defineProperty(inp, 'value', { configurable: true,
      get(){ return leer(); },
      set(v){ poner(v); proto.set.call(inp, leer()); } });
    inp.hampmIncompleta = () => !!sh.value && !leer();
    inp.value = proto.get.call(inp); // al abrir: — / 00 / PM, o la hora que ya traía
    [sh, sm, sa].forEach(s => s.addEventListener('change', () => { proto.set.call(inp, leer()); inp.dispatchEvent(new Event('change', {bubbles:true})); }));
  }
  // [2026-12-12] hora a medias: no se debe guardar como "sin hora"
  const incompleta = id => { const i = document.getElementById(id); return !!(i && i.hampmIncompleta && i.hampmIncompleta()); };
  window.HoraAMPM = { montar, incompleta };
})();
