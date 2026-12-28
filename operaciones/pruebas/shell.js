/* Grupo BMA — Operaciones · estructura: menú por rol, encabezado, buscador, alertas, paneles, modales y expediente */
(function(){
'use strict';
var B = BMA;
// "Para stock" en lugar de Showroom o Existencia en toda la página de pruebas (pedido del usuario, 16-dic-2026)
(function(){
  var stock = function(v){ return B.ordenDe(v).tipo !== 'venta' };
  var cortoO = B.corto, etqO = B.etiqueta, destO = B.destinoDe;
  B.corto = function(v){ return stock(v) ? v.serie || 'Para stock' : cortoO(v) };
  B.etiqueta = function(v){ if(!stock(v)) return etqO(v); var o = B.ordenDe(v); return (v.serie || 'Para stock') + (o.sucursal ? ' · ' + (B.suc(o.sucursal) || {}).nombre : '') };
  B.destinoDe = function(v){ return stock(v) && B.ordenDe(v).tipo === 'existencia' ? 'Stock en bodega' : destO(v) };
})();

/* ---------- Íconos (trazos estilo Lucide) ---------- */
var IC = {
  home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  inbox:'M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z',
  calendar:'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  wrench:'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
  clipboard:'M9 2h6a1 1 0 0 1 1 1v2H8V3a1 1 0 0 1 1-1zM16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 14l2 2 4-4',
  hammer:'m15 12-8.5 8.5a2.12 2.12 0 1 1-3-3L12 9M17.64 15 22 10.64M20.91 11.7l-1.25-1.25c-.6-.6-.93-1.4-.93-2.25v-.86L16.01 4.6a5.56 5.56 0 0 0-3.94-1.64H9l.92.82A6.18 6.18 0 0 1 12 8.4v1.56l2 2h2.47l2.26 1.91',
  brush:'M5 3h12a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM18 5.5h2a1 1 0 0 1 1 1V10a1 1 0 0 1-1 1h-8v3M10 14h4v7h-4z',
  box:'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  package:'M16.5 9.4 7.55 4.24M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96 12 12.01l8.73-5.05M12 22.08V12',
  shield:'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4',
  flag:'M4 22V4M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1',
  truck:'M10 17h4V5H2v12h3M14 8h4l4 4v5h-3M7.5 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.5 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  check:'M20 6 9 17l-5-5',
  anvil:'M7 10H6a4 4 0 0 1-4-4 1 1 0 0 1 1-1h4M7 5a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1 7 7 0 0 1-7 7H8a1 1 0 0 1-1-1zM9 12v5M15 12v5M5 20a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3 1 1 0 0 1-1 1H6a1 1 0 0 1-1-1',
  scissors:'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12',
  list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  columns:'M4 3h4v18H4zM10 3h4v12h-4zM16 3h4v8h-4z',
  map:'M9 3 3 6v15l6-3 6 3 6-3V3l-6 3-6-3zM9 3v15M15 6v15',
  route:'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM9 18h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15',
  alert:'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  search:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  bell:'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0',
  sliders:'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  plus:'M12 5v14M5 12h14', x:'M18 6 6 18M6 6l12 12',
  chevR:'m9 18 6-6-6-6', chevD:'m6 9 6 6 6-6', chevL:'m15 18-6-6 6-6', chevU:'m18 15-6-6-6 6',
  clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  camera:'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  play:'M6 4l13 8-13 8z', stop:'M6 6h12v12H6z',
  store:'M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6',
  file:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8',
  printer:'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
  dollar:'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  refresh:'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5',
  tablet:'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 18h.01',
  pin:'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  history:'M3 3v5h5M3.05 13A9 9 0 1 0 6 5.3L3 8M12 7v5l4 2',
  lock:'M5 11h14v11H5zM7 11V7a5 5 0 0 1 10 0v4',
  layers:'m12 2 10 5-10 5L2 7zM2 17l10 5 10-5M2 12l10 5 10-5',
  star:'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z',
  more:'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM19 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM5 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  arrowR:'M5 12h14M12 5l7 7-7 7', undo:'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  image:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 15l-5-5L5 21',
  user:'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  pause:'M6 4h4v16H6zM14 4h4v16h-4z', zap:'M13 2 3 14h9l-1 8 10-12h-9z', grip:'M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01'
};
function ico(n, cls){ return '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24"><path d="' + (IC[n] || IC.box) + '"/></svg>' }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c] }) }
function $(s, r){ return (r || document).querySelector(s) }
function $$(s, r){ return [].slice.call((r || document).querySelectorAll(s)) }

/* ---------- Formatos ---------- */
function dur(h){
  if(h < 1) return Math.max(1, Math.round(h * 60)) + ' min';
  if(h < 24) return Math.round(h) + ' h';
  var d = Math.floor(h / 24), r = Math.round(h - d * 24);
  return d + ' d' + (r && d < 4 ? ' ' + r + ' h' : '');
}
var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
function fecha(ts, conHora){
  if(!ts) return '—';
  var d = new Date(ts), hoy = new Date(), man = new Date(Date.now() + B.DIA), ay = new Date(Date.now() - B.DIA);
  var mismo = function(a, b){ return a.toDateString() === b.toDateString() };
  var t = mismo(d, hoy) ? 'Hoy' : mismo(d, man) ? 'Mañana' : mismo(d, ay) ? 'Ayer' : d.getDate() + ' ' + MESES[d.getMonth()];
  if(conHora) t += ', ' + d.toLocaleTimeString('es-MX', {hour:'numeric', minute:'2-digit'});
  return t;
}
function dinero(n){ return '$' + Math.round(n || 0).toLocaleString('es-MX') }

/* ---------- Dibujos de vehículos ---------- */
function sil(v, cls){ var x = B.ver(v.version || v.ver), c = B.color(v.color || v.col); return Siluetas.imagen(x.fig, cls || '', c && c.hex || 'gris') }
function silVer(verId, colId, cls){ var c = colId && B.color(colId); return Siluetas.imagen(B.ver(verId).fig, cls || '', c && c.hex || 'gris') }
function pc(colId){ var c = B.color(colId); return '<span class="pc" style="background:' + (c && c.hex || '#ccc') + '" title="' + (c ? c.nombre : '') + '"></span>' }
/* Vehículo visto desde arriba (mapa) */
function arriba(v){
  var c = B.color(v.color), hx = c && c.hex || '#bbb', esp = !!v.especial, bq = v.estado === 'bloqueado';
  return '<svg class="top-v" viewBox="0 0 15 24" aria-hidden="true">' +
    '<rect x="1.5" y="9" width="12" height="14" rx="2" fill="' + (esp ? '#fff' : hx) + '" stroke="' + (esp ? '#9AA3B5' : 'rgba(0,0,0,.25)') + '"/>' +
    '<path d="M4 1.5h7l1.5 7.5H2.5z" fill="' + hx + '" stroke="rgba(0,0,0,.25)"/>' +
    (bq ? '<circle cx="12.5" cy="3" r="2.6" fill="#FF3B30" stroke="#fff"/>' : B.atraso(v) ? '<circle cx="12.5" cy="3" r="2.6" fill="#FF9500" stroke="#fff"/>' : '') + '</svg>';
}

/* ---------- Estado y progreso ---------- */
function chipEstado(v){
  if(v.fase === 'listo') return '<span class="chip verde"><span class="d"></span>Listo</span>';
  if(v.fase === 'embarcado') return '<span class="chip navy">' + ico('truck') + 'En camino</span>';
  if(v.fase === 'entregado') return '<span class="chip verde">' + ico('check') + 'Entregado</span>';
  if(v.fase === 'orden' && v.estado === 'espera') return '<span class="chip naranja"><span class="d"></span>Sin kits</span>';
  if(v.fase === 'montaje' && v.estado === 'espera') return '<span class="chip naranja"><span class="d"></span>Espera caja</span>';
  var e = estadoDe(v);
  return '<span class="chip ' + e.color + '"><span class="d"></span>' + e.nombre + '</span>';
}
// Ya no hay "Empezar trabajo": al llegar a una estación ya está En trabajo. Solo lo que no ha entrado dice Por armar (16-dic-2026)
function estadoDe(v){
  if(v.fase === 'orden' || v.fase === 'plan') return {nombre:'Por armar', color:''};
  if(v.fase === 'inventario') return {nombre:'En inventario', color:'verde'};
  if(v.fase === 'cancelado') return {nombre:'Cancelado', color:'rojo'};
  // Rojo = detenido por una falla (22-dic-2026)
  if(v.fase === 'reparacion') return {nombre:'En reparación', color:'rojo'};
  if(v.estado === 'pendiente' || v.estado === 'trabajo') return {nombre:'En trabajo', color:'azul'};
  return B.ESTADOS[v.estado] || {nombre:'', color:''};
}
function tiempo(v){
  if(!B.enFlujo(v)) return '';
  var a = B.atraso(v);
  return '<span class="tiempo' + (a === 2 ? ' muy' : a ? ' tarde' : '') + '" title="Objetivo: ' + B.objetivo(v.fase) + ' h">' + ico('clock') + dur(B.horasEn(v)) + '</span>';
}
function progreso(v){
  var c = B.recorrido(v), i = c.indexOf(v.fase), h = '';
  if(v.fase === 'orden' || v.fase === 'plan') i = -1;
  if(v.fase === 'embarcado' || v.fase === 'entregado' || v.fase === 'inventario') i = c.length;
  c.forEach(function(f, k){
    // Solo tres colores (pedido del usuario, 16-dic-2026): verde = terminado, amarillo = donde va ahora, rojo = detenido por una falla
    var F = B.fase(f), cl = k < i ? 'ok' : k === i ? 'act' + (v.estado === 'bloqueado' || f === 'reparacion' ? ' bloq' : '') : '';
    if(k) h += '<span class="l' + (k <= i ? ' ok' : '') + '"></span>';
    h += '<span class="p ' + cl + '" title="' + F.nombre + '">' + ico(k < i ? 'check' : F.ico) + '</span>';
  });
  return '<span class="prog">' + h + '</span>';
}
function progresoCaja(v){
  if(!v.especial) return '';
  var c = ['herreria', 'pintura', 'forrado', 'lista'], e = v.especial.fase, i = e === 'montada' ? 4 : c.indexOf(e), h = '';
  c.forEach(function(f, k){
    var F = B.faseCaja(f), cl = k < i ? 'ok' : k === i ? 'act' : '';
    if(k) h += '<span class="l' + (k <= i ? ' ok' : '') + '"></span>';
    h += '<span class="p ' + cl + '" title="' + F.nombre + '">' + ico(k < i ? 'check' : F.ico) + '</span>';
  });
  return '<span class="prog caja">' + h + '</span>';
}

/* ---------- Sesión de demostración ---------- */
var UI = {usuario:null, bodega:'todas', ruta:'', args:[], panel:null};
function U(){ return UI.usuario }
B.setUsuario(function(){ if(window.Pruebas && Pruebas.repitiendo) return Pruebas.quienRep || ''; var u = U(); return UI.persona ? UI.persona.nombre + ' (' + (u ? u.nombre : '') + ')' : u ? u.nombre : 'Sistema' });
function alcance(v){
  var u = U();
  if(u && (u.rol === 'bodega' || u.rol === 'tablet')) return v.bodega === u.bodega;
  return UI.bodega === 'todas' || v.bodega === UI.bodega;
}
function bodegaUsuario(){ var u = U(); return u && u.bodega || (UI.bodega !== 'todas' ? UI.bodega : null) }

