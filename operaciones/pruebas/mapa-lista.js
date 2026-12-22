/* Mapa y lista al mismo tiempo (14-dic-2026, propuesta pedida por el usuario con un dibujo suyo).
   A la izquierda la bodega de pie: la línea sube por la izquierda (Armado → Revisión), cruza arriba y baja por la derecha
   (Detallado y pintura → Revisión final → Listo). Reparación y Montaje son desvíos de la banda; Herrería va en medio y baja a Montaje.
   A la derecha la lista de una estación a la vez, con flechas para pasar a la siguiente (14-dic-2026, pedido del usuario);
   la estación escogida se marca en el mapa. */
(function(){
'use strict';
var B = BMA, X = UIx, ico = X.ico, esc = X.esc;

// Plano (14-dic-2026, prueba pedida por el usuario): arriba, a todo lo ancho, Herrería con su propio flujo (H → P → F → ✓) que baja a Montaje;
// abajo la línea: sube por la izquierda (Armado → Revisión → Reparación), cruza y baja por la derecha (Detallado y pintura → Revisión final → Listo).
// Cada estación lleva 3 filas por 10 columnas de vehículos (máximo 30 a la vista; si hay más, el último lugar dice +N).
var CW = 42, CH = 60, COLS, FILAS, SW, SH;
// El plano es más alto para que quepa Por armar abajo de Armado (pedido del usuario, 14-dic-2026)
var BL, BANDA_Y, ALTO, WMIN;
var EST = {
  // Reparación a la mitad (5 x 3), pegada a la banda: no todos pasan por ahí (pedido del usuario, 14-dic-2026)
  reparacion:{color:'#E5484D', nombre:'Reparación', cols:5},
  revision:  {color:'#3AA17E', nombre:'Revisión', sub:'mecánica y activación', largo:'Revisión, mecánica y activación'},
  armado:    {color:'#E8834A', nombre:'Armado'},
  orden:     {color:'#5B8DEF', nombre:'Por armar', ico:'inbox'},
  pintura:   {color:'#E7698A', nombre:'Detallado y pintura'},
  final:     {color:'#3F9F5D', nombre:'Revisión final'},
  listo:     {color:'#6B7280', nombre:'Listo'},
  montaje:   {color:'#8A8F98', nombre:'Montaje'}
};
/* Dos formas del plano (22-dic-2026, pedido del usuario: en laptop se veía muy chico). En pantalla grande, la de siempre con la lista al lado.
   En laptop (900 a 1599 px) es más ancho y menos alto (2 filas x 15 en vez de 3 x 10: caben los mismos 30), usa todo el ancho
   y la lista sale encima, a la derecha, al picar una estación. */
var LAP = null, HBH, MY1, MY2, REP_IN, REP_OUT;
function esLap(){ return window.innerWidth >= 900 && window.innerWidth < 1600 }
function forma(lap){
  if(LAP === lap) return;
  LAP = lap; COLS = lap ? 15 : 10; FILAS = lap ? 2 : 3;
  SW = 32 + COLS * CW - 10; SH = 66 + FILAS * CH + 2; BL = 20 + SW + 30;
  BANDA_Y = lap ? 336 : 400; ALTO = lap ? 1226 : 1580; WMIN = lap ? 2180 : 1540; HBH = lap ? 150 : 214;
  MY1 = lap ? 446 : 540; MY2 = lap ? 670 : 830; REP_IN = lap ? 498 : 610; REP_OUT = lap ? 414 : 500;
  var y = lap ? {reparacion:362, revision:574, armado:802, orden:1014, pintura:362, final:574, listo:802, montaje:466}
    : {reparacion:430, revision:704, armado:994, orden:1270, pintura:430, final:704, listo:994, montaje:560};
  Object.keys(y).forEach(function(k){ EST[k].y = y[k]; EST[k].h = SH + (k === 'revision' || k === 'final' ? 16 : 0) });
  EST.reparacion.cols = lap ? 7 : 5;
  PREV = {}; PREVA = {};
}
// En laptop la lista está cerrada hasta que se pica una estación
var ABIERTA = false, QANT = '';
function marcada(k){ return SEL.area === k && (!LAP || ABIERTA) }
var ORDEN = ['orden', 'armado', 'revision', 'reparacion', 'pintura', 'montaje', 'final', 'listo'];
// Las flechas de la lista se mueven solo dentro de su flujo: la línea o Herrería (pedido del usuario)
var CICLO = ['orden', 'armado', 'revision', 'reparacion', 'pintura', 'montaje', 'final', 'listo'];
var CICLO_H = ['h-porhacer', 'h-herreria', 'h-pintura', 'h-forrado', 'h-listo'];
function ciclo(){ return SEL.area.indexOf('h-') === 0 ? CICLO_H : CICLO }
// Herrería de izquierda a derecha: Herrería, Pintura, Forrado y Listo para montar
var PASOS_T = [['porhacer', '', 'Por hacer', '#5B8DEF'], ['herreria', 'H', 'Herrería', '#6C7A91'], ['pintura', 'P', 'Pintura', '#E7698A'], ['forrado', 'F', 'Forrado', '#9A6EE0'], ['listo', '✓', 'Para montar', '#3F9F5D']];
PASOS_T.forEach(function(p){ EST['h-' + p[0]] = {color:p[3], nombre:p[2], largo:p[0] === 'herreria' ? 'Herrería' : 'Herrería · ' + p[2], icoT:p[0]} });
var ICO_T = {
  porhacer:'<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  herreria:'<path d="M7 10H6a4 4 0 0 1-4-4 1 1 0 0 1 1-1h4"/><path d="M7 5a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1 7 7 0 0 1-7 7H8a1 1 0 0 1-1-1z"/><path d="M9 12v5M15 12v5"/><path d="M5 20a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3 1 1 0 0 1-1 1H6a1 1 0 0 1-1-1"/>',
  forrado:'<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  pintura:'<rect x="2" y="2" width="16" height="6" rx="2"/><path d="M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="8" y="16" width="4" height="6" rx="1"/>',
  listo:'<path d="m16 16 2 2 4-4"/><path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"/><path d="m7.5 4.27 9 5.15"/><path d="M3.29 7 12 12l8.71-5"/><path d="M12 22V12"/>'
};
function icoT(k, x, y, t, color, clase){
  return '<svg' + (clase ? ' class="' + clase + '"' : '') + ' x="' + x + '" y="' + y + '" width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + ICO_T[k] + '</svg>';
}

var SEL = {area:'armado', veh:null};
/* El vehículo se ve moverse por la banda cuando cambia de estación (pedido del usuario, 14-dic-2026, como en la app de antes).
   CUR = dónde se dibujó cada uno ahora; PREV = dónde estaba la vez anterior. */
var CUR = {}, PREV = {}, G = {};
// Lo mismo para los aditamentos de Herrería (CURA/PREVA) y el camino de su banda a Montaje (GH)
var CURA = {}, PREVA = {}, GH = null;
var IZQ = {orden:1, armado:1, revision:1, reparacion:1};
// Los puntos de la banda por donde entra o sale cada estación (de la estación hacia la línea)
function salida(k, entra){
  var e = EST[k], cy = e.y + e.h / 2;
  if(k === 'reparacion') return [{x:G.RX, y:entra ? REP_IN : REP_OUT}, {x:G.BL, y:entra ? REP_IN : REP_OUT}];
  if(k === 'montaje') return [{x:G.BR - 22, y:MY1}, {x:G.BR, y:MY1}];
  return [{x:IZQ[k] ? G.BL : G.BR, y:cy}];
}
function ruta(a, b){
  var pa = salida(a), pb = salida(b, true).slice().reverse(), r = pa.slice();
  if(!!IZQ[a] !== !!IZQ[b]){
    var xa = IZQ[a] ? G.BL : G.BR, xb = IZQ[b] ? G.BL : G.BR;
    r.push({x:xa, y:G.Y}, {x:xb, y:G.Y});
  }
  return r.concat(pb);
}
function largoDe(pts){ var l = 0; for(var i = 1; i < pts.length; i++) l += Math.abs(pts[i].x - pts[i - 1].x) + Math.abs(pts[i].y - pts[i - 1].y); return l }
function cuadros(pts, f){ var l = largoDe(pts), h = 0; return pts.map(function(p, i){ if(i) h += Math.abs(p.x - pts[i - 1].x) + Math.abs(p.y - pts[i - 1].y); return {transform:'translate(' + p.x + 'px,' + p.y + 'px)', offset:l ? h / l : i / (pts.length - 1), opacity:f ? f(i, pts.length) : 1} }) }
/* Al montar (pedido del usuario, 14-dic-2026): el aditamento que estaba en "Para montar" baja por su banda hasta Montaje
   y desaparece; cuando llega, su vehículo pasa de Montaje a Revisión final. Regresa cuánto espera el vehículo. */
function viajeAditamentos(svg){
  var espera = {};
  if(!GH) return espera;
  Object.keys(PREVA).forEach(function(id){
    var a = PREVA[id]; if(CURA[id] || a.etapa !== 'listo' || !a.veh) return;
    var cx = a.x + a.w / 2, cy = a.y + a.h / 2;
    var pts = [{x:cx, y:cy}, {x:GH.xo, y:cy}, {x:GH.xo, y:GH.by}, {x:GH.mx, y:GH.by}, {x:GH.mx, y:GH.my + 30}]
      .map(function(p){ return {x:p.x - a.w / 2, y:p.y - a.h / 2} });
    var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'mv-adv');
    g.innerHTML = '<rect x="3" y="0" width="' + (a.w - 6) + '" height="' + (a.h - 4) + '" rx="7" fill="var(--surface)" stroke="#7C5CC4" stroke-width="3"/>' + window.Vistas.svgAdit(a.nombre, 6, 3, a.w - 12, a.h - 10);
    svg.appendChild(g);
    var d = Math.min(6000, 1400 + largoDe(pts) * 2.6);
    var an = g.animate(cuadros(pts, function(i, n){ return i === n - 1 ? 0 : 1 }), {duration:d, easing:'ease-in-out', fill:'forwards'});
    an.onfinish = an.oncancel = function(){ g.remove() };
    if(a.veh) espera[a.veh] = d;
  });
  return espera;
}
function animar(svg){
  if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches){ PREV = CUR; PREVA = CURA; return }
  var espera = viajeAditamentos(svg);
  PREVA = CURA;
  Object.keys(CUR).forEach(function(id){
    var a = PREV[id], b = CUR[id]; if(!a || a.k === b.k || !EST[a.k] || !EST[b.k]) return;
    var g = svg.querySelector('.mv-v[data-mv="' + id + '"]'); if(!g) return;
    // El motocarro (30 x 48) va centrado sobre la banda
    var pts = [{x:a.x, y:a.y}].concat(ruta(a.k, b.k).map(function(p){ return {x:p.x - 15, y:p.y - 24} }), [{x:b.x, y:b.y}]);
    var largo = 0; for(var i = 1; i < pts.length; i++) largo += Math.abs(pts[i].x - pts[i - 1].x) + Math.abs(pts[i].y - pts[i - 1].y);
    var hecho = 0, frames = pts.map(function(p, i){ if(i) hecho += Math.abs(p.x - pts[i - 1].x) + Math.abs(p.y - pts[i - 1].y); return {transform:'translate(' + p.x + 'px,' + p.y + 'px)', offset:largo ? hecho / largo : i / (pts.length - 1)} });
    g.classList.add('viaja'); svg.appendChild(g);   // encima de todo mientras viaja
    var an = g.animate(frames, {duration:Math.min(7000, 1600 + largo * 2.6), easing:'ease-in-out', delay:espera[id] || 0, fill:'backwards'});
    an.onfinish = an.oncancel = function(){ g.classList.remove('viaja') };
  });
  PREV = CUR;
}   // la estación de la lista (siempre hay una) y el vehículo marcado

