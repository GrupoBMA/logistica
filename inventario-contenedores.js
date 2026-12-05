/* Inventario: Recibir contenedor (3 pasos), lista de contenedores y su ficha.
   Usa lo que expone inventario.js (InventarioApp._h). */
(function(){
  var H = window.InventarioApp._h, E = H.E, I = H.I, esc = H.esc, q = H.q;

  // Punto de color en las listas (por nombre del color del catálogo)
  var HEX = {blanco:'#ffffff', azul:'#2563eb', rojo:'#dc2626', tinto:'#7f1d1d', plata:'#c0c4c8', negro:'#111111',
    rosa:'#ec4899', verde:'#16a34a', naranja:'#f97316', amarillo:'#facc15', gris:'#8a8d91', cafe:'#7c4a1e', morado:'#7c3aed'};
  function hexColor(nombre){ return HEX[String(nombre||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')] || null }
  H.hexColor = hexColor;

  // Colores con su punto: "● Azul  ● Rojo"; con conteo: "● Azul 2  ● Rojo 3" (en el orden del catálogo)
  function coloresHTML(ids, conteo){
    var n = {}; (conteo||[]).forEach(function(x){ n[x.color_id] = x.contados });
    return (E.cat.colores||[]).filter(function(c){ return (ids||[]).indexOf(c.id) > -1 }).map(function(c){
      var hx = hexColor(c.nombre);
      return '<span class="col-et">'+(hx ? '<span class="pt-col" style="background:'+hx+'"></span>' : '')+esc(c.nombre)+
        (conteo ? '<b>'+(n[c.id]||0)+'</b>' : '')+'</span>';
    }).join('');
  }
  H.coloresHTML = coloresHTML;
  // Una tarjeta de vehículos: cantidad, modelo con opciones y, abajo, sus colores
  function txtVehiculo(r){
    return '<b>'+esc(I.nombreModelo(r, E.cat))+'</b><small>'+coloresHTML(r.colores)+'</small>';
  }

  function activos(lista){ return (lista||[]).filter(function(x){ return x.activo !== false }) }
  // De fábrica (aditamentos = false) o aditamentos (true): las características que tiene el modelo, con sus opciones permitidas
  function opcionesDeModelo(modeloId, aditamentos){
    var permitidas = (E.cat.modelo_opciones||[]).filter(function(mo){ return mo.modelo_id===modeloId }).map(function(mo){ return mo.opcion_id });
    return activos(E.cat.caracteristicas).filter(function(c){ return !!c.aditamento===!!aditamentos }).map(function(c){
      return {car: c, opciones: activos(c.opciones).filter(function(o){ return permitidas.indexOf(o.id) > -1 })};
    }).filter(function(x){ return x.opciones.length });
  }
  // Características de fábrica del modelo en su orden (Cabina, Atrás, Hidráulico, Tipo) y sus aditamentos (Caja, Toldo, Cachucha)
  H.opcionesDeModelo = function(m){ return opcionesDeModelo(m, false).sort(function(a, b){ return (a.car.orden||0) - (b.car.orden||0) }) };
  H.aditamentosDeModelo = function(m){ return opcionesDeModelo(m, true).sort(function(a, b){ return (a.car.orden||0) - (b.car.orden||0) }) };
  // Lo que se contradice no se puede escoger (pedido del usuario, 26-nov-2026): al escoger una opción se quitan las que chocan con ella
  H.escogerOpcion = function(sel, carId, opId, quitarSiEsLaMisma){
    if(quitarSiEsLaMisma && sel[carId]===opId){ delete sel[carId]; return; }
    sel[carId] = opId;
    var bl = I.bloqueadas([opId], E.cat);
    Object.keys(sel).forEach(function(k){ if(+k!==carId && bl[sel[k]]) delete sel[k]; });
  };
  // Botones de un renglón: el escogido marcado y los que chocan con lo ya escogido, apagados
  H.filaOpciones = function(x, sel, bloq, attrs){
    return '<div class="vf-fila"><span class="vf-nom">'+esc(x.car.nombre)+'</span><div class="pilds">'+x.opciones.map(function(o){
      var on = sel[x.car.id]===o.id, apagado = !on && bloq[o.id]!=null, choca = apagado ? nombreLegible(bloq[o.id]) : '';
      return '<button type="button" class="pild'+(on ? ' sel' : '')+'" aria-pressed="'+on+'" '+attrs+' data-car="'+x.car.id+'" data-val="'+o.id+'"'+
        (apagado ? ' disabled title="No va con '+esc(choca || 'lo que escogiste')+'"' : '')+'>'+esc(o.nombre)+'</button>';
    }).join('')+'</div></div>';
  };
  // "Hidráulico" en vez de "Sí", "Cabina cerrada" tal cual
  function nombreLegible(opId){
    var r = '';
    (E.cat.caracteristicas||[]).forEach(function(c){ (c.opciones||[]).forEach(function(o){ if(o.id===opId) r = c.solo_opcion ? o.nombre : I.nombreOpcion(c.nombre, o.nombre) }) });
    return r;
  }
  H.nombreLegible = nombreLegible;
  H.valores = function(sel){ return Object.keys(sel).map(function(k){ return sel[k] }) };
  function totalVehiculos(renglones){ return renglones.reduce(function(s, r){ return s + (r.cantidad||0) }, 0) }
  // Mismo modelo y opciones (los colores se juntan)
  function mismoVehiculo(a, b){
    return a.modelo_id===b.modelo_id && (a.opciones||[]).slice().sort().join(',') === (b.opciones||[]).slice().sort().join(',');
  }
  function etiquetaEstado(c){
    if(c.estado==='anulado') return '<span class="etq anul">Anulado</span>';
    if(c.anulacion_pendiente) return '<span class="etq rojo">Anulación pedida</span>';
    if(c.estado==='revisado') return '<span class="etq ok">Revisado</span>';
    return '<span class="etq pend">Por revisar</span>';
  }

  // ---------------------------------------------------------------- Formulario de un vehículo
  // Todo con listas desplegables, nada de botones regados (pedido del usuario, 28-nov-2026):
  // Vehículo (Motocarro / Mototaxi) → Modelo → lo de fábrica → Colores → ¿Cuántos? Cada lista aparece cuando toca.
  // Lo que solo se pide en la orden (En chasis) no sale: de fábrica todos los motocarros vienen en pick up.
  // Una característica con una sola opción se pone sola y no se pregunta. Lo que se contradice sale apagado.
  // La hoja solo dice qué colores trae; cuántos de cada color se cuenta en la revisión.
  function tipoDe(m){ return /^mototaxi/i.test(m && m.nombre || '') ? 'Mototaxi' : 'Motocarro' }
  var TIPOS = ['Motocarro', 'Mototaxi'];
  // Dibujo de lado del vehículo (siluetas.js), en la lista y en lo escogido (pedido del usuario, 28-nov-2026)
  function icoTipo(t){ return window.Siluetas ? Siluetas.imagen(Siluetas.figura(t)) : '' }
  H.tipoVeh = tipoDe; H.icoTipo = icoTipo; H.TIPOS_VEH = TIPOS;
  function carsContenedor(modeloId){
    return H.opcionesDeModelo(modeloId).map(function(x){
      return {car: x.car, opciones: x.opciones.filter(function(o){ return !o.solo_orden })};
    }).filter(function(x){ return x.opciones.length });
  }
  function nuevoForm(i){
    var p = i==null ? null : W.renglones[i];
    var f = {i: i, tipo: p ? tipoDe(I.porId(E.cat.modelos, p.modelo_id)) : null, modelo_id: p ? p.modelo_id : null, sel: {},
      colores: p ? p.colores.slice() : [], cantidad: p ? p.cantidad : 0, error: ''};
    if(p) carsContenedor(p.modelo_id).forEach(function(x){
      var o = x.opciones.filter(function(o){ return (p.opciones||[]).indexOf(o.id) > -1 })[0]; if(o) f.sel[x.car.id] = o.id;
    });
    return f;
  }
  function desplegable(titulo, k, valor, attrs){
    return '<label class="campo"><span>'+esc(titulo)+'</span><button type="button" class="elegir" data-r="vf" data-k="'+k+'" '+(attrs||'')+'>'+
      '<span><span class="va'+(valor ? '' : ' vacio')+'">'+(valor || 'Escoge')+'</span></span><span class="fl">'+H.ICO.flecha+'</span></button></label>';
  }
  function formVehiculo(){
    var f = W.form, html = '';
    var modelo = f.modelo_id!=null ? I.porId(E.cat.modelos, f.modelo_id) : null;
    html += desplegable('Vehículo', 'tipo', f.tipo ? icoTipo(f.tipo)+esc(f.tipo) : '');
    if(f.tipo) html += desplegable('Modelo', 'modelo', modelo ? esc(modelo.nombre) : '');
    if(modelo){
      carsContenedor(f.modelo_id).forEach(function(x){
        if(x.opciones.length < 2) return;
        var o = x.opciones.filter(function(o){ return o.id===f.sel[x.car.id] })[0];
        html += desplegable(x.car.nombre, 'op', o ? esc(o.nombre) : '', 'data-car="'+x.car.id+'"');
      });
      html += '<label class="campo ancho"><span>Colores</span><button type="button" class="elegir" data-r="vf" data-k="colores"><span><span class="va'+(f.colores.length ? '' : ' vacio')+'">'+
        (f.colores.length ? coloresHTML(f.colores) : 'Escoge los colores')+'</span></span><span class="fl">'+H.ICO.flecha+'</span></button></label>';
      html += '<div class="campo"><span>'+(f.colores.length > 1 ? '¿Cuántos en total?' : '¿Cuántos?')+'</span>'+H.contador('vfCant', f.cantidad, 1)+'</div>';
    }
    // Sin botón propio: el único botón de la pantalla es "Agregar" (abajo), para no confundir (pedido del usuario, 28-nov-2026)
    return '<div class="rc-form">'+(f.error ? '<p class="inv-error">'+esc(f.error)+'</p>' : '')+'<div class="rc-campos">'+html+'</div>'+
      (W.renglones.length || f.i!=null ? '<button type="button" class="btn-link rc-cancelar" data-r="vf" data-k="cancelar">Cancelar este vehículo</button>' : '')+'</div>';
  }
  function leerForm(main){
    var f = W.form; if(!f) return;
    var c = q('[data-contador="vfCant"]', main); if(c) f.cantidad = H.valorContador(c);
  }
  function clicForm(b, main){
    var f = W.form, k = b.dataset.k;
    leerForm(main); leerPaso1(main); f.error = '';
    var listo = function(){ dibujarRecibir(main) };
    if(k==='tipo'){
      H.abrirLista({titulo: 'Vehículo', grupos: [{opciones: TIPOS.filter(function(t){
        return activos(E.cat.modelos).some(function(m){ return tipoDe(m)===t });
      }).map(function(t){ return {valor: t, nombre: t, ico: icoTipo(t)} })}], elegido: f.tipo}).then(function(v){
        if(v && v!==f.tipo){ f.tipo = v; f.modelo_id = null; f.sel = {}; } listo();
      });
      return;
    }
    if(k==='modelo'){
      H.abrirLista({titulo: 'Modelo', grupos: [{opciones: activos(E.cat.modelos).filter(function(m){ return tipoDe(m)===f.tipo })
        .map(function(m){ return {valor: m.id, nombre: m.nombre} })}], elegido: f.modelo_id}).then(function(v){
        if(v!=null && v!==f.modelo_id){ f.modelo_id = v; f.sel = {}; }
        // Lo que tiene una sola opción se pone solo (Atrás: Pick up)
        if(f.modelo_id!=null) carsContenedor(f.modelo_id).forEach(function(x){ if(x.opciones.length===1) f.sel[x.car.id] = x.opciones[0].id });
        listo();
      });
      return;
    }
    if(k==='op'){
      var carId = +b.dataset.car, x = carsContenedor(f.modelo_id).filter(function(y){ return y.car.id===carId })[0];
      var otras = {}; Object.keys(f.sel).forEach(function(kk){ if(+kk!==carId) otras[kk] = f.sel[kk] });
      var bloq = I.bloqueadas(H.valores(otras), E.cat);
      H.abrirLista({titulo: x.car.nombre, grupos: [{opciones: x.opciones.map(function(o){
        return {valor: o.id, nombre: o.nombre, apagado: bloq[o.id]!=null ? 'No va con '+(nombreLegible(bloq[o.id]) || 'lo que escogiste') : ''};
      })}], elegido: f.sel[carId]}).then(function(v){ if(v!=null) H.escogerOpcion(f.sel, carId, v); listo(); });
      return;
    }
    if(k==='colores'){
      H.escogerVarios({titulo: 'Colores', ayuda: 'Marca todos los colores que dice la hoja',
        opciones: activos(E.cat.colores).map(function(c){ return {valor: c.id, nombre: c.nombre, color: hexColor(c.nombre)} }),
        elegidos: f.colores, boton: 'Listo', falta: 'Marca al menos un color.'}).then(function(v){ if(v) f.colores = v; listo(); });
      return;
    }
    if(k==='cancelar') W.form = null;
    else if(k==='listo'){
      // Primero lo del contenedor (número, fecha, bodega)
      var mal = faltaContenedor(); if(mal){ W.error = mal; listo(); return; }
      var cars = f.modelo_id==null ? [] : carsContenedor(f.modelo_id), faltan = [];
      if(!f.tipo) faltan.push('el vehículo');
      else if(f.modelo_id==null) faltan.push('el modelo');
      cars.forEach(function(x){ if(f.sel[x.car.id]==null) faltan.push(x.car.nombre) });
      if(f.modelo_id!=null && !f.colores.length) faltan.push('al menos un color');
      if(faltan.length) f.error = 'Falta escoger: '+faltan.join(', ')+'.';
      else if(!(f.cantidad >= 1)) f.error = 'Escribe cuántos vehículos llegaron.';
      // Candado (pedido del usuario, 28-nov-2026): no puede haber más colores que vehículos
      else if(f.colores.length > f.cantidad) f.error = 'Pusiste '+f.colores.length+' colores para '+f.cantidad+(f.cantidad===1 ? ' vehículo' : ' vehículos')+': no puede haber más colores que vehículos.';
      else {
        var orden = activos(E.cat.colores).map(function(c){ return c.id });
        var r = {modelo_id: f.modelo_id, opciones: cars.map(function(x){ return f.sel[x.car.id] }),
          colores: f.colores.slice().sort(function(a, b){ return orden.indexOf(a) - orden.indexOf(b) }), cantidad: f.cantidad};
        if(f.i==null) W.renglones.push(r); else W.renglones[f.i] = r;
        juntar(); W.form = null; W.paso = 2;
      }
    }
    listo();
  }

  // ---------------------------------------------------------------- Recibir contenedor (y corregir)
  // Dos pasos (pedido del usuario, 28-nov-2026): 1. Contenedor (número, fecha y lo que trae) · 2. Revisar y guardar, con "Editar"
  var W = null;   // el contenedor que se está llenando
  function nuevoW(){ return {paso: 1, id: null, bodega: E.rol==='bodega' ? E.bodega : E.verBodega, numero: '', llegada: H.hoyISO(), observaciones: '', renglones: [], form: null, error: ''} }

  function dibujarRecibir(main){
    if(!W || W.terminado){ W = nuevoW(); W.form = nuevoForm(null); }
    var corrigiendo = !!W.id;
    var titulos = ['Contenedor', 'Revisar y guardar'];
    var html = '<header class="inv-cab"><h1>'+(corrigiendo ? 'Corregir contenedor '+esc(W.numeroOriginal) : 'Recibir contenedor')+'</h1>'+
      (corrigiendo ? '<p>Cambia lo que haga falta y guarda. Se te pedirá el motivo.</p>' : '')+'</header>'+
      '<ol class="pasos">'+titulos.map(function(t, i){
        var n = i+1, cl = n < W.paso ? 'hecho' : (n===W.paso ? 'ahora' : '');
        return '<li class="'+cl+'"><span class="nn">'+(n < W.paso ? '✓' : n)+'</span><span class="tx">'+t+'</span></li>';
      }).join('')+'</ol>'+
      (W.error ? '<p class="inv-error">'+esc(W.error)+'</p>' : '');

    if(W.paso===1){
      html += '<div class="rc-campos">'+
        (E.rol==='admin' ? '<label class="campo ancho"><span>Bodega</span><button type="button" class="elegir" data-r="bodega">'+
          '<span><span class="va'+(W.bodega ? '' : ' vacio')+'">'+esc(W.bodega ? H.nombreBodega(W.bodega) : 'Escoge la bodega')+'</span></span><span class="fl">'+H.ICO.flecha+'</span></button></label>' : '')+
        '<label class="campo"><span>Número de contenedor</span><input id="rNum" autocomplete="off" value="'+esc(W.numero)+'" placeholder="Como viene en la hoja"></label>'+
        '<label class="campo"><span>Fecha en que llegó</span><input id="rFecha" type="date" value="'+esc(W.llegada)+'"></label></div>'+
        '<div class="rc-tit">Lo que trae</div>'+
        (W.renglones.length ? '<div class="tarjetas">'+W.renglones.map(function(r, i){
          return '<div class="tarjeta"><span class="cant">'+r.cantidad+'</span><span class="txt">'+txtVehiculo(r)+'</span>'+
            '<span class="btns"><button type="button" class="btn" data-r="cambiar" data-i="'+i+'">Cambiar</button>'+
            '<button type="button" class="btn" data-r="quitar" data-i="'+i+'" aria-label="Quitar">Quitar</button></span></div>';
        }).join('')+'</div>' : '')+
        (W.form ? formVehiculo() : '')+
        '<p style="margin:18px 0 0">'+(W.observaciones
          ? 'Nota: '+esc(W.observaciones)+' <button type="button" class="btn-link" data-r="nota">Cambiar nota</button>'
          : '<button type="button" class="btn-link" data-r="nota">Agregar una nota</button>')+'</p>'+
        '<div class="acciones">'+(corrigiendo ? '<button type="button" class="btn" data-r="cancelar">Cancelar</button>' : '')+
        (W.form ? '<button type="button" class="btn prin der" data-r="vf" data-k="listo">'+(W.form.i==null ? 'Agregar' : 'Listo')+'</button>'
                : '<button type="button" class="btn prin der" data-r="sig">Siguiente</button>')+'</div>';
    } else {
      // Revisar y guardar: como una nota, con la información separada (pedido del usuario, 26-nov-2026)
      var n = totalVehiculos(W.renglones);
      html += '<div class="nota">'+
        '<div class="nota-cab"><span>Contenedor</span><b>'+esc(W.numero)+'</b></div>'+
        '<div class="nota-datos">'+
          '<div><span>Llegó el</span><b>'+esc(H.fechaLarga(W.llegada))+'</b></div>'+
          (E.rol==='admin' ? '<div><span>Bodega</span><b>'+esc(H.nombreBodega(W.bodega))+'</b></div>' : '')+
          '<div><span>Total</span><b>'+n+' '+(n===1 ? 'vehículo' : 'vehículos')+'</b></div>'+
        '</div>'+
        '<div class="nota-tit">Contenido</div>'+
        '<div class="nota-lista">'+W.renglones.map(function(r){
          return '<div class="nota-fila"><span class="nota-n">'+r.cantidad+'</span><span class="nota-txt"><b>'+esc(I.nombreModelo(r, E.cat))+'</b>'+
            '<small>'+coloresHTML(r.colores)+'</small></span></div>';
        }).join('')+'</div>'+
        (W.observaciones ? '<div class="nota-tit">Nota</div><p class="nota-obs">'+esc(W.observaciones)+'</p>' : '')+
      '</div>'+
        '<div class="acciones" style="margin-top:14px"><button type="button" class="btn ancho" data-r="agregar">+ Agregar vehículos</button></div>'+
        '<div class="acciones"><button type="button" class="btn" data-r="editar">Editar</button>'+
        '<button type="button" class="btn prin der" data-r="guardar">'+(corrigiendo ? 'Guardar cambios' : 'Guardar contenedor')+'</button></div>';
    }
    main.innerHTML = html;
    var foco = q('#rNum', main); if(foco && !W.numero && !W.enfocado){ W.enfocado = true; foco.focus(); }
  }

  function faltaContenedor(){
    if(E.rol==='admin' && !W.bodega) return 'Escoge la bodega';
    if(!W.numero.trim()) return 'Escribe el número de contenedor';
    if(!W.llegada) return 'Escribe la fecha de llegada';
    return '';
  }
  function leerPaso1(main){
    var n = q('#rNum', main), f = q('#rFecha', main);
    if(n) W.numero = n.value; if(f) W.llegada = f.value;
  }

  function guardarContenedor(main, existentes){
    var errores = I.validarContenedor(W, existentes);
    if(errores.length){ W.error = errores[0]; dibujarRecibir(main); return; }
    var motivo = W.id ? H.pedirTexto({titulo: '¿Por qué lo corriges?', ayuda: 'Queda guardado junto con el cambio', etiqueta: 'Motivo', largo: true,
      boton: 'Guardar cambios', falta: 'Escribe el motivo del cambio.'}) : Promise.resolve(null);
    motivo.then(function(m){
      if(W.id && m==null) return;
      var boton = q('[data-r="guardar"]', main); if(boton){ boton.disabled = true; boton.textContent = 'Guardando…'; }
      H.rpc('inv_contenedor_guardar', {p: {id: W.id, bodega: W.bodega, numero: W.numero, llegada: W.llegada, observaciones: W.observaciones,
        renglones: W.renglones}, p_motivo: m}).then(function(r){
        // Sin pantalla de "Listo" (pedido del usuario): un letrero y el punto naranja en la lista
        var id = r.id, num = W.numero.trim(), eraCorreccion = !!W.id;
        W.terminado = true;
        actualizarCuenta();
        // Al guardar se cierra la ventana y se regresa al mapa (pedido del usuario, 30-nov-2026)
        if(eraCorreccion){ H.avisar('Se guardaron los cambios del contenedor '+num+'.'); W = null; if(!(H.cerrarVentana && H.cerrarVentana())) abrirFicha(id); }
        else { H.avisar('Se guardó el contenedor '+num+'. Ya está en la lista, esperando su revisión.'); H.marcarNuevo('contenedores'); W = null; if(!(H.cerrarVentana && H.cerrarVentana())) dibujarRecibir(main); }
      }).catch(function(err){
        W.error = H.mensaje(err); dibujarRecibir(main);
      });
    });
  }

  function alClicRecibir(e){
    var main = q('.inv-main', E.raiz);
    if(E.seccion!=='recibir' || !main.contains(e.target)) return;
    var b = e.target.closest('[data-r]'); if(!b) return;
    var a = b.dataset.r;
    W.error = '';
    if(a==='vf'){ clicForm(b, main); return; }
    if(W.paso===1){ leerPaso1(main); leerForm(main); }
    if(a==='bodega'){
      H.abrirLista({titulo: 'Bodega', grupos: [{opciones: H.BODEGAS}], elegido: W.bodega}).then(function(v){ if(v){ W.bodega = v; } dibujarRecibir(main); });
    } else if(a==='sig'){
      var mal = faltaContenedor();
      if(mal){ W.error = mal; }
      else if(!W.renglones.length){ W.error = 'Agrega al menos un vehículo'; }
      else { W.form = null; W.paso = 2; }
      dibujarRecibir(main);
    } else if(a==='editar'){ W.paso = 1; dibujarRecibir(main); }
    else if(a==='agregar'){ W.paso = 1; W.form = nuevoForm(null); dibujarRecibir(main); }
    else if(a==='cambiar'){ W.form = nuevoForm(+b.dataset.i); dibujarRecibir(main); }
    else if(a==='quitar'){ W.renglones.splice(+b.dataset.i, 1); if(!W.renglones.length && !W.form) W.form = nuevoForm(null); dibujarRecibir(main); }
    else if(a==='nota'){
      H.pedirTexto({titulo: 'Nota del contenedor', ayuda: 'Algo que valga la pena recordar (opcional)', etiqueta: 'Nota', largo: true, valor: W.observaciones,
        falta: 'Escribe la nota o da Cancelar.'}).then(function(t){ if(t!=null) W.observaciones = t; dibujarRecibir(main); });
    } else if(a==='cancelar'){ var id = W.id; W = null; abrirFicha(id); }
    else if(a==='guardar'){
      H.rpc('inv_contenedores', {p_bodega: null}).then(function(lista){
        var otros = lista.filter(function(c){ return c.id!==W.id && c.estado!=='anulado' }).map(function(c){ return c.numero });
        guardarContenedor(main, otros);
      }).catch(function(){ guardarContenedor(main, []); });
    }
  }
  // Si se agrega dos veces el mismo modelo con las mismas opciones, se suman y se juntan sus colores
  function juntar(){
    var res = [];
    W.renglones.forEach(function(r){
      var x = res.filter(function(y){ return mismoVehiculo(y, r) })[0];
      if(!x){ res.push(r); return; }
      x.cantidad += r.cantidad;
      r.colores.forEach(function(c){ if(x.colores.indexOf(c) < 0) x.colores.push(c) });
    });
    W.renglones = res;
  }

  // ---------------------------------------------------------------- Lista de contenedores
  function actualizarCuenta(){
    if(!H.puedeEscribir()) return;
    H.rpc('inv_contenedores', {p_bodega: E.verBodega}).then(function(l){
      var n = l.filter(function(c){ return c.estado==='recibido' }).length;
      H.CUENTA.contenedores = n || ''; H.dibujarMenu();
    }).catch(function(){});
  }
  H.actualizarCuenta = actualizarCuenta;

  // Dos columnas, Por revisar y Revisados, con tarjetas cortas (pedido del usuario, 28-nov-2026).
  // Cada tarjeta: el número (abre la ficha), sus datos y los botones Revisar y Editar (Corregir o Pedir anulación).
  var ICO_MAS = '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="4.5" cy="10" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="15.5" cy="10" r="1.7"/></svg>';
  function cerrarMenus(salvo){
    document.querySelectorAll('.tc-pop:not([hidden])').forEach(function(m){ if(m!==salvo){ m.hidden = true; m.previousElementSibling.setAttribute('aria-expanded', 'false'); } });
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-tc-menu]');
    if(!b){ if(!e.target.closest('.tc-pop')) cerrarMenus(); return; }
    var m = b.nextElementSibling; cerrarMenus(m);
    m.hidden = !m.hidden; b.setAttribute('aria-expanded', String(!m.hidden));
    if(!m.hidden) m.querySelector('button').focus();
  });
  document.addEventListener('keydown', function(e){ if(e.key==='Escape' && document.querySelector('.tc-pop:not([hidden])')){ e.stopPropagation(); cerrarMenus(); } }, true);
  function tarjetaCont(c){
    var anulado = c.estado==='anulado', revisado = c.estado==='revisado', btns = '';
    if(!anulado){
      if(revisado || H.puedeEscribir()) btns += '<button type="button" class="btn'+(revisado ? '' : ' prin')+'" data-revisar="'+c.id+'">'+(revisado ? 'Ver revisión' : 'Revisar')+'</button>';
    }
    // Menú de la esquina (pedido del usuario, 28-nov-2026): Corregir y Pedir anulación
    var menu = !anulado && H.puedeEscribir() ? '<span class="tc-menu"><button type="button" class="tc-mas" data-tc-menu aria-haspopup="true" aria-expanded="false" aria-label="Opciones del contenedor">'+ICO_MAS+'</button>'+
      '<span class="tc-pop" role="menu" hidden><button type="button" role="menuitem" data-editar="'+c.id+'" data-que="corregir">Corregir</button>'+
      (c.anulacion_pendiente ? '' : '<button type="button" role="menuitem" class="peligro" data-editar="'+c.id+'" data-que="anular">Pedir anulación</button>')+'</span></span>' : '';
    return '<div class="tc">'+
      '<span class="tc-arriba"><button type="button" class="tc-num" data-ir-ficha="'+c.id+'"><b>Contenedor '+esc(c.numero)+'</b></button>'+menu+'</span>'+
      '<small>'+esc(H.fechaLarga(c.llegada))+' · '+c.vehiculos+(c.vehiculos===1 ? ' vehículo' : ' vehículos')+
        (E.rol!=='bodega' && !E.verBodega ? ' · '+esc(H.nombreBodega(c.bodega)) : '')+'</small>'+
      ((+c.danos || anulado || c.anulacion_pendiente) ? '<span class="tc-etq">'+(+c.danos ? '<span class="etq rojo">'+c.danos+(+c.danos===1 ? ' daño' : ' daños')+'</span>' : '')+
        (anulado || c.anulacion_pendiente ? etiquetaEstado(c) : '')+'</span>' : '')+
      (btns ? '<span class="tc-btns">'+btns+'</span>' : '')+'</div>';
  }
  function dibujarContenedores(main){
    // Desde la tarjeta del mapa: "Revisar contenedor" abre la revisión directo, sin dibujar antes la lista
    if(H.revisarAlAbrir){ var rid = H.revisarAlAbrir; H.revisarAlAbrir = null; if(H.abrirRevision){ H.abrirRevision(rid); return; } }
    H.rpc('inv_contenedores', {p_bodega: E.verBodega}).then(function(lista){
      if(E.seccion!=='contenedores') return;
      var por = lista.filter(function(c){ return c.estado==='recibido' });
      // Los anulados van al final de Revisados
      var rev = lista.filter(function(c){ return c.estado==='revisado' }).concat(lista.filter(function(c){ return c.estado==='anulado' }));
      if(H.puedeEscribir()){ H.CUENTA.contenedores = por.length || ''; H.dibujarMenu(); }
      function col(titulo, l, vacio){
        return '<section class="tc-col"><h2>'+titulo+' <span class="tc-n">'+l.length+'</span></h2>'+
          (l.length ? l.map(tarjetaCont).join('') : '<p class="tc-vacio">'+vacio+'</p>')+'</section>';
      }
      main.innerHTML = '<div class="tc-cols">'+col('Por revisar', por, 'Nada por revisar')+col('Revisados', rev, 'Todavía no hay revisados')+'</div>';
    }).catch(function(err){ main.innerHTML = '<p class="inv-error">'+esc(H.mensaje(err))+'</p>' });
  }

  // ---------------------------------------------------------------- Ficha de un contenedor
  // Daños que se anotaron en la revisión (del contenedor y de piezas)
  function danosHTML(c, defs){
    if(c.estado!=='revisado') return '';
    var t = defs.reduce(function(s, d){ return s + d.cantidad }, 0);
    if(!t) return '<p style="margin:16px 0 0">✓ No llegó nada dañado.</p>';
    var grav = {leve: 'Leve', media: 'Media', grave: 'Grave'};
    return '<h2 style="font-size:18px;margin:24px 0 10px">Daños <span class="etq rojo" style="vertical-align:middle">'+t+'</span></h2>'+
      '<div class="tarjetas">'+defs.map(function(d){
        var x = I.porId(E.cat.defectos, d.defecto_id), pz = d.pieza_id!=null ? I.porId(E.cat.piezas, d.pieza_id) : null;
        // Por pieza: el nombre de la pieza y si es reparable (26-nov-2026); del contenedor: tipo y gravedad
        return '<div class="tarjeta"><span class="cant">'+d.cantidad+'</span><span class="ico-p">'+(pz ? H.icoPieza(pz.nombre) : H.icoDano(x ? x.nombre : ''))+'</span>'+
          '<span class="txt"><b>'+esc(pz ? pz.nombre : (x ? x.nombre : '?'))+'</b>'+(pz ? '<small>'+esc(x ? x.nombre : '')+'</small>' : '')+'</span>'+
          (d.reparable===true ? '<span class="etq pend">Reparable</span>' : d.reparable===false ? '<span class="etq rojo">Irreparable</span>' : '')+
          (d.gravedad ? '<span class="etq '+(d.gravedad==='leve' ? 'pend' : 'rojo')+'">'+grav[d.gravedad]+'</span>' : '')+'</div>';
      }).join('')+'</div>';
  }
  // Piezas que no llegaron completas (5-dic-2026: en las pruebas, la batería que faltó no salía en ninguna parte de la ficha)
  function faltantesHTML(c, piezas){
    if(c.estado!=='revisado') return '';
    var fl = piezas.filter(function(p){ return +p.llegaron < +p.esperadas });
    if(!fl.length) return '';
    var t = fl.reduce(function(s, p){ return s + (p.esperadas - p.llegaron) }, 0);
    return '<h2 style="font-size:18px;margin:24px 0 10px">Faltaron <span class="etq pend" style="vertical-align:middle">'+t+'</span></h2>'+
      '<div class="tarjetas">'+fl.map(function(p){
        var pz = I.porId(E.cat.piezas, p.pieza_id), nom = pz ? pz.nombre : '?';
        return '<div class="tarjeta"><span class="cant">'+(p.esperadas - p.llegaron)+'</span><span class="ico-p">'+H.icoPieza(nom)+'</span>'+
          '<span class="txt"><b>'+esc(nom)+'</b><small>Llegaron '+p.llegaron+' de '+p.esperadas+'</small></span></div>';
      }).join('')+'</div>';
  }
  function abrirFicha(id){
    H.E.seccion = 'contenedores'; H.dibujarMenu();
    var main = q('.inv-main', E.raiz);
    main.innerHTML = '<p class="inv-cargando">Cargando…</p>';
    window.scrollTo({top: 0});
    H.rpc('inv_contenedor', {p_id: id}).then(function(f){
      var c = f.contenedor, rs = f.renglones || [], an = f.anulacion;
      var pend = an && an.estado==='pendiente';
      var estado = etiquetaEstado({estado: c.estado, anulacion_pendiente: pend});
      var n = totalVehiculos(rs);
      var html = '<button type="button" class="btn-link" data-ir-sec="contenedores">‹ Contenedores</button>'+
        '<header class="inv-cab" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><h1>Contenedor '+esc(c.numero)+'</h1>'+estado+'</header>'+
        '<p style="margin:-10px 0 18px;color:var(--muted)">Llegó el '+esc(H.fechaLarga(c.llegada))+(E.rol!=='bodega' ? ' · '+esc(H.nombreBodega(c.bodega)) : '')+
        ' · '+n+(n===1 ? ' vehículo' : ' vehículos')+'</p>'+
        (pend ? '<p class="inv-error">Se pidió anular este contenedor: '+esc(an.motivo)+'. Falta que el administrador lo autorice.</p>' : '')+
        '<div class="tarjetas">'+rs.map(function(r){
          var revisado = c.estado==='revisado' && r.conteo && r.conteo.length;
          var abajo = revisado
            ? '<small>Se contaron: '+coloresHTML(r.conteo.map(function(x){ return x.color_id }), r.conteo)+'</small>'+
              (r.contados!==r.cantidad ? '<small style="color:var(--neg)">La hoja dice '+r.cantidad+', se contaron '+r.contados+'</small>' : '')
            : '<small>'+coloresHTML(r.colores)+'</small>';
          return '<div class="tarjeta"><span class="cant">'+r.cantidad+'</span><span class="txt"><b>'+esc(I.nombreModelo(r, E.cat))+'</b>'+abajo+'</span></div>';
        }).join('')+'</div>'+
        danosHTML(c, f.defectos||[])+faltantesHTML(c, f.piezas||[])+
        (c.observaciones ? '<p style="margin:16px 0 0">Nota: '+esc(c.observaciones)+'</p>' : '');
      if(H.puedeEscribir() && c.estado!=='anulado'){
        html += '<div class="acciones">'+
          (c.estado==='recibido' ? '<button type="button" class="btn prin" data-revisar="'+c.id+'">Revisar contenedor</button>'
                                 : '<button type="button" class="btn" data-revisar="'+c.id+'">Ver o corregir la revisión</button>')+
          '<button type="button" class="btn" data-corregir="'+c.id+'">Corregir lo que trae</button>'+
          (pend ? '' : '<button type="button" class="btn peligro der" data-anular="'+c.id+'">Pedir anulación</button>')+'</div>';
      } else if(c.estado==='revisado'){
        html += '<div class="acciones"><button type="button" class="btn" data-revisar="'+c.id+'">Ver la revisión</button></div>';
      }
      main.innerHTML = html;
      H.fichaActual = f;
    }).catch(function(err){ main.innerHTML = '<p class="inv-error">'+esc(H.mensaje(err))+'</p>' });
  }
  H.abrirFicha = abrirFicha;

  function alClicGeneral(e){
    if(!E.raiz || !E.raiz.contains(e.target)) return;
    var b;
    if((b = e.target.closest('[data-ir-ficha]'))){ abrirFicha(+b.dataset.irFicha); return; }
    if((b = e.target.closest('[data-ir-sec]'))){ if(b.dataset.irSec==='recibir') W = null; H.ir(b.dataset.irSec); return; }
    if((b = e.target.closest('[data-editar]'))){
      var idE = +b.dataset.editar; cerrarMenus();
      if(b.dataset.que==='corregir') H.rpc('inv_contenedor', {p_id: idE}).then(corregir).catch(function(err){ H.avisar(H.mensaje(err)) });
      else pedirAnulacion(idE, false);
      return;
    }
    if((b = e.target.closest('[data-corregir]'))){ corregir(H.fichaActual); return; }
    if((b = e.target.closest('[data-anular]'))){ pedirAnulacion(+b.dataset.anular, true); return; }
    if((b = e.target.closest('[data-revisar]'))){ if(H.abrirRevision) H.abrirRevision(+b.dataset.revisar); return; }
  }
  // Corregir lo que trae (desde la ficha o desde Editar en la lista)
  function corregir(f){
    var c = f.contenedor;
    var seguir = c.estado==='revisado'
      ? H.confirmar({titulo: '¿Corregir lo que trae?', ayuda: 'Si cambias los vehículos, el contenedor tendrá que revisarse otra vez.', si: 'Sí, corregir'})
      : Promise.resolve(true);
    seguir.then(function(ok){
      if(!ok) return;
      W = {paso: 1, id: c.id, numeroOriginal: c.numero, bodega: c.bodega, numero: c.numero, llegada: c.llegada, observaciones: c.observaciones||'',
        renglones: f.renglones.map(function(r){ return {modelo_id: r.modelo_id, opciones: r.opciones||[], colores: r.colores||[], cantidad: r.cantidad} }), form: null, error: '', abriendo: true};
      H.ir('recibir');
    });
  }
  // Pedir anulación; al terminar regresa a la ficha o a la lista
  function pedirAnulacion(id, desdeFicha){
    H.pedirTexto({titulo: 'Pedir anulación', ayuda: 'El administrador tiene que autorizarla. Mientras, el contenedor sigue contando.', etiqueta: '¿Por qué se debe anular?',
      largo: true, boton: 'Pedir anulación', falta: 'Escribe el motivo.'}).then(function(m){
      if(m==null) return;
      H.rpc('inv_anulacion_pedir', {p_contenedor: id, p_motivo: m}).then(function(){
        H.avisar('Se pidió la anulación. Falta que el administrador la autorice.');
        if(desdeFicha) abrirFicha(id); else H.ir('contenedores');
      }).catch(function(err){ q('.inv-main', E.raiz).insertAdjacentHTML('afterbegin', '<p class="inv-error">'+esc(H.mensaje(err))+'</p>') });
    });
  }

  document.addEventListener('click', alClicRecibir);
  // Al volver a "Recibir contenedor" (menú, mapa o pestaña), una corrección a medias se descarta y empieza uno nuevo
  H.alIr.push(function(id){ if(id==='recibir' && W && W.id && !W.abriendo) W = null; if(W) delete W.abriendo; });
  document.addEventListener('click', alClicGeneral);
  H.DIBUJAR.recibir = dibujarRecibir;
  H.DIBUJAR.contenedores = dibujarContenedores;
})();