/* Menú por rol */
var NAV = {
  admin:[['inicio', 'Ajustes', 'sliders'], ['produccion', 'Producción', 'columns'], ['pedidos', 'Pedidos', 'inbox'], ['rutas', 'Rutas', 'route'],
    ['entregas', 'Entregas', 'truck'], ['inventario', 'Inventario', 'layers'], ['problemas', 'Problemas', 'alert'], ['showrooms', 'Showrooms', 'store'], ['bitacora', 'Bitácora', 'history']],
  logistica:[['rutas', 'Rutas', 'route'], ['entregas', 'Entregas', 'truck'], ['pedidos', 'Pedidos', 'inbox'], ['produccion', 'Producción', 'columns'], ['showrooms', 'Showrooms', 'store']],
  gerente:[['inicio', 'Inicio', 'home'], ['produccion', 'Producción', 'columns'], ['problemas', 'Problemas', 'alert'], ['pedidos', 'Pedidos', 'inbox']],
  // Producción, Plan de armado, Inventario y Contenedores (pedido del usuario, 15-dic-2026).
  // Plan de armado, por ahora, solo para las cuentas de bodega (pedido del usuario, 16-dic-2026)
  bodega:[['produccion', 'Producción', 'columns'], ['armado', 'Plan de armado', 'calendar'], ['inventario', 'Inventario', 'layers'], ['contenedores', 'Contenedores', 'box']]
};
function contador(id){
  var vs = B.S.vehiculos.filter(alcance);
  if(id === 'problemas') { var n = vs.filter(function(v){ return v.problema }).length; return n ? {n:n, rojo:true} : null }
  if(id === 'armado') { var p = vs.filter(function(v){ return v.fase === 'plan' }).length; return p ? {n:p} : null }
  if(id === 'contenedores') { var nc = B.S.contenedores.filter(function(c){ return c.estado === 'por revisar' && alcance({bodega:c.bodega}) }).length; return nc ? {n:nc} : null }
  if(id === 'produccion') return {n:vs.filter(B.enProduccion).length};
  if(id === 'herreria' && window.Vistas && Vistas.herreriaCuenta) return {n:Vistas.herreriaCuenta()};
  if(id === 'entregas') return {n:B.S.embarques.filter(function(e){ return e.estado !== 'entregado' || !e.pagado }).length};
  return null;
}

