/* Producción vista como línea (21-nov-2026). Viene del prototipo prototipos/linea-produccion-svg.html, que el usuario escogió.
   Banda en U vista desde arriba, solo SVG (sin librerías). La producción empieza en Armado (sin "En espera", 26-nov-2026):
   arriba Armado y Revisión, mecánica y activación; abajo, de derecha a izquierda, Detallado y pintura, Revisión final y Listo.
   Reparación es un desvío lateral por fuera de la U, arriba, para los que no pasan la revisión (26-nov-2026): sale de la
   banda después de Revisión y vuelve a ella antes de la esquina. Desde el 1-dic-2026 Montaje va DESPUÉS de Detallado y
   pintura: es un desvío de la banda de abajo hacia adentro de la U, entre Detallado y Revisión final (solo especiales).
   Antes era una rama aparte (por fuera, a la derecha) que
   sale después de Revisión (o de Reparación) y vuelve antes de Detallado: ahí el especial espera su conjunto del Taller
   de aditamentos (30-nov-2026; antes eran Herrería y Forrado).
   Al picar un área, ARRIBA de la línea sale la lista de sus vehículos con sus pasos para avanzarlos o regresarlos,
   y ABAJO solo se ve cómo se mueven (pedido del usuario). */
(function(){
  var H = window.InventarioApp._h, E = H.E, esc = H.esc;
  var NS = 'http://www.w3.org/2000/svg';
  var POS = {
    // Más ancha y más baja para llenar el espacio (26-nov-2026); Reparación va por fuera de la U, arriba
    armado: [32,0,'arriba'], revision: [80,0,'arriba'], reparacion: [122,-17,'lateral'],
    montaje: [131,24,'desvio'],
    detallado: [150,46,'abajo'], revision_final: [100,46,'abajo'], listo: [50,46,'abajo']
  };
  // B: dónde va la banda de abajo. En el mapa crece para llenar la pantalla a lo alto (1-dic-2026); en Producción es 46.
  // XC: la vuelta de la U. Montaje (1-dic-2026) es un desvío de la banda de abajo hacia adentro de la U: sube junto a
  // Detallado (DX1), cruza arriba en DY0 y baja antes de Revisión final (DX2).
  // RX1/RX2/RY: el desvío de Reparación (sale después de Revisión). En el mapa (1-dic-2026, pedido del usuario) cada
  // estación es un recuadro grande pegado a la banda, sin espacio de sobra, con sus vehículos acomodados en rejilla:
  // los de arriba van abajo de la banda y los de abajo arriba de ella. H1/H2: alto de esos recuadros; MAPA: si es el mapa.
  var X0 = 6, B = 46, XC = 178, DX1 = 146, DX2 = 116, DY0 = 24, RX1 = 106, RX2 = 138, RY = -17, H1 = 26, H2 = 26, H3 = 15, MAPA = false;
  function ponerAlto(b, mapa){
    B = b; MAPA = !!mapa;
    if(mapa){
      // Como el dibujo del usuario (1-dic-2026): la línea va a lo ancho de la bodega, desde el muro de la izquierda
      // RY = -18 y Reparación de 20 de alto: así su ícono no se sube al muro de arriba (2-dic-2026)
      XC = 222; RX1 = 169; RX2 = 201; RY = -18; X0 = -62;
      POS.armado[0] = -30; POS.revision[0] = 52; POS.reparacion[0] = 185; POS.reparacion[1] = RY;
      POS.detallado[0] = 178; POS.revision_final[0] = 31; POS.listo[0] = -40;
      DX1 = 130; DX2 = 78; DY0 = B - 22;
      H1 = H2 = Math.max(28, Math.min(50, Math.round((B - 24) / 2))); H3 = 18;
    } else {
      XC = 178; RX1 = 106; RX2 = 138; RY = -17; X0 = 6;
      POS.armado[0] = 32; POS.revision[0] = 80; POS.reparacion[0] = 122; POS.reparacion[1] = RY;
      POS.detallado[0] = 162; POS.revision_final[0] = 100; POS.listo[0] = 50;
      DX1 = 146; DX2 = 116; DY0 = B - 22; H1 = H2 = 26; H3 = 15;
    }
    POS.detallado[1] = POS.revision_final[1] = POS.listo[1] = B;
    POS.montaje[0] = (DX1 + DX2) / 2; POS.montaje[1] = DY0;
  }
  var COLOR = {armado:'#f08a4b', revision:'#26a889', reparacion:'#e5533d', montaje:'#6c7a91',
    detallado:'#e7698a', revision_final:'#3f9f5d', listo:'#7d848e'};
  function p(id){ return POS[id].slice(0, 2) }
  function ruta(a, b){
    var R = {
      'armado>revision': [p('armado'), p('revision')],
      'revision>reparacion': [p('revision'), [RX1,0], [RX1,RY], p('reparacion')],
      'reparacion>detallado': [p('reparacion'), [RX2,RY], [RX2,0], [XC,0], [XC,B], p('detallado')],
      'revision>detallado': [p('revision'), [XC,0], [XC,B], p('detallado')],
      'detallado>montaje': [p('detallado'), [DX1,B], [DX1,DY0], p('montaje')],
      'montaje>revision_final': [p('montaje'), [DX2,DY0], [DX2,B], p('revision_final')],
      'detallado>revision_final': [p('detallado'), p('revision_final')],
      'revision_final>listo': [p('revision_final'), p('listo')]
    };
    var r = R[a+'>'+b];
    if(!r && R[b+'>'+a]) r = R[b+'>'+a].slice().reverse();   // regresar un paso: el mismo camino al revés
    return (r || []).map(function(x){ return x.slice() });
  }
  function nombreEtapa(id){ return H.prod.etapa(id).nombre }
  function el(tag, attrs, padre){ var n = document.createElementNS(NS, tag); for(var k in attrs) n.setAttribute(k, attrs[k]); if(padre) padre.appendChild(n); return n; }

  // Íconos de cada proceso (1-dic-2026). Revisión (tabla, rayo y engrane), Montaje (motocarro con la caja bajando) y
  // Detallado (pistola de pintura) los aprobó el usuario con imágenes de referencia; los demás, trazos al estilo Lucide
  var ICO_ETAPA = {
    armado: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    revision: '<g stroke-width="1.6"><rect x="5.5" y="2.5" width="5" height="3" rx="1"/><path d="M5.5 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h6.5"/><path d="M10.5 4h.5a2 2 0 0 1 2 2v5"/><path d="m5 9.2 1 1 2-2M9.6 9.2h1.6M5 13.7l1 1 2-2M9.6 13.7h.8"/><path d="M19.8 2.2 15.6 7.8h3.3l-1.6 4 4.3-5.6h-3.3z"/><path stroke-width="1.4" d="M19.59 16.99 L20.70 17.70 L20.11 19.14 L18.83 18.85 L18.55 19.13 L18.84 20.41 L17.40 21.00 L16.69 19.89 L16.31 19.89 L15.60 21.00 L14.16 20.41 L14.45 19.13 L14.17 18.85 L12.89 19.14 L12.30 17.70 L13.41 16.99 L13.41 16.61 L12.30 15.90 L12.89 14.46 L14.17 14.75 L14.45 14.47 L14.16 13.19 L15.60 12.60 L16.31 13.71 L16.69 13.71 L17.40 12.60 L18.84 13.19 L18.55 14.47 L18.83 14.75 L20.11 14.46 L20.70 15.90 L19.59 16.61Z"/><circle cx="16.5" cy="16.8" r="1.2" stroke-width="1.4"/></g>',
    reparacion: '<path d="m15 12-8.4 8.4a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.9-1.9A2 2 0 0 1 19 8.2V7l-2.3-2.3a6 6 0 0 0-4.2-1.7L9 3l.9.8A6.2 6.2 0 0 1 12 8.4V10l2 2h1.2a2 2 0 0 1 1.4.6l1.9 1.9"/>',
    montaje: '<g stroke-width="1.6" transform="translate(0 2.4)"><rect x="3.5" y="2" width="9.8" height="4.6" rx="1.2"/><path d="M4.9 6.6v1.2M11.9 6.6v1.2"/><path d="M8.5 7.9v2.5M7.2 9.2l1.3 1.3 1.3-1.3"/><path d="M2.7 12.9h10.8"/><path d="M3.9 12.9v1.8h9.6"/><circle cx="6.9" cy="15.9" r="1.9"/><path d="M13.3 12.9l1.1-1.7h2.2"/><path d="M13.5 14.7h1.7l1.2-2.2"/><path d="M14.6 8.5h1.6l2.6 7.1"/><rect x="17.6" y="9.6" width="1.4" height="1.7" rx=".5"/><path d="M16.9 12.6a3.6 3.6 0 0 1 3.7.9"/><circle cx="18.8" cy="15.6" r="2.1"/></g>',
    detallado: '<g stroke-width="1.6"><path d="M5.6 2.5h4.3l-.9 4.5H6.5z"/><path d="M7.7 7v2"/><rect x="2.5" y="9" width="13" height="3.2" rx="1.6"/><path d="M15.5 10.6h2"/><path d="M5.5 12.2 4.2 20.5h3l1.6-8.3"/><path d="M10 12.2v2.3a1 1 0 0 0 1 1h1"/><path d="M19.7 8.6l2-1.1M20.2 10.6h2.1M19.7 12.6l2 1.1"/></g>',
    revision_final: '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.7 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    listo: '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.3 2q2 0 3.1-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.5"/>'
  };
  function icoEtapa(id, t){ return '<svg viewBox="0 0 24 24" width="'+(t||26)+'" height="'+(t||26)+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICO_ETAPA[id]||'<circle cx="12" cy="12" r="4"/>')+'</svg>' }
  H.icoEtapa = icoEtapa;
  var ICO_MAS = '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="4.5" cy="10" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="15.5" cy="10" r="1.7"/></svg>';
  function icoVeh(h){
    // El dibujo de su versión (hidráulico, cabina cerrada…; 2-dic-2026)
    return E.cat && H.icoVehiculo ? H.icoVehiculo(h) : '';
  }

  var L = null;              // la línea en pantalla
  var corriendo = false;     // un solo ciclo de animación para toda la vida de la página

  // opc.mapa (1-dic-2026): en el Mapa de la bodega la línea ocupa toda la pantalla y las demás áreas (Recibir, Contenedores,
  // Inventario, Órdenes, el pizarrón del plan y Herrería) se dibujan alrededor con opc.mapa(api), en la misma hoja.
  function dibujar(caja, lista, opc){
    var abierta = L && document.body.contains(L.caja) ? L.abierta : null;
    // En el mapa se mide la caja: lo que sobra a lo alto se reparte entre arriba (T) y la U (DY)
    var T = 0, DY = 0;
    if(opc && opc.mapa){
      // Desde el 1-dic-2026 la banda de arriba va pegada al muro (pedido del usuario: Reparación casi toca el borde de arriba),
      // así que todo lo que sobra a lo alto se lo lleva la U
      var r = caja.getBoundingClientRect(), extra = r.width ? Math.min(200, Math.max(0, 336 * r.height / r.width - 116)) : 0;
      T = 0; DY = Math.round(extra);
      DY = Math.max(DY, 48);   // en el mapa la U necesita alto para Montaje y la mini línea de Herrería
    }
    ponerAlto(46 + DY, !!(opc && opc.mapa));
    L = {caja: caja, veh: {}, abierta: abierta, mapa: opc && opc.mapa, S: opc && opc.mapa ? 1.75 : 1, T: T, B: B, lateral: caja.classList.contains('mp-linea') || (window.innerWidth >= 900 && !caja.closest('.sobre-mapa'))};
    L.panel = document.createElement('div'); L.panel.className = 'ln-panel'+(L.lateral ? ' ln-lateral' : ''); caja.appendChild(L.panel);
    // En computadora el panel del área sale a la derecha, como las demás áreas del mapa (pedido del usuario, 1-dic-2026);
    // en tableta y celular sigue arriba de la línea. Si la pantalla ya está encima del mapa, también se queda arriba.
    if(L.lateral){
      L.velo = document.createElement('div'); L.velo.className = 'ln-velo'; L.velo.hidden = !abierta; caja.appendChild(L.velo);
      L.velo.addEventListener('click', cerrar);
      L.panel.setAttribute('role', 'dialog');
    }
    L.panel.addEventListener('click', alClicPanel);
    var svg = el('svg', {viewBox: L.mapa ? '-92 -51 336 '+(116 + DY) : '-6 -37 232 102', class: 'linea'+(L.mapa ? ' en-mapa' : ''), role: 'img', 'aria-label': L.mapa ? 'Mapa de la bodega' : 'Línea de producción'});
    caja.appendChild(svg); L.svg = svg;
    el('defs', {}, svg).innerHTML = '<filter id="lnSombra" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy=".35" stdDeviation=".45" flood-color="#000" flood-opacity=".14"/></filter>'+
      '<filter id="lnSombraVeh" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy=".25" stdDeviation=".25" flood-color="#000" flood-opacity=".25"/></filter>';
    L.fondo = el('g', {}, svg);
    L.areas = el('g', {}, svg); var banda = el('g', {}, svg); var rod = el('g', {}, svg);
    L.capaVeh = el('g', {}, svg); L.letreros = el('g', {}, svg); L.encima = el('g', {}, svg);

    Object.keys(POS).forEach(function(id){
      var c = cajaArea(id), g = el('g', {class: 'ln-area', 'data-ln': id}, L.areas);
      el('rect', {class: 'fondo', x: c.x, y: c.y, width: c.w, height: c.h, rx: 2.2, fill: COLOR[id], 'fill-opacity': .13}, g);
      el('rect', {class: 'orilla', x: c.x, y: c.y, width: c.w, height: c.h, rx: 2.2, fill: 'none', stroke: COLOR[id], 'stroke-opacity': .45, 'stroke-width': .25,
        'stroke-dasharray': !MAPA && (POS[id][2]==='desvio' || POS[id][2]==='lateral') ? '1 .7' : 'none'}, g);
    });
    // En el mapa la banda de regreso sigue hasta la puerta de salida, a la izquierda
    var U = L.mapa ? 'M '+X0+' 0 H '+XC+' V '+B+' H -86' : 'M 6 0 H 178 V 46 H 4', RAMA = 'M '+DX1+' '+B+' V '+DY0+' H '+DX2+' V '+B, LADO = 'M '+RX1+' 0 V '+RY+' H '+RX2+' V 0';
    // Desvío de Reparación (más delgado, por fuera de la U)
    el('path', {d: LADO, fill: 'none', stroke: '#2c5f6c', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-opacity': .7, filter: 'url(#lnSombra)'}, banda);
    el('path', {class: 'ln-flujo', d: LADO}, banda);
    el('path', {d: RAMA, fill: 'none', stroke: '#2c5f6c', 'stroke-width': 4.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-opacity': .85, filter: 'url(#lnSombra)'}, banda);
    el('path', {d: U, fill: 'none', stroke: '#2c5f6c', 'stroke-width': 4.2, 'stroke-linejoin': 'round', filter: 'url(#lnSombra)'}, banda);
    el('path', {d: L.mapa ? 'M -84.2 '+(B-3.6)+' L -90.9 '+B+' L -84.2 '+(B+3.6)+' Z' : 'M 4.2 42.4 L -2.5 46 L 4.2 49.6 Z', fill: '#2c5f6c'}, banda);
    el('path', {class: 'ln-flujo', d: U}, banda);
    el('path', {class: 'ln-flujo', d: RAMA}, banda);
    Object.keys(POS).forEach(function(id){
      var x = POS[id][0], y = POS[id][1], vert = false, w = 11, h = 7;
      var g = el('g', {class: 'ln-area', 'data-ln': id, filter: 'url(#lnSombra)'}, rod);
      el('rect', {x: x-w/2, y: y-h/2, width: w, height: h, rx: 1, fill: '#fff', stroke: COLOR[id], 'stroke-width': .35}, g);
      for(var i=1; i<8; i++){
        if(vert) el('line', {x1: x-w/2+.7, x2: x+w/2-.7, y1: y-h/2+i*h/8, y2: y-h/2+i*h/8, stroke: COLOR[id], 'stroke-width': .22, 'stroke-opacity': .8}, g);
        else el('line', {y1: y-h/2+.7, y2: y+h/2-.7, x1: x-w/2+i*w/8, x2: x-w/2+i*w/8, stroke: COLOR[id], 'stroke-width': .22, 'stroke-opacity': .8}, g);
      }
    });
    svg.addEventListener('click', function(ev){
      var a = ev.target.closest('[data-ln]'); if(a){ abrir(a.dataset.ln); return; }
      var v = ev.target.closest('[data-veh]'); if(v){ abrir(L.veh[v.dataset.veh].etapa); return; }
    });
    cargar(lista, false);
    if(L.mapa) L.mapa({fondo: L.fondo, encima: L.encima, el: el, letrero: letrero, svg: svg, T: T, B: B, XC: XC, H1: H1, montaje: {x: POS.montaje[0], y: POS.montaje[1], x1: DX1, x2: DX2, caja: cajaArea('montaje')}});
    if(!corriendo) arrancar();
    if(document.fonts) document.fonts.ready.then(function(){ if(L) dibujarLetreros(); });
  }

  var ANCHO_MAPA = {armado: 60, revision: 60, reparacion: 36, montaje: 40, detallado: 40, revision_final: 54, listo: 56};
  function cajaArea(id){
    var x = POS[id][0], y = POS[id][1], lado = POS[id][2];
    if(MAPA){
      var w = ANCHO_MAPA[id];
      if(lado==='arriba') return {x: x-w/2, y: 0, w: w, h: H1};
      if(lado==='abajo') return {x: x-w/2, y: B-H2, w: w, h: H2};
      if(lado==='lateral') return {x: x-w/2, y: RY-20, w: w, h: 20};
      return {x: x-w/2, y: DY0-H3, w: w, h: H3};
    }
    if(lado==='arriba') return {x: x-13, y: y-9, w: 26, h: 26};
    if(lado==='abajo') return {x: x-11.5, y: y-17, w: 23, h: 26};
    if(lado==='lateral') return {x: x-14, y: y-14, w: 28, h: 19};
    return {x: x-13, y: y-9, w: 26, h: 15};   // Montaje (desvío)
  }
  function lugares(id){
    var x = POS[id][0], y = POS[id][1], lado = POS[id][2], res = [];
    if(MAPA){
      // Rejilla dentro del recuadro, del lado contrario a la banda (los vehículos van 1.6 veces más grandes)
      var c = cajaArea(id), dx = 10.5, dy = 6.6, cols = Math.max(1, Math.floor((c.w - 3) / dx)), filas = Math.max(1, Math.floor((c.h - 6) / dy));
      var x0 = c.x + (c.w - (cols - 1) * dx) / 2, abajo = lado==='abajo' || lado==='lateral' || lado==='desvio';
      for(var f = 0; f < filas; f++) for(var k = 0; k < cols; k++)
        res.push([x0 + k*dx, abajo ? c.y + c.h - 6 - f*dy : c.y + 6 + f*dy]);
      return res;
    }
    if(lado==='arriba') [7.5, 13.5].forEach(function(fy){ [-7, 0, 7].forEach(function(fx){ res.push([x+fx, y+fy]) }) });
    else if(lado==='abajo') [-7.5, -13.5].forEach(function(fy){ [-6.5, 0, 6.5].forEach(function(fx){ res.push([x+fx, y+fy]) }) });
    else if(lado==='lateral') [-7, 0, 7].forEach(function(fx){ res.push([x+fx, y-8]) });
    else [[-6, 0], [6, 0], [0, 0], [-6, 4.5], [6, 4.5]].forEach(function(d){ res.push([x+d[0], y+d[1]]) });
    return res;
  }
  var GIRO = {arriba: 0, abajo: 180, desvio: 180, lateral: 0};
  function cupo(id, n){ var c = lugares(id).length; return MAPA && n > c ? c - 1 : c }
  function atender(h){ return h.faltantes || h.no_paso }
  var DIAS_LARGO = 5;   // desde cuántos días en el mismo paso lleva aro amarillo (1-dic-2026; se puede cambiar)
  function muchosDias(h){ return h.etapa!=='listo' && h.etapa_desde && (Date.now() - new Date(h.etapa_desde).getTime())/864e5 >= DIAS_LARGO }

  // ---------------------------------------------------------------- Datos
  function cargar(lista, animar){
    L.lista = lista;
    var vivos = {};
    lista.forEach(function(h){
      vivos[h.id] = true;
      var v = L.veh[h.id];
      if(!v){
        // Uno nuevo entra por el principio de la banda y se acomoda en su área
        v = L.veh[h.id] = {id: h.id, etapa: h.etapa};
        v.g = motocarro(h);
        var ini = animar ? [X0, 0] : lugares(h.etapa)[0];
        v.x = ini[0]; v.y = ini[1]; v.r = 0;
      }
      v.h = h;
      if(v.etapa !== h.etapa){ v.ir = ruta(v.etapa, h.etapa); v.anim = true; v.etapa = h.etapa; }
      // Aro rojo: hay que atenderlo; aro amarillo: lleva muchos días en el mismo paso (1-dic-2026)
      var aro = v.g.querySelector('.ln-aro'), largo = !atender(h) && muchosDias(h);
      aro.setAttribute('opacity', atender(h) || largo ? 1 : 0); aro.setAttribute('stroke', largo ? '#e0a92c' : '#e5533d');
    });
    Object.keys(L.veh).forEach(function(id){
      if(vivos[id]) return;
      var v = L.veh[id];
      // Salió de producción (regresó a En espera de armado): se va por el principio de la banda y desaparece
      if(animar && v.etapa==='armado'){ v.ir = [p('armado'), [X0, 0]]; v.anim = true; v.borrar = true; v.etapa = 'fuera'; }
      else { v.g.remove(); delete L.veh[id]; }
    });
    acomodar(animar);
    dibujarLetreros(); pintarPanel();
  }
  function refrescar(){
    if(!L || !document.body.contains(L.caja)) return;
    H.rpc('inv_produccion', {p_bodega: E.verBodega}).then(function(l){ cargar(l, true) })
      .catch(function(err){ H.prod.aviso('No se pudo', H.mensaje(err)); });
  }
  function acomodar(animar){
    Object.keys(POS).forEach(function(id){
      var ls = lugares(id);
      var vs = Object.keys(L.veh).map(function(k){ return L.veh[k] }).filter(function(v){ return v.etapa===id && !v.borrar })
        .sort(function(a, b){ return (atender(b.h)?1:0) - (atender(a.h)?1:0) || String(a.h.etapa_desde).localeCompare(String(b.h.etapa_desde)) });
      vs.forEach(function(v, i){
        // En el mapa, si no caben, el último lugar es para el "+N" (1-dic-2026)
        v.g.style.display = i < cupo(id, vs.length) ? '' : 'none';
        if(v.anim) return;   // al llegar a su estación se acomoda en su lugar
        var dest = ls[i % ls.length];
        if(animar) v.ir = [dest.slice()];
        else { v.x = dest[0]; v.y = dest[1]; v.r = GIRO[POS[id][2]]; poner(v); }
      });
    });
  }
  function motocarro(h){
    var c = H.prod.colorHex(h.color_id) || '#bbb';
    var g = el('g', {class: 'ln-veh', 'data-veh': h.id, filter: 'url(#lnSombraVeh)'}, L.capaVeh);
    el('rect', {x: -2.5, y: -1.2, width: 5, height: 2.4, rx: .5, fill: '#3a3a3d'}, g);
    el('rect', {x: -2.4, y: -1.15, width: 2.9, height: 2.3, rx: .35, fill: h.especial ? '#f7f7f4' : c, stroke: 'rgba(0,0,0,.18)', 'stroke-width': .12}, g);
    // Sin cabina (pedido del usuario, 28-nov-2026): se quitó la cabina con su parabrisas; queda el chasis al frente
    el('circle', {class: 'ln-aro', r: 3.3, fill: 'none', stroke: '#e5533d', 'stroke-width': .4, 'stroke-dasharray': '1 .6', opacity: 0}, g);
    return g;
  }
  function poner(v){ v.g.setAttribute('transform', 'translate('+v.x+' '+v.y+') rotate('+v.r+')'+(MAPA ? ' scale(1.6)' : '')) }
  function arrancar(){
    corriendo = true;
    var antes = performance.now();
    function paso(ahora){
      var dt = Math.min((ahora - antes)/1000, .05); antes = ahora;
      if(L && document.body.contains(L.caja)) Object.keys(L.veh).forEach(function(k){
        var v = L.veh[k]; if(!v.ir || !v.ir.length) return;
        var t = v.ir[0], dx = t[0]-v.x, dy = t[1]-v.y, d = Math.hypot(dx, dy), vel = 38*dt;
        if(d > .05){ var ang = Math.atan2(dy, dx)*180/Math.PI, dif = ((ang - v.r + 540) % 360) - 180; v.r += dif*Math.min(1, dt*14); }
        if(d <= vel){
          v.x = t[0]; v.y = t[1]; v.ir.shift();
          if(!v.ir.length){
            if(v.borrar){ v.g.remove(); delete L.veh[k]; return; }
            v.r = GIRO[POS[v.etapa][2]]; if(v.anim){ v.anim = false; acomodar(true); }
          }
        } else { v.x += dx/d*vel; v.y += dy/d*vel; }
        poner(v);
      });
      requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
  }

  // ---------------------------------------------------------------- Letreros (nombre y conteo; en rojo los que hay que atender)
  function dibujarLetreros(){
    if(!L) return;
    var capa = L.letreros, S = L.S; capa.innerHTML = '';
    Object.keys(POS).forEach(function(id){
      var c = cajaArea(id), lado = POS[id][2], g = el('g', {class: 'ln-area', 'data-ln': id}, capa), n, rojos = 0, txtRojo = '';
      var vs = L.lista.filter(function(h){ return h.etapa===id }); n = vs.length;
      var f = vs.filter(function(h){ return h.faltantes }).length, np = vs.filter(function(h){ return h.no_paso }).length;
      if(f){ rojos = f; txtRojo = f + (f>1 ? ' faltan' : ' falta'); }
      else if(np){ rojos = np; txtRojo = np + (np>1 ? ' no pasaron' : ' no pasó'); }
      var rama = lado==='desvio', lat = lado==='lateral';
      var x0 = c.x + 1.2, y0 = lat ? c.y - 1.5 : lado==='abajo' ? c.y + c.h + 3.2*S : c.y - 2;
      // Abajo va más separado de la banda para que el ícono no la toque (2-dic-2026)
      if(MAPA) y0 = lado==='arriba' ? -4.4 : lado==='abajo' ? B + 10 : c.y - 1.8;
      var cx = letrero(g, x0, y0, MAPA && id!=='montaje' ? nombreEtapa(id) : (H.prod.etapa(id).corto || nombreEtapa(id)), n, false, MAPA ? id : null);
      if(rojos){
        // Abajo no cabe a un lado (se encima con el de junto): va en un segundo renglón
        // En el mapa abajo sí cabe a un lado (debajo se saldría del muro)
        var dos = lado==='abajo' && !MAPA;
        var w = (txtRojo.length * .78 + 1.6)*S, rx = dos ? x0 : cx + 2.6*S, ry = dos ? y0 + 1.6*S : y0 - 2.35*S;
        el('rect', {x: rx, y: ry, width: w, height: 3*S, rx: 1.5*S, fill: '#e5533d'}, g);
        el('text', {class: 'ln-falta', x: rx + w/2, y: ry + 1.5*S}, g).textContent = txtRojo;
      }
      var sub = MAPA ? '' : lat ? 'no pasaron la revisión' : rama ? 'solo especiales' : id==='revision' ? 'mecánica y activación' : '';
      if(sub) el('text', {class: 'ln-sub', x: x0, y: y0+2.1*S}, g).textContent = sub;
      // Si hay más vehículos de los que caben dibujados, "+N" en la esquina del área
      var ocultos = n - cupo(id, n);
      if(ocultos > 0){
        var tx = '+'+ocultos, ww = (tx.length * 1.2 + 2)*S, bx = c.x + c.w - ww - .8, by = lado==='abajo' ? c.y + .8 : c.y + c.h - 3.8*S;
        if(MAPA){ var ul = lugares(id), lu = ul[ul.length - 1]; bx = lu[0] - ww/2; by = lu[1] - 1.5*S; }
        el('rect', {x: bx, y: by, width: ww, height: 3*S, rx: 1.5*S, class: 'ln-mas'}, g);
        el('text', {class: 'ln-mas-t', x: bx + ww/2, y: by + 1.5*S}, g).textContent = tx;
      }
    });
    L.svg.querySelectorAll('.ln-area').forEach(function(a){ a.classList.toggle('sel', a.dataset.ln===L.abierta) });
  }
  // Nombre del área y su conteo en una bolita; con alerta, un "!" amarillo que salta (lo usa también el mapa). Regresa el centro de la bolita.
  function letrero(g, x0, y0, nombre, n, alerta, ico){
    var S = L.S;
    if(ico && ICO_ETAPA[ico]){
      // Ícono del proceso antes del nombre (1-dic-2026, pedido del usuario), en un circulito de su color
      var t0 = 3.6*S;
      el('circle', {cx: x0 + t0/2, cy: y0 - t0/2 + .3, r: t0/2 + .9, fill: COLOR[ico], 'fill-opacity': .16}, g);
      var sv = el('svg', {x: x0, y: y0 - t0 + .3, width: t0, height: t0, viewBox: '0 0 24 24', fill: 'none', stroke: COLOR[ico], 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, g);
      sv.innerHTML = ICO_ETAPA[ico];
      x0 += t0 + 2.2;
    }
    var t = el('text', {class: 'ln-nombre', x: x0, y: y0}, g); t.textContent = nombre;
    var cx = x0 + t.getComputedTextLength() + 2.2*S;
    if(n==null) return cx;
    el('rect', {x: cx-1.7*S, y: y0-2.35*S, width: 3.4*S, height: 3*S, rx: 1.5*S, class: n ? 'ln-pill' : 'ln-pill cero'}, g);
    el('text', {class: 'ln-cuenta', x: cx, y: y0-.85*S}, g).textContent = n;
    if(alerta){
      var a = el('g', {class: 'mp-salta'}, el('g', {transform: 'translate('+(cx+4.4*S)+' '+(y0-1.2*S)+')'}, g));
      el('circle', {r: 2*S, fill: '#f2b53a', stroke: '#fff', 'stroke-width': .4}, a);
      el('text', {class: 'mp-excl', y: .95*S, style: 'font-size:'+(2.8*S)+'px'}, a).textContent = '!';
    }
    return cx;
  }

  // ---------------------------------------------------------------- Panel de arriba: los vehículos del área con sus pasos
  function abrir(id){
    if(L.lateral && L.abierta===id){ cerrar(); return; }
    L.abierta = (L.abierta===id ? null : id); dibujarLetreros(); pintarPanel();
    // "Atrás" del navegador cierra el panel lateral
    if(L.lateral && L.abierta && !(history.state && history.state.lnPanel)) history.pushState(Object.assign({}, history.state, {lnPanel: true}), '');
  }
  function cerrar(){
    if(!L || !L.abierta) return;
    if(L.lateral && history.state && history.state.lnPanel){ history.back(); return; }
    L.abierta = null; dibujarLetreros(); pintarPanel();
  }
  window.addEventListener('popstate', function(){
    if(L && L.lateral && L.abierta && !(history.state && history.state.lnPanel) && document.body.contains(L.caja)){ L.abierta = null; dibujarLetreros(); pintarPanel(); }
  });
  document.addEventListener('keydown', function(e){
    if(e.key!=='Escape' || !L || !L.lateral || !L.abierta || !document.body.contains(L.caja)) return;
    if(document.documentElement.classList.contains('hoja-on')) return;
    var insp = document.getElementById('insp'); if(insp && insp.classList.contains('on')) return;
    cerrar();
  });
  // La estación de antes y la de después en el orden de la línea
  function vecinas(id){
    var l = H.prod.ETAPAS, i = l.map(function(x){ return x.id }).indexOf(id);
    return [i > 0 ? l[i-1] : null, i > -1 && i < l.length-1 ? l[i+1] : null];
  }
  function irA(id){ if(!id || !L) return; L.abierta = id; dibujarLetreros(); pintarPanel(); if(L.panel) L.panel.scrollTop = 0; }
  // Flechas del teclado: ← → cambian de estación con el panel abierto
  document.addEventListener('keydown', function(e){
    if((e.key!=='ArrowLeft' && e.key!=='ArrowRight') || !L || !L.abierta || !document.body.contains(L.caja)) return;
    if(document.documentElement.classList.contains('hoja-on') || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target||{}).tagName||'')) return;
    var insp = document.getElementById('insp'); if(insp && insp.classList.contains('on')) return;
    var v = vecinas(L.abierta)[e.key==='ArrowLeft' ? 0 : 1]; if(v){ e.preventDefault(); irA(v.id); }
  });
  function alTerminar(id, msg){ H.prod.refrescarCuentas(); if(msg) H.avisar(msg); refrescar(); }
  function pintarPanel(){
    if(!L || !L.panel) return;
    var id = L.abierta, P = H.prod, escribe = H.puedeEscribir();
    // Sin área abierta no se muestra nada: la pista "Pica un área…" quitaba espacio (pedido del usuario, 26-nov-2026)
    L.panel.hidden = !id; if(L.velo) L.velo.hidden = !id;
    if(!id){ L.panel.innerHTML = ''; return; }
    var html = '<div class="ln-cab"><span class="ln-ico" style="background:'+COLOR[id]+'"></span><b>'+esc(nombreEtapa(id))+'</b>';
    var vs = L.lista.filter(function(h){ return h.etapa===id })
      .sort(function(a, b){ return (atender(b)?1:0) - (atender(a)?1:0) || String(a.etapa_desde).localeCompare(String(b.etapa_desde)) });
    // Flechas para pasar a la estación de antes o de después, sin pestañas (pedido del usuario, 1-dic-2026)
    var vec = vecinas(id), flecha = function(e, dir){
      return '<button type="button" class="ln-fl" data-lp="ir" data-ir="'+(e ? e.id : '')+'"'+(e ? ' title="'+esc(e.nombre)+'" aria-label="'+(dir<0 ? 'Anterior: ' : 'Siguiente: ')+esc(e.nombre)+'"' : ' disabled aria-hidden="true"')+'>'+
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(dir<0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7')+'"/></svg></button>';
    };
    html += '<small>'+vs.length+(vs.length===1 ? ' vehículo' : ' vehículos')+'</small>'+
      '<span class="ln-fls">'+flecha(vec[0], -1)+flecha(vec[1], 1)+'</span><button type="button" class="t-x" data-lp="cerrar" aria-label="Cerrar">✕</button></div>';
    // La producción empieza en Armado: de aquí se mete un vehículo de una orden
    if(id==='armado' && escribe) html += '<div class="botones" style="margin:0 0 6px"><button type="button" class="btn prin" data-lp="entrar">+ Entrar a producción</button></div>';
    if(!vs.length) html += '<p class="ln-pista">No hay vehículos en esta área.</p>';
    html += '<div class="ln-filas">'+vs.map(function(h){
      var r = P.rutaDe(h), i = P.indice(h), ant = P.anterior(h);
      // Pasos con ícono (1-dic-2026): solo el paso actual lleva su nombre; los demás, el ícono (el nombre sale al pasar el mouse).
      // El anterior regresa y el siguiente avanza (pedido del usuario: poder seleccionar los pasos)
      var pasos = r.map(function(x, k){
        var cl = k < i ? 'hecho' : k===i ? (atender(h) ? 'ahora falta' : 'ahora') : '';
        var accion = !escribe ? '' : (k===i-1 ? 'regresar' : (k===i+1 && !atender(h) && h.etapa!=='revision' && h.etapa!=='revision_final' && !(h.etapa==='armado' && !h.serie) && !(h.etapa==='montaje' && !P.tallerListo(h)) ? 'avanzar' : ''));
        var tit = accion==='regresar' ? 'Regresar a '+x.nombre : accion==='avanzar' ? 'Pasar a '+x.nombre : x.nombre;
        return '<button type="button" class="ln-paso '+cl+(accion ? ' accion' : '')+(k===i ? ' con-nombre' : '')+'" title="'+esc(tit)+'" aria-label="'+esc(tit)+'" '+
          (accion ? 'data-lp="'+accion+'" data-id="'+h.id+'"' : 'disabled')+'>'+icoEtapa(x.id)+(k===i ? '<span>'+esc(x.nombre)+'</span>' : '')+'</button>';
      }).join('<span class="ln-sep"></span>');
      var t = P.textoPaso(h), bot = '';
      if(escribe){
        if(t) bot += '<button type="button" class="btn prin" data-lp="paso" data-id="'+h.id+'">'+esc(t)+'</button>';
        if(h.etapa==='revision_final' && !h.faltantes) bot += '<button type="button" class="btn" data-lp="nopasa" data-id="'+h.id+'">No pasa</button>';
      }
      // Menú ⋯ de la esquina (pedido del usuario, 1-dic-2026): Ver ficha y Regresar
      var menu = '<span class="tc-menu"><button type="button" class="tc-mas" data-tc-menu aria-haspopup="true" aria-expanded="false" aria-label="Más opciones">'+ICO_MAS+'</button>'+
        '<span class="tc-pop" role="menu" hidden><button type="button" role="menuitem" data-lp="ficha" data-id="'+h.id+'">Ver ficha</button>'+
        (escribe ? '<button type="button" role="menuitem" data-lp="regresar" data-id="'+h.id+'">↩ Regresar a '+esc(ant ? ant.nombre : 'En espera de armado')+'</button>' : '')+'</span></span>';
      // Lo de "Showroom SR-3" ya va en el nombre; solo se repite si el vehículo ya tiene serie (entonces el nombre es la serie)
      // Showroom y Existencia se nombran por el vehículo con su etiqueta (5-dic-2026); el cliente, por su remisión
      var cli = P.esCliente(h.venta), titulo = h.serie ? 'Serie '+h.serie : cli ? P.idVeh(h) : P.nombreVeh(h);
      var detalle = [h.serie && cli ? P.paraDe(h) : '', h.serie || cli ? P.nombreVeh(h) : '', h.venta && h.venta.especial_que ? h.venta.especial_que : ''].filter(Boolean).join(' · ');
      return '<div class="ln-vh'+(atender(h) ? ' atender' : '')+'"><div class="ln-vh-1">'+icoVeh(h)+
        '<span class="ln-vh-txt"><b><span class="pt" style="background:'+(P.colorHex(h.color_id)||'#bbb')+'"></span>'+esc(titulo)+(cli ? '' : P.etqPara(h.venta))+'</b>'+
        '<span class="ln-n">'+esc(detalle)+'</span>'+
        ((h.faltantes || h.no_paso || h.mecanica_pendiente || (h.etapa==='montaje' && !P.tallerListo(h))) ? '<span class="ln-etqs">'+
        (h.faltantes ? '<span class="etq rojo chica">Faltan piezas</span>' : '')+(h.no_paso ? '<span class="etq rojo chica">No pasó la revisión final</span>' : '')+(h.mecanica_pendiente ? '<span class="etq pend chica">Falta mecánica</span>' : '')+
        (h.etapa==='montaje' && !P.tallerListo(h) ? '<span class="etq pend chica">Sus aditamentos van en '+esc(H.tallerEtapa ? H.tallerEtapa(h.taller).nombre : h.taller)+'</span>' : '')+'</span>' : '')+
        '</span><span class="dias'+(!atender(h) && muchosDias(h) ? ' largo' : '')+'">'+esc(P.dias(h.etapa_desde))+'</span>'+menu+'</div>'+
        '<div class="ln-pasos">'+pasos+'</div>'+(bot ? '<div class="botones">'+bot+'</div>' : '')+'</div>';
    }).join('')+'</div>';
    L.panel.innerHTML = html;
  }
  function alClicPanel(ev){
    var b = ev.target.closest('[data-lp]'); if(!b) return;
    var pop = b.closest('.tc-pop'); if(pop){ pop.hidden = true; }
    var a = b.dataset.lp, P = H.prod, h = L.lista.filter(function(x){ return x.id===+b.dataset.id })[0];
    if(a==='ir'){ irA(b.dataset.ir); return; }
    if(a==='cerrar'){ cerrar(); return; }
    if(a==='entrar'){ P.entrar(null, function(){ refrescar() }); return; }
    if(!h) return;
    if(a==='ficha'){ P.abrirFichaVeh(h.id, true); return; }
    if(a==='paso'){ b.disabled = true; P.pasoPrincipal(h, alTerminar); return; }
    if(a==='avanzar'){ b.disabled = true; P.avanzar(h, {}, alTerminar); return; }
    if(a==='nopasa'){ P.noPasa(h, alTerminar); return; }
    if(a==='regresar'){ P.regresar(h, alTerminar); return; }
  }

  H.linea = {dibujar: dibujar, refrescar: refrescar};
})();
