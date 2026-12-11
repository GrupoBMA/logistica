/* Mapa de la bodega en la página de bodegas (11-dic-2026, pedido del usuario: "traer el antiguo mapa de vuelta").
   Reusa la línea de producción de la app de siempre (../../inventario-linea.js, la misma que dibuja el Mapa de la bodega)
   con lo de alrededor recortado: sin Recibir (tapete y camión), Contenedores, Plan de armado, Órdenes ni Control.
   Quedan los muros, Inventario y Herrería. Al picar una estación se abre el panel de esta página (no el de la app vieja),
   así nada guarda. Este archivo pone lo poco que la línea necesita (window.InventarioApp._h) antes de cargarla. */
(function(){
  var NS = 'http://www.w3.org/2000/svg';
  var ETAPAS = [
    {id:'armado', nombre:'Armado'}, {id:'revision', nombre:'Revisión, mecánica y activación', corto:'Revisión'},
    {id:'reparacion', nombre:'Reparación'}, {id:'detallado', nombre:'Detallado y pintura', corto:'Detallado'},
    {id:'montaje', nombre:'Montaje'}, {id:'revision_final', nombre:'Revisión final'}, {id:'listo', nombre:'Listo'}
  ];
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c] }) }
  var E = {cat:null, verBodega:null};
  var H = {
    E:E, esc:esc, puedeEscribir:function(){ return false }, avisar:function(){}, mensaje:function(e){ return e && e.message || '' },
    rpc:function(){ return Promise.reject(new Error('Solo lectura')) },
    prod:{
      ETAPAS:ETAPAS,
      etapa:function(id){ return ETAPAS.filter(function(e){ return e.id === id })[0] || {id:id, nombre:id} },
      colorHex:function(id){ var c = id != null && window.BMA ? BMA.color('c' + id) : null; return c && c.hex || null },
      aviso:function(){}, refrescarCuentas:function(){}
    }
  };
  window.InventarioApp = {_h:H};
  H.ICO_TALLER = {
    herreria:'<path d="M7 10H6a4 4 0 0 1-4-4 1 1 0 0 1 1-1h4"/><path d="M7 5a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1 7 7 0 0 1-7 7H8a1 1 0 0 1-1-1z"/><path d="M9 12v5M15 12v5"/><path d="M5 20a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3 1 1 0 0 1-1 1H6a1 1 0 0 1-1-1"/>',
    forrado:'<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
    pintura:'<rect x="2" y="2" width="16" height="6" rx="2"/><path d="M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="8" y="16" width="4" height="6" rx="1"/>',
    listo:'<path d="m16 16 2 2 4-4"/><path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"/><path d="m7.5 4.27 9 5.15"/><path d="M3.29 7 12 12l8.71-5"/><path d="M12 22V12"/>'
  };
  // Estación de la línea -> área del panel de esta página
  var AREA = {armado:'armado', revision:'revision', reparacion:'reparacion', detallado:'pintura', montaje:'montaje', revision_final:'final', listo:'listo'};

  function el(tag, attrs, padre){ var n = document.createElementNS(NS, tag); for(var k in attrs) n.setAttribute(k, attrs[k]); if(padre) padre.appendChild(n); return n }

  var ult = null;   // lo último dibujado, para volver a dibujar al cambiar el tamaño de la ventana
  // caja: el div donde va; bodega: 'b1' | 'b2'; para: 'ventas' | 'showroom'; abrir(area): abre el panel de esa área
  function dibujar(caja, bodega, para, abrir){
    ult = {caja:caja, bodega:bodega, para:para, abrir:abrir};
    var crudo = window.Datos && Datos.crudo; if(!crudo || !window.InventarioApp._h.linea) return;
    var bk = bodega === 'b2' ? 'bodega2' : 'bodega1';
    var prod = (crudo.prod || []).filter(function(h){ return h.bodega === bk && (para === 'showroom' ? h.para !== 'venta' : h.para === 'venta') });
    var taller = (crudo.taller || []).filter(function(t){ return t.bodega === bk });
    var kits = ((crudo.inv && crudo.inv.kits) || []).reduce(function(s, x){ return s + (+(x[bk] != null ? x[bk] : x.cantidad) || 0) }, 0);
    medir(caja);
    caja.innerHTML = '<div class="mp-linea"></div>';
    var lc = caja.firstChild;
    H.linea.dibujar(lc, prod, {mapa:function(api){ alrededor(api, prod, taller, kits, abrir) }});
  }
  function medir(caja){
    var top = caja.getBoundingClientRect().top;
    caja.style.height = Math.max(420, window.innerHeight - Math.max(top, 0) - 20) + 'px';
  }
  var t = null;
  window.addEventListener('resize', function(){
    clearTimeout(t);
    t = setTimeout(function(){ if(ult && document.body.contains(ult.caja)) dibujar(ult.caja, ult.bodega, ult.para, ult.abrir) }, 200);
  });

  function alrededor(api, prod, taller, kits, abrir){
    var F = api.fondo, T = api.encima, svg = api.svg;
    var DT = -16, B = api.B || 46, arriba = 'translate(0 ' + (-DT) + ')';
    svg.querySelector('defs').insertAdjacentHTML('beforeend', '<filter id="mpSombraC" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy=".25" stdDeviation=".25" flood-color="#000" flood-opacity=".28"/></filter>');
    var zona = function(id, padre, x, y, w, h, color){
      var g = el('g', {class:'mp-zona', 'data-zona':id, tabindex:0, role:'button'}, padre);
      if(color){
        el('rect', {class:'fondo', x:x, y:y, width:w, height:h, rx:2.2, fill:color, 'fill-opacity':.12}, g);
        el('rect', {class:'orilla', x:x, y:y, width:w, height:h, rx:2.2, fill:'none', stroke:color, 'stroke-opacity':.5, 'stroke-width':.3}, g);
      }
      return g;
    };

    // Muros con sus dos puertas
    var muro = el('g', {}, F);
    F.insertBefore(muro, F.firstChild);
    el('rect', {x:-80, y:-65 - DT, width:320, height:128 + DT + B - 46, rx:2, fill:'var(--surface)', stroke:'var(--muted)', 'stroke-width':1.3}, muro);
    [[-52 - DT, 26], [B - 6, 12]].forEach(function(pu){
      el('rect', {x:-81, y:pu[0], width:2, height:pu[1], fill:'var(--raised)'}, muro);
      for(var yy = pu[0] + 1; yy < pu[0] + pu[1]; yy += 1.6) el('line', {x1:-81, x2:-79, y1:yy, y2:yy, stroke:'var(--muted)', 'stroke-width':.2}, muro);
    });

    // Inventario (kits de armado): anaqueles con cajas, arriba a la izquierda
    var dx = -48, gi = zona('inventario', F, -18 + dx, -52, 36, 25, '#26a889'); gi.setAttribute('transform', arriba);
    var tonos = ['#c9a36b', '#b98d55', '#d6b47e'];
    [-49.6, -42.4, -35.2].forEach(function(ry, r){
      el('rect', {x:-15.5 + dx, y:ry, width:31, height:5.4, rx:.6, class:'mp-anaquel'}, gi);
      for(var k = 0; k < 7; k++) el('rect', {x:-14.9 + dx + k * 4.3, y:ry + .7, width:3.5, height:4, rx:.3, fill:tonos[(k + r) % 3], filter:'url(#mpSombraC)'}, gi);
    });
    api.letrero(el('g', {class:'mp-zona', 'data-zona':'inventario', transform:arriba}, T), -16.8 + dx, -54, 'Inventario', kits);

    // Herrería: su mini línea H → F → P → ✓ que baja a Montaje
    var COL_T = {herreria:'#6c7a91', forrado:'#9a6ee0', pintura:'#e7698a', listo:'#3f9f5d'};
    var PASOS_T = [['herreria', 'H', 'Herrería'], ['forrado', 'F', 'Forrado'], ['pintura', 'P', 'Pintura'], ['listo', '✓', 'Para montar']];
    var mo = api.montaje || {x:148, y:70}, mc = mo.caja || {x:mo.x - 20, y:mo.y - 18, w:40, h:18};
    var hy = 19, xBaja = mc.x + mc.w - 3.5, xs = [128, 143, 158, 173], yVuelta = hy + 13;
    var marco = zona('herreria', F, 100, 5, 79, hy + 13, '#6c7a91');
    marco.querySelector('.fondo').setAttribute('fill-opacity', .05);
    var VUELTA = ' H 177.5 V ' + yVuelta + ' H ' + xBaja + ' V ';
    var BANDA_T = 'M ' + (xs[0] - 7) + ' ' + hy + VUELTA + (mc.y - .5);
    el('path', {d:BANDA_T, fill:'none', stroke:'#1d4049', 'stroke-width':2.6, 'stroke-linejoin':'round', 'stroke-opacity':.85}, F);
    el('path', {d:BANDA_T, class:'ln-flujo'}, F);
    var vivos = taller.filter(function(x){ return x.etapa !== 'montado' });
    var porPaso = {}; vivos.forEach(function(x){ (porPaso[x.etapa] = porPaso[x.etapa] || []).push(x) });
    PASOS_T.forEach(function(ps, k){
      var x = xs[k], ts = porPaso[ps[0]] || [], col = COL_T[ps[0]];
      var g = zona('herreria', F, 0, 0, 0, 0);
      el('title', {}, g).textContent = ps[2] + ': ' + ts.length;
      el('rect', {x:x - 5.6, y:hy - 3.6, width:11.2, height:7.2, rx:1.2, fill:'var(--surface)', stroke:col, 'stroke-width':.5, filter:'url(#mpSombraC)'}, g);
      var ic = el('svg', {x:x - 4.8, y:hy - 2.4, width:4.8, height:4.8, viewBox:'0 0 24 24', fill:'none', stroke:col, 'stroke-width':2.2, 'stroke-linecap':'round', 'stroke-linejoin':'round'}, g);
      ic.innerHTML = H.ICO_TALLER[ps[0]];
      el('text', {class:'mp-paso-t', x:x + 2.6, y:hy + .1, fill:col}, g).textContent = ps[1];
      ts.slice(0, 3).forEach(function(tt, m){ el('rect', {x:x - 4.2 + m * 2.9, y:hy + 5, width:2.4, height:2.4, rx:.4, fill:col, filter:'url(#mpSombraC)'}, g) });
      if(ts.length > 3) el('text', {class:'mp-chico', x:x + 5, y:hy + 7.1}, g).textContent = '+' + (ts.length - 3);
    });
    var esperan = (porPaso.listo || []).filter(function(x){ return x.vehiculo && x.vehiculo.etapa === 'montaje' });
    api.letrero(el('g', {class:'mp-zona', 'data-zona':'herreria'}, T), 102, 11.2, 'Herrería', vivos.length, esperan.length > 0);
    var CAMINO = 'M ' + xs[3] + ' ' + hy + VUELTA + (mc.y - 1);
    var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    esperan.slice(0, 3).forEach(function(x, k){
      var c2 = el('g', {}, T);
      el('rect', {x:-1.8, y:-1.8, width:3.6, height:3.6, rx:.5, fill:'#3f9f5d', stroke:'#fff', 'stroke-width':.3, filter:'url(#mpSombraC)'}, c2);
      if(quieto) c2.setAttribute('transform', 'translate(' + xBaja + ' ' + (mc.y - 3) + ')');
      else el('animateMotion', {dur:'2.8s', begin:(k * .9) + 's', repeatCount:'indefinite', path:CAMINO}, c2);
    });

    // Al picar: el panel de esta página (se adelanta al de la línea vieja, que podría guardar)
    var porId = {}; prod.forEach(function(h){ porId[h.id] = h });
    var area = function(e){
      var z = e.target.closest && e.target.closest('[data-ln],[data-veh],.mp-zona'); if(!z) return null;
      if(z.dataset.ln) return AREA[z.dataset.ln];
      if(z.dataset.veh){ var h = porId[z.dataset.veh]; return h ? AREA[h.etapa] : null }
      return z.dataset.zona === 'herreria' ? 'herreria' : 'nada';
    };
    svg.addEventListener('click', function(e){ var a = area(e); if(!a) return; e.stopPropagation(); if(a !== 'nada') abrir(a) }, true);
    svg.addEventListener('keydown', function(e){
      if(e.key !== 'Enter' && e.key !== ' ') return;
      var a = area(e); if(a && a !== 'nada'){ e.preventDefault(); abrir(a) }
    });
  }

  window.MapaBodega = {dibujar:dibujar};
})();