/* ---------- Armado de la pantalla ---------- */
function montar(){
  var u = U();
  if(u.rol === 'tablet'){ document.body.className = 'modo-tablet'; $('#app').innerHTML = '<div class="tab" id="tab"></div>'; Tablet.abrir($('#tab')); return }
  document.body.className = '';
  var nav = NAV[u.rol];
  $('#app').innerHTML =
    '<div class="app"><aside class="side">' +
      '<div class="brand"><span class="brand-m">BMA</span><div><b>Operaciones</b><small>' + (window.EN_VIVO ? 'Grupo BMA' : 'Pruebas') + '</small></div></div>' +
      '<nav class="nav">' + nav.map(function(n){ return '<a href="#/' + n[0] + '" data-r="' + n[0] + '">' + ico(n[2]) + '<span>' + n[1] + '</span><i class="n" data-n="' + n[0] + '"></i></a>' }).join('') + '</nav>' +
      '<div class="side-pie"><button class="demo" id="demo"><span class="av" style="background:' + u.color + '">' + u.ini + '</span><div><b>' + esc(u.nombre) + '</b><small>' + esc(u.detalle) + '</small></div>' + ico('chevU') + '</button></div>' +
    '</aside><main class="main"><header class="top" id="top"><h1 id="titulo"></h1><span class="esp"></span>' +
            (u.rol === 'bodega' ? '<span class="chip navy">' + esc(B.bodega(u.bodega).nombre + ' · ' + B.bodega(u.bodega).apodo) + '</span>' :
        '<button class="fil" id="selBod">' + ico('layers') + '<span id="selBodT"></span>' + ico('chevD') + '</button>') +
    '<button class="demo-top" id="demo2" title="Ver la app como"><span class="av" style="background:' + u.color + '">' + u.ini + '</span></button>' +
    '</header><div class="content" id="content"></div></main></div>';
  $('#demo').onclick = menuDemo;
  // En pantallas chicas (tablet de 7", celular) el menú de abajo no trae la cuenta: va arriba a la derecha (15-dic-2026)
  $('#demo2').onclick = function(){ menuDemo($('#demo2')) };
  var sb = $('#selBod'); if(sb) sb.onclick = function(){ pop(sb, [['todas', 'Las dos bodegas']].concat(B.BODEGAS.map(function(b){ return [b.id, b.nombre + ' · ' + b.apodo] })).map(function(o){
    return {t:o[1], on:UI.bodega === o[0], fn:function(){ UI.bodega = o[0]; localStorage.setItem('bma-demo-bodega', o[0]); pintar() }} }) ) };
  window.onscroll = function(){ $('#top') && $('#top').classList.toggle('sombra', scrollY > 4) };
}
function pintar(){
  if(window.Pruebas && Pruebas.repitiendo) return;
  var u = U(); if(!u) return;
  if(u.rol === 'tablet'){ Tablet.pintar(); return }
  var h = (location.hash || '').replace(/^#\/?/, '').split('/'), id = h[0] || NAV[u.rol][0][0];
  if(!NAV[u.rol].some(function(n){ return n[0] === id }) && id !== 'nota') id = NAV[u.rol][0][0];
  UI.ruta = id; UI.args = h.slice(1);
  $$('.nav a').forEach(function(a){ a.classList.toggle('on', a.dataset.r === id) });
  $$('.nav [data-n]').forEach(function(n){ var c = contador(n.dataset.n); n.textContent = c ? c.n : ''; n.className = 'n' + (c && c.rojo ? ' rojo' : '') });
  var sbt = $('#selBodT'); if(sbt) sbt.textContent = UI.bodega === 'todas' ? 'Las dos bodegas' : B.bodega(UI.bodega).nombre;
  var vista = Vistas[id] || Vistas.inicio;
  $('#titulo').textContent = typeof vista.titulo === 'function' ? vista.titulo() : vista.titulo;
  vista.dibujar($('#content'), UI.args);
  if(UI.panel) UI.panel.refrescar();
}
function ir(ruta){ if(location.hash === '#/' + ruta) pintar(); else location.hash = '#/' + ruta }
// Tablets (15-dic-2026): una sola cuenta para todas; cada tablet escoge su bodega y cada empleado entra con su PIN
var USU = B.USUARIOS.filter(function(x){ return x.rol === 'bodega' }).concat([{id:'tablets', nombre:'Tablets', rol:'tablet', bodega:null, ini:'T', color:'#34A36A', detalle:'Cuenta de las tablets'}]);
// ?como=tablets abre esa cuenta solo en esta pestaña, sin cambiar la de las demás (pruebas con varias personas, 16-dic-2026)
var COMO = new URLSearchParams(location.search).get('como');
function entrar(uid, mantener){
  var u = USU.filter(function(x){ return x.id === uid })[0] || USU[0];
  UI.usuario = u; UI.persona = null; if(!COMO && !window.EN_VIVO) localStorage.setItem('bma-bodegas-usuario', u.id);
  // Página de pruebas: aquí sí se guarda todo (eventos.js)
  B.bloquear(window.EN_VIVO && Datos.cuenta.ver ? 'Aquí solo consultas: no se guarda nada.' : null);
  cerrarPanel(); cerrarModal();
  montar();
  if(u.rol !== 'tablet'){ if(!mantener) location.hash = '#/' + NAV[u.rol][0][0]; pintar() }
}
function menuDemo(ancla){
  // En vivo cada quien es su cuenta: no hay "Ver la app como" (28-dic-2026)
  if(window.EN_VIVO){
    pop(ancla && ancla.nodeType ? ancla : $('#demo'), [{t:ico('refresh') + 'Volver a leer los datos', html:true, fn:function(){
      Datos.cargar().then(function(){ toast('Datos al día') }, function(){ toastError('No se pudieron leer los datos. Revisa tu conexión.') });
    }}, {t:ico('x') + (Datos.cuenta.ver ? 'Volver a mi cuenta' : 'Cerrar sesión'), html:true, fn:function(){ Datos.salir() }}], ancla && ancla.nodeType ? undefined : 'arriba');
    return;
  }
  var items = [{titulo:'Ver la app como'}].concat(USU.map(function(u){
    return {t:'<span class="av" style="background:' + u.color + ';width:26px;height:26px;font-size:10px">' + u.ini + '</span><span><b style="display:block;font-weight:600">' + esc(u.nombre) + '</b><small style="color:var(--muted)">' + esc(u.detalle) + '</small></span>',
      on:U() && U().id === u.id, fn:function(){ entrar(u.id) }, html:true};
  }), [{sep:true}, {t:ico('refresh') + 'Volver a leer los datos', html:true, fn:function(){
    Datos.cargar().then(function(){ toast('Datos al día') }, function(){ toastError('No se pudieron leer los datos. Revisa tu conexión.') });
  }}, {t:ico('x') + 'Salir', html:true, fn:function(){ Datos.salir() }}]);
  pop(ancla && ancla.nodeType ? ancla : $('#demo'), items, ancla && ancla.nodeType ? undefined : 'arriba');
}

/* ---------- Buscador global ---------- */
function norm(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') }
function textoVeh(v){ var o = B.ordenDe(v), x = B.ver(v.version); return norm([v.id, v.serie, o.remision, o.vendedor, x.modelo, x.conf, B.color(v.color).nombre, B.destinoDe(v), B.fase(v.fase).nombre, o.tipo, v.especial && v.especial.caja].join(' ')) }
function buscar(q){
  q = norm(q).trim(); if(!q) return [];
  var ps = q.split(/\s+/);
  return B.S.vehiculos.filter(function(v){ var t = textoVeh(v); return ps.every(function(p){ return t.indexOf(p) >= 0 }) });
}
function buscador(){
  var inp = $('#busca'), res = $('#buscaR');
  inp.oninput = function(){
    var r = buscar(inp.value).slice(0, 12), rr = B.S.rutas.filter(function(x){ return inp.value.trim() && norm(x.nombre + ' ' + x.destinos.join(' ')).indexOf(norm(inp.value.trim())) >= 0 });
    if(!inp.value.trim()){ res.classList.add('hidden'); return }
    res.classList.remove('hidden');
    res.innerHTML = (!r.length && !rr.length ? '<div class="vacio">Sin resultados</div>' : '') +
      rr.map(function(x){ return '<button class="al" data-ru="' + x.id + '"><span class="ic" style="background:var(--blue-bg);color:var(--blue)">' + ico('route') + '</span><span><b>' + esc(x.nombre) + '</b><small>' + esc(x.destinos.join(', ')) + '</small></span></button>' }).join('') +
      r.map(function(v){ return '<button class="al" data-v="' + v.id + '" style="grid-template-columns:56px 1fr">' + sil(v) + '<span><b>' + esc(B.nombreVeh(v)) + ' · ' + B.color(v.color).nombre + '</b><small>' + esc(B.etiqueta(v)) + ' · ' + B.fase(v.fase).corto + (v.serie ? ' · ' + v.serie : '') + '</small></span></button>' }).join('');
  };
  inp.onkeydown = function(e){ if(e.key === 'Escape'){ inp.value = ''; res.classList.add('hidden'); inp.blur() } if(e.key === 'Enter'){ var b = $('button', res); if(b) b.click() } };
  res.onclick = function(e){
    var b = e.target.closest('button'); if(!b) return;
    res.classList.add('hidden'); inp.value = '';
    if(b.dataset.v) abrirVeh(b.dataset.v); else if(b.dataset.ru){ ir('rutas'); setTimeout(function(){ Vistas.abrirRuta(b.dataset.ru) }, 0) }
  };
  document.addEventListener('click', function(e){ if(!e.target.closest('.busca')) res.classList.add('hidden') });
  document.addEventListener('keydown', function(e){ if(e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)){ e.preventDefault(); inp.focus() } });
}

/* ---------- Alertas (solo las que le tocan a cada quien) ---------- */
function rutaInfo(r){
  var vs = B.S.vehiculos.filter(function(v){ var o = B.ordenDe(v); return o.tipo !== 'existencia' && r.destinos.indexOf(o.destino) >= 0 && v.fase !== 'entregado' && v.fase !== 'embarcado' });
  var listos = vs.filter(function(v){ return v.fase === 'listo' });
  var libres = listos.filter(function(v){ return !v.embarque });
  var faltan = vs.filter(function(v){ return v.fase !== 'listo' });
  var bloq = faltan.filter(function(v){ return v.estado === 'bloqueado' });
  var emb = B.S.embarques.filter(function(e){ return e.ruta === r.id && e.estado !== 'entregado' });
  return {vs:vs, listos:listos, libres:libres, faltan:faltan, bloq:bloq, emb:emb, completa:vs.length && !faltan.length};
}
function alertas(){
  var u = U(), out = [], vs = B.S.vehiculos.filter(alcance);
  function a(tipo, ic, t, d, fn){ out.push({tipo:tipo, ic:ic, t:t, d:d, fn:fn}) }
  var rol = u.rol;
  if(rol === 'gerente' || rol === 'admin' || rol === 'bodega'){
    vs.filter(function(v){ return v.estado === 'bloqueado' }).forEach(function(v){ a('rojo', 'alert', v.id + ' bloqueado en ' + B.fase(v.fase).corto, v.problema.detalle + ' · ' + dur((Date.now() - v.problema.desde) / B.HORA), function(){ abrirVeh(v.id) }) });
    vs.filter(function(v){ return B.atraso(v) === 2 && v.estado !== 'bloqueado' && B.enProduccion(v) }).forEach(function(v){ a('naranja', 'clock', v.id + ' muy fuera de tiempo', B.fase(v.fase).nombre + ' · ' + dur(B.horasEn(v)) + ' (objetivo ' + B.objetivo(v.fase) + ' h)', function(){ abrirVeh(v.id) }) });
    vs.filter(function(v){ return v.especial && v.fase === 'montaje' && v.especial.fase !== 'lista' }).forEach(function(v){ a('naranja', 'package', 'La caja de ' + v.id + ' va retrasada', 'El vehículo ya espera en Montaje; la caja va en ' + B.faseCaja(v.especial.fase).nombre, function(){ abrirVeh(v.id) }) });
    vs.filter(function(v){ return v.fase === 'orden' && v.estado === 'espera' }).forEach(function(v){ a('naranja', 'layers', 'Pedido sin kits: ' + B.nombreVeh(v), B.etiqueta(v) + ' · ' + B.bodega(v.bodega).nombre, function(){ abrirVeh(v.id) }) });
    vs.filter(function(v){ return v.fase === 'orden' && v.estado !== 'espera' && B.horasEn(v) > 48 }).forEach(function(v){ a('naranja', 'inbox', B.corto(v) + ' lleva ' + dur(B.horasEn(v)) + ' sin comenzar', B.etiqueta(v), function(){ ir('produccion') }) });
  }
  if(rol === 'bodega' || rol === 'admin') B.S.contenedores.filter(function(c){ return c.estado === 'por revisar' && (rol === 'admin' || c.bodega === u.bodega) }).forEach(function(c){ a('azul', 'box', 'Contenedor ' + c.id + ' por revisar', 'Llegó ' + fecha(c.llegada, true), function(){ ir('inventario') }) });
  if(rol === 'logistica' || rol === 'gerente' || rol === 'admin'){
    B.S.rutas.forEach(function(r){
      var i = rutaInfo(r);
      if(i.completa && i.libres.length && rol === 'logistica') a('verde', 'check', r.nombre + ' está completa', i.vs.length + ' vehículos listos para salir', function(){ ir('rutas'); setTimeout(function(){ Vistas.abrirRuta(r.id) }, 0) });
      if(i.faltan.length === 1 && i.listos.length) a('azul', 'route', 'Solo falta 1 vehículo para completar ' + r.nombre, i.faltan[0].id + ' va en ' + B.fase(i.faltan[0].fase).corto, function(){ rol === 'logistica' ? (ir('rutas'), setTimeout(function(){ Vistas.abrirRuta(r.id) }, 0)) : abrirVeh(i.faltan[0].id) });
    });
  }
  if(rol === 'logistica') B.S.embarques.filter(function(e){ return e.estado === 'entregado' && !e.pagado }).forEach(function(e){ a('naranja', 'dollar', 'Flete sin pagar · ' + e.id, B.ruta(e.ruta).nombre + ' · ' + dinero(e.flete), function(){ ir('entregas') }) });
  if(rol !== 'logistica') vs.filter(function(v){ return v.fase === 'reparacion' && v.problema && v.problema.regresa === 'final' }).forEach(function(v){ a('rojo', 'shield', v.id + ' no pasó la revisión final', v.problema.detalle, function(){ abrirVeh(v.id) }) });
  return out;
}
function abrirAlertas(){
  var al = alertas(), cols = {rojo:['var(--red-bg)', 'var(--red)'], naranja:['var(--orange-bg)', 'var(--orange)'], azul:['var(--blue-bg)', 'var(--blue)'], verde:['var(--green-bg)', 'var(--green)']};
  var p = pop($('#campana'), al.length ? [{titulo:'Alertas para ti'}].concat(al.slice(0, 30).map(function(x){
    return {html:true, cls:'al', t:'<span class="ic" style="background:' + cols[x.tipo][0] + ';color:' + cols[x.tipo][1] + '">' + ico(x.ic) + '</span><span><b>' + esc(x.t) + '</b><small>' + esc(x.d) + '</small></span>', fn:x.fn};
  })) : [{titulo:'Sin alertas'}, {html:true, t:'<span style="color:var(--muted)">Todo va a tiempo.</span>'}]);
  p.style.width = '380px';
  var r = $('#campana').getBoundingClientRect(); p.style.left = Math.max(8, r.right - 380) + 'px';
}

/* ---------- Ventanitas: menú emergente, panel lateral, modal, aviso ---------- */
var popAbierto = null;
function cerrarPop(){ if(popAbierto){ popAbierto.remove(); popAbierto = null } }
function pop(ancla, items, lado){
  cerrarPop();
  var p = document.createElement('div'); p.className = 'pop';
  items.forEach(function(it){
    if(it.sep){ p.appendChild(document.createElement('hr')); return }
    if(it.titulo){ var t = document.createElement('div'); t.className = 't'; t.textContent = it.titulo; p.appendChild(t); return }
    var b = document.createElement('button'); if(it.cls) b.className = it.cls; if(it.on) b.classList.add('on');
    if(it.html) b.innerHTML = it.t; else b.innerHTML = esc(it.t) + (it.n != null ? '<span class="n">' + it.n + '</span>' : '') + (it.on ? ico('check') : '');
    if(it.off){ b.disabled = true; b.style.opacity = .4 }
    b.onclick = function(e){ e.stopPropagation(); cerrarPop(); it.fn && it.fn() };
    p.appendChild(b);
  });
  document.body.appendChild(p); popAbierto = p;
  var r = ancla.getBoundingClientRect(), w = p.offsetWidth, hgt = p.offsetHeight;
  var x = Math.min(r.left, innerWidth - w - 8), y = lado === 'arriba' ? r.top - hgt - 6 : r.bottom + 6;
  if(y + hgt > innerHeight - 8) y = Math.max(8, r.top - hgt - 6);
  p.style.left = Math.max(8, x) + 'px'; p.style.top = y + 'px';
  setTimeout(function(){ document.addEventListener('click', function f(e){ if(!p.contains(e.target)){ cerrarPop(); document.removeEventListener('click', f) } }) }, 0);
  return p;
}
function abrirPanel(titulo, dibujar, opts){
  cerrarPanel(true);
  var velo = document.createElement('div'); velo.className = 'velo';
  var p = document.createElement('div'); p.className = 'panel';
  p.innerHTML = '<div class="panel-h"><h3></h3><button class="cerrar" title="Cerrar">' + ico('x') + '</button></div><div class="panel-b"></div><div class="panel-p hidden"></div>';
  document.body.appendChild(velo); document.body.appendChild(p);
  var obj = {el:p, refrescar:function(){ var b = $('.panel-b', p), y = b.scrollTop; $('h3', p).textContent = typeof titulo === 'function' ? titulo() : titulo; dibujar(b, $('.panel-p', p)); b.scrollTop = y }, id:opts && opts.id};
  velo.onclick = $('.cerrar', p).onclick = function(){ cerrarPanel() };
  UI.panel = obj; obj.refrescar();
  return obj;
}
function cerrarPanel(rapido){ $$('.panel,.velo').forEach(function(x){ if(!x.classList.contains('velo-m')) x.remove() }); UI.panel = null }
var modalAbierto = null;
function abrirModal(titulo, cuerpo, pie, opts){
  cerrarModal();
  var velo = document.createElement('div'); velo.className = 'velo velo-m'; velo.style.zIndex = 69;
  var m = document.createElement('div'); m.className = 'modal' + (opts && opts.chico ? ' chico' : '');
  m.innerHTML = '<div class="modal-h"><h3>' + esc(titulo) + '</h3><button class="cerrar">' + ico('x') + '</button></div>' + (opts && opts.pasos ? '<div class="pasos">' + opts.pasos + '</div>' : '') +
    '<div class="modal-b">' + cuerpo + '</div>' + (pie ? '<div class="modal-p">' + pie + '</div>' : '');
  document.body.appendChild(velo); document.body.appendChild(m);
  velo.onclick = $('.cerrar', m).onclick = cerrarModal;
  modalAbierto = {el:m, velo:velo};
  var f = $('input,textarea', m); if(f && !(opts && opts.sinFoco)) setTimeout(function(){ f.focus() }, 60);
  return m;
}
function cerrarModal(){ if(modalAbierto){ modalAbierto.el.remove(); modalAbierto.velo.remove(); modalAbierto = null } }
/* Pregunta encima de la ventana abierta sin cerrarla (16-dic-2026). Con no = null solo avisa (un botón). */
var seguroAbierto = null;
function seguro(titulo, texto, si, fn, no, azul){
  if(seguroAbierto) seguroAbierto();
  var v = document.createElement('div'); v.className = 'np-velo'; v.style.zIndex = 200;
  var w = document.createElement('div'); w.className = 'np-ven seguro'; w.style.zIndex = 201;
  w.innerHTML = '<div class="np-vh"><b>' + esc(titulo) + '</b></div><div class="np-vb"><p style="margin:2px 0 4px;color:#3A3A3F;font-size:15px">' + esc(texto) + '</p></div>' +
    '<div class="np-vp">' + (no === null ? '' : '<button class="btn sec" data-sno>' + esc(no || 'No, seguir aquí') + '</button>') + '<button class="btn ' + (fn && !azul ? 'rojo' : 'pri') + '" data-ssi>' + esc(si) + '</button></div>';
  document.body.appendChild(v); document.body.appendChild(w);
  var cerrar = function(){ v.remove(); w.remove(); document.removeEventListener('keydown', tecla, true); seguroAbierto = null };
  var tecla = function(e){ if(e.key === 'Escape'){ e.stopImmediatePropagation(); cerrar() } };
  document.addEventListener('keydown', tecla, true);
  seguroAbierto = cerrar;
  v.onclick = cerrar;
  w.onclick = function(e){ var b = e.target.closest('button'); if(!b) return; cerrar(); if(b.dataset.ssi != null && fn) fn() };
}
/* Ventana que no se cierra con un clic afuera: solo con la ✕ o Cancelar, y pregunta antes (16-dic-2026) */
function blindar(m, salir){
  if(!modalAbierto || modalAbierto.el !== m) return;
  var preguntar = function(){ seguro('¿Salir sin guardar?', 'Se va a perder lo que capturaste.', 'Sí, salir', salir) };
  modalAbierto.seguro = preguntar;
  modalAbierto.velo.onclick = null;
  $('.cerrar', m).onclick = preguntar;
  return preguntar;
}
function confirmar(t, d, btn, fn, peligro){
  var m = abrirModal(t, '<p style="margin:4px 0 6px;color:#3A3A3F">' + esc(d) + '</p>', '<button class="btn sec" data-x>Cancelar</button><button class="btn ' + (peligro ? 'rojo' : 'pri') + '" data-ok>' + esc(btn) + '</button>', {chico:true});
  $('[data-x]', m).onclick = cerrarModal;
  $('[data-ok]', m).onclick = function(){ cerrarModal(); fn() };
}
function toast(t, link){
  var c = $('#toasts'); if(!c){ c = document.createElement('div'); c.id = 'toasts'; c.className = 'toasts'; document.body.appendChild(c) }
  var d = document.createElement('div'); d.className = 'toast'; d.innerHTML = ico('check') + '<span>' + esc(t) + '</span>';
  if(link){ var a = document.createElement('button'); a.className = 'link'; a.textContent = link.t; a.onclick = link.fn; d.appendChild(a) }
  c.appendChild(d); setTimeout(function(){ d.style.transition = 'opacity .3s'; d.style.opacity = 0; setTimeout(function(){ d.remove() }, 300) }, 3200);
}
document.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ if(popAbierto) cerrarPop(); else if(modalAbierto && modalAbierto.seguro) modalAbierto.seguro(); else if(modalAbierto) cerrarModal(); else if(UI.panel) cerrarPanel() } });

