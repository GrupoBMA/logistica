/* Mapa y lista al mismo tiempo (14-dic-2026, propuesta pedida por el usuario con un dibujo suyo).
   A la izquierda la bodega de pie: la línea sube por la izquierda (Armado → Revisión), cruza arriba y baja por la derecha
   (Detallado y pintura → Revisión final → Listo). Reparación y Montaje son desvíos de la banda; Herrería va en medio y baja a Montaje.
   A la derecha la lista de una estación a la vez, con flechas para pasar a la siguiente (14-dic-2026, pedido del usuario);
   la estación escogida se marca en el mapa. */
(function(){
'use strict';
var B = BMA, X = UIx, ico = X.ico, esc = X.esc;

// Estaciones en el plano (viewBox 0 0 1400 1400; con más ancho, las estaciones de los lados se ensanchan y lo de en medio se recorre, ver plano())
var EST = {
  armado:    {x:20,   y:1010, w:380, h:300, color:'#E8834A', nombre:'Armado'},
  revision:  {x:20,   y:560,  w:380, h:420, color:'#3AA17E', nombre:'Revisión', sub:'mecánica y activación', largo:'Revisión, mecánica y activación'},
  reparacion:{x:20,   y:130,  w:380, h:390, color:'#E5484D', nombre:'Reparación'},
  pintura:   {x:1000, y:130,  w:380, h:390, color:'#E7698A', nombre:'Detallado y pintura'},
  montaje:   {x:640,  y:600,  w:250, h:200, color:'#8A8F98', nombre:'Montaje'},
  final:     {x:1000, y:560,  w:380, h:420, color:'#3F9F5D', nombre:'Revisión final'},
  listo:     {x:1000, y:1010, w:380, h:300, color:'#6B7280', nombre:'Listo'},
  herreria:  {color:'#6C7A91', nombre:'Herrería', ico:'anvil'}
};
var ORDEN = ['armado', 'revision', 'reparacion', 'pintura', 'montaje', 'final', 'listo'];
// Orden de las flechas de la lista
var CICLO = ['armado', 'revision', 'reparacion', 'pintura', 'herreria', 'montaje', 'final', 'listo'];
// Herrería de izquierda a derecha: Herrería, Pintura, Forrado y Listo para montar (pedido del usuario, 14-dic-2026; antes al revés)
var PASOS_T = [['herreria', 'H', 'Herrería', 555, '#6C7A91'], ['pintura', 'P', 'Pintura', 655, '#E7698A'], ['forrado', 'F', 'Forrado', 755, '#9A6EE0'], ['listo', '✓', 'Para montar', 855, '#3F9F5D']];
var ICO_T = {
  herreria:'<path d="M7 10H6a4 4 0 0 1-4-4 1 1 0 0 1 1-1h4"/><path d="M7 5a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1 7 7 0 0 1-7 7H8a1 1 0 0 1-1-1z"/><path d="M9 12v5M15 12v5"/><path d="M5 20a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3 1 1 0 0 1-1 1H6a1 1 0 0 1-1-1"/>',
  forrado:'<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  pintura:'<rect x="2" y="2" width="16" height="6" rx="2"/><path d="M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="8" y="16" width="4" height="6" rx="1"/>',
  listo:'<path d="m16 16 2 2 4-4"/><path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"/><path d="m7.5 4.27 9 5.15"/><path d="M3.29 7 12 12l8.71-5"/><path d="M12 22V12"/>'
};

var SEL = {area:'armado', veh:null};   // la estación de la lista (siempre hay una) y el vehículo marcado

function icono(nombre, x, y, t, color){
  return ico(nombre).replace('<svg class="i"', '<svg class="mv-ic" x="' + x + '" y="' + y + '" width="' + t + '" height="' + t + '" style="color:' + color + '"');
}
function vehiculo(v, x, y){
  var sel = SEL.veh === v.id;
  return '<g class="mv-v' + (sel ? ' sel' : '') + '" data-mv="' + v.id + '" transform="translate(' + x + ' ' + y + ')">' +
    '<rect class="aro" x="-5" y="-5" width="40" height="58" rx="9"/>' +
    X.arriba(v).replace('<svg class="top-v"', '<svg x="0" y="0" width="30" height="48"') + '<title>' + esc(B.corto(v) + ' · ' + B.nombreVeh(v)) + '</title></g>';
}
// Los vehículos de una estación en rejilla; si no caben, el último lugar dice +N
function rejilla(vs, x, y, w, h){
  var cols = Math.max(1, Math.floor((w + 12) / 42)), filas = Math.max(1, Math.floor((h + 12) / 60)), cupo = cols * filas, s = '';
  var ver = vs.length > cupo ? vs.slice(0, cupo - 1) : vs;
  ver.forEach(function(v, i){ s += vehiculo(v, x + (i % cols) * 42, y + Math.floor(i / cols) * 60) });
  if(vs.length > cupo){ var i = cupo - 1; s += '<text class="mv-mas" x="' + (x + (i % cols) * 42 + 15) + '" y="' + (y + Math.floor(i / cols) * 60 + 30) + '">+' + (vs.length - ver.length) + '</text>' }
  return s;
}
// La estación escogida se marca: orilla gruesa de su color y un halo
function caja(k, x, y, w, h, color, base){
  var on = SEL.area === k;
  return (on ? '<rect class="mv-halo" x="' + (x - 9) + '" y="' + (y - 9) + '" width="' + (w + 18) + '" height="' + (h + 18) + '" rx="26" stroke="' + color + '"/>' : '') +
    '<rect class="mv-fondo" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="18" fill="' + color + '" fill-opacity="' + (on ? .24 : base) + '" stroke="' + color + '" stroke-opacity="' + (on ? 1 : .45) + '" stroke-width="' + (on ? 6 : 2) + '"/>';
}
function estacion(k, vs){
  var e = EST[k], on = SEL.area === k;
  var s = '<g class="mv-z' + (on ? ' on' : '') + '" data-mvz="' + k + '">' + caja(k, e.x, e.y, e.w, e.h, e.color, .1) +
    icono(B.fase(k).ico, e.x + 14, e.y + 14, 30, e.color) +
    '<text class="mv-t" x="' + (e.x + 52) + '" y="' + (e.y + 38) + '">' + esc(e.nombre) + '</text>' +
    (e.sub ? '<text class="mv-st" x="' + (e.x + 52) + '" y="' + (e.y + 62) + '">' + esc(e.sub) + '</text>' : '') +
    '<g transform="translate(' + (e.x + e.w - 26) + ' ' + (e.y + 30) + ')"><circle r="16" fill="' + (vs.length ? '#1D1D1F' : '#C7C7CC') + '"/><text class="mv-n" y="7">' + vs.length + '</text></g>';
  var top = e.y + (e.sub ? 82 : 66);
  return s + rejilla(vs, e.x + 16, top, e.w - 32, e.y + e.h - top - 12) + '</g>';
}
function herreria(vs){
  var on = SEL.area === 'herreria';
  var s = '<g class="mv-z' + (on ? ' on' : '') + '" data-mvz="herreria">' + caja('herreria', 470, 130, 450, 220, '#6C7A91', .06) +
    // Su banda: corre debajo de los pasos, de izquierda a derecha, y baja a Montaje
    '<path class="mv-banda del" d="M 520 305 H 900 V 470 H 765 V 600"/><path class="mv-flujo" d="M 520 305 H 900 V 470 H 765 V 600"/>' +
    '<text class="mv-t" x="490" y="172">Herrería</text>' +
    '<g transform="translate(892 160)"><circle r="16" fill="' + (vs.length ? '#1D1D1F' : '#C7C7CC') + '"/><text class="mv-n" y="7">' + vs.length + '</text></g>';
  // Cada paso con los dibujos de sus aditamentos (2 x 2; si no caben, +N)
  PASOS_T.forEach(function(p){
    var en = vs.filter(function(t){ return t.etapa === p[0] }), x = p[3], ver = en.length > 4 ? en.slice(0, 3) : en;
    s += '<g><title>' + p[2] + ': ' + en.length + '</title><rect x="' + (x - 45) + '" y="186" width="90" height="106" rx="10" fill="var(--surface)" stroke="' + p[4] + '" stroke-width="2"/>' +
      '<svg x="' + (x - 38) + '" y="194" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="' + p[4] + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + ICO_T[p[0]] + '</svg>' +
      '<text class="mv-paso" x="' + (x - 13) + '" y="211" fill="' + p[4] + '" style="text-anchor:start">' + p[1] + '</text>' +
      '<text class="mv-pn" x="' + (x + 30) + '" y="212">' + en.length + '</text>';
    ver.forEach(function(t, i){ s += window.Vistas.svgAdit(t.nombre, x - 41 + (i % 2) * 41, 222 + Math.floor(i / 2) * 32, 41, 26) });
    if(en.length > 4) s += '<text class="mv-mas" x="' + (x + 20) + '" y="276">+' + (en.length - 3) + '</text>';
    s += '</g>';
  });
  return s + '</g>';
}

// El plano toma la forma del espacio que hay: alto fijo de 1400 y el ancho que toque (mínimo 1100)
var LISTA = 600;
function anchoLista(){ return window.innerWidth < 1250 ? 440 : window.innerWidth < 1600 ? 520 : LISTA }
function altoDe(el){ return Math.max(520, window.innerHeight - (el.getBoundingClientRect().top + (document.scrollingElement || document.documentElement).scrollTop) - 16) }
function plano(cajaL){
  var W = 1400;
  if(window.innerWidth >= 900){ var mw = cajaL.clientWidth - anchoLista() - 14; W = Math.max(1100, Math.round(1400 * mw / altoDe(cajaL))) }
  var dx = (W - 1400) / 2;
  ['armado', 'revision', 'reparacion'].forEach(function(k){ EST[k].w = 380 + dx });
  ['pintura', 'final', 'listo'].forEach(function(k){ EST[k].x = 1000 + dx; EST[k].w = 380 + dx });
  return {W:W, dx:dx};
}
function dibujar(cajaL, vs, o){
  var P = plano(cajaL);
  ULT = [cajaL, vs, o];
  var porFase = {}; ORDEN.forEach(function(k){ porFase[k] = [] });
  vs.forEach(function(v){ if(porFase[v.fase]) porFase[v.fase].push(v) });
  ORDEN.forEach(function(k){ porFase[k].sort(o.orden) });
  var taller = o.conjuntos || [];
  if(SEL.veh && !vs.some(function(v){ return v.id === SEL.veh })) SEL.veh = null;

  // Al buscar, si la estación de la lista no tiene lo buscado, se va a la del primero que salió
  if(o.q && vs.length && !(SEL.area === 'herreria' ? taller.length : porFase[SEL.area].length)) SEL.area = vs[0].fase;

  var svg = '<svg class="mv-svg" viewBox="0 0 ' + P.W + ' 1400" preserveAspectRatio="xMidYMid meet">' +
    '<rect x="6" y="6" width="' + (P.W - 12) + '" height="1388" rx="26" fill="var(--surface)" stroke="#C7C7CC" stroke-width="6"/>' +
    ORDEN.filter(function(k){ return k !== 'montaje' }).map(function(k){ return estacion(k, porFase[k]) }).join('') +
    '<g transform="translate(' + P.dx + ' 0)">' +
    // La banda: entra abajo a la izquierda, sube, cruza y baja hasta la salida
    '<path class="mv-banda" d="M 432 1394 V 80 H 968 V 1360"/><path class="mv-flujo" d="M 432 1394 V 80 H 968 V 1360"/>' +
    '<path d="M 968 1330 l -16 -6 l 16 40 l 16 -40 z" fill="#1D4049"/>' +
    // Desvíos: Reparación (después de Revisión) y Montaje (entre Detallado y Revisión final)
    '<path class="mv-banda del" d="M 432 500 H 412 V 150 H 432"/><path class="mv-flujo" d="M 432 500 H 412 V 150 H 432"/>' +
    '<path class="mv-banda del" d="M 968 560 H 930 V 790 H 968"/><path class="mv-flujo" d="M 968 560 H 930 V 790 H 968"/>' +
    herreria(taller) + estacion('montaje', porFase.montaje) + '</g></svg>';

  // La lista: una estación a la vez, con su título al centro y flechas a los lados
  var k = SEL.area, en = k === 'herreria' ? taller : porFase[k], E = EST[k], n = CICLO.indexOf(k);
  var filas = k === 'herreria' ? en.map(window.Vistas.filaAditMapa).join('') : en.map(function(v){ return fila(v, o) }).join('');
  var cab = '<div class="mv-cab"><button class="mv-fl" data-mvp="-1"' + (n ? '' : ' disabled') + ' title="' + (n ? esc(EST[CICLO[n - 1]].nombre) : '') + '">' + ico('chevL') + '</button>' +
    '<div class="mv-tit">' + icono(E.ico || B.fase(k).ico, 0, 0, 22, E.color).replace(' x="0" y="0"', '') + '<b>' + esc(E.largo || E.nombre) + '</b><span class="n">' + en.length + '</span></div>' +
    '<button class="mv-fl" data-mvp="1"' + (n < CICLO.length - 1 ? '' : ' disabled') + ' title="' + (n < CICLO.length - 1 ? esc(EST[CICLO[n + 1]].nombre) : '') + '">' + ico('chevR') + '</button></div>';

  var scroll = cajaL.querySelector('.mv-filas'), arriba = scroll && !o.reiniciar ? scroll.scrollTop : 0;
  cajaL.innerHTML = '<div class="mv"><div class="mv-mapa">' + svg + '</div><div class="mv-lado">' + cab + '<div class="mv-filas">' +
    // En Herrería, un botón lleva al módulo con todo (también lo de existencia y lo que se vende solo)
    (k === 'herreria' ? '<button class="btn sec mv-ir" data-mvir>' + ico('anvil') + 'Abrir Herrería</button>' : '') +
    (filas || '<div class="vacio-g"><b>' + (o.q ? 'No hay esa remisión' : k === 'herreria' ? 'Sin aditamentos aquí' : 'Sin vehículos aquí') + '</b></div>') + '</div></div></div>';
  medir(cajaL);
  var nuevo = cajaL.querySelector('.mv-filas'); nuevo.scrollTop = arriba;
  if(SEL.veh){ var r = nuevo.querySelector('[data-veh="' + SEL.veh + '"]'); if(r) r.scrollIntoView({block:'nearest'}) }

  REPINTAR = o.repintar;
  cajaL.querySelector('.mv').addEventListener('click', function(e){
    if(e.target.closest('[data-mvir]')){ X.ir('herreria'); return }
    if(e.target.closest('[data-hacc]')){ e.stopPropagation(); window.Vistas.noGuarda(); return }
    var v = e.target.closest('[data-mv]');
    if(v){ e.stopPropagation(); var id = v.dataset.mv; SEL.veh = SEL.veh === id ? null : id; if(SEL.veh) SEL.area = B.V(id).fase; o.repintar(); return }
    var fl = e.target.closest('[data-mvp]');
    if(fl){ e.stopPropagation(); mover(+fl.dataset.mvp); return }
    var z = e.target.closest('[data-mvz]');
    if(z){ e.stopPropagation(); if(SEL.area !== z.dataset.mvz){ SEL.area = z.dataset.mvz; SEL.veh = null; o.repintar(true) } }
  });
  // Al pasar por un renglón se marca su vehículo en el mapa
  nuevo.addEventListener('mouseover', function(e){ var r = e.target.closest('[data-veh]'); marcar(cajaL, r && r.dataset.veh) });
  nuevo.addEventListener('mouseleave', function(){ marcar(cajaL, null) });
}
var REPINTAR = null;
// Al cambiar el tamaño de la ventana se vuelve a dibujar el plano con su nueva forma
var ULT = null, tRes = 0;
window.addEventListener('resize', function(){ clearTimeout(tRes); tRes = setTimeout(function(){ if(ULT && document.body.contains(ULT[0])) dibujar(ULT[0], ULT[1], ULT[2]) }, 120) });
function mover(d){
  var n = CICLO.indexOf(SEL.area) + d; if(n < 0 || n >= CICLO.length) return;
  SEL.area = CICLO[n]; SEL.veh = null; if(REPINTAR) REPINTAR(true);
}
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
  m.style.gridTemplateColumns = 'minmax(0,1fr) ' + anchoLista() + 'px';
}
window.MapaLista = {dibujar:dibujar, medir:medir, sel:SEL};
})();
