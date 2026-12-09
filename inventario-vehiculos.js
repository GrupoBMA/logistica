/* Vehículos (5-dic-2026, pedido del usuario después de las pruebas de usabilidad): segunda pestaña de las bodegas, junto
   al Mapa. Todos los vehículos de la bodega y en qué paso va cada uno, con un buscador arriba.
   - Agrupados en el orden de la línea: Por armar, Esperando piezas, Armado … Listo; al final lo que está en espera de
     armado sin orden (lo que llegó en los contenedores).
   - Cada tarjeta: dibujo de su versión, para quién es (remisión, o etiqueta Showroom/Existencia), qué es, días en el paso
     y la fila de pasos con el actual marcado (los mismos íconos que el panel de la línea).
   - Si es especial, abajo va la fila de su caja (Herrería, Forrado, Pintura, Para montar) que se une al vehículo en Montaje:
     lo que más preocupaba al usuario es que relacionen la caja que está en Herrería con su vehículo.
   - Picar una tarjeta abre la ficha del vehículo (con el botón de su paso) o la de la orden si todavía no entra a producción.
   - Desde el 9-dic-2026 (pedido del usuario, después de llamar al consejo: que avanzar sea tan rápido como poner OK en el
     Drive) cada renglón trae el botón de su paso ("✓ Terminar armado", "✓ Pasar a Revisión final"…), uno por uno, y un menú ⋯
     con "Regresar a …" y "Ver ficha". Mientras guarda dice "Guardando…"; si falla, el renglón regresa y dice "No se guardó".
     El buscador no se borra al avanzar (queda seleccionado para escribir la siguiente remisión) y el renglón que cambió se
     pinta un momento. Los especiales llevan un subrenglón con lo especial y en qué va su caja; si la caja no está lista, el
     botón dice "Espera su caja" y no deja avanzar. Las bodegas entran directo aquí.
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
  // ZAP-153, o "153 · Juan" si no tiene sucursal (las del Drive; 9-dic-2026)
  function remDe(v){ return H.prod.remSuc(v)+(v.partes > 1 ? ' · '+v.parte+' de '+v.partes : '') }

  var ICO_MAS = '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="4.5" cy="10" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="15.5" cy="10" r="1.7"/></svg>';
  function sinAcentos(s){ return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase() }

  // Ventas y Showroom (9-dic-2026, pedido del usuario: "como en el Drive"): las mismas filas, sin el menú de estaciones,
  // en una sola lista de la venta más antigua a la más reciente. Ventas = órdenes de cliente; Showroom = showroom y existencia.
  var PARA = {vehiculos: null, vh_ventas: 'ventas', vh_showroom: 'showroom'};
  H.esVh = function(id){ return PARA.hasOwnProperty(id) };
  H.DIBUJAR.vh_ventas = function(m){ dibujar(m, 'vh_ventas') };
  H.DIBUJAR.vh_showroom = function(m){ dibujar(m, 'vh_showroom') };
  H.DIBUJAR.vehiculos = function(m){ dibujar(m, 'vehiculos') };
  function dibujar(m, sec){
    Promise.all([
      H.rpc('inv_produccion', {p_bodega: E.verBodega}),
      H.rpc('inv_ventas', {p_bodega: E.verBodega}),
      H.rpc('inv_inventario', {p_bodega: E.verBodega}),
      H.rpc('inv_taller', {p_bodega: E.verBodega})
    ]).then(function(r){
      if(E.seccion!==sec) return;
      if(B.sec!==sec){ B.sec = sec; B.texto = ''; }
      B.para = PARA[sec];
      // Al volver a dibujar (después de avanzar uno), la lista se queda donde iba
      var vieja = q('.vh-lista', m), arriba = vieja ? vieja.scrollTop : 0;
      B.prod = r[0]; B.ventas = r[1]; B.espera = r[2].espera || []; B.taller = r[3] || [];
      m.innerHTML = '<div class="vh-pant'+(B.para ? ' plana' : '')+'"><nav class="vh-menu" aria-label="Estaciones"></nav><div class="vh-der">'+
        '<label class="vh-buscar"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'+
        '<input type="search" placeholder="Buscar remisión, serie, modelo o color" aria-label="Buscar vehículo" autocomplete="off" value="'+esc(B.texto)+'"></label>'+
        '<div class="vh-lista"></div></div></div>';
      B.m = m;
      var inp = q('.vh-buscar input', m);
      var lista = q('.vh-lista', m);
      lista.addEventListener('click', function(e){ alClicAccion(e) });
      // Enter o espacio sobre un renglón abre su ficha (el renglón ya no es un botón porque lleva botones adentro)
      lista.addEventListener('keydown', function(e){ if((e.key==='Enter' || e.key===' ') && e.target.classList.contains('vh-f')){ e.preventDefault(); e.target.click(); } });
      inp.addEventListener('input', function(){ B.texto = inp.value; pintar(m); });
      q('.vh-menu', m).addEventListener('click', function(e){
        var b = e.target.closest('[data-vh-g]'); if(!b) return;
        B.vista = b.dataset.vhG; try { localStorage.setItem('logistica.vhVista', B.vista) } catch(er){}
        // Al escoger una estación se limpia la búsqueda, para que se vea completa
        if(B.texto){ B.texto = ''; inp.value = ''; }
        pintar(m); m.scrollIntoView({block: 'start'});
      });
      pintar(m);
      ajustar(); lista.scrollTop = arriba;
      // El renglón que acaba de cambiar se pinta un momento, y el buscador queda listo para la siguiente remisión
      if(B.recien){ var f = q('.vh-f[data-ficha-veh="'+B.recien+'"]', m); if(f){ f.classList.add('recien'); f.scrollIntoView({block: 'nearest'}); } }
      B.recien = null;
      if(B.enfocar && B.texto){ inp.focus(); inp.select(); }
      B.enfocar = false;
    }).catch(function(err){ m.innerHTML = '<p class="inv-error">'+esc(H.mensaje(err))+'</p>' });
  }

  // Lista con su propia barra deslizante (9-dic-2026, pedido del usuario: que todo quede en la misma pantalla). En
  // computadora la lista mide lo que queda de la ventana y el buscador (y el menú de estaciones) se quedan a la vista.
  function ajustar(){
    var l = B.m && q('.vh-lista', B.m); if(!l) return;
    if(window.innerWidth < 900){ l.style.maxHeight = ''; l.classList.remove('desliza'); return; }
    var top = l.getBoundingClientRect().top + window.scrollY;
    l.style.maxHeight = Math.max(260, window.innerHeight - top - 16)+'px';
    l.classList.add('desliza');
  }
  window.addEventListener('resize', function(){ if(H.esVh(E.seccion)) ajustar() });

  // ---------------------------------------------------------------- Botón del paso y menú ⋯ de cada renglón
  function textoBoton(h){
    var P = H.prod, sig = P.siguiente(h);
    if(h.faltantes) return '✓ Ya se pusieron las piezas';
    if(h.etapa==='armado') return '✓ Terminar armado';
    if(h.etapa==='revision') return 'Hacer la revisión';
    if(h.etapa==='reparacion') return '✓ Ya quedó';
    if(h.etapa==='montaje') return '✓ Ya se montó la caja';
    if(h.etapa==='revision_final') return '✓ Pasa la revisión';
    return sig ? '✓ Pasar a '+(sig.corto || sig.nombre) : '';
  }
  function menu(items){
    return '<span class="tc-menu"><button type="button" class="tc-mas" data-tc-menu aria-haspopup="true" aria-expanded="false" aria-label="Más opciones">'+ICO_MAS+'</button>'+
      '<span class="tc-pop" role="menu" hidden>'+items.join('')+'</span></span>';
  }
  function accVeh(h){
    var P = H.prod, items = [], bot = '';
    if(H.puedeEscribir()){
      if(h.etapa==='montaje' && !h.faltantes && !P.tallerListo(h)) bot = '<button type="button" class="btn vh-ok" disabled title="Su caja todavía no está lista">Espera su caja</button>';
      else { var t = textoBoton(h); if(t) bot = '<button type="button" class="btn prin vh-ok" data-vh-a="paso" data-id="'+h.id+'" data-txt="'+esc(t)+'">'+esc(t)+'</button>'; }
      var ant = P.anterior(h);
      items.push('<button type="button" role="menuitem" data-vh-a="regresar" data-id="'+h.id+'">↩ Regresar a '+esc(ant ? (ant.corto || ant.nombre) : 'Por armar')+'</button>');
      if(h.etapa==='revision_final' && !h.faltantes) items.push('<button type="button" role="menuitem" data-vh-a="nopasa" data-id="'+h.id+'">No pasa la revisión</button>');
    }
    items.push('<button type="button" role="menuitem" data-vh-a="ficha" data-id="'+h.id+'">Ver ficha</button>');
    return '<span class="vh-acc">'+bot+menu(items)+'</span>';
  }
  function accOrden(u, esperando){
    var bot = !esperando && H.puedeEscribir() ? '<button type="button" class="btn prin vh-ok" data-vh-a="entrar" data-unidad="'+u.unidad_id+'" data-txt="✓ Pasar a Armado">✓ Pasar a Armado</button>' : '';
    return '<span class="vh-acc">'+bot+menu(['<button type="button" role="menuitem" data-vh-a="orden" data-id="'+u.id+'">Ver orden</button>'])+'</span>';
  }
  // Al terminar: se vuelve a dibujar y se pinta el renglón; antes: "Guardando…"; si falla: el renglón regresa y lo dice
  function alTerminar(fila){
    var f = function(id, msg){ B.recien = id; B.enfocar = true; H.prod.refrescarCuentas(); if(msg) H.avisar(msg); if(E.seccion===B.sec) H.DIBUJAR[B.sec](B.m); };
    f.antes = function(){
      fila.classList.add('guardando'); fila.classList.remove('fallo');
      var ok = q('.vh-ok', fila); if(ok){ ok.disabled = true; ok.textContent = 'Guardando…'; }
      var er = q('.vh-error', fila); if(er) er.remove();
    };
    f.fallo = function(err){
      fila.classList.remove('guardando'); fila.classList.add('fallo');
      var ok = q('.vh-ok', fila); if(ok){ ok.disabled = false; ok.textContent = ok.dataset.txt; }
      var er = q('.vh-error', fila);
      if(!er){ er = document.createElement('span'); er.className = 'vh-error'; er.setAttribute('role', 'alert'); q('.vh-acc', fila).appendChild(er); }
      er.textContent = 'No se guardó, vuelve a intentar'; er.title = H.mensaje(err);
    };
    return f;
  }
  function alClicAccion(e){
    var b = e.target.closest('[data-vh-a]'); if(!b) return;
    var pop = b.closest('.tc-pop'); if(pop){ pop.hidden = true; pop.previousElementSibling.setAttribute('aria-expanded', 'false'); }
    var a = b.dataset.vhA, P = H.prod, fila = b.closest('.vh-f');
    if(a==='orden'){ P.abrirFichaVenta(+b.dataset.id); return; }
    if(a==='entrar'){ P.entrar(+b.dataset.unidad, alTerminar(fila)); return; }
    var h = (B.prod||[]).filter(function(x){ return x.id===+b.dataset.id })[0]; if(!h) return;
    if(a==='ficha'){ P.abrirFichaVeh(h.id); return; }
    if(a==='paso'){ P.pasoPrincipal(h, alTerminar(fila)); return; }
    if(a==='nopasa'){ P.noPasa(h, alTerminar(fila)); return; }
    if(a==='regresar'){ P.regresar(h, alTerminar(fila)); return; }
  }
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
    if(B.para){ pintarPlana(m, coincide, textoVeh, t); return; }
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
    // Los chasis sin orden ya no van aquí: son kits de armado y salen en Inventario › Kits de armado (8-dic-2026)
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

  // Una sola lista, como la hoja del Drive: de la venta más antigua a la más reciente
  function pintarPlana(m, coincide, textoVeh, t){
    var esDe = function(v){ return B.para==='ventas' ? esCliente(v) : !esCliente(v) };
    var filas = [];
    B.ventas.forEach(function(u){
      if((u.estado_venta==='por_armar' || u.estado_venta==='esperando') && esDe(u) && coincide(textoVeh(u, u)))
        filas.push({f: u.fecha, rem: H.prod.remSuc(u), parte: u.parte, html: filaOrden(u, u.estado_venta==='esperando')});
    });
    B.prod.forEach(function(h){
      if(esDe(h.venta) && coincide(textoVeh(h, h.venta)))
        filas.push({f: h.venta ? h.venta.fecha : h.etapa_desde, rem: h.venta ? H.prod.remSuc(h.venta) : '', parte: h.venta ? h.venta.parte : 0, html: filaVeh(h)});
    });
    filas.sort(function(a, b){ return String(a.f||'').localeCompare(String(b.f||'')) || a.rem.localeCompare(b.rem, 'es', {numeric: true}) || (a.parte||0) - (b.parte||0) });
    q('.vh-lista', m).innerHTML = filas.map(function(x){ return x.html }).join('') ||
      '<div class="inv-vacio"><b>'+(t ? 'No encontré ningún vehículo con “'+esc(B.texto.trim())+'”' : 'Todavía no hay vehículos')+'</b></div>';
  }

  // Columnas del renglón: dibujo · para quién y qué es · pasos (y abajo su caja) · días
  function txt(x, v, etqs){
    var P = H.prod, cli = esCliente(v);
    // En Ventas manda la remisión, como en el Drive; la serie va abajo
    // En Showroom manda el vehículo (todos son de showroom: sin su etiqueta) y la serie va abajo
    var porRem = B.para==='ventas' && cli, sr = B.para==='showroom';
    // En Ventas la remisión va en su propia columna, a la izquierda del dibujo (colRem): aquí solo el vehículo
    var titulo = porRem ? P.nombreVeh(x) : x.serie && !sr ? 'Serie '+x.serie : cli ? remDe(v) : P.nombreVeh(x);
    var detalle = [];
    if(x.serie && cli && !porRem) detalle.push(remDe(v));
    if(((x.serie && !sr) || cli) && !porRem) detalle.push(P.nombreVeh(x));
    if(x.serie && (porRem || sr)) detalle.push('Serie '+x.serie);
    var etqP = sr && (!v || v.tipo==='showroom') ? '' : etqPara(v);
    // Las etiquetas (Falta mecánica, Faltan piezas…) van junto al título para que el renglón no crezca
    // El punto del color y el nombre van siempre juntos en un renglón (el nombre se corta con … si no cabe)
    return '<span class="vh-txt"><b><span class="vh-nom" title="'+esc(titulo)+'"><span class="pt" style="background:'+(P.colorHex(x.color_id)||'#bbb')+'"></span><span class="vh-nom-t">'+esc(titulo)+'</span></span>'+etqP+(etqs || '')+'</b>'+
      (detalle.length ? '<small>'+esc(detalle.join(' · '))+'</small>' : '')+'</span>';
  }

  // Columna de la remisión en Ventas (9-dic-2026, pedido del usuario): a la izquierda del dibujo, separada con una línea.
  // Arriba ZAP-153 (o 153 si no tiene sucursal) y abajo el vendedor sin sucursal y la parte (1 de 3)
  function colRem(v){
    if(B.para!=='ventas' || !esCliente(v)) return '';
    // Arriba la remisión en grande; abajo, en negritas y más chica, la sucursal (o el vendedor si no tiene) y la parte
    var suc = v.sucursal ? (H.prod.SUCURSALES.filter(function(x){ return x[0]===v.sucursal })[0] || [0, v.sucursal])[1] : (v.vendedor || '');
    return '<span class="vh-rem"><b>'+esc(v.remision)+'</b>'+(suc ? '<i>'+esc(suc)+'</i>' : '')+(v.partes > 1 ? '<small>'+v.parte+' de '+v.partes+'</small>' : '')+'</span>';
  }

  // Vehículo en la línea
  function filaVeh(h){
    var P = H.prod, r = P.rutaDe(h), i = P.indice(h), atender = h.faltantes || h.no_paso;
    var etqs = (h.faltantes ? '<span class="etq rojo chica">Faltan piezas</span>' : '')+(h.no_paso ? '<span class="etq rojo chica">No pasó la revisión final</span>' : '');
    // Falta mecánica (lo que vino del Drive ya pasado de Revisión): el ícono de Revisión va en amarillo (9-dic-2026)
    var pasos = r.map(function(x, k){
      var cl = k < i ? 'hecho' : k===i ? (atender ? 'ahora falta' : 'ahora') : '';
      var mec = x.id==='revision' && h.mecanica_pendiente;
      return '<span class="ln-paso '+cl+(mec ? ' mec' : '')+(k===i ? ' con-nombre' : '')+'" title="'+esc(mec ? 'Falta mecánica y activación' : x.nombre)+'">'+H.icoEtapa(x.id, 22)+(k===i ? '<span>'+esc(x.corto || x.nombre)+'</span>' : '')+'</span>';
    }).join('<span class="ln-sep"></span>');
    var rem = colRem(h.venta);
    return '<div role="button" tabindex="0" class="vh-f'+(atender ? ' atender' : '')+(rem ? ' con-rem' : '')+'" data-ficha-veh="'+h.id+'">'+rem+H.icoVehiculo(h)+txt(h, h.venta, etqs)+
      '<span class="vh-pasos">'+pasos+'</span>'+accVeh(h)+'<span class="vh-dias">'+esc(P.dias(h.etapa_desde))+'</span>'+
      (h.especial ? filaCaja(h.taller, h.etapa, h.venta && h.venta.especial_que) : '')+'</div>';
  }

  // Vehículo de una orden que todavía no entra a la línea
  function filaOrden(u, esperando){
    var P = H.prod;
    var pasos = P.ruta(u.especial, false).map(function(x){
      return '<span class="ln-paso" title="'+esc(x.nombre)+'">'+H.icoEtapa(x.id, 22)+'</span>';
    }).join('<span class="ln-sep"></span>');
    var etqs = esperando ? '<span class="etq pend chica">Esperando piezas</span>' : '';
    // La caja de un especial se empieza a hacer desde que se guarda la orden
    var rem = colRem(u);
    return '<div role="button" tabindex="0" class="vh-f'+(rem ? ' con-rem' : '')+'" data-ficha-venta="'+u.id+'">'+rem+H.icoVehiculo(u)+txt(u, u, etqs)+
      '<span class="vh-pasos">'+pasos+'</span>'+accOrden(u, esperando)+'<span class="vh-dias">'+esc(P.dias(u.fecha))+'</span>'+
      (u.especial ? filaCaja(cajaDe(u.unidad_id), null, u.especial_que) : '')+'</div>';
  }
  function cajaDe(unidad){
    var t = B.taller.filter(function(x){ return x.unidad_id===unidad })[0];
    return t ? t.etapa : null;
  }

  // Subrenglón de un especial (9-dic-2026, pedido del usuario): qué lleva de especial, los pasos de su caja en el taller
  // y dónde se junta con el vehículo
  function filaCaja(etapaCaja, etapaVeh, que){
    var orden = PASOS_CAJA.map(function(p){ return p[0] }), i = etapaCaja==='montado' ? orden.length : orden.indexOf(etapaCaja);
    var pasos = PASOS_CAJA.map(function(p, k){
      var cl = i < 0 ? '' : k < i ? 'hecho' : k===i ? 'ahora' : '';
      return '<span class="vh-pc '+cl+'" title="'+esc(p[2])+'">'+icoTaller(p[0], 18)+'<i>'+p[1]+'</i></span>';
    }).join('<span class="ln-sep"></span>');
    var donde = etapaCaja==='montado' ? 'Ya está montada'
      : i < 0 ? 'Todavía no entra a Herrería'
      : etapaCaja==='listo' ? (etapaVeh==='montaje' ? 'Lista: ya la puede montar' : 'Lista, espera al vehículo en Montaje')
      : 'Va en '+PASOS_CAJA[i][2]+(etapaVeh==='montaje' ? ' · el vehículo ya la espera' : '');
    return '<span class="vh-caja'+(etapaVeh==='montaje' && etapaCaja!=='listo' && etapaCaja!=='montado' ? ' espera' : '')+'"><span class="vh-caja-izq"><span class="vh-caja-nom">Especial</span>'+
      (que ? '<span class="vh-caja-que">'+esc(que)+'</span>' : '')+'</span>'+
      // Los pasos de la caja van debajo de los del vehículo: Herrería a la altura de Armado (9-dic-2026, pedido del usuario)
      '<span class="vh-caja-der"><span class="vh-pasos">'+pasos+'</span><span class="vh-caja-donde">→ '+esc(donde)+'</span></span></span>';
  }

})();