/* Corre una acción del negocio y muestra el error si no se puede */
function hacer(){
  try{ var r = B.hacer.apply(null, arguments); return r === undefined ? true : r }
  catch(err){ toastError(typeof err === 'string' ? err : err.message); return false }
}
function toastError(t){
  var m = abrirModal('No se puede', '<div class="aviso-b rojo">' + ico('alert') + '<span>' + esc(t) + '</span></div>', '<button class="btn pri" data-ok>Entendido</button>', {chico:true});
  $('[data-ok]', m).onclick = cerrarModal;
}

/* ---------- Acciones sobre un vehículo (las mismas en todas las pantallas) ---------- */
function accionPrincipal(v){
  var s = B.siguiente(v), u = U();
  if(!s) return null;
  if(!B.puede(u, v)) return null;
  if(u.rol === 'logistica' && s.accion !== 'embarcar' && s.accion !== 'entregar') return null;
  // En la lista ya no se programa: pasa directo a armado (pedido del usuario, 14-dic-2026)
  // Lo que no pasó en la tablet: primero el encargado lo ve y lo confirma (consejo, 15-dic-2026)
  if(v.problema && v.problema.porConfirmar) return {accion:'confirmarNoPaso', texto:'Ver y confirmar', ok:true};
  if(s.accion === 'programar' && s.ok) return {accion:'pasarArmado', texto:'Pasar a armado', ok:true};
  // Lo que ya está en el plan se pasa igual y con el mismo nombre (antes decía "Iniciar armado"; 16-dic-2026)
  if(s.accion === 'iniciar') return {accion:'iniciar', texto:'Pasar a armado', ok:true};
  // Al llegar a una estación no hay "Empezar trabajo": solo el botón de que ya terminó y pasa a la siguiente (mismo pedido)
  if(s.accion === 'empezar' || s.accion === 'terminar') return {accion:'terminar', texto:v.fase === 'armado' ? '✓ Terminó armado' : '✓ Terminó detallado y pintura', ok:true};
  if(s.accion === 'revisar' || s.accion === 'revisarFinal') return {accion:s.accion, texto:'✓ Pasó la revisión' + (s.accion === 'revisarFinal' ? ' final' : ''), ok:true};
  if(s.accion === 'montar' && s.ok) return {accion:'montar', texto:'Montar aditamento', ok:true};
  // Lo de showroom o existencia no se entrega: pasa a Inventario (pedido del usuario, 15-dic-2026)
  if(s.accion === 'embarcar' && B.ordenDe(v).tipo !== 'venta') return {accion:'mandarInventario', texto:'Mandar a inventario', ok:true};
  if(s.accion === 'embarcar') return {accion:'mandarEntregado', texto:'Mandar a entregados', ok:true};
  return s;
}
function ejecutar(v, accion){
  v = typeof v === 'string' ? B.V(v) : v;
  var s = accionPrincipal(v) || B.siguiente(v); accion = accion || (s && s.accion);
  if(s && !s.ok && accion === s.accion){ toastError(s.motivo || s.texto); return }
  switch(accion){
    case 'programar': pop(document.activeElement || document.body, [{titulo:'Programar armado'}, {t:'Para hoy', fn:function(){ if(hacer('programar', v, 'hoy')) toast(B.corto(v) + ' programado para hoy') }}, {t:'Para mañana', fn:function(){ if(hacer('programar', v, 'manana')) toast(B.corto(v) + ' programado para mañana') }}]); break;
    // Cada paso de estación pide confirmar, por si se le dio clic sin querer (pedido del usuario, 14-dic-2026)
    case 'pasarArmado': pasar(v, '¿Pasar a Armado?', 'armado', function(){ return hacer('programar', v, 'hoy', true) && hacer('iniciar', v) }); break;
    case 'iniciar': pasar(v, '¿Pasar a Armado?', 'armado', function(){ return hacer('iniciar', v) }); break;
    case 'empezar': if(hacer('empezar', v)) toast('Trabajo iniciado · ' + B.corto(v)); break;
    case 'terminar': if(v.fase === 'armado') pedirSerie(v); else pasar(v, '¿Terminó detallado y pintura?', v.especial ? 'montaje' : 'final', function(){ return hacer('terminar', v) }); break;
    // Revisión, mecánica y activación: por ahora solo "Pasó la revisión" (lo harán las tablets); la final sigue con su lista
    case 'revisar': if(v.fase === 'revision') pasar(v, '¿Pasó la revisión, mecánica y activación?', 'pintura', function(){ return hacer('revisar', v, B.CHECK_REV.map(function(c){ return {t:c.t, r:'ok', crit:c.crit} })) }, 'Sí, pasó', true); else modalRevision(v); break;
    // La Revisión final también, solo con su ventana (pedido del usuario, 14-dic-2026)
    case 'revisarFinal': pasar(v, '¿Pasó la revisión final?', 'listo', function(){ return hacer('revisar', v, B.CHECK_FINAL.map(function(c){ return {t:c.t, r:'ok', crit:c.crit} })) }, 'Sí, pasó', true); break;
    case 'reparado': case 'resolver': modalResolver(v); break;
    case 'confirmarNoPaso': modalConfirmarNoPaso(v); break;
    case 'mandarEntregado': mandarEntregado(v); break;
    case 'mandarInventario': pasar(v, '¿Mandar a inventario?', 'inventario', function(){ return hacer('mandarInventario', v) }, 'Sí, mandar a inventario'); break;
    case 'montar': montarAdit(v); break;
    case 'embarcar': ir('rutas'); setTimeout(function(){ var r = B.rutaDe(B.ordenDe(v).destino); if(r) Vistas.abrirRuta(r.id, [v.id]); else toastError('Su destino no está en ninguna ruta. Agrégalo a una ruta primero.') }, 0); break;
    case 'entregar': ir('entregas'); break;
  }
}
// Montaje: muestra el aditamento que ya está listo para montar (pedido del usuario, 14-dic-2026)
function montarAdit(v){
  var t = ((window.Datos && Datos.crudo.taller) || []).filter(function(x){ return x.unidad_id && x.unidad_id === v.unidad })[0];
  var nom = (t && Datos.aditamentos(t.aditamentos, t.nota)) || (v.especial && v.especial.caja) || 'Aditamento';
  var adit = '<div class="cf-veh cf-adit">' + Vistas.icoAdit(nom) + '<div class="cf-d"><small>Aditamento listo para montar</small><b>' + esc(nom) + '</b></div></div>';
  var m = abrirModal('¿Montar aditamento?', fichaVeh(v) + adit + '<p class="cf-p">Al montarlo pasa a <b>' + esc(B.fase('final').nombre) + '</b>.</p>',
    '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Sí, montar</button>', {chico:true});
  $('[data-x]', m).onclick = cerrarModal;
  $('[data-ok]', m).onclick = function(){ if(hacer('montar', v)){ cerrarModal(); toast('Aditamento montado · ' + B.corto(v) + ' pasa a ' + B.fase('final').nombre) } };
}
// Listo → Entregados: confirma el vehículo, el destino, la fecha y el chofer
function mandarEntregado(v){
  var hoy = new Date(), iso = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0') + '-' + String(hoy.getDate()).padStart(2, '0');
  var m = abrirModal('Mandar a entregados', fichaVeh(v) +
    '<div class="grupo"><div class="campo"><label>Destino</label><input id="meDest" value="' + esc(B.destinoDe(v) || '') + '"></div>' +
    '<div class="campo"><label>Fecha</label><input id="meFecha" type="date" value="' + iso + '"></div>' +
    '<div class="campo"><label>Chofer</label><input id="meChofer"></div></div>',
    '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Sí, mandar a entregados</button>', {chico:true});
  $('[data-x]', m).onclick = cerrarModal;
  $('[data-ok]', m).onclick = function(){
    var d = {destino:$('#meDest', m).value.trim(), fecha:$('#meFecha', m).value, chofer:$('#meChofer', m).value.trim()}, falta = false;
    [['#meDest', d.destino], ['#meFecha', d.fecha], ['#meChofer', d.chofer]].forEach(function(c){ var el = $(c[0], m).closest('.campo'); el.classList.toggle('err', !c[1]); if(!c[1]) falta = true });
    if(falta) return;
    if(hacer('mandarEntregado', v, d)){ cerrarModal(); toast(B.corto(v) + ' pasa a Entregados') }
  };
  setTimeout(function(){ $('#meChofer', m).focus() }, 60);
}
// Ventana para confirmar que el vehículo pasa a otra estación
// La ficha del vehículo arriba de cada ventana, para no confundirse de vehículo (pedido del usuario, 14-dic-2026)
function fichaVeh(v){
  var x = B.ver(v.version), c = B.color(v.color), conf = x.conf && x.conf !== 'Normal' ? ' · ' + x.conf : '';
  return '<div class="cf-veh">' + sil(v) + '<div class="cf-d"><b>' + esc(B.corto(v)) + '</b><span>' + esc(x.modelo + conf) + '</span>' +
    (v.especial ? '<small>Especial: ' + esc(v.especial.caja) + '</small>' : '') +
    [c ? pc(v.color) + esc(c.nombre) : '', v.serie ? 'Serie ' + esc(v.serie) : '', v.motor ? 'Motor ' + esc(v.motor) : '', esc(B.destinoDe(v) || '')].filter(Boolean).map(function(t){ return '<small>' + t + '</small>' }).join('') +
    '</div></div>';
}
/* Ventana para confirmar que el vehículo pasa a otra estación. En las revisiones (noPaso) también está "No pasó":
   pide qué falló y lo manda a Reparación (pedido del usuario, 14-dic-2026) */
