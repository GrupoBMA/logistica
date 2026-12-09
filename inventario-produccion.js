/* Órdenes y producción. Diseño: docs/superpowers/specs/2026-11-20-produccion-ventas-design.md
   Nueva orden, de Cliente (la venta: remisión, vendedor, destino) o de Showroom (folio SR-1, SR-2…), con uno o varios
   vehículos → cada vehículo queda Por armar o Esperando piezas → Entrar a producción (siempre desde una orden) → etapas:
   Armado → Revisión, mecánica y activación → Detallado y pintura → (Montaje, solo especiales; sus aditamentos se hacen en Herrería) → Revisión final → Listo.
   (Desde el 1-dic-2026 Montaje va después de Detallado y pintura; antes iba antes.)
   El número de serie se pone al terminar Armado (26-nov-2026).
   Si la revisión encuentra un "Faltante de pieza", el vehículo queda en Faltantes hasta que se pongan.
   Si no pasa la revisión final, queda marcado (no_paso) hasta que pase. Cualquier paso se puede regresar.
   La ficha del vehículo se abre del lado derecho, como la de Logística (#insp de index.html). */
(function(){
  var H = window.InventarioApp._h, E = H.E, I = H.I, esc = H.esc, q = H.q;
  function main(){ return q('.inv-main', E.raiz) }

  // Revisión 1 y Mecánica se juntaron en una sola etapa, y los especiales van después de ella (pedido del usuario, 26-nov-2026)
  var ETAPAS = [
    {id: 'armado', nombre: 'Armado'},
    {id: 'revision', nombre: 'Revisión, mecánica y activación', corto: 'Revisión'},
    // Sección lateral: los que no pasan la revisión (26-nov-2026); de aquí siguen a Detallado y pintura
    {id: 'reparacion', nombre: 'Reparación', lateral: true},
    {id: 'detallado', nombre: 'Detallado y pintura'},
    // Montaje (30-nov-2026; después de Detallado desde el 1-dic-2026): los aditamentos se hacen aparte en Herrería; aquí el especial espera su conjunto
    {id: 'montaje', nombre: 'Montaje de aditamentos', corto: 'Montaje', especial: true},
    {id: 'revision_final', nombre: 'Revisión final'},
    {id: 'listo', nombre: 'Listo'}
  ];
  function etapa(id){ return ETAPAS.filter(function(x){ return x.id===id })[0] || {id: id, nombre: id} }
  // El recorrido de un vehículo: los especiales pasan por Montaje; Reparación solo si está en ella
  function ruta(especial, conReparacion){ return ETAPAS.filter(function(x){ return (especial || !x.especial) && (conReparacion || !x.lateral) }) }
  function rutaDe(h){ return ruta(h.especial, h.etapa==='reparacion') }
  function indice(h){ return rutaDe(h).map(function(x){ return x.id }).indexOf(h.etapa) }
  function siguiente(h){ return rutaDe(h)[indice(h)+1] }
  function anterior(h){ return rutaDe(h)[indice(h)-1] }

  var ESTADOS = {
    faltantes:  {nombre: 'Faltan piezas', etq: 'rojo', orden: 1},
    no_paso:    {nombre: 'No pasó la revisión final', etq: 'rojo', orden: 2},
    por_armar:  {nombre: 'Por armar', etq: 'ok', orden: 3},
    esperando:  {nombre: 'Esperando piezas', etq: 'pend', orden: 4},
    produccion: {nombre: 'En producción', etq: 'azul', orden: 5},
    lista:      {nombre: 'Lista para enviar', etq: 'ok', orden: 6}
  };
  var SECCIONES_VENTA = [
    {id: 'atender', nombre: 'Necesitan atención', sub: 'Les faltan piezas o no pasaron la revisión final', estados: ['faltantes', 'no_paso']},
    {id: 'por_armar', nombre: 'Por armar', sub: '', estados: ['por_armar']},
    {id: 'esperando', nombre: 'Esperando piezas', sub: '', estados: ['esperando']},
    {id: 'produccion', nombre: 'En producción', sub: '', estados: ['produccion']},
    {id: 'lista', nombre: 'Listas para enviar', sub: 'Todos sus vehículos pasaron la revisión final', estados: ['lista']}
  ];
  var TIPOS_DESTINO = ['Local', 'Semi Local', 'Foráneo', 'Sucursal', 'Se recoge en granja'];

  function nombreVeh(r){ return I.nombreVehiculo({modelo_id: r.modelo_id, opciones: r.opciones||[], color_id: r.color_id}, E.cat) }
  function colorHex(id){ var c = I.porId(E.cat.colores, id); return c ? H.hexColor(c.nombre) : null }
  function puntoColor(id){ var hx = colorHex(id); return hx ? '<span class="pt-col" style="background:'+hx+'"></span>' : '' }
  function dias(desde){
    var d = new Date(String(desde).length===10 ? desde + 'T12:00:00' : desde);
    var n = Math.max(0, Math.floor((Date.now() - d.getTime()) / 864e5));
    return n===0 ? 'hoy' : n===1 ? '1 día' : n+' días';
  }
  function remisionDe(v){ return v.remision + (v.partes > 1 ? ' · '+v.parte+' de '+v.partes : '') }
  // "Remisión 153" o "Showroom SR-3"
  // Sucursales de venta (las mismas claves de Administración); la remisión se escribe "ZAP-153"
  var SUCURSALES = [['ZAP','Zapopan'],['GDL','Guadalajara'],['AGS','Aguascalientes'],['MLM','Morelia'],['TEP','Tepic'],['NAU','Naucalpan'],
    ['TIJ','Tijuana'],['PUE','Puebla'],['QRO','Querétaro'],['MAZ','Mazatlán'],['LPZ','La Paz']];
  // Sin sucursal (las que vienen del Drive), la remisión lleva el vendedor: "153 · Juan" (9-dic-2026, pedido del usuario)
  function remSuc(v){ return v.sucursal ? v.sucursal+'-'+v.remision : v.remision+(v.vendedor ? ' · '+v.vendedor : '') }
  // Showroom y Existencia no muestran su folio interno (SR-3): se nombran por el vehículo con una etiqueta (pedido del usuario, 5-dic-2026)
  function esCliente(v){ return !!v && v.tipo!=='showroom' && v.tipo!=='existencia' }
  function ordenDe(v){ return v.tipo==='showroom' ? 'Showroom' : v.tipo==='existencia' ? 'Existencia' : 'Remisión '+remSuc(v) }
  function etqPara(v){ return !v || v.tipo==='showroom' ? '<span class="etq para-sr chica">Showroom</span>' : v.tipo==='existencia' ? '<span class="etq para-ex chica">Existencia</span>' : '' }
  // Cómo se nombra un vehículo en producción: por su serie; antes de terminar Armado no tiene, así que por su orden
  function idVeh(h, v){
    if(h.serie) return 'Serie '+h.serie;
    v = v || h.venta;
    if(!esCliente(v)) return nombreVeh(h)+' · '+(v ? ordenDe(v) : 'Showroom');
    return ordenDe(v)+(v.partes > 1 ? ' · '+v.parte+' de '+v.partes : '');
  }
  var ICO_MAS = '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="4.5" cy="10" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="15.5" cy="10" r="1.7"/></svg>';
  function avisoPrueba(){ return '<p class="aviso-prueba"><span class="etq pend">En prueba</span> Las ventas se siguen capturando en el Drive hasta el día del cambio.</p>' }
  function errorEn(el, err){ el.innerHTML = '<p class="inv-error">'+esc(H.mensaje(err))+'</p>' }
  function aviso(titulo, texto){ H.confirmar({titulo: titulo, ayuda: texto, si: 'Entendido', no: 'Cerrar'}) }
  function esFaltante(defectoId){ var d = I.porId(E.cat.defectos, defectoId); return !!(d && /^faltante/i.test(d.nombre)) }
  function gravNom(g){ return {leve: 'Leve', media: 'Media', grave: 'Grave'}[g] || '' }

  // ================================================================ Nueva venta (y corregir)
  var V = null;
  function nuevaV(){ return {paso: 1, id: null, tipo: null, bodega: E.rol==='bodega' ? E.bodega : E.verBodega, remision: '', fecha: H.hoyISO(), vendedor: '',
    destino: '', tipo_destino: '', vehiculos: [], conProduccion: false, error: ''} }
  // Orden para showroom o existencia desde el Plan de armado (5-dic-2026, pedido del usuario): se abre Nueva orden
  // ya con el tipo escogido y directo en Vehículos (el catálogo de tarjetas); al guardar entra al plan de ese día.
  function ordenParaPlan(tipo, dia){
    V = nuevaV(); V.tipo = tipo; V.alPlan = dia;
    if(E.rol!=='admin' || V.bodega){ V.paso = 2; V.form = nuevoForm(null); }
    H.ir('venta');
  }
  // Si se sale de Nueva orden a otra pantalla, la orden a medias que venía del plan se descarta
  H.alIr.push(function(id){ if(id!=='venta' && V && V.alPlan) V = null; });
  // Showroom y existencia no llevan destino: sus pasos son Orden, Vehículos y Guardar
  function pasosDe(){ return V.tipo && V.tipo!=='cliente' ? [1, 2, 4] : [1, 2, 3, 4] }

  function campoElegir(accion, etiqueta, valor, vacio){
    return '<div class="campo"><span>'+esc(etiqueta)+'</span><button type="button" class="elegir" data-nv="'+accion+'">'+
      '<span><span class="va'+(valor ? '' : ' vacio')+'">'+esc(valor || vacio)+'</span></span><span class="fl">'+H.ICO.flecha+'</span></button></div>';
  }
  function totalVeh(){ return V.vehiculos.reduce(function(s, r){ return s + r.cantidad }, 0) }
  function txtRenglon(r){
    return '<b>'+puntoColor(r.color_id)+esc(nombreVeh(r))+'</b>'+(r.especial ? '<small><span class="etq azul chica">Especial: '+esc(r.especial_que)+'</span></small>' : '<small>Normal</small>');
  }

  function dibujarVenta(m){
    if(!V || V.terminado) V = nuevaV();
    var corrigiendo = !!V.id, NOMBRES = {1: 'Orden', 2: 'Vehículos', 3: 'Destino', 4: 'Guardar'}, pasos = pasosDe();
    var html = '<header class="inv-cab"><h1>'+(corrigiendo ? 'Corregir orden '+esc(V.remisionOriginal) : V.alPlan ? 'Armar para '+(V.tipo==='existencia' ? 'existencia' : 'showroom') : 'Nueva orden')+'</h1>'+
      (corrigiendo ? '<p>Cambia lo que haga falta. Se te pedirá el motivo.</p>' : '')+'</header>'+
      // Sin leyendas en Nueva orden (9-dic-2026, pedido del usuario): sin "En prueba", sin "· opcional" ni textos de ayuda
      // Desde el Plan de armado no hay barra de pasos: se escoge el vehículo y se pasa directo a Guardar (pedido del usuario, 8-dic-2026)
      (V.alPlan ? '' : '<ol class="pasos">'+pasos.map(function(n, i){
        var cl = n < V.paso ? 'hecho' : (n===V.paso ? 'ahora' : '');
        return '<li class="'+cl+'"><span class="nn">'+(n < V.paso ? '✓' : i+1)+'</span><span class="tx">'+NOMBRES[n]+'</span></li>';
      }).join('')+'</ol>')+(V.error ? '<p class="inv-error">'+esc(V.error)+'</p>' : '');

    if(V.paso===1){
      // ¿Para quién es? Cliente (la venta) o Showroom (pedido del usuario, 26-nov-2026; por ahora sin escoger sucursal)
      if(!corrigiendo) html += '<div class="campo grande"><span>¿Para quién es?</span><div class="pilds">'+
        '<button type="button" class="pild'+(V.tipo==='cliente' ? ' sel' : '')+'" aria-pressed="'+(V.tipo==='cliente')+'" data-nv="tipo-orden" data-val="cliente">Cliente</button>'+
        '<button type="button" class="pild'+(V.tipo==='showroom' ? ' sel' : '')+'" aria-pressed="'+(V.tipo==='showroom')+'" data-nv="tipo-orden" data-val="showroom">Showroom</button>'+
        // Existencia: solo cuando la orden se arma desde el Plan de armado (5-dic-2026)
        (V.alPlan ? '<button type="button" class="pild'+(V.tipo==='existencia' ? ' sel' : '')+'" aria-pressed="'+(V.tipo==='existencia')+'" data-nv="tipo-orden" data-val="existencia">Existencia</button>' : '')+'</div></div>';
      html += '<div class="rc-campos vo-campos">';
      // Orden pedido por el usuario (30-nov-2026): fecha, remisión / sucursal, vendedor. La sucursal se quitó el 8-dic y volvió
      // el 9-dic-2026 (pedido del usuario): las remisiones se repiten y con la sucursal se distinguen (ZAP-153)
      var sucE = SUCURSALES.filter(function(x){ return x[0]===V.sucursal })[0];
      if(V.tipo==='cliente') html += '<label class="campo"><span>Fecha de compra</span><input id="vFecha" type="date" value="'+esc(V.fecha)+'"></label>'+
        '<label class="campo"><span>Remisión</span><input id="vRem" autocomplete="off" value="'+esc(V.remision)+'"></label>'+
        campoElegir('sucursal', 'Sucursal de venta', sucE ? sucE[0]+' · '+sucE[1] : '', 'Escoge la sucursal')+
        '<label class="campo"><span>Vendedor</span><input id="vVend" autocomplete="off" value="'+esc(V.vendedor)+'"></label>';
      else if(V.tipo) html += '<label class="campo"><span>Fecha</span><input id="vFecha" type="date" value="'+esc(V.fecha)+'"></label>';
      if(V.tipo && E.rol==='admin') html += campoElegir('bodega', 'Bodega', V.bodega ? H.nombreBodega(V.bodega) : '', 'Escoge la bodega');
      html += '</div>';
    } else if(V.paso===2 && V.form){
      // El vehículo se captura en una sola pantalla, con secciones numeradas (como Registrar de GVF; pedido del usuario, 26-nov-2026)
      m.innerHTML = html + formVehiculo();
      var qe = q('#vfQue', m); if(qe && V.form.especial===true && !V.form.especial_que) qe.focus();
      return;
    } else if(V.paso===2){
      if(V.conProduccion){
        html += '<div class="inv-vacio" style="text-align:left;margin-bottom:14px"><b>Ya hay vehículos de esta venta en producción</b>Los vehículos ya no se pueden cambiar; solo los datos de la venta.</div>';
      }
      html += '<div class="tarjetas">'+V.vehiculos.map(function(r, i){
        return '<div class="tarjeta"><span class="cant">'+r.cantidad+'</span><span class="txt">'+txtRenglon(r)+'</span>'+
          (V.conProduccion ? '' : '<span class="btns"><button type="button" class="btn" data-nv="cambiar" data-i="'+i+'">Cambiar</button>'+
          '<button type="button" class="btn" data-nv="quitar" data-i="'+i+'">Quitar</button></span>')+'</div>';
      }).join('')+'</div>'+
        
        (V.conProduccion ? '' : '<div class="acciones" style="margin-top:16px"><button type="button" class="btn ancho" data-nv="agregar">+ Agregar vehículos</button></div>');
    } else if(V.paso===3){
      html += '<div class="rc-campos vo-campos"><label class="campo ancho"><span>Destino</span><input id="vDest" autocomplete="off" value="'+esc(V.destino)+'"></label>'+
        // Código postal opcional: si no lo tienen a la mano queda pendiente (pedido del usuario, 26-nov-2026)
        '<label class="campo"><span>Código postal</span>'+
        '<input id="vCP" autocomplete="off" inputmode="numeric" maxlength="5" value="'+esc(V.cp||'')+'"></label>'+
        campoElegir('tipo', 'Tipo de destino', V.tipo_destino, 'Escoge el tipo')+'</div>';
    } else {
      // Guardar: como una nota, más ordenada (pedido del usuario, 30-nov-2026; igual que Recibir contenedor)
      var n = totalVeh(), sr = V.tipo!=='cliente', dato = function(t, v){ return '<div><span>'+t+'</span><b>'+v+'</b></div>' };
      html += '<div class="nota">'+
        '<div class="nota-cab"><span>'+(sr ? 'Orden para' : 'Remisión')+'</span><b>'+esc(sr ? ordenDe(V) : remSuc(V))+'</b></div>'+
        (V.alPlan ? '<p class="nota-obs" style="margin:0 0 10px">Al guardarla se agrega al plan del '+esc(H.fechaLarga(V.alPlan))+'.</p>' : '')+
        '<div class="nota-datos">'+
          dato(sr ? 'Fecha' : 'Fecha de compra', esc(H.fechaLarga(V.fecha)))+
          (sr ? '' : dato('Sucursal', esc((SUCURSALES.filter(function(x){ return x[0]===V.sucursal })[0] || [0, V.sucursal||''])[1])))+
          (sr ? '' : dato('Vendedor', esc(V.vendedor)))+
          (E.rol==='admin' ? dato('Bodega', esc(H.nombreBodega(V.bodega))) : '')+
          dato('Total', n+' '+(n===1 ? 'vehículo' : 'vehículos'))+
        '</div>'+
        '<div class="nota-tit">Vehículos</div>'+
        '<div class="nota-lista">'+V.vehiculos.map(function(r, i){
          var t = H.tipoVeh(I.porId(E.cat.modelos, r.modelo_id));
          return '<div class="nota-fila"><span class="nota-n">'+r.cantidad+'</span>'+H.icoVehiculo(r)+'<span class="nota-txt"><b>'+puntoColor(r.color_id)+esc(nombreVeh(r))+'</b>'+
            (r.especial ? '<small><span class="etq azul chica">Especial</span> '+esc(r.especial_que)+'</small>' : '')+'</span>'+
            // Desde el Plan: menú ⋯ con Editar en cada vehículo (pedido del usuario, 8-dic-2026)
            (V.alPlan ? '<span class="tc-menu"><button type="button" class="tc-mas" data-tc-menu aria-haspopup="true" aria-expanded="false" aria-label="Opciones del vehículo">'+ICO_MAS+'</button>'+
              '<span class="tc-pop" role="menu" hidden><button type="button" role="menuitem" data-nv="editar" data-i="'+i+'">Editar</button></span></span>' : '')+'</div>';
        }).join('')+'</div>'+
        (sr ? '' : '<div class="nota-tit">Destino</div><div class="nota-datos" style="border-bottom:0;margin-top:0">'+
          dato('Va a', esc(V.destino)+(V.tipo_destino ? ' <small style="font-weight:400;color:var(--muted)">· '+esc(V.tipo_destino)+'</small>' : ''))+
          dato('Código postal', V.cp ? esc(V.cp) : '<span class="etq pend chica">Pendiente</span>')+'</div>')+
      '</div>';
    }
    html += '<div class="acciones">'+
      (V.paso > 1 && !(V.alPlan && V.paso===4) ? '<button type="button" class="btn" data-nv="atras">Atrás</button>' : (corrigiendo ? '<button type="button" class="btn" data-nv="cancelar">Cancelar</button>' : ''))+
      (V.paso < 4 ? '<button type="button" class="btn prin der" data-nv="sig">Siguiente</button>'
                  : '<button type="button" class="btn prin der" data-nv="guardar">'+(corrigiendo ? 'Guardar cambios' : 'Guardar orden')+'</button>')+'</div>';
    m.innerHTML = html;
    var f = q('#vRem', m); if(f && !V.remision) f.focus();
  }

  function leerVenta(m){
    var x;
    if((x = q('#vRem', m))) V.remision = x.value.trim();
    if((x = q('#vFecha', m))) V.fecha = x.value;
    if((x = q('#vVend', m))) V.vendedor = x.value.trim();
    if((x = q('#vDest', m))) V.destino = x.value.trim();
    if((x = q('#vCP', m))) V.cp = x.value.replace(/\s/g, '');
  }

  // ---------------------------------------------------------------- Formulario de un vehículo (una sola pantalla)
  // 1. Modelo · 2. De fábrica (Cabina, Atrás, Hidráulico, Tipo) · 3. Color · 4. Aditamentos (opcionales) · 5. ¿Cuántos?
  // Lo que se contradice no se puede escoger (26-nov-2026). Si lleva algún aditamento, el vehículo es especial
  // (pasa por Montaje y su caja o toldo por el Taller de aditamentos) sin tener que preguntarlo. Nada viene escogido de antemano (candado).
  function nuevoForm(i){
    var p = i==null ? null : V.vehiculos[i];
    var f = {i: i, tipo: p ? H.tipoVeh(I.porId(E.cat.modelos, p.modelo_id)) : null, modelo_id: p ? p.modelo_id : null, sel: {}, adit: {}, color_id: p ? p.color_id : null,
      especial: p ? !!p.especial : null, nota: p ? (p.nota||'') : '', cantidad: p ? p.cantidad : 0, error: ''};
    if(p){
      H.opcionesDeModelo(p.modelo_id).forEach(function(x){
        var o = x.opciones.filter(function(o){ return (p.opciones||[]).indexOf(o.id) > -1 })[0]; if(o) f.sel[x.car.id] = o.id; });
      H.aditamentosDeModelo(p.modelo_id).forEach(function(x){
        var o = x.opciones.filter(function(o){ return (p.aditamentos||[]).indexOf(o.id) > -1 })[0]; if(o) f.adit[x.car.id] = o.id; });
      autoUnica(f);
    }
    return f;
  }
  function activos(l){ return (l||[]).filter(function(x){ return x.activo!==false }) }
  // Todo con listas desplegables, nada de botones regados (pedido del usuario, 30-nov-2026; igual que Recibir contenedor):
  // Vehículo → Modelo → lo de fábrica → Color → Aditamentos (opcionales, "Ninguno") → Nota → ¿Cuántos?
  function despl(titulo, k, valor, attrs, vacio){
    return '<label class="campo"><span>'+titulo+'</span><button type="button" class="elegir" data-nv="vf" data-k="'+k+'" '+(attrs||'')+'>'+
      '<span><span class="va'+(valor ? '' : ' vacio')+'">'+(valor || vacio || 'Escoge')+'</span></span><span class="fl">'+H.ICO.flecha+'</span></button></label>';
  }
  function nomOpcion(x, id){ var o = x.opciones.filter(function(o){ return o.id===id })[0]; return o ? esc(o.nombre) : '' }
  // ---- Catálogo (pedido del usuario, 1-dic-2026): en vez de escoger cada opción, tarjetas.
  // Primero el modelo (MC 150, MC 200…) y luego una tarjeta por cada versión de fábrica que existe (Sin cabina, Con cabina…).
  // La parte trasera no se pregunta: todos salen en pick up; "En chasis" solo se escoge dentro de "¿Es especial?".
  function traseraDe(m){ return H.opcionesDeModelo(m).filter(function(x){ return x.opciones.some(function(o){ return o.solo_orden }) })[0] || null }
  function pickUp(t){ return t ? (t.opciones.filter(function(o){ return !o.solo_orden })[0] || t.opciones[0]) : null }
  function esNoONormal(o){ return /^(no|normal)$/i.test(o.nombre) }
  // Las versiones de fábrica de un modelo: todas las combinaciones que no se contradicen (sin la parte trasera)
  function versiones(m){
    var t = traseraDe(m), cars = H.opcionesDeModelo(m).filter(function(x){ return !t || x.car.id!==t.car.id });
    var res = [{}];
    cars.forEach(function(x){
      var ops = x.opciones.slice().sort(function(a, b){ return esNoONormal(b) - esNoONormal(a) });   // "No" y "Normal" primero
      var sig = [];
      res.forEach(function(c){
        ops.forEach(function(o){
          var bl = I.bloqueadas(H.valores(c), E.cat); if(bl[o.id]!=null) return;
          var n = Object.assign({}, c); n[x.car.id] = o.id; sig.push(n);
        });
      });
      res = sig;
    });
    var nom = (I.porId(E.cat.modelos, m) || {}).nombre || '';
    return res.map(function(c){
      var ids = H.valores(c), txt = I.nombreModelo({modelo_id: m, opciones: ids}, E.cat).replace(nom, '').replace(/^ · /, '');
      var fig = figVersion(ids, m);
      return {sel: c, nombre: txt || 'Normal', cabina: fig!=='motocarro' && fig!=='motocarroHid', fig: fig};
    });
  }
  // Qué dibujo le toca a un motocarro según sus opciones (2-dic-2026, aprobado por el usuario): con o sin cabina,
  // cabina cerrada con su puerta y la plataforma levantada si es hidráulico
  function figVersion(ids, modelo){
    var noms = [], mod = I.porId(E.cat.modelos, modelo);
    E.cat.caracteristicas.forEach(function(car){ (car.opciones||[]).forEach(function(o){ if((ids||[]).indexOf(o.id) > -1) noms.push({car: car.nombre, op: o.nombre}) }) });
    var cab = noms.some(function(x){ return /cabina/i.test(x.car) && !/^sin/i.test(x.op) });
    var cerrada = noms.some(function(x){ return /cabina/i.test(x.car) && /cerrada/i.test(x.op) });
    var hid = noms.some(function(x){ return /hidr/i.test(x.car) && /^s/i.test(x.op) });
    // Doble rodado, llantas de atrás más grandes: el MC 300 que no es de cabina cerrada (8-dic-2026) y el MC 350 (9-dic-2026)
    var dr = mod && /^MC 3[05]0$/i.test(mod.nombre) ? 'DR' : '';
    return cerrada ? 'motocarroCerrada' : 'motocarro'+(cab ? 'Cab' : '')+(hid ? 'Hid' : '')+dr;
  }
  // El dibujo de un vehículo (orden, renglón o vehículo en producción): los motocarros con el de su versión
  H.icoVehiculo = function(r){
    var m = I.porId(E.cat.modelos, r.modelo_id), t = m ? H.tipoVeh(m) : null;
    if(!t) return '';
    // Del color del vehículo; si no se sabe el color, en gris (8-dic-2026, pedido del usuario)
    if(!window.Siluetas) return '';
    var color = (r.color_id!=null && colorHex(r.color_id)) || 'gris';
    return Siluetas.imagen(t==='Motocarro' ? figVersion((r.opciones||[]).map(Number), r.modelo_id) : Siluetas.figura(t), null, color);
  };
  function mismaVersion(a, b){ var ka = Object.keys(a), kb = Object.keys(b); return ka.length===kb.length && ka.every(function(k){ return a[k]===b[k] }) }
  function selSinTrasera(f){ var t = traseraDe(f.modelo_id), r = {}; Object.keys(f.sel).forEach(function(k){ if(!t || +k!==t.car.id) r[k] = f.sel[k] }); return r }
  function dibujo(tipo, cabina, fig){ return window.Siluetas ? Siluetas.imagen(tipo==='Motocarro' ? (fig || (cabina ? 'motocarroCab' : 'motocarro')) : Siluetas.figura(tipo)) : '' }
  function tarjetaCat(k, val, sel, ico, nombre){
    return '<button type="button" class="cat-t'+(sel ? ' sel' : '')+'" aria-pressed="'+sel+'" data-nv="vf" data-k="'+k+'" data-val="'+val+'">'+ico+'<b>'+esc(nombre)+'</b></button>';
  }
  function formVehiculo(){
    var f = V.form, html = '', cat = '';
    var modelo = f.modelo_id!=null ? I.porId(E.cat.modelos, f.modelo_id) : null;
    // 1. Modelo y 2. versión: un botón cada uno que abre el catálogo en su ventana, y en el campo solo queda lo escogido
    // (2-dic-2026, pedido del usuario: al escoger, los demás modelos se esconden)
    var conDib = function(d, n){ return '<span class="con-dibujo">'+d+esc(n)+'</span>' };
    html += despl('Modelo', 'modelo', modelo ? conDib(dibujo(f.tipo, false), modelo.nombre) : '', '', 'Escoge el modelo');
    if(modelo){
      var vs = versiones(f.modelo_id), act = selSinTrasera(f), va = vs.filter(function(v){ return mismaVersion(v.sel, act) })[0];
      if(vs.length > 1) html += despl('Versión', 'version', va ? conDib(dibujo(f.tipo, va.cabina, va.fig), va.nombre) : '', '', 'Escoge la versión');
      var col = f.color_id!=null ? I.porId(E.cat.colores, f.color_id) : null, hx = col && H.hexColor(col.nombre);
      html += despl('Color', 'color', col ? (hx ? '<span class="pt-col" style="background:'+hx+'"></span>' : '')+esc(col.nombre) : '');
      var adits = H.aditamentosDeModelo(f.modelo_id), tr = traseraDe(f.modelo_id);
      html += '<div class="campo"><span>¿Cuántos?</span>'+H.contador('vfCant', f.cantidad, 1)+'</div>';
      // ¿Es especial? (pedido del usuario, 30-nov-2026): con Sí aparecen la caja, el toldo y la nota
      if(adits.length || tr) html += despl('¿Es especial?', 'especial', f.especial===true ? 'Sí' : f.especial===false ? 'No' : '');
      if(f.especial===true){
        // En chasis: solo en casos especiales (pedido del usuario, 1-dic-2026)
        if(tr) html += despl(esc(tr.car.nombre), 'op', nomOpcion(tr, f.sel[tr.car.id]), 'data-car="'+tr.car.id+'"');
        adits.forEach(function(x){
          html += despl(esc(x.car.nombre), 'adit', nomOpcion(x, f.adit[x.car.id]), 'data-car="'+x.car.id+'"', 'Ninguno');
        });
        html += '<label class="campo ancho"><span>Nota</span>'+
          '<input id="vfNota" autocomplete="off" value="'+esc(f.nota)+'"></label>';
      }
    }
    return '<div class="vf"><h2 class="vf-tit">'+(f.i==null ? 'Agregar vehículo' : 'Cambiar vehículo')+'</h2>'+
      '<div class="rc-form">'+(f.error ? '<p class="inv-error">'+esc(f.error)+'</p>' : '')+cat+
      (html ? '<div class="rc-campos">'+html+'</div>' : '')+'</div>'+
      '<div class="acciones">'+(V.vehiculos.length || f.i!=null ? '<button type="button" class="btn" data-nv="vf" data-k="cancelar">Cancelar</button>'
                                                                 : '<button type="button" class="btn" data-nv="atras">Atrás</button>')+
      '<button type="button" class="btn prin der" data-nv="vf" data-k="listo">'+(f.i==null ? 'Agregar' : 'Listo')+'</button></div></div>';
  }
  function leerForm(m){
    var f = V.form; if(!f) return;
    var x = q('#vfNota', m); if(x) f.nota = x.value.trim();
    var c = q('[data-contador="vfCant"]', m); if(c) f.cantidad = H.valorContador(c);
  }
  // Pone lo de fábrica que tiene una sola opción (Atrás: Pick up)
  // y la parte trasera en pick up; si el modelo tiene una sola versión, ya queda escogida
  function autoUnica(f){
    if(f.modelo_id==null) return;
    H.opcionesDeModelo(f.modelo_id).forEach(function(x){ if(x.opciones.length===1) f.sel[x.car.id] = x.opciones[0].id });
    var t = traseraDe(f.modelo_id); if(t && f.sel[t.car.id]==null) f.sel[t.car.id] = pickUp(t).id;
    var vs = versiones(f.modelo_id); if(vs.length===1) Object.assign(f.sel, vs[0].sel);
  }
  function clicForm(b, m){
    var f = V.form, k = b.dataset.k;
    f.error = '';
    var listo = function(){ dibujarVenta(m) };
    if(k==='tipo'){
      H.abrirLista({titulo: 'Vehículo', grupos: [{opciones: H.TIPOS_VEH.filter(function(t){
        return activos(E.cat.modelos).some(function(x){ return H.tipoVeh(x)===t });
      }).map(function(t){ return {valor: t, nombre: t, ico: H.icoTipo(t)} })}], elegido: f.tipo}).then(function(v){
        if(v && v!==f.tipo){ f.tipo = v; f.modelo_id = null; f.sel = {}; f.adit = {}; } listo();
      });
      return;
    }
    if(k==='modelo'){
      var grupos = H.TIPOS_VEH.map(function(t){
        return {titulo: t==='Mototaxi' ? 'Mototaxis' : 'Motocarros', opciones: activos(E.cat.modelos).filter(function(x){ return H.tipoVeh(x)===t })
          .map(function(x){ return {valor: x.id, nombre: x.nombre, ico: dibujo(t, false)} })};
      });
      H.escogerTarjetas({titulo: '¿Qué modelo?', grupos: grupos, elegido: f.modelo_id}).then(function(mid){
        if(mid==null){ listo(); return; }
        var nuevo = mid!==f.modelo_id;
        if(nuevo){ f.modelo_id = mid; f.tipo = H.tipoVeh(I.porId(E.cat.modelos, mid)); f.sel = {}; f.adit = {}; f.especial = null; f.nota = ''; }
        autoUnica(f); listo();
        // Si el modelo tiene varias versiones, de una vez se abre la ventana de versiones
        if(nuevo && versiones(f.modelo_id).length > 1) setTimeout(function(){ var bv = q('[data-k="version"]', m); if(bv && V.form===f) clicForm(bv, m); }, 280);
      });
      return;
    }
    if(k==='version'){
      var vsv = versiones(f.modelo_id), actv = selSinTrasera(f), mod = I.porId(E.cat.modelos, f.modelo_id);
      H.escogerTarjetas({titulo: '¿Cuál '+mod.nombre+'?', grupos: [{opciones: vsv.map(function(v, i){ return {valor: i, nombre: v.nombre, ico: dibujo(f.tipo, v.cabina, v.fig)} })}],
        elegido: vsv.map(function(v){ return mismaVersion(v.sel, actv) }).indexOf(true)}).then(function(i){
        if(i==null){ listo(); return; }
        ponerVersion(vsv[i]);
      });
      return;
    }
    function ponerVersion(v){
      var t = traseraDe(f.modelo_id), tras = t ? f.sel[t.car.id] : null;
      f.sel = Object.assign({}, v.sel);
      // Si la parte trasera escogida choca con esta versión (En chasis con hidráulico), regresa a pick up
      if(t) f.sel[t.car.id] = I.bloqueadas(H.valores(v.sel), E.cat)[tras]!=null ? pickUp(t).id : tras;
      // Un aditamento que choca con la nueva versión se quita
      var bl = I.bloqueadas(H.valores(f.sel), E.cat);
      Object.keys(f.adit).forEach(function(kk){ if(bl[f.adit[kk]]!=null) delete f.adit[kk] });
      listo();
      return;
    }
    if(k==='op' || k==='adit'){
      var carId = +b.dataset.car, lista = k==='op' ? H.opcionesDeModelo(f.modelo_id) : H.aditamentosDeModelo(f.modelo_id);
      var x = lista.filter(function(y){ return y.car.id===carId })[0];
      var todo = Object.assign({}, f.sel, f.adit), otras = {};
      Object.keys(todo).forEach(function(kk){ if(+kk!==carId) otras[kk] = todo[kk] });
      var bloq = I.bloqueadas(H.valores(otras), E.cat);
      var ops = x.opciones.map(function(o){
        return {valor: o.id, nombre: o.nombre, apagado: bloq[o.id]!=null ? 'No va con '+(H.nombreLegible(bloq[o.id]) || 'lo que escogiste') : ''};
      });
      if(k==='adit') ops.unshift({valor: 0, nombre: 'Ninguno'});
      H.abrirLista({titulo: x.car.nombre, grupos: [{opciones: ops}], elegido: k==='adit' ? (f.adit[carId] || 0) : f.sel[carId]}).then(function(v){
        if(v==null){ listo(); return; }
        if(v===0) delete todo[carId]; else H.escogerOpcion(todo, carId, v);
        var fab = {}, ad = {};
        H.opcionesDeModelo(f.modelo_id).forEach(function(y){ if(todo[y.car.id]!=null) fab[y.car.id] = todo[y.car.id] });
        H.aditamentosDeModelo(f.modelo_id).forEach(function(y){ if(todo[y.car.id]!=null) ad[y.car.id] = todo[y.car.id] });
        f.sel = fab; f.adit = ad; listo();
      });
      return;
    }
    if(k==='especial'){
      H.abrirLista({titulo: '¿Es especial?', ayuda: 'Lleva caja, toldo o algo que se le pone en la bodega',
        grupos: [{opciones: [{valor: 'no', nombre: 'No'}, {valor: 'si', nombre: 'Sí', detalle: 'Su caja o toldo se hace en Herrería'}]}],
        elegido: f.especial===true ? 'si' : f.especial===false ? 'no' : null}).then(function(v){
        if(v==='si') f.especial = true;
        else if(v==='no'){ f.especial = false; f.adit = {}; f.nota = ''; var t = traseraDe(f.modelo_id); if(t) f.sel[t.car.id] = pickUp(t).id; }
        listo();
      });
      return;
    }
    if(k==='color'){
      H.abrirLista({titulo: 'Color', grupos: [{opciones: activos(E.cat.colores).map(function(c){
        return {valor: c.id, nombre: c.nombre, color: H.hexColor(c.nombre) || ''} })}], elegido: f.color_id}).then(function(v){
        if(v!=null) f.color_id = v; listo();
      });
      return;
    }
    if(k==='cancelar'){ V.form = null; if(V.alPlan && V.vehiculos.length) V.paso = 4; }
    else if(k==='listo'){
      var cars = f.modelo_id==null ? [] : H.opcionesDeModelo(f.modelo_id), faltan = [];
      if(f.modelo_id==null) faltan.push('el modelo');
      else if(cars.some(function(x){ return f.sel[x.car.id]==null })) faltan.push('cuál '+(I.porId(E.cat.modelos, f.modelo_id) || {}).nombre);
      if(f.modelo_id!=null && f.color_id==null) faltan.push('el color');
      var tr = f.modelo_id!=null ? traseraDe(f.modelo_id) : null;
      var hayAdit = f.modelo_id!=null && (H.aditamentosDeModelo(f.modelo_id).length > 0 || !!tr);
      var enChasis = tr && f.sel[tr.car.id]!==pickUp(tr).id;
      if(hayAdit && f.especial==null) faltan.push('si es especial');
      if(faltan.length) f.error = 'Falta escoger: '+faltan.join(', ')+'.';
      else if(!(f.cantidad >= 1)) f.error = 'Escribe cuántos.';
      else if(f.especial===true && !H.valores(f.adit).length && !f.nota && !enChasis) f.error = 'Es especial: escoge la caja, el toldo o en chasis, o escribe en la nota qué lleva.';
      else {
        if(f.especial!==true){ f.adit = {}; f.nota = ''; if(tr) f.sel[tr.car.id] = pickUp(tr).id; }
        var adit = H.valores(f.adit);
        var r = {modelo_id: f.modelo_id, opciones: cars.map(function(x){ return f.sel[x.car.id] }), aditamentos: adit, nota: f.nota,
          color_id: f.color_id, especial: f.especial===true, cantidad: f.cantidad};
        r.especial_que = [enChasis && f.especial===true ? (I.porId(tr.opciones, f.sel[tr.car.id]) || {}).nombre : '', I.nombreAditamentos(adit, E.cat), f.nota].filter(Boolean).join(' · ');
        if(f.i==null) V.vehiculos.push(r); else V.vehiculos[f.i] = r;
        juntar(); V.form = null;
        if(V.alPlan) V.paso = 4;
      }
    }
    var arriba = window.scrollY;
    dibujarVenta(m);
    if(V.form && !f.error) window.scrollTo({top: arriba});
    else window.scrollTo({top: 0});
  }

  // Mismo modelo, opciones, color y especial: se suman
  function juntar(){
    var res = [];
    V.vehiculos.forEach(function(r){
      var k = function(x){ return [x.modelo_id, (x.opciones||[]).slice().sort().join(','), (x.aditamentos||[]).slice().sort().join(','), x.color_id, !!x.especial, (x.nota||'').toLowerCase()].join('|') };
      var y = res.filter(function(z){ return k(z)===k(r) })[0];
      if(y) y.cantidad += r.cantidad; else res.push(r);
    });
    V.vehiculos = res;
  }

  function guardarVenta(m){
    var motivo = V.id ? H.pedirTexto({titulo: '¿Por qué corriges la orden?', ayuda: 'Queda guardado junto con el cambio', etiqueta: 'Motivo', largo: true,
      boton: 'Guardar cambios', falta: 'Escribe el motivo del cambio.'}) : Promise.resolve(null);
    motivo.then(function(mot){
      if(V.id && mot==null) return;
      var b = q('[data-nv="guardar"]', m); if(b){ b.disabled = true; b.textContent = 'Guardando…'; }
      var p = {id: V.id, tipo: V.tipo, sucursal: V.tipo==='cliente' ? V.sucursal || null : null, bodega: V.bodega, remision: V.remision, fecha: V.fecha, vendedor: V.vendedor, destino: V.destino, tipo_destino: V.tipo_destino, cp: V.cp || null};
      if(!V.conProduccion) p.vehiculos = V.vehiculos;
      H.rpc('inv_venta_guardar', {p: p, p_motivo: mot}).then(function(r){
        var id = r.id, rem = V.tipo==='showroom' ? 'de showroom' : V.tipo==='existencia' ? 'para existencia' : 'de la remisión '+(r.remision || V.remision), eraCorreccion = !!V.id;
        var alPlan = V.alPlan;
        V.terminado = true;
        return H.rpc('inv_ventas', {p_bodega: E.verBodega}).then(function(l){
          var us = l.filter(function(x){ return x.id===id });
          var porArmar = us.filter(function(x){ return x.estado_venta==='por_armar' }).length, esperan = us.filter(function(x){ return x.estado_venta==='esperando' }).length;
          var det = [porArmar ? porArmar+' por armar' : '', esperan ? esperan+' esperando piezas' : ''].filter(Boolean).join(' y ');
          refrescarCuentas();
          // Sin pantalla de "Listo" (pedido del usuario): letrero y punto naranja en Lista de órdenes
          if(eraCorreccion){ H.avisar('Se guardaron los cambios de la orden '+rem+'.'); abrirFichaVenta(id); }
          else if(alPlan){
            // Hecha desde el Plan de armado: sus vehículos entran al plan de ese día y se regresa al plan
            V = null;
            var ids = us.filter(function(x){ return !x.vehiculo }).map(function(x){ return x.unidad_id });
            return ids.reduce(function(pr, u){ return pr.then(function(){ return H.rpc('inv_plan_poner', {p_unidad: u, p_semana: alPlan}) }) }, Promise.resolve())
              .then(function(){
                H.avisar('Se guardó la orden '+rem+' y se agregó al plan ('+ids.length+(ids.length===1 ? ' vehículo' : ' vehículos')+').');
                if(H.plan) H.plan.contar(); H.ir('plan');
              });
          } else {
            H.avisar('Se guardó la orden '+rem+(det ? ': '+det : '')+'.'); H.marcarNuevo('ventas'); V = null;
            if(!(H.cerrarVentana && H.cerrarVentana())) dibujarVenta(m);
            // El siguiente paso, para que no se les pase (30-nov-2026): meterla a producción de una vez
            setTimeout(function(){
              H.rpc('inv_ventas', {p_bodega: E.verBodega}).then(function(l){
                var por = l.filter(function(u){ return u.id===id && u.estado_venta==='por_armar' });
                if(!por.length) return;
                H.confirmar({titulo: '¿La metes a producción ahora?', ayuda: 'Orden '+rem+': '+(por.length===1 ? '1 vehículo por armar' : por.length+' vehículos por armar')+'. Entra a Armado.',
                  si: 'Meter a producción', no: 'Después'}).then(function(ok){
                  if(!ok) return;
                  entrar(por.length===1 ? por[0].unidad_id : null, function(){ if(H.linea) H.linea.refrescar(); if(E.seccion==='mapa' && H.DIBUJAR.mapa) H.DIBUJAR.mapa(main()); });
                });
              }).catch(function(){});
            }, 400);
          }
        });
      }).catch(function(err){ V.error = H.mensaje(err); dibujarVenta(m); });
    });
  }

  function alClicVenta(e, m){
    var b = e.target.closest('[data-nv]'); if(!b) return;
    var a = b.dataset.nv; V.error = ''; leerVenta(m); leerForm(m);
    if(a==='vf'){ clicForm(b, m); return; }
    if(a==='tipo-orden'){ V.tipo = b.dataset.val; dibujarVenta(m); return; }
    if(a==='sucursal'){
      H.abrirLista({titulo: 'Sucursal de venta', grupos: [{opciones: SUCURSALES.map(function(x){ return {valor: x[0], nombre: x[1], detalle: x[0]} })}], elegido: V.sucursal})
        .then(function(v){ if(v) V.sucursal = v; dibujarVenta(m); });
      return;
    }
    if(a==='bodega'){
      H.abrirLista({titulo: 'Bodega', grupos: [{opciones: H.BODEGAS}], elegido: V.bodega}).then(function(v){ if(v) V.bodega = v; dibujarVenta(m); });
    } else if(a==='agregar'){
      V.form = nuevoForm(null); dibujarVenta(m); window.scrollTo({top: 0});
    } else if(a==='cambiar'){
      V.form = nuevoForm(+b.dataset.i); dibujarVenta(m); window.scrollTo({top: 0});
    } else if(a==='quitar'){ V.vehiculos.splice(+b.dataset.i, 1); dibujarVenta(m); }
    else if(a==='editar'){ V.paso = 2; V.form = nuevoForm(+b.dataset.i); dibujarVenta(m); window.scrollTo({top: 0}); }
    else if(a==='tipo'){
      H.abrirLista({titulo: 'Tipo de destino', grupos: [{opciones: TIPOS_DESTINO.map(function(t){ return {valor: t, nombre: t} })}], elegido: V.tipo_destino})
        .then(function(v){ if(v) V.tipo_destino = v; dibujarVenta(m); });
    } else if(a==='sig'){
      if(V.paso===1){
        if(!V.tipo) V.error = 'Escoge para quién es la orden';
        else if(E.rol==='admin' && !V.bodega) V.error = 'Escoge la bodega';
        else if(V.tipo==='cliente' && !V.remision) V.error = 'Escribe la remisión';
        else if(V.tipo==='cliente' && !V.id && !V.sucursal) V.error = 'Escoge la sucursal de venta';
        else if(!V.fecha) V.error = V.tipo==='cliente' ? 'Escribe la fecha de compra' : 'Escribe la fecha';
        else if(V.tipo==='cliente' && !V.vendedor) V.error = 'Escribe el vendedor';
        else V.paso = 2;
      } else if(V.paso===2){
        if(!V.vehiculos.length) V.error = 'Agrega al menos un vehículo';
        else V.paso = V.tipo!=='cliente' ? 4 : 3;
      } else if(V.paso===3){
        if(!V.destino) V.error = 'Escribe el destino';
        else if(V.cp && !/^\d{5}$/.test(V.cp)) V.error = 'El código postal lleva 5 números (o déjalo en blanco)';
        else if(!V.tipo_destino) V.error = 'Escoge el tipo de destino';
        else V.paso = 4;
      }
      dibujarVenta(m);
      // Al entrar a Vehículos sin ninguno, se abre de una vez el formulario
      if(V.paso===2 && !V.vehiculos.length && !V.error && !V.conProduccion){ V.form = nuevoForm(null); dibujarVenta(m); }
    } else if(a==='atras'){ V.form = null; var ps = pasosDe(); V.paso = ps[Math.max(0, ps.indexOf(V.paso)-1)]; dibujarVenta(m); }
    else if(a==='cancelar'){ var id = V.id; V = null; abrirFichaVenta(id); }
    else if(a==='guardar') guardarVenta(m);
  }

  H.DIBUJAR.venta = function(m){ dibujarVenta(m) };

  // ================================================================ Lista de ventas (una tarjeta por remisión, con sus vehículos)
  function agruparVentas(lista){
    var porId = {}, orden = [];
    lista.forEach(function(u){
      if(!porId[u.id]){ porId[u.id] = {id: u.id, tipo: u.tipo, sucursal: u.sucursal, remision: u.remision, fecha: u.fecha, vendedor: u.vendedor, destino: u.destino, tipo_destino: u.tipo_destino, cp: u.cp,
        bodega: u.bodega, unidades: []}; orden.push(porId[u.id]); }
      porId[u.id].unidades.push(u);
    });
    orden.forEach(function(v){
      v.estado = v.unidades.map(function(u){ return u.estado_venta }).sort(function(a, b){ return ESTADOS[a].orden - ESTADOS[b].orden })[0];
    });
    return orden;
  }
  // Lista de órdenes (9-dic-2026, pedido del usuario): solo los vehículos de órdenes de venta (de cliente) que todavía no
  // tienen ningún paso (Por armar o Esperando piezas). Si una orden ya tiene parte en la línea, sale solo con lo que falta.
  // Las de showroom o existencia y lo que ya entró a la línea no salen (siguen en Vehículos y en la línea).
  function sinEmpezar(u){ return (!u.tipo || u.tipo==='cliente') && ['por_armar', 'esperando'].indexOf(u.estado_venta) > -1 }
  // {id de la orden: 'por_armar' | 'esperando'} (el más urgente de sus vehículos sin empezar)
  H.ordenesSinEmpezar = function(lista){
    var r = {};
    (lista||[]).forEach(function(u){ if(sinEmpezar(u) && r[u.id]!=='por_armar') r[u.id] = u.estado_venta });
    return r;
  };
  var CACHE = {};
  H.DIBUJAR.ventas = function(m){
    H.rpc('inv_ventas', {p_bodega: E.verBodega}).then(function(lista){
      if(E.seccion!=='ventas') return;
      var ventas = agruparVentas(lista.filter(sinEmpezar));
      var html = '<header class="inv-cab"><h1>Lista de órdenes</h1></header>'+avisoPrueba();
      if(!ventas.length) html += '<div class="inv-vacio"><b>No hay órdenes por armar</b>'+(H.puedeEscribir() ? 'Regístralas en "Nueva orden".' : '')+'</div>';
      SECCIONES_VENTA.forEach(function(sec){
        var g = ventas.filter(function(v){ return sec.estados.indexOf(v.estado) > -1 }); if(!g.length) return;
        html += '<h2 class="inv-sub'+(sec.id==='atender' ? ' rojo' : '')+'">'+sec.nombre+' <span>· '+g.length+'</span></h2>'+(sec.sub ? '<p class="inv-sub-p">'+sec.sub+'</p>' : '')+
          '<div class="tarjetas">'+g.map(tarjetaVenta).join('')+'</div>';
      });
      m.innerHTML = html;
    }).catch(function(err){ errorEn(m, err) });
  };
  function etiquetaUnidad(u){
    var est = ESTADOS[u.estado_venta];
    if(u.estado_venta==='produccion' && u.vehiculo) return '<span class="etq azul chica">'+esc(etapa(u.vehiculo.etapa).nombre)+'</span>';
    return '<span class="etq '+est.etq+' chica">'+est.nombre+'</span>';
  }
  function tarjetaVenta(v){
    var n = v.unidades.length;
    return '<button type="button" class="tarjeta clic venta-t" data-ficha-venta="'+v.id+'"><span class="cant rem">'+(esCliente(v) ? esc(remSuc(v)) : etqPara(v).replace(' chica', ''))+'</span>'+
      '<span class="txt"><b>'+n+(n===1 ? ' vehículo' : ' vehículos')+'</b><small>'+
      (!esCliente(v) ? esc(dias(v.fecha))
        : esc(v.vendedor)+' · '+esc(v.destino)+' · '+esc(dias(v.fecha)))+
      (E.rol!=='bodega' && !E.verBodega ? ' · '+esc(H.nombreBodega(v.bodega)) : '')+(v.cp || !esCliente(v) ? '' : ' · <span class="etq pend chica">CP pendiente</span>')+'</small>'+
      '<span class="unidades">'+v.unidades.map(function(u){
        return '<span class="unidad">'+H.icoVehiculo(u)+puntoColor(u.color_id)+esc(nombreVeh(u))+(u.especial ? ' · '+esc(u.especial_que) : '')+' '+etiquetaUnidad(u)+'</span>';
      }).join('')+'</span></span>'+
      '<span class="fl" style="color:var(--muted)">'+H.ICO.flecha+'</span></button>';
  }

  function abrirFichaVenta(id){
    E.seccion = 'ventas'; H.dibujarMenu();
    var m = main(); m.innerHTML = '<p class="inv-cargando">Cargando…</p>'; window.scrollTo({top: 0});
    H.rpc('inv_ventas', {p_bodega: null}).then(function(l){
      var v = agruparVentas(l.filter(function(x){ return x.id===id }))[0];
      if(!v){ m.innerHTML = '<p class="inv-error">Esa orden no existe.</p>'; return; }
      CACHE.venta = v;
      var dato = function(t, val){ return '<div class="dato"><span>'+t+'</span><b>'+val+'</b></div>' };
      var sr = !esCliente(v);
      var html = '<button type="button" class="btn-link" data-ir-sec="ventas">‹ Lista de órdenes</button>'+
        '<header class="inv-cab"><h1>'+esc(ordenDe(v))+'</h1></header>'+
        '<div class="datos">'+
        dato(sr ? 'Fecha' : 'Fecha de compra', esc(H.fechaLarga(v.fecha))+' · '+esc(dias(v.fecha)))+
        (sr ? dato('Para', 'Showroom') : dato('Vendedor', esc(v.vendedor))+
        dato('Destino', esc(v.destino)+(v.tipo_destino ? ' · '+esc(v.tipo_destino) : ''))+
        dato('Código postal', v.cp ? esc(v.cp)+(H.puedeEscribir() ? ' <button type="button" class="btn-link" data-venta-cp="'+v.id+'">Cambiar</button>' : '')
          : '<span class="etq pend chica">Pendiente</span>'+(H.puedeEscribir() ? ' <button type="button" class="btn-link" data-venta-cp="'+v.id+'">Agregar</button>' : '')))+
        (E.rol!=='bodega' ? dato('Bodega', esc(H.nombreBodega(v.bodega))) : '')+
        '</div><h2 class="inv-sub">Vehículos <span>· '+v.unidades.length+'</span></h2><div class="tarjetas">'+
        v.unidades.map(function(u){
          var acc = '';
          // Por armar salvo que se marque Esperando piezas (producción separada del inventario, 26-nov-2026)
          if(u.estado_venta==='por_armar' && H.puedeEscribir()) acc = '<button type="button" class="btn prin" data-entrar-unidad="'+u.unidad_id+'">Meter a producción</button>'+
            '<button type="button" class="btn" data-esperando="'+u.unidad_id+'" data-val="1">Esperando piezas</button>';
          else if(u.estado_venta==='esperando' && H.puedeEscribir()) acc = '<button type="button" class="btn prin" data-esperando="'+u.unidad_id+'" data-val="0">✓ Ya llegaron las piezas</button>';
          else if(u.vehiculo) acc = '<button type="button" class="btn" data-ficha-veh="'+u.vehiculo.id+'">Ver vehículo</button>';
          return '<div class="tarjeta"><span class="cant">'+u.parte+'</span>'+H.icoVehiculo(u)+'<span class="txt"><b>'+puntoColor(u.color_id)+esc(nombreVeh(u))+'</b><small>'+
            (u.especial ? 'Especial: '+esc(u.especial_que) : 'Normal')+(u.vehiculo && u.vehiculo.serie ? ' · Serie '+esc(u.vehiculo.serie) : '')+'</small>'+
            (u.faltante ? '<small class="falta-txt">Falta: '+esc(u.faltante)+'</small>' : '')+
            (u.vehiculo && u.vehiculo.mecanica_pendiente ? '<small class="falta-txt">Pendiente de mecánica y activación</small>' : '')+
            (u.origen ? '<small>En el Drive: '+esc(u.origen)+'</small>' : '')+'</span>'+
            etiquetaUnidad(u)+(acc ? '<span class="btns">'+acc+'</span>' : '')+'</div>';
        }).join('')+'</div>';
      if(v.unidades.some(function(u){ return u.estado_venta==='esperando' }))
        html += '';
      if(H.puedeEscribir()) html += '<div class="acciones"><button type="button" class="btn" data-corregir-venta="'+v.id+'">Corregir la orden</button></div>';
      m.innerHTML = html;
    }).catch(function(err){ errorEn(m, err) });
  }

  // ================================================================ Producción (Línea o Lista)
  H.DIBUJAR.produccion = function(m){
    H.rpc('inv_produccion', {p_bodega: E.verBodega}).then(function(lista){
      if(E.seccion!=='produccion') return;
      var enCurso = lista.filter(function(h){ return h.etapa!=='listo' }).length;
      var html = '<header class="inv-cab"><h1>Línea de producción</h1><p>'+(enCurso ? enCurso+(enCurso===1 ? ' vehículo en producción.' : ' vehículos en producción.') : 'Los vehículos que se están armando, por etapa.')+'</p></header>';
      var modo = modoProduccion();
      html += '<div class="prod-barra">'+(H.puedeEscribir() ? '<button type="button" class="btn prin" data-entrar>+ Entrar a producción</button>' : '')+
        '<div class="vista-sel" role="group" aria-label="Ver como"><button type="button" data-modo-prod="linea" aria-pressed="'+(modo==='linea')+'">Línea</button>'+
        '<button type="button" data-modo-prod="lista" aria-pressed="'+(modo==='lista')+'">Lista</button></div></div>';
      if(modo==='linea' && H.linea){ m.innerHTML = html + '<div class="linea-caja"></div>'; H.linea.dibujar(q('.linea-caja', m), lista); return; }
      if(!lista.length) html += '<div class="inv-vacio"><b>Todavía no hay vehículos en producción</b>Cuando empiecen a armar uno, dale "Entrar a producción".</div>';
      var falt = lista.filter(function(h){ return h.faltantes }), nop = lista.filter(function(h){ return h.no_paso });
      if(falt.length) html += '<h2 class="inv-sub rojo">Faltan piezas <span>· '+falt.length+'</span></h2><p class="inv-sub-p">No avanzan hasta que se pongan las piezas</p><div class="tarjetas">'+falt.map(tarjetaVeh).join('')+'</div>';
      if(nop.length) html += '<h2 class="inv-sub rojo">No pasaron la revisión final <span>· '+nop.length+'</span></h2><p class="inv-sub-p">Hay que corregirlos</p><div class="tarjetas">'+nop.map(tarjetaVeh).join('')+'</div>';
      ETAPAS.forEach(function(et){
        var g = lista.filter(function(h){ return h.etapa===et.id && !h.faltantes && !h.no_paso }); if(!g.length) return;
        html += '<h2 class="inv-sub">'+(et.id==='listo' ? 'Listos' : et.nombre)+' <span>· '+g.length+'</span></h2><div class="tarjetas">'+g.map(tarjetaVeh).join('')+'</div>';
      });
      m.innerHTML = html;
    }).catch(function(err){ errorEn(m, err) });
  };
  function modoProduccion(){
    if(innerWidth < 700) return 'lista';
    try { return localStorage.getItem('logistica.prodModo') || 'linea' } catch(e){ return 'linea' }
  }
  function paraDe(h){ return esCliente(h.venta) ? 'Venta '+esc(remSuc(h.venta))+(h.venta.partes > 1 ? ' ('+h.venta.parte+' de '+h.venta.partes+')' : '') : (h.venta ? ordenDe(h.venta) : 'Showroom') }
  function tarjetaVeh(h){
    return '<button type="button" class="tarjeta clic" data-ficha-veh="'+h.id+'"><span class="txt"><b>'+puntoColor(h.color_id)+esc(nombreVeh(h))+'</b>'+
      '<small>'+(h.serie ? 'Serie '+esc(h.serie)+' · ' : '')+paraDe(h)+(E.rol!=='bodega' && !E.verBodega ? ' · '+esc(H.nombreBodega(h.bodega)) : '')+'</small></span>'+
      (h.especial ? '<span class="etq azul">Especial</span>' : '')+
      (h.mecanica_pendiente ? '<span class="etq pend">Falta mecánica</span>' : '')+
      (h.etapa!=='listo' ? '<span class="etq anul">'+esc(dias(h.etapa_desde))+'</span>' : '')+
      '<span class="fl" style="color:var(--muted)">'+H.ICO.flecha+'</span></button>';
  }

  // ---------------------------------------------------------------- Después de un cambio: se actualiza lo que se esté viendo
  function trasCambio(id, msg){
    refrescarCuentas();
    if(msg) H.avisar(msg);
    if(H.linea && q('.linea-caja', main())) H.linea.refrescar();
    else if(E.seccion==='produccion' && !q('.linea-caja', main())) H.ir('produccion');
    else if(H.esVh && H.esVh(E.seccion)) H.ir(E.seccion);
    if(id && fichaAbierta()) abrirFichaVeh(id);
  }

  // ---------------------------------------------------------------- Entrar a producción
  function entrar(unidadId, despues){
    // Siempre desde una orden (de cliente o de showroom); el número de serie se pone al terminar Armado (26-nov-2026)
    var paso = unidadId ? Promise.resolve(unidadId) : H.rpc('inv_ventas', {p_bodega: E.verBodega}).then(function(l){
      var por = l.filter(function(v){ return v.estado_venta==='por_armar' });
      if(!por.length){ aviso('No hay órdenes por armar', 'Primero registra la orden en "Nueva orden". Si ya está, revisa que haya un vehículo de ese modelo y color en espera de armado.'); return null; }
      var cli = por.filter(function(v){ return esCliente(v) }), sr = por.filter(function(v){ return !esCliente(v) });
      var op = function(v){ return {valor: v.unidad_id, nombre: ordenDe(v)+(v.partes > 1 ? ' · '+v.parte+' de '+v.partes : ''), detalle: nombreVeh(v)+(v.especial ? ' · Especial: '+v.especial_que : ''), color: colorHex(v.color_id)} };
      return H.abrirLista({titulo: '¿Qué vehículo de qué orden?', ayuda: 'De la más antigua a la más reciente',
        grupos: [{titulo: cli.length && sr.length ? 'Clientes' : '', opciones: cli.map(op)}, {titulo: sr.length ? (sr.some(function(v){ return v.tipo==='existencia' }) ? 'Showroom y existencia' : 'Showroom') : '', opciones: sr.map(op)}].filter(function(g){ return g.opciones.length })});
    });
    paso.then(function(id){
      if(id==null) return;
      empieza(despues);
      return H.rpc('inv_produccion_entrar', {p: {unidad_id: id}}).then(function(r){
        refrescarCuentas();
        H.avisar('Entró a producción, en Armado.');
        // Entra aunque no alcancen las piezas (llegan con el vehículo), pero se avisa cuáles faltan en el inventario
        var fal = r.faltan_en_inventario || [];
        if(fal.length) aviso('Faltan piezas en el inventario', 'Entró a producción, pero en el inventario no alcanzaron: '+
          fal.map(function(x){ return x.faltan+' '+x.pieza }).join(', ')+'. Revisa que se hayan registrado al revisar su contenedor.');
        H.marcarNuevo('produccion');
        if(despues) despues(r.id);
        else if(E.seccion==='ventas' && CACHE.venta) abrirFichaVenta(CACHE.venta.id);
      });
    }).catch(function(err){ falla(despues, err); });
  }

  // ---------------------------------------------------------------- Acciones sobre un vehículo (las usan la ficha, la línea y la lista)
  // h: el vehículo (con etapa, especial, modelo_id…). alTerminar(id, mensaje)
  // alTerminar puede traer .antes() (empieza a guardar) y .fallo(err) (no se guardó): así el renglón de Vehículos dice
  // "Guardando…" y, si falla, "No se guardó" (9-dic-2026)
  function empieza(f){ if(f && f.antes) f.antes() }
  function falla(f, err, titulo){ if(f && f.fallo) f.fallo(err); else aviso(titulo || 'No se pudo', H.mensaje(err)) }
  function avanzar(h, p, alTerminar){
    var sig = siguiente(h);
    empieza(alTerminar);
    return H.rpc('inv_vehiculo_avanzar', {p_id: h.id, p: p || {}}).then(function(r){
      var quien = (p && p.serie) ? 'Serie '+p.serie : idVeh(h);
      var msg = r.faltantes ? quien+' se quedó en Revisión: le faltan piezas.' : r.etapa==='reparacion' && h.etapa==='revision' ? quien+' no pasó la revisión: pasó a Reparación.' : r.no_paso ? quien+' no pasó la revisión final.' : quien+' pasó a '+etapa(r.etapa).nombre+'.';
      (alTerminar || trasCambio)(h.id, msg);
    }).catch(function(err){ falla(alTerminar, err); });
  }
  function regresar(h, alTerminar){
    var ant = anterior(h), destino = ant ? ant.nombre : 'En espera de armado';
    H.confirmar({titulo: '¿Regresar a '+destino+'?', ayuda: h.etapa==='armado' ? 'El vehículo sale de producción y regresa a En espera de armado.'
        : (ant && (ant.id==='revision' || ant.id==='armado') ? 'Lo que se anotó en la revisión se borra, para volver a revisarlo.' : 'Por si se pasó por error.'),
      si: 'Sí, regresar', no: 'Cancelar'}).then(function(ok){
      if(!ok) return;
      empieza(alTerminar);
      H.rpc('inv_vehiculo_regresar', {p_id: h.id}).then(function(r){
        if(r.borrado){ cerrarFicha(); (alTerminar || trasCambio)(null, idVeh(h)+' regresó a En espera de armado.'); }
        else (alTerminar || trasCambio)(h.id, idVeh(h)+' regresó a '+destino+'.');
      }).catch(function(err){ falla(alTerminar, err); });
    });
  }
  function faltantesListos(h, alTerminar){
    empieza(alTerminar);
    H.rpc('inv_vehiculo_faltantes_listos', {p_id: h.id}).then(function(r){
      (alTerminar || trasCambio)(h.id, idVeh(h)+': ya se pusieron las piezas. Pasó a '+etapa(r.etapa).nombre+'.');
    }).catch(function(err){ falla(alTerminar, err); });
  }
  function noPasa(h, alTerminar){
    H.pedirTexto({titulo: '¿Por qué no pasa?', ayuda: 'Se queda marcado en revisión final hasta que se corrija', etiqueta: 'Qué hay que corregir', largo: true,
      boton: 'Guardar', falta: 'Escribe qué hay que corregir.'}).then(function(t){ if(t!=null) avanzar(h, {pasa: false, nota: t}, alTerminar); });
  }
  function escogerSerie(h){
    return H.rpc('inv_series_disponibles', {p_vehiculo: h.id}).then(function(l){
      var op = function(x){ return {valor: x.serie, nombre: x.serie, detalle: x.producto} };
      var si = l.filter(function(x){ return x.coincide }), no = l.filter(function(x){ return !x.coincide });
      var grupos = [];
      if(si.length) grupos.push({titulo: 'De esta versión', opciones: si.map(op)});
      if(no.length) grupos.push({titulo: 'Otras del mismo modelo', opciones: no.map(op)});
      grupos.push({opciones: [{valor: '__otra', nombre: '+ Escribir otra serie', detalle: 'Si el chasis no está en la lista', siempre: true}]});
      return H.abrirLista({titulo: 'Número de serie', ayuda: 'Escoge la serie del chasis que se armó', buscar: l.length > 6, grupos: grupos});
    }).then(function(v){
      if(v!=='__otra') return v;
      return H.pedirTexto({titulo: 'Número de serie', ayuda: 'El que trae el chasis', etiqueta: 'Número de serie', boton: 'Terminar armado',
        falta: 'Escribe el número de serie.'});
    });
  }
  // El paso principal de la etapa en la que está (lo que hace el botón grande)
  function pasoPrincipal(h, alTerminar){
    if(h.faltantes) return faltantesListos(h, alTerminar);
    // Al terminar Armado se le pone el número de serie del chasis. Se escoge de la lista de chasis libres en Odoo
    // (8-dic-2026, pedido del usuario); al final, "Escribir otra" por si el chasis llegó hoy y Odoo todavía no lo tiene.
    if(h.etapa==='armado' && !h.serie) return escogerSerie(h).then(function(serie){ if(serie!=null) avanzar(h, {serie: serie}, alTerminar); });
    if(h.etapa==='revision') return revision1(h, alTerminar);
    if(h.etapa==='reparacion') return avanzar(h, {}, alTerminar);
    if(h.etapa==='revision_final') return avanzar(h, {pasa: true}, alTerminar);
    return avanzar(h, {}, alTerminar);
  }
  // ¿Ya está listo su conjunto en el Taller de aditamentos? (sin conjunto, no hay que esperar)
  function tallerListo(h){ return !h.taller || h.taller==='listo' || h.taller==='montado' }
  function textoPaso(h){
    var sig = siguiente(h);
    if(h.faltantes) return '✓ Ya se pusieron las piezas';
    if(h.etapa==='armado') return '✓ Terminar armado';
    if(h.etapa==='revision') return 'Hacer la revisión';
    if(h.etapa==='reparacion') return '✓ Ya quedó';
    if(h.etapa==='montaje') return tallerListo(h) ? '✓ Ya se montaron los aditamentos' : '';
    if(h.etapa==='revision_final') return '✓ Pasa la revisión final';
    return sig ? 'Pasar a '+sig.nombre : '';
  }

  // Revisión 1: "✓ Todo bien" o anotar faltantes (qué pieza y cuántas, sin grado) y daños (tipo, grado, pieza y cuántas)
  function piezasDelModelo(modeloId){
    var ids = (E.cat.materiales||[]).filter(function(m){ return m.modelo_id===modeloId }).map(function(m){ return m.pieza_id });
    return (E.cat.piezas||[]).filter(function(p){ return ids.indexOf(p.id) > -1 && p.activo!==false });
  }
  function revision1(h, alTerminar){
    var danos = [], enLista = false;
    var piezas = piezasDelModelo(h.modelo_id);
    function nomPieza(id){ var p = I.porId(E.cat.piezas, id); return p ? p.nombre : '' }
    new Promise(function(fin){
      function abrir(){
        H.abrirHoja(H.cabHoja('Revisión · '+idVeh(h), 'Revisa si le falta alguna pieza o si alguna viene dañada')+'<div class="hoja-cuerpo">'+
          (danos.length ? '<div class="tarjetas">'+danos.map(function(d, k){
            var x = I.porId(E.cat.defectos, d.defecto_id);
            return '<div class="tarjeta" style="padding:10px 12px"><span class="cant">'+d.cantidad+'</span><span class="ico-d">'+H.icoDano(x ? x.nombre : '')+'</span>'+
              '<span class="txt"><b>'+esc(x ? x.nombre : '?')+'</b><small>'+esc([nomPieza(d.pieza_id), gravNom(d.gravedad)].filter(Boolean).join(' · '))+'</small></span>'+
              '<span class="btns"><button type="button" class="btn" data-quitar="'+k+'">Quitar</button></span></div>';
          }).join('')+'</div>' : '<p style="margin:0 0 6px">Si todo está bien, da "✓ Pasa la revisión". Si falta una pieza o algo viene dañado, agrégalo: el vehículo se va a Reparación.</p>')+
          '<button type="button" class="btn" data-agregar style="margin-top:10px">+ Agregar faltante o daño</button>'+
          (danos.length ? '' : ' <button type="button" class="btn-link" data-otra>No pasa por otra cosa…</button>')+
          '<div class="acciones"><button type="button" class="btn" data-hoja-cerrar>Cancelar</button>'+
          '<button type="button" class="btn prin der" data-listo>'+(danos.length ? 'No pasa: a Reparación' : '✓ Pasa la revisión')+'</button></div></div>', function(v){ if(!enLista) fin(v); });
        H.hojaEl().onclick = function(e){
          if(e.target.closest('[data-hoja-cerrar]')){ H.cerrarHoja(null); return; }
          if(e.target.closest('[data-otra]')){
            enLista = true;
            H.pedirTexto({titulo: '¿Por qué no pasa?', ayuda: 'Se va a Reparación', etiqueta: 'Qué hay que arreglar', largo: true, boton: 'A Reparación',
              falta: 'Escribe qué hay que arreglar.'}).then(function(t){ enLista = false; if(t!=null){ fin({pasa: false, nota: t, defectos: []}); } else abrir(); });
            return;
          }
          if(e.target.closest('[data-listo]')){ H.cerrarHoja({defectos: danos}); return; }
          var qq = e.target.closest('[data-quitar]');
          if(qq){ danos.splice(+qq.dataset.quitar, 1); enLista = true; abrir(); enLista = false; return; }
          if(e.target.closest('[data-agregar]')){
            enLista = true;
            var d = {};
            // Solo "falta" o "dañada", la pieza y cuántas: sin tipo de daño ni gravedad (pedido del usuario, 24-nov y 5-dic-2026).
            // La pieza sale de la lista del modelo; si no tiene, de todas las del catálogo, o se escribe.
            var tFalta = (E.cat.defectos||[]).filter(function(x){ return /^faltante/i.test(x.nombre) })[0];
            var tDanada = (E.cat.defectos||[]).filter(function(x){ return x.nombre==='Pieza dañada' })[0];
            H.abrirLista({titulo: '¿Qué encontraste?', grupos: [{opciones: [
                {valor: tFalta.id, nombre: 'Falta una pieza', ico: H.icoDano(tFalta.nombre)},
                {valor: tDanada.id, nombre: 'Pieza dañada', ico: H.icoDano(tDanada.nombre)}]}]})
              .then(function(t){
                if(t==null) return null; d.defecto_id = t;
                return H.escogerPieza({titulo: esFaltante(t) ? '¿Qué pieza falta?' : '¿Qué pieza viene dañada?', piezas: piezas})
                  .then(function(p){ if(p==null) return null; d.pieza_id = p; return true; });
              })
              .then(function(ok){ if(!ok) return null; return H.pedirCantidad({titulo: '¿Cuántas piezas?', boton: 'Agregar'}); })
              .then(function(n){ if(n!=null){ d.cantidad = n; danos.push(d); } enLista = false; abrir(); }).catch(function(err){ enLista = false; H.avisar(H.mensaje(err)); abrir(); });
          }
        };
      }
      abrir();
    }).then(function(v){ if(v) avanzar(h, v, alTerminar); });
  }

  // ================================================================ Ficha del vehículo, del lado derecho (como la de Logística)
  var FICHA = null;   // el vehículo que se está viendo
  function fichaAbierta(){ var x = document.getElementById('insp'); return x && x.classList.contains('on') && x.dataset.inv==='1' }
  function cerrarFicha(){
    var x = document.getElementById('insp'), s = document.getElementById('scrim');
    if(x){ x.classList.remove('on'); x.setAttribute('aria-hidden', 'true'); delete x.dataset.inv; }
    if(s) s.classList.remove('on');
    FICHA = null;
  }
  // sinPaso: abierta desde el panel de la línea, que ya tiene el botón del paso (pedido del usuario, 1-dic-2026)
  function abrirFichaVeh(id, sinPaso){
    var insp = document.getElementById('insp'); if(!insp) return;
    H.rpc('inv_vehiculo', {p_id: id}).then(function(f){
      var h = f.vehiculo, v = f.venta; FICHA = h;
      var r = rutaDe(h), iAhora = indice(h), et = etapa(h.etapa), ant = anterior(h);
      var sr = !esCliente(v);
      var est = h.faltantes ? ['rojo', 'Faltan piezas', 'La revisión encontró piezas que faltan. No avanza hasta que se pongan.']
        : h.no_paso ? ['rojo', 'No pasó la revisión final', 'Hay que corregirlo antes de que salga.']
        : h.etapa==='listo' ? ['ok', 'Listo', sr ? 'Listo para showroom.' : 'Listo para enviar.']
        : h.etapa==='reparacion' ? ['rojo', 'Reparación', 'No pasó la revisión. Cuando quede, sigue a Detallado y pintura.']
        : h.etapa==='montaje' && !tallerListo(h) ? ['pend', 'Montaje', 'Espera sus aditamentos: van en '+(H.tallerEtapa ? H.tallerEtapa(h.taller).nombre : h.taller)+' en Herrería.']
        : ['azul', et.nombre, 'Lleva '+dias(h.etapa_desde)+' en esta etapa.'];
      document.getElementById('ih').textContent = idVeh(h, v);
      document.getElementById('is').innerHTML = puntoColor(h.color_id)+esc(nombreVeh(h));
      var kv = [
        ['Para', esCliente(v) ? 'Venta · remisión '+esc(remSuc(v))+(v.partes > 1 ? ' ('+v.parte+' de '+v.partes+')' : '') : etqPara(v)],
        ['Especial', h.especial ? esc((v && v.especial_que) || 'Sí') : 'No']
      ];
      if(v && !sr) kv.push(['Vendedor', esc(v.vendedor)], ['Destino', esc(v.destino)+(v.tipo_destino ? ' · '+esc(v.tipo_destino) : '')], ['Fecha de venta', esc(H.fechaLarga(v.fecha))+' · hace '+esc(dias(v.fecha))]);
      if(v && v.sucursal) kv.unshift(['Sucursal de venta', esc(v.sucursal)]);
      kv.push(['Bodega', esc(H.nombreBodega(h.bodega))], ['Entró a producción', esc(H.fechaLarga(String(h.creado).slice(0, 10)))]);
      // El dibujo del vehículo en grande (9-dic-2026, pedido del usuario)
      var html = '<div class="ficha-dib">'+H.icoVehiculo(h)+'</div><div class="state"><span class="etq '+est[0]+'">'+esc(est[1])+'</span><span><small>'+esc(est[2])+'</small></span></div>'+
        '<ol class="recorrido chico">'+r.map(function(x, i){
          var cl = i < iAhora || h.etapa==='listo' ? 'hecho' : i===iAhora ? (h.faltantes || h.no_paso ? 'ahora falta' : 'ahora') : '';
          return '<li class="'+cl+'"><span class="nn">'+(cl==='hecho' ? '✓' : i+1)+'</span><span>'+esc(x.nombre)+'</span></li>';
        }).join('')+'</ol>';
      if(H.puedeEscribir()){
        var t = textoPaso(h);
        // Importados del Drive: el Excel no tenía mecánica y activación, así que queda pendiente hasta que la marquen
        if(h.mecanica_pendiente) html += '<p class="falta-txt" style="margin:0 0 8px">Pendiente de mecánica y activación</p>';
        html += '<div class="ficha-acciones">'+(t && !sinPaso ? '<button type="button" class="btn prin" data-fv="paso">'+esc(t)+'</button>' : '')+
          (h.mecanica_pendiente ? '<button type="button" class="btn" data-fv="mecanica">✓ Ya se hizo mecánica y activación</button>' : '')+
          (h.etapa==='revision_final' && !h.faltantes ? '<button type="button" class="btn" data-fv="nopasa">No pasa</button>' : '')+
          '<button type="button" class="btn-link" data-fv="regresar">↩ Regresar a '+esc(ant ? ant.nombre : 'En espera de armado')+'</button></div>';
      }
      html += '<dl class="kv">'+kv.map(function(x){ return '<dt>'+x[0]+'</dt><dd>'+x[1]+'</dd>' }).join('')+'</dl>';
      var defs = f.defectos || [];
      if(defs.length) html += '<h3 class="ficha-sub">Lo que encontró la revisión</h3>'+defs.map(function(d){
        var x = I.porId(E.cat.defectos, d.defecto_id);
        return '<div class="ficha-dano"><span class="ico-d">'+H.icoDano(x ? x.nombre : '')+'</span><span><b>'+d.cantidad+' · '+esc(x ? x.nombre : '?')+'</b><small>'+
          esc([d.pieza, gravNom(d.gravedad)].filter(Boolean).join(' · '))+'</small></span>'+(d.resuelto ? '<span class="etq ok chica">Ya se puso</span>' : '')+'</div>';
      }).join('');
      var notas = (f.historial||[]).filter(function(x){ return x.accion==='no_paso' });
      if(notas.length) html += '<h3 class="ficha-sub">No pasó la revisión final</h3><ul class="notas">'+notas.map(function(x){
        return '<li>'+esc(H.fechaLarga(String(x.fecha).slice(0, 10)))+': '+esc(x.nota)+'</li>' }).join('')+'</ul>';
      var hist = E.rol==='bodega' ? [] : (f.historial||[]).filter(function(x){ return x.accion!=='no_paso' });   // el historial no lo ven las bodegas
      if(hist.length) html += '<h3 class="ficha-sub">Historial</h3><ul class="historial">'+hist.map(function(x){
        var txt = x.accion==='entro' ? 'Entró a '+etapa(x.etapa).nombre : x.accion==='regreso' ? 'Regresó a '+etapa(x.etapa).nombre
          : x.accion==='faltantes' ? 'Se detuvo: faltan piezas' : 'Se pusieron las piezas que faltaban';
        var fe = new Date(x.fecha);
        return '<li><span>'+esc(txt)+'</span><small>'+esc(H.fechaLarga(String(x.fecha).slice(0, 10)))+' · '+String(fe.getHours()).padStart(2,'0')+':'+String(fe.getMinutes()).padStart(2,'0')+'</small></li>';
      }).join('')+'</ul>';
      document.getElementById('ib').innerHTML = html;
      insp.dataset.inv = '1';
      insp.classList.add('on'); insp.setAttribute('aria-hidden', 'false');
      var s = document.getElementById('scrim'); if(s) s.classList.add('on');
    }).catch(function(err){ aviso('No se pudo', H.mensaje(err)); });
  }
  // Botones de la ficha (está fuera de la pantalla de Inventario)
  document.addEventListener('click', function(e){
    var b = e.target.closest('#insp [data-fv]'); if(!b || !FICHA) return;
    var h = FICHA, a = b.dataset.fv;
    if(a==='paso') pasoPrincipal(h);
    else if(a==='nopasa') noPasa(h);
    else if(a==='regresar') regresar(h);
    else if(a==='mecanica') H.rpc('inv_vehiculo_mecanica', {p_id: h.id}).then(function(){ trasCambio(h.id, idVeh(h)+': ya se hizo mecánica y activación.') })
      .catch(function(err){ aviso('No se pudo', H.mensaje(err)); });
  });
  // Al cerrar la ficha con la X, el fondo o Esc (lo maneja index.html), se olvida el vehículo
  ['close', 'scrim'].forEach(function(id){ var x = document.getElementById(id); if(x) x.addEventListener('click', function(){ var i = document.getElementById('insp'); if(i) delete i.dataset.inv; FICHA = null; }); });

  // ================================================================ Clics generales
  function alClicGeneral(e){
    if(!E.raiz || !E.raiz.contains(e.target)) return;
    // Los botones de cada renglón de Vehículos (OK y menú ⋯) los atiende Vehículos, no abren la ficha
    if(e.target.closest('.vh-acc')) return;
    var m = main(), b;
    if(E.seccion==='venta' && V && m.contains(e.target) && e.target.closest('[data-nv]')){ alClicVenta(e, m); return; }
    if((b = e.target.closest('[data-venta-cp]'))){
      var idv = +b.dataset.ventaCp, act = CACHE.venta && CACHE.venta.id===idv ? CACHE.venta.cp : '';
      H.pedirTexto({titulo: 'Código postal', ayuda: 'Del lugar de entrega', etiqueta: 'Código postal', valor: act || '', numerico: true, max: 5, boton: 'Guardar',
        falta: 'Escribe el código postal o da Cancelar.', validar: function(t){ return /^\d{5}$/.test(t.replace(/\s/g, '')) ? '' : 'El código postal lleva 5 números.' }})
        .then(function(t){
          if(t==null) return;
          H.rpc('inv_venta_cp', {p_id: idv, p_cp: t.replace(/\s/g, '')}).then(function(){ H.avisar('Se guardó el código postal.'); abrirFichaVenta(idv); })
            .catch(function(err){ aviso('No se guardó', H.mensaje(err)); });
        });
      return;
    }
    if((b = e.target.closest('[data-esperando]'))){
      var esp = b.dataset.val==='1', idOrden = CACHE.venta && CACHE.venta.id;
      b.disabled = true;
      H.rpc('inv_unidad_esperando', {p_unidad: +b.dataset.esperando, p_valor: esp}).then(function(){
        H.avisar(esp ? 'Quedó esperando piezas.' : 'Ya está por armar.'); refrescarCuentas(); if(idOrden) abrirFichaVenta(idOrden);
      }).catch(function(err){ b.disabled = false; aviso('No se pudo', H.mensaje(err)); });
      return;
    }
    if((b = e.target.closest('[data-ficha-venta]'))){ abrirFichaVenta(+b.dataset.fichaVenta); return; }
    if((b = e.target.closest('[data-ficha-veh]'))){ abrirFichaVeh(+b.dataset.fichaVeh); return; }
    if((b = e.target.closest('[data-entrar-unidad]'))){ entrar(+b.dataset.entrarUnidad); return; }
    if(e.target.closest('[data-entrar]')){ entrar(null, H.linea && q('.linea-caja', main()) ? function(){ H.linea.refrescar() } : function(){ H.ir('produccion') }); return; }
    if((b = e.target.closest('[data-modo-prod]'))){ try { localStorage.setItem('logistica.prodModo', b.dataset.modoProd) } catch(er){} H.ir('produccion'); return; }
    if((b = e.target.closest('[data-corregir-venta]'))){
      var v = CACHE.venta; if(!v) return;
      var renglones = [];
      v.unidades.forEach(function(u){ renglones.push({modelo_id: u.modelo_id, opciones: u.opciones || [], aditamentos: u.aditamentos || [], nota: u.nota || '',
        color_id: u.color_id, especial: u.especial, especial_que: u.especial_que || '', cantidad: 1}) });
      V = {paso: 1, id: v.id, tipo: v.tipo || 'cliente', sucursal: v.sucursal || null, remisionOriginal: remSuc(v), bodega: v.bodega, remision: v.remision, fecha: v.fecha, vendedor: v.vendedor, destino: v.destino,
        tipo_destino: v.tipo_destino || '', cp: v.cp || '', vehiculos: renglones, conProduccion: v.unidades.some(function(u){ return !!u.vehiculo }), error: ''};
      juntar();
      E.seccion = 'venta'; H.dibujarMenu(); dibujarVenta(main());
      return;
    }
    if(e.target.closest('[data-ir-sec="venta"]')){ V = null; }
  }
  document.addEventListener('click', alClicGeneral);

  // Burbujas del menú: vehículos por armar y vehículos que necesitan atención (faltan piezas o no pasaron)
  function refrescarCuentas(){
    if(!H.puedeEscribir()) return;
    Promise.all([H.rpc('inv_ventas', {p_bodega: E.verBodega}), H.rpc('inv_produccion', {p_bodega: E.verBodega})]).then(function(r){
      H.CUENTA.ventas = r[0].filter(function(v){ return v.estado_venta==='por_armar' }).length || '';
      H.CUENTA.produccion = r[1].filter(function(h){ return h.faltantes || h.no_paso || h.etapa==='reparacion' }).length || '';
      H.dibujarMenu();
    }).catch(function(){});
  }
  H.alIniciar.push(refrescarCuentas);
  H.prod = {SUCURSALES: SUCURSALES, tallerListo: tallerListo, ETAPAS: ETAPAS, etapa: etapa, ruta: ruta, rutaDe: rutaDe, indice: indice, siguiente: siguiente, anterior: anterior, nombreVeh: nombreVeh, colorHex: colorHex,
    puntoColor: puntoColor, dias: dias, paraDe: paraDe, aviso: aviso, entrar: entrar, avanzar: avanzar, regresar: regresar, revision1: revision1,
    faltantesListos: faltantesListos, noPasa: noPasa, pasoPrincipal: pasoPrincipal, textoPaso: textoPaso,
    abrirFichaVeh: abrirFichaVeh, abrirFichaVenta: abrirFichaVenta, refrescarCuentas: refrescarCuentas, ESTADOS: ESTADOS, remisionDe: remisionDe, ordenDe: ordenDe, idVeh: idVeh, esCliente: esCliente, remSuc: remSuc, ordenParaPlan: ordenParaPlan, etqPara: etqPara};
})();
