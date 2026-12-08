/* Vehículos (5-dic-2026, pedido del usuario después de las pruebas de usabilidad): segunda pestaña de las bodegas, junto
   al Mapa. Todos los vehículos de la bodega y en qué paso va cada uno, con un buscador arriba.
   - Agrupados en el orden de la línea: Por armar, Esperando piezas, Armado … Listo; al final lo que está en espera de
     armado sin orden (lo que llegó en los contenedores).
   - Cada tarjeta: dibujo de su versión, para quién es (remisión, o etiqueta Showroom/Existencia), qué es, días en el paso
     y la fila de pasos con el actual marcado (los mismos íconos que el panel de la línea).
   - Si es especial, abajo va la fila de su caja (Herrería, Forrado, Pintura, Para montar) que se une al vehículo en Montaje:
     lo que más preocupaba al usuario es que relacionen la caja que está en Herrería con su vehículo.
   - Picar una tarjeta abre la ficha del vehículo (con el botón de su paso) o la de la orden si todavía no entra a producción.
   Reemplaza a la pantalla anterior de Vehículos (vistas Listos para venta, Showroom, En producción…). */
(function(){
  var H = window.InventarioApp._h, E = H.E, esc = H.esc, q = H.q;
  var B = {texto: ''};

  // Íconos de los pasos del taller (trazos estilo Lucide): yunque, tijeras, rodillo y caja con palomita
  var ICO_TALLER = {
    herreria: '<path d="M7 10H6a4 4 0 0 1-4-4 1 1 0 0 1 1-1h4"/><path d="M7 5a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1 7 7 0 0 1-7 7H8a1 1 0 0 1-1-1z"/><path d="M9 12v5M15 12v5"/><path d="M5 20a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3 1 1 0 0 1-1 1H6a1 1 0 0 1-1-1"/>',
    forrado: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
    pintura: '<rect x="2" y="2" width="16" height="6" rx="2"/><path d="M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="8" y="16" width="4" height="6" rx="1"/>',
    listo: '<path d="m16 16 2 2 4-4"/><path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"/><path d="m7.5 4.27 9 5.15"/><path d="M3.29 7 12 12l8.71-5"/><path d="M12 22V12"/>'
  };
  function icoTaller(id, t){ return '<svg viewBox="0 0 24 24" width="'+(t||22)+'" height="'+(t||22)+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICO_TALLER[id]||'')+'</svg>' }
  H.icoTaller = icoTaller; H.ICO_TALLER = ICO_TALLER;
  var PASOS_CAJA = [['herreria', 'H', 'Herrería'], ['forrado', 'F', 'Forrado'], ['pintura', 'P', 'Pintura'], ['listo', '✓', 'Para montar']];

  // Para quién es: la remisión del cliente, o una etiqueta (Showroom / Existencia) en lugar del folio interno (pedido del usuario)
  function esCliente(v){ return v && v.tipo!=='showroom' && v.tipo!=='existencia' }
  function etqPara(v){
    if(!v || v.tipo==='showroom') return '<span class="etq para-sr chica">Showroom</span>';
    if(v.tipo==='existencia') return '<span class="etq para-ex chica">Existencia</span>';
    return '';
  }
  function remDe(v){ return (v.sucursal ? v.sucursal+'-' : '')+v.remision+(v.partes > 1 ? ' · '+v.parte+' de '+v.partes : '') }

  function sinAcentos(s){ return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase() }

  H.DIBUJAR.vehiculos = function(m){
    Promise.all([
      H.rpc('inv_produccion', {p_bodega: E.verBodega}),
      H.rpc('inv_ventas', {p_bodega: E.verBodega}),
      H.rpc('inv_inventario', {p_bodega: E.verBodega}),
      H.rpc('inv_taller', {p_bodega: E.verBodega})
    ]).then(function(r){
      if(E.seccion!=='vehiculos') return;
      B.prod = r[0]; B.ventas = r[1]; B.espera = r[2].espera || []; B.taller = r[3] || [];
      m.innerHTML = '<div class="vh-pant"><nav class="vh-menu" aria-label="Estaciones"></nav><div class="vh-der">'+
        '<label class="vh-buscar"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'+
        '<input type="search" placeholder="Buscar remisión, serie, modelo o color" aria-label="Buscar vehículo" autocomplete="off" value="'+esc(B.texto)+'"></label>'+
        '<div class="vh-lista"></div></div></div>';
      var inp = q('.vh-buscar input', m);
      inp.addEventListener('input', function(){ B.texto = inp.value; pintar(m); });
      q('.vh-menu', m).addEventListener('click', function(e){
        var b = e.target.closest('[data-vh-g]'); if(!b) return;
        B.vista = b.dataset.vhG; try { localStorage.setItem('logistica.vhVista', B.vista) } catch(er){}
        // Al escoger una estación se limpia la búsqueda, para que se vea completa
        if(B.texto){ B.texto = ''; inp.value = ''; }
        pintar(m); m.scrollIntoView({block: 'start'});
      });
      pintar(m);
    }).catch(function(err){ m.innerHTML = '<p class="inv-error">'+esc(H.mensaje(err))+'</p>' });
  };
  try { B.vista = localStorage.getItem('logistica.vhVista') || 'todos' } catch(e){ B.vista = 'todos' }

  // Menú lateral con las estaciones en el orden de la línea y su conteo (pedido del usuario, 5-dic-2026: "todo se ve
  // regado"); a la derecha, un vehículo por renglón con las columnas alineadas.
  function pintar(m){
    var P = H.prod, t = sinAcentos(B.texto).trim();
    var coincide = function(partes){ return !t || t.split(/\s+/).every(function(w){ return sinAcentos(partes.join(' ')).indexOf(w) > -1 }) };
    var textoVeh = function(x, v){
      return [P.nombreVeh(x), x.serie, v && v.remision, v && v.sucursal, v && remDe(v), v && v.especial_que, v && v.vendedor, v && v.destino,
        !v || v.tipo==='showroom' ? 'showroom' : v.tipo==='existencia' ? 'existencia' : 'cliente', x.especial ? 'especial' : ''];
    };
    var grupos = [];
    // Por armar y Esperando piezas: vehículos de órdenes que todavía no entran a la línea
    var porArmar = B.ventas.filter(function(u){ return u.estado_venta==='por_armar' && coincide(textoVeh(u, u)) });
    var esperan = B.ventas.filter(function(u){ return u.estado_venta==='esperando' && coincide(textoVeh(u, u)) });
    grupos.push({id: 'por_armar', nombre: 'Por armar', ico: H.ICO.venta, filas: porArmar.map(function(u){ return filaOrden(u, false) })});
    grupos.push({id: 'esperando', nombre: 'Esperando piezas', ico: H.ICO.cambios, filas: esperan.map(function(u){ return filaOrden(u, true) })});
    P.ETAPAS.forEach(function(e){
      var vs = B.prod.filter(function(h){ return h.etapa===e.id && coincide(textoVeh(h, h.venta)) })
        .sort(function(a, b){ return String(a.etapa_desde).localeCompare(String(b.etapa_desde)) });
      grupos.push({id: e.id, nombre: e.corto || e.nombre, ico: H.icoEtapa(e.id, 20), filas: vs.map(filaVeh)});
    });
    var esp = B.espera.filter(function(x){ return coincide([P.nombreVeh(x), 'espera armado chasis odoo']) });
    grupos.push({id: 'espera', nombre: 'Sin orden', ico: H.ICO.contenedores, n: esp.reduce(function(s, x){ return s + (+x.cantidad||0) }, 0), filas: esp.map(function(x){
      return '<div class="vh-f vh-f-esp">'+H.icoVehiculo(x)+'<span class="vh-txt"><b>'+P.puntoColor(x.color_id)+esc(P.nombreVeh(x))+'</b><small>'+(x.color_id==null ? 'Chasis en Odoo · el color viene en el kit' : 'Chasis en Odoo')+'</small></span>'+
        '<span class="vh-cant">'+x.cantidad+'</span></div>';
    })});
    var cuenta = function(g){ return g.n!=null ? g.n : g.filas.length };
    var total = grupos.reduce(function(s, g){ return s + (g.id==='espera' ? 0 : g.filas.length) }, 0);
    // Con texto en el buscador se busca en todas las estaciones
    var vista = t ? 'todos' : B.vista;
    if(vista!=='todos' && !grupos.some(function(g){ return g.id===vista })) vista = 'todos';
    q('.vh-menu', m).innerHTML = '<button type="button" class="vh-mi" data-vh-g="todos" aria-current="'+(vista==='todos')+'"><span class="vh-mic">'+H.ICO.vehiculos+'</span><b>Todos</b><span class="vh-n">'+total+'</span></button>'+
      grupos.map(function(g, k){
        return (g.id==='armado' || g.id==='espera' ? '<span class="vh-msep"></span>' : '')+
          '<button type="button" class="vh-mi'+(cuenta(g) ? '' : ' cero')+'" data-vh-g="'+g.id+'" aria-current="'+(vista===g.id)+'"><span class="vh-mic">'+g.ico+'</span><b>'+esc(g.nombre)+'</b><span class="vh-n">'+cuenta(g)+'</span></button>';
      }).join('');
    var lista = q('.vh-lista', m), html;
    if(vista==='todos'){
      // Todos: cada estación con su título chico, en el orden de la línea (lo de los contenedores no va aquí)
      html = grupos.filter(function(g){ return g.id!=='espera' && g.filas.length }).map(function(g){
        return '<div class="vh-sub"><span class="vh-mic">'+g.ico+'</span>'+esc(g.nombre)+'<span class="vh-n">'+g.filas.length+'</span></div>'+g.filas.join('');
      }).join('');
    } else {
      html = grupos.filter(function(g){ return g.id===vista })[0].filas.join('');
    }
    lista.innerHTML = html || '<div class="inv-vacio"><b>'+(t ? 'No encontré ningún vehículo con “'+esc(B.texto.trim())+'”' : vista==='todos' ? 'Todavía no hay vehículos' : 'No hay vehículos aquí')+'</b></div>';
  }

  // Columnas del renglón: dibujo · para quién y qué es · pasos (y abajo su caja) · días
  function txt(x, v, etqs){
    var P = H.prod, cli = esCliente(v);
    var titulo = x.serie ? 'Serie '+x.serie : cli ? remDe(v) : P.nombreVeh(x);
    var detalle = [];
    if(x.serie && cli) detalle.push(remDe(v));
    if(x.serie || cli) detalle.push(P.nombreVeh(x));
    var esp = v && v.especial_que ? v.especial_que : '';
    return '<span class="vh-txt"><b><span class="pt" style="background:'+(P.colorHex(x.color_id)||'#bbb')+'"></span>'+esc(titulo)+etqPara(v)+'</b>'+
      (detalle.length ? '<small>'+esc(detalle.join(' · '))+'</small>' : '')+
      (esp ? '<small class="vh-esp">Especial: '+esc(esp)+'</small>' : '')+
      (etqs ? '<span class="ln-etqs">'+etqs+'</span>' : '')+'</span>';
  }

  // Vehículo en la línea
  function filaVeh(h){
    var P = H.prod, r = P.rutaDe(h), i = P.indice(h), atender = h.faltantes || h.no_paso;
    var etqs = (h.faltantes ? '<span class="etq rojo chica">Faltan piezas</span>' : '')+(h.no_paso ? '<span class="etq rojo chica">No pasó la revisión final</span>' : '')+
      (h.mecanica_pendiente ? '<span class="etq pend chica">Falta mecánica</span>' : '');
    var pasos = r.map(function(x, k){
      var cl = k < i ? 'hecho' : k===i ? (atender ? 'ahora falta' : 'ahora') : '';
      return '<span class="ln-paso '+cl+(k===i ? ' con-nombre' : '')+'" title="'+esc(x.nombre)+'">'+H.icoEtapa(x.id, 22)+(k===i ? '<span>'+esc(x.corto || x.nombre)+'</span>' : '')+'</span>';
    }).join('<span class="ln-sep"></span>');
    return '<button type="button" class="vh-f'+(atender ? ' atender' : '')+'" data-ficha-veh="'+h.id+'">'+H.icoVehiculo(h)+txt(h, h.venta, etqs)+
      '<span class="vh-pasos">'+pasos+'</span><span class="vh-dias">'+esc(P.dias(h.etapa_desde))+'</span>'+(h.especial ? filaCaja(h.taller, h.etapa) : '')+'</button>';
  }

  // Vehículo de una orden que todavía no entra a la línea
  function filaOrden(u, esperando){
    var P = H.prod;
    var pasos = P.ruta(u.especial, false).map(function(x){
      return '<span class="ln-paso" title="'+esc(x.nombre)+'">'+H.icoEtapa(x.id, 22)+'</span>';
    }).join('<span class="ln-sep"></span>');
    var etqs = esperando ? '<span class="etq pend chica">Esperando piezas</span>' : '';
    // La caja de un especial se empieza a hacer desde que se guarda la orden
    return '<button type="button" class="vh-f" data-ficha-venta="'+u.id+'">'+H.icoVehiculo(u)+txt(u, u, etqs)+
      '<span class="vh-pasos">'+pasos+'</span><span class="vh-dias">'+esc(P.dias(u.fecha))+'</span>'+(u.especial ? filaCaja(cajaDe(u.unidad_id), null) : '')+'</button>';
  }
  function cajaDe(unidad){
    var t = B.taller.filter(function(x){ return x.unidad_id===unidad })[0];
    return t ? t.etapa : null;
  }

  // Fila de la caja: sus pasos en el taller y la flecha que dice dónde se junta con el vehículo
  function filaCaja(etapaCaja, etapaVeh){
    var orden = PASOS_CAJA.map(function(p){ return p[0] }), i = etapaCaja==='montado' ? orden.length : orden.indexOf(etapaCaja);
    var pasos = PASOS_CAJA.map(function(p, k){
      var cl = i < 0 ? '' : k < i ? 'hecho' : k===i ? 'ahora' : '';
      return '<span class="vh-pc '+cl+'" title="'+esc(p[2])+'">'+icoTaller(p[0], 18)+'<i>'+p[1]+'</i></span>';
    }).join('<span class="ln-sep"></span>');
    var donde = etapaCaja==='montado' ? 'Ya está montada'
      : i < 0 ? 'Todavía no entra a Herrería'
      : etapaCaja==='listo' ? (etapaVeh==='montaje' ? 'Lista: ya la puede montar' : 'Lista, espera al vehículo en Montaje')
      : 'Va en '+PASOS_CAJA[i][2]+(etapaVeh==='montaje' ? ' · el vehículo ya la espera' : '');
    return '<span class="vh-caja'+(etapaVeh==='montaje' && etapaCaja!=='listo' && etapaCaja!=='montado' ? ' espera' : '')+'"><span class="vh-caja-nom">Su caja</span>'+
      '<span class="vh-pasos">'+pasos+'</span><span class="vh-caja-donde">→ '+esc(donde)+'</span></span>';
  }

})();