function pasar(v, titulo, destino, fn, btn, noPaso){
  var a = B.fase(destino).nombre;
  function inicio(){
    var m = abrirModal(titulo, fichaVeh(v) + '<p class="cf-p">Pasa a <b>' + esc(a) + '</b>.</p>',
      '<button class="btn sec" data-x' + (noPaso ? ' style="margin-right:auto"' : '') + '>Cancelar</button>' + (noPaso ? '<button class="btn rojo" data-no>No pasó</button>' : '') + '<button class="btn pri" data-ok>' + esc(btn || 'Sí, pasar a ' + a) + '</button>', {chico:true});
    $('[data-x]', m).onclick = cerrarModal;
    $('[data-ok]', m).onclick = function(){ if(fn()){ cerrarModal(); toast(B.corto(v) + ' pasa a ' + a) } };
    var no = $('[data-no]', m); if(no) no.onclick = falla;
  }
  function falla(){
    var m = abrirModal('No pasó la revisión', fichaVeh(v) + '<div class="grupo"><div class="campo"><label>¿Qué falló?</label><textarea id="cfFalla" rows="3"></textarea></div></div>',
      '<button class="btn sec" data-x>Atrás</button><button class="btn rojo" data-ok>Mandar a Reparación</button>', {chico:true});
    $('[data-x]', m).onclick = inicio;
    $('[data-ok]', m).onclick = function(){
      var d = $('#cfFalla', m).value.trim(); if(!d){ $('#cfFalla', m).focus(); $('#cfFalla', m).closest('.campo').classList.add('err'); return }
      var lista = v.fase === 'final' ? B.CHECK_FINAL : B.CHECK_REV;
      var res = lista.map(function(c, i){ return {t:c.t, r:i ? 'ok' : 'mal', crit:c.crit} });
      if(hacer('revisar', v, res, {detalle:d}) !== false || v.fase === 'reparacion'){ cerrarModal(); toast(B.corto(v) + ' pasa a Reparación') }
    };
    setTimeout(function(){ $('#cfFalla', m).focus() }, 60);
  }
  inicio();
}
function pedirSerie(v){
  if(window.EN_VIVO) return pedirSerieLista(v);
  var k = B.S.kits.filter(function(x){ return x.id === v.kit })[0];
  var m = abrirModal('Terminar armado', fichaVeh(v) + '<div class="grupo"><div class="campo"><label>Número de serie</label><input id="serie" value="' + esc(k && k.serie || '') + '" style="text-transform:uppercase;font-weight:600;letter-spacing:.03em"></div>' +
    '<div class="campo"><label>Número de motor</label><input id="motor" value="' + esc(v.motor || '') + '" style="text-transform:uppercase;font-weight:600;letter-spacing:.03em"></div></div>' +
    (k && k.serie ? '<div class="aviso-b azul">' + ico('layers') + '<span>Se llenó con la serie de su kit. Revisa que coincida con la del chasis.</span></div>' : ''),
    '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Terminar y pasar a Revisión</button>', {chico:true});
  $('[data-x]', m).onclick = cerrarModal;
  $('[data-ok]', m).onclick = function(){
    var s = $('#serie', m).value, mo = $('#motor', m).value, falta = null;
    // Lo que falta se marca en rojo sin cerrar la ventana (15-dic-2026)
    [['#serie', s], ['#motor', mo]].forEach(function(c){ var bad = !c[1].trim(); $(c[0], m).closest('.campo').classList.toggle('err', bad); if(bad && !falta) falta = $(c[0], m) });
    if(falta){ falta.focus(); return }
    try{ B.hacer('terminar', v, s, mo) }
    catch(err){
      var t = typeof err === 'string' ? err : err.message;
      var campo = /motor/i.test(t) ? '#motor' : '#serie';
      $(campo, m).closest('.campo').classList.add('err');
      seguro('No se puede', t + '. Revisa el número y vuelve a intentar.', 'Entendido', function(){ var i = $(campo, m); if(i){ i.focus(); i.select() } }, null);
      return;
    }
    cerrarModal(); toast(B.corto(v) + ' pasa a Revisión') };
  $$('#serie,#motor', m).forEach(function(i){ i.oninput = function(){ i.closest('.campo').classList.remove('err') } });
}
/* En vivo (28-dic-2026, pedido del usuario): la serie se escoge de una lista con las de los kits de ese mismo modelo y versión,
   primero las de su color; al usarse una, ya no sale. "Escribir otra serie" por si no está. El motor se escribe a mano. */