function icono(nombre, x, y, t, color){
  return ico(nombre).replace('<svg class="i"', '<svg class="mv-ic" x="' + x + '" y="' + y + '" width="' + t + '" height="' + t + '" style="color:' + color + '"');
}
function vehiculo(v, x, y){
  var sel = SEL.veh === v.id; CUR[v.id] = {x:x, y:y, k:estDe(v)};
  return '<g class="mv-v' + (sel ? ' sel' : '') + '" data-mv="' + v.id + '" transform="translate(' + x + ' ' + y + ')">' +
    '<rect class="aro" x="-5" y="-5" width="40" height="58" rx="9"/>' +
    X.arriba(v).replace('<svg class="top-v"', '<svg x="0" y="0" width="30" height="48"') + '<title>' + esc(B.corto(v) + ' · ' + B.nombreVeh(v)) + '</title></g>';
}
// Los vehículos de una estación en rejilla de 3 x 10; si no caben, el último lugar dice +N
function rejilla(vs, x, y, cols){
  var nc = cols || COLS, cupo = nc * FILAS, s = '', ver = vs.length > cupo ? vs.slice(0, cupo - 1) : vs;
  ver.forEach(function(v, i){ s += vehiculo(v, x + (i % nc) * CW, y + Math.floor(i / nc) * CH) });
  if(vs.length > cupo){ var i = cupo - 1; s += '<text class="mv-mas" x="' + (x + (i % nc) * CW + 15) + '" y="' + (y + Math.floor(i / nc) * CH + 30) + '">+' + (vs.length - ver.length) + '</text>' }
  return s;
}
// La estación escogida se marca: orilla gruesa de su color y un halo
function caja(k, x, y, w, h, color, base){
  var on = marcada(k);
  return (on ? '<rect class="mv-halo" x="' + (x - 9) + '" y="' + (y - 9) + '" width="' + (w + 18) + '" height="' + (h + 18) + '" rx="26" stroke="' + color + '"/>' : '') +
    '<rect class="mv-fondo" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="18" fill="' + color + '" fill-opacity="' + (on ? .24 : base) + '" stroke="' + color + '" stroke-opacity="' + (on ? 1 : .45) + '" stroke-width="' + (on ? 6 : 2) + '"/>';
}
function conteo(x, y, n){ return '<g transform="translate(' + x + ' ' + y + ')"><circle r="18" fill="' + (n ? '#1D1D1F' : '#C7C7CC') + '"/><text class="mv-n" y="7">' + n + '</text></g>' }
function estacion(k, vs){
  var e = EST[k], on = marcada(k), w = anchoEst(k);
  var s = '<g class="mv-z' + (on ? ' on' : '') + '" data-mvz="' + k + '">' + caja(k, e.x, e.y, w, e.h, e.color, .1) +
    icono(e.ico || B.fase(k).ico, e.x + 14, e.y + 14, 30, e.color) +
    '<text class="mv-t" x="' + (e.x + 52) + '" y="' + (e.y + 38) + '">' + esc(e.nombre) + '</text>' +
    (e.sub ? '<text class="mv-st" x="' + (e.x + 52) + '" y="' + (e.y + 62) + '">' + esc(e.sub) + '</text>' : '') +
    conteo(e.x + w - 26, e.y + 30, vs.length);
  return s + rejilla(vs, e.x + 16, e.y + (e.sub ? 82 : 66), e.cols) + '</g>';
}
// Lo programado para hoy también va en Por armar
function estDe(v){ return v.fase === 'plan' ? 'orden' : v.fase }
function anchoEst(k){ return EST[k].cols ? 32 + EST[k].cols * CW - 10 : SW }
// Herrería arriba, a lo ancho: sus cuatro pasos con los dibujos de sus aditamentos; su banda corre debajo y baja a Montaje
function herreria(vs, W){
  var zx = 20, zy = 20, zw = W - 40, gap = 24, np = PASOS_T.length, sw = (zw - 40 - (np - 1) * gap) / np, by = 80, bh = HBH, zh = by + bh + 36;
  var s = '<rect x="' + zx + '" y="' + zy + '" width="' + zw + '" height="' + zh + '" rx="20" fill="#6C7A91" fill-opacity=".05" stroke="#6C7A91" stroke-opacity=".35" stroke-width="2"/>' +
    icono('anvil', zx + 20, zy + 16, 28, '#6C7A91') + '<text class="mv-t" x="' + (zx + 58) + '" y="' + (zy + 39) + '">Herrería</text>' +
    conteo(zx + 58 + (LAP ? 152 : 124), zy + 32, vs.length);
  // La banda empieza en Por hacer; a Para montar le entra una banda que viene de Forrado y le sale otra hacia Montaje (pedido del usuario, 15-dic-2026)
  var x4 = zx + 20 + (np - 1) * (sw + gap), xi = x4 + sw * .3, xo = x4 + sw * .7, c4 = x4 + sw / 2, mx = EST.montaje.x + SW / 2, ly = zy + zh - 16;
  var entra = 'M ' + (zx + 20 + sw / 2) + ' ' + ly + ' H ' + xi + ' V ' + (by + bh);
  var sale = 'M ' + xo + ' ' + (by + bh) + ' V ' + (BANDA_Y - 28) + ' H ' + mx + ' V ' + EST.montaje.y;
  s += '<path class="mv-banda del esp" d="' + entra + '"/><path class="mv-flujo" d="' + entra + '"/>' +
    '<path class="mv-banda del esp" d="' + sale + '"/><path class="mv-flujo" d="' + sale + '"/>';
  GH = {ly:ly, c4:c4, xo:xo, by:BANDA_Y - 28, mx:mx, my:EST.montaje.y};
  PASOS_T.forEach(function(p, k){
    var id = 'h-' + p[0], en = vs.filter(function(t){ return t.etapa === p[0] }), x = zx + 20 + k * (sw + gap), on = marcada(id);
    var cw = 64, ch = 44, cols = Math.max(1, Math.floor((sw - 20) / cw)), filas = Math.floor((bh - 60) / ch), cupo = cols * filas;
    var ver = en.length > cupo ? en.slice(0, cupo - 1) : en, x0 = x + (sw - cols * cw) / 2;
    s += (k < np - 1 ? '<line x1="' + (x + sw / 2) + '" y1="' + (by + bh) + '" x2="' + (x + sw / 2) + '" y2="' + ly + '" stroke="#7C5CC4" stroke-opacity=".85" stroke-width="8"/>' : '') +
      '<g class="mv-z' + (on ? ' on' : '') + '" data-mvz="' + id + '">' + caja(id, x, by, sw, bh, p[3], .1) +
      icoT(p[0], x + 14, by + 12, 26, p[3]) +
      '<text class="mv-t" x="' + (x + 48) + '" y="' + (by + 34) + '">' + esc(p[2]) + '</text>' + conteo(x + sw - 24, by + 26, en.length);
    ver.forEach(function(t, i){
      var ax = x0 + (i % cols) * cw, ay = by + 54 + Math.floor(i / cols) * ch;
      CURA[t.id] = {x:ax, y:ay, w:cw, h:ch, xc:x + sw / 2, etapa:t.etapa, nombre:t.nombre, veh:t.veh ? t.veh.id : null};
      s += '<g><title>' + esc(t.nombre) + '</title><rect x="' + (ax + 3) + '" y="' + ay + '" width="' + (cw - 6) + '" height="' + (ch - 4) + '" rx="7" fill="var(--surface)"/>' + window.Vistas.svgAdit(t.nombre, ax + 6, ay + 3, cw - 12, ch - 10) + '</g>';
    });
    if(en.length > cupo){ var i = cupo - 1; s += '<text class="mv-mas" x="' + (x0 + (i % cols) * cw + cw / 2) + '" y="' + (by + 54 + Math.floor(i / cols) * ch + ch / 2 + 4) + '">+' + (en.length - ver.length) + '</text>' }
    s += '</g>';
  });
  return s;
}

