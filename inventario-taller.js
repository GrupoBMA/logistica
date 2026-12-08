/* Taller de aditamentos (30-nov-2026, pedido del usuario). Los aditamentos de un vehículo especial (caja, toldo… y su
   nota) se trabajan como UN conjunto desde que se guarda la orden, sin esperar al vehículo:
   Herrería → Forrado → Pintura → Listo para montar. El vehículo sigue su línea y, después de Revisión, espera en
   Montaje hasta que su conjunto está listo. También se hacen conjuntos para existencia (sin orden); una orden igual
   toma uno de existencia antes de crear otro (lo hace Supabase al guardar la orden). */
(function(){
  var H = window.InventarioApp._h, E = H.E, I = H.I, esc = H.esc, q = H.q;

  var ETAPAS = [
    {id: 'herreria', nombre: 'Herrería', boton: '✓ Terminar herrería', color: '#6c7a91'},
    {id: 'forrado', nombre: 'Forrado', boton: '✓ Terminar forrado', color: '#9a6ee0'},
    {id: 'pintura', nombre: 'Pintura', boton: '✓ Terminar pintura', color: '#e7698a'},
    {id: 'listo', nombre: 'Listos para montar', boton: '', color: '#3f9f5d'}
  ];
  H.TALLER_ETAPAS = ETAPAS;
  function etapa(id){ return ETAPAS.filter(function(x){ return x.id===id })[0] || {id: id, nombre: id} }
  H.tallerEtapa = etapa;
  function activos(l){ return (l||[]).filter(function(x){ return x.activo!==false }) }
  function dias(desde){
    var n = Math.max(0, Math.floor((Date.now() - new Date(desde).getTime()) / 864e5));
    return n===0 ? 'hoy' : n===1 ? '1 día' : n+' días';
  }
  function deQuien(t){
    var v = t.venta;
    if(!v) return 'Para existencia';
    // Showroom sin folio (5-dic-2026): el vehículo y "Showroom"
    var rem = H.prod && !H.prod.esCliente(v) ? H.prod.nombreVeh({modelo_id: t.modelo_id, opciones: v.opciones, color_id: v.color_id})+' · '+H.prod.ordenDe(v) : 'Remisión '+(v.sucursal ? v.sucursal+'-' : '')+v.remision;
    return rem + (v.partes > 1 ? ' · '+v.parte+' de '+v.partes : '');
  }
  // En qué va el vehículo de la orden
  function estadoVeh(t){
    if(!t.venta) return '';
    // Pieza vendida sola (cabina, toldo…; 8-dic-2026): no hay vehículo que esperar
    if(t.sola) return '<span class="etq chica">Se vende sola</span>';
    var h = t.vehiculo;
    if(!h) return '<span class="etq chica">Vehículo por armar</span>';
    if(h.etapa==='montaje') return '<span class="etq '+(t.etapa==='listo' ? 'ok' : 'rojo')+' chica">El vehículo ya espera en Montaje</span>';
    var nom = H.prod ? H.prod.etapa(h.etapa).nombre : h.etapa;
    return '<span class="etq azul chica">Vehículo en '+esc(nom)+'</span>';
  }

  var T = {lista: [], form: null};

  H.DIBUJAR.taller = function(m){
    if(H.tallerNuevo){ H.tallerNuevo = false; T.form = {bodega: E.rol==='bodega' ? E.bodega : E.verBodega, modelo_id: null, adit: {}, nota: '', cantidad: 0, error: ''}; }
    H.rpc('inv_taller', {p_bodega: E.verBodega}).then(function(l){
      if(E.seccion!=='taller') return;
      T.lista = l; dibujar(m);
    }).catch(function(err){ m.innerHTML = '<p class="inv-error">'+esc(H.mensaje(err))+'</p>' });
  };

  function tarjeta(t){
    var mod = I.porId(E.cat.modelos, t.modelo_id), tipo = H.tipoVeh(mod), e = etapa(t.etapa), escribe = H.puedeEscribir();
    var adit = I.nombreAditamentos(t.aditamentos || [], E.cat);
    var veh = t.venta ? I.nombreModelo({modelo_id: t.modelo_id, opciones: t.venta.opciones || []}, E.cat) : (mod ? mod.nombre : '');
    // Del color de su vehículo; en gris si no se sabe o si es para existencia (8-dic-2026, pedido del usuario)
    var ico = mod ? H.icoVehiculo({modelo_id: t.modelo_id, opciones: t.venta ? t.venta.opciones || [] : [], color_id: t.venta ? t.venta.color_id : null}) : (window.Siluetas ? Siluetas.imagen('caja', null, 'gris') : '');
    var col = t.venta && t.venta.color_id!=null ? I.porId(E.cat.colores, t.venta.color_id) : null, hx = col && H.hexColor(col.nombre);
    var html = '<div class="tc ta-t">'+
      '<div class="ta-arriba">'+ico+'<span class="ta-tit"><b>'+esc(adit || (t.sola && t.nota) || 'Especial')+'</b><small>'+esc(deQuien(t))+'</small></span><span class="ta-dias">'+esc(dias(t.etapa_desde))+'</span></div>'+
      (veh ? '<small>'+(hx ? '<span class="pt-col" style="background:'+hx+'"></span>' : '')+esc(veh)+(col ? ' · '+esc(col.nombre) : '')+'</small>' : '')+
      (t.nota && !(t.sola && !adit) ? '<small>Nota: '+esc(t.nota)+'</small>' : '')+
      (t.venta ? '<div class="tc-etq">'+estadoVeh(t)+'</div>' : '');
    if(escribe){
      var regresa = t.etapa==='herreria' ? (t.venta ? '' : 'Quitar') : '↩ Regresar';
      html += '<div class="tc-btns">'+(e.boton ? '<button type="button" class="btn prin" data-ta="avanzar" data-id="'+t.id+'">'+esc(e.boton)+'</button>' : '')+
        (regresa ? '<button type="button" class="btn" data-ta="regresar" data-id="'+t.id+'">'+esc(regresa)+'</button>' : '')+'</div>';
    }
    if(t.etapa==='listo') html += '<small>'+(t.sola ? 'Lista para entregar.' : t.venta ? 'Se monta desde la línea, en Montaje.' : 'Lo toma la siguiente orden igual.')+'</small>';
    return html + '</div>';
  }

  function dibujar(m){
    var html = '';
    if(H.puedeEscribir()){
      html += T.form ? formExistencia()
        : '<div class="acciones" style="margin:0 0 16px"><button type="button" class="btn" data-ta="nuevo">+ Hacer para existencia</button></div>';
    }
    html += '<div class="ta-cols">'+ETAPAS.map(function(e){
      var ts = T.lista.filter(function(t){ return t.etapa===e.id })
        // Primero los de orden cuyo vehículo ya espera en Montaje, luego los de orden y al final los de existencia
        .sort(function(a, b){ return peso(a) - peso(b) || String(a.etapa_desde).localeCompare(String(b.etapa_desde)) });
      return '<section class="tc-col"><h2><span class="ta-pt" style="background:'+e.color+'"></span>'+esc(e.nombre)+'<span class="tc-n">'+ts.length+'</span></h2>'+
        (ts.length ? ts.map(tarjeta).join('') : '<p class="ln-pista">Nada aquí.</p>')+'</section>';
    }).join('')+'</div>';
    m.innerHTML = html;
  }
  function peso(t){ return !t.venta ? 2 : (t.vehiculo && t.vehiculo.etapa==='montaje' ? 0 : 1) }

  // ---------------------------------------------------------------- Para existencia: caja, toldo, nota y cuántos (sin modelo)
  function despl(titulo, k, valor, attrs, vacio){
    return '<label class="campo"><span>'+titulo+'</span><button type="button" class="elegir" data-ta="f" data-k="'+k+'" '+(attrs||'')+'>'+
      '<span><span class="va'+(valor ? '' : ' vacio')+'">'+(valor || vacio || 'Escoge')+'</span></span><span class="fl">'+H.ICO.flecha+'</span></button></label>';
  }
  function nomOpcion(x, id){ var o = x.opciones.filter(function(o){ return o.id===id })[0]; return o ? esc(o.nombre) : '' }
  // Solo los aditamentos (pedido del usuario, 1-dic-2026: "en herrería solo son los aditamentos"); sin modelo
  function aditamentos(){
    return activos(E.cat.caracteristicas).filter(function(c){ return c.aditamento })
      .sort(function(a, b){ return (a.orden||0) - (b.orden||0) })
      .map(function(c){ return {car: c, opciones: activos(c.opciones)} }).filter(function(x){ return x.opciones.length });
  }
  function formExistencia(){
    var f = T.form, html = '';
    if(E.rol==='admin') html += despl('Bodega', 'bodega', f.bodega ? esc(H.nombreBodega(f.bodega)) : '');
    aditamentos().forEach(function(x){
      html += despl(esc(x.car.nombre), 'adit', nomOpcion(x, f.adit[x.car.id]), 'data-car="'+x.car.id+'"', 'Ninguno');
    });
    html += '<label class="campo ancho"><span>Nota <small style="color:var(--muted);font-weight:400">· opcional</small></span>'+
      '<input id="taNota" autocomplete="off" value="'+esc(f.nota)+'"></label>'+
      '<div class="campo"><span>¿Cuántos?</span>'+H.contador('taCant', f.cantidad, 1)+'</div>';
    return '<div class="vf"><h2 class="vf-tit">Hacer para existencia</h2><div class="rc-form">'+(f.error ? '<p class="inv-error">'+esc(f.error)+'</p>' : '')+
      '<div class="rc-campos">'+html+'</div></div>'+
      '<div class="acciones"><button type="button" class="btn" data-ta="f" data-k="cancelar">Cancelar</button>'+
      '<button type="button" class="btn prin der" data-ta="f" data-k="guardar">Agregar al taller</button></div></div>';
  }
  function leerForm(m){
    var f = T.form; if(!f) return;
    var x = q('#taNota', m); if(x) f.nota = x.value.trim();
    var c = q('[data-contador="taCant"]', m); if(c) f.cantidad = H.valorContador(c);
  }
  function clicForm(b, m){
    var f = T.form, k = b.dataset.k, listo = function(){ dibujar(m) };
    leerForm(m); f.error = '';
    if(k==='bodega'){
      H.abrirLista({titulo: 'Bodega', grupos: [{opciones: H.BODEGAS}], elegido: f.bodega}).then(function(v){ if(v) f.bodega = v; listo(); });
      return;
    }
    if(k==='adit'){
      var carId = +b.dataset.car, x = aditamentos().filter(function(y){ return y.car.id===carId })[0];
      var otras = {}; Object.keys(f.adit).forEach(function(kk){ if(+kk!==carId) otras[kk] = f.adit[kk] });
      var bloq = I.bloqueadas(H.valores(otras), E.cat);
      var lista = [{valor: 0, nombre: 'Ninguno'}].concat(x.opciones.map(function(o){
        return {valor: o.id, nombre: o.nombre, apagado: bloq[o.id]!=null ? 'No va con '+(H.nombreLegible(bloq[o.id]) || 'lo que escogiste') : ''};
      }));
      H.abrirLista({titulo: x.car.nombre, grupos: [{opciones: lista}], elegido: f.adit[carId] || 0}).then(function(v){
        if(v==null){ listo(); return; }
        if(v===0) delete f.adit[carId]; else H.escogerOpcion(f.adit, carId, v);
        listo();
      });
      return;
    }
    if(k==='cancelar'){ T.form = null; listo(); return; }
    if(k==='guardar'){
      var adit = H.valores(f.adit);
      if(E.rol==='admin' && !f.bodega) f.error = 'Escoge la bodega.';
      else if(!adit.length) f.error = 'Escoge la caja o el toldo.';
      else if(!(f.cantidad >= 1)) f.error = 'Escribe cuántos.';
      if(f.error){ listo(); return; }
      b.disabled = true; b.textContent = 'Guardando…';
      H.rpc('inv_taller_existencia', {p: {bodega: f.bodega, aditamentos: adit, nota: f.nota, cantidad: f.cantidad}}).then(function(){
        H.avisar((f.cantidad===1 ? 'Se agregó 1 conjunto' : 'Se agregaron '+f.cantidad+' conjuntos')+' para existencia. Empiezan en Herrería.');
        T.form = null; H.DIBUJAR.taller(m);
      }).catch(function(err){ f.error = H.mensaje(err); listo(); });
    }
  }

  document.addEventListener('click', function(e){
    if(E.seccion!=='taller' || !E.raiz || !E.raiz.contains(e.target)) return;
    var b = e.target.closest('[data-ta]'); if(!b) return;
    var m = q('.inv-main', E.raiz), a = b.dataset.ta;
    if(a==='nuevo'){ T.form = {bodega: E.rol==='bodega' ? E.bodega : E.verBodega, modelo_id: null, adit: {}, nota: '', cantidad: 0, error: ''}; dibujar(m); return; }
    if(a==='f'){ clicForm(b, m); return; }
    var t = T.lista.filter(function(x){ return x.id===+b.dataset.id })[0]; if(!t) return;
    if(a==='avanzar'){
      b.disabled = true;
      H.rpc('inv_taller_avanzar', {p_id: t.id}).then(function(r){
        H.avisar(deQuien(t)+': pasó a '+etapa(r.etapa).nombre.replace('Listos para montar', 'Listo para montar')+'.');
        H.DIBUJAR.taller(m);
      }).catch(function(err){ b.disabled = false; H.avisar(H.mensaje(err)); });
      return;
    }
    if(a==='regresar'){
      var quitar = t.etapa==='herreria';
      H.confirmar({titulo: quitar ? '¿Quitar este conjunto?' : '¿Regresar un paso?',
        ayuda: quitar ? 'Es para existencia y todavía no se empieza.' : 'Regresa a '+etapa(({forrado: 'herreria', pintura: 'forrado', listo: 'pintura'})[t.etapa]).nombre+'.',
        si: quitar ? 'Quitar' : 'Regresar', no: 'Cancelar'}).then(function(ok){
        if(!ok) return;
        H.rpc('inv_taller_regresar', {p_id: t.id}).then(function(){ H.DIBUJAR.taller(m) }).catch(function(err){ H.avisar(H.mensaje(err)) });
      });
    }
  });
})();