function pedirSerieLista(v){
  var serie = v.serie || '', aMano = false;
  var m = abrirModal('Terminar armado', '', '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Terminar y pasar a Revisión</button>', {chico:true, sinFoco:true});
  var motor = v.motor || '', mal = {};
  function leer(){ var s = $('#serie', m), mo = $('#motor', m); if(s) serie = s.value; if(mo) motor = mo.value }
  function dib(){
    $('.modal-b', m).innerHTML = fichaVeh(v) + (aMano ? '' : '<button class="np-c' + (serie ? ' lleno' : '') + (mal.serie ? ' falta' : '') + '" data-serie><small>Número de serie</small><span class="np-v">' + esc(serie || 'Escoge') + '</span>' + ico('chevD') + '</button>') +
      '<div class="grupo" style="margin-top:10px">' + (aMano ? '<div class="campo' + (mal.serie ? ' err' : '') + '"><label>Número de serie</label><input id="serie" value="' + esc(serie) + '" style="text-transform:uppercase;font-weight:600;letter-spacing:.03em"></div>' : '') +
      '<div class="campo' + (mal.motor ? ' err' : '') + '"><label>Número de motor</label><input id="motor" value="' + esc(motor) + '" style="text-transform:uppercase;font-weight:600;letter-spacing:.03em"></div></div>' +
      (aMano ? '<button class="link" data-serie style="margin-top:10px">Escoger de la lista</button>' : '');
    $$('#serie,#motor', m).forEach(function(i){ i.oninput = function(){ mal[i.id] = false; i.closest('.campo').classList.remove('err') } });
    var b = $('[data-serie]', m); if(b) b.onclick = function(){ leer(); Vistas.escogerSerie(v, aMano ? '' : serie, function(s){ aMano = s === null; serie = s || ''; mal.serie = false; m.dataset.tocado = '1'; dib(); var i = $(aMano ? '#serie' : '#motor', m); if(i) i.focus() }) };
  }
  dib();
  $('[data-x]', m).onclick = cerrarModal;
  $('[data-ok]', m).onclick = function(){
    leer(); mal = {serie:!serie.trim(), motor:!motor.trim()};
    if(mal.serie || mal.motor){ dib(); return }
    try{ B.hacer('terminar', v, serie, motor) }
    catch(err){
      var t = typeof err === 'string' ? err : err.message, esM = /motor/i.test(t);
      mal = {serie:!esM, motor:esM}; dib();
      seguro('No se puede', t + '.', 'Entendido', null, null);
      return;
    }
    cerrarModal(); toast(B.corto(B.V(v.id)) + ' pasa a Revisión');
  };
}
// Agregar el código postal que quedó pendiente (15-dic-2026)
function pedirCP(v, listo){
  var m = abrirModal('Código postal', fichaVeh(v) + '<div class="grupo"><div class="campo"><label>Código postal</label><input id="cpN" inputmode="numeric" maxlength="5"></div></div>',
    '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Guardar</button>', {chico:true});
  var inp = $('#cpN', m);
  $('[data-x]', m).onclick = cerrarModal;
  $('[data-ok]', m).onclick = function(){
    var c = inp.value.trim(), mal = !/^\d{5}$/.test(c);
    inp.closest('.campo').classList.toggle('err', mal);
    if(mal){ inp.focus(); return }
    if(hacer('ponerCP', v, c)){ cerrarModal(); toast('Código postal guardado'); if(listo) listo() }
  };
  setTimeout(function(){ inp.focus() }, 60);
}
function modalRevision(v){
  var lista = v.fase === 'final' ? B.CHECK_FINAL : B.CHECK_REV, res = lista.map(function(x){ return {t:x.t, crit:x.crit, r:null} }), fotos = 0;
  if(v.fase === 'final' && !v.especial) res.forEach(function(x){ if(/Caja/.test(x.t)) x.r = 'na' });
  var m = abrirModal(v.fase === 'final' ? 'Revisión final' : 'Revisión, mecánica y activación', '', '', {sinFoco:true});
  function dib(){
    var malos = res.filter(function(x){ return x.r === 'mal' }), faltan = res.filter(function(x){ return !x.r }).length;
    $('.modal-b', m).innerHTML = '<div class="check" style="border-radius:14px">' + res.map(function(x, i){
      return '<div class="check-r" style="font-size:15px;padding:9px 14px"><span>' + esc(x.t) + (x.crit ? '<small>Obligatorio</small>' : '') + '</span><div class="tri">' +
        [['ok', 'Bien'], ['mal', 'Mal'], ['na', 'N/A']].map(function(o){ return '<button style="height:36px;min-width:52px" class="' + o[0] + (x.r === o[0] ? ' on' : '') + '" data-i="' + i + '" data-r="' + o[0] + '"' + (o[0] === 'na' && x.crit ? ' disabled style="opacity:.3;height:36px;min-width:52px"' : '') + '>' + o[1] + '</button>' }).join('') + '</div></div>';
    }).join('') + '</div>' +
    (malos.length ? '<div class="lbl">' + ico('alert') + '¿Qué encontraste?</div><div class="grupo"><div class="campo"><textarea id="probDet" placeholder="Ejemplo: los frenos traseros no ajustan">' + esc(m._det || '') + '</textarea></div>' +
      '<div class="campo"><span class="lab">Evidencia</span><label class="btn sec chico" style="cursor:pointer">' + ico('camera') + 'Agregar foto<input type="file" accept="image/*" capture="environment" hidden id="probFoto"></label><small style="color:var(--muted)">' + (fotos ? fotos + ' foto(s)' : '') + '</small></div></div>' +
      '<div class="aviso-b naranja">' + ico('hammer') + '<span>El vehículo se va a Reparación y después regresa a esta revisión.</span></div>' : '');
    $('.modal-p', m) || m.insertAdjacentHTML('beforeend', '<div class="modal-p"></div>');
    $('.modal-p', m).innerHTML = '<span class="izq" style="color:var(--muted);font-size:13px">' + (faltan ? 'Faltan ' + faltan + ' punto(s)' : '') + '</span><button class="btn sec" data-x>Cancelar</button>' +
      '<button class="btn ' + (malos.length ? 'rojo' : 'verde') + '" data-ok' + (faltan ? ' disabled' : '') + '>' + (malos.length ? 'Mandar a reparación' : 'Pasó la revisión') + '</button>';
    $('[data-x]', m).onclick = cerrarModal;
    $('[data-ok]', m).onclick = function(){
      var det = $('#probDet', m) && $('#probDet', m).value.trim();
      var ok = hacer('revisar', v, res, malos.length ? {detalle:det, fotos:fotos} : null);
      if(ok !== false){ cerrarModal(); toast(malos.length ? B.corto(v) + ' se fue a Reparación' : B.corto(v) + ' pasó la revisión') }
    };
    var pf = $('#probFoto', m); if(pf) pf.onchange = function(){ guardarFoto(v, pf.files[0], function(){ fotos++; m._det = $('#probDet', m).value; dib() }) };
  }
  m.onclick = function(e){ var b = e.target.closest('[data-r]'); if(!b) return; if($('#probDet', m)) m._det = $('#probDet', m).value; res[+b.dataset.i].r = b.dataset.r; dib() };
  dib();
}
// Las fotos se guardan de verdad (Supabase Storage prueba-fotos) con Fotos de tablet.js (15-dic-2026)
function guardarFoto(v, file, fn){
  if(!file) return;
  if(window.Fotos){ Fotos.preparar(file).then(function(p){ return Fotos.guardar(v, p) }).then(function(){ fn && fn() }, function(e){ toastError('No se guardó la foto: ' + (e && e.message || 'revisa tu conexión')) }); return }
  var img = new Image(), r = new FileReader();
  r.onload = function(){ img.onload = function(){
    var c = document.createElement('canvas'), w = 360, h = Math.round(img.height * w / img.width); c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    var S = B.S; (S.fotos[v.id] = S.fotos[v.id] || []).push({ts:Date.now(), fase:v.fase, src:c.toDataURL('image/jpeg', .7), quien:B.S && UI.usuario.nombre});
    B.anotar('Foto agregada', v.id + ' · ' + B.fase(v.fase).nombre); B.guardar(); fn && fn();
  }; img.src = r.result };
  r.readAsDataURL(file);
}
function modalResolver(v){
  var rep = v.fase === 'reparacion';
  var m = abrirModal(rep ? 'Confirmar reparación' : 'Resolver problema', fichaVeh(v) + '<div class="aviso-b ' + (rep ? 'naranja' : 'rojo') + '">' + ico('alert') + '<span><b>' + esc(v.problema ? v.problema.motivo : 'Problema') + '</b> · ' + esc(v.problema ? v.problema.detalle : '') + '</span></div>' +
    '<div class="grupo"><div class="campo"><textarea id="sol" placeholder="¿Qué se hizo? Ejemplo: se cambió el arnés"></textarea></div></div>' +
    (rep ? '<div class="aviso-b azul">' + ico('clipboard') + '<span>Regresa a ' + B.fase(v.problema && v.problema.regresa || 'revision').nombre + ' para revisarlo otra vez.</span></div>' : ''),
    '<button class="btn sec" data-x>Cancelar</button><button class="btn verde" data-ok>' + (rep ? 'Reparado, volver a revisar' : 'Marcar como resuelto') + '</button>', {chico:true});
  $('[data-x]', m).onclick = cerrarModal;
  $('[data-ok]', m).onclick = function(){
    // Sin escribir qué se hizo no se confirma (22-dic-2026)
    var sol = $('#sol', m), txt = sol.value.trim();
    if(!txt){ sol.closest('.campo').classList.add('err'); sol.oninput = function(){ sol.closest('.campo').classList.remove('err') }; sol.focus(); return }
    if(hacer(rep ? 'reparado' : 'resolver', v, txt)){ cerrarModal(); toast(rep ? B.corto(v) + ' regresa a revisión' : 'Problema resuelto') } };
}
// Revisión que no pasó en la tablet: el encargado ve lo que encontraron y la confirma; el vehículo ya está en Reparación (consejo, 15-dic-2026)
function modalConfirmarNoPaso(v){
  var pr = v.problema || {}, fp = (B.S.fotos[v.id] || []).filter(function(f){ return f.ts >= (pr.desde || 0) - 120000 && f.src });
  var m = abrirModal('No pasó la revisión', fichaVeh(v) +
    '<div class="aviso-b rojo">' + ico('alert') + '<span><b>' + esc(pr.causa || 'No pasó') + '</b><br>' + esc(pr.detalle || '') + '<br><small>' + esc(B.fase(pr.regresa || 'revision').nombre) + (pr.quien ? ' · la hizo ' + esc(pr.quien) : '') + ' · ' + fecha(pr.desde, true) + '</small></span></div>' +
    (fp.length ? '<div class="prob-fotos">' + fp.map(function(f){ return '<a href="' + f.src + '" target="_blank" rel="noopener"><img src="' + f.src + '" alt=""></a>' }).join('') + '</div>' : '') +
    '<div class="aviso-b azul">' + ico('hammer') + '<span>Ya está en Reparación. Si la revisión estuvo mal, regrésalo desde el menú ⋯.</span></div>',
    '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Confirmar</button>', {chico:true});
  $('[data-x]', m).onclick = cerrarModal;
  $('[data-ok]', m).onclick = function(){ if(hacer('confirmarNoPaso', v)){ cerrarModal(); toast('Confirmado · ' + B.corto(v)) } };
}
function modalProblema(v){
  var motivo = null;
  var m = abrirModal('Registrar problema', '', '', {chico:true, sinFoco:true});
  function dib(){
    $('.modal-b', m).innerHTML = '<div class="lbl">Motivo</div><div class="pild">' + B.S.motivos.filter(function(x){ return x !== 'No pasó la revisión' }).map(function(x){ return '<button class="pil' + (motivo === x ? ' on' : '') + '" data-m="' + esc(x) + '">' + esc(x) + '</button>' }).join('') + '</div>' +
      '<div class="lbl">¿Qué pasa?</div><div class="grupo"><div class="campo"><textarea id="pdet" placeholder="Ejemplo: falta el arnés eléctrico">' + esc(m._d || '') + '</textarea></div></div>' +
      '<div class="aviso-b naranja">' + ico('lock') + '<span>El vehículo queda Bloqueado en ' + B.fase(v.fase).nombre + ' hasta que se resuelva. Carlos lo verá en sus problemas.</span></div>';
    if(!$('.modal-p', m)) m.insertAdjacentHTML('beforeend', '<div class="modal-p"><button class="btn sec" data-x>Cancelar</button><button class="btn rojo" data-ok>Registrar</button></div>');
    $('[data-x]', m).onclick = cerrarModal;
    $('[data-ok]', m).onclick = function(){
      if(!motivo){ toastError('Escoge el motivo'); return }
      var d = $('#pdet', m).value.trim(); if(hacer('bloquear', v, motivo, d, motivo === 'Falta refacción' ? d.replace(/^falta(n)?\s+(el|la|los|las)?\s*/i, '').replace(/^./, function(c){ return c.toUpperCase() }) : d)){ cerrarModal(); toast('Problema registrado · ' + v.id) }
    };
  }
  m.onclick = function(e){ var b = e.target.closest('[data-m]'); if(b){ m._d = $('#pdet', m).value; motivo = b.dataset.m; dib() } };
  dib();
}
function menuVeh(v, ancla){
  var u = U(), items = [], s = B.siguiente(v);
  if(B.puede(u, v) && u.rol !== 'logistica'){
    if(v.fase !== 'orden' && B.enFlujo(v) && v.fase !== 'listo' && !v.problema) items.push({t:'Registrar problema', fn:function(){ modalProblema(v) }});
    if(v.especial && ['pendiente', 'herreria', 'forrado', 'pintura'].indexOf(v.especial.fase) >= 0) items.push({t:'Avanzar caja a ' + B.faseCaja(['herreria', 'pintura', 'forrado', 'lista'][['pendiente', 'herreria', 'pintura', 'forrado'].indexOf(v.especial.fase)]).nombre, fn:function(){ if(Pruebas.cajaDe(v)) toast('La caja de ' + B.corto(v) + ' avanzó') }});
    if(v.fase === 'plan') items.push({t:'Quitar del plan', fn:function(){ if(hacer('desprogramar', v)) toast(B.corto(v) + ' regresó a pedidos') }});
    if(['armado', 'revision', 'pintura', 'montaje', 'final', 'listo'].indexOf(v.fase) >= 0 && !v.embarque) items.push({t:'↩ Regresar a ' + faseAntes(v), fn:function(){ regresarVeh(v) }});
  }
  if((u.rol === 'gerente' || u.rol === 'admin') && v.problema) items.push({t:'Asignar responsable', fn:function(){ elegirResp(v, ancla) }});
  if(B.enFlujo(v) && v.fase !== 'listo' && (u.rol === 'gerente' || u.rol === 'admin' || u.rol === 'logistica')) items.push({t:v.prioridad === 'alta' ? 'Quitar prioridad' : (u.rol === 'logistica' ? 'Solicitar prioridad de producción' : 'Marcar como prioridad'), fn:function(){ hacer('prioridad', v, v.prioridad === 'alta' ? 'normal' : 'alta'); toast(v.prioridad === 'alta' ? 'Marcado como prioridad' : 'Prioridad normal') }});
  items.push({t:'Ver expediente', fn:function(){ abrirVeh(v.id) }});
  pop(ancla, items);
}
// A qué fase regresa (el mismo orden de "regresar" en core.js); antes de Armado, la Lista le dice Por armar (22-dic-2026)
function faseAntes(v){
  var c = ['plan', 'armado', 'revision', 'pintura'].concat(v.especial ? ['montaje'] : [], ['final', 'listo']), a = c[c.indexOf(v.fase) - 1];
  return a === 'plan' ? 'Por armar' : B.fase(a).nombre;
}
function regresarVeh(v){
  var a = faseAntes(v);
  var m = abrirModal('¿Regresar a ' + esc(a) + '?', fichaVeh(v) + '<p class="cf-p">Úsalo para corregir un error. Queda anotado en el historial.</p>',
    '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Sí, regresar a ' + esc(a) + '</button>', {chico:true});
  $('[data-x]', m).onclick = cerrarModal;
  $('[data-ok]', m).onclick = function(){ if(hacer('regresar', v)){ cerrarModal(); toast(B.corto(v) + ' regresó a ' + a) } };
}
function elegirResp(v, ancla){
  pop(ancla, [{titulo:'Responsable'}].concat(B.PERSONAS.filter(function(p){ return p.bodega === v.bodega }).map(function(p){
    return {html:true, on:v.problema && v.problema.resp === p.id, t:'<span class="av" style="background:#8E8E93;width:24px;height:24px;font-size:10px">' + p.nombre.split(' ').map(function(x){ return x[0] }).join('') + '</span>' + esc(p.nombre) + ' <small style="color:var(--muted);margin-left:auto">' + p.puesto + '</small>', fn:function(){ hacer('asignar', v, p.id); toast(p.nombre + ' es responsable de ' + v.id) }};
  })));
}
/* Botón de la acción principal, para listas y tarjetas */
function botonAccion(v, chico){
  var s = accionPrincipal(v);
  if(!s) return '';
  return '<button class="btn ' + (s.ok ? (s.accion === 'resolver' ? 'rojo' : 'pri') : 'sec') + (chico ? ' chico' : '') + '" data-acc="' + v.id + '"' + (s.ok ? '' : ' title="' + esc(s.motivo || '') + '"') + '>' + esc(s.texto) + '</button>';
}
/* Un solo manejador para todos los botones de acción y vehículos */
document.addEventListener('click', function(e){
  var a = e.target.closest('[data-acc]');
  if(a){ e.stopPropagation(); ejecutar(a.dataset.acc); return }
  var mm = e.target.closest('[data-menu]');
  if(mm){ e.stopPropagation(); menuVeh(B.V(mm.dataset.menu), mm); return }
  var o = e.target.closest('[data-veh]');
  if(o && !e.target.closest('.chk')){ abrirVeh(o.dataset.veh) }
});

