/* Mapa de la bodega (26-nov-2026). Viene de la propuesta prototipos/bodega-mapa.html, que el usuario pidió como inicio de las bodegas.
   Arriba, en una franja más chica, la bodega vista desde arriba (solo SVG): afuera el camión en la puerta del andén
   (Recibir contenedor), adentro los contenedores por contar, el inventario y el mostrador (órdenes), con datos reales y su conteo.
   Abajo, grande, la línea de producción TAL CUAL es en Producción (inventario-linea.js, con su panel y sus botones).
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
    inventario:   {nombre: 'Inventario', color: '#26a889', sec: 'vehiculos'},
    mostrador:    {nombre: 'Órdenes', color: '#e7698a', sec: 'ventas'},
    taller:       {nombre: 'Taller', sub: 'aditamentos', color: '#6c7a91', sec: 'taller'}
  };
  // Franja de arriba (más chica); abajo va la línea de producción completa
  var CAJAS = {
    recibir: {x: 11, y: 3, w: 20, h: 32}, contenedores: {x: 33, y: 3, w: 50, h: 32},
    inventario: {x: 85, y: 3, w: 64, h: 32}, mostrador: {x: 151, y: 3, w: 45, h: 32}, taller: {x: 198, y: 3, w: 30, h: 32}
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
      panel.innerHTML = '<div class="mp-cab"><div class="mp-pest" role="tablist"></div><button type="button" class="mp-x" aria-label="Regresar al mapa">✕</button></div>';
      inv.insertBefore(panel, main); panel.appendChild(main);
      q('.mp-x', panel).addEventListener('click', cerrarPanel);
      panel.addEventListener('click', function(e){ var t = e.target.closest('[data-mp-sec]'); if(t) H.ir(t.dataset.mpSec); });
    }
    return {inv: inv, mapa: mapa, panel: panel, main: main};
  }

  // Al cambiar de pantalla: el mapa se queda abajo y la pantalla se abre encima, o todo vuelve a la normalidad
  H.alIr.push(function(id, antes){
    if(id!=='mapa') cerrarTarjeta();
    var p = partes(); if(!p) return;
    if(id==='mapa') M.sobre = cabe();
    var encima = M.sobre && id!=='mapa' && cabe();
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
    var hermanas = s ? todas.filter(function(x){ return x.grupo===s.grupo }) : [];
    q('.mp-pest', p.panel).innerHTML = hermanas.length > 1 ? hermanas.map(function(x){
      var n = H.CUENTA[x.id];
      return '<button type="button" role="tab" aria-selected="'+(x.id===id)+'" data-mp-sec="'+x.id+'">'+esc(x.nombre)+(n ? ' <i>'+n+'</i>' : '')+'</button>';
    }).join('') : '<b class="mp-tit">'+esc(s ? s.nombre : '')+'</b>';
  }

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
      dibujar(p.mapa);
      if(ABIERTA){ var a = ABIERTA; ABIERTA = null; tarjeta(a); }
    }).catch(function(err){ p.mapa.innerHTML = '<p class="inv-error">'+esc(H.mensaje(err))+'</p>' });
  };
  function medir(){
    var p = partes(); if(!p || !p.inv.classList.contains('con-mapa')) return;
    var top = p.mapa.getBoundingClientRect().top;
    p.mapa.style.height = Math.max(420, window.innerHeight - Math.max(top, 0) - 16) + 'px';
  }
  window.addEventListener('resize', function(){
    if(!E.raiz) return; medir();
    // Si la ventana se achica con una pantalla encima del mapa, se queda la pantalla sola
    if(q('.inv.sobre-mapa', E.raiz) && !cabe()){ var p = partes(); p.inv.classList.remove('sobre-mapa', 'con-mapa'); M.sobre = false; }
    // Sin menú (bodegas en computadora) la única forma de moverse es el mapa: al agrandar la ventana se regresa a él
    var tenia = !!q('.inv.sin-menu', E.raiz); H.dibujarMenu();
    if(!tenia && H.sinMenu() && E.seccion!=='mapa' && !M.sobre) H.ir('mapa');
  });

  function conteos(d){
    var espera = (d.inv.espera||[]).reduce(function(s, x){ return s + (+x.cantidad||0) }, 0);
    var piezasMal = (d.inv.piezas||[]).filter(function(x){ return +x.danadas > 0 || +x.disponibles < 0 }).length + (d.inv.faltantes||[]).length;
    var porId = {};
    d.ventas.forEach(function(u){ (porId[u.id] = porId[u.id] || []).push(u) });
    var ventas = Object.keys(porId).filter(function(k){ return porId[k].some(function(u){ return u.estado_venta!=='lista' }) }).length;
    var porArmar = d.ventas.filter(function(u){ return u.estado_venta==='por_armar' }).length;
    return {recibir: {n: null}, contenedores: {n: d.cont.length}, inventario: {n: espera, alerta: piezasMal},
      mostrador: {n: ventas, alerta: porArmar},
      // Taller: los conjuntos en trabajo; punto rojo si un vehículo ya lo espera en Montaje y su conjunto no está listo
      taller: {n: d.taller.length, alerta: d.taller.filter(function(t){ return t.vehiculo && t.vehiculo.etapa==='montaje' && t.etapa!=='listo' }).length}};
  }

  function dibujar(caja){
    var d = M.datos, k = conteos(d);
    // Una sola bodega (los muros son el borde de .mp-bodega): arriba las áreas, abajo la línea (pedido del usuario, 26-nov-2026)
    caja.innerHTML = '<div class="mp-bodega"><div class="mp-arriba"><span class="mp-puerta" aria-hidden="true"></span></div><div class="linea-caja mp-linea"></div></div>';
    var svg = el('svg', {viewBox: '10 2 219 34', preserveAspectRatio: 'xMidYMid meet', class: 'mapa-svg', role: 'img', 'aria-label': 'Mapa de la bodega'}, q('.mp-arriba', caja));
    el('defs', {}, svg).innerHTML =
      '<filter id="mpSombra" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy=".4" stdDeviation=".5" flood-color="#000" flood-opacity=".16"/></filter>'+
      '<filter id="mpSombraC" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy=".25" stdDeviation=".25" flood-color="#000" flood-opacity=".28"/></filter>'+
      '<pattern id="mpRayas" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1" height="2" fill="#e0a92c" fill-opacity=".35"/></pattern>';


    var capaZ = el('g', {}, svg), capaC = el('g', {}, svg), capaL = el('g', {}, svg);
    Object.keys(CAJAS).forEach(function(id){
      if(id==='recibir' && !H.puedeEscribir()) return;
      var c = CAJAS[id], z = ZONAS[id];
      var g = el('g', {class: 'mp-zona', 'data-zona': id, tabindex: 0, role: 'button', 'aria-label': z.nombre+(k[id].n!=null ? ': '+k[id].n : '')}, capaZ);
      el('rect', {class: 'fondo', x: c.x, y: c.y, width: c.w, height: c.h, rx: 2.2, fill: id==='recibir' ? 'url(#mpRayas)' : z.color, 'fill-opacity': id==='recibir' ? 1 : .12}, g);
      el('rect', {class: 'orilla', x: c.x, y: c.y, width: c.w, height: c.h, rx: 2.2, fill: 'none', stroke: z.color}, g);
    });

    // Camión chico y vertical junto a la puerta del andén, solo como símbolo (pedido del usuario, 26-nov-2026), y el patín
    if(H.puedeEscribir()){
      // El camión va afuera, junto a la puerta del andén (fuera del muro), en su propio dibujito
      var camSvg = el('svg', {viewBox: '1.5 7.5 6 21', class: 'mp-camion', role: 'button', 'aria-label': 'Recibir contenedor'}, q('.mp-arriba', caja));
      var cam = el('g', {}, camSvg);
      el('rect', {x: 2, y: 8, width: 5, height: 15, rx: .5, fill: '#c4512f', stroke: 'rgba(0,0,0,.25)', 'stroke-width': .15}, cam);
      for(var cy = 9.2; cy < 22.5; cy += 1.3) el('line', {x1: 2.4, x2: 6.6, y1: cy, y2: cy, stroke: '#000', 'stroke-opacity': .13, 'stroke-width': .22}, cam);
      el('rect', {x: 2.4, y: 23.6, width: 4.2, height: 4.6, rx: 1.1, fill: '#e8e6df', stroke: 'rgba(0,0,0,.2)', 'stroke-width': .15}, cam);
      el('rect', {x: 2.9, y: 26.6, width: 3.2, height: 1.1, rx: .4, fill: '#9cc3e6'}, cam);
      camSvg.addEventListener('click', function(){ abrirZona('recibir') });
      var pat = el('g', {class: 'mp-zona', 'data-zona': 'recibir', filter: 'url(#mpSombraC)', transform: 'translate(20 29)'}, capaC);
      el('rect', {x: -2, y: -1.4, width: 3.4, height: 2.8, rx: .5, fill: '#f2b53a'}, pat);
      el('rect', {x: 1.4, y: -1.1, width: 2.4, height: .5, fill: '#55575c'}, pat);
      el('rect', {x: 1.4, y: .6, width: 2.4, height: .5, fill: '#55575c'}, pat);
    }

    // Contenedores por contar (los que todavía no se revisan), con su número
    var gc = el('g', {class: 'mp-zona', 'data-zona': 'contenedores'}, capaC);
    d.cont.slice(0, 4).forEach(function(c, i){
      var px = 35.5 + (i % 2) * 23.5, py = 11.5 + Math.floor(i / 2) * 11, g = el('g', {filter: 'url(#mpSombraC)'}, gc);
      el('rect', {x: px, y: py, width: 21, height: 8.2, rx: .5, fill: CONT_COLORES[i % CONT_COLORES.length], stroke: 'rgba(0,0,0,.22)', 'stroke-width': .15}, g);
      for(var lx = px + 1.2; lx < px + 20.5; lx += 1.3) el('line', {x1: lx, x2: lx, y1: py+.4, y2: py+7.8, stroke: '#000', 'stroke-opacity': .12, 'stroke-width': .22}, g);
      el('rect', {x: px+3, y: py+2.7, width: 15, height: 2.8, rx: 1.4, fill: 'rgba(0,0,0,.35)'}, g);
      var t = el('text', {class: 'mp-num', x: px+10.5, y: py+4.15}, g); t.textContent = String(c.numero).slice(0, 14);
    });
    if(d.cont.length > 4){ var mas = el('text', {class: 'mp-chico', x: 81.5, y: 7.6, 'text-anchor': 'end'}, gc); mas.textContent = '+'+(d.cont.length - 4)+' más'; }
    if(!d.cont.length){ var nada = el('text', {class: 'mp-chico', x: 58, y: 22, 'text-anchor': 'middle'}, gc); nada.textContent = 'Nada por contar'; }

    // Inventario: anaqueles con las piezas (una caja por pieza; punto rojo si hay dañadas o faltan) y los motocarros en espera
    var gi = el('g', {class: 'mp-zona', 'data-zona': 'inventario'}, capaC);
    var tonos = ['#c9a36b', '#b98d55', '#d6b47e'], piezas = d.inv.piezas || [], faltan = {};
    (d.inv.faltantes||[]).forEach(function(f){ faltan[f.pieza_id] = 1 });
    [9.5, 16.3].forEach(function(ry, r){
      el('rect', {x: 87, y: ry, width: 60, height: 5.4, rx: .6, class: 'mp-anaquel'}, gi);
      for(var i = 0; i < 14; i++){
        var pz = piezas[r*14 + i]; if(!pz) break;
        el('rect', {x: 87.7 + i*4.22, y: ry+.7, width: 3.4, height: 4, rx: .3, fill: tonos[(i+r) % 3], 'fill-opacity': +pz.disponibles > 0 ? 1 : .35, filter: 'url(#mpSombraC)'}, gi);
        if(+pz.danadas > 0 || faltan[pz.pieza_id] || +pz.disponibles < 0) el('circle', {class: 'mp-respira', cx: 87.7 + i*4.22 + 3.1, cy: ry+.9, r: .65, fill: 'var(--neg)'}, gi);
      }
    });
    if(!piezas.length){ var sp = el('text', {class: 'mp-chico', x: 117, y: 15.6, 'text-anchor': 'middle'}, gi); sp.textContent = 'Sin piezas todavía'; }
    var motos = [];
    (d.inv.espera||[]).forEach(function(e){ for(var j = 0; j < (+e.cantidad||0); j++) motos.push(e.color_id) });
    motos.slice(0, 16).forEach(function(c, i){ motocarro(90.5 + (i % 8) * 7.3, 26.5 + Math.floor(i / 8) * 5, colorDe(c), gi) });
    if(motos.length > 16){ var mm = el('text', {class: 'mp-chico', x: 147.5, y: 7.6, 'text-anchor': 'end'}, gi); mm.textContent = '+'+(motos.length - 16)+' más'; }
    if(!motos.length){ var sm = el('text', {class: 'mp-chico', x: 117, y: 29, 'text-anchor': 'middle'}, gi); sm.textContent = 'Ninguno en espera de armado'; }

    // Mostrador: barra en L, caja, la remisión, vendedor, cliente y un motocarro de exhibición
    var gm = el('g', {class: 'mp-zona', 'data-zona': 'mostrador'}, capaC);
    el('path', {d: 'M 156 17 H 177 V 31', fill: 'none', stroke: '#b07a55', 'stroke-width': 3.2, 'stroke-linejoin': 'round', filter: 'url(#mpSombra)'}, gm);
    el('rect', {x: 170, y: 15.8, width: 4.6, height: 2.4, rx: .4, fill: '#3a3a3d'}, gm);
    el('rect', {x: 170.8, y: 16.3, width: 3, height: 1.2, rx: .2, fill: '#7fd3a8'}, gm);
    el('rect', {x: 159, y: 15.8, width: 6, height: 2.4, rx: .3, fill: '#f4f4f1', stroke: 'rgba(0,0,0,.15)', 'stroke-width': .12}, gm);
    el('circle', {cx: 173, cy: 12.2, r: 1.5, fill: '#4b63d6', filter: 'url(#mpSombraC)'}, gm); el('circle', {cx: 173, cy: 12.2, r: .75, fill: '#f0c8a0'}, gm);
    el('circle', {cx: 166, cy: 24, r: 1.5, fill: '#e7698a', filter: 'url(#mpSombraC)'}, gm); el('circle', {cx: 166, cy: 24, r: .75, fill: '#d8a77f'}, gm);
    motocarro(158, 31, '#d9483b', gm, 0);

    // Taller de aditamentos: una caja por conjunto, del color de su paso (Herrería, Forrado, Pintura, Listo)
    var gt = el('g', {class: 'mp-zona', 'data-zona': 'taller'}, capaC);
    var COL_T = {herreria: '#6c7a91', forrado: '#9a6ee0', pintura: '#e7698a', listo: '#3f9f5d'};
    d.taller.slice(0, 12).forEach(function(t, i){
      el('rect', {x: 200.5 + (i % 4) * 6.6, y: 12 + Math.floor(i / 4) * 7, width: 5.4, height: 5, rx: .5, fill: COL_T[t.etapa] || '#999', filter: 'url(#mpSombraC)'}, gt);
    });
    if(d.taller.length > 12){ var mt = el('text', {class: 'mp-chico', x: 226.5, y: 34, 'text-anchor': 'end'}, gt); mt.textContent = '+'+(d.taller.length - 12)+' más'; }
    if(!d.taller.length){ var st = el('text', {class: 'mp-chico', x: 213, y: 22, 'text-anchor': 'middle'}, gt); st.textContent = 'Sin trabajos'; }

    // Letreros con el nombre y el conteo de cada área
    Object.keys(CAJAS).forEach(function(id){
      if(id==='recibir' && !H.puedeEscribir()) return;
      var c = CAJAS[id], z = ZONAS[id], g = el('g', {class: 'mp-zona', 'data-zona': id}, capaL);
      var x0 = c.x + 1.8, y0 = c.y + 4.6;
      var t = el('text', {class: 'mp-nombre', x: x0, y: y0}, g); t.textContent = z.nombre;
      if(z.sub){ var s = el('text', {class: 'mp-chico', x: x0, y: y0+2.6}, g); s.textContent = z.sub; }
      var kk = k[id]; if(kk.n==null) return;
      var ancho = 2 + String(kk.n).length * 1.3, bx = x0 + t.getComputedTextLength() + 1 + ancho/2;
      el('rect', {x: bx-ancho/2, y: y0-2.6, width: ancho, height: 3.1, rx: 1.55, class: kk.n ? 'mp-globo' : 'mp-globo cero'}, g);
      var tn = el('text', {class: 'mp-cuenta', x: bx, y: y0-1.05}, g); tn.textContent = kk.n;
      if(kk.alerta) el('circle', {class: 'mp-respira', cx: bx+ancho/2+1.4, cy: y0-1.05, r: .9, fill: 'var(--neg)'}, g);
    });

    var pd = pendientes(d);
    Object.keys(pd).forEach(function(id){
      if(!pd[id] || !CAJAS[id]) return;
      var c = CAJAS[id], g = el('g', {class: 'mp-zona mp-alerta', 'data-zona': id, transform: 'translate('+(c.x + c.w - 4)+' '+(c.y + 4.2)+')'}, capaL);
      var gi = el('g', {class: 'mp-salta'}, g);
      el('circle', {r: 2.6, fill: '#f2b53a', stroke: '#fff', 'stroke-width': .5, filter: 'url(#mpSombraC)'}, gi);
      var tx = el('text', {class: 'mp-excl', y: 1.15}, gi); tx.textContent = '!';
    });
    svg.addEventListener('click', function(e){ var z = e.target.closest('.mp-zona'); if(z) abrirZona(z.dataset.zona); });
    svg.addEventListener('keydown', function(e){
      if(e.key!=='Enter' && e.key!==' ') return;
      var z = e.target.closest && e.target.closest('.mp-zona'); if(z){ e.preventDefault(); abrirZona(z.dataset.zona); }
    });

    // La línea de producción, tal cual es en Producción (pedido del usuario, 26-nov-2026): misma banda, áreas, panel y botones
    if(H.linea) H.linea.dibujar(q('.mp-linea', caja), d.prod);
    // Pizarrón del plan de la semana, en la esquina de la línea: abre el Plan de armado
    var pl = (d.plan && d.plan.items) || [], hechos = pl.filter(function(x){ return x.armado }).length;
    var piz = document.createElement('button'); piz.type = 'button'; piz.className = 'mp-plan';
    piz.innerHTML = '<span>Plan de la semana</span><b>'+(pl.length ? hechos+' de '+pl.length+' armados' : 'Sin planear')+'</b>';
    piz.addEventListener('click', function(){ H.ir('plan') });
    q('.mp-linea', caja).appendChild(piz);
  }
  function abrirZona(id){ tarjeta(id) }

  // ---------------------------------------------------------------- Tarjeta de área (30-nov-2026, pedido del usuario)
  // Como en los juegos de granja: al picar un área sale su tarjeta con QUÉ HAY (renglones con su conteo; picar uno abre
  // esa lista) y QUÉ PUEDES HACER (uno o dos botones grandes con verbo). "Meter a producción" sale en Órdenes y en la
  // línea, para que no importe por dónde entren.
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
      var esp = (d.inv.espera||[]).reduce(function(s, x){ return s + (+x.cantidad||0) }, 0);
      var mal = (d.inv.piezas||[]).filter(function(x){ return +x.danadas > 0 }).length, falt = (d.inv.faltantes||[]).length;
      sub = 'Lo que hay en la bodega';
      fila('En espera de armado', esp, '#26a889', 'vehiculos');
      fila('Piezas dañadas', mal, '#e5533d', 'piezas');
      fila('Piezas que faltan', falt, '#e0a92c', 'piezas');
      acc.push({txt: 'Ver vehículos', sec: 'vehiculos'}, {txt: 'Ver piezas', sec: 'piezas', sec2: true});
    } else if(id==='mostrador'){
      var c = {}; d.ventas.forEach(function(u){ c[u.estado_venta] = (c[u.estado_venta]||0) + 1 });
      sub = 'Vehículos de las órdenes';
      fila('Por meter a producción', c.por_armar||0, '#e0793c', 'ventas');
      fila('Esperando piezas', c.esperando||0, '#7a5cc4', 'ventas');
      fila('En producción', c.produccion||0, '#4b63d6', 'ventas');
      fila('Listos para enviar', c.lista||0, '#3f9f5d', 'ventas', true);
      if(escribe) acc.push({txt: 'Nueva orden', sec: 'venta'});
      if(escribe && c.por_armar) acc.push({txt: 'Meter a producción ('+c.por_armar+')', entrar: true, sec2: true});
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
    return {titulo: ZONAS[id].nombre==='Taller' ? 'Taller de aditamentos' : ZONAS[id].nombre==='Recibir' ? 'Recibir contenedor' : ZONAS[id].nombre, sub: sub, filas: filas, acc: acc};
  }
  var ABIERTA = null, ACC = [];
  function tarjeta(id){
    var bod = E.raiz && q('.mp-bodega', E.raiz); if(!bod || !M.datos) return;
    var t = q('.mp-tarjeta', bod);
    if(ABIERTA===id && t){ cerrarTarjeta(); return; }
    ABIERTA = id;
    var z = infoZona(id); ACC = z.acc.concat(z.filas);
    if(!t){ t = document.createElement('div'); t.className = 'mp-tarjeta'; t.setAttribute('role', 'dialog'); bod.appendChild(t); t.addEventListener('click', clicTarjeta); }
    t.style.top = (q('.mp-arriba', bod).offsetHeight + 8)+'px';
    t.innerHTML = '<div class="mt-cab"><b>'+esc(z.titulo)+'</b><button type="button" class="mt-x" data-mt="cerrar" aria-label="Cerrar">✕</button></div>'+
      (z.sub ? '<small class="mt-sub">'+esc(z.sub)+'</small>' : '')+
      (z.filas.length ? '<div class="mt-filas">'+z.filas.map(function(f, i){
        return '<button type="button" class="mt-fila'+(f.verde && f.n ? ' verde' : '')+'" data-mt="'+(z.acc.length + i)+'"><span class="mt-pt" style="background:'+f.color+'"></span>'+
          '<span class="mt-nom">'+esc(f.nombre)+'</span><b>'+esc(String(f.n))+'</b></button>';
      }).join('')+'</div>' : '')+
      '<div class="mt-acc">'+z.acc.map(function(a, i){ return '<button type="button" class="btn'+(a.sec2 ? '' : ' prin')+'" data-mt="'+i+'">'+esc(a.txt)+'</button>' }).join('')+'</div>';
    marcarSel();
  }
  function cerrarTarjeta(){ ABIERTA = null; var t = E.raiz && q('.mp-tarjeta', E.raiz); if(t) t.remove(); marcarSel(); }
  function marcarSel(){
    if(!E.raiz) return;
    Array.prototype.forEach.call(E.raiz.querySelectorAll('.mapa-svg .mp-zona'), function(g){ g.classList.toggle('sel', g.dataset.zona===ABIERTA) });
  }
  function clicTarjeta(e){
    var b = e.target.closest('[data-mt]'); if(!b) return;
    if(b.dataset.mt==='cerrar'){ cerrarTarjeta(); return; }
    var a = ACC[+b.dataset.mt]; if(!a) return;
    cerrarTarjeta();
    if(a.revisar){ H.revisarAlAbrir = a.revisar; H.ir('contenedores'); return; }
    if(a.entrar){ if(H.prod) H.prod.entrar(null, function(){ H.ir('mapa') }); return; }
    if(a.nuevo) H.tallerNuevo = true;
    H.ir(a.sec);
  }
  document.addEventListener('keydown', function(e){ if(e.key==='Escape' && ABIERTA && !document.documentElement.classList.contains('hoja-on')) cerrarTarjeta(); });
  document.addEventListener('click', function(e){
    if(!ABIERTA || !E.raiz) return;
    if(e.target.closest('.mp-tarjeta') || e.target.closest('.mp-zona') || e.target.closest('.mp-camion') || e.target.closest('.hoja')) return;
    cerrarTarjeta();
  });
  function motocarro(x, y, color, padre, giro){
    var g = el('g', {filter: 'url(#mpSombraC)', transform: 'translate('+x+' '+y+') rotate('+(giro||0)+')'}, padre);
    el('rect', {x: -2.5, y: -1.2, width: 5, height: 2.4, rx: .5, fill: '#3a3a3d'}, g);
    el('rect', {x: -2.4, y: -1.15, width: 2.9, height: 2.3, rx: .35, fill: color, stroke: 'rgba(0,0,0,.18)', 'stroke-width': .12}, g);
    // Sin cabina (pedido del usuario, 28-nov-2026): se quitó la cabina con su parabrisas; queda el chasis al frente
    return g;
  }
})();
