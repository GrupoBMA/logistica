/* Mapa de la bodega (26-nov-2026). Viene de la propuesta prototipos/bodega-mapa.html, que el usuario pidió como inicio de las bodegas.
   Desde el 1-dic-2026 es una sola hoja: la línea de producción (inventario-linea.js, con su panel y sus botones) ocupa la
   pantalla y las demás áreas van alrededor (ver alrededor()).
   Al picar un área, su pantalla de siempre se abre ENCIMA del mapa, en un panel con pestañas (no saca de la pantalla
   principal; ✕, el fondo, Esc o "atrás" regresan al mapa). Solo en pantallas de 900 px o más; en chicas, el menú normal.
   Las bodegas en computadora no tienen menú: el mapa es el menú (28-nov-2026). */
(function(){
  var H = window.InventarioApp._h, E = H.E, esc = H.esc, q = H.q;
  var NS = 'http://www.w3.org/2000/svg';
  var ANCHO_MIN = 900;
  function cabe(){ return window.innerWidth >= ANCHO_MIN }
  H.mapaCabe = cabe;

  // Área del mapa -> pantalla que abre
  var ZONAS = {
    recibir:      {nombre: 'Recibir', sub: 'contenedor', color: '#e0a92c', sec: 'recibir'},
    contenedores: {nombre: 'Contenedores por contar', color: '#4b63d6', sec: 'contenedores'},
    inventario:   {nombre: 'Inventario', color: '#26a889', sec: 'kits'},
    control:      {nombre: 'Control', color: '#3a6ea5', sec: 'vehiculos'},
    mostrador:    {nombre: 'Órdenes', color: '#e7698a', sec: 'ventas'},
    taller:       {nombre: 'Herrería', color: '#6c7a91', sec: 'taller'},
    plan:         {nombre: 'Plan de armado', color: '#2f4a3a', sec: 'plan'}
  };
  var CONT_COLORES = ['#4b63d6', '#e0793c', '#2a9d8f', '#7a5cc4', '#c4512f', '#3f9f5d'];

  function el(tag, attrs, padre){ var n = document.createElementNS(NS, tag); for(var k in attrs) n.setAttribute(k, attrs[k]); if(padre) padre.appendChild(n); return n; }
  function colorDe(id){ return (H.prod && H.prod.colorHex(id)) || '#b9bcc2' }

  // ---------------------------------------------------------------- Lugar del mapa y del panel en la página
  var M = {sobre: false, datos: null};   // sobre: las pantallas se abren encima del mapa
  function partes(){
    var inv = q('.inv', E.raiz); if(!inv) return null;
    var mapa = q('.inv-mapa', inv), panel = q('.inv-panel', inv), main = q('.inv-main', inv);
    if(!mapa){
      mapa = document.createElement('div'); mapa.className = 'inv-mapa'; inv.insertBefore(mapa, main);
      var velo = document.createElement('div'); velo.className = 'inv-velo'; inv.insertBefore(velo, main);
      velo.addEventListener('click', cerrarPanel);
      panel = document.createElement('div'); panel.className = 'inv-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Pantalla abierta sobre el mapa');
      panel.innerHTML = '<div class="mp-cab"><div class="mp-pest" role="tablist"></div><div class="mp-acc"></div><button type="button" class="mp-x" aria-label="Regresar al mapa">✕</button><div class="mp-res"></div></div>';
      inv.insertBefore(panel, main); panel.appendChild(main);
      q('.mp-x', panel).addEventListener('click', cerrarPanel);
      panel.addEventListener('click', function(e){
        var a = e.target.closest('[data-mp-acc]'); if(a){ accion(ACC[+a.dataset.mpAcc]); return; }
        var t = e.target.closest('[data-mp-sec]'); if(t) H.ir(t.dataset.mpSec);
      });
    }
    return {inv: inv, mapa: mapa, panel: panel, main: main};
  }

  // Al cambiar de pantalla: el mapa se queda abajo y la pantalla se abre encima, o todo vuelve a la normalidad
  H.alIr.push(function(id, antes){
    var p = partes(); if(!p) return;
    if(id==='mapa') M.sobre = cabe();
    // Vehículos es una pestaña aparte, a pantalla completa (5-dic-2026), no un panel encima del mapa
    var encima = M.sobre && id!=='mapa' && id!=='vehiculos' && cabe();
    p.inv.classList.toggle('en-mapa', id==='mapa');
    p.inv.classList.toggle('sobre-mapa', encima);
    p.inv.classList.toggle('con-mapa', id==='mapa' || encima);
    // El panel de cada pantalla puede tener su propio tamaño (Recibir contenedor, más chico)
    Array.prototype.slice.call(p.inv.classList).forEach(function(c){ if(c.indexOf('sec-')===0) p.inv.classList.remove(c) });
    p.inv.classList.add('sec-'+id);
    if(encima){
      pestanas(id);
      // "Atrás" del navegador regresa al mapa
      if(!(history.state && history.state.invPanel)) history.pushState(Object.assign({}, history.state, {invPanel: true}), '');
      p.panel.scrollTop = 0;
      setTimeout(function(){ var x = q('.mp-pest [aria-selected="true"]', p.panel) || q('.mp-x', p.panel); if(x) x.focus({preventScroll: true}); }, 30);
    }
    if(id!=='mapa' && !encima) M.sobre = false;
  });
  // Cierra la pantalla abierta encima del mapa (al guardar o revisar un contenedor). Dice si había una.
  H.cerrarVentana = function(){
    if(E.raiz && q('.inv.sobre-mapa', E.raiz)){ cerrarPanel(); return true; }
    if(cabe()){ H.ir('mapa'); return true; }   // computadora: siempre regresa al mapa principal
    return false;
  };
  function cerrarPanel(){
    if(history.state && history.state.invPanel) history.back();
    else H.ir('mapa');
  }
  window.addEventListener('popstate', function(){
    var p = E.raiz && q('.inv.sobre-mapa', E.raiz);
    if(p && !(history.state && history.state.invPanel)) H.ir('mapa');
  });
  document.addEventListener('keydown', function(e){
    if(e.key!=='Escape' || !E.raiz || !q('.inv.sobre-mapa', E.raiz)) return;
    if(document.documentElement.classList.contains('hoja-on')) return;        // primero se cierra la lista abierta
    var insp = document.getElementById('insp'); if(insp && insp.classList.contains('on')) return;
    cerrarPanel();
  });
  // Pestañas del módulo (Contenedores: Recibir · Lista; Órdenes: Nueva · Lista; Inventario: Vehículos · Piezas; Producción: Plan · Línea)
  function pestanas(id){
    var p = partes(), todas = H.secciones(), s = todas.filter(function(x){ return x.id===id })[0];
    // Plan de armado va solo, sin las pestañas de Línea y Herrería (pedido del usuario, 8-dic-2026)
    var hermanas = s && s.id!=='plan' ? todas.filter(function(x){ return x.grupo===s.grupo }) : [];
    q('.mp-pest', p.panel).innerHTML = hermanas.length > 1 ? hermanas.map(function(x){
      var n = x.id==='kits' ? H.totalKits : H.CUENTA[x.id];
      return '<button type="button" role="tab" aria-selected="'+(x.id===id)+'" data-mp-sec="'+x.id+'">'+esc(x.nombre)+(n ? ' <i>'+n+'</i>' : '')+'</button>';
    }).join('') : '<b class="mp-tit">'+esc(s ? s.nombre : '')+'</b>';
    resumen(id);
  }

  // El número de una pestaña cuando la pantalla termina de leer (Kits de armado: el total)
  H.ponerCuentaPestana = function(id, n){
    var p = partes(), b = p && q('.mp-pest [data-mp-sec="'+id+'"]', p.panel); if(!b) return;
    var i = q('i', b); if(!n){ if(i) i.remove(); return; }
    if(!i){ i = document.createElement('i'); b.appendChild(document.createTextNode(' ')); b.appendChild(i); }
    i.textContent = n;
  };

  // ---------------------------------------------------------------- Dibujo
  H.DIBUJAR.mapa = function(main){
    main.innerHTML = '';
    var p = partes(); if(!p) return;
    if(!q('svg', p.mapa)) p.mapa.innerHTML = '<p class="inv-cargando">Cargando…</p>';
    medir();
    Promise.all([
      H.rpc('inv_contenedores', {p_bodega: E.verBodega}),
      H.rpc('inv_inventario', {p_bodega: E.verBodega}),
      H.rpc('inv_produccion', {p_bodega: E.verBodega}),
      H.rpc('inv_ventas', {p_bodega: E.verBodega}),
      H.rpc('inv_plan', {p_bodega: E.verBodega, p_semana: null}),
      H.rpc('inv_taller', {p_bodega: E.verBodega})
    ]).then(function(r){
      if(E.seccion!=='mapa') return;
      M.datos = {cont: r[0].filter(function(c){ return c.estado==='recibido' }), inv: r[1], prod: r[2], ventas: r[3], plan: r[4], taller: r[5]};
      H.totalKits = (r[1].kits||[]).reduce(function(s, x){ return s + (+x.cantidad||0) }, 0);
      dibujar(p.mapa);
    }).catch(function(err){ p.mapa.innerHTML = '<p class="inv-error">'+esc(H.mensaje(err))+'</p>' });
  };
  function medir(){
    var p = partes(); if(!p || !p.inv.classList.contains('con-mapa')) return;
    var top = p.mapa.getBoundingClientRect().top;
    p.mapa.style.height = Math.max(420, window.innerHeight - Math.max(top, 0) - 16) + 'px';
  }
  var tRedibujo = null;
  window.addEventListener('resize', function(){
    if(!E.raiz) return; medir();
    clearTimeout(tRedibujo);
    tRedibujo = setTimeout(function(){ var p = partes(); if(p && E.seccion==='mapa' && M.datos && q('.mp-todo', p.mapa)) dibujar(p.mapa); }, 250);
    // Si la ventana se achica con una pantalla encima del mapa, se queda la pantalla sola
    if(q('.inv.sobre-mapa', E.raiz) && !cabe()){ var p = partes(); p.inv.classList.remove('sobre-mapa', 'con-mapa'); M.sobre = false; }
    // Sin menú (bodegas en computadora) la única forma de moverse es el mapa: al agrandar la ventana se regresa a él
    var tenia = !!q('.inv.sin-menu', E.raiz); H.dibujarMenu();
    if(!tenia && H.sinMenu() && E.seccion!=='mapa' && !M.sobre) H.ir('mapa');
  });



  // Toda la bodega en una sola hoja (1-dic-2026, pedido del usuario: "propuesta 1"): la línea de producción ocupa la pantalla
  // y lo demás va alrededor, aparte de la banda. A la izquierda los materiales (tapete de Recibir en la puerta, Contenedores
  // por contar e Inventario); arriba, colgado en el muro, el pizarrón del plan y abajo de él el escritorio de Órdenes (de ahí
  // pasan a Armado); arriba a la derecha Herrería, que le manda las cajas a Montaje. Al picar algo se abre a la derecha.
  // Antes (26 al 30-nov) era una franja de áreas arriba y la línea abajo, cada una en su dibujo.
  function dibujar(caja){
    var d = M.datos;
    caja.innerHTML = '<div class="mp-bodega mp-todo"><div class="linea-caja mp-linea"></div></div>';
    if(H.linea) H.linea.dibujar(q('.mp-linea', caja), d.prod, {mapa: function(api){ alrededor(api, d) }});
  }
  function alrededor(api, d){
    var F = api.fondo, T = api.encima, svg = api.svg, escribe = H.puedeEscribir(), pd = pendientes(d);
    // Lo de arriba sube DT y lo de abajo baja hasta B para llenar la pantalla a lo alto (1-dic-2026)
    // Desde el 1-dic-2026 la banda de arriba va pegada al muro: lo de arriba baja 16 (el muro queda en -49)
    var DT = -16, B = api.B || 46, arriba = 'translate(0 '+(-DT)+')';
    var defs = svg.querySelector('defs');
    defs.insertAdjacentHTML('beforeend', '<filter id="mpSombraC" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy=".25" stdDeviation=".25" flood-color="#000" flood-opacity=".28"/></filter>');
    var zona = function(id, padre, x, y, w, h, color, punteada){
      var g = el('g', {class: 'mp-zona', 'data-zona': id, tabindex: 0, role: 'button', 'aria-label': ZONAS[id] ? ZONAS[id].nombre : id}, padre);
      if(color){
        el('rect', {class: 'fondo', x: x, y: y, width: w, height: h, rx: 2.2, fill: color, 'fill-opacity': .12}, g);
        el('rect', {class: 'orilla', x: x, y: y, width: w, height: h, rx: 2.2, fill: 'none', stroke: color, 'stroke-opacity': .5, 'stroke-width': .3}, g);   // sin punteado (pedido del usuario, 1-dic-2026)
      }
      return g;
    };
    var flecha = function(dd, color, fin, padre){
      el('path', {d: dd, fill: 'none', stroke: color, 'stroke-width': .35, 'stroke-dasharray': '.9 .9', 'stroke-linecap': 'round'}, padre || F);
      el('path', {d: 'M -1 -.9 L 0 0 L -1 .9', transform: 'translate('+fin[0]+' '+fin[1]+') rotate('+fin[2]+')', fill: 'none', stroke: color, 'stroke-width': .35, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, padre || F);
    };

    // Muros con las dos puertas (entrada de contenedores y salida), y el camión afuera
    var muro = el('g', {}, F);
    F.insertBefore(muro, F.firstChild);
    el('rect', {x: -80, y: -65 - DT, width: 320, height: 128 + DT + B - 46, rx: 2, fill: 'var(--surface)', stroke: 'var(--muted)', 'stroke-width': 1.3}, muro);
    [[-52 - DT, 26], [B - 6, 12]].forEach(function(pu){
      el('rect', {x: -81, y: pu[0], width: 2, height: pu[1], fill: 'var(--raised)'}, muro);
      for(var yy = pu[0] + 1; yy < pu[0] + pu[1]; yy += 1.6) el('line', {x1: -81, x2: -79, y1: yy, y2: yy, stroke: 'var(--muted)', 'stroke-width': .2}, muro);
    });
    var cam = zona('recibir', F, 0, 0, 0, 0); cam.setAttribute('transform', 'translate(0 '+(-DT - 18)+')');
    if(!escribe) cam.removeAttribute('role');
    el('rect', {x: -89.5, y: -33, width: 5.4, height: 15, rx: .5, fill: '#c4512f', filter: 'url(#mpSombraC)'}, cam);
    for(var cy = -31.8; cy < -18.5; cy += 1.3) el('line', {x1: -89.1, x2: -84.5, y1: cy, y2: cy, stroke: '#000', 'stroke-opacity': .13, 'stroke-width': .22}, cam);
    el('rect', {x: -89.1, y: -17.4, width: 4.6, height: 4.6, rx: 1.1, fill: '#e8e6df', filter: 'url(#mpSombraC)'}, cam);
    el('rect', {x: -88.6, y: -14.4, width: 3.6, height: 1.1, rx: .4, fill: '#9cc3e6'}, cam);

    // Recibir: un tapete en la entrada; al picarlo se abre directo Recibir contenedor
    if(escribe){
      var gr = zona('recibir', F, 0, 0, 0, 0); gr.setAttribute('transform', 'translate(0 '+(-DT - 18)+')');
      el('rect', {x: -78.6, y: -32.5, width: 6.4, height: 23, rx: 1, fill: '#f5d27a', stroke: '#e0a92c', 'stroke-width': .4, filter: 'url(#mpSombraC)'}, gr);
      el('text', {class: 'mp-tapete', x: -75.4, y: -21, transform: 'rotate(-90 -75.4 -21)'}, gr).textContent = 'Recibir';
    }

    // Arriba, de izquierda a derecha (como el dibujo del usuario, 1-dic-2026): Contenedores por contar, Inventario (solo
    // piezas), el tablón de Órdenes y el pizarrón del Plan de armado colgados en el muro, y abajo de ellos el escritorio
    // con la computadora de Control (el inventario de vehículos). La línea va abajo de todo esto, a lo ancho.
    var gc = zona('contenedores', F, -66, -52, 42, 25, '#4b63d6'); gc.setAttribute('transform', arriba);
    d.cont.slice(0, 3).forEach(function(c, i){
      var px = -63.5, py = -50 + i*7.4, g = el('g', {filter: 'url(#mpSombraC)'}, gc);
      el('rect', {x: px, y: py, width: 37, height: 6.2, rx: .5, fill: CONT_COLORES[i % CONT_COLORES.length]}, g);
      for(var lx = px + 1.2; lx < px + 36.5; lx += 1.3) el('line', {x1: lx, x2: lx, y1: py+.4, y2: py+5.8, stroke: '#000', 'stroke-opacity': .12, 'stroke-width': .22}, g);
      el('rect', {x: px+10.5, y: py+1.6, width: 16, height: 3, rx: 1.5, fill: 'rgba(0,0,0,.35)'}, g);
      el('text', {class: 'mp-num', x: px+18.5, y: py+3.15}, g).textContent = String(c.numero).slice(0, 14);
    });
    if(d.cont.length > 3) el('text', {class: 'mp-chico', x: -25.5, y: -28, 'text-anchor': 'end'}, gc).textContent = '+'+(d.cont.length - 3)+' más';
    if(!d.cont.length) el('text', {class: 'mp-chico', x: -45, y: -37, 'text-anchor': 'middle'}, gc).textContent = 'Nada por contar';
    api.letrero(el('g', {class: 'mp-zona', 'data-zona': 'contenedores', transform: arriba}, T), -64.8, -54, 'Contenedores', d.cont.length, pd.contenedores > 0);

    // Inventario: kits de armado y piezas (8-dic-2026; los vehículos están en Control); anaqueles con cajas
    var gi = zona('inventario', F, -18, -52, 36, 25, '#26a889'); gi.setAttribute('transform', arriba);
    var tonos = ['#c9a36b', '#b98d55', '#d6b47e'];
    [-49.6, -42.4, -35.2].forEach(function(ry, r){
      el('rect', {x: -15.5, y: ry, width: 31, height: 5.4, rx: .6, class: 'mp-anaquel'}, gi);
      for(var k = 0; k < 7; k++) el('rect', {x: -14.9 + k*4.3, y: ry+.7, width: 3.5, height: 4, rx: .3, fill: tonos[(k+r) % 3], filter: 'url(#mpSombraC)'}, gi);
    });
    var mal = (d.inv.piezas||[]).filter(function(x){ return +x.danadas > 0 }).length + (d.inv.faltantes||[]).length;
    api.letrero(el('g', {class: 'mp-zona', 'data-zona': 'inventario', transform: arriba}, T), -16.8, -54, 'Inventario', (d.inv.kits||[]).reduce(function(s2, x){ return s2 + (+x.cantidad||0) }, 0));
    if(mal) el('circle', {class: 'mp-respira', cx: 16, cy: -50 - DT, r: .9, fill: 'var(--neg)'}, T);

    // Tablón de Órdenes, colgado junto al pizarrón: dos columnas de hojas, las que ya pueden pasar a Armado y las que
    // esperan piezas (pedido del usuario, 1-dic-2026; antes era un escritorio con charolas)
    var c = {}; d.ventas.forEach(function(u){ c[u.estado_venta] = (c[u.estado_venta]||0) + 1 });
    var go = zona('mostrador', T, 0, 0, 0, 0); go.setAttribute('transform', arriba);
    el('rect', {x: 30, y: -65.6, width: 1.2, height: 2, fill: 'var(--muted)'}, go); el('rect', {x: 66, y: -65.6, width: 1.2, height: 2, fill: 'var(--muted)'}, go);
    el('rect', {x: 24, y: -64, width: 50, height: 19, rx: 1, fill: '#d9b07a', stroke: '#a5835a', 'stroke-width': .9, filter: 'url(#mpSombraC)'}, go);
    el('text', {class: 'mp-tablon', x: 27, y: -60.2}, go).textContent = 'Órdenes';
    [[27, c.por_armar||0, '#e7698a', 'Por armar'], [51, c.esperando||0, '#e0a92c', 'Esperan piezas']].forEach(function(ch){
      var x = ch[0], n = ch[1], g = el('g', {}, go);
      for(var k = 0; k < Math.min(n, 4); k++){
        var hx = x + (k % 2) * 6.5, hy = -58 + Math.floor(k / 2) * 6.2;
        el('rect', {x: hx, y: hy, width: 5.6, height: 5.4, rx: .3, fill: '#fff', stroke: '#d1d1d1', 'stroke-width': .15, transform: 'rotate('+((k % 2) ? 3 : -3)+' '+(hx+2.8)+' '+(hy+2.7)+')'}, g);
        el('rect', {x: hx+1, y: hy+1.1, width: 3.6, height: .7, fill: ch[2]}, g);
        el('circle', {cx: hx+2.8, cy: hy+.4, r: .5, fill: ch[2]}, g);
      }
      el('title', {}, g).textContent = ch[3]+': '+n;
      el('text', {class: 'mp-tablon chico', x: x, y: -46.3}, g).textContent = ch[3];
      el('rect', {x: x + 14.4, y: -61.8, width: 4.6, height: 3.4, rx: 1.7, class: n ? 'ln-pill' : 'ln-pill cero'}, g);
      el('text', {class: 'ln-cuenta', x: x + 16.7, y: -60.1}, g).textContent = n;
    });
    if(pd.mostrador > 0){
      var al = el('g', {class: 'mp-salta'}, el('g', {transform: 'translate(74 -64)'}, go));
      el('circle', {r: 2.7, fill: '#f2b53a', stroke: '#fff', 'stroke-width': .4}, al);
      el('text', {class: 'mp-excl', y: 1.28, style: 'font-size:3.8px'}, al).textContent = '!';
    }

    // Pizarrón del Plan de armado (diario desde el 1-dic-2026), colgado en el muro: título y avance de hoy; abre el plan
    var pl = (d.plan && d.plan.items) || [], hechos = pl.filter(function(x){ return x.armado }).length;
    var gp = zona('plan', T, 0, 0, 0, 0); gp.setAttribute('transform', arriba);
    el('rect', {x: 86, y: -65.6, width: 1.2, height: 2, fill: 'var(--muted)'}, gp); el('rect', {x: 122, y: -65.6, width: 1.2, height: 2, fill: 'var(--muted)'}, gp);
    el('rect', {x: 80, y: -64, width: 50, height: 13, rx: 1, fill: '#2f4a3a', stroke: '#a5835a', 'stroke-width': .9, filter: 'url(#mpSombraC)'}, gp);
    el('text', {class: 'mp-piz', x: 83, y: -58.6}, gp).textContent = 'Plan de armado';
    el('text', {class: 'mp-piz chico', x: 127, y: -58.6, 'text-anchor': 'end'}, gp).textContent = pl.length ? 'Hoy '+hechos+' de '+pl.length : 'Hoy';
    el('rect', {x: 83, y: -56, width: 44, height: 1.5, rx: .75, fill: '#e9f1ea', 'fill-opacity': .22}, gp);
    if(pl.length) el('rect', {x: 83, y: -56, width: Math.max(1.5, 44 * hechos / pl.length), height: 1.5, rx: .75, fill: '#9fe0b4'}, gp);

    // Escritorio con la computadora de Control: los vehículos de la bodega (los que ya entraron a la línea)
    var esperaV = (d.prod||[]).length;
    var gk = zona('control', F, 0, 0, 0, 0); gk.setAttribute('transform', arriba);
    el('rect', {x: 84, y: -40, width: 42, height: 12, rx: 1.2, fill: '#c9a36b', stroke: '#a48557', 'stroke-width': .4, filter: 'url(#mpSombraC)'}, gk);
    el('rect', {x: 97, y: -39.2, width: 16, height: 9.6, rx: .9, fill: '#2b2f36', stroke: '#55595f', 'stroke-width': .35}, gk);
    el('rect', {x: 98.2, y: -38.1, width: 13.6, height: 7.2, rx: .5, fill: '#3a6ea5'}, gk);
    el('text', {class: 'mp-pantalla', x: 105, y: -34.4}, gk).textContent = esperaV;
    el('rect', {x: 101, y: -30.2, width: 8, height: 1.4, rx: .4, fill: '#55595f'}, gk);
    el('rect', {x: 88, y: -35, width: 6.5, height: 3.6, rx: .5, fill: '#e8e6df'}, gk);
    api.letrero(el('g', {class: 'mp-zona', 'data-zona': 'control', transform: arriba}, T), 85.2, -41.6, 'Control', esperaV);

    // Herrería como su propia mini línea (1-dic-2026, pedido del usuario): horizontal, dentro de la U arriba a la derecha:
    // H → F → P → ✓ (Para montar), con sus conjuntos como cajitas de su color, y la banda baja hasta Montaje (que va
    // después de Detallado y pintura), donde el conjunto se junta con su vehículo. Todo abre la pantalla de Herrería.
    var COL_T = {herreria: '#6c7a91', forrado: '#9a6ee0', pintura: '#e7698a', listo: '#3f9f5d'};
    var PASOS_T = [['herreria', 'H', 'Herrería'], ['forrado', 'F', 'Forrado'], ['pintura', 'P', 'Pintura'], ['listo', '✓', 'Para montar']];
    var mo = api.montaje || {x: 148, y: 70}, mc = mo.caja || {x: mo.x - 20, y: mo.y - 18, w: 40, h: 18};
    // La banda baja pegada a la orilla derecha de Montaje, para no pasar encima de su conteo (2-dic-2026)
    // De izquierda a derecha H → F → P → ✓, cada paso con su ícono y su letra (5-dic-2026, pedido del usuario);
    // la banda sale después de Para montar, da vuelta abajo de los pasos y baja a Montaje.
    var hy = 19, xBaja = mc.x + mc.w - 3.5, xs = [128, 143, 158, 173], yVuelta = hy + 13;
    var marco = zona('taller', F, 100, 5, 79, hy + 13, '#6c7a91', true);
    marco.querySelector('.fondo').setAttribute('fill-opacity', .05);
    var VUELTA = ' H 177.5 V '+yVuelta+' H '+xBaja+' V ';
    var BANDA_T = 'M '+(xs[0] - 7)+' '+hy+VUELTA+(mc.y - .5);
    el('path', {d: BANDA_T, fill: 'none', stroke: '#1d4049', 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'stroke-opacity': .85}, F);
    el('path', {d: BANDA_T, class: 'ln-flujo'}, F);
    var porPaso = {}; d.taller.forEach(function(t){ (porPaso[t.etapa] = porPaso[t.etapa] || []).push(t) });
    PASOS_T.forEach(function(ps, k){
      var x = xs[k], ts = porPaso[ps[0]] || [], col = COL_T[ps[0]];
      var g = zona('taller', F, 0, 0, 0, 0);
      el('title', {}, g).textContent = ps[2]+': '+ts.length;
      el('rect', {x: x - 5.6, y: hy - 3.6, width: 11.2, height: 7.2, rx: 1.2, fill: 'var(--surface)', stroke: col, 'stroke-width': .5, filter: 'url(#mpSombraC)'}, g);
      var ic = el('svg', {x: x - 4.8, y: hy - 2.4, width: 4.8, height: 4.8, viewBox: '0 0 24 24', fill: 'none', stroke: col, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, g);
      ic.innerHTML = (H.ICO_TALLER && H.ICO_TALLER[ps[0]]) || '';
      el('text', {class: 'mp-paso-t', x: x + 2.6, y: hy + .1, fill: col}, g).textContent = ps[1];
      ts.slice(0, 3).forEach(function(t, m){
        el('rect', {x: x - 4.2 + m*2.9, y: hy + 5, width: 2.4, height: 2.4, rx: .4, fill: col, filter: 'url(#mpSombraC)'}, g);
      });
      if(ts.length > 3) el('text', {class: 'mp-chico', x: x + 5, y: hy + 7.1}, g).textContent = '+'+(ts.length - 3);
    });
    api.letrero(el('g', {class: 'mp-zona', 'data-zona': 'taller'}, T), 102, 11.2, 'Herrería', d.taller.length, pd.taller > 0);
    // Si un conjunto ya está listo y su vehículo lo espera en Montaje, se ve la caja bajar por la mini línea hasta Montaje
    var CAMINO = 'M '+xs[3]+' '+hy+VUELTA+(mc.y - 1);
    var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    (porPaso.listo || []).filter(function(t){ return t.vehiculo && t.vehiculo.etapa==='montaje' }).slice(0, 3).forEach(function(t, k){
      var caja2 = el('g', {}, T);
      el('rect', {x: -1.8, y: -1.8, width: 3.6, height: 3.6, rx: .5, fill: '#3f9f5d', stroke: '#fff', 'stroke-width': .3, filter: 'url(#mpSombraC)'}, caja2);
      if(quieto) caja2.setAttribute('transform', 'translate('+xBaja+' '+(mc.y - 3)+')');
      else el('animateMotion', {dur: '2.8s', begin: (k*0.9)+'s', repeatCount: 'indefinite', path: CAMINO}, caja2);
    });

    // Al picar: se abre a la derecha. El pizarrón abre el Plan de armado; el tapete y el camión, Recibir contenedor
    svg.addEventListener('click', function(e){ var z = e.target.closest('.mp-zona'); if(z) abrirZona(z.dataset.zona); });
    svg.addEventListener('keydown', function(e){
      if(e.key!=='Enter' && e.key!==' ') return;
      var z = e.target.closest && e.target.closest('.mp-zona'); if(z){ e.preventDefault(); abrirZona(z.dataset.zona); }
    });
  }
  function abrirZona(id){
    var sec = ZONAS[id].sec;
    if(sec==='recibir' && !H.puedeEscribir()) sec = 'contenedores';
    // Órdenes abre primero Nueva orden (pedido del usuario, 30-nov-2026)
    if(sec==='ventas' && H.puedeEscribir()) sec = 'venta';
    H.ir(sec);
  }

  // ---------------------------------------------------------------- Resumen del área en el panel (1-dic-2026, pedido del usuario)
  // El 30-nov el área abría una tarjeta flotante con renglones y botones; al usuario le gustó más el panel lateral.
  // Mezcla: el panel se abre directo en su pantalla y arriba lleva QUÉ HAY como casillas chicas (color, número y nombre;
  // picar una abre esa lista) y la acción principal como un solo botón junto a las pestañas.
  var COL_T = {herreria: '#6c7a91', forrado: '#9a6ee0', pintura: '#e7698a', listo: '#3f9f5d'};
  function pendientes(d){
    var porId = {}, ventas = d.ventas;
    var por = ventas.filter(function(u){ return u.estado_venta==='por_armar' }).length;
    var espera = (d.taller||[]).filter(function(t){ return t.vehiculo && t.vehiculo.etapa==='montaje' && t.etapa!=='listo' }).length;
    return {contenedores: d.cont.length, mostrador: por, taller: espera};
  }
  function infoZona(id){
    var d = M.datos, esc2 = esc, escribe = H.puedeEscribir(), filas = [], acc = [], sub = '';
    var fila = function(nombre, n, color, sec, verde){ filas.push({nombre: nombre, n: n, color: color, sec: sec, verde: verde}) };
    if(id==='recibir'){
      sub = 'Cuando llega un contenedor';
      if(escribe) acc.push({txt: 'Recibir contenedor', sec: 'recibir'});
    } else if(id==='contenedores'){
      var n = d.cont.length; sub = n ? (n===1 ? '1 contenedor por revisar' : n+' contenedores por revisar') : 'No hay nada por revisar';
      d.cont.slice(0, 4).forEach(function(c){ filas.push({nombre: 'Contenedor '+c.numero, n: (+c.vehiculos||'')+'', color: '#4b63d6', revisar: c.id}) });
      if(escribe && n===1) acc.push({txt: 'Revisar contenedor '+d.cont[0].numero, revisar: d.cont[0].id});
      acc.push({txt: n > 1 && escribe ? 'Revisar contenedores ('+n+')' : 'Lista de contenedores', sec: 'contenedores', sec2: n > 1});
    } else if(id==='inventario'){
      // Sin casillas arriba (9-dic-2026, pedido del usuario): el total de kits va junto a su pestaña
      sub = 'Kits de armado y piezas de la bodega';
      acc.push({txt: 'Ver kits de armado', sec: 'kits'});
    } else if(id==='control'){
      // Control (1-dic-2026): el inventario de vehículos
      sub = 'Los vehículos de la bodega';
      fila('En la línea', (d.prod||[]).length, '#3a6ea5', 'vehiculos');
      acc.push({txt: 'Ver vehículos', sec: 'vehiculos'});
    } else if(id==='mostrador'){
      // Órdenes, no vehículos, como en la Lista de órdenes (5-dic-2026: arriba decía 6 y la lista 5); cada orden en su estado más urgente
      var c = {}, est = {}, rango = {faltantes: 1, no_paso: 2, por_armar: 3, esperando: 4, produccion: 5, lista: 6};
      d.ventas.forEach(function(u){ var e = u.estado_venta; if(!est[u.id] || rango[e] < rango[est[u.id]]) est[u.id] = e; });
      Object.keys(est).forEach(function(k){ var e = est[k]==='faltantes' || est[k]==='no_paso' ? 'atender' : est[k]; c[e] = (c[e]||0) + 1 });
      if(c.atender) fila('Necesitan atención', c.atender, '#e5533d', 'ventas');
      var porArmarV = d.ventas.filter(function(u){ return u.estado_venta==='por_armar' }).length;
      sub = 'Órdenes';
      fila('Por meter a producción', c.por_armar||0, '#e0793c', 'ventas');
      fila('Esperando piezas', c.esperando||0, '#7a5cc4', 'ventas');
      fila('En producción', c.produccion||0, '#4b63d6', 'ventas');
      fila('Listos para enviar', c.lista||0, '#3f9f5d', 'ventas', true);
      if(escribe) acc.push({txt: 'Nueva orden', sec: 'venta'});
      if(escribe && porArmarV) acc.push({txt: 'Meter a producción ('+porArmarV+')', entrar: true, sec2: true});
      else acc.push({txt: 'Lista de órdenes', sec: 'ventas', sec2: true});
    } else if(id==='taller'){
      var t = d.taller || [], k = {};
      t.forEach(function(x){ k[x.etapa] = (k[x.etapa]||0) + 1 });
      var pend = pendientes(d).taller;
      sub = t.length ? (t.length===1 ? '1 conjunto en trabajo' : t.length+' conjuntos en trabajo') : 'Sin trabajos';
      if(pend) sub += ' · '+(pend===1 ? '1 vehículo ya lo espera' : pend+' vehículos ya los esperan');
      fila('Herrería', k.herreria||0, COL_T.herreria, 'taller'); fila('Forrado', k.forrado||0, COL_T.forrado, 'taller');
      fila('Pintura', k.pintura||0, COL_T.pintura, 'taller'); fila('Listos para montar', k.listo||0, COL_T.listo, 'taller', true);
      acc.push({txt: 'Abrir el taller', sec: 'taller'});
      if(escribe) acc.push({txt: 'Hacer para existencia', sec: 'taller', nuevo: true, sec2: true});
    }
    return {titulo: ZONAS[id].nombre==='Recibir' ? 'Recibir contenedor' : ZONAS[id].nombre, sub: sub, filas: filas, acc: acc};
  }
  var ZONA_DE = {recibir: 'contenedores', contenedores: 'contenedores', vehiculos: 'control', kits: 'inventario', piezas: 'inventario', venta: 'mostrador', ventas: 'mostrador', taller: 'taller'};
  var ACC = [];
  function resumen(sec){
    var p = partes(), res = q('.mp-res', p.panel), ac = q('.mp-acc', p.panel);
    var zona = ZONA_DE[sec], z = zona && M.datos ? infoZona(zona) : null;
    ACC = [];
    // Acción principal: solo lo que ni las pestañas ni la pantalla hacen (meter a producción, revisar el contenedor)
    var prin = z ? z.acc.filter(function(a){ return a.entrar || a.revisar })[0] : null;
    if(prin){ ACC.push(prin); ac.innerHTML = '<button type="button" class="btn prin" data-mp-acc="0">'+esc(prin.txt)+'</button>'; }
    else ac.innerHTML = '';
    var filas = z && sec!=='recibir' ? z.filas : [];
    res.innerHTML = filas.map(function(f){
      var i = ACC.push(f) - 1, cero = !+f.n;
      return '<button type="button" class="mp-cas'+(cero ? ' cero' : '')+'" data-mp-acc="'+i+'"><b>'+esc(String(f.n))+'</b>'+
        '<span><i style="background:'+f.color+'"></i>'+esc(f.nombre)+'</span></button>';
    }).join('');
    res.hidden = !filas.length;
  }
  function accion(a){
    if(!a) return;
    if(a.revisar){ H.revisarAlAbrir = a.revisar; H.ir('contenedores'); return; }
    if(a.entrar){ if(H.prod) H.prod.entrar(null, function(){ H.ir('mapa') }); return; }
    if(a.nuevo) H.tallerNuevo = true;
    if(a.sec) H.ir(a.sec);
  }
  function motocarro(x, y, color, padre, giro){
    var g = el('g', {filter: 'url(#mpSombraC)', transform: 'translate('+x+' '+y+') rotate('+(giro||0)+')'}, padre);
    el('rect', {x: -2.5, y: -1.2, width: 5, height: 2.4, rx: .5, fill: '#3a3a3d'}, g);
    el('rect', {x: -2.4, y: -1.15, width: 2.9, height: 2.3, rx: .35, fill: color, stroke: 'rgba(0,0,0,.18)', 'stroke-width': .12}, g);
    // Sin cabina (pedido del usuario, 28-nov-2026): se quitó la cabina con su parabrisas; queda el chasis al frente
    return g;
  }
})();