/* ---------- Expediente del vehículo ---------- */
function abrirVeh(id){
  var pest = 'info';
  if(window.Datos) Datos.detalle(B.V(id)).then(function(f){ if(f && UI.panel) UI.panel.refrescar() });
  var p = abrirPanel(function(){ var v = B.V(id); return B.etiqueta(v) }, function(b, pie){
    var v = B.V(id), o = B.ordenDe(v), x = B.ver(v.version), c = B.color(v.color), s = accionPrincipal(v);
    var h = '<div class="exp-top">' + sil(v) +
      '<h2>' + pc(v.color) + esc(x.modelo) + ' <span style="font-weight:500;color:var(--muted)">' + esc(x.conf) + '</span></h2>' +
      '<div class="sub">' + c.nombre + (v.especial ? ' · Especial: ' + esc(v.especial.caja) : '') + (v.accesorios.length ? ' · ' + esc(v.accesorios.join(', ')) : '') + '</div>' +
      '<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap">' + chipEstado(v) + '<span class="chip">' + ico(B.fase(v.fase).ico) + B.fase(v.fase).nombre + '</span>' + tiempo(v) + (v.prioridad === 'alta' ? '<span class="chip rojo">' + ico('star') + 'Prioridad</span>' : '') + '</div>' +
      '<div class="datos">' +
        '<div><small>' + (o.tipo === 'venta' ? 'Remisión' : 'Tipo') + '</small><b>' + (o.tipo === 'venta' ? esc(o.remision) : 'Para stock') + '</b></div>' +
        '<div><small>Número de serie</small><b>' + (v.serie || '<span style="color:var(--faint)">Al terminar armado</span>') + '</b></div>' +
        '<div><small>Número de motor</small><b>' + (v.motor ? esc(v.motor) : '<span style="color:var(--faint)">Al terminar armado</span>') + '</b></div>' +
        '<div><small>Destino</small><b>' + esc(B.destinoDe(v)) + '</b></div>' +
        (o.tipo === 'venta' ? '<div><small>Código postal</small><b>' + (o.cp ? esc(o.cp) : '<span class="chip naranja">Pendiente</span>' + (B.puede(U(), v) ? '<button class="cp-agregar" id="expCP">Agregar</button>' : '')) + '</b></div>' : '') +
        '<div><small>Bodega</small><b>' + B.bodega(v.bodega).nombre + '</b></div>' +
      '</div></div>';
    if(v.problema) h += '<div class="aviso-b rojo">' + ico('alert') + '<span><b>' + esc(v.problema.motivo) + ':</b> ' + esc(v.problema.detalle) + '<br><small>Desde ' + fecha(v.problema.desde, true) + (v.problema.resp ? ' · Responsable: ' + esc(B.persona(v.problema.resp).nombre) : ' · Sin responsable') + (v.problema.compromiso ? ' · Compromiso: ' + fecha(v.problema.compromiso) : '') + '</small></span></div>';
    // Las fotos de lo que encontraron (tablet) van junto al problema (15-dic-2026)
    var fp = v.problema ? (B.S.fotos[v.id] || []).filter(function(f){ return f.ts >= v.problema.desde - 120000 && f.src }) : [];
    if(fp.length) h += '<div class="prob-fotos">' + fp.map(function(f){ return '<a href="' + f.src + '" target="_blank" rel="noopener"><img src="' + f.src + '" alt=""></a>' }).join('') + '</div>';
    else if(s && !s.ok) h += '<div class="aviso-b naranja">' + ico('clock') + '<span>' + esc(s.motivo || s.texto) + '</span></div>';
    // Líneas de tiempo
    h += '<div class="linea-t"><h4>' + ico('wrench') + 'Producción del vehículo<small>Objetivo de la fase: ' + B.objetivo(v.fase) + ' h</small></h4>' + lineaTiempo(v) + '</div>';
    if(v.especial){
      h += '<div class="linea-t"><h4>' + ico('package') + 'Fabricación de la caja · ' + esc(v.especial.caja) + '</h4>' + lineaCaja(v);
      var vl = B.antesDe(v.fase, 'montaje') || v.fase === 'montaje', cl = v.especial.fase === 'lista' || v.especial.fase === 'montada';
      h += '<div class="encuentro">' + ico('box') + '<span>' + (v.especial.fase === 'montada' ? 'La caja ya se montó.' : v.fase === 'montaje' && cl ? 'Los dos están listos: ya se puede montar.' :
        v.fase === 'montaje' ? 'El vehículo ya espera en Montaje; falta la caja.' : cl ? 'La caja ya está lista; espera al vehículo en Montaje.' : 'Se encuentran en Montaje cuando el vehículo termine pintura y la caja esté lista.') + '</span></div></div>';
    }
    h += '<div class="tabs">' + [['info', 'Información'], ['rev', 'Revisiones'], ['fotos', 'Fotografías'], ['prob', 'Problemas'], ['hist', 'Historial'], ['log', 'Logística']].map(function(t){ return '<button data-t="' + t[0] + '" class="' + (pest === t[0] ? 'on' : '') + '">' + t[1] + '</button>' }).join('') + '</div>';
    h += '<div class="grupo" style="padding:4px 14px">' + pestana(v, o, pest) + '</div>';
    b.innerHTML = h;
    $$('.tabs button', b).forEach(function(t){ t.onclick = function(){ pest = t.dataset.t; p.refrescar() } });
    var bcp = $('#expCP', b); if(bcp) bcp.onclick = function(e){ e.stopPropagation(); pedirCP(v, function(){ p.refrescar() }) };
    var fi = $('#expFoto', b); if(fi) fi.onchange = function(){ guardarFoto(v, fi.files[0], function(){ p.refrescar(); toast('Foto guardada') }) };
    // Pie con la acción principal
    pie.classList.remove('hidden');
    pie.innerHTML = (s ? '<button class="btn grande ' + (s.ok ? (s.accion === 'resolver' ? 'rojo' : 'pri') : 'sec') + '" style="flex:1" data-acc="' + v.id + '">' + esc(s.texto) + '</button>' : '<span style="flex:1;color:var(--muted);align-self:center">' + (B.puede(U(), v) ? '' : 'Solo consulta') + '</span>') +
      '<button class="btn grande sec" data-menu="' + v.id + '" title="Más acciones">' + ico('more') + '</button>';
  }, {id:id});
}
function lineaTiempo(v){
  var c = B.recorrido(v).concat(B.ordenDe(v).tipo === 'venta' ? ['embarcado', 'entregado'] : ['inventario']), i = c.indexOf(v.fase), h = '';
  if(v.fase === 'orden' || v.fase === 'plan') i = -1;
  c.forEach(function(f, k){
    var F = B.fase(f), ent = v.historial.filter(function(x){ return x.fase === f && x.accion === 'entra' });
    var t0 = ent.length ? ent[0].ts : null, sig = k < i ? (v.historial.filter(function(x){ return x.accion === 'entra' && x.fase === c[k + 1] })[0] || {}).ts : null;
    var cl = k < i ? 'ok' : k === i ? 'act' + (v.estado === 'bloqueado' || f === 'reparacion' ? ' bloq' : '') : '';
    if(f === 'reparacion' && k < i) cl = 'rep';
    var der = k < i && t0 && sig ? dur((sig - t0) / B.HORA) : k === i ? dur(B.horasEn(v)) + ' de ' + B.objetivo(f) + ' h' : '';
    var veces = ent.length > 1 ? ' · ' + ent.length + ' veces' : '';
    h += '<div class="tl-p ' + cl + '"><span class="p">' + ico(k < i && f !== 'reparacion' ? 'check' : F.ico) + '</span><div><b>' + F.nombre + '</b><small>' +
      (k < i && t0 ? fecha(t0, true) + veces : k === i ? estadoDe(v).nombre + veces : 'Pendiente') + '</small></div><span class="der">' + der + '</span></div>';
  });
  return '<div class="tl">' + h + '</div>';
}
function lineaCaja(v){
  var c = ['pendiente', 'herreria', 'pintura', 'forrado', 'lista', 'montada'], i = c.indexOf(v.especial.fase);
  return '<div class="tl">' + c.map(function(f, k){
    var F = B.faseCaja(f), cl = k < i ? 'ok' : k === i ? 'act' : '';
    var t = (v.especial.historial.filter(function(x){ return x.fase === f })[0] || {}).ts;
    return '<div class="tl-p ' + cl + '"><span class="p">' + ico(k < i ? 'check' : F.ico) + '</span><div><b>' + F.nombre + '</b><small>' + (k === i ? 'Desde ' + fecha(v.especial.desde, true) : k < i ? (t ? fecha(t, true) : 'Hecho') : 'Pendiente') + '</small></div><span class="der">' + (k === i && f !== 'lista' && f !== 'montada' ? dur((Date.now() - v.especial.desde) / B.HORA) : '') + '</span></div>';
  }).join('') + '</div>';
}
function pestana(v, o, p){
  var fila = function(a, b){ return '<div class="campo" style="min-height:44px"><span class="lab" style="width:140px;color:var(--muted)">' + a + '</span><span style="flex:1">' + b + '</span></div>' };
  var falta = '<span style="color:var(--faint)">Al terminar armado</span>';
  if(p === 'info') return fila('Modelo', esc(B.nombreVeh(v))) + fila('Color', pc(v.color) + ' ' + B.color(v.color).nombre) +
    fila('Número de serie', v.serie ? esc(v.serie) : falta) + fila('Número de motor', v.motor ? esc(v.motor) : falta) + fila('Para', o.tipo === 'venta' ? 'Venta · ' + esc(o.vendedor) + ' · ' + esc((B.suc(o.sucursal) || {}).nombre || '') : 'Para stock' + (o.sucursal ? ' · ' + esc(B.suc(o.sucursal).nombre) : '')) +
    fila('Fecha de la orden', fecha(o.fecha)) + fila('Fecha requerida', fecha(o.requerida)) + fila('Kit', v.kit ? v.kit : '<span style="color:var(--faint)">Se reserva al programar</span>') + (o.nota ? fila('Observaciones', esc(o.nota)) : '');
  if(p === 'rev') return v.revisiones.length ? v.revisiones.slice().reverse().map(function(r){ return '<div style="padding:10px 0;border-bottom:1px solid var(--line-2)"><b>' + B.fase(r.fase).nombre + '</b> · ' + (r.paso ? '<span class="chip verde">Pasó</span>' : '<span class="chip rojo">No pasó</span>') + '<br><small style="color:var(--muted)">' + fecha(r.ts, true) + ' · ' + esc(r.quien) + '</small><div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px">' + r.resultados.map(function(x){ return '<span class="chip ' + (x.r === 'ok' ? 'verde' : x.r === 'mal' ? 'rojo' : '') + '">' + esc(x.t) + '</span>' }).join('') + '</div></div>' }).join('') : '<div class="vacio-g">Todavía no tiene revisiones registradas.</div>';
  if(p === 'fotos'){ var f = B.S.fotos[v.id] || []; return '<div style="padding:12px 0"><div class="fotos">' + f.slice().reverse().map(function(x){ return '<figure class="foto-f">' + (x.src ? '<a href="' + x.src + '" target="_blank" rel="noopener"><img src="' + x.src + '" alt=""></a>' : '<div class="ph">' + ico('image') + '</div>') + '<figcaption><b>' + esc(B.fase(x.fase).nombre) + '</b>' + fecha(x.ts, true) + (x.quien ? ' · ' + esc(x.quien) : '') + (x.nota ? '<br>' + esc(x.nota) : '') + '</figcaption></figure>' }).join('') + (f.length ? '' : '<div class="ph">' + ico('image') + '</div>') + '</div><label class="btn sec" style="margin-top:10px;cursor:pointer">' + ico('camera') + 'Tomar o subir foto<input type="file" accept="image/*" capture="environment" hidden id="expFoto"></label></div>' }
  if(p === 'prob'){ var ps = (v.problemasViejos || []).concat(v.problema ? [v.problema] : []); return ps.length ? ps.slice().reverse().map(function(x){ return '<div style="padding:10px 0;border-bottom:1px solid var(--line-2)"><b>' + esc(x.motivo) + '</b> ' + (x.resuelto ? '<span class="chip verde">Resuelto</span>' : '<span class="chip rojo">Abierto</span>') + '<div>' + esc(x.detalle) + '</div><small style="color:var(--muted)">' + fecha(x.desde, true) + (x.solucion ? ' · Solución: ' + esc(x.solucion) : '') + '</small></div>' }).join('') : '<div class="vacio-g">Sin problemas registrados.</div>' }
  if(p === 'hist') return '<div class="hist">' + v.historial.slice().reverse().map(function(x){ return '<div><small>' + fecha(x.ts, true) + '</small><span><b style="font-weight:600">' + esc(x.accion === 'entra' ? 'Entra a ' + B.fase(x.fase).nombre : x.accion.charAt(0).toUpperCase() + x.accion.slice(1)) + '</b>' + (x.nota ? ' · ' + esc(x.nota) : '') + '<br><small>' + esc(x.quien) + '</small></span></div>' }).join('') + '</div>';
  if(p === 'log'){
    var r = B.rutaDe(o.destino), e = v.embarque && B.E(v.embarque);
    return fila('Ruta', r ? esc(r.nombre) : '<span style="color:var(--faint)">Sin ruta</span>') + fila('Embarque', e ? e.id + ' · ' + {programado:'Programado', embarcado:'En camino', entregado:'Entregado'}[e.estado] : '—') +
      (e ? fila('Chofer', esc(e.chofer)) + fila('Salida', fecha(e.salida, true)) + fila('Entrega', fecha(e.entrega, true)) + fila('Flete', dinero(e.flete) + ' · ' + (e.pagado ? '<span class="chip verde">Pagado</span>' : '<span class="chip naranja">Pendiente</span>')) : '');
  }
  return '';
}

