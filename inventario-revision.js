/* Inventario: revisión de recepción de un contenedor, en 3 pasos (Vehículos · Piezas · Guardar).
   Lo que debería traer sale de la lista de piezas de cada modelo (inventario-logica.js). */
(function(){
  var H = window.InventarioApp._h, E = H.E, I = H.I, esc = H.esc, q = H.q;
  var R = null;   // la revisión en pantalla

  function gravedadNombre(g){ return {leve: 'Leve', media: 'Media', grave: 'Grave'}[g] || '' }
  function nombreDefecto(id){ var d = I.porId(E.cat.defectos, id); return d ? d.nombre : '?' }
  function nombrePieza(p){ return p.nombre + (p.color ? ' · ' + p.color : '') }
  function claveP(p){ return p.pieza_id + '|' + (p.color_id==null ? '' : p.color_id) }

  function abrirRevision(id){
    E.seccion = 'contenedores'; H.dibujarMenu();
    var main = q('.inv-main', E.raiz);
    main.innerHTML = '<p class="inv-cargando">Cargando…</p>';
    window.scrollTo({top: 0});
    Promise.all([H.rpc('inv_contenedor', {p_id: id}), H.cargarCatalogo()]).then(function(res){
      var f = res[0], c = f.contenedor;
      R = {id: id, c: c, renglones: f.renglones,
        conteos: f.renglones.map(function(r){ return c.estado==='revisado' && r.conteo && r.conteo.length ? r.conteo.map(function(x){ return {color_id: x.color_id, contados: x.contados} }) : null }),
        piezas: [], sinLista: I.sinListaDePiezas(f.renglones, E.cat),
        defectos: (f.defectos||[]).filter(function(d){ return d.pieza_id!=null }).map(function(d){ return {pieza_id: d.pieza_id, color_id: d.color_id, reparable: d.reparable, cantidad: d.cantidad} }),
        // Daños del contenedor en general (sin pieza), mientras no haya lista de piezas
        danos: (f.defectos||[]).filter(function(d){ return d.pieza_id==null }).map(function(d){ return {defecto_id: d.defecto_id, gravedad: d.gravedad, cantidad: d.cantidad} }),
        sinDanos: c.estado==='revisado',
        editando: c.estado==='revisado', soloVer: !H.puedeEscribir() || c.estado==='anulado',
        paso: (!H.puedeEscribir() || c.estado!=='recibido') ? 3 : 1, error: ''};
      calcularPiezas(f.piezas);
      // Sin lista de piezas, los daños por pieza (pieza + reparable o irreparable) van con los daños del contenedor
      if(!R.piezas.length) R.danos = (f.defectos||[]).map(function(d){
        return d.pieza_id!=null ? {pieza_id: d.pieza_id, reparable: d.reparable!==false, cantidad: d.cantidad} : {defecto_id: d.defecto_id, gravedad: d.gravedad, cantidad: d.cantidad} });
      // Un solo tipo de vehículo: se salta al paso de piezas (pedido del usuario, 28-nov-2026).
      // Con un color, el conteo es lo que dice la hoja; con varios, primero se abre la caja de contar por color.
      // "Atrás" regresa a los vehículos por si no coincide.
      if(R.paso===1 && R.renglones.length===1 && R.conteos[0]==null){
        var r0 = R.renglones[0];
        if(unColor(r0)){ R.conteos[0] = [{color_id: r0.colores[0], contados: r0.cantidad}]; calcularPiezas(); R.paso = 2; }
        else { dibujar(); contarColores(0).then(function(v){ if(v){ calcularPiezas(); R.paso = 2; } dibujar(); }); return; }
      }
      dibujar();
    }).catch(function(err){ main.innerHTML = '<p class="inv-error">'+esc(H.mensaje(err))+'</p>' });
  }
  H.abrirRevision = abrirRevision;

  function contados(i){ return R.conteos[i] ? I.sumaConteo(R.conteos[i]) : null }

  // Piezas que deberían venir, con lo contado de cada color. Conserva lo que ya se había revisado
  // ("previas": lo guardado en Supabase o lo capturado antes en pantalla).
  function calcularPiezas(previas){
    var antes = {};
    (previas || R.piezas.filter(function(p){ return p.revisada })).forEach(function(p){ antes[claveP(p)] = p });
    var renglones = R.renglones.map(function(r, i){ return Object.assign({}, r, {conteo: R.conteos[i] || []}) });
    R.piezas = I.piezasEsperadas(renglones, E.cat).map(function(p){
      var g = antes[claveP(p)], rep = 0;
      if(g && g.reparables!=null) rep = g.reparables;
      else if(g) R.defectos.forEach(function(d){ if(claveP(d)===claveP(p) && d.reparable===true) rep += d.cantidad });
      return {pieza_id: p.pieza_id, color_id: p.color_id, nombre: p.nombre, color: p.color, esperadas: p.esperadas,
        llegaron: g ? g.llegaron : null, danadas: g ? g.danadas : 0, reparables: g ? Math.min(rep, g.danadas||0) : 0, revisada: !!g};
    });
  }

  // Caja para contar cuántos llegaron de cada color, con − / + y el total contra la hoja.
  // Se puede agregar un color que no venía en la hoja. -> Promise([{color_id, contados}]|null)
  function contarColores(i){
    var r = R.renglones[i];
    var st = R.conteos[i] ? R.conteos[i].map(function(x){ return Object.assign({}, x) })
      : (r.colores||[]).map(function(c){ return {color_id: c, contados: (r.colores.length===1 ? r.cantidad : 0)} });
    var enLista = false;
    function nombreColor(id){ var c = I.porId(E.cat.colores, id); return c ? c.nombre : '?' }
    return new Promise(function(fin){
      function leer(){
        var h = H.hojaEl();
        st.forEach(function(x){ var c = q('[data-contador="c'+x.color_id+'"]', h); if(c) x.contados = H.valorContador(c); });
      }
      function total(){ return st.reduce(function(s, x){ return s + x.contados }, 0) }
      function textoTotal(){
        var t = total(), d = I.diferencia(r.cantidad, t);
        return 'Llevas <b>'+t+'</b> de '+r.cantidad+(d.faltan ? ' · faltan '+d.faltan : d.sobran ? ' · sobran '+d.sobran : ' · ✓ coincide');
      }
      function abrir(){
        var libres = (E.cat.colores||[]).filter(function(c){ return c.activo!==false && !st.some(function(x){ return x.color_id===c.id }) });
        H.abrirHoja(H.cabHoja('¿Cuántos de cada color?', I.nombreModelo(r, E.cat)+' · la hoja dice '+r.cantidad)+'<form class="hoja-cuerpo" novalidate>'+
          st.map(function(x){
            var hx = H.hexColor(nombreColor(x.color_id));
            var fuera = (r.colores||[]).indexOf(x.color_id) < 0;
            return '<div class="campo cuenta-color"><span>'+(hx ? '<span class="pt-col" style="background:'+hx+'"></span>' : '')+esc(nombreColor(x.color_id))+
              (fuera ? ' <small>(no venía en la hoja)</small>' : '')+'</span>'+H.contador('c'+x.color_id, x.contados, 0)+'</div>';
          }).join('')+
          (libres.length ? '<button type="button" class="btn-link" data-otro-color>+ Llegó otro color</button>' : '')+
          '<p class="cuenta-total" aria-live="polite">'+textoTotal()+'</p><p class="inv-error" hidden></p>'+
          '<div class="acciones"><button type="button" class="btn" data-hoja-cerrar>Cancelar</button><button type="submit" class="btn prin der">Listo</button></div></form>',
          function(v){ if(!enLista) fin(v); });
        var h = H.hojaEl(), f = q('form', h);
        f.oninput = function(){ leer(); q('.cuenta-total', f).innerHTML = textoTotal(); };
        f.onsubmit = function(e){
          e.preventDefault(); leer();
          // Candado (pedido del usuario, 28-nov-2026): cada color que dice la hoja debe tener al menos uno
          var sinNada = (r.colores||[]).filter(function(c){ return !st.some(function(x){ return x.color_id===c && x.contados > 0 }) });
          if(sinNada.length){
            var er = q('.inv-error', f); er.textContent = 'La hoja dice que vienen '+sinNada.map(nombreColor).join(' y ')+': pon cuántos llegaron de '+(sinNada.length===1 ? 'ese color' : 'esos colores')+'.'; er.hidden = false; return;
          }
          H.cerrarHoja(st);
        };
        h.onclick = function(e){
          if(e.target.closest('[data-hoja-cerrar]')){ H.cerrarHoja(null); return; }
          if(e.target.closest('[data-otro-color]')){
            leer(); enLista = true;
            H.abrirLista({titulo: '¿Qué color llegó?', grupos: [{opciones: libres.map(function(c){ return {valor: c.id, nombre: c.nombre, color: H.hexColor(c.nombre)} })}]})
              .then(function(c){ if(c!=null) st.push({color_id: c, contados: 1}); enLista = false; abrir(); });
          }
        };
      }
      abrir();
    }).then(function(v){
      if(!v) return null;
      // Un color que no venía en la hoja y quedó en 0 no se guarda
      R.conteos[i] = v.filter(function(x){ return x.contados > 0 || (r.colores||[]).indexOf(x.color_id) > -1 });
      return v;
    });
  }

  function dibujar(){
    var main = q('.inv-main', E.raiz);
    var titulos = ['Vehículos', R.piezas.length ? 'Piezas' : 'Daños', R.soloVer ? 'Resumen' : 'Guardar'];
    var html = '<button type="button" class="btn-link" data-ir-ficha="'+R.id+'">‹ Contenedor '+esc(R.c.numero)+'</button>'+
      '<header class="inv-cab"><h1>Revisión del contenedor '+esc(R.c.numero)+'</h1><p>'+
      (R.soloVer ? 'Lo que se encontró al revisarlo.' : 'Cuenta lo que llegó y compáralo con lo que dice la hoja.')+'</p></header>';
    if(!R.soloVer){
      html += '<ol class="pasos">'+titulos.map(function(t, i){
        var n = i+1, cl = n < R.paso ? 'hecho' : (n===R.paso ? 'ahora' : '');
        return '<li class="'+cl+'"><span class="nn">'+(n < R.paso ? '✓' : n)+'</span><span class="tx">'+t+'</span></li>';
      }).join('')+'</ol>';
    }
    if(R.error) html += '<p class="inv-error">'+esc(R.error)+'</p>';
    if(R.paso===1) html += pasoVehiculos();
    else if(R.paso===2) html += R.piezas.length ? pasoPiezas() : pasoDanos();
    else html += pasoResumen();
    // Al volver a dibujar, la caja de piezas se queda donde iba (no regresa hasta arriba)
    var caja = q('.lista-desliza', main), arriba = caja ? caja.scrollTop : 0;
    main.innerHTML = html;
    caja = q('.lista-desliza', main);
    if(caja){ medirCaja(); caja.scrollTop = arriba; }
  }

  // ---------------------------------------------------------------- 1. Vehículos
  // Un solo color en la hoja: "✓ Coincide" o "No coincide". Varios colores: "Contar por color".
  function unColor(r){ return (r.colores||[]).length===1 }
  function pasoVehiculos(){
    var faltan = R.conteos.filter(function(x){ return x==null }).length;
    var rapidos = R.renglones.filter(function(r, i){ return R.conteos[i]==null && unColor(r) }).length;
    var html = '<p style="margin:0 0 14px">'+(faltan ? 'Cuenta los vehículos de cada tipo. Si traen varios colores, cuenta cuántos llegaron de cada uno.' : 'Ya contaste todos los vehículos.')+'</p>';
    if(rapidos > 1 && rapidos===faltan) html += '<div class="acciones" style="margin:0 0 14px"><button type="button" class="btn" data-v="todos">✓ Todos coinciden</button></div>';
    html += '<div class="tarjetas">'+R.renglones.map(function(r, i){
      var cs = R.conteos[i], c = contados(i), estado, abajo;
      if(cs==null){
        estado = unColor(r)
          ? '<span class="btns"><button type="button" class="btn prin" data-v="si" data-i="'+i+'">✓ Coincide</button>'+
            '<button type="button" class="btn" data-v="no" data-i="'+i+'">No coincide</button></span>'
          : '<span class="btns"><button type="button" class="btn prin" data-v="no" data-i="'+i+'">Contar por color</button></span>';
        abajo = '<small>'+H.coloresHTML(r.colores)+'</small>';
      } else {
        var d = I.diferencia(r.cantidad, c);
        estado = (d.faltan ? '<span class="etq rojo">Faltan '+d.faltan+'</span>' : d.sobran ? '<span class="etq rojo">Sobran '+d.sobran+'</span>' : '<span class="etq ok">✓ Coincide</span>')+
          '<span class="btns"><button type="button" class="btn" data-v="no" data-i="'+i+'">Cambiar</button></span>';
        abajo = '<small>'+H.coloresHTML(cs.map(function(x){ return x.color_id }), cs)+'</small>'+
          (c!==r.cantidad ? '<small>Se contaron '+c+'</small>' : '');
      }
      return '<div class="tarjeta"><span class="cant">'+r.cantidad+'</span><span class="txt"><b>'+esc(I.nombreModelo(r, E.cat))+'</b>'+abajo+'</span>'+estado+'</div>';
    }).join('')+'</div>'+
      '<div class="acciones"><button type="button" class="btn" data-ir-ficha="'+R.id+'">Cancelar</button>'+
      '<button type="button" class="btn prin der" data-v="sig">Siguiente</button></div>';
    return html;
  }

  // ---------------------------------------------------------------- 2. Daños del contenedor
  // Mientras no hay lista de piezas, se anota qué pieza llegó dañada, si es reparable o irreparable y cuántas
  // (5-dic-2026, pedido del usuario: sin tipo de daño ni gravedad). Los daños viejos (tipo y gravedad) se siguen mostrando.
  function totalDanos(){ return R.danos.reduce(function(s, d){ return s + d.cantidad }, 0) }
  function nombrePiezaId(id){ var p = I.porId(E.cat.piezas, id); return p ? p.nombre : 'Pieza' }
  function descDano(d){
    if(d.pieza_id!=null) return {nombre: nombrePiezaId(d.pieza_id), etq: d.reparable ? 'Reparable' : 'Irreparable', clase: d.reparable ? 'pend' : 'rojo'};
    return {nombre: nombreDefecto(d.defecto_id), etq: d.gravedad ? gravedadNombre(d.gravedad) : '', clase: d.gravedad==='leve' ? 'pend' : 'rojo'};
  }
  function textoDanos(){
    var t = totalDanos(); if(!t) return 'Sin daños';
    var rep = 0, irr = 0, otros = 0;
    R.danos.forEach(function(d){ if(d.pieza_id==null) otros += d.cantidad; else if(d.reparable) rep += d.cantidad; else irr += d.cantidad; });
    var por = [rep ? rep+' reparable'+(rep===1 ? '' : 's') : '', irr ? irr+' irreparable'+(irr===1 ? '' : 's') : '', otros ? otros+' sin pieza' : ''].filter(Boolean);
    return t+(t===1 ? ' pieza dañada' : ' piezas dañadas')+(por.length > 1 || otros ? ' ('+por.join(', ')+')' : por.length ? ' ('+por[0]+')' : '');
  }
  function pasoDanos(){
    var html = '';
    if(R.sinLista.length){
      html += '<p style="margin:0 0 14px;color:var(--muted)">Las piezas se revisarán una por una cuando esté la lista de piezas. Por ahora anota qué piezas llegaron dañadas.</p>';
    }
    var t = totalDanos();
    html += '<p style="margin:0 0 14px">'+(t ? '<b>'+esc(textoDanos())+'</b> en este contenedor.' : '¿Llegó alguna pieza dañada en este contenedor?')+'</p>';
    if(R.danos.length){
      html += '<div class="tarjetas">'+R.danos.map(function(d, k){
        var x = descDano(d);
        return '<div class="tarjeta"><span class="cant">'+d.cantidad+'</span>'+(d.pieza_id!=null && H.icoPieza ? '<span class="ico-d">'+H.icoPieza(x.nombre)+'</span>' : '')+
          '<span class="txt"><b>'+esc(x.nombre)+'</b></span>'+
          (x.etq ? '<span class="etq '+x.clase+'">'+x.etq+'</span>' : '')+
          '<span class="btns"><button type="button" class="btn" data-d="cambiar" data-i="'+k+'">Cambiar</button>'+
          '<button type="button" class="btn" data-d="quitar" data-i="'+k+'">Quitar</button></span></div>';
      }).join('')+'</div>';
    } else if(R.sinDanos){
      // Sin botón "Cambiar": hacía lo mismo que "+ Agregar daño" y confundía (pedido del usuario, 30-nov-2026)
      html += '<div class="tarjetas"><div class="tarjeta"><span class="txt"><b>✓ No llegó nada dañado</b></span></div></div>';
    }
    html += '<div class="acciones" style="margin-top:14px">'+
      (!R.danos.length && !R.sinDanos ? '<button type="button" class="btn prin" data-d="ninguno">✓ No hay daños</button>' : '')+
      '<button type="button" class="btn" data-d="agregar">+ Agregar pieza dañada</button></div>'+
      '<div class="acciones"><button type="button" class="btn" data-v="atras">Atrás</button>'+
      '<button type="button" class="btn prin der" data-v="sig">Siguiente</button></div>';
    return html;
  }
  // Pide la pieza, si es reparable o irreparable y cuántas. previo: para cambiar uno. -> Promise({pieza_id, reparable, cantidad}|null)
  function pedirDano(previo){
    var d = {};
    return H.escogerPieza({titulo: '¿Qué pieza llegó dañada?', elegido: previo ? previo.pieza_id : null})
      .then(function(p){
        if(p==null) return null; d.pieza_id = p;
        return H.abrirLista({titulo: '¿Se puede reparar?', ayuda: nombrePiezaId(p), grupos: [{opciones: [{valor: 'si', nombre: 'Reparable'}, {valor: 'no', nombre: 'Irreparable'}]}],
          elegido: previo && previo.pieza_id!=null ? (previo.reparable ? 'si' : 'no') : null});
      }).then(function(r){
        if(r==null) return null; d.reparable = r==='si';
        return H.pedirCantidad({titulo: '¿Cuántas?', ayuda: nombrePiezaId(d.pieza_id)+' · '+(d.reparable ? 'Reparable' : 'Irreparable'), valor: previo ? previo.cantidad : null, boton: previo ? 'Listo' : 'Agregar'});
      }).then(function(n){ if(n==null) return null; d.cantidad = n; return d; });
  }
  // Si ya hay uno de la misma pieza y si es reparable, se suman
  function meterDano(d){
    var x = R.danos.filter(function(y){ return y.pieza_id!=null && y.pieza_id===d.pieza_id && y.reparable===d.reparable })[0];
    if(x) x.cantidad += d.cantidad; else R.danos.push(d);
    R.sinDanos = false;
  }

  // ---------------------------------------------------------------- 2. Piezas
  // La lista va en su propia caja con barra deslizante, para que no se baje toda la página (pedido del usuario, 26-nov-2026).
  // "✓ Todas coinciden" va arriba, sobre la columna de los botones Coincide. Cada pieza: ✓ Coincide · Falta · Dañada.
  function faltanDe(p){ return Math.max(0, p.esperadas - (p.llegaron==null ? p.esperadas : p.llegaron)) }
  function pasoPiezas(){
    var s = I.resumenRevision(R.piezas), html = '';
    if(R.sinLista.length){
      html += '<div class="inv-vacio" style="text-align:left;margin-bottom:16px"><b>'+esc(R.sinLista.join(', '))+(R.sinLista.length===1 ? ' todavía no tiene' : ' todavía no tienen')+' su lista de piezas</b>'+
        'Puedes guardar el conteo de vehículos. Las piezas '+(R.sinLista.length===1 ? 'de ese modelo' : 'de esos modelos')+' se revisan cuando el administrador cargue la lista.</div>';
    }
    if(!R.piezas.length){
      html += '<div class="acciones"><button type="button" class="btn" data-v="atras">Atrás</button><button type="button" class="btn prin der" data-v="sig">Siguiente</button></div>';
      return html;
    }
    html += '<div class="piezas-cab"><p>'+(s.pendientes ? 'Faltan <b>'+s.pendientes+' de '+s.total+'</b> piezas por revisar.' : '✓ Ya revisaste todas las piezas.')+'</p>'+
      (s.pendientes ? '<button type="button" class="btn prin" data-v="todas">✓ Todas'+(s.pendientes < s.total ? ' las que faltan' : '')+' coinciden</button>' : '')+'</div>';
    html += '<div class="lista-desliza" tabindex="0" aria-label="Piezas del contenedor"><div class="tarjetas">'+R.piezas.map(function(p, i){
      var estado, detalle = '<small>Deben venir '+p.esperadas+'</small>';
      var btnFalta = '<button type="button" class="btn" data-p="falta" data-i="'+i+'">Falta</button>';
      var btnDan = '<button type="button" class="btn" data-p="danada" data-i="'+i+'">Dañada</button>';
      if(!p.revisada){
        estado = '<span class="btns"><button type="button" class="btn prin" data-p="si" data-i="'+i+'">✓ Coincide</button>'+btnFalta+btnDan+'</span>';
      } else {
        var f = faltanDe(p), rep = p.reparables||0, irr = (p.danadas||0) - rep, etq = [];
        if(f) etq.push('<span class="etq rojo">Faltan '+f+'</span>');
        if(rep) etq.push('<span class="etq pend">'+rep+' reparable'+(rep===1 ? '' : 's')+'</span>');
        if(irr) etq.push('<span class="etq rojo">'+irr+' irreparable'+(irr===1 ? '' : 's')+'</span>');
        var bien = !etq.length;
        if(bien) etq.push('<span class="etq ok">✓ Coincide</span>');
        detalle = '<small>Llegaron '+p.llegaron+' de '+p.esperadas+'</small>';
        estado = '<span class="etqs">'+etq.join(' ')+'</span><span class="btns">'+
          (bien ? '' : '<button type="button" class="btn" data-p="si" data-i="'+i+'">✓ Coincide</button>')+btnFalta+btnDan+'</span>';
      }
      return '<div class="tarjeta"><span class="cant">'+p.esperadas+'</span><span class="ico-p">'+H.icoPieza(p.nombre)+'</span><span class="txt"><b>'+esc(nombrePieza(p))+'</b>'+detalle+'</span>'+estado+'</div>';
    }).join('')+'</div></div>'+
      '<div class="acciones"><button type="button" class="btn" data-v="atras">Atrás</button>'+
      '<button type="button" class="btn prin der" data-v="sig">Siguiente</button></div>';
    return html;
  }
  // La caja deslizante ocupa lo que queda de la pantalla; abajo quedan Atrás y Siguiente a la vista
  function medirCaja(){
    var c = q('.lista-desliza', E.raiz); if(!c) return;
    var acc = c.nextElementSibling, abajo = (acc ? acc.offsetHeight + 24 : 60) + 20;
    var alto = window.innerHeight - c.getBoundingClientRect().top - abajo;
    c.style.maxHeight = Math.max(280, Math.floor(alto)) + 'px';
  }
  window.addEventListener('resize', function(){ if(R && R.paso===2) medirCaja() });

  // Falta: cuántas no llegaron. Dañada: cuántas reparables e irreparables.
  // Sin tipo de daño ni gravedad: ya se sabe qué pieza es (pedido del usuario, 24 y 26-nov-2026).
  // Las dañadas se guardan como "Pieza dañada" para que salgan en Piezas › Dañadas.
  function idPiezaDanada(){ var d = (E.cat.defectos||[]).filter(function(x){ return x.nombre==='Pieza dañada' })[0]; return d ? d.id : null }
  function marcarFalta(i){
    var p = R.piezas[i], antes = p.revisada ? faltanDe(p) : 0;
    return H.pedirCantidad({titulo: '¿Cuántas faltan?', ayuda: nombrePieza(p)+' · deben venir '+p.esperadas, valor: antes || null, min: p.revisada ? 0 : 1, boton: 'Listo'}).then(function(n){
      if(n==null) return;
      if(n > p.esperadas){ R.error = 'No pueden faltar más de las '+p.esperadas+' que deben venir.'; return; }
      var llegaron = p.esperadas - n, danadas = p.revisada ? (p.danadas||0) : 0, rep = p.revisada ? (p.reparables||0) : 0;
      if(danadas > llegaron){ danadas = llegaron; rep = Math.min(rep, danadas); }
      R.piezas[i] = Object.assign({}, p, {llegaron: llegaron, danadas: danadas, reparables: rep, revisada: true});
    });
  }
  function marcarDanada(i){
    var p = R.piezas[i], llegaron = p.revisada ? p.llegaron : p.esperadas;
    var rep0 = p.revisada ? (p.reparables||0) : 0, irr0 = p.revisada ? (p.danadas||0) - rep0 : 0;
    return new Promise(function(fin){
      H.abrirHoja(H.cabHoja(nombrePieza(p), 'Llegaron '+llegaron+' · ¿cómo vienen las dañadas?')+'<form class="hoja-cuerpo" novalidate>'+
        '<div class="campo cuenta-color"><span>Reparables</span>'+H.contador('rep', rep0, 0)+'</div>'+
        '<div class="campo cuenta-color"><span>Irreparables</span>'+H.contador('irr', irr0, 0)+'</div>'+
        '<p class="inv-error" hidden></p>'+
        '<div class="acciones"><button type="button" class="btn" data-hoja-cerrar>Cancelar</button><button type="submit" class="btn prin der">Listo</button></div></form>', fin);
      var h = H.hojaEl(), f = q('form', h);
      f.onsubmit = function(e){
        e.preventDefault();
        var rep = H.valorContador(q('[data-contador="rep"]', f)), irr = H.valorContador(q('[data-contador="irr"]', f)), er = q('.inv-error', f);
        if(rep + irr > llegaron){ er.textContent = 'Solo llegaron '+llegaron+': no puede haber más dañadas.'; er.hidden = false; return; }
        if(!p.revisada && !(rep + irr)){ er.textContent = 'Pon cuántas vienen dañadas, o da Cancelar.'; er.hidden = false; return; }
        H.cerrarHoja({rep: rep, irr: irr});
      };
      h.onclick = function(e){ if(e.target.closest('[data-hoja-cerrar]')) H.cerrarHoja(null); };
    }).then(function(v){
      if(!v) return;
      R.piezas[i] = Object.assign({}, p, {llegaron: llegaron, danadas: v.rep + v.irr, reparables: v.rep, revisada: true});
    });
  }
  // Daños por pieza para guardar: un renglón de reparables y otro de irreparables
  function defectosPiezas(){
    var tipo = idPiezaDanada(), res = [];
    if(!tipo) return res;
    R.piezas.forEach(function(p){
      if(!p.revisada || !p.danadas) return;
      var rep = p.reparables||0, irr = p.danadas - rep;
      if(rep) res.push({pieza_id: p.pieza_id, color_id: p.color_id, defecto_id: tipo, gravedad: null, reparable: true, cantidad: rep});
      if(irr) res.push({pieza_id: p.pieza_id, color_id: p.color_id, defecto_id: tipo, gravedad: null, reparable: false, cantidad: irr});
    });
    return res;
  }

  // ---------------------------------------------------------------- 3. Resumen y guardar
  // Como una nota, con todo separado (pedido del usuario, 28-nov-2026; igual que Recibir contenedor)
  function fila(n, titulo, abajo, rojo){
    return '<div class="nota-fila"><span class="nota-n'+(rojo ? ' rojo' : '')+'">'+n+'</span><span class="nota-txt"><b>'+titulo+'</b>'+(abajo ? '<small>'+abajo+'</small>' : '')+'</span></div>';
  }
  function pasoResumen(){
    var hoja = R.renglones.reduce(function(t, r){ return t + r.cantidad }, 0);
    var cont = R.renglones.reduce(function(t, r, i){ return t + (contados(i)||0) }, 0);
    var html = '<div class="nota">'+
      '<div class="nota-cab"><span>Revisión</span><b>Contenedor: '+esc(R.c.numero)+'</b></div>'+
      '<div class="nota-datos">'+
        '<div><span>Llegó el</span><b>'+esc(H.fechaLarga(R.c.llegada))+'</b></div>'+
        '<div><span>Vehículos</span><b>'+cont+(cont!==hoja ? ' de '+hoja : '')+'</b></div>'+
      '</div>';
    html += '<div class="nota-tit">Vehículos</div><div class="nota-lista">'+R.renglones.map(function(r, i){
      var cs = R.conteos[i] || [], c = contados(i);
      return fila(c==null ? '—' : c, esc(I.nombreModelo(r, E.cat)),
        H.coloresHTML(cs.map(function(x){ return x.color_id }), cs)+(c!=null && c!==r.cantidad ? '<span class="nota-aviso">La hoja dice '+r.cantidad+'</span>' : ''), c!=null && c!==r.cantidad);
    }).join('')+'</div>';
    if(R.piezas.length){
      var mal = R.piezas.filter(function(p){ return p.revisada && (p.llegaron!==p.esperadas || p.danadas) });
      html += '<div class="nota-tit">Piezas</div>';
      if(!mal.length) html += '<p class="nota-obs">✓ Todas las piezas coinciden y ninguna viene dañada.</p>';
      else html += '<div class="nota-lista">'+mal.map(function(p){
        var et = [], rep = p.reparables||0, irr = (p.danadas||0) - rep;
        if(p.llegaron < p.esperadas) et.push('Faltan '+(p.esperadas - p.llegaron));
        if(p.llegaron > p.esperadas) et.push('Sobran '+(p.llegaron - p.esperadas));
        if(rep) et.push(rep+' reparable'+(rep===1 ? '' : 's'));
        if(irr) et.push(irr+' irreparable'+(irr===1 ? '' : 's'));
        // El número grande es cuántas tienen problema, no cuántas llegaron (5-dic-2026: los espejos salían con un 8 rojo y solo 2 venían mal)
        var n = Math.abs(p.esperadas - p.llegaron) + (p.danadas||0);
        return fila(n, esc(nombrePieza(p)), 'Llegaron '+p.llegaron+' de '+p.esperadas+' · <span class="nota-aviso">'+et.join(' · ')+'</span>', true);
      }).join('')+'</div>';
    } else {
      html += '<div class="nota-tit">Daños</div>'+(R.danos.length
        ? '<div class="nota-lista">'+R.danos.map(function(d){ var x = descDano(d); return fila(d.cantidad, esc(x.nombre), x.etq, true) }).join('')+'</div>'
        : '<p class="nota-obs">✓ No llegó nada dañado.</p>');
      if(R.sinLista.length) html += '<p class="nota-obs" style="margin-top:12px;color:var(--muted)">Las piezas se revisan cuando esté la lista de piezas de '+esc(R.sinLista.join(', '))+'.</p>';
    }
    html += '</div>';
    if(R.soloVer){
      html += '<div class="acciones"><button type="button" class="btn" data-ir-ficha="'+R.id+'">Volver al contenedor</button>'+
        (H.puedeEscribir() && R.c.estado==='revisado' ? '<button type="button" class="btn der" data-v="corregir">Corregir la revisión</button>' : '')+'</div>';
    } else {
      html += '<div class="acciones"><button type="button" class="btn" data-v="atras">Atrás</button>'+
        '<button type="button" class="btn prin der" data-v="guardar">'+(R.editando ? 'Guardar cambios' : 'Guardar revisión')+'</button></div>';
    }
    return html;
  }

  function guardar(){
    var m = R.editando ? H.pedirTexto({titulo: '¿Por qué corriges la revisión?', ayuda: 'Queda guardado junto con el cambio', etiqueta: 'Motivo', largo: true,
      boton: 'Guardar cambios', falta: 'Escribe el motivo del cambio.'}) : Promise.resolve(null);
    m.then(function(motivo){
      if(R.editando && motivo==null) return;
      var b = q('[data-v="guardar"]', E.raiz); if(b){ b.disabled = true; b.textContent = 'Guardando…'; }
      H.rpc('inv_revision_guardar', {p_id: R.id, p: {
        contados: R.renglones.map(function(r, i){ return {renglon_id: r.id, colores: R.conteos[i]} }),
        piezas: R.piezas.filter(function(p){ return p.revisada }).map(function(p){ return {pieza_id: p.pieza_id, color_id: p.color_id, esperadas: p.esperadas, llegaron: p.llegaron, danadas: p.danadas||0} }),
        defectos: defectosPiezas().concat(R.danos.map(function(d){
          return d.pieza_id!=null ? {pieza_id: d.pieza_id, color_id: null, defecto_id: idPiezaDanada(), gravedad: null, reparable: d.reparable, cantidad: d.cantidad}
            : {pieza_id: null, color_id: null, defecto_id: d.defecto_id, gravedad: d.gravedad, cantidad: d.cantidad} }))
      }, p_motivo: motivo}).then(function(){
        // Sin pantalla de "Listo" (pedido del usuario): un letrero y el punto naranja en Inventario
        if(H.actualizarCuenta) H.actualizarCuenta();
        var num = R.c.numero, id = R.id;
        H.avisar('Revisión del contenedor '+num+' guardada. Sus vehículos y piezas ya están en el inventario.');
        H.marcarNuevo('vehiculos'); H.marcarNuevo('piezas');
        R = null; if(!(H.cerrarVentana && H.cerrarVentana())) H.abrirFicha(id);
      }).catch(function(err){ R.error = H.mensaje(err); dibujar(); });
    });
  }

  document.addEventListener('click', function(e){
    if(!R || !E.raiz || !E.raiz.contains(e.target)) return;
    var b = e.target.closest('[data-v],[data-p],[data-d]'); if(!b) return;
    var i = +b.dataset.i; R.error = '';
    if(b.dataset.d){
      var dd = b.dataset.d;
      if(dd==='ninguno'){ R.danos = []; R.sinDanos = true; dibujar(); }
      else if(dd==='hay'){ R.sinDanos = false; dibujar(); }
      else if(dd==='quitar'){ R.danos.splice(i, 1); dibujar(); }
      else if(dd==='agregar') pedirDano().then(function(d){ if(d) meterDano(d); dibujar(); });
      else if(dd==='cambiar') pedirDano(R.danos[i]).then(function(d){ if(d){ R.danos.splice(i, 1); meterDano(d); } dibujar(); });
      return;
    }
    if(b.dataset.p){
      if(b.dataset.p==='si'){ var p = R.piezas[i]; R.piezas[i] = Object.assign({}, p, {llegaron: p.esperadas, danadas: 0, reparables: 0, revisada: true}); dibujar(); }
      else if(b.dataset.p==='falta') marcarFalta(i).then(function(){ dibujar() });
      else if(b.dataset.p==='danada') marcarDanada(i).then(function(){ dibujar() });
      return;
    }
    var a = b.dataset.v;
    if(a==='si'){ var r1 = R.renglones[i]; R.conteos[i] = [{color_id: r1.colores[0], contados: r1.cantidad}]; dibujar(); }
    else if(a==='no'){ contarColores(i).then(function(){ dibujar() }); }
    else if(a==='todos'){
      R.conteos = R.conteos.map(function(c, k){ var rk = R.renglones[k]; return c==null && unColor(rk) ? [{color_id: rk.colores[0], contados: rk.cantidad}] : c });
      dibujar();
    }
    else if(a==='todas'){ R.piezas = R.piezas.map(function(p){ return p.revisada ? p : Object.assign({}, p, {llegaron: p.esperadas, danadas: 0, reparables: 0, revisada: true}) }); dibujar(); }
    else if(a==='atras'){ R.paso = Math.max(1, R.paso-1); dibujar(); }
    else if(a==='sig'){
      if(R.paso===1 && R.conteos.some(function(c){ return c==null })){ R.error = 'Falta contar algunos vehículos.'; }
      else if(R.paso===2 && R.piezas.some(function(p){ return !p.revisada })){ R.error = 'Falta revisar algunas piezas.'; }
      else if(R.paso===2 && !R.piezas.length && !R.danos.length && !R.sinDanos){ R.error = 'Agrega los daños o marca "No hay daños".'; }
      else { if(R.paso===1) calcularPiezas(); R.paso++; }
      dibujar(); window.scrollTo({top: 0});
    }
    else if(a==='guardar') guardar();
    else if(a==='corregir'){ R.soloVer = false; R.paso = 1; dibujar(); }
  });
})();