// El plano toma la forma del espacio que hay: alto fijo y el ancho que toque (mínimo WMIN); lo de la derecha se recorre
var LISTA = 600;
function anchoLista(){ return window.innerWidth < 1250 ? 440 : window.innerWidth < 1600 ? 520 : LISTA }
function altoDe(el){ return Math.max(esLap() ? 440 : 520, window.innerHeight - (el.getBoundingClientRect().top + (document.scrollingElement || document.documentElement).scrollTop) - 16) }
function plano(cajaL){
  var W = WMIN;
  if(window.innerWidth >= 900){ var mw = cajaL.clientWidth - (LAP ? 0 : anchoLista() + 14); W = Math.max(WMIN, Math.round(ALTO * mw / altoDe(cajaL))) }
  var BR = W - 20 - SW - 30;
  ['orden', 'armado', 'revision'].forEach(function(k){ EST[k].x = 20 });
  EST.reparacion.x = 20;   // pegada a la izquierda (pedido del usuario, 14-dic-2026)
  ['pintura', 'final', 'listo'].forEach(function(k){ EST[k].x = BR + 30 });
  EST.montaje.x = BR - 40 - SW;
  return {W:W, BR:BR};
}
function dibujar(cajaL, vs, o){
  forma(esLap());
  var P = plano(cajaL), BR = P.BR;
  ULT = [cajaL, vs, o];
  if(!EST[SEL.area] || SEL.area === 'herreria') SEL.area = SEL.area === 'herreria' ? 'h-herreria' : 'armado';
  var porFase = {}; ORDEN.forEach(function(k){ porFase[k] = [] });
  vs.forEach(function(v){ var f = estDe(v); if(porFase[f]) porFase[f].push(v) });
  ORDEN.forEach(function(k){ porFase[k].sort(o.orden) });
  var taller = o.conjuntos || [];
  function deArea(k){ return k.indexOf('h-') === 0 ? taller.filter(function(t){ return t.etapa === k.slice(2) }) : porFase[k] }
  if(SEL.veh && !vs.some(function(v){ return v.id === SEL.veh })) SEL.veh = null;

  // Al buscar, si la estación de la lista no tiene lo buscado, se va a la del primero que salió
  if(o.q && !deArea(SEL.area).length){ if(vs.length && porFase[estDe(vs[0])]) SEL.area = estDe(vs[0]); else if(taller.length) SEL.area = 'h-' + taller[0].etapa }

  if(o.q && o.q !== QANT && (vs.length || taller.length)) ABIERTA = true;   // al buscar, la lista sale sola con lo encontrado
  QANT = o.q || '';

  CUR = {}; CURA = {};
  var cy = function(k){ return EST[k].y + EST[k].h / 2 };
  var PRIN = 'M ' + (20 + SW) + ' ' + cy('orden') + ' H ' + BL + ' V ' + BANDA_Y + ' H ' + BR + ' V ' + cy('listo');
  // La salida: abajo de la tarjeta de Listo (pedido del usuario, 14-dic-2026)
  var LX = EST.listo.x + anchoEst('listo') / 2, LY = EST.listo.y + EST.listo.h, SAL = 'M ' + LX + ' ' + LY + ' V ' + (LY + 40);
  var tramo = function(x1, x2, y){ var d = 'M ' + x1 + ' ' + y + ' H ' + x2; return '<path class="mv-banda del" d="' + d + '"/><path class="mv-flujo" d="' + d + '"/>' };
  var ENTRADAS = ['armado', 'revision'].map(function(k){ return tramo(20 + SW, BL, cy(k)) }).join('') +
    ['pintura', 'final', 'listo'].map(function(k){ return tramo(BR, BR + 30, cy(k)) }).join('') +
    '<path class="mv-banda del esp" d="M ' + (BR - 40) + ' ' + cy('montaje') + ' H ' + (BR - 22) + '"/>';
  // Reparación: una banda entra (abajo) y otra sale (arriba) (pedido del usuario, 14-dic-2026)
  var RX = EST.reparacion.x + anchoEst('reparacion'), RE = 'M ' + BL + ' ' + REP_IN + ' H ' + RX, RS = 'M ' + RX + ' ' + REP_OUT + ' H ' + BL;
  var svg = '<svg class="mv-svg' + (LAP ? ' lap' : '') + '" viewBox="0 0 ' + P.W + ' ' + ALTO + '" preserveAspectRatio="xMidYMid meet">' +
    '<rect x="6" y="6" width="' + (P.W - 12) + '" height="' + (ALTO - 12) + '" rx="26" fill="var(--surface)" stroke="#C7C7CC" stroke-width="6"/>' +
    // La banda empieza en Por armar, sube, cruza y baja hasta la salida, abajo de Listo (pedido del usuario, 14-dic-2026)
    '<path class="mv-banda" d="' + PRIN + '"/><path class="mv-flujo" d="' + PRIN + '"/>' +
    '<path class="mv-banda del" d="' + SAL + '"/><path class="mv-flujo" d="' + SAL + '"/>' +
    '<path d="M ' + LX + ' ' + (LY + 30) + ' l -18 -6 l 18 40 l 18 -40 z" fill="#1D4049"/>' +
    // Como en Herrería: cada estación se une a la banda, para que se vea que sale de una y entra a otra
    ENTRADAS +
    // Desvíos: Reparación (después de Revisión) y Montaje (entre Detallado y Revisión final)
    // Reparación va pegada a la izquierda: su banda sale de la línea, llega hasta ella y regresa (pedido del usuario, 14-dic-2026)
    '<path class="mv-banda del" d="' + RE + '"/><path class="mv-flujo" d="' + RE + '"/>' +
    '<path class="mv-banda del" d="' + RS + '"/><path class="mv-flujo" d="' + RS + '"/>' +
    '<path class="mv-banda del esp" d="M ' + BR + ' ' + MY1 + ' H ' + (BR - 22) + ' V ' + MY2 + ' H ' + BR + '"/><path class="mv-flujo" d="M ' + BR + ' ' + MY1 + ' H ' + (BR - 22) + ' V ' + MY2 + ' H ' + BR + '"/>' +
    herreria(taller, P.W) +
    ORDEN.map(function(k){ return estacion(k, porFase[k]) }).join('') + '</svg>';

  // La lista: una estación a la vez, con su título al centro y flechas a los lados (solo dentro de su flujo)
  var k = SEL.area, en = deArea(k), E = EST[k], C = ciclo(), n = C.indexOf(k), esH = k.indexOf('h-') === 0;
  var filas = esH ? en.map(window.Vistas.filaAditMapa).join('') : en.map(function(v){ return fila(v, o) }).join('');
  var icTit = esH ? icoT(E.icoT, 0, 0, 22, E.color, 'i').replace(' x="0" y="0"', '') : icono(E.ico || B.fase(k).ico, 0, 0, 22, E.color).replace(' x="0" y="0"', '');
  var cab = '<div class="mv-cab"><button class="mv-fl" data-mvp="-1"' + (n ? '' : ' disabled') + ' title="' + (n ? esc(EST[C[n - 1]].nombre) : '') + '">' + ico('chevL') + '</button>' +
    '<div class="mv-tit">' + icTit + '<b>' + esc(E.largo || E.nombre) + '</b><span class="n">' + en.length + '</span></div>' +
    '<button class="mv-fl" data-mvp="1"' + (n < C.length - 1 ? '' : ' disabled') + ' title="' + (n < C.length - 1 ? esc(EST[C[n + 1]].nombre) : '') + '">' + ico('chevR') + '</button>' + (LAP ? '<button class="mv-fl" data-mvx title="Cerrar">' + ico('x') + '</button>' : '') + '</div>';

  var scroll = cajaL.querySelector('.mv-filas'), arriba = scroll && !o.reiniciar ? scroll.scrollTop : 0;
  cajaL.innerHTML = '<div class="mv' + (LAP ? ' lap' : '') + '"><div class="mv-mapa">' + svg + '</div><div class="mv-lado' + (LAP ? ABIERTA ? ' abierta' : ' cerrada' : '') + '">' + cab + '<div class="mv-filas">' +
    // En Herrería, un botón lleva al módulo con todo (también lo de existencia y lo que se vende solo)
    (esH ? '<button class="btn sec mv-ir" data-mvir>' + ico('anvil') + 'Abrir Herrería</button>' : '') +
    (filas || '<div class="vacio-g"><b>' + (o.q ? 'No hay esa remisión' : esH ? 'Sin aditamentos aquí' : 'Sin vehículos aquí') + '</b></div>') + '</div></div></div>';
  medir(cajaL);
  G = {BL:BL, BR:BR, RX:RX, Y:BANDA_Y}; animar(cajaL.querySelector('.mv-svg'));
  var nuevo = cajaL.querySelector('.mv-filas'); nuevo.scrollTop = arriba;
  if(SEL.veh){ var r = nuevo.querySelector('[data-veh="' + SEL.veh + '"]'); if(r) r.scrollIntoView({block:'nearest'}) }

  REPINTAR = o.repintar; X.anotarCapa();
  cajaL.querySelector('.mv').addEventListener('click', function(e){
    if(e.target.closest('[data-mvir]')){ localStorage.setItem('bma-ui-prodVistaBod', 'lista'); localStorage.setItem('bma-ui-prodPara', 'herreria'); localStorage.setItem('bma-ui-prodEstH', SEL.area === 'h-listo' || SEL.area === 'h-herreria' || SEL.area === 'h-pintura' || SEL.area === 'h-forrado' ? SEL.area : 'h-todos'); X.pintar(); return }
    var ha = e.target.closest('[data-hacc]'); if(ha){ e.stopPropagation(); window.Vistas.confirmarTaller(ha.dataset.hacc); return }
    if(e.target.closest('[data-mvx]')){ cerrarLista(); return }
    var v = e.target.closest('[data-mv]');
    if(v){ e.stopPropagation(); ABIERTA = true; var id = v.dataset.mv; SEL.veh = SEL.veh === id ? null : id; if(SEL.veh) SEL.area = estDe(B.V(id)); o.repintar(); return }
    var fl = e.target.closest('[data-mvp]');
    if(fl){ e.stopPropagation(); mover(+fl.dataset.mvp); return }
    var z = e.target.closest('[data-mvz]');
    if(z){ e.stopPropagation(); if(LAP && marcada(z.dataset.mvz)){ cerrarLista(); return } if(!marcada(z.dataset.mvz)){ ABIERTA = true; SEL.area = z.dataset.mvz; SEL.veh = null; o.repintar(true) } }
  });
  // Al pasar por un renglón se marca su vehículo en el mapa
  nuevo.addEventListener('mouseover', function(e){ var r = e.target.closest('[data-veh]'); marcar(cajaL, r && r.dataset.veh) });
  nuevo.addEventListener('mouseleave', function(){ marcar(cajaL, null) });
}
var REPINTAR = null;
// Al cambiar el tamaño de la ventana se vuelve a dibujar el plano con su nueva forma
var ULT = null, tRes = 0;
window.addEventListener('resize', function(){ clearTimeout(tRes); tRes = setTimeout(function(){ if(ULT && document.body.contains(ULT[0])) dibujar(ULT[0], ULT[1], ULT[2]) }, 120) });
function cerrarLista(){ ABIERTA = false; SEL.veh = null; if(REPINTAR) REPINTAR(true) }
function mover(d){
  if(LAP && !ABIERTA) return;
  var C = ciclo(), n = C.indexOf(SEL.area) + d; if(n < 0 || n >= C.length) return;
  SEL.area = C[n]; SEL.veh = null; if(REPINTAR) REPINTAR(true);
}
// Esc cierra la lista en laptop, si no hay otra cosa abierta encima
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape' && LAP && ABIERTA && document.getElementById('mpBod') && !document.querySelector('.np-ven,.modal,.panel,.pop') && !(e.isTrusted && /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || ''))) cerrarLista();
}, true);
// ← → del teclado también cambian de estación (si no se está escribiendo)
document.addEventListener('keydown', function(e){
  if(!document.getElementById('mpBod') || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;
  if(e.key === 'ArrowLeft') mover(-1);
  if(e.key === 'ArrowRight') mover(1);
});
function marcar(caja, id){
  [].forEach.call(caja.querySelectorAll('.mv-v.hi'), function(g){ g.classList.remove('hi') });
  if(id){ var g = caja.querySelector('.mv-v[data-mv="' + id + '"]'); if(g) g.classList.add('hi') }
}
function fila(v, o, conCaja){
  var x = B.ver(v.version);
  return '<div class="mv-f' + (SEL.veh === v.id ? ' sel' : '') + '" data-veh="' + v.id + '">' + o.rem(v) + X.sil(v) +
    '<div class="mv-q"><b>' + X.pc(v.color) + esc(x.modelo) + ' <span>' + esc(x.conf) + '</span></b>' +
    '<small>' + esc([B.color(v.color).nombre, B.destinoDe(v)].filter(Boolean).join(' · ')) + '</small>' +
    (conCaja || v.especial ? '<div class="mv-caja"><small>' + esc(v.especial.caja) + '</small>' + X.progresoCaja(v) + '</div>' : '') + '</div>' +
    '<div class="mv-a">' + X.botonAccion(v, true) + '</div></div>';
}
// En computadora mide lo que queda de la ventana; el mapa toma el ancho que le toca por su forma
function medir(caja){
  var m = caja.querySelector('.mv'); if(!m) return;
  if(window.innerWidth < 900){ m.style.height = ''; m.style.gridTemplateColumns = ''; return }
  m.style.height = altoDe(m) + 'px';
  m.style.gridTemplateColumns = LAP ? 'minmax(0,1fr)' : 'minmax(0,1fr) ' + anchoLista() + 'px';
}
window.MapaLista = {dibujar:dibujar, medir:medir, sel:SEL};
})();