window.UIx = {seguro:seguro, blindar:blindar, ico:ico, esc:esc, $:$, $$:$$, dur:dur, fecha:fecha, dinero:dinero, sil:sil, silVer:silVer, pc:pc, arriba:arriba, chipEstado:chipEstado, tiempo:tiempo,
  progreso:progreso, progresoCaja:progresoCaja, UI:UI, U:U, alcance:alcance, bodegaUsuario:bodegaUsuario, pintar:pintar, ir:ir, entrar:entrar, buscar:buscar, norm:norm,
  rutaInfo:rutaInfo, alertas:alertas, pop:pop, cerrarPop:cerrarPop, abrirPanel:abrirPanel, cerrarPanel:cerrarPanel, abrirModal:abrirModal, cerrarModal:cerrarModal,
  confirmar:confirmar, fichaVeh:fichaVeh, toast:toast, toastError:toastError, hacer:hacer, ejecutar:ejecutar, accionPrincipal:accionPrincipal, botonAccion:botonAccion, menuVeh:menuVeh,
  menuDemo:menuDemo, modalProblema:modalProblema, elegirResp:elegirResp, abrirVeh:abrirVeh, guardarFoto:guardarFoto, modalRevision:modalRevision, modalResolver:modalResolver, pedirSerie:pedirSerie};
B.alCambiar(function(){ pintar() });

// La computadora se vuelve a leer sola cada 20 segundos y avisa lo que se revisó en las tablets (consejo, 15-dic-2026)
// No lo hace con una ventana o ficha abierta, ni mientras se escribe
function revisionesVistas(){ var r = {}; (B.S.vehiculos || []).forEach(function(v){ (v.revisiones || []).forEach(function(x){ r[v.id + '|' + x.ts] = 1 }) }); return r }
var leyendo = false;
function releer(){
  var u = U(); if(!u || u.rol === 'tablet' || leyendo || document.hidden) return;
  if($('.modal') || $('.panel') || $('.pop')) return;
  var a = document.activeElement; if(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  var antes = revisionesVistas(); leyendo = true;
  Datos.cargar().then(function(){
    leyendo = false;
    (B.S.vehiculos || []).forEach(function(v){ (v.revisiones || []).forEach(function(x){
      if(antes[v.id + '|' + x.ts] || x.quien === u.nombre) return;
      toast((x.fase === 'final' ? 'Revisión final' : 'Revisión') + ' de ' + B.corto(v) + ' · ' + (x.paso ? 'pasó' : 'no pasó, a Reparación') + (x.quien ? ' · la hizo ' + x.quien : ''));
    }) });
  }, function(){ leyendo = false });
}
setInterval(releer, 20000);
document.addEventListener('visibilitychange', function(){ if(!document.hidden) releer() });
window.addEventListener('hashchange', function(){ cerrarPanel(); pintar() });
/* Botón atrás del navegador (22-dic-2026, pedido del usuario): primero cierra lo que esté abierto (ficha, ventana, lista, menú);
   en la tablet regresa a la pantalla anterior; con algo capturado, pregunta. Al abrir algo se agrega un paso al historial
   ("capa"): atrás sale de ese paso y se cierra la capa de encima, igual que con Esc. Si se cerró con la ✕, el paso sobra y se brinca. */
var hist = history.state && history.state.n != null ? history.state : null;
if(!hist){ hist = {n:0}; history.replaceState(hist, '') }
function hayVentana(){ return !!$('.np-ven,.modal,.panel,.pop') }
function hayCapa(){ var u = U(); return hayVentana() || !!$('.mv-lado.abierta') || !!(u && u.rol === 'tablet' && $('.tab-atras[data-atras]')) }
function anotarCapa(){ if(!hist.capa && hayCapa()){ hist = {n:hist.n + 1, capa:1}; history.pushState(hist, '') } }
function esc27(){ document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true, cancelable:true})) }
function cerrarCapa(){
  if(!$('.np-ven,.pop') && modalAbierto && !modalAbierto.seguro && modalAbierto.el.dataset.tocado){
    seguro('¿Salir sin guardar?', 'Se va a perder lo que capturaste.', 'Sí, salir', esc27); return;
  }
  if(hayVentana() || $('.mv-lado.abierta')){ esc27(); return }
  var b = $('.tab-atras[data-atras]'); if(b) b.click();
}
window.addEventListener('popstate', function(e){
  var antes = hist, st = e.state;
  if(!st || st.n == null){ hist = {n:antes.n + 1}; history.replaceState(hist, ''); return }   // pantalla nueva del menú
  hist = st;
  if(!antes.capa || st.n >= antes.n) return;
  if(!hayCapa()){ history.back(); return }
  cerrarCapa();
  if(hayCapa()) history.forward();   // todavía queda algo abierto: se regresa a su paso
});
new MutationObserver(anotarCapa).observe(document.body, {childList:true});
// Lo que se escribe o escoge en una ventana cuenta como capturado
function tocar(e){
  var m = modalAbierto && modalAbierto.el; if(!m || !m.contains(e.target)) return;
  if(e.type === 'input' || e.target.closest('.modal-b button') && $('input,textarea,.np-c', m)) m.dataset.tocado = '1';
}
document.addEventListener('input', tocar, true); document.addEventListener('click', tocar, true);
window.UIx.anotarCapa = anotarCapa;
// Arranca cuando datos.js ya leyó Supabase
function arrancar(){
  if(window.EN_VIVO){
    var c = Datos.cuenta;
    entrar(c.rol === 'tablet' ? 'tablets' : c.ver ? 'bodega1' : c.bodega, true);
    return;
  }
  UI.bodega = localStorage.getItem('bma-demo-bodega') || 'todas';
  var guardado = COMO || localStorage.getItem('bma-bodegas-usuario');
  if(!USU.some(function(u){ return u.id === guardado })) guardado = 'bodega1';
  entrar(guardado, true);
}
window.UIx.arrancar = arrancar;
})();
