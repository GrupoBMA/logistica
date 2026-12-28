/* Grupo BMA — Operaciones · pantallas */
(function(){
'use strict';
var B = BMA, X = UIx, ico = X.ico, esc = X.esc, $ = X.$, $$ = X.$$;
var Vistas = window.Vistas = {};
function S(){ return B.S }
function mios(){ return S().vehiculos.filter(X.alcance) }
function rol(){ return X.U().rol }
function cambiar(fn, msg){ fn(); B.guardar(); X.pintar(); if(msg) X.toast(msg) }
var mem = function(k, d){ var v = localStorage.getItem('bma-ui-' + k); return v == null ? d : v };
var recordar = function(k, v){ localStorage.setItem('bma-ui-' + k, v) };

/* Orden de importancia: bloqueados, prioridad, más atrasados, más tiempo */
function porUrgencia(a, b){
  return (b.estado === 'bloqueado') - (a.estado === 'bloqueado') || (b.prioridad === 'alta') - (a.prioridad === 'alta') ||
    B.atraso(b) - B.atraso(a) || B.horasEn(b) - B.horasEn(a);
}
function seg(opciones, actual, attr){
  return '<div class="seg">' + opciones.map(function(o){ return '<button data-' + attr + '="' + o[0] + '" class="' + (actual === o[0] ? 'on' : '') + '">' + (o[2] ? ico(o[2]) : '') + o[1] + (o[3] != null ? ' <span class="n">' + o[3] + '</span>' : '') + '</button>' }).join('') + '</div>';
}
function vacio(t, d){ return '<div class="vacio-g"><b>' + esc(t) + '</b>' + esc(d || '') + '</div>' }

/* ---------- Piezas reutilizables ---------- */
// La remisión va primero (pedido del usuario, 11-dic-2026): el número en grande y abajo la parte o el vendedor
function remCelda(v, enLista){
  var o = B.ordenDe(v);
  if(enLista && o.tipo === 'venta'){
    // En Lista (pedido del usuario, 11-dic-2026): el puro número y abajo la sucursal, como los que llevan vendedor
    var abajo = [v.parte, o.sucursal || o.vendedor].filter(Boolean).join(' · ');
    var num = o.num && o.sucursal && o.num.slice(-(o.sucursal.length + 3)) === ' - ' + o.sucursal ? o.num.slice(0, -(o.sucursal.length + 3)) : o.num;
    // Si la remisión es larga (FACT-13), la letra baja para que se vea completa (pedido del usuario, 12-dic-2026)
    var largo = String(num || '').length, tam = largo >= 7 ? ' l7' : largo === 6 ? ' l6' : '';
    return '<div class="rm grande' + tam + '"><b>' + esc(num) + '</b>' + (abajo ? '<small>' + esc(abajo) + '</small>' : '') + '</div>';
  }
  if(o.tipo !== 'venta') return '<div class="rm otro"><b>Para stock</b>' + (v.parte ? '<small>' + esc(v.parte) + '</small>' : '') + '</div>';
  var sub = [v.parte, !o.sucursal && o.vendedor].filter(Boolean).join(' · ');
  return '<div class="rm"><b>' + esc(o.num || o.remision) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>';
}
function tarjeta(v){
  var o = B.ordenDe(v), x = B.ver(v.version), s = X.accionPrincipal(v);
  return '<div class="tv' + (v.estado === 'bloqueado' ? ' bloq' : '') + '" data-veh="' + v.id + '" role="button" tabindex="0">' + remCelda(v, true) + X.sil(v) +
    '<div class="t1">' + X.pc(v.color) + '<span>' + esc(x.modelo + ' · ' + x.conf) + '</span></div>' +
    '<div class="t2"><span>' + esc(B.destinoDe(v)) + '</span></div>' +
    '<div class="t3">' + X.tiempo(v) +
      (v.especial ? '<span class="chip navy" title="' + esc(v.especial.caja) + '">' + ico('package') + B.faseCaja(v.especial.fase).corto + '</span>' : '') +
      (v.estado === 'bloqueado' ? '<span class="chip rojo">' + ico('lock') + esc(v.problema.motivo) + '</span>' : v.estado === 'trabajo' || v.estado === 'pendiente' && v.fase !== 'orden' && v.fase !== 'plan' ? '<span class="chip azul"><span class="d"></span>En trabajo</span>' : v.estado === 'espera' ? '<span class="chip naranja"><span class="d"></span>En espera</span>' : '') +
      (v.prioridad === 'alta' ? '<span class="chip rojo" title="Prioridad">' + ico('star') + '</span>' : '') +
      (s && s.ok && v.estado !== 'bloqueado' ? '<button class="btn pri chico avz" data-acc="' + v.id + '">' + esc(s.texto) + '</button>' : '') +
    '</div></div>';
}
function cabLista(){ return '<div class="lh"><span>Remisión</span><span>Vehículo</span><span>Destino</span><span>Progreso</span><span>Fecha de compra</span><span>Estado</span><span style="text-align:right">Siguiente acción</span></div>' }
function filaLista(v){
  var o = B.ordenDe(v), x = B.ver(v.version);
  return '<div class="lr" data-veh="' + v.id + '">' + remCelda(v, true) +
    '<div class="veh">' + X.sil(v) + '<div style="min-width:0"><b>' + X.pc(v.color) + esc(x.modelo) + ' <span style="font-weight:500;color:var(--muted)">' + esc(x.conf) + '</span>' + (v.prioridad === 'alta' ? '<span style="color:var(--red)" title="Prioridad">' + ico('star') + '</span>' : '') + '</b><small>' + esc(B.color(v.color).nombre) + (v.especial ? ' · ' + esc(v.especial.caja) : '') + '</small>' + (sinCP(v) ? '<span class="chip naranja cp-pend cp-angosto">CP pendiente</span>' : '') + (v.problema && v.problema.porConfirmar ? '<span class="chip rojo por-conf">Por confirmar</span>' : '') + '</div></div>' +
    // Entregados: el destino, la fecha y el chofer con que salió (pedido del usuario, 14-dic-2026)
    (v.entregaDatos ? '<div class="dest"><b>' + esc(v.entregaDatos.destino) + '</b><small>' + esc(fechaCorta(v.entregaDatos.fecha)) + '</small><small>Chofer: ' + esc(v.entregaDatos.chofer) + '</small></div>'
      : '<div class="dest"><b>' + esc(B.destinoDe(v)) + '</b><small>' + B.bodega(v.bodega).nombre + '</small>' + (sinCP(v) ? '<span class="chip naranja cp-pend">CP pendiente</span>' : '') + '</div>') +
    '<div>' + X.progreso(v) + (v.especial ? '<div style="margin-top:4px;display:flex;align-items:center;gap:6px"><small style="color:var(--muted);font-size:11px">Caja</small>' + X.progresoCaja(v) + '</div>' : '') + '</div>' +
    '<div class="fcompra">' + fechaCompra(o) + '</div><div>' + X.chipEstado(v) + '</div>' +
    '<div class="acc">' + (GRUPO[v.id] === 'espera' ? '<span class="chip morado">' + ico('lock') + 'Esperan piezas</span>' : X.botonAccion(v, true)) + '</div></div>';
}
// Venta sin código postal (puede quedar pendiente, pero se marca en la lista; pedido del usuario, 15-dic-2026)
function sinCP(v){ var o = B.ordenDe(v); return o.tipo === 'venta' && !o.cp && !v.entregaDatos && v.fase !== 'cancelado' && v.fase !== 'entregado' }
function fechaCorta(iso){ var p = String(iso || '').split('-'); return p.length === 3 ? +p[2] + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][+p[1] - 1] + ' ' + p[0] : iso || '' }
function fechaCompra(o){
  if(o.tipo !== 'venta' || !o.fecha) return '<span style="color:var(--muted)">—</span>';
  var d = new Date(o.fecha);
  return esc(d.getDate() + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''));
}
function lista(vs){ return vs.length ? '<div class="lista">' + cabLista() + vs.map(filaLista).join('') + '</div>' : '<div class="lista">' + vacio('Nada por aquí', 'Cambia los filtros para ver más vehículos.') + '</div>' }

/* ======================================================================
   INICIO (cambia según el usuario)
   ====================================================================== */
Vistas.inicio = {
  titulo:function(){ return {admin:'Ajustes', gerente:'Hoy en la operación', bodega:'Hoy'}[rol()] || 'Inicio' },
  dibujar:function(c){ ({admin:ajustes, gerente:control, bodega:hoyBodega}[rol()] || control)(c) }
};

/* ---------- Gerente operativo: centro de control ---------- */
function control(c){
  var vs = mios(), prod = vs.filter(B.enProduccion), bloq = vs.filter(function(v){ return v.estado === 'bloqueado' });
  var tarde = vs.filter(function(v){ return (B.enProduccion(v) || v.fase === 'plan') && B.atraso(v) });
  var hoy = new Date().toDateString();
  var term = vs.filter(function(v){ return v.historial.some(function(h){ return h.fase === 'listo' && h.accion === 'entra' && new Date(h.ts).toDateString() === hoy }) });
  var h = '<div class="kpis">' +
    '<button class="kpi" data-ir="produccion"><small>' + ico('columns') + 'En producción</small><b>' + prod.length + '</b></button>' +
    '<button class="kpi rojo" data-ir="problemas"><small>' + ico('lock') + 'Bloqueados</small><b>' + bloq.length + '</b></button>' +
    '<button class="kpi naranja" data-ir="produccion" data-f="tarde"><small>' + ico('clock') + 'Fuera de tiempo</small><b>' + tarde.length + '</b></button>' +
    '<button class="kpi verde" data-ir="produccion" data-f="listo"><small>' + ico('flag') + 'Terminados hoy</small><b>' + term.length + '</b></button></div>';
  // Cuellos de botella
  var fases = ['plan', 'armado', 'revision', 'reparacion', 'pintura', 'montaje', 'final'];
  var datos = fases.map(function(f){
    var en = vs.filter(function(v){ return v.fase === f }), prom = en.length ? en.reduce(function(s, v){ return s + B.horasEn(v) }, 0) / en.length : 0;
    return {f:f, n:en.length, prom:prom, obj:B.objetivo(f), tarde:en.filter(function(v){ return B.atraso(v) }).length};
  });
  var peor = datos.slice().sort(function(a, b){ return b.tarde - a.tarde || b.n - a.n })[0];
  h += '<div class="sec-t"><h2>Cuellos de botella</h2><small>Tiempo promedio en cada fase contra su objetivo</small></div><div class="card cuellos"><div class="cu-cab"><span>Fase</span><span>Hay</span><span>Promedio contra objetivo</span><span>Promedio</span><span style="text-align:right">Atrasados</span></div>' +
    datos.map(function(d){
      var max = Math.max(d.obj * 2.2, d.prom, 1), cl = d.prom > d.obj * 2 ? 'rojo' : d.prom > d.obj ? 'naranja' : '';
      return '<button class="cu' + (d === peor && d.tarde ? ' peor' : '') + '" data-fase="' + d.f + '"><span class="nom">' + ico(B.fase(d.f).ico) + B.fase(d.f).corto + '</span><span class="cant">' + d.n + '</span>' +
        '<span class="barra"><i class="' + cl + '" style="width:' + Math.min(100, d.prom / max * 100) + '%"></i><span class="obj" style="left:' + (d.obj / max * 100) + '%" title="Objetivo ' + d.obj + ' h"></span></span>' +
        '<span class="t"><b>' + (d.n ? X.dur(d.prom) : '—') + '</b> de ' + d.obj + ' h</span><span class="tard">' + (d.tarde ? d.tarde + ' tarde' : '') + '</span></button>';
    }).join('') + '</div>';
  if(peor && peor.tarde) h += '<div class="aviso-b naranja" style="margin-top:10px">' + ico('alert') + '<span>El trabajo se está juntando en <b>' + B.fase(peor.f).nombre + '</b>: ' + peor.n + ' vehículos y ' + peor.tarde + ' fuera de tiempo.</span></div>';
  // Problemas
  h += '<div class="sec-t"><h2>Problemas que requieren atención</h2><small>' + bloq.length + ' detenidos</small><span class="der"><button class="btn sec chico" data-ir="problemas">Ver todos</button></span></div>' + problemas(vs, 4);
  // Embarques que se liberan
  h += '<div class="sec-t"><h2>Vehículos que liberan un embarque</h2><small>Terminar estos completa una ruta</small></div>' + liberan();
  c.innerHTML = h;
  $$('[data-ir]', c).forEach(function(b){ b.onclick = function(){ if(b.dataset.f) recordar('prodFiltro', b.dataset.f); X.ir(b.dataset.ir) } });
  $$('[data-fase]', c).forEach(function(b){ b.onclick = function(){ panelFase(b.dataset.fase) } });
  enlazarProblemas(c);
}
function liberan(){
  var tarjetas = S().rutas.map(function(r){ return {r:r, i:X.rutaInfo(r)} }).filter(function(x){
    return x.i.listos.length && x.i.faltan.length && x.i.faltan.length <= 3 && x.i.faltan.filter(X.alcance).length;
  }).sort(function(a, b){ return a.i.faltan.length - b.i.faltan.length });
  if(!tarjetas.length) return '<div class="card">' + vacio('Ninguna ruta depende de pocos vehículos', '') + '</div>';
  return '<div class="embq">' + tarjetas.map(function(x){
    return '<div class="embq-c"><h4>' + ico('route') + esc(x.r.nombre) + '<span class="chip verde" style="margin-left:auto">' + x.i.listos.length + ' de ' + x.i.vs.length + ' listos</span></h4>' +
      '<small style="color:var(--muted)">Salida tentativa ' + X.fecha(x.r.salida) + '</small>' +
      x.i.faltan.map(function(v){ return '<div class="falta" data-veh="' + v.id + '">' + X.sil(v) + '<div style="flex:1;min-width:0"><b style="font-size:13.5px">' + esc(B.nombreVeh(v)) + '</b><br><small style="color:var(--muted)">' + esc(B.corto(v)) + ' · ' + B.bodega(v.bodega).nombre + ' · ' + B.fase(v.fase).corto + ' ' + X.dur(B.horasEn(v)) + '</small>' +
        (v.problema ? '<br><span class="chip rojo" style="margin-top:4px">' + ico('lock') + esc(v.problema.detalle) + '</span>' : '') + '</div>' + (v.prioridad === 'alta' ? '<span class="chip rojo">' + ico('star') + 'Prioridad</span>' : '') + '</div>' }).join('') +
      (x.i.faltan.some(function(v){ return v.prioridad !== 'alta' }) && rol() !== 'bodega' ? '<button class="btn sec chico" style="margin-top:10px" data-prio="' + x.r.id + '">' + ico('star') + 'Priorizar los que faltan</button>' : '') + '</div>';
  }).join('') + '</div>';
}
/* Problemas agrupados por causa */
function problemas(vs, limite){
  var abiertos = vs.filter(function(v){ return v.problema });
  if(!abiertos.length) return '<div class="card">' + vacio('Sin problemas abiertos', 'Nada está detenido ahora.') + '</div>';
  var g = {};
  abiertos.forEach(function(v){ var k = v.problema.causa || v.problema.detalle; (g[k] = g[k] || []).push(v) });
  var grupos = Object.keys(g).map(function(k){ return {k:k, vs:g[k].sort(porUrgencia)} }).sort(function(a, b){
    return b.vs.length - a.vs.length || Math.min.apply(null, a.vs.map(function(v){ return v.problema.desde })) - Math.min.apply(null, b.vs.map(function(v){ return v.problema.desde }));
  });
  if(limite) grupos = grupos.slice(0, limite);
  return grupos.map(function(gr){
    var p0 = gr.vs[0].problema, viejo = Math.min.apply(null, gr.vs.map(function(v){ return v.problema.desde }));
    var titulo = gr.vs.length > 1 ? gr.vs.length + ' vehículos detenidos por ' + gr.k.charAt(0).toLowerCase() + gr.k.slice(1) : esc(p0.motivo) + ': ' + esc(p0.detalle);
    return '<div class="prob-g"><div class="prob-gh"><span class="ic' + (p0.motivo === 'No pasó la revisión' ? ' naranja' : '') + '">' + ico(p0.motivo === 'No pasó la revisión' ? 'hammer' : 'lock') + '</span><div><b>' + titulo + '</b><small>' + esc(p0.motivo) + ' · el más antiguo hace ' + X.dur((Date.now() - viejo) / B.HORA) + (p0.compromiso ? ' · compromiso ' + X.fecha(p0.compromiso) : '') + '</small></div>' +
      '<div class="der">' + (rol() === 'gerente' || rol() === 'admin' ? '<button class="btn sec chico" data-comp="' + esc(gr.k) + '">' + ico('calendar') + 'Fecha compromiso</button>' : '') + '</div></div>' +
      gr.vs.map(function(v){
        var p = v.problema, r = p.resp && B.persona(p.resp);
        return '<div class="prob-v" data-veh="' + v.id + '">' + X.sil(v) + '<div><b>' + esc(B.nombreVeh(v)) + '</b><small>' + esc(B.etiqueta(v)) + ' · ' + esc(B.destinoDe(v)) + '</small></div>' +
          '<div><small>' + B.bodega(v.bodega).nombre + '</small><br><b style="font-size:13px">' + B.fase(v.fase).corto + '</b></div>' +
          '<div><span class="tiempo ' + ((Date.now() - p.desde) / B.HORA > 48 ? 'muy' : 'tarde') + '">' + ico('clock') + X.dur((Date.now() - p.desde) / B.HORA) + ' detenido</span></div>' +
          '<div><span class="prio" style="display:inline-block;background:' + (v.prioridad === 'alta' ? 'var(--red)' : 'var(--faint)') + '"></span> <small>' + (v.prioridad === 'alta' ? 'Alta' : 'Normal') + '</small></div>' +
          '<div><button class="resp" data-resp="' + v.id + '">' + (r ? '<span class="av" style="background:#8E8E93">' + r.nombre.split(' ').map(function(x){ return x[0] }).join('') + '</span>' + esc(r.nombre) : '<span class="link">Asignar responsable</span>') + '</button></div>' +
          '<button class="icb" data-menu="' + v.id + '" title="Más">' + ico('more') + '</button></div>';
      }).join('') + '</div>';
  }).join('');
}
function enlazarProblemas(c){
  $$('[data-resp]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); X.elegirResp(B.V(b.dataset.resp), b) } });
  $$('[data-comp]', c).forEach(function(b){ b.onclick = function(e){
    e.stopPropagation();
    var k = b.dataset.comp, vs = mios().filter(function(v){ return v.problema && (v.problema.causa || v.problema.detalle) === k });
    X.pop(b, [{titulo:'¿Para cuándo queda?'}].concat([['Hoy', 0], ['Mañana', 1], ['En 2 días', 2], ['En una semana', 7]].map(function(o){
      return {t:o[0], fn:function(){ cambiar(function(){ vs.forEach(function(v){ var d = new Date(Date.now() + o[1] * B.DIA); d.setHours(18, 0, 0, 0); v.problema.compromiso = d.getTime() }); B.anotar('Fecha compromiso', k + ' · ' + o[0]) }, 'Compromiso: ' + o[0].toLowerCase()) }};
    })));
  } });
  $$('[data-prio]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); var i = X.rutaInfo(B.ruta(b.dataset.prio)); i.faltan.forEach(function(v){ if(v.prioridad !== 'alta') B.hacer('prioridad', v, 'alta') }); X.toast('Se marcaron como prioridad') } });
}
function panelFase(f){
  X.abrirPanel(B.fase(f).nombre, function(b){
    var vs = mios().filter(function(v){ return v.fase === f }).sort(porUrgencia);
    b.innerHTML = '<div class="grupo">' + (vs.length ? vs.map(function(v){ return '<div class="fila-h" data-veh="' + v.id + '" style="cursor:pointer">' + X.sil(v) + '<div style="flex:1;min-width:0"><b>' + esc(B.nombreVeh(v)) + '</b><small>' + esc(B.etiqueta(v)) + ' · ' + B.bodega(v.bodega).nombre + '</small></div><div class="der">' + X.tiempo(v) + X.chipEstado(v) + '</div></div>' }).join('') : vacio('Vacío', '')) + '</div>';
  });
}

/* ---------- Encargado de bodega: Hoy ---------- */
function hoyBodega(c){
  var u = X.U(), vs = mios(), bod = u.bodega;
  var cont = S().contenedores.filter(function(x){ return x.estado === 'por revisar' && x.bodega === bod });
  var ped = vs.filter(function(v){ return v.fase === 'orden' }), hoy = vs.filter(function(v){ return v.fase === 'plan' && v.dia !== 'manana' });
  var bloq = vs.filter(function(v){ return v.estado === 'bloqueado' }), tarde = vs.filter(function(v){ return B.enProduccion(v) && B.atraso(v) });
  var listos = vs.filter(function(v){ return v.fase === 'listo' }), kits = B.kitsLibres(bod).length;
  function tj(ic, cl, n, t, d, ir){ return '<button class="hoy-c" data-ir="' + ir + '"><span class="ic ' + cl + '">' + ico(ic) + '</span><b>' + n + '</b><span>' + t + '</span><small>' + d + '</small></button>' }
  var h = '<div class="sec-t" style="margin-top:4px"><h2>' + X.fecha(Date.now()).replace('Hoy', DIASEM()) + '</h2><span class="der"><button class="btn pri" id="nuevaOrden">' + ico('plus') + 'Nueva orden</button></span></div><div class="hoy">' +
    (cont.length ? tj('box', '', cont.length, 'Contenedor por revisar', cont.map(function(x){ return x.id }).join(', '), 'inventario') : '') +
    tj('inbox', ped.length ? 'naranja' : '', ped.length, 'Pedidos por programar', ped.filter(function(v){ return v.estado === 'espera' }).length + ' sin kits', 'armado') +
    tj('calendar', '', hoy.length + ' de ' + S().capacidad[bod], 'Programados para hoy', 'Capacidad diaria de armado', 'armado') +
    tj('lock', bloq.length ? 'rojo' : '', bloq.length, 'Bloqueados', bloq.length ? 'Necesitan solución' : 'Nada detenido', 'problemas') +
    tj('clock', tarde.length ? 'naranja' : '', tarde.length, 'Fuera de tiempo', 'En producción', 'produccion') +
    tj('flag', 'verde', listos.length, 'Listos para salir', 'Esperan su embarque', 'produccion') +
    tj('layers', '', kits, 'Kits disponibles', 'En ' + B.bodega(bod).nombre, 'inventario') + '</div>';
  var urg = vs.filter(function(v){ return B.enFlujo(v) && v.fase !== 'listo' && v.fase !== 'orden' && (v.estado === 'bloqueado' || B.atraso(v) || v.prioridad === 'alta') }).sort(porUrgencia).slice(0, 8);
  h += '<div class="sec-t"><h2>Atender primero</h2><small>Bloqueados, prioridades y fuera de tiempo</small></div>' + lista(urg);
  c.innerHTML = h;
  $$('[data-ir]', c).forEach(function(b){ b.onclick = function(){ X.ir(b.dataset.ir) } });
  $('#nuevaOrden', c).onclick = function(){ nuevaOrden() };
}
function DIASEM(){ var d = new Date(); return ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][d.getDay()] + ' ' + d.getDate() }

/* ---------- Administrador: ajustes ---------- */
var ajSec = 'procesos';
function ajustes(c){
  var secs = [['procesos', 'Procesos y tiempos', 'clock'], ['usuarios', 'Usuarios y permisos', 'users'], ['bodegas', 'Bodegas', 'layers'], ['modelos', 'Catálogo de modelos', 'box'],
    ['motivos', 'Motivos de bloqueo', 'lock'], ['revisiones', 'Revisiones', 'clipboard'], ['mapa', 'Mapa de la bodega', 'map'], ['vercomo', 'Ver como otro usuario', 'user']];
  var h = '<div class="ajus"><div class="ajus-m">' + secs.map(function(s){ return '<button data-aj="' + s[0] + '" class="' + (ajSec === s[0] ? 'on' : '') + '">' + ico(s[2]) + s[1] + '</button>' }).join('') + '</div><div>';
  var fila = function(a, b){ return '<div class="campo"><span class="lab" style="width:auto;flex:1">' + a + '</span>' + b + '</div>' };
  var num = function(k, v){ return '<span class="stepper"><button data-dec="' + k + '">−</button><input data-num="' + k + '" value="' + v + '" inputmode="numeric"><button data-inc="' + k + '">+</button></span>' };
  if(ajSec === 'procesos') h += '<div class="lbl">Tiempo objetivo de cada fase (horas)</div><div class="grupo">' + B.FASES.filter(function(f){ return f.obj }).map(function(f){ return fila(ico(f.ico) + ' ' + f.nombre + (f.cond ? ' <span class="chip">Condicional</span>' : ''), num('obj:' + f.id, S().objetivos[f.id])) }).join('') + '</div>' +
    '<div class="lbl">Fabricación de cajas especiales (horas)</div><div class="grupo">' + B.FASES_CAJA.filter(function(f){ return f.obj }).map(function(f){ return fila(ico(f.ico) + ' ' + f.nombre, num('obj:caja_' + f.id, S().objetivos['caja_' + f.id])) }).join('') + '</div>';
  if(ajSec === 'usuarios') h += '<div class="grupo">' + B.USUARIOS.map(function(u){ return '<div class="fila-h"><span class="av" style="background:' + u.color + '">' + u.ini + '</span><div><b>' + esc(u.nombre) + '</b><small>' + esc(u.detalle) + (u.bodega ? ' · solo ' + B.bodega(u.bodega).nombre : '') + '</small></div><div class="der"><span class="chip">' + {admin:'Administrador', logistica:'Logística', gerente:'Gerente', bodega:'Bodega', tablet:'Tablet'}[u.rol] + '</span></div></div>' }).join('') + '</div>' +
    '<div class="lbl">Empleados con PIN (modo tablet)</div><div class="grupo">' + B.PERSONAS.map(function(p){ return '<div class="fila-h"><span class="av" style="background:#8E8E93">' + p.nombre.split(' ').map(function(x){ return x[0] }).join('') + '</span><div><b>' + esc(p.nombre) + '</b><small>' + p.puesto + ' · ' + B.bodega(p.bodega).nombre + '</small></div><div class="der"><span class="chip">PIN de prueba ' + p.pin + '</span></div></div>' }).join('') + '</div>';
  if(ajSec === 'bodegas') h += '<div class="grupo">' + B.BODEGAS.map(function(b){ return fila('<b>' + b.nombre + '</b> · ' + b.apodo + '<br><small style="color:var(--muted)">Vehículos que se pueden armar por día</small>', num('cap:' + b.id, S().capacidad[b.id])) }).join('') + '</div>';
  if(ajSec === 'modelos') h += '<div class="kits">' + B.VERS.map(function(v){ return '<div class="kit">' + X.silVer(v.id) + '<b>' + v.modelo + '</b><small style="color:var(--muted)">' + v.conf + ' · ' + v.fam + '</small></div>' }).join('') + '</div>' +
    '<div class="lbl">Colores</div><div class="colores">' + B.COLORES.map(function(c){ return '<span class="colo" style="background:' + c.hex + '" title="' + c.nombre + '"></span>' }).join('') + '</div>' +
    '<div class="lbl">Cajas especiales</div><div class="pild">' + B.CAJAS.map(function(x){ return '<span class="pil">' + x + '</span>' }).join('') + '</div>';
  if(ajSec === 'motivos') h += '<div class="grupo">' + S().motivos.map(function(m, i){ return fila(esc(m), m === 'No pasó la revisión' ? '<span class="chip">Del sistema</span>' : '<button class="btn sec chico" data-qm="' + i + '">Quitar</button>') }).join('') +
    '<div class="campo"><input id="nuevoMotivo" placeholder="Nuevo motivo"><button class="btn pri chico" id="addMotivo">Agregar</button></div></div>';
  if(ajSec === 'revisiones') h += '<div class="lbl">Revisión, mecánica y activación</div><div class="grupo">' + B.CHECK_REV.map(function(x){ return fila(esc(x.t), x.crit ? '<span class="chip rojo">Obligatorio</span>' : '<span class="chip">Opcional</span>') }).join('') + '</div>' +
    '<div class="lbl">Revisión final</div><div class="grupo">' + B.CHECK_FINAL.map(function(x){ return fila(esc(x.t), x.crit ? '<span class="chip rojo">Obligatorio</span>' : '<span class="chip">Opcional</span>') }).join('') + '</div>';
  if(ajSec === 'mapa') h += '<div class="aviso-b azul">' + ico('map') + '<span>Acomoda cada área como está en la bodega real: columna (1 a 12), fila, ancho y alto.</span></div><div class="grupo">' + Object.keys(S().mapa).map(function(k){
    var p = S().mapa[k]; return fila(AREAS[k].n, ['Col', 'Fila', 'Ancho', 'Alto'].map(function(t, i){ return '<small style="color:var(--muted)">' + t + '</small>' + num('map:' + k + ':' + i, p[i]) }).join(' '));
  }).join('') + '</div>';
  if(ajSec === 'vercomo') h += '<div class="rejilla">' + B.USUARIOS.filter(function(u){ return u.rol !== 'admin' }).map(function(u){ return '<button class="hoy-c" data-como="' + u.id + '"><span class="av" style="background:' + u.color + ';width:40px;height:40px">' + u.ini + '</span><span>' + esc(u.nombre) + '</span><small>' + esc(u.detalle) + '</small></button>' }).join('') + '</div>';
  c.innerHTML = h + '</div></div>';
  $$('[data-aj]', c).forEach(function(b){ b.onclick = function(){ ajSec = b.dataset.aj; X.pintar() } });
  function poner(k, v){
    v = Math.max(k.indexOf('map:') === 0 ? 1 : 0, parseInt(v, 10) || 0);
    cambiar(function(){
      var p = k.split(':');
      if(p[0] === 'obj'){ B.anotar('Tiempo objetivo', p[1], {antes:S().objetivos[p[1]] + ' h', despues:v + ' h'}); S().objetivos[p[1]] = v }
      if(p[0] === 'cap'){ B.anotar('Capacidad diaria', B.bodega(p[1]).nombre, {antes:S().capacidad[p[1]], despues:v}); S().capacidad[p[1]] = v }
      if(p[0] === 'map') S().mapa[p[1]][+p[2]] = Math.min(12, v);
    });
  }
  $$('[data-dec]', c).forEach(function(b){ b.onclick = function(){ var i = $('[data-num="' + b.dataset.dec + '"]', c); poner(b.dataset.dec, +i.value - 1) } });
  $$('[data-inc]', c).forEach(function(b){ b.onclick = function(){ var i = $('[data-num="' + b.dataset.inc + '"]', c); poner(b.dataset.inc, +i.value + 1) } });
  $$('[data-num]', c).forEach(function(i){ i.onchange = function(){ poner(i.dataset.num, i.value) } });
  $$('[data-qm]', c).forEach(function(b){ b.onclick = function(){ cambiar(function(){ var m = S().motivos.splice(+b.dataset.qm, 1); B.anotar('Motivo de bloqueo quitado', m[0]) }) } });
  var am = $('#addMotivo', c); if(am) am.onclick = function(){ var t = $('#nuevoMotivo', c).value.trim(); if(t) cambiar(function(){ S().motivos.splice(S().motivos.length - 1, 0, t); B.anotar('Motivo de bloqueo agregado', t) }, 'Motivo agregado') };
  $$('[data-como]', c).forEach(function(b){ b.onclick = function(){ X.entrar(b.dataset.como) } });
}

/* ======================================================================
   PRODUCCIÓN: flujo, lista y mapa
   ====================================================================== */
var AREAS = {
  recepcion:{n:'Recepción de contenedores', i:'truck'}, kits:{n:'Inventario de kits', i:'layers'}, pedidos:{n:'Pedidos sin programar', i:'inbox', f:'orden'},
  plan:{n:'Plan de armado', i:'calendar', f:'plan'}, armado:{n:'Armado', i:'wrench', f:'armado'}, revision:{n:'Revisión, mecánica y activación', i:'clipboard', f:'revision'},
  reparacion:{n:'Reparación', i:'hammer', f:'reparacion'}, herreria:{n:'Herrería · cajas especiales', i:'anvil'}, pintura:{n:'Detallado y pintura', i:'brush', f:'pintura'},
  montaje:{n:'Montaje', i:'box', f:'montaje'}, final:{n:'Revisión final', i:'shield', f:'final'}, listo:{n:'Producto listo', i:'flag', f:'listo'}
};
var COLS = ['plan', 'armado', 'revision', 'reparacion', 'pintura', 'montaje', 'final', 'listo'];
var plegadas = JSON.parse(mem('plegadas', '{}'));
// Buscador de remisión (pedido del usuario, 12-dic-2026): Lista deja solo las buscadas, Flujo lleva a la tarjeta y Mapa esconde lo demás
var PQ = '';
function qRem(q){ return String(q || '').toLowerCase().replace(/\s+/g, '') }
function esRem(v, q){
  var o = B.ordenDe(v); if(o.tipo !== 'venta' || !q) return false;
  var num = qRem(o.num), fin = '-' + qRem(o.sucursal), solo = o.sucursal && num.slice(-fin.length) === fin ? num.slice(0, -fin.length) : num;
  return solo.indexOf(q) === 0 || num.indexOf(q) === 0;
}
// Un aditamento por su remisión: la de su vehículo o, si se vende solo, la suya
function esRemH(t, q){ return t.etapa !== 'montado' && (t.veh ? esRem(t.veh, q) : qRem((t.venta || {}).remision).indexOf(q) === 0) }
Vistas.produccion = {titulo:'Producción', dibujar:function(c){
  var vista = mem('prodVistaBod', 'lista'), para = mem('prodPara', 'ventas');
  // Tres pestañas: Ventas · Para stock · Herrería, cada una con su menú (pedido del usuario, 16-dic-2026)
  if(['ventas', 'showroom', 'herreria'].indexOf(para) < 0) para = 'ventas';
  if(vista === 'flujo') vista = 'lista';
  // La Lista lleva también los pedidos que no han entrado a producción (pedido del usuario, 12-dic-2026); Flujo y Mapa no
  // Mapa: también Por armar (lo que tiene kit), abajo de Armado (pedido del usuario, 14-dic-2026)
  var base = mios().filter(function(v){ return v.fase !== 'inventario' && (vista === 'lista' || B.enFlujo(v)) });
  GRUPO = repartirKits(base);
  if(vista !== 'lista') base = base.filter(function(v){ return (v.fase !== 'orden' && v.fase !== 'plan') || GRUPO[v.id] !== 'espera' });
  // Ventas = órdenes de cliente; Showroom = showroom y existencia
  var esVenta = function(v){ return B.ordenDe(v).tipo === 'venta' };
  var nVen = base.filter(esVenta).length;
  // Las pestañas Ventas/Showroom solo aplican en Lista; Flujo y Mapa llevan los dos juntos (pedido del usuario, 11-dic-2026)
  var q = qRem(PQ), hallados = q ? base.filter(function(v){ return esRem(v, q) }) : [];
  // Al buscar, la Lista deja solo las remisiones buscadas (sin importar la pestaña Ventas/Showroom)
  var vs = vista !== 'lista' ? base : q ? hallados : base.filter(function(v){ return para === 'showroom' ? !esVenta(v) : para === 'herreria' ? false : esVenta(v) });
  // Todos · En producción · Por armar · Esperan piezas (abre en Todos para que nada se esconda)
  // En Herrería el buscador filtra los aditamentos (22-dic-2026)
  var esH = para === 'herreria' && vista === 'lista', est = esH ? mem('prodEstH', 'h-todos') : mem('prodEstado', 'todos'), cuentaEst = {todos:0, listo:0, prod:0, armar:0, espera:0, entregado:0, cp:0, cancelado:0};
  if(esH && !MENU_H.some(function(m){ return m[0] === est })) est = 'h-todos';
  if(!esH && est.indexOf('h-') === 0) est = 'todos';
  // CP pendiente (15-dic-2026): las ventas sin código postal, en cualquier paso menos entregadas
  vs.forEach(function(v){ var g = grupoDe(v); cuentaEst[g]++; if(g !== 'entregado' && g !== 'cancelado') cuentaEst.todos++; if(g !== 'entregado' && sinCP(v)) cuentaEst.cp++ });
  if(vista === 'lista' && !q) vs = vs.filter(function(v){ var g = grupoDe(v); return est === 'todos' ? g !== 'entregado' && g !== 'cancelado' : est === 'cp' ? g !== 'entregado' && sinCP(v) : g === est });
  // Herrería: los conjuntos de la pestaña Ventas (lo que lleva remisión) o Showroom (showroom y existencia)
  var tsTodos = deTaller(), nVenH = tsTodos.filter(function(t){ return t.etapa !== 'montado' && esVentaH(t) }).length, nSrH = tsTodos.filter(function(t){ return t.etapa !== 'montado' && !esVentaH(t) }).length;
  var ts = esH && q ? tsTodos.filter(function(t){ return esRemH(t, q) }) : tsTodos, nH = nVenH + nSrH;
  var h = '<div class="pbar">' + seg([['lista', 'Lista', 'list'], ['mapa', 'Mapa', 'map']], vista, 'vista') +
    '<div class="busca busca-rem">' + ico('search') + '<input id="bRem" inputmode="search" placeholder="Remisión" autocomplete="off" value="' + esc(PQ) + '">' +
      (PQ ? '<button class="busca-x" id="bRemX" title="Borrar">' + ico('x') + '</button>' : '') + '</div>' +
    (vista === 'lista' && (!q || esH) ? seg([['ventas', 'Ventas', null, nVen], ['showroom', 'Para stock', null, base.length - nVen], ['herreria', 'Herrería', null, nH]], para, 'para') : '') +
    '<button class="btn pri" data-hnuevo style="margin-left:auto">' + ico('plus') + 'Nuevo pedido</button>' +
    (q && vista !== 'lista' ? '<span class="busca-n">' + (hallados.length ? hallados.length + (hallados.length === 1 ? ' vehículo' : ' vehículos') : 'No hay esa remisión') + '</span>' : '') + '</div>';
  if(vista === 'lista') h += '<div class="lst' + (q ? ' sin-menu' : '') + '">' + (q ? '' : esH ? menuLado(MENU_H, est, cuentaHerreria(ts), 'est') : menuLado(EST, est, cuentaEst, 'est')) + '<div class="lst-d">' +
    (q && !(esH ? ts : vs).length ? '<div class="lista">' + vacio(esH ? 'No hay aditamentos de esa remisión' : 'No hay esa remisión', 'Revisa el número.') + '</div>' : esH ? listaHerreria(ts, q ? 'h-todos' : est) : listaGrupos(vs)) + '</div></div>';
  // Mapa: el de la bodega de la app de siempre, sin Recibir, Contenedores, Plan, Órdenes ni Control (mapa-bodega.js)
  // Mapa = la bodega de pie a la izquierda y la lista a la derecha (mapa-lista.js, 14-dic-2026)
  if(vista === 'mapa') h += '<div id="mpBod"></div>';
  c.innerHTML = h;
  if(vista === 'mapa'){
    var vm = q ? hallados : base;
    var dibMapa = function(reiniciar){
      var caja = $('#mpBod'); if(!caja) return;
      MapaLista.dibujar(caja, vm, {conjuntos:Vistas.conjuntosMapa(q), todos:vm, orden:porUrgencia, q:q, reiniciar:reiniciar, repintar:dibMapa, rem:function(v){ return remCelda(v, true) }});
    };
    dibMapa(true);
  }
  var bq = $('#bRem', c);
  bq.oninput = function(){ PQ = bq.value; clearTimeout(bq._t); bq._t = setTimeout(function(){ X.pintar(); var n = $('#bRem'); if(n){ n.focus(); n.setSelectionRange(n.value.length, n.value.length) } }, 250) };
  bq.onkeydown = function(e){ if(e.key === 'Escape' && PQ){ PQ = ''; X.pintar() } };
  var bx = $('#bRemX', c); if(bx) bx.onclick = function(){ PQ = ''; X.pintar(); var n = $('#bRem'); if(n) n.focus() };
  $$('[data-vista]', c).forEach(function(b){ b.onclick = function(){ recordar('prodVistaBod', b.dataset.vista); X.pintar() } });
  $$('[data-para]', c).forEach(function(b){ b.onclick = function(){ recordar('prodPara', b.dataset.para); X.pintar() } });
  $$('[data-est]', c).forEach(function(b){ b.onclick = function(){ recordar(esH ? 'prodEstH' : 'prodEstado', b.dataset.est); X.pintar() } });
  $$('[data-hacc]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); Vistas.confirmarTaller(b.dataset.hacc) } });
  var hn = $('[data-hnuevo]', c); if(hn) hn.onclick = function(){ nuevoPedido() };
  $$('[data-col]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); var k = b.dataset.col; plegadas[k] = !plegadas[k]; recordar('plegadas', JSON.stringify(plegadas)); X.pintar() } });
  $$('[data-area]', c).forEach(function(b){ b.onclick = function(){ panelArea(b.dataset.area) } });
  $$('.tv', c).forEach(function(t){ t.onkeydown = function(e){ if(e.key === 'Enter') X.abrirVeh(t.dataset.veh) } });
}};
/* Pedidos sin empezar: los kits libres se reparten primero a lo programado, luego a clientes y luego a showroom, por fecha.
   Al que le toca kit queda "Por armar"; al que no (o está marcado esperando piezas), "Esperan piezas". */
var GRUPO = {};
// Orden del menú pedido por el usuario (14-dic-2026); Todos no lleva los entregados
var EST = [['todos','Todos','list'],['listo','Listos para enviar','flag'],['prod','En producción','wrench'],['armar','Por armar','package'],['espera','Esperando piezas','lock'],['entregado','Entregados','check'],['cp','CP pendiente','pin'],['cancelado','Cancelados','x']];
function grupoDe(v){ return v.fase === 'cancelado' ? 'cancelado' : !B.enFlujo(v) ? 'entregado' : v.fase === 'listo' ? 'listo' : GRUPO[v.id] || 'prod' }
// Menú de la izquierda de la Lista, como el de la app de Logística (pedido del usuario, 14-dic-2026)
function menuEst(est, n){ return menuLado(EST, est, n, 'est') }
function botonesLado(ops, actual, n, attr){
  return ops.map(function(e){
    return '<button class="lm-op' + (e[0] === actual ? ' on' : '') + '" data-' + attr + '="' + e[0] + '"><span class="lm-ic">' + ico(e[2]) + '</span><span class="lm-n">' + e[1] + '</span>' + (n[e[0]] == null ? '' : '<span class="lm-c">' + n[e[0]] + '</span>') + '</button>';
  }).join('');
}
// Producción arriba y Herrería abajo, con su título (pedido del usuario, 14-dic-2026)
function menuProdHerr(est, n, nh){
  // Dos pestañas arriba: Vehículos y Herrería; Herrería abre en Todos (pedido del usuario, 16-dic-2026)
  var h = /^h-/.test(est);
  return '<nav class="lmenu"><div class="lm-seg"><button class="' + (h ? '' : 'on') + '" data-est="todos">Vehículos</button><button class="' + (h ? 'on' : '') + '" data-est="h-todos">Herrería</button></div>' +
    (h ? botonesLado(MENU_H, est, nh, 'est') : botonesLado(EST, est, n, 'est')) + '</nav>';
}
// Menú a la izquierda: [id, nombre, ícono], lo elegido, conteos y el atributo que lo identifica
function menuLado(ops, actual, n, attr){
  return '<nav class="lmenu">' + ops.map(function(e){
    return '<button class="lm-op' + (e[0] === actual ? ' on' : '') + '" data-' + attr + '="' + e[0] + '"><span class="lm-ic">' + ico(e[2]) + '</span><span class="lm-n">' + e[1] + '</span>' + (n[e[0]] == null ? '' : '<span class="lm-c">' + n[e[0]] + '</span>') + '</button>';
  }).join('') + '</nav>';
}
function repartirKits(vs){ return asignarKits(vs).g }
// Regresa también qué kits ya tienen dueño. Un vehículo que no se ha guardado trae su orden en _o (Nuevo pedido, 22-dic-2026)
function asignarKits(vs){
  var g = {}, usados = {}, orden = function(v){ return v._o || B.ordenDe(v) };
  var pend = vs.filter(function(v){ return v.fase === 'orden' || v.fase === 'plan' });
  pend.sort(function(a, b){
    var A = orden(a), Z = orden(b);
    return (b.fase === 'plan') - (a.fase === 'plan') || (A.tipo === 'venta' ? 0 : 1) - (Z.tipo === 'venta' ? 0 : 1) || (A.fecha || 0) - (Z.fecha || 0);
  });
  pend.forEach(function(v){
    // Lo que está en el plan ya tiene su kit reservado: no toma otro
    if(v.fase === 'plan' && v.kit){ g[v.id] = 'armar'; return }
    if(v.estado === 'espera'){ g[v.id] = 'espera'; return }
    var k = B.kitsLibres(v.bodega, v.version, v.color).filter(function(k){ return !usados[k.id] })
      .sort(function(a, b){ return (b.color === v.color) - (a.color === v.color) })[0];
    if(k){ usados[k.id] = 1; g[v.id] = 'armar' } else g[v.id] = 'espera';
  });
  return {g:g, usados:usados};
}
// En Todos van primero los de producción, luego Por armar y al final Esperan piezas, cada grupo con su título
// Sin separar por grupo: el menú de la izquierda filtra. Van como en el Drive, en el orden en que se subieron
// (fecha de compra, luego el número de orden y la parte; pedido del usuario, 14-dic-2026)
// Como en el Drive: por el día, luego la hora exacta en que se guardó el pedido, el número del pedido y su parte.
// Así las partes de un pedido van juntas y el orden no cambia al volver a leer (17-dic-2026)
function numPed(o){ var n = parseInt(String(o.real == null ? '' : o.real).replace(/\D/g, ''), 10); return isNaN(n) ? 0 : n }
function porLlegada(a, b){
  var oa = B.ordenDe(a), ob = B.ordenDe(b);
  return (oa.fecha || 0) - (ob.fecha || 0) || (oa.creado || 0) - (ob.creado || 0) || numPed(oa) - numPed(ob) ||
    String(oa.id).localeCompare(String(ob.id)) || String(a.parte || '').localeCompare(String(b.parte || ''), 'es', {numeric:true}) || String(a.id).localeCompare(String(b.id));
}
function listaGrupos(vs){
  if(!vs.length) return '<div class="lista">' + vacio('Nada por aquí', '') + '</div>';
  return '<div class="lista">' + cabLista() + vs.slice().sort(porLlegada).map(function(v){ return filaLista(v) }).join('') + '</div>';
}
function flujo(vs, hallados){
  var hall = {}; (hallados || []).forEach(function(v){ hall[v.id] = 1 });
  return '<div class="flujo">' + COLS.map(function(f){
    var en = vs.filter(function(v){ return v.fase === f }).sort(porUrgencia), F = B.fase(f), tarde = en.filter(function(v){ return B.atraso(v) }).length;
    var conHall = en.some(function(v){ return hall[v.id] });
    if(plegadas[f] && !conHall) return '<div class="col chica" data-col="' + f + '" title="Abrir ' + F.nombre + '"><div class="col-h"><span class="ico">' + ico(F.ico) + '</span><span class="n">' + en.length + '</span><b>' + F.corto + '</b></div></div>';
    return '<div class="col"><div class="col-h"><span class="ico">' + ico(F.ico) + '</span><b>' + F.corto + '</b><span class="n">' + en.length + '</span>' + (tarde && f !== 'listo' ? '<span class="tarde">' + ico('clock') + tarde + '</span>' : '') +
      '<button class="tog" data-col="' + f + '" title="Contraer">' + ico('chevL') + '</button></div>' +
      '<div class="col-meta">Objetivo ' + B.objetivo(f) + ' h' + (F.cond ? ' · solo si aplica' : '') + '</div>' +
      '<div class="col-b">' + (en.length ? en.map(function(v){ var t = tarjeta(v); return hall[v.id] ? t.replace('class="tv', 'class="tv hallada') : t }).join('') : '<div style="padding:18px 8px;text-align:center;color:var(--faint);font-size:13px">Sin vehículos</div>') + '</div></div>';
  }).join('') + '</div>';
}
function mapa(vs){
  var todos = mios();
  var h = '<div class="mapa">';
  Object.keys(S().mapa).forEach(function(k){
    var p = S().mapa[k], A = AREAS[k], en = [], n = 0, sub = '', tarde = 0, extra = '';
    if(A.f){ en = (A.f === 'orden' ? todos.filter(function(v){ return v.fase === 'orden' }) : vs.filter(function(v){ return v.fase === A.f })).sort(porUrgencia); n = en.length; tarde = en.filter(function(v){ return B.atraso(v) }).length }
    if(k === 'recepcion'){ var cs = S().contenedores.filter(function(c){ return c.estado === 'por revisar' && (X.alcance({bodega:c.bodega})) }); n = cs.length; sub = n ? cs.map(function(c){ return c.id }).join(', ') + ' por revisar' : 'Sin contenedores pendientes' }
    if(k === 'kits'){ var ks = S().kits.filter(function(x){ return x.estado === 'disponible' && X.alcance({bodega:x.bodega}) }); n = ks.length; sub = 'Kits disponibles' }
    if(k === 'herreria'){ en = todos.filter(function(v){ return v.especial && ['pendiente', 'herreria', 'forrado', 'pintura'].indexOf(v.especial.fase) >= 0 }); n = en.length;
      extra = '<div style="display:flex;gap:6px;flex-wrap:wrap">' + ['pendiente', 'herreria', 'pintura', 'forrado'].map(function(f){ return '<span class="chip">' + B.faseCaja(f).corto + ' <b>' + en.filter(function(v){ return v.especial.fase === f }).length + '</b></span>' }).join('') + '</div>' }
    var acum = A.f && (n >= 8 || tarde >= 3) && k !== 'listo' && k !== 'pedidos';
    var mostrar = en.slice(0, p[2] * p[3] * 6);
    h += '<button class="area' + (acum ? ' acum' : '') + '" data-area="' + k + '" style="grid-column:' + p[0] + ' / span ' + p[2] + ';grid-row:' + p[1] + ' / span ' + p[3] + '">' +
      (acum ? '<span class="chip naranja flag">' + ico('alert') + 'Se está juntando</span>' : '') +
      '<div class="ah">' + ico(A.i) + '<b>' + A.n + '</b><span class="n">' + n + '</span></div>' +
      (tarde && k !== 'listo' ? '<span class="tiempo tarde" style="font-size:11.5px">' + ico('clock') + tarde + ' fuera de tiempo</span>' : '') +
      (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + extra +
      (A.f || k === 'herreria' ? '<div class="vs">' + mostrar.map(X.arriba).join('') + (en.length > mostrar.length ? '<span class="sub">+' + (en.length - mostrar.length) + '</span>' : '') + '</div>' : '') + '</button>';
  });
  return h + '</div><div class="mapa-ley"><span>' + X.arriba({color:'azul', estado:'', fase:'armado', desde:Date.now()}) + ' Vehículo de su color</span><span>' + X.arriba({color:'azul', especial:{}, estado:'', fase:'armado', desde:Date.now()}) + ' Lleva caja especial</span>' +
    '<span>' + X.arriba({color:'azul', estado:'bloqueado', fase:'armado'}) + ' Bloqueado</span><span>Puedes acomodar las áreas en Ajustes › Mapa de la bodega</span></div>';
}
function panelArea(k){
  var A = AREAS[k];
  if(k === 'recepcion' || k === 'kits'){ recordar('invTab', k === 'kits' ? 'kits' : 'cont'); X.ir('inventario'); return }
  if(k === 'pedidos' || k === 'plan'){ X.ir('armado'); return }
  X.abrirPanel(A.n, function(b){
    var paraOk = function(v){ return mem('prodVistaBod', 'lista') !== 'lista' || (mem('prodPara', 'ventas') === 'showroom') !== (B.ordenDe(v).tipo === 'venta') };
    var vs = k === 'herreria' ? mios().filter(function(v){ return v.especial && ['pendiente', 'herreria', 'forrado', 'pintura'].indexOf(v.especial.fase) >= 0 }) : mios().filter(function(v){ return v.fase === A.f && paraOk(v) });
    vs.sort(porUrgencia);
    b.innerHTML = (vs.length ? '<div class="grupo">' + vs.map(function(v){
      return '<div class="fila-h fila-rem" data-veh="' + v.id + '" style="cursor:pointer">' + remCelda(v, true) + X.sil(v) + '<div style="flex:1;min-width:0"><b>' + X.pc(v.color) + esc(B.nombreVeh(v)) + '</b><small>' + esc([B.color(v.color).nombre, B.destinoDe(v)].filter(Boolean).join(' · ')) + '</small>' +
        (k === 'herreria' ? '<div style="margin-top:6px;display:flex;gap:8px;align-items:center">' + X.progresoCaja(v) + '<small>' + esc(v.especial.caja) + ' · vehículo en ' + B.fase(v.fase).corto + '</small></div>' : '') + '</div>' +
        '<div class="der">' + (k === 'herreria' ? (X.U().rol !== 'logistica' && B.puede(X.U(), v) ? '<button class="btn pri chico" data-caja="' + v.id + '">Avanzar caja</button>' : '') : X.tiempo(v) + X.botonAccion(v, true)) + '</div></div>';
    }).join('') + '</div>' : vacio('Sin vehículos en esta área', ''));
    $$('[data-caja]', b).forEach(function(x){ x.onclick = function(e){ e.stopPropagation(); if(Pruebas.cajaDe(B.V(x.dataset.caja))) X.toast('La caja avanzó') } });
  });
}

/* ======================================================================
   PEDIDOS (ventas, showroom y existencia)
   ====================================================================== */
var PF = {tipo:'venta', rap:'todos', q:'', vend:null, suc:null, modelo:null, dest:null, fecha:null};
var RAP = [['todos', 'Todos', function(){ return true }], ['listo', 'Listos para enviar', function(v){ return v.fase === 'listo' }], ['proceso', 'En proceso', B.enProduccion],
  ['sin', 'Sin empezar', function(v){ return v.fase === 'orden' || v.fase === 'plan' }], ['bloq', 'Bloqueados', function(v){ return v.estado === 'bloqueado' }],
  ['piezas', 'Esperando piezas', function(v){ return v.fase === 'orden' && v.estado === 'espera' || v.problema && v.problema.motivo === 'Falta refacción' }],
  ['esp', 'Especiales', function(v){ return !!v.especial }], ['emb', 'Embarcados', function(v){ return v.fase === 'embarcado' }], ['ent', 'Entregados', function(v){ return v.fase === 'entregado' }]];
Vistas.pedidos = {titulo:'Pedidos', dibujar:function(c){
  var porTipo = mios().filter(function(v){ return B.ordenDe(v).tipo === PF.tipo });
  var filtrado = porTipo.filter(function(v){
    var o = B.ordenDe(v);
    return (!PF.vend || o.vendedor === PF.vend) && (!PF.suc || o.sucursal === PF.suc) && (!PF.modelo || B.ver(v.version).modelo === PF.modelo) && (!PF.dest || o.destino === PF.dest) &&
      (!PF.fecha || Date.now() - o.fecha < PF.fecha * B.DIA) && (!PF.q || X.buscar(PF.q).indexOf(v) >= 0);
  });
  var r = RAP.filter(function(x){ return x[0] === PF.rap })[0] || RAP[0];
  var vs = filtrado.filter(r[2]).sort(function(a, b){ return B.ordenDe(a).fecha - B.ordenDe(b).fecha });
  var cuenta = function(t){ return mios().filter(function(v){ return B.ordenDe(v).tipo === t && B.enFlujo(v) }).length };
  var puedeCapturar = rol() === 'bodega' || rol() === 'admin';
  var h = '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:12px">' + seg([['venta', 'Ventas', null, cuenta('venta')], ['showroom', 'Para stock', null, cuenta('showroom')], ['existencia', 'Existencia', null, cuenta('existencia')]], PF.tipo, 'tipo') +
    '<span style="flex:1"></span>' + (puedeCapturar ? '<button class="btn pri" id="nuevaOrden">' + ico('plus') + 'Nueva orden</button>' : '') + '</div>' +
    '<div class="rapidos">' + RAP.map(function(x){ return '<button class="rap' + (PF.rap === x[0] ? ' on' : '') + '" data-rap="' + x[0] + '">' + x[1] + ' <span class="n">' + filtrado.filter(x[2]).length + '</span></button>' }).join('') + '</div>' +
    '<div class="filtros"><div class="busca" style="width:260px">' + ico('search') + '<input id="pq" placeholder="Serie, folio, remisión…" value="' + esc(PF.q) + '"></div>' +
      filtroBtn('vend', 'Vendedor', PF.vend) + filtroBtn('suc', 'Sucursal', PF.suc && B.suc(PF.suc).nombre) + filtroBtn('modelo', 'Modelo', PF.modelo) + filtroBtn('dest', 'Destino', PF.dest) +
      filtroBtn('fecha', 'Fecha', PF.fecha && 'Últimos ' + PF.fecha + ' días') +
      (PF.vend || PF.suc || PF.modelo || PF.dest || PF.fecha || PF.q ? '<button class="link" id="limpiar" style="font-size:13px">Quitar filtros</button>' : '') + '</div>' + lista(vs);
  c.innerHTML = h;
  $$('[data-tipo]', c).forEach(function(b){ b.onclick = function(){ PF.tipo = b.dataset.tipo; X.pintar() } });
  $$('[data-rap]', c).forEach(function(b){ b.onclick = function(){ PF.rap = b.dataset.rap; X.pintar() } });
  var nq = $('#nuevaOrden', c); if(nq) nq.onclick = function(){ nuevaOrden() };
  var q = $('#pq', c); q.oninput = function(){ PF.q = q.value; clearTimeout(q._t); q._t = setTimeout(function(){ X.pintar(); var n = $('#pq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length) }, 250) };
  var lim = $('#limpiar', c); if(lim) lim.onclick = function(){ PF.vend = PF.suc = PF.modelo = PF.dest = PF.fecha = null; PF.q = ''; X.pintar() };
  $$('[data-fil]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); menuFiltro(b, b.dataset.fil, porTipo) } });
}};
function filtroBtn(k, nom, val){ return '<button class="fil' + (val ? ' on' : '') + '" data-fil="' + k + '"><small>' + nom + '</small>' + esc(val || 'Todos') + ico('chevD') + '</button>' }
function menuFiltro(b, k, vs){
  var cuenta = {}, nombre = {};
  vs.forEach(function(v){ var o = B.ordenDe(v), x = k === 'vend' ? o.vendedor : k === 'suc' ? o.sucursal : k === 'modelo' ? B.ver(v.version).modelo : o.destino; if(x){ cuenta[x] = (cuenta[x] || 0) + 1; nombre[x] = k === 'suc' ? B.suc(x).nombre : x } });
  if(k === 'fecha') return X.pop(b, [{t:'Todas', on:!PF.fecha, fn:function(){ PF.fecha = null; X.pintar() }}].concat([7, 30, 90].map(function(d){ return {t:'Últimos ' + d + ' días', on:PF.fecha === d, fn:function(){ PF.fecha = d; X.pintar() }} })));
  X.pop(b, [{t:'Todos', on:!PF[k], fn:function(){ PF[k] = null; X.pintar() }}].concat(Object.keys(cuenta).sort(function(a, c){ return nombre[a].localeCompare(nombre[c]) }).map(function(x){ return {t:nombre[x], n:cuenta[x], on:PF[k] === x, fn:function(){ PF[k] = x; X.pintar() }} })));
}

/* ---------- Nueva orden en 3 pasos ---------- */
/* Aviso encima de la ventana del pedido, sin cerrarla (el de siempre reemplazaba la ventana y se perdía lo capturado; pedido del usuario, 14-dic-2026) */
// "Remisión, Vendedor y Destino"
function listaY(a){ return a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : a[0] || '' }
function avisoEncima(t){
  var v = document.createElement('div'); v.className = 'np-velo';
  var w = document.createElement('div'); w.className = 'np-ven';
  w.innerHTML = '<div class="np-vh"><b>Falta algo</b></div><div class="np-vb"><div class="aviso-b rojo" style="margin:0">' + ico('alert') + '<span>' + esc(t) + '</span></div>' +
    '<div style="display:flex;justify-content:flex-end;margin-top:14px"><button class="btn pri" data-ok>Entendido</button></div></div>';
  document.body.appendChild(v); document.body.appendChild(w);
  function cerrar(){ v.remove(); w.remove(); document.removeEventListener('keydown', tecla, true) }
  function tecla(e){ if(e.key === 'Escape' || e.key === 'Enter'){ e.preventDefault(); e.stopImmediatePropagation(); cerrar() } }
  document.addEventListener('keydown', tecla, true);
  v.onclick = cerrar; $('[data-ok]', w).onclick = cerrar; $('[data-ok]', w).focus();
}
/* Pedido de vehículos en una sola pantalla (pedido del usuario, 14-dic-2026): arriba los datos del pedido y abajo los vehículos.
   "Agregar vehículo" abre el formulario; ya agregado uno, sale "Agregar otro vehículo" (como agregar otra parada en Uber). */
/* tipo: venta o existencia (antes showroom; desde el 15-dic-2026 Existencia, sin sucursal). opts.plan = 'hoy'|'manana': Agregar al plan de armado */
function pedidoVehiculo(tipo, opts){
  opts = opts || {};
  var u = X.U(), P = {tomados:[], bodega:u.bodega || (X.UI.bodega !== 'todas' ? X.UI.bodega : 'b1'), remision:'', sucursal:null, vendedor:'', destino:'', cp:'', lineas:[], form:null, err:false};
  var m = null, vista = 'pedido', edita = null;
  function carsDe(v){ return v.conf && v.conf !== 'Normal' ? v.conf.split(' · ') : [] }
  function kitsTxt(k){ return k ? k + (k === 1 ? ' kit' : ' kits') : 'Sin kits' }
  // Etiqueta del renglón del pedido: igual a lo que pasará al guardar (d = kits libres para este renglón, n = cuántos pide).
  function chipKits(d, n){
    if(d >= n) return '<span class="chip verde">Hay kits</span>';
    if(d > 0) return '<span class="chip naranja">Solo ' + (d === 1 ? 'hay 1 kit' : 'hay ' + d + ' kits') + '</span>';
    return '<span class="chip naranja">Sin kits · esperará piezas</span>';
  }
  /* Los kits se cuentan por color y como se van a repartir al guardar: primero los pedidos que ya estaban y luego las líneas de
     este pedido, en orden (22-dic-2026; antes contaba los de cualquier color y decía "Hay kits" de más) */
  function reparto(lineas){
    var vs = S().vehiculos.filter(function(v){ return v.bodega === P.bodega && (v.fase === 'orden' || v.fase === 'plan') });
    lineas.forEach(function(l, i){ for(var k = 0; k < l.n; k++) vs.push({id:'_' + i + '_' + k, bodega:P.bodega, version:l.ver, color:l.col, fase:'orden', estado:'pendiente', _o:{tipo:tipo, fecha:Date.now() + B.DIA}}) });
    return asignarKits(vs);
  }
  function disp(l){
    var i = P.lineas.indexOf(l), g = reparto(P.lineas).g, n = 0;
    for(var k = 0; k < l.n; k++) if(g['_' + i + '_' + k] === 'armar') n++;
    return n;
  }
  // Kits de ese color que quedan libres para el vehículo que se está escogiendo
  function libresColor(ver, col){
    var us = reparto(P.lineas.filter(function(l, i){ return i !== edita })).usados;
    return B.kitsLibres(P.bodega, ver, col).filter(function(k){ return !us[k.id] }).length;
  }
  function campoNP(id, lab, val, gris){ return '<button class="np-c' + (val && !gris ? ' lleno' : '') + '" data-np="' + id + '"><small>' + lab + '</small><span class="np-v">' + (val || 'Escoge') + '</span>' + ico('chevD') + '</button>' }
  function noVa(nombre, v){
    var cab = /con cabina|cabina cerrada/i.test(v.conf), cerr = /cerrada/i.test(v.conf), hid = /hidr/i.test(v.conf);
    if(/cachucha/i.test(nombre) && cab) return 'No va con cabina';
    if(hid && Datos.opcionesAdit().some(function(o){ return o.car === 'Caja' && o.nombre === nombre })) return 'No va con hidráulico';
    if(/en chasis/i.test(nombre) && (hid || cerr)) return 'No va con ' + (hid ? 'hidráulico' : 'cabina cerrada');
    if(/pipa/i.test(nombre)) return v.modelo !== 'MC 300' ? 'Solo MC 300' : cerr ? 'No va con cabina cerrada' : '';
    if(/food truck/i.test(nombre) && v.modelo !== 'MC 200' && v.modelo !== 'MC 300') return 'Solo MC 200 y MC 300';
    return '';
  }
  function limpiar(f){ var v = B.ver(f.ver); ['trasera', 'caja', 'toldo'].forEach(function(k){ if(f[k] && noVa(f[k], v)) f[k] = null }) }
  function esToldo(n){ return !!n && /toldo/i.test(n) }
  var VA = null;
  function cerrarV(){ if(VA){ VA.v.remove(); VA.w.remove(); VA = null } }
  function ventana(tit, cuerpo, ancha, alPicar){
    cerrarV();
    var v = document.createElement('div'); v.className = 'np-velo';
    var w = document.createElement('div'); w.className = 'np-ven' + (ancha ? ' ancha' : '');
    w.innerHTML = '<div class="np-vh"><b>' + tit + '</b><button class="icb" data-vx>' + ico('x') + '</button></div><div class="np-vb">' + cuerpo + '</div>';
    document.body.appendChild(v); document.body.appendChild(w); VA = {v:v, w:w};
    v.onclick = cerrarV;
    w.onclick = function(e){ var b = e.target.closest('button'); if(!b) return; if(b.dataset.vx != null){ cerrarV(); return } if(b.disabled) return; alPicar(b.dataset) };
  }
  document.addEventListener('keydown', function(e){ if(VA && e.key === 'Escape'){ e.stopImmediatePropagation(); cerrarV() } }, true);
  function lista(ops, actual){
    return '<div class="np-ops">' + ops.map(function(o){
      return '<button class="np-op' + (o[0] === actual ? ' on' : '') + '" data-val="' + esc(o[0]) + '"' + (o[2] ? ' disabled' : '') + '>' + (o[3] || '') + '<span>' + esc(o[1]) + (o[2] ? '<small>' + esc(o[2]) + '</small>' : '') + '</span>' + (o[0] === actual ? ico('check') : '') + '</button>';
    }).join('') + '</div>';
  }
  function leer(){
    var r = $('#pvRem', m); if(r) P.remision = r.value.trim();
    var vd = $('#pvVen', m); if(vd) P.vendedor = vd.value.trim();
    var ds = $('#pvDes', m); if(ds) P.destino = ds.value.trim();
    var cp = $('#pvCp', m); if(cp) P.cp = cp.value.trim();
    var nt = $('#npNota', m); if(nt && P.form) P.form.nota = nt.value.trim();
    var nn = $('#pvN', m); if(nn && P.form) P.form.n = nn.value === '' ? null : Math.max(1, parseInt(nn.value, 10) || 1);
  }
  function abrirCampo(id){
    var f = P.form, v = f && f.ver && B.ver(f.ver), opsA = Datos.opcionesAdit();
    if(id === 'sucursal') ventana('Sucursal', lista(SUC_PED().map(function(x){ return [x.id, x.id === 'IND' ? x.nombre : x.id + ' · ' + x.nombre, ''] }), P.sucursal), false, function(d){
      P.sucursal = d.val; if(P.vendedor && Datos.vendedores(P.sucursal).indexOf(P.vendedor) < 0) P.vendedor = ''; cerrarV(); dib() });
    if(id === 'vendedor'){
      if(!P.sucursal){ avisoEncima('Escoge primero la sucursal.'); return }
      ventana('Vendedor', lista(Datos.vendedores(P.sucursal).map(function(n){ return [n, n, ''] }), P.vendedor), false, function(d){ P.vendedor = d.val; cerrarV(); dib() });
    }
    if(id === 'modelo'){
      var fams = []; B.VERS.forEach(function(z){ if(fams.indexOf(z.fam) < 0) fams.push(z.fam) });
      ventana('Modelo', fams.map(function(fa){
        return '<div class="esc-fila">' + B.VERS.filter(function(z){ return z.fam === fa }).map(function(z){
          var k = B.kitsLibres(P.bodega, z.id).length;
          return '<button class="esc-o vcard' + (f.ver === z.id ? ' on' : '') + '" data-ver="' + z.id + '">' + X.silVer(z.id, f.ver === z.id ? f.col : null) + '<b>' + z.modelo + '</b>' +
            '<span class="vc-cars">' + carsDe(z).map(function(t){ return '<span>' + esc(t) + '</span>' }).join('') + '</span><span class="vc-kits' + (k ? ' hay' : '') + '">' + kitsTxt(k) + '</span></button>';
        }).join('') + '</div>';
      }).join(''), true, function(d){ if(!d.ver) return; f.ver = d.ver; limpiar(f); cerrarV(); dib(); if(!f.col) abrirCampo('color') });
    }
    if(id === 'color') ventana('Color', lista(B.COLORES.map(function(c){ return [c.id, c.nombre, '', '<i class="np-sw" style="background:' + (c.hex || '#ccc') + '"></i>'] }), f.col), false, function(d){ f.col = d.val; cerrarV(); dib() });
    if(id === 'trasera') ventana('Parte trasera', lista([['', 'Pick up', ''], ['En chasis', 'En chasis', noVa('En chasis', v)]], f.trasera || ''), false, function(d){ f.trasera = d.val || null; cerrarV(); dib() });
    if(id === 'caja' || id === 'toldo'){
      var car = id === 'caja' ? 'Caja' : 'Toldo';
      // En Caja también se puede escoger el toldo (solo "Toldo": el toldo corto y la cachucha no; pedido del usuario 16-dic-2026)
      var deCaja = function(o){ return o.car === car || id === 'caja' && o.car === 'Toldo' && /^toldo$/i.test(o.nombre.trim()) };
      ventana(id === 'caja' ? 'Caja' : 'Frente', lista([['', id === 'caja' ? 'Ninguna' : 'Ninguno', '']].concat(opsA.filter(deCaja).map(function(o){ return [o.nombre, o.nombre, noVa(o.nombre, v)] })), f[id] || ''), false,
        function(d){ f[id] = d.val || null; if(id === 'caja' && f.caja){ f.trasera = null; if(esToldo(f.caja)) f.toldo = null } cerrarV(); dib() });
    }
  }
  function formHTML(){
    var f = P.form, x = f.ver && B.ver(f.ver), k0 = x ? (f.col ? libresColor(x.id, f.col) : B.kitsLibres(P.bodega, x.id).length) : 0, h = '<div class="np-fv">';
    h += x ? '<button class="np-mod" data-np="modelo">' + X.silVer(x.id, f.col) + '<span class="np-mt"><b>' + x.modelo + '</b><span class="vc-cars">' + carsDe(x).map(function(t){ return '<span>' + esc(t) + '</span>' }).join('') + '</span></span>' +
      '<span class="vc-kits' + (k0 ? ' hay' : '') + '">' + kitsTxt(k0) + (f.col ? ' en ' + esc(B.color(f.col).nombre) : '') + '</span><span class="np-cambiar">Cambiar</span></button>'
      : '<button class="np-c" data-np="modelo"><span class="np-v">Escoge el modelo</span>' + ico('chevR') + '</button>';
    if(x){
      var colr = f.col && B.color(f.col);
      h += '<div class="np-g">' + campoNP('color', 'Color', colr ? '<i class="np-sw" style="background:' + (colr.hex || '#ccc') + '"></i>' + esc(colr.nombre) : '') + '</div>' +
        // Cantidad en la misma fila que ¿Es especial? (pedido del usuario, 16-dic-2026)
        '<div class="np-fila"><div><div class="lbl">¿Es especial?</div><div class="seg">' + [['no', 'No'], ['si', 'Sí']].map(function(o){ return '<button data-esp="' + o[0] + '" class="' + ((f.esp ? 'si' : 'no') === o[0] ? 'on' : '') + '">' + o[1] + '</button>' }).join('') + '</div></div>' +
        '<div><div class="lbl">Cantidad</div><span class="stepper"><button data-n="-1">−</button><input id="pvN" value="' + (f.n == null ? '' : f.n) + '" placeholder="0" inputmode="numeric"><button data-n="1">+</button></span></div></div>';
      if(f.esp){
        var hid = /hidr/i.test(x.conf), cs = [];
        // El hidráulico no lleva caja: el campo se queda en gris y dice por qué (22-dic-2026)
        cs.push(hid ? '<button class="np-c" disabled><small>Caja</small><span class="np-v">No va con hidráulico</span></button>' : campoNP('caja', 'Caja', f.caja || 'Ninguna', true));
        if(!f.caja) cs.push(campoNP('trasera', 'Parte trasera', f.trasera || 'Pick up', true));
        if(!esToldo(f.caja)) cs.push(campoNP('toldo', 'Frente', f.toldo || 'Ninguno', true));
        if(cs.length === 1) cs.push('<span></span>');
        h += '<div class="np-g' + (cs.length === 3 ? ' tres' : ' dos') + '">' + cs.join('') + '</div><div class="grupo" style="margin-top:10px"><div class="campo"><label>Nota</label><input id="npNota" value="' + esc(f.nota || '') + '"></div></div>';
      }
    }
    return h + '</div>';
  }
  function dib(){
    leer();
    var b = $('.modal-b', m), h = '', e = P.err, venta = tipo === 'venta';
    if(vista === 'vehiculo'){ b.innerHTML = formHTML(); return }
    if(!u.bodega) h += '<div class="lbl">Bodega que lo arma</div><div class="seg" style="margin-bottom:6px">' + B.BODEGAS.map(function(bb){ return '<button data-bod="' + bb.id + '" class="' + (P.bodega === bb.id ? 'on' : '') + '">' + bb.nombre + '</button>' }).join('') + '</div>';
    var suc = P.sucursal && SUC_PED().filter(function(x){ return x.id === P.sucursal })[0], vends = P.sucursal ? Datos.vendedores(P.sucursal) : [];
    if(venta) h += '<div class="lbl">Datos del pedido</div><div class="grupo">' +
      (venta ? '<div class="campo' + (e && !P.remision ? ' err' : '') + '"><label>Remisión</label><input id="pvRem" inputmode="numeric" value="' + esc(P.remision) + '"></div>' : '') +
      '<div class="campo' + (e && !P.sucursal ? ' err' : '') + '"><label>Sucursal</label><button class="val" data-np="sucursal">' + (suc ? esc(suc.id === 'IND' ? suc.nombre : suc.id + ' · ' + suc.nombre) : '<span class="ph">Escoge</span>') + ico('chevD') + '</button></div>' +
      (venta ? '<div class="campo' + (e && !P.vendedor ? ' err' : '') + '"><label>Vendedor</label>' + (P.sucursal && !vends.length ? '<input id="pvVen" value="' + esc(P.vendedor) + '">'
          : '<button class="val" data-np="vendedor">' + (P.vendedor ? esc(P.vendedor) : '<span class="ph">' + (P.sucursal ? 'Escoge' : 'Escoge primero la sucursal') + '</span>') + ico('chevD') + '</button>') + '</div>' +
        '<div class="campo' + (e && !P.destino ? ' err' : '') + '"><label>Destino</label><input id="pvDes" value="' + esc(P.destino) + '"></div>' +
        '<div class="campo' + (e && P.cp && !/^\d{5}$/.test(P.cp) ? ' err' : '') + '"><label>Código postal</label><input id="pvCp" inputmode="numeric" maxlength="5" value="' + esc(P.cp) + '"></div>' : '') + '</div>';
    h += '<div class="lbl">Vehículos</div>';
    // Lo que se toma del Plan de armado (pedido del usuario, 15-dic-2026): no se vuelve a capturar
    if(P.tomados.length) h += '<div class="grupo">' + P.tomados.map(function(id, i){
      var v = B.V(id), xx = v && B.ver(v.version); if(!v) return '';
      return '<div class="fila-h np-linea"><span class="np-cant">1</span>' + X.silVer(v.version, v.color) + '<div><b>' + xx.modelo + (xx.conf && xx.conf !== 'Normal' ? ' · ' + xx.conf : '') + '</b><small>' + B.color(v.color).nombre + '</small></div>' +
        '<div class="der"><span class="chip azul">Del plan de armado</span><button class="icb" data-quitarp="' + i + '" title="Quitar">' + ico('x') + '</button></div></div>';
    }).join('') + '</div>';
    if(P.lineas.length) h += '<div class="grupo">' + P.lineas.map(function(l, i){
      var d = disp(l), xx = B.ver(l.ver), extra = [l.caja].concat(l.acc).filter(Boolean);
      return '<div class="fila-h np-linea" data-editar="' + i + '" title="Cambiar este vehículo"><span class="np-cant">' + l.n + '</span>' + X.silVer(l.ver, l.col) + '<div><b>' + xx.modelo + (xx.conf && xx.conf !== 'Normal' ? ' · ' + xx.conf : '') + '</b><small>' + B.color(l.col).nombre + (extra.length ? ' · Especial: ' + esc(extra.join(', ')) : '') + '</small></div><div class="der">' +
        chipKits(d, l.n) + '<button class="icb" data-quitar="' + i + '" title="Quitar">' + ico('x') + '</button></div></div>';
    }).join('') + '</div>';
    h += '<button class="np-add" data-fnew>' + ico('plus') + (P.lineas.length || P.tomados.length ? 'Agregar otro vehículo' : 'Agregar vehículo') + '</button>';
    // Se quitó "Tomar del plan de armado" (pedido del usuario, 16-dic-2026)
    b.innerHTML = h;
  }
  // Vehículos de existencia o showroom que están en el Plan de armado y todavía no pasan a armado
  function delPlan(){ return S().vehiculos.filter(function(v){ return v.fase === 'plan' && v.bodega === P.bodega && B.ordenDe(v).tipo !== 'venta' && P.tomados.indexOf(v.id) < 0 }) }
  function tomar(){
    var xs = delPlan();
    ventana('Tomar del plan de armado', '<div class="np-ops">' + xs.map(function(v){
      var xx = B.ver(v.version);
      return '<button class="np-op" data-val="' + v.id + '">' + X.silVer(v.version, v.color) + '<span>' + xx.modelo + (xx.conf && xx.conf !== 'Normal' ? ' · ' + xx.conf : '') + '<small>' + B.color(v.color).nombre + ' · ' + (v.planDia === diaDe('hoy') ? 'hoy' : v.planDia < diaDe('hoy') ? 'pendiente' : 'mañana') + '</small></span></button>';
    }).join('') + '</div>', false, function(d){ P.tomados.push(d.val); cerrarV(); dib() });
  }
  function agregar(){
    var f = P.form;
    if(!f.ver){ avisoEncima('Escoge el modelo.'); return false }
    if(!f.col){ avisoEncima('Escoge el color.'); return false }
    if(!f.n){ avisoEncima('Escribe cuántos.'); return false }
    if(f.esp && !f.caja && !f.toldo && !f.nota && f.trasera !== 'En chasis'){ avisoEncima('Es especial: escoge caja, toldo, en chasis o escribe una nota.'); return false }
    var acc = f.esp ? [f.trasera, f.toldo, f.nota].filter(Boolean) : [], caja = f.esp ? f.caja || null : null;
    var nueva = {ver:f.ver, col:f.col, n:f.n, caja:caja, acc:acc, f:JSON.parse(JSON.stringify(f))};
    if(edita != null) P.lineas.splice(edita, 1);
    var igual = P.lineas.filter(function(l){ return l.ver === f.ver && l.col === f.col && l.caja === caja && l.acc.join() === acc.join() })[0];
    if(igual){ igual.n += f.n; igual.f.n = igual.n }
    else if(edita != null) P.lineas.splice(edita, 0, nueva); else P.lineas.push(nueva);
    P.form = null;
    return true;
  }
  var salirPedido = null;
  function abrirPedido(){
    vista = 'pedido'; edita = null; P.form = null;
    m = X.abrirModal(opts.plan ? 'Agregar al plan de ' + (opts.plan === 'hoy' ? 'hoy' : 'mañana') : 'Nuevo pedido · Vehículo ' + (tipo === 'venta' ? 'para venta' : 'para stock'), '',
      '<button class="btn sec" id="pvAtras">Cancelar</button><button class="btn pri" id="pvGuardar">' + (opts.plan ? 'Agregar al plan' : 'Guardar pedido') + '</button>', {sinFoco:true});
    // Solo se sale con la ✕ o Cancelar, y pregunta antes (pedido del usuario, 16-dic-2026)
    salirPedido = X.blindar(m, function(){ if(opts.atras) opts.atras(); else X.cerrarModal() });
    m.onclick = clic; dib();
  }
  function abrirVehiculo(i){
    vista = 'vehiculo'; edita = i == null ? null : i;
    P.form = edita != null ? JSON.parse(JSON.stringify(P.lineas[edita].f)) : {n:1};
    m = X.abrirModal(edita != null ? 'Cambiar vehículo' : 'Agregar vehículo', '',
      '<button class="btn sec" id="pvVolver">Cancelar</button><button class="btn pri" id="pvListo">' + ico('check') + (edita != null ? 'Guardar cambios' : 'Agregar al pedido') + '</button>', {sinFoco:true});
    m.onclick = clic;
    $('.cerrar', m).onclick = m.previousElementSibling.onclick = abrirPedido;
    dib();
    if(!P.form.ver) abrirCampo('modelo');
  }
  document.addEventListener('keydown', function esc2(e){
    if(!m || !m.isConnected){ if(m) document.removeEventListener('keydown', esc2, true); return }
    if(vista === 'vehiculo' && !VA && e.key === 'Escape'){ e.stopImmediatePropagation(); abrirPedido() }
  }, true);
  function clic(e){
    var t = e.target.closest('button,[data-editar]'); if(!t || !m.contains(t)) return;
    var d = t.dataset; leer();
    if(d.np){ abrirCampo(d.np); return }
    if(d.bod){ P.bodega = d.bod; dib() }
    if(d.fnew != null){ abrirVehiculo(); return }
    if(d.editar != null){ abrirVehiculo(+d.editar); return }
    if(d.esp){ P.form.esp = d.esp === 'si'; dib() }
    // dib() vuelve a leer la casilla: se escribe antes el número, si no, con la casilla vacía el + no ponía el 1 (15-dic-2026)
    if(d.n){ P.form.n = Math.max(1, (P.form.n || 0) + +d.n); var pn = $('#pvN', m); if(pn) pn.value = P.form.n; dib() }
    if(d.quitar){ P.lineas.splice(+d.quitar, 1); dib() }
    if(d.quitarp){ P.tomados.splice(+d.quitarp, 1); dib() }
    if(d.tomar != null){ tomar(); return }
    if(t.id === 'pvVolver') abrirPedido();
    if(t.id === 'pvListo'){ if(agregar()) abrirPedido() }
    if(t.id === 'pvAtras'){ if(salirPedido) salirPedido(); return }
    if(t.id === 'pvGuardar'){
      var falta = tipo === 'venta' ? [['Remisión', P.remision], ['Sucursal', P.sucursal], ['Vendedor', P.vendedor], ['Destino', P.destino]].filter(function(x){ return !x[1] }).map(function(x){ return x[0] }) : [];
      if(falta.length){ P.err = true; dib(); avisoEncima('Falta: ' + listaY(falta) + '.'); return }
      if(tipo === 'venta' && P.cp && !/^\d{5}$/.test(P.cp)){ P.err = true; dib(); avisoEncima('El código postal lleva 5 números.'); return }
      if(!P.lineas.length && !P.tomados.length){ dib(); avisoEncima('Agrega al menos un vehículo.'); return }
      // La misma remisión del mismo vendedor no se captura dos veces (28-dic-2026)
      if(window.EN_VIVO && tipo === 'venta' && S().ordenes.some(function(o){ return o.tipo === 'venta' && o.vendedor === P.vendedor && (o.sucursal || 'IND') === P.sucursal && String(o.num || '').split(' - ')[0].trim().toUpperCase() === String(P.remision).trim().toUpperCase() })){ avisoEncima('Ya hay un pedido con la remisión ' + P.remision + ' de ' + P.vendedor + '.'); return }
      var datos = {tipo:'vehiculo', para:tipo, bodega:BOD_SB[P.bodega] || 'bodega1', sucursal:tipo === 'venta' ? P.sucursal : null, tomados:P.tomados.slice(),
        remision:tipo === 'venta' ? P.remision : null, vendedor:tipo === 'venta' ? P.vendedor : null, destino:tipo === 'venta' ? P.destino : null, cp:tipo === 'venta' ? P.cp || null : null,
        lineas:P.lineas.map(function(l){
          var f = l.f, x = B.ver(f.ver);
          return {modelo_id:x.modelo_id, opciones:x.ops, color_id:+String(f.col).slice(1), n:l.n, especial:!!f.esp,
            aditamentos:f.esp ? [f.caja, f.toldo, f.trasera === 'En chasis' ? 'En chasis' : null].filter(Boolean).map(Datos.opId).filter(function(v){ return v != null }) : [],
            nota:f.esp ? f.nota || null : null};
        })};
      if(!opts.plan){ guardando(t, Datos.guardarPedido(datos)); return }
      // Agregar al plan: se guarda como pedido de existencia y sus vehículos entran al plan de ese día
      var total = datos.lineas.reduce(function(s, l){ return s + l.n }, 0);
      t.disabled = true; t.textContent = 'Guardando…';
      Datos.guardarPedido(datos).then(function(id){
        for(var k = 1; k <= total; k++){ var v = B.V('U-P' + id + '-' + k); if(v) X.hacer('programar', v, opts.plan) }
        X.cerrarModal(); X.toast(total + ' al plan de ' + (opts.plan === 'hoy' ? 'hoy' : 'mañana')); X.pintar();
      }, function(){ t.disabled = false; t.textContent = 'Agregar al plan'; avisoEncima('No se guardó. Revisa tu conexión y vuelve a intentar.') });
    }
  }
  abrirPedido();
}
function nuevaOrden(tipo){
  var u = X.U(), N = {paso:tipo ? 2 : 1, tipo:tipo || null, lineas:[], cur:{n:1, acc:[]}, bodega:u.bodega || (X.UI.bodega !== 'todas' ? X.UI.bodega : 'b1'), remision:'', sucursal:null, vendedor:null, destino:null, requerida:null, nota:''};
  var m = X.abrirModal(tipo ? 'Nuevo pedido · Vehículo para ' + (tipo === 'venta' ? 'venta' : 'showroom') : 'Nueva orden', '', '<span class="izq" id="noInfo"></span><button class="btn sec" id="noAtras">Cancelar</button><button class="btn pri" id="noSig">Siguiente</button>', {sinFoco:true, pasos:' '});
  function pasos(){ return ['Tipo de orden', 'Vehículos', 'Datos de la orden'].map(function(t, i){ var n = i + 1; return (i ? '<span class="sep"></span>' : '') + '<span class="ps' + (N.paso === n ? ' on' : N.paso > n ? ' ok' : '') + '"><i>' + (N.paso > n ? '✓' : n) + '</i>' + t + '</span>' }).join('') }
  function disp(l, sinEsta){
    var usados = N.lineas.filter(function(x){ return x !== sinEsta && x.ver === l.ver }).reduce(function(s, x){ return s + x.n }, 0);
    return B.kitsLibres(N.bodega, l.ver).length - usados;
  }
  function carsDe(v){ return v.conf && v.conf !== 'Normal' ? v.conf.split(' · ') : [] }
  function campoNP(id, lab, val, gris){ return '<button class="np-c' + (val && !gris ? ' lleno' : '') + '" data-np="' + id + '"><small>' + lab + '</small><span class="np-v">' + (val || 'Escoge') + '</span>' + ico('chevD') + '</button>' }
  // Lo que no va con el modelo escogido (las mismas reglas de la app original)
  function noVa(nombre, v){
    var cab = /con cabina|cabina cerrada/i.test(v.conf), cerr = /cerrada/i.test(v.conf), hid = /hidr/i.test(v.conf);
    if(/cachucha/i.test(nombre) && cab) return 'No va con cabina';
    if(hid && Datos.opcionesAdit().some(function(o){ return o.car === 'Caja' && o.nombre === nombre })) return 'No va con hidráulico';
    if(/en chasis/i.test(nombre) && (hid || cerr)) return 'No va con ' + (hid ? 'hidráulico' : 'cabina cerrada');
    if(/pipa/i.test(nombre)) return v.modelo !== 'MC 300' ? 'Solo MC 300' : cerr ? 'No va con cabina cerrada' : '';
    if(/food truck/i.test(nombre) && v.modelo !== 'MC 200' && v.modelo !== 'MC 300') return 'Solo MC 200 y MC 300';
    return '';
  }
  function limpiar(cv){ var v = B.ver(cv.ver); ['trasera', 'caja', 'toldo'].forEach(function(k){ if(cv[k] && noVa(cv[k], v)) cv[k] = null }) }
  var VA = null;
  function cerrarV(){ if(VA){ VA.v.remove(); VA.w.remove(); VA = null } }
  function ventana(tit, cuerpo, ancha, alPicar){
    cerrarV();
    var v = document.createElement('div'); v.className = 'np-velo';
    var w = document.createElement('div'); w.className = 'np-ven' + (ancha ? ' ancha' : '');
    w.innerHTML = '<div class="np-vh"><b>' + tit + '</b><button class="icb" data-vx>' + ico('x') + '</button></div><div class="np-vb">' + cuerpo + '</div>';
    document.body.appendChild(v); document.body.appendChild(w); VA = {v:v, w:w};
    v.onclick = cerrarV;
    w.onclick = function(e){ var b = e.target.closest('button'); if(!b) return; if(b.dataset.vx != null){ cerrarV(); return } if(b.disabled) return; alPicar(b.dataset); };
  }
  function esc2(e){ if(VA && e.key === 'Escape'){ e.stopImmediatePropagation(); cerrarV() } }
  document.addEventListener('keydown', esc2, true);
  function lista(ops, actual){
    return '<div class="np-ops">' + ops.map(function(o){
      return '<button class="np-op' + (o[0] === actual ? ' on' : '') + '" data-val="' + esc(o[0]) + '"' + (o[2] ? ' disabled' : '') + '>' + (o[3] || '') + '<span>' + esc(o[1]) + (o[2] ? '<small>' + esc(o[2]) + '</small>' : '') + '</span>' + (o[0] === actual ? ico('check') : '') + '</button>';
    }).join('') + '</div>';
  }
  function abrirCampo(id){
    var cv = N.cur, v = cv.ver && B.ver(cv.ver), opsA = Datos.opcionesAdit();
    if(id === 'modelo'){
      var famsC = []; B.VERS.forEach(function(z){ if(famsC.indexOf(z.fam) < 0) famsC.push(z.fam) });
      ventana('Modelo', famsC.map(function(f){
        return '<div class="esc-fila">' + B.VERS.filter(function(z){ return z.fam === f }).map(function(z){
          var k = B.kitsLibres(N.bodega, z.id).length;
          return '<button class="esc-o vcard' + (cv.ver === z.id ? ' on' : '') + '" data-ver="' + z.id + '">' + X.silVer(z.id, cv.ver === z.id ? cv.col : null) + '<b>' + z.modelo + '</b>' +
            '<span class="vc-cars">' + carsDe(z).map(function(t){ return '<span>' + esc(t) + '</span>' }).join('') + '</span>' +
            '<span class="vc-kits' + (k ? ' hay' : '') + '">' + (k ? k + (k === 1 ? ' kit' : ' kits') : 'Sin kits') + '</span></button>';
        }).join('') + '</div>';
      }).join(''), true, function(d){ if(!d.ver) return; cv.ver = d.ver; limpiar(cv); cerrarV(); dib(); if(!cv.col) abrirCampo('color') });
    }
    if(id === 'color') ventana('Color', lista(B.COLORES.map(function(c){ return [c.id, c.nombre, '', '<i class="np-sw" style="background:' + (c.hex || '#ccc') + '"></i>'] }), cv.col), false,
      function(d){ cv.col = d.val; cerrarV(); dib() });
    if(id === 'trasera') ventana('Parte trasera', lista([['', 'Pick up', ''], ['En chasis', 'En chasis', noVa('En chasis', v)]], cv.trasera || ''), false,
      function(d){ cv.trasera = d.val || null; cerrarV(); dib() });
    if(id === 'caja' || id === 'toldo'){
      var car = id === 'caja' ? 'Caja' : 'Toldo';
      ventana(car, lista([['', id === 'caja' ? 'Ninguna' : 'Ninguno', '']].concat(opsA.filter(function(o){ return o.car === car }).map(function(o){ return [o.nombre, o.nombre, noVa(o.nombre, v)] })), cv[id] || ''), false,
        function(d){ cv[id] = d.val || null; if(id === 'caja' && cv.caja) cv.trasera = null; cerrarV(); dib() });
    }
  }
  function dib(){
    $('.pasos', m).innerHTML = pasos();
    var b = $('.modal-b', m), h = '';
    if(N.paso === 1){
      h = '<div class="esc" style="grid-template-columns:repeat(3,1fr)">' + [['venta', 'Venta', 'Para un cliente', 'file'], ['showroom', 'Showroom', 'Exhibición en una sucursal', 'store'], ['existencia', 'Existencia', 'Producto terminado en bodega', 'layers']].map(function(o){
        return '<button class="esc-o' + (N.tipo === o[0] ? ' on' : '') + '" data-t="' + o[0] + '" style="padding:18px"><span class="ico-g">' + ico(o[3]) + '</span><b style="font-size:16px">' + o[1] + '</b><small>' + o[2] + '</small></button>';
      }).join('') + '</div>';
    }
    if(N.paso === 2){
      var cv = N.cur, x = cv.ver && B.ver(cv.ver);
      if(!u.bodega) h += '<div class="lbl">Bodega que lo arma</div><div class="seg">' + B.BODEGAS.map(function(bb){ return '<button data-bod="' + bb.id + '" class="' + (N.bodega === bb.id ? 'on' : '') + '">' + bb.nombre + ' · ' + bb.apodo + '</button>' }).join('') + '</div>';
      // Cada dato es un campo que abre su ventana, como en la app original (pedido del usuario, 14-dic-2026)
      var k0 = x ? B.kitsLibres(N.bodega, x.id).length : 0;
      h += '<div class="lbl">Modelo</div>' + (x ? '<button class="np-mod" data-np="modelo">' + X.silVer(x.id, cv.col) + '<span class="np-mt"><b>' + x.modelo + '</b>' +
        '<span class="vc-cars">' + carsDe(x).map(function(t){ return '<span>' + esc(t) + '</span>' }).join('') + '</span></span>' +
        '<span class="vc-kits' + (k0 ? ' hay' : '') + '">' + (k0 ? k0 + (k0 === 1 ? ' kit' : ' kits') : 'Sin kits') + '</span><span class="np-cambiar">Cambiar</span></button>'
        : '<button class="np-c" data-np="modelo"><span class="np-v">Escoge el modelo</span>' + ico('chevR') + '</button>');
      if(x){
        var colr = cv.col && B.color(cv.col);
        h += '<div class="np-g">' + campoNP('color', 'Color', colr ? '<i class="np-sw" style="background:' + (colr.hex || '#ccc') + '"></i>' + esc(colr.nombre) : '') + '</div>' +
          '<div class="lbl">¿Es especial?</div><div class="seg">' + [['no', 'No'], ['si', 'Sí']].map(function(o){ return '<button data-esp="' + o[0] + '" class="' + ((cv.esp ? 'si' : 'no') === o[0] ? 'on' : '') + '">' + o[1] + '</button>' }).join('') + '</div>';
        // Caja primero; el hidráulico no lleva caja; con caja ya no se pregunta la parte trasera (pedido del usuario, 14-dic-2026)
        var hidV = /hidr/i.test(x.conf), camposE = [];
        if(!hidV) camposE.push(campoNP('caja', 'Caja', cv.caja || 'Ninguna', true));
        if(!cv.caja) camposE.push(campoNP('trasera', 'Parte trasera', cv.trasera || 'Pick up', true));
        camposE.push(campoNP('toldo', 'Toldo', cv.toldo || 'Ninguno', true));
        if(cv.esp) h += '<div class="np-g' + (camposE.length === 3 ? ' tres' : ' dos') + '">' + camposE.join('') + '</div>' +
          '<div class="grupo" style="margin-top:10px"><div class="campo"><label>Nota</label><input id="npNota" value="' + esc(cv.nota || '') + '"></div></div>';
        h += '<div class="lbl">Cantidad</div><div style="display:flex;align-items:center;gap:14px"><span class="stepper"><button data-n="-1">−</button><input id="noN" value="' + cv.n + '" inputmode="numeric"><button data-n="1">+</button></span>' +
          '<button class="btn pri" id="noAdd">' + ico('plus') + 'Agregar a la orden</button></div>';
        var d = disp(cv);
        if(cv.col) h += d >= cv.n ? '<div class="aviso-b verde">' + ico('check') + '<span>Hay ' + d + ' kits de ' + x.modelo + ' ' + x.conf.toLowerCase() + ' en ' + B.bodega(N.bodega).nombre + '.</span></div>' :
          '<div class="aviso-b naranja">' + ico('alert') + '<span>' + (d > 0 ? 'Solo hay ' + d + ' kits' : 'No hay kits') + ' de este modelo en ' + B.bodega(N.bodega).nombre + '. ' + (d > 0 ? 'Los demás' : 'El pedido') + ' quedará esperando piezas.</span></div>';
      }
      if(N.lineas.length) h += '<div class="lbl">En esta orden</div><div class="grupo">' + N.lineas.map(function(l, i){
        var d = disp(l, l), xx = B.ver(l.ver);
        return '<div class="fila-h">' + X.silVer(l.ver, l.col) + '<div><b>' + l.n + ' × ' + xx.modelo + ' · ' + xx.conf + '</b><small>' + B.color(l.col).nombre + (l.caja ? ' · ' + l.caja : '') + (l.acc.length ? ' · ' + l.acc.join(', ') : '') + '</small></div><div class="der">' +
          (d >= l.n ? '<span class="chip verde">Hay kits</span>' : '<span class="chip naranja">Faltan kits</span>') + '<button class="icb" data-quitar="' + i + '" title="Quitar">' + ico('x') + '</button></div></div>';
      }).join('') + '</div>';
    }
    if(N.paso === 3){
      var dup = N.tipo === 'venta' && N.remision && S().ordenes.filter(function(o){ return o.tipo === 'venta' && o.remision === N.remision.trim() && (!N.vendedor || o.vendedor === N.vendedor) })[0];
      h = '<div class="grupo">' +
        (N.tipo === 'venta' ? '<div class="campo' + (m._err && !N.remision ? ' err' : '') + '"><label>Remisión</label><input id="noRem" value="' + esc(N.remision) + '" inputmode="numeric" placeholder="Número de la remisión"></div>' : '') +
        (N.tipo !== 'existencia' ? campoAC('noSuc', 'Sucursal', N.sucursal && B.suc(N.sucursal).nombre, m._err && !N.sucursal) : '') +
        (N.tipo === 'venta' ? campoAC('noVen', 'Vendedor', N.vendedor, m._err && !N.vendedor) + campoAC('noDes', 'Destino', N.destino, m._err && !N.destino) : '') +
        '<div class="campo"><span class="lab">Fecha requerida</span><div class="pild">' + [['', 'Sin fecha'], [7, 'En 1 semana'], [14, 'En 2 semanas'], [30, 'En 1 mes']].map(function(o){ return '<button class="pil' + ((N.requerida || '') == o[0] ? ' on' : '') + '" data-req="' + o[0] + '">' + o[1] + '</button>' }).join('') + '</div></div>' +
        '<div class="campo"><label>Observaciones</label><textarea id="noNota" rows="2">' + esc(N.nota) + '</textarea></div></div>' +
        (dup ? '<div class="aviso-b naranja">' + ico('alert') + '<span>Ya existe la remisión ' + esc(dup.remision) + ' de ' + esc(dup.vendedor) + ' (' + dup.id + ', ' + X.fecha(dup.fecha) + '). Revisa que no sea la misma orden.</span></div>' : '') +
        '<div class="lbl">Resumen</div><div class="grupo">' + N.lineas.map(function(l){ var xx = B.ver(l.ver); return '<div class="fila-h">' + X.silVer(l.ver, l.col) + '<div><b>' + l.n + ' × ' + xx.modelo + ' · ' + xx.conf + '</b><small>' + B.color(l.col).nombre + (l.caja ? ' · ' + l.caja : '') + '</small></div></div>' }).join('') + '</div>' +
        '<div class="aviso-b azul">' + ico('file') + '<span>Cada vehículo tendrá su propio folio aunque sean de la misma orden.</span></div>';
    }
    b.innerHTML = h;
    var total = N.lineas.reduce(function(s, l){ return s + l.n }, 0);
    $('#noInfo', m).textContent = N.paso === 2 && total ? total + ' vehículo(s) en la orden' : '';
    $('#noAtras', m).textContent = N.paso === 1 ? 'Cancelar' : 'Atrás';
    if(tipo) $('.pasos', m).innerHTML = ['Vehículos', 'Datos del pedido'].map(function(t, i){ var n = i + 2; return (i ? '<span class="sep"></span>' : '') + '<span class="ps' + (N.paso === n ? ' on' : N.paso > n ? ' ok' : '') + '"><i>' + (N.paso > n ? '✓' : n - 1) + '</i>' + t + '</span>' }).join('');
    $('#noSig', m).textContent = N.paso === 3 ? 'Guardar orden' : 'Siguiente';
    $('#noSig', m).disabled = N.paso === 1 && !N.tipo || N.paso === 2 && !N.lineas.length && !N.cur.ver;
    // campos con autocompletado (solo valores del catálogo)
    if(N.paso === 3){
      enlazarAC($('#noSuc', m), SUCS(), function(v){ N.sucursal = v; var s = B.suc(v); if(N.tipo !== 'venta' || !N.destino) N.destino = s.nombre; if(s.vend.length === 1) N.vendedor = s.vend[0]; dib() });
      enlazarAC($('#noVen', m), (N.sucursal ? B.suc(N.sucursal).vend : [].concat.apply([], B.SUCURSALES.map(function(s){ return s.vend }))).map(function(x){ return [x, x] }), function(v){ N.vendedor = v; dib() });
      enlazarAC($('#noDes', m), B.DESTINOS.map(function(x){ return [x, x, B.rutaDe(x) ? B.rutaDe(x).nombre : 'Sin ruta'] }), function(v){ N.destino = v; dib() });
      var r = $('#noRem', m); if(r) r.oninput = function(){ N.remision = r.value };
      $('#noNota', m).oninput = function(){ N.nota = $('#noNota', m).value };
      if(r) r.onblur = function(){ dib() };
    }
  }
  function SUCS(){ return B.SUCURSALES.map(function(s){ return [s.id, s.nombre] }) }
  function agregar(cv){
    var notaI = $('#npNota', m); if(notaI) cv.nota = notaI.value.trim();
    if(!cv.col){ avisoEncima('Escoge el color.'); return false }
    if(cv.esp && !cv.caja && !cv.toldo && !cv.nota && cv.trasera !== 'En chasis'){ avisoEncima('Es especial: escoge caja, toldo, en chasis o escribe una nota.'); return false }
    var nI = $('#noN', m), n = Math.max(1, parseInt(nI ? nI.value : cv.n, 10) || 1);
    var acc = cv.esp ? [cv.trasera, cv.toldo, cv.nota].filter(Boolean) : [], caja = cv.esp ? cv.caja || null : null;
    var igual = N.lineas.filter(function(l){ return l.ver === cv.ver && l.col === cv.col && l.caja === caja && l.acc.join() === acc.join() })[0];
    if(igual) igual.n += n; else N.lineas.push({ver:cv.ver, col:cv.col, n:n, caja:caja, acc:acc});
    N.cur = {n:1, acc:[]};
    return true;
  }
  m.onclick = function(e){
    var t = e.target.closest('button'); if(!t || !m.contains(t)) return;
    var d = t.dataset, cv = N.cur;
    if(d.t){ N.tipo = d.t; dib() }
    if(d.bod){ N.bodega = d.bod; dib() }
    var notaI = $('#npNota', m); if(notaI) cv.nota = notaI.value.trim();
    if(d.np){ abrirCampo(d.np); return }
    if(d.esp){ cv.esp = d.esp === 'si'; dib() }
    if(d.n){ cv.n = Math.max(1, cv.n + +d.n); dib() }
    if(d.quitar){ N.lineas.splice(+d.quitar, 1); dib() }
    if(d.req !== undefined){ N.requerida = d.req ? +d.req : null; dib() }
    if(t.id === 'noAdd'){ if(agregar(cv)) dib() }
    if(t.id === 'noAtras'){ if(N.paso === 1) X.cerrarModal(); else if(tipo && N.paso === 2) nuevoPedido({que:'vehiculo', para:tipo}); else { N.paso--; dib() } }
    if(t.id === 'noSig'){
      // Lo que está escogido se agrega solo al dar Siguiente (pedido del usuario, 14-dic-2026: no dejaba seguir)
      if(N.paso === 2 && cv.ver && !agregar(cv)) return;
      if(N.paso === 2 && !N.lineas.length){ avisoEncima('Escoge el modelo.'); return }
      if(N.paso < 3){ N.paso++; m._err = false; dib(); return }
      var falta = N.tipo === 'venta' && (!N.remision.trim() || !N.sucursal || !N.vendedor || !N.destino) || N.tipo === 'showroom' && !N.sucursal;
      if(falta){ m._err = true; dib(); X.toast('Faltan datos obligatorios'); return }
      var r = X.hacer('nuevaOrden', {tipo:N.tipo, remision:N.remision.trim(), sucursal:N.sucursal, vendedor:N.vendedor, destino:N.destino, bodega:N.bodega, nota:N.nota,
        requerida:N.requerida ? Date.now() + N.requerida * B.DIA : null, lineas:N.lineas});
      if(r){ X.cerrarModal(); X.toast('Orden ' + r.orden.id + ' guardada · folios ' + r.vehiculos[0].id + (r.vehiculos.length > 1 ? ' a ' + r.vehiculos[r.vehiculos.length - 1].id : ''), {t:'Ver', fn:function(){ X.abrirVeh(r.vehiculos[0].id) }}) }
    }
  };
  dib();
}
function campoAC(id, lab, val, err){ return '<div class="campo' + (err ? ' err' : '') + '"><label>' + lab + '</label><div class="ac"><input id="' + id + '" value="' + esc(val || '') + '" placeholder="Escribe para buscar" autocomplete="off"></div></div>' }
function enlazarAC(inp, opciones, alElegir){
  if(!inp) return;
  var caja = inp.parentNode, sel = 0;
  function mostrar(){
    var q = X.norm(inp.value), r = opciones.filter(function(o){ return !q || X.norm(o[1]).indexOf(q) >= 0 }).slice(0, 8);
    var l = $('.ac-l', caja); if(!l){ l = document.createElement('div'); l.className = 'ac-l'; caja.appendChild(l) }
    l.innerHTML = r.length ? r.map(function(o, i){ return '<button data-v="' + esc(o[0]) + '" class="' + (i === sel ? 'on' : '') + '">' + esc(o[1]) + (o[2] ? '<small>' + esc(o[2]) + '</small>' : '') + '</button>' }).join('') : '<div style="padding:10px;color:var(--muted)">No está en el catálogo</div>';
    $$('button', l).forEach(function(b){ b.onmousedown = function(e){ e.preventDefault(); alElegir(b.dataset.v) } });
  }
  inp.onfocus = mostrar; inp.oninput = function(){ sel = 0; mostrar() };
  inp.onblur = function(){ setTimeout(function(){ var l = $('.ac-l', caja); if(l) l.remove() }, 120) };
  inp.onkeydown = function(e){
    var bs = $$('.ac-l button', caja);
    if(e.key === 'ArrowDown'){ sel = Math.min(bs.length - 1, sel + 1); mostrar(); e.preventDefault() }
    if(e.key === 'ArrowUp'){ sel = Math.max(0, sel - 1); mostrar(); e.preventDefault() }
    if(e.key === 'Enter' && bs[sel]){ e.preventDefault(); alElegir(bs[sel].dataset.v) }
  };
}
Vistas.nuevaOrden = nuevaOrden;

/* ======================================================================
   ARMADO: plan diario
   ====================================================================== */
var selPlan = {};
Vistas.armado = {titulo:'Plan de armado', dibujar:function(c){
  var vs = mios(), bods = B.BODEGAS.filter(function(b){ return X.alcance({bodega:b.id}) });
  var ped = vs.filter(function(v){ return v.fase === 'orden' }), sinKit = ped.filter(function(v){ return !B.kitsLibres(v.bodega, v.version).length });
  var con = ped.filter(function(v){ return sinKit.indexOf(v) < 0 });
  // Recomendaciones con su razón
  function puntos(v){
    var o = B.ordenDe(v), p = 0, r = [], ru = B.rutaDe(o.destino), dias = (Date.now() - o.fecha) / B.DIA;
    if(v.prioridad === 'alta'){ p += 50; r.push('Prioridad') }
    if(ru){ var i = X.rutaInfo(ru); if(i.listos.length && i.faltan.length <= 3){ p += 30; r.push('Completa ' + ru.nombre) } }
    if(o.requerida && o.requerida - Date.now() < 6 * B.DIA){ p += 20; r.push('Se requiere ' + X.fecha(o.requerida)) }
    p += Math.min(30, dias * 2); if(dias > 5) r.push('Pedido de hace ' + Math.round(dias) + ' días');
    if(o.tipo === 'venta') p += 10; else r.push('Para stock');
    if(v.especial) r.push('Especial: su caja se empieza al programar');
    return {p:p, r:r};
  }
  var rec = con.map(function(v){ return {v:v, s:puntos(v)} }).sort(function(a, b){ return b.s.p - a.s.p });
  var top = rec.slice(0, 5), resto = rec.slice(5);
  var hoy = vs.filter(function(v){ return v.fase === 'plan' && v.dia !== 'manana' }), man = vs.filter(function(v){ return v.fase === 'plan' && v.dia === 'manana' });
  var puede = rol() === 'bodega' || rol() === 'admin';
  var nSel = Object.keys(selPlan).filter(function(k){ return selPlan[k] && B.V(k) && B.V(k).fase === 'orden' }).length;
  var h = '<div style="display:grid;grid-template-columns:repeat(' + bods.length + ',1fr);gap:12px">' + bods.map(function(b){
    var n = hoy.filter(function(v){ return v.bodega === b.id }).length, cap = S().capacidad[b.id];
    return '<div class="cap"><div style="min-width:150px"><b>' + b.nombre + ' · hoy</b><br><small style="color:var(--muted)">' + n + ' de ' + cap + ' programados</small></div><div class="barra"><i class="' + (n > cap ? 'rojo' : '') + '" style="width:' + Math.min(100, n / cap * 100) + '%;background:' + (n > cap ? '' : 'var(--blue)') + '"></i></div></div>';
  }).join('') + '</div>';
  function fila(v, extra, chk){
    var o = B.ordenDe(v);
    return '<div class="rv" data-veh="' + v.id + '" style="grid-template-columns:' + (chk ? '24px ' : '') + '54px 1fr auto">' + (chk ? '<button class="chk' + (selPlan[v.id] ? ' on' : '') + '" data-sel="' + v.id + '">' + (selPlan[v.id] ? ico('check') : '') + '</button>' : '') + X.sil(v) +
      '<div style="min-width:0"><b>' + esc(B.nombreVeh(v)) + ' · ' + B.color(v.color).nombre + '</b><small>' + esc(B.etiqueta(v)) + ' · ' + esc(B.destinoDe(v)) + ' · ' + B.bodega(v.bodega).nombre + '</small>' + (extra || '') + '</div>' +
      '<div style="display:flex;gap:6px;align-items:center">' + (puede ? X.botonAccion(v, true) : '') + '<button class="icb" data-menu="' + v.id + '">' + ico('more') + '</button></div></div>';
  }
  h += '<div class="sec-t"><h2>Recomendaciones</h2><small>Por prioridad, rutas por completar, fecha requerida y antigüedad</small>' + (puede && nSel ? '<span class="der"><button class="btn pri" id="alHoy">Programar para hoy (' + nSel + ')</button><button class="btn sec" id="alMan">Para mañana</button></span>' : '') + '</div>' +
    '<div class="grupo">' + (top.length ? top.map(function(x){ return fila(x.v, '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">' + x.s.r.map(function(t){ return '<span class="chip azul">' + esc(t) + '</span>' }).join('') + '</div>', puede) }).join('') : vacio('No hay pedidos con kits por programar', '')) + '</div>';
  h += '<div class="sec-t"><h2>Programados para hoy</h2><small>' + hoy.length + ' · todavía no empiezan</small></div><div class="grupo">' + (hoy.length ? hoy.map(function(v){ return fila(v) }).join('') : vacio('Nada programado para hoy', 'Escoge de las recomendaciones.')) + '</div>';
  h += '<div class="sec-t"><h2>Programados para mañana</h2><small>' + man.length + '</small></div><div class="grupo">' + (man.length ? man.map(function(v){ return fila(v) }).join('') : vacio('Nada para mañana', '')) + '</div>';
  if(resto.length) h += '<div class="sec-t"><h2>Otros pedidos pendientes</h2><small>' + resto.length + '</small></div><div class="grupo">' + resto.map(function(x){ return fila(x.v, '', puede) }).join('') + '</div>';
  h += '<div class="sec-t"><h2>Esperando piezas</h2><small>No hay kits de su modelo en su bodega</small></div><div class="grupo">' + (sinKit.length ? sinKit.map(function(v){
    var otra = B.BODEGAS.filter(function(b){ return b.id !== v.bodega && B.kitsLibres(b.id, v.version).length })[0];
    return fila(v, '<div style="margin-top:4px"><span class="chip naranja">Sin kits en ' + B.bodega(v.bodega).nombre + '</span>' + (otra ? ' <span class="chip">' + B.kitsLibres(otra.id, v.version).length + ' en ' + otra.nombre + '</span>' : '') + '</div>');
  }).join('') : vacio('Ningún pedido espera piezas', '')) + '</div>';
  c.innerHTML = h;
  $$('[data-sel]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); selPlan[b.dataset.sel] = !selPlan[b.dataset.sel]; X.pintar() } });
  function programar(dia){
    var ids = Object.keys(selPlan).filter(function(k){ return selPlan[k] }), ok = 0;
    ids.forEach(function(id){ var v = B.V(id); if(v && v.fase === 'orden'){ try{ B.hacer('programar', v, dia); ok++ }catch(e){} } });
    selPlan = {}; X.pintar(); X.toast(ok + ' programado(s) para ' + (dia === 'hoy' ? 'hoy' : 'mañana'));
    bods.forEach(function(b){ var n = mios().filter(function(v){ return v.fase === 'plan' && v.dia !== 'manana' && v.bodega === b.id }).length; if(dia === 'hoy' && n > S().capacidad[b.id]) X.toast(b.nombre + ' pasa su capacidad de hoy (' + n + ' de ' + S().capacidad[b.id] + ')') });
  }
  var ah = $('#alHoy', c); if(ah) ah.onclick = function(){ programar('hoy') };
  var am = $('#alMan', c); if(am) am.onclick = function(){ programar('manana') };
}};

/* ======================================================================
   RUTAS Y EMBARQUES
   ====================================================================== */
Vistas.rutas = {titulo:'Rutas', dibujar:function(c){
  var datos = S().rutas.map(function(r){ return {r:r, i:X.rutaInfo(r)} }).sort(function(a, b){
    return (b.i.completa ? 1 : 0) - (a.i.completa ? 1 : 0) || (b.i.vs.length ? b.i.listos.length / b.i.vs.length : 0) - (a.i.vs.length ? a.i.listos.length / a.i.vs.length : 0);
  });
  var usados = [].concat.apply([], S().rutas.map(function(r){ return r.destinos }));
  var sueltos = B.DESTINOS.filter(function(d){ return usados.indexOf(d) < 0 });
  var edita = rol() === 'logistica' || rol() === 'admin';
  var listos = datos.reduce(function(s, x){ return s + x.i.libres.length }, 0);
  var h = '<div class="sec-t" style="margin-top:0"><h2>' + listos + ' vehículos listos sin embarque</h2><small>En ' + datos.filter(function(x){ return x.i.libres.length }).length + ' rutas</small>' + (edita ? '<span class="der"><button class="btn sec" id="nuevaRuta">' + ico('plus') + 'Nueva ruta</button></span>' : '') + '</div><div class="rutas">' +
    datos.map(function(x){
      var r = x.r, i = x.i, tot = i.vs.length, pct = tot ? i.listos.length / tot * 100 : 0, bq = tot ? i.bloq.length / tot * 100 : 0;
      var emb = i.emb[0], est = emb ? (emb.estado === 'embarcado' ? '<span class="chip navy">' + ico('truck') + 'En camino</span>' : '<span class="chip azul">' + ico('calendar') + 'Embarque programado</span>') :
        i.completa ? '<span class="chip verde">' + ico('check') + 'Completa</span>' : tot ? '<span class="chip">Armándose</span>' : '<span class="chip">Sin vehículos</span>';
      return '<div class="ruta" data-ruta="' + r.id + '"><div class="ruta-h"><div><b>' + esc(r.nombre) + '</b></div><span class="der">' + est + '</span></div>' +
        '<div class="num"><b>' + i.listos.length + '</b><span>de ' + tot + ' vehículos listos</span>' + (i.bloq.length ? '<span class="chip rojo" style="margin-left:auto">' + ico('lock') + i.bloq.length + ' bloqueado' + (i.bloq.length > 1 ? 's' : '') + '</span>' : '') + '</div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i><i class="bq" style="width:' + bq + '%"></i></div>' +
        '<div class="dests">' + r.destinos.map(function(d){ var n = i.vs.filter(function(v){ return B.ordenDe(v).destino === d }).length; return '<span class="dest-ch" draggable="' + edita + '" data-dest="' + esc(d) + '" data-de="' + r.id + '">' + esc(d) + ' <span class="n">' + n + '</span></span>' }).join('') + (r.destinos.length ? '' : '<small style="color:var(--muted)">Arrastra destinos aquí</small>') + '</div>' +
        '<div class="ruta-pie"><span><small>Salida tentativa</small><b>' + X.fecha(r.salida) + '</b></span><span><small>Flete</small><b>' + X.dinero(r.flete) + '</b></span><span><small>Faltan</small><b>' + i.faltan.length + '</b></span></div></div>';
    }).join('') + '</div>' +
    '<div class="sin-ruta" data-ruta="">' + ico('pin') + '<b style="font-size:13px">Destinos sin ruta</b>' + (sueltos.length ? sueltos.map(function(d){ return '<span class="dest-ch" draggable="' + edita + '" data-dest="' + esc(d) + '" data-de="">' + esc(d) + '</span>' }).join('') : '<small style="color:var(--muted)">Todos los destinos tienen ruta</small>') +
      (edita ? '<small style="color:var(--muted);margin-left:auto">Arrastra un destino a una ruta para agregarlo</small>' : '') + '</div>';
  c.innerHTML = h;
  $$('.ruta', c).forEach(function(t){ t.onclick = function(e){ if(e.target.closest('.dest-ch')) return; Vistas.abrirRuta(t.dataset.ruta) } });
  var nr = $('#nuevaRuta', c); if(nr) nr.onclick = editarRuta;
  if(!edita) return;
  var arr = null;
  $$('.dest-ch', c).forEach(function(d){
    d.ondragstart = function(e){ arr = {dest:d.dataset.dest, de:d.dataset.de}; e.dataTransfer.setData('text/plain', d.dataset.dest); d.classList.add('arr') };
    d.ondragend = function(){ d.classList.remove('arr'); $$('.drop', c).forEach(function(x){ x.classList.remove('drop') }) };
  });
  $$('[data-ruta]', c).forEach(function(z){
    z.ondragover = function(e){ if(arr){ e.preventDefault(); z.classList.add('drop') } };
    z.ondragleave = function(){ z.classList.remove('drop') };
    z.ondrop = function(e){
      e.preventDefault(); if(!arr || arr.de === z.dataset.ruta) return;
      var a = arr; arr = null;
      cambiar(function(){
        if(a.de){ var r0 = B.ruta(a.de); r0.destinos.splice(r0.destinos.indexOf(a.dest), 1) }
        if(z.dataset.ruta) B.ruta(z.dataset.ruta).destinos.push(a.dest);
        B.anotar('Destino movido', a.dest, {antes:a.de ? B.ruta(a.de).nombre : 'Sin ruta', despues:z.dataset.ruta ? B.ruta(z.dataset.ruta).nombre : 'Sin ruta'});
      }, a.dest + (z.dataset.ruta ? ' ahora va en ' + B.ruta(z.dataset.ruta).nombre : ' quedó sin ruta'));
    };
  });
}};
function editarRuta(r){
  var nueva = !r || !r.id;
  var m = X.abrirModal(nueva ? 'Nueva ruta' : 'Editar ruta', '<div class="grupo"><div class="campo"><label>Nombre</label><input id="rn" value="' + esc(nueva ? '' : r.nombre) + '" placeholder="Ejemplo: Ruta Golfo"></div>' +
    '<div class="campo"><label>Flete estimado</label><input id="rf" inputmode="numeric" value="' + (nueva ? '' : r.flete) + '"></div>' +
    '<div class="campo"><span class="lab">Salida tentativa</span><div class="pild">' + [1, 2, 3, 5, 7].map(function(d){ return '<button class="pil" data-sd="' + d + '">' + (d === 1 ? 'Mañana' : 'En ' + d + ' días') + '</button>' }).join('') + '</div></div></div>',
    '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Guardar</button>', {chico:true});
  var sal = nueva ? Date.now() + 3 * B.DIA : r.salida;
  $$('[data-sd]', m).forEach(function(b){ b.onclick = function(){ $$('[data-sd]', m).forEach(function(x){ x.classList.remove('on') }); b.classList.add('on'); var d = new Date(Date.now() + b.dataset.sd * B.DIA); d.setHours(7, 0, 0, 0); sal = d.getTime() } });
  $('[data-x]', m).onclick = X.cerrarModal;
  $('[data-ok]', m).onclick = function(){
    var n = $('#rn', m).value.trim(); if(!n){ X.toastError('Escribe el nombre de la ruta'); return }
    cambiar(function(){
      if(nueva){ S().seq.ruta++; S().rutas.push({id:'r' + S().seq.ruta, nombre:n, destinos:[], salida:sal, flete:+$('#rf', m).value || 0}); B.anotar('Ruta creada', n) }
      else { B.anotar('Ruta editada', r.nombre, {antes:r.nombre, despues:n}); r.nombre = n; r.flete = +$('#rf', m).value || 0; r.salida = sal }
    }, nueva ? 'Ruta creada' : 'Ruta guardada');
    X.cerrarModal();
  };
}
Vistas.abrirRuta = function(id, pre){
  var sel = {}; (pre || []).forEach(function(x){ sel[x] = true });
  X.abrirPanel(function(){ return B.ruta(id).nombre }, function(b, pie){
    var r = B.ruta(id), i = X.rutaInfo(r), edita = rol() === 'logistica' || rol() === 'admin';
    var h = '<div class="exp-top"><div class="num" style="display:flex;align-items:baseline;gap:8px"><b style="font-size:30px;letter-spacing:-.03em">' + i.listos.length + ' de ' + i.vs.length + '</b><span style="color:var(--muted)">vehículos listos</span></div>' +
      '<div class="bar" style="height:8px;border-radius:99px;background:var(--gray-bg);overflow:hidden;display:flex;margin:10px 0"><i style="background:var(--green);width:' + (i.vs.length ? i.listos.length / i.vs.length * 100 : 0) + '%"></i><i style="background:var(--red);width:' + (i.vs.length ? i.bloq.length / i.vs.length * 100 : 0) + '%"></i></div>' +
      '<div class="datos"><div><small>Salida tentativa</small><b>' + X.fecha(r.salida) + '</b></div><div><small>Flete</small><b>' + X.dinero(r.flete) + '</b></div><div><small>Destinos</small><b>' + r.destinos.length + '</b></div></div>' +
      (edita ? '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn sec chico" id="rEd">Editar ruta</button>' + (i.faltan.some(function(v){ return v.prioridad !== 'alta' }) ? '<button class="btn sec chico" id="rPr">' + ico('star') + 'Solicitar prioridad de los que faltan</button>' : '') + '</div>' : '') + '</div>';
    // Embarques en curso
    i.emb.forEach(function(e){ h += tarjetaEmb(e) });
    if(i.faltan.length && i.listos.length) h += '<div class="aviso-b naranja">' + ico('alert') + '<span>Faltan ' + i.faltan.length + ' para completar la ruta. Puedes mandar un embarque parcial; los demás se quedan pendientes.</span></div>';
    r.destinos.forEach(function(d){
      var vs = i.vs.filter(function(v){ return B.ordenDe(v).destino === d }).sort(function(a, b){ return (b.fase === 'listo') - (a.fase === 'listo') || porUrgencia(a, b) });
      h += '<div class="rd"><div class="rd-h">' + ico('pin') + esc(d) + ' <small>' + vs.filter(function(v){ return v.fase === 'listo' }).length + ' de ' + vs.length + ' listos</small></div><div class="grupo">' +
        (vs.length ? vs.map(function(v){
          var listo = v.fase === 'listo', libre = listo && !v.embarque;
          return '<div class="rv' + (!listo ? ' impide' : '') + '" data-veh="' + v.id + '">' +
            (edita && libre ? '<button class="chk' + (sel[v.id] ? ' on' : '') + '" data-s="' + v.id + '">' + (sel[v.id] ? ico('check') : '') + '</button>' : '<span></span>') + X.sil(v) +
            '<div style="min-width:0"><b>' + esc(B.nombreVeh(v)) + ' ' + X.pc(v.color) + '</b><small>' + esc(B.etiqueta(v)) + (v.serie ? ' · ' + v.serie : '') + '</small>' +
              (!listo ? '<small style="margin-top:4px"><span class="chip">' + B.bodega(v.bodega).nombre + '</span><span class="chip">' + ico(B.fase(v.fase).ico) + B.fase(v.fase).corto + '</span>' + X.tiempo(v) + (v.problema ? '<span class="chip rojo">' + ico('lock') + esc(v.problema.detalle) + '</span>' : '') + (v.prioridad === 'alta' ? '<span class="chip rojo">' + ico('star') + 'Prioridad</span>' : '') + '</small>' : '') + '</div>' +
            '<div>' + (listo ? (v.embarque ? '<span class="chip azul">' + v.embarque + '</span>' : '<span class="chip verde">Listo</span>') : '<span class="chip rojo" title="Impide completar la ruta">Falta</span>') + '</div></div>';
        }).join('') : '<div style="padding:14px;color:var(--muted);font-size:13px">Sin vehículos para este destino.</div>') + '</div></div>';
    });
    if(!r.destinos.length) h += vacio('La ruta no tiene destinos', 'Arrastra destinos a esta ruta en la pantalla de Rutas.');
    b.innerHTML = h;
    var n = Object.keys(sel).filter(function(k){ return sel[k] }).length;
    pie.classList.toggle('hidden', !edita);
    pie.innerHTML = (i.libres.length ? '<button class="btn sec" id="rTodos">Escoger los ' + i.libres.length + ' listos</button>' : '<span style="flex:1;color:var(--muted);align-self:center">No hay vehículos listos sin embarque</span>') + '<button class="btn pri" style="flex:1" id="rEmb"' + (n ? '' : ' disabled') + '>' + ico('truck') + 'Crear embarque' + (n ? ' (' + n + ')' : '') + '</button>';
    $$('[data-s]', b).forEach(function(x){ x.onclick = function(e){ e.stopPropagation(); sel[x.dataset.s] = !sel[x.dataset.s]; X.UI.panel.refrescar() } });
    var t = $('#rTodos', pie); if(t) t.onclick = function(){ i.libres.forEach(function(v){ sel[v.id] = true }); X.UI.panel.refrescar() };
    var em = $('#rEmb', pie); if(em) em.onclick = function(){ crearEmbarque(r, Object.keys(sel).filter(function(k){ return sel[k] }), i, function(){ sel = {} }) };
    var ed = $('#rEd', b); if(ed) ed.onclick = function(){ editarRuta(r) };
    var pr = $('#rPr', b); if(pr) pr.onclick = function(){ i.faltan.forEach(function(v){ if(v.prioridad !== 'alta') B.hacer('prioridad', v, 'alta') }); X.toast('Se pidió prioridad a producción') };
    enlazarEmb(b);
  });
};
function crearEmbarque(r, ids, info, listo){
  var d = {chofer:'', transportista:'', unidad:'', salida:r.salida, flete:r.flete};
  var parcial = info.vs.length - ids.length;
  var m = X.abrirModal('Embarque · ' + r.nombre, '<div class="grupo">' +
    '<div class="campo"><label>Chofer</label><div class="ac"><input id="eCh" placeholder="Nombre del chofer" autocomplete="off"></div></div>' +
    '<div class="campo"><label>Transportista</label><div class="ac"><input id="eTr" placeholder="Propio o fletera" autocomplete="off"></div></div>' +
    '<div class="campo"><label>Vehículo de transporte</label><input id="eUn" placeholder="Ejemplo: Tráiler 22 · JX-44-120"></div>' +
    '<div class="campo"><span class="lab">Salida</span><div class="pild">' + [0, 1, 2].map(function(x){ return '<button class="pil" data-sd="' + x + '">' + ['Hoy', 'Mañana', 'Pasado mañana'][x] + '</button>' }).join('') + '<button class="pil on" data-sd="r">' + X.fecha(r.salida) + ' (tentativa)</button></div></div>' +
    '<div class="campo"><label>Costo del flete</label><input id="eFl" inputmode="numeric" value="' + r.flete + '"></div></div>' +
    '<div class="lbl">' + ids.length + ' vehículos</div><div class="grupo">' + ids.map(function(id){ var v = B.V(id); return '<div class="fila-h">' + X.sil(v) + '<div><b>' + esc(B.nombreVeh(v)) + '</b><small>' + esc(B.etiqueta(v)) + ' · ' + esc(B.destinoDe(v)) + '</small></div></div>' }).join('') + '</div>' +
    (parcial ? '<div class="aviso-b naranja">' + ico('alert') + '<span>Embarque parcial: ' + parcial + ' vehículo(s) de esta ruta se quedan pendientes.</span></div>' : ''),
    '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Programar embarque</button>');
  var choferes = [], transp = [];
  S().embarques.forEach(function(e){ if(choferes.indexOf(e.chofer) < 0) choferes.push(e.chofer); if(transp.indexOf(e.transportista) < 0) transp.push(e.transportista) });
  enlazarAC($('#eCh', m), choferes.map(function(x){ return [x, x] }), function(v){ $('#eCh', m).value = v; $('#eCh', m).blur() });
  enlazarAC($('#eTr', m), transp.map(function(x){ return [x, x] }), function(v){ $('#eTr', m).value = v; $('#eTr', m).blur() });
  $$('[data-sd]', m).forEach(function(b){ b.onclick = function(){ $$('[data-sd]', m).forEach(function(x){ x.classList.remove('on') }); b.classList.add('on');
    if(b.dataset.sd === 'r') d.salida = r.salida; else { var x = new Date(Date.now() + b.dataset.sd * B.DIA); x.setHours(Math.max(new Date().getHours() + 1, 7), 0, 0, 0); d.salida = x.getTime() } } });
  $('[data-x]', m).onclick = X.cerrarModal;
  $('[data-ok]', m).onclick = function(){
    d.chofer = $('#eCh', m).value.trim(); d.transportista = $('#eTr', m).value.trim() || 'Propio'; d.unidad = $('#eUn', m).value.trim(); d.flete = +$('#eFl', m).value || 0;
    if(!d.chofer){ X.toastError('Falta el chofer'); return }
    var e = X.hacer('crearEmbarque', r.id, ids, d);
    if(e){ X.cerrarModal(); listo(); if(X.UI.panel) X.UI.panel.refrescar(); X.toast('Embarque ' + e.id + ' programado', {t:'Nota de salida', fn:function(){ notaSalida(e) }}) }
  };
}
function tarjetaEmb(e){
  var r = B.ruta(e.ruta), vs = e.vehiculos.map(B.V), edita = rol() === 'logistica' || rol() === 'admin';
  var est = {programado:['azul', 'Programado'], embarcado:['navy', 'En camino'], entregado:['verde', 'Entregado']}[e.estado];
  return '<div class="embq-c" style="margin-bottom:12px"><h4>' + ico('truck') + e.id + ' · ' + esc(r.nombre) + '<span class="chip ' + est[0] + '" style="margin-left:auto">' + est[1] + '</span></h4>' +
    '<div class="datos" style="margin-top:10px"><div><small>Chofer</small><b>' + esc(e.chofer) + '</b></div><div><small>Transporte</small><b>' + esc(e.unidad || e.transportista) + '</b></div><div><small>' + (e.estado === 'programado' ? 'Sale' : 'Salió') + '</small><b>' + X.fecha(e.salida, true) + '</b></div>' +
    '<div><small>Vehículos</small><b>' + vs.length + '</b></div><div><small>Flete</small><b>' + X.dinero(e.flete) + '</b></div><div><small>Pago del flete</small><b>' + (e.pagado ? '<span class="chip verde">Pagado</span>' : '<span class="chip naranja">Pendiente</span>') + '</b></div>' +
    (e.entrega ? '<div><small>Entregado</small><b>' + X.fecha(e.entrega, true) + '</b></div>' : '') + '</div>' +
    '<div style="display:flex;gap:4px;margin:10px 0;flex-wrap:wrap">' + vs.map(function(v){ return '<span data-veh="' + v.id + '" style="cursor:pointer" title="' + v.id + '">' + X.sil(v).replace('class="sil-c', 'style="width:44px" class="sil-c') + '</span>' }).join('') + '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sec chico" data-nota="' + e.id + '">' + ico('printer') + 'Nota de salida</button>' +
    (edita && e.estado === 'programado' ? '<button class="btn pri chico" data-embarca="' + e.id + '">Marcar como embarcado</button><button class="btn sec chico" data-cancela="' + e.id + '">Cancelar</button>' : '') +
    (edita && e.estado === 'embarcado' ? '<button class="btn verde chico" data-entrega="' + e.id + '">Confirmar entrega</button>' : '') +
    (edita ? '<button class="btn sec chico" data-paga="' + e.id + '">' + ico('dollar') + (e.pagado ? 'Marcar flete pendiente' : 'Registrar pago del flete') + '</button>' : '') + '</div></div>';
}
function enlazarEmb(c){
  $$('[data-nota]', c).forEach(function(b){ b.onclick = function(){ notaSalida(B.E(b.dataset.nota)) } });
  $$('[data-embarca]', c).forEach(function(b){ b.onclick = function(){ var e = B.E(b.dataset.embarca); X.confirmar('¿Ya salió el embarque ' + e.id + '?', 'Sus ' + e.vehiculos.length + ' vehículos pasan a Embarcado con la hora de ahora.', 'Sí, ya salió', function(){ if(X.hacer('embarcar', e)) X.toast(e.id + ' en camino') }) } });
  $$('[data-entrega]', c).forEach(function(b){ b.onclick = function(){ var e = B.E(b.dataset.entrega); X.confirmar('¿Confirmar la entrega de ' + e.id + '?', 'Los ' + e.vehiculos.length + ' vehículos quedan como Entregados. El pago del flete se registra aparte.', 'Confirmar entrega', function(){ if(X.hacer('entregar', e)) X.toast('Entrega confirmada') }) } });
  $$('[data-paga]', c).forEach(function(b){ b.onclick = function(){ var e = B.E(b.dataset.paga); if(X.hacer('pagar', e, !e.pagado)) X.toast(e.pagado ? 'Flete pagado' : 'Flete pendiente') } });
  $$('[data-cancela]', c).forEach(function(b){ b.onclick = function(){ var e = B.E(b.dataset.cancela); X.confirmar('¿Cancelar ' + e.id + '?', 'Los vehículos regresan a Listos sin embarque.', 'Cancelar embarque', function(){ if(X.hacer('cancelarEmbarque', e)) X.toast('Embarque cancelado') }, true) } });
}
function notaSalida(e){
  var r = B.ruta(e.ruta), vs = e.vehiculos.map(B.V);
  var m = X.abrirModal('Nota de salida', '<div class="nota"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div><h2>Nota de salida ' + e.id + '</h2><div style="color:#666;margin-top:4px">Grupo BMA · ' + esc(r.nombre) + '</div></div>' +
    '<div style="text-align:right;font-size:12px;color:#555">Fecha de salida<br><b style="font-size:14px;color:#111">' + new Date(e.salida).toLocaleString('es-MX', {dateStyle:'long', timeStyle:'short'}) + '</b></div></div>' +
    '<table style="margin-top:18px"><tr><th>Chofer</th><th>Transportista</th><th>Vehículo de transporte</th><th>Flete</th></tr><tr><td>' + esc(e.chofer) + '</td><td>' + esc(e.transportista) + '</td><td>' + esc(e.unidad || '—') + '</td><td>' + X.dinero(e.flete) + ' · ' + (e.pagado ? 'Pagado' : 'Por pagar') + '</td></tr></table>' +
    '<table><tr><th>Folio</th><th>Vehículo</th><th>Color</th><th>Número de serie</th><th>Remisión</th><th>Destino</th></tr>' + vs.map(function(v){ var o = B.ordenDe(v); return '<tr><td>' + v.id + '</td><td>' + esc(B.nombreVeh(v)) + (v.especial ? ' + ' + esc(v.especial.caja) : '') + '</td><td>' + B.color(v.color).nombre + '</td><td>' + (v.serie || '—') + '</td><td>' + (o.remision || (o.tipo === 'showroom' ? 'Showroom' : '—')) + '</td><td>' + esc(B.destinoDe(v)) + '</td></tr>' }).join('') + '</table>' +
    '<div class="firmas"><div>Entrega (bodega)</div><div>Chofer</div><div>Recibe</div></div></div>',
    '<button class="btn sec" data-x>Cerrar</button><button class="btn pri" data-p>' + ico('printer') + 'Imprimir</button>');
  $('[data-x]', m).onclick = X.cerrarModal; $('[data-p]', m).onclick = function(){ window.print() };
}

/* ---------- Entregas ---------- */
Vistas.entregas = {titulo:'Entregas', dibujar:function(c){
  var es = S().embarques.slice().sort(function(a, b){ return b.salida - a.salida });
  var grupos = [['programado', 'Programados'], ['embarcado', 'En camino'], ['entregado', 'Entregados']];
  var sinPago = es.filter(function(e){ return !e.pagado }).reduce(function(s, e){ return s + e.flete }, 0);
  var h = '<div class="kpis" style="grid-template-columns:repeat(3,1fr)">' + grupos.map(function(g){ return '<div class="kpi"><small>' + g[1] + '</small><b>' + es.filter(function(e){ return e.estado === g[0] }).length + '</b></div>' }).join('') + '</div>' +
    (sinPago ? '<div class="aviso-b naranja" style="margin-top:12px">' + ico('dollar') + '<span>Fletes sin pagar: <b>' + X.dinero(sinPago) + '</b> en ' + es.filter(function(e){ return !e.pagado }).length + ' embarques.</span></div>' : '');
  grupos.forEach(function(g){
    var l = es.filter(function(e){ return e.estado === g[0] });
    h += '<div class="sec-t"><h2>' + g[1] + '</h2><small>' + l.length + '</small></div>' + (l.length ? '<div class="embq">' + l.map(tarjetaEmb).join('') + '</div>' : '<div class="card">' + vacio('Ninguno', '') + '</div>');
  });
  c.innerHTML = h; enlazarEmb(c);
}};

/* ======================================================================
   INVENTARIO: contenedores, kits, piezas y producto terminado
   ====================================================================== */
Vistas.inventario = {titulo:'Inventario', dibujar:function(c){
  // En la página de bodegas solo van Kits y Piezas (pedido del usuario, 14-dic-2026)
  var tab = mem('invTabBod', 'kits'), kt = mem('kitTab', 'disponible') === 'reservado' ? 'reservado' : 'disponible', pt = mem('pzTab', 'disponible'), at = mem('aditTab', 'disponible');
  if(['kits', 'piezas', 'veh', 'adit'].indexOf(tab) < 0) tab = 'kits';
  // Aditamentos hechos para existencia: Disponibles (ya listos) y En el taller (todavía en Herrería, Pintura o Forrado)
  var adits = conjuntos().filter(function(t){ return sinVehH(t) && t.etapa !== 'montado' });
  var aDisp = adits.filter(enInventarioH), aTaller = adits.filter(function(t){ return !enInventarioH(t) });
  var vInv = mios().filter(function(v){ return v.fase === 'inventario' });
  var ks = S().kits.filter(function(k){ return X.alcance({bodega:k.bodega}) });
  var conts = S().contenedores.filter(function(x){ return X.alcance({bodega:x.bodega}) });
  var term = mios().filter(function(v){ return v.fase === 'listo' && B.ordenDe(v).tipo !== 'venta' });
  var h = '<div style="display:flex;gap:12px;align-items:center;margin-bottom:16px;flex-wrap:wrap">' + seg([['kits', 'Kits', null, ks.filter(function(k){ return k.estado === 'disponible' }).length], ['piezas', 'Piezas'], ['veh', 'Vehículos', null, vInv.length], ['adit', 'Aditamentos', null, aDisp.length]], tab, 'it') + '</div>';
  if(tab === 'cont'){
    h += '<div class="cont-l">' + conts.map(function(ct){
      var esp = ct.esperado.reduce(function(s, l){ return s + l.n }, 0), rec = ct.recibido ? ct.recibido.reduce(function(s, l){ return s + l.n }, 0) : null;
      return '<div class="embq-c"><h4>' + ico('box') + 'Contenedor ' + ct.id + '<span class="chip ' + (ct.estado === 'por revisar' ? 'naranja' : 'verde') + '" style="margin-left:auto">' + (ct.estado === 'por revisar' ? 'Por revisar' : 'Revisado') + '</span></h4>' +
        '<small style="color:var(--muted)">' + B.bodega(ct.bodega).nombre + ' · llegó ' + X.fecha(ct.llegada, true) + '</small>' +
        '<div style="margin-top:10px">' + ct.esperado.map(function(l){ var x = B.ver(l.ver); return '<div class="fila-h" style="padding:6px 0">' + X.silVer(l.ver, l.col).replace('class="sil-c', 'style="width:46px" class="sil-c') + '<div><b style="font-size:13px">' + l.n + ' × ' + x.modelo + ' · ' + x.conf + '</b><small>' + B.color(l.col).nombre + '</small></div></div>' }).join('') + '</div>' +
        (rec != null ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><span class="chip ' + (rec === esp ? 'verde' : 'naranja') + '">Llegaron ' + rec + ' de ' + esp + '</span>' + (ct.danos.length ? '<span class="chip rojo">' + ct.danos.reduce(function(s, d){ return s + d.n }, 0) + ' piezas dañadas</span>' : '') + '</div>' : '') +
        (ct.estado === 'por revisar' && (rol() === 'bodega' || rol() === 'admin') ? '<button class="btn pri" style="margin-top:12px;width:100%" data-rev="' + ct.id + '">Revisar contenedor</button>' : '') + '</div>';
    }).join('') + '</div>';
  }
  if(tab === 'kits'){
    var sub = ks.filter(function(k){ return k.estado === kt }), nk = {};
    ['disponible', 'reservado', 'usado'].forEach(function(e){ nk[e] = ks.filter(function(k){ return k.estado === e }).length });
    h += '<div class="lst">' + menuLado([['disponible', 'Disponibles', 'box'], ['reservado', 'Reservados', 'lock']], kt, nk, 'kt') + '<div class="lst-d">';
    // Por cilindraje y los mototaxis después de los motocarros (B.VERS ya viene así); solo lo que tiene kits (pedido del usuario, 14-dic-2026)
    var fams = []; B.VERS.forEach(function(v){ if(fams.indexOf(v.fam) < 0) fams.push(v.fam) });
    fams.forEach(function(f){
      var vers = B.VERS.filter(function(v){ return v.fam === f && sub.some(function(k){ return k.version === v.id }) }), tot = sub.filter(function(k){ return B.ver(k.version).fam === f }).length;
      if(!vers.length) return;
      h += '<div class="fam">' + f + ' <small>' + tot + '</small></div><div class="kits ch">' + vers.map(function(v){
        var de = sub.filter(function(k){ return k.version === v.id }), porC = {};
        de.forEach(function(k){ porC[k.color] = (porC[k.color] || 0) + 1 });
        return '<div class="kit"' + (de.length ? '' : ' style="opacity:.5"') + '>' + X.silVer(v.id) + '<div class="kit-t"><b>' + v.conf + '</b>' +
          '<div class="cols">' + Object.keys(porC).map(function(cc){ return '<span>' + X.pc(cc) + porC[cc] + '</span>' }).join('') + '</div></div><span class="kit-n">' + de.length + '</span></div>';
      }).join('') + '</div>';
    });
    h += '</div></div>';
  }
  if(tab === 'piezas'){
    var dan = [], fal = [];
    conts.forEach(function(ct){ (ct.danos || []).forEach(function(d){ dan.push({ct:ct, d:d}) }); (ct.faltan || []).forEach(function(d){ fal.push({ct:ct, d:d}) }) });
    var suma = function(xs){ return xs.reduce(function(s, x){ return s + x.d.n }, 0) };
    h += '<div class="lst">' + menuLado([['disponible', 'Disponibles', 'box'], ['danada', 'Dañadas', 'alert'], ['faltante', 'Faltantes', 'search'], ['prestamo', 'En préstamo', 'refresh']], pt, {disponible:0, danada:suma(dan), faltante:suma(fal), prestamo:0}, 'pt') + '<div class="lst-d">';
    if(pt === 'danada') h += '<div class="grupo">' + (dan.length ? dan.map(function(x){ return '<div class="fila-h"><div><b>' + x.d.n + ' × ' + esc(x.d.pieza) + '</b><small>Contenedor ' + x.ct.id + ' · ' + B.bodega(x.ct.bodega).nombre + '</small></div><div class="der"><span class="chip ' + (x.d.reparable ? 'azul' : 'rojo') + '">' + (x.d.reparable ? 'Reparable' : 'Irreparable') + '</span></div></div>' }).join('') : vacio('Sin piezas dañadas', '')) + '</div>';
    else if(pt === 'faltante') h += '<div class="grupo">' + (fal.length ? fal.map(function(x){ return '<div class="fila-h"><div><b>' + x.d.n + ' × ' + esc(x.d.pieza) + '</b><small>No llegó en el contenedor ' + x.ct.id + '</small></div></div>' }).join('') : vacio('Sin faltantes', '')) + '</div>';
    // Disponibles y En préstamo todavía no tienen datos: falta el despiece de cada modelo
    else h += '<div class="grupo">' + vacio(pt === 'prestamo' ? 'Sin piezas en préstamo' : 'Sin piezas disponibles', '') + '</div>';
    h += '</div></div>';
  }
  if(tab === 'adit'){
    var lista2 = at === 'taller' ? aTaller : aDisp, grupos = {}, orden = [];
    // Uno por aditamento igual, con cuántos hay (y en qué paso van, en el taller)
    lista2.forEach(function(t){ var k = t.nombre + (at === 'taller' ? '|' + t.etapa : ''); if(!grupos[k]){ grupos[k] = []; orden.push(k) } grupos[k].push(t) });
    h += '<div class="lst">' + menuLado([['disponible', 'Disponibles', 'box'], ['taller', 'En el taller', 'anvil']], at, {disponible:aDisp.length, taller:aTaller.length}, 'at') + '<div class="lst-d">' +
      (orden.length ? '<div class="kits ch">' + orden.map(function(k){
        var g = grupos[k], t = g[0], paso = t.etapa === 'porhacer' ? [0, 'Por hacer'] : PASOS_H.filter(function(p){ return p[0] === t.etapa })[0];
        return '<div class="kit">' + icoAdit(t.nombre) + '<div class="kit-t"><b>' + esc(t.nombre) + '</b>' + (at === 'taller' && paso ? '<small style="color:var(--muted)">En ' + paso[1] + '</small>' : '') + '</div><span class="kit-n">' + g.length + '</span></div>';
      }).join('') + '</div>' : '<div class="grupo">' + vacio(at === 'taller' ? 'Nada en el taller' : 'Sin aditamentos disponibles', '') + '</div>') + '</div></div>';
  }
  if(tab === 'term') h += lista(term);
  // Vehículos de showroom o existencia que ya pasaron la revisión final (Mandar a inventario)
  if(tab === 'veh') h += vInv.length ? lista(vInv) : '<div class="grupo">' + vacio('Sin vehículos en inventario', '') + '</div>';
  c.innerHTML = h;
  $$('[data-it]', c).forEach(function(b){ b.onclick = function(){ recordar('invTabBod', b.dataset.it); X.pintar() } });
  $$('[data-kt]', c).forEach(function(b){ b.onclick = function(){ recordar('kitTab', b.dataset.kt); X.pintar() } });
  $$('[data-pt]', c).forEach(function(b){ b.onclick = function(){ recordar('pzTab', b.dataset.pt); X.pintar() } });
  $$('[data-at]', c).forEach(function(b){ b.onclick = function(){ recordar('aditTab', b.dataset.at); X.pintar() } });
  $$('[data-rev]', c).forEach(function(b){ b.onclick = function(){ revisarCont(S().contenedores.filter(function(x){ return x.id === b.dataset.rev })[0]) } });
}};
function revisarCont(ct){
  var rec = ct.esperado.map(function(l){ return {ver:l.ver, col:l.col, n:null, esp:l.n} }), danos = [];
  var m = X.abrirModal('Revisar contenedor ' + ct.id, '', '', {sinFoco:true});
  function dib(){
    var faltan = rec.filter(function(l){ return l.n == null }).length;
    $('.modal-b', m).innerHTML = '<div class="lbl">Cuenta lo que llegó<span style="margin-left:auto"><button class="btn sec chico" id="todo">' + ico('check') + 'Todo coincide</button></span></div><div class="grupo">' + rec.map(function(l, i){
      var x = B.ver(l.ver);
      return '<div class="fila-h">' + X.silVer(l.ver, l.col) + '<div><b>' + x.modelo + ' · ' + x.conf + '</b><small>' + B.color(l.col).nombre + ' · la hoja dice ' + l.esp + '</small></div><div class="der">' +
        '<span class="stepper"><button data-d="' + i + '">−</button><input data-c="' + i + '" value="' + (l.n == null ? '' : l.n) + '" placeholder="?" inputmode="numeric"><button data-u="' + i + '">+</button></span>' +
        (l.n == null ? '<button class="btn sec chico" data-co="' + i + '">Coincide</button>' : l.n === l.esp ? '<span class="chip verde">' + ico('check') + '</span>' : '<span class="chip naranja">' + (l.n < l.esp ? 'Faltan ' + (l.esp - l.n) : 'Sobran ' + (l.n - l.esp)) + '</span>') + '</div></div>';
    }).join('') + '</div>' +
    '<div class="lbl">Piezas dañadas<span style="margin-left:auto"><button class="btn sec chico" id="addD">' + ico('plus') + 'Agregar</button></span></div><div class="grupo">' + (danos.length ? danos.map(function(d, i){
      return '<div class="campo"><input data-dp="' + i + '" value="' + esc(d.pieza) + '" placeholder="Qué pieza"><span class="stepper"><button data-dd="' + i + '">−</button><input value="' + d.n + '" readonly><button data-du="' + i + '">+</button></span><button class="pil' + (d.reparable ? ' on' : '') + '" data-dr="' + i + '">' + (d.reparable ? 'Reparable' : 'Irreparable') + '</button><button class="icb" data-dq="' + i + '">' + ico('x') + '</button></div>';
    }).join('') : '<div style="padding:14px;color:var(--muted);font-size:13px">Sin piezas dañadas</div>') + '</div>';
    if(!$('.modal-p', m)) m.insertAdjacentHTML('beforeend', '<div class="modal-p"><span class="izq" id="cInfo" style="color:var(--muted);font-size:13px"></span><button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Confirmar recepción</button></div>');
    $('#cInfo', m).textContent = faltan ? 'Falta contar ' + faltan + ' renglón(es)' : rec.reduce(function(s, l){ return s + l.n }, 0) + ' kits entran al inventario';
    $('[data-ok]', m).disabled = !!faltan;
  }
  m.onclick = function(e){
    var t = e.target.closest('button'); if(!t) return; var d = t.dataset;
    if(t.id === 'todo') rec.forEach(function(l){ l.n = l.esp });
    if(d.co) rec[+d.co].n = rec[+d.co].esp;
    if(d.d) rec[+d.d].n = Math.max(0, (rec[+d.d].n || 0) - 1);
    if(d.u) rec[+d.u].n = (rec[+d.u].n || 0) + 1;
    if(t.id === 'addD') danos.push({pieza:'', n:1, reparable:true});
    if(d.dd) danos[+d.dd].n = Math.max(1, danos[+d.dd].n - 1);
    if(d.du) danos[+d.du].n++;
    if(d.dr) danos[+d.dr].reparable = !danos[+d.dr].reparable;
    if(d.dq) danos.splice(+d.dq, 1);
    if(d.x !== undefined){ X.cerrarModal(); return }
    if(d.ok !== undefined){
      if(danos.some(function(x){ return !x.pieza.trim() })){ X.toastError('Escribe qué pieza viene dañada'); return }
      var faltan = rec.filter(function(l){ return l.n < l.esp }).map(function(l){ return {pieza:'Kit ' + B.ver(l.ver).modelo + ' ' + B.ver(l.ver).conf + ' ' + B.color(l.col).nombre, n:l.esp - l.n} });
      if(X.hacer('recibirContenedor', ct, rec.map(function(l){ return {ver:l.ver, col:l.col, n:l.n} }), danos, faltan)){ X.cerrarModal(); X.toast('Contenedor ' + ct.id + ' revisado') }
      return;
    }
    dib();
  };
  m.oninput = function(e){
    var i = e.target.dataset; if(i.c){ rec[+i.c].n = e.target.value === '' ? null : Math.max(0, parseInt(e.target.value, 10) || 0) } if(i.dp) danos[+i.dp].pieza = e.target.value;
  };
  m.onchange = function(e){ if(e.target.dataset.c) dib() };
  dib();
}

/* ======================================================================
   PROBLEMAS, SHOWROOMS Y BITÁCORA
   ====================================================================== */
Vistas.problemas = {titulo:'Problemas', dibujar:function(c){
  var vs = mios(), res = vs.filter(function(v){ return (v.problemasViejos || []).some(function(p){ return p.resuelto && Date.now() - p.resuelto < 3 * B.DIA }) });
  c.innerHTML = problemas(vs) + (res.length ? '<div class="sec-t"><h2>Resueltos en los últimos días</h2><small>' + res.length + '</small></div><div class="grupo">' + res.map(function(v){
    var p = v.problemasViejos[v.problemasViejos.length - 1];
    return '<div class="fila-h" data-veh="' + v.id + '" style="cursor:pointer">' + X.sil(v) + '<div><b>' + esc(p.detalle) + '</b><small>' + esc(B.corto(v)) + ' · ' + esc(p.solucion) + ' · ' + X.fecha(p.resuelto, true) + '</small></div><div class="der"><span class="chip verde">Resuelto</span></div></div>';
  }).join('') + '</div>' : '');
  enlazarProblemas(c);
}};
Vistas.showrooms = {titulo:'Showrooms', dibujar:function(c){
  var ids = Object.keys(S().showroom);
  var h = '<div style="display:flex;flex-direction:column;gap:14px">' + ids.map(function(sid){
    var sr = S().showroom[sid], s = B.suc(sid);
    var sol = S().vehiculos.filter(function(v){ var o = B.ordenDe(v); return o.tipo === 'showroom' && o.sucursal === sid && v.fase !== 'entregado' });
    var vers = Object.keys(sr.req); Object.keys(sr.tiene).concat(sol.map(function(v){ return v.version })).forEach(function(x){ if(vers.indexOf(x) < 0) vers.push(x) });
    var alertas = 0;
    var filas = vers.map(function(vid){
      var req = sr.req[vid] || 0, tiene = sr.tiene[vid] || 0, s1 = sol.filter(function(v){ return v.version === vid });
      var prod = s1.filter(function(v){ return B.enProduccion(v) || v.fase === 'plan' || v.fase === 'orden' }).length, list = s1.filter(function(v){ return v.fase === 'listo' || v.fase === 'embarcado' }).length;
      var disp = S().vehiculos.filter(function(v){ return v.version === vid && v.fase === 'listo' && B.ordenDe(v).tipo === 'existencia' });
      var exceso = tiene + s1.length - req, falta = req - tiene - s1.length, nota = '';
      if(exceso > 0 && s1.length){ alertas++; nota = '<span class="chip rojo">' + (tiene >= req ? 'Pidió de más: ya tiene ' + tiene : 'Excede por ' + exceso) + '</span>' }
      else if(falta > 0) nota = '<span class="chip naranja">Le faltan ' + falta + '</span>';
      var sinEmpezar = s1.filter(function(v){ return v.fase === 'orden' || v.fase === 'plan' });
      if((falta > 0 || sinEmpezar.length) && disp.length) nota += ' <button class="btn sec chico" data-usar="' + disp[0].id + '" data-suc="' + sid + '" data-cancel="' + (sinEmpezar[0] ? sinEmpezar[0].id : '') + '">Usar unidad terminada (' + disp.length + ')</button>';
      var x = B.ver(vid);
      return '<div class="sr-r">' + X.silVer(vid) + '<div><b style="font-size:13.5px">' + x.modelo + ' · ' + x.conf + '</b><div style="margin-top:3px;display:flex;gap:6px;flex-wrap:wrap">' + nota + '</div></div>' +
        [req, tiene, s1.length, prod, list, disp.length].map(function(n, i){ return '<div class="c"><b' + (i === 2 && exceso > 0 && s1.length ? ' style="color:var(--red-t)"' : '') + '>' + n + '</b></div>' }).join('') + '</div>';
    }).join('');
    return '<div class="sr"><div class="sr-h">' + ico('store') + '<b>' + s.nombre + '</b>' + (alertas ? '<span class="chip rojo" style="margin-left:auto">' + alertas + ' solicitud(es) de más</span>' : '<span class="chip verde" style="margin-left:auto">Va bien</span>') + '</div>' +
      '<div class="sr-cab"><span></span><span>Modelo</span><span>Requeridos</span><span>En sucursal</span><span>Solicitados</span><span>En producción</span><span>Listos</span><span>En bodega</span></div>' + filas + '</div>';
  }).join('') + '</div>';
  c.innerHTML = h;
  $$('[data-usar]', c).forEach(function(b){ b.onclick = function(){
    var v = B.V(b.dataset.usar), sid = b.dataset.suc, can = b.dataset.cancel && B.V(b.dataset.cancel);
    X.confirmar('¿Mandar una unidad terminada?', v.id + ' (' + B.nombreVeh(v) + ', ' + B.color(v.color).nombre + ') pasa de existencia al showroom de ' + B.suc(sid).nombre + (can ? '. La orden ' + can.id + ' que no ha empezado se puede quitar después.' : '.'), 'Asignar', function(){ if(X.hacer('asignarExistencia', v, sid)) X.toast(v.id + ' va al showroom de ' + B.suc(sid).nombre) });
  } });
}};
var bitQ = '';
Vistas.bitacora = {titulo:'Bitácora', dibujar:function(c){
  var l = S().bitacora.filter(function(x){ return !bitQ || X.norm(x.quien + ' ' + x.accion + ' ' + x.detalle).indexOf(X.norm(bitQ)) >= 0 });
  c.innerHTML = '<div class="filtros"><div class="busca" style="width:320px">' + ico('search') + '<input id="bq" placeholder="Buscar en la bitácora" value="' + esc(bitQ) + '"></div><small style="color:var(--muted)">' + l.length + ' movimientos · los cambios no se borran</small></div>' +
    '<div class="lista">' + l.slice(0, 200).map(function(x){ return '<div class="bita"><small>' + X.fecha(x.ts, true) + '</small><b style="font-weight:600">' + esc(x.quien) + '</b><span><b style="font-weight:600">' + esc(x.accion) + '</b> · ' + esc(x.detalle) +
      (x.antes != null ? '<br><span class="ant">' + esc(x.antes) + '</span> → <b style="font-weight:600">' + esc(x.despues) + '</b>' : '') + '</span></div>' }).join('') + '</div>';
  var q = $('#bq', c); q.oninput = function(){ bitQ = q.value; clearTimeout(q._t); q._t = setTimeout(function(){ X.pintar(); var n = $('#bq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length) }, 250) };
}};

window.addEventListener('resize', function(){ var c = document.getElementById('mpBod'); if(c && window.MapaLista) MapaLista.medir(c) });

/* ---------- Herrería (14-dic-2026, pedido del usuario) ----------
   Un conjunto de aditamentos por renglón (caja, toldo y nota), con su paso y para qué es:
   Venta (se crea solo al guardar la orden), Showroom, Existencia o "Se vende solo". */
var PASOS_H = [['herreria', 'Herrería', 'anvil'], ['pintura', 'Pintura', 'brush'], ['forrado', 'Forrado', 'scissors'], ['listo', 'Listos para montar', 'package']];
var BOD_H = {bodega1:'b1', bodega2:'b2'};
function conjuntos(){
  var crudo = (window.Datos && Datos.crudo.taller) || [], b = X.bodegaUsuario(), porUnidad = {};
  B.S.vehiculos.forEach(function(v){ if(v.unidad) porUnidad[v.unidad] = v });
  return crudo.filter(function(t){ return !b || BOD_H[t.bodega] === b }).map(function(t){
    var vt = t.venta || {}, veh = t.unidad_id ? porUnidad[t.unidad_id] : null;
    var para = t.sola ? 'sola' : !t.venta ? 'existencia' : vt.tipo === 'cliente' ? 'venta' : vt.tipo === 'showroom' ? 'showroom' : 'existencia';
    return {id:'T-' + t.id, real:t.id, etapa:t.etapa === 'montado' ? 'montado' : t.etapa, para:para, veh:veh,
      nombre:Datos.aditamentos(t.aditamentos, t.sola ? null : t.nota) || (t.sola ? t.nota : '') || 'Aditamento',
      nota:t.sola ? '' : (t.nota || ''), modelo:t.modelo_id, venta:vt,
      llegada:Date.parse(vt.fecha || t.creado) || 0, desde:Date.parse(t.etapa_desde || t.creado) || Date.now(), creado:Date.parse(t.creado) || null, hist:t.hist || [], planDia:t.planDia || null};
  });
}
// Lo hecho para existencia, ya listo, es inventario: sale de Herrería y va a Inventario › Aditamentos (pedido del usuario, 14-dic-2026)
function sinVehH(t){ return !t.veh && (t.para === 'existencia' || t.para === 'showroom') }
// Desde el 15-dic-2026 pasa con el botón Mandar a inventario (etapa 'inventario')
function enInventarioH(t){ return t.etapa === 'inventario' }
function deTaller(){ return conjuntos().filter(function(t){ return !enInventarioH(t) }) }
Vistas.herreriaCuenta = function(){ return deTaller().filter(function(t){ return t.etapa !== 'montado' }).length };
function pasosH(t){
  var i = t.etapa === 'montado' ? 4 : PASOS_H.map(function(p){ return p[0] }).indexOf(t.etapa), h = '';
  PASOS_H.forEach(function(p, k){
    if(k) h += '<span class="l' + (k <= i ? ' ok' : '') + '"></span>';
    h += '<span class="p ' + (k < i ? 'ok' : k === i ? 'act' : '') + '" title="' + p[1] + '">' + ico(k < i ? 'check' : p[2]) + '</span>';
  });
  return '<span class="prog">' + h + '</span>';
}
function remH(t){
  if(t.para === 'venta' || t.para === 'sola'){
    var o = t.veh ? B.ordenDe(t.veh) : null, num = t.venta.remision || '', abajo = t.venta.sucursal || (o && o.vendedor) || '';
    if(t.venta.partes > 1) abajo = [t.venta.parte + ' de ' + t.venta.partes, abajo].filter(Boolean).join(' · ');
    var largo = String(num).length;
    return '<div class="rm grande' + (largo >= 7 ? ' l7' : largo === 6 ? ' l6' : '') + '"><b>' + esc(num) + '</b>' + (abajo ? '<small>' + esc(abajo) + '</small>' : '') + '</div>';
  }
  return '<div class="rm otro"><b>Para stock</b></div>';
}
/* Íconos de los aditamentos (14-dic-2026, pedido del usuario: en Herrería no va el dibujo del vehículo).
   Todos con la misma perspectiva: el frente de lado y la profundidad hacia arriba a la derecha (DX, DY),
   contorno negro y caras claras, sin detalles de más. */
// Se ve el costado derecho de frente y un poco de la parte de atrás, a la izquierda (pedido del usuario, 14-dic-2026)
var DX = -13, DY = -7, LIN = '#1E1F24', FR = '#FFFFFF', LADO = '#E4E8EF', TECHO = '#F3F5F8', HUECO = '#C3CAD6', AGUA = '#CFE3F5';
var NS = ' vector-effect="non-scaling-stroke"';
function pol(pts, fill){ return '<polygon points="' + pts.map(function(q){ return q.join(',') }).join(' ') + '" fill="' + fill + '"/>' }
function lin(a, b){ return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>' }
function rect(x, y, w, h, fill, extra){ return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + (fill || 'none') + '"' + (extra || '') + '/>' }
// Dibujar sobre la parte de atrás: u va de 0 (orilla de enfrente) a 10 (orilla del fondo), v hacia abajo
function atras(x, y, cont){ return '<g transform="matrix(' + (DX / 10) + ' ' + (DY / 10) + ' 0 1 ' + x + ' ' + y + ')">' + cont.replace(/\/>/g, NS + '/>') + '</g>' }
function cajaAd(x, y, w, h){
  return pol([[x, y], [x + DX, y + DY], [x + w + DX, y + DY], [x + w, y]], TECHO) +
    pol([[x, y], [x + DX, y + DY], [x + DX, y + h + DY], [x, y + h]], LADO) + rect(x, y, w, h, FR);
}
// Defensa con sus dos calaveras atrás
function defensa(x, y, w, h){
  return lin([x, y + h - 4], [x + w, y + h - 4]) + atras(x, y, lin([0, h - 4], [10, h - 4]) + rect(1.5, h - 3, 2.5, 1.6, FR) + rect(6, h - 3, 2.5, 1.6, FR));
}
var DIB_ADIT = {
  // Caja seca: lisa, con sus calaveras y una raya a la mitad de atrás (dos puertas) (14-dic-2026)
  seca: function(){ var x = 26, y = 17, w = 44, h = 25;
    return cajaAd(x, y, w, h) + defensa(x, y, w, h) + atras(x, y, lin([5, 1.5], [5, h - 6])) },
  // Caja venta: el costado derecho abierto, se ve lo de adentro, y la tapa levantada (14-dic-2026)
  venta: function(){ var x = 26, y = 14, w = 44, h = 28, s = '';
    s += rect(x + DX, y + DY, w, h, '#C9D0DB');
    s += pol([[x, y + h], [x + DX, y + h + DY], [x + w + DX, y + h + DY], [x + w, y + h]], '#B4BCC9');
    s += pol([[x, y], [x + DX, y + DY], [x + DX, y + h + DY], [x, y + h]], LADO);
    s += pol([[x + w, y], [x + w + DX, y + DY], [x + w + DX, y + h + DY], [x + w, y + h]], '#DDE3EC');
    s += pol([[x, y], [x + DX, y + DY], [x + w + DX, y + DY], [x + w, y]], TECHO);
    s += rect(x, y + h - 4, w, 4, FR) + rect(x - .8, y, 2.2, h, FR) + rect(x + w - 1.4, y, 2.2, h, FR);
    s += atras(x, y, rect(1.5, h - 3, 2.5, 1.6, FR) + rect(6, h - 3, 2.5, 1.6, FR));
    s += lin([x + 3, y + 9], [x + 8, y - 6]) + lin([x + w - 3, y + 9], [x + w + 2, y - 6]);
    s += pol([[x, y], [x + w, y], [x + w + 6, y - 9], [x + 6, y - 9]], FR);
    return s },
  foodtruck: function(){ var x = 22, y = 14, w = 44, h = 28, c = y + h - 11;
    return cajaAd(x, y, w, h) + rect(x + 3, y + 3, w - 6, c - y - 3, HUECO) + defensa(x, y, w, h) +
      atras(x, y, [3, 8, 13, 18].map(function(v){ return '<circle cx="8" cy="' + v + '" r=".7" fill="' + LIN + '" stroke="none"/>' }).join('')) +
      lin([x + 3, y + 7], [x + 10, y - 3.5]) + lin([x + w - 3, y + 7], [x + w + 4, y - 3.5]) +
      pol([[x - 2, y], [x + w + 2, y], [x + w + 10, y - 5], [x + 6, y - 5]], FR) },
  // Garrafonero: una jaula alta sobre la caja; atrás lisa y adelante con barrotes, un hueco por garrafón (14-dic-2026)
  // Garrafonero: caja con ventana al frente y tres huecos, uno por garrafón (14-dic-2026)
  garrafonero: function(){ var x = 26, y = 15, w = 44, h = 25, s = '';
    s += rect(x + 2, y + h, 3, 3, FR) + rect(x + w - 5, y + h, 3, 3, FR);
    s += cajaAd(x, y, w, h) + rect(x + 3, y + 3, w - 6, h - 8, '#E6EEF7');
    s += atras(x, y, rect(1.5, h - 4, 2.5, 1.6, FR) + rect(6, h - 4, 2.5, 1.6, FR));
    var a = (w - 6) / 3;
    [0, 1, 2].forEach(function(k){ var gx = x + 3 + a * k + a / 2, gb = y + h - 5.5;
      s += '<path d="M' + (gx - 5) + ' ' + gb + ' v-8.5 q0 -3.5 3.5 -4 v-2.5 h3 v2.5 q3.5 .5 3.5 4 v8.5 z" fill="' + AGUA + '" stroke-width="1.2"/>' +
        lin([gx - 5, gb - 5], [gx + 5, gb - 5]);
      if(k) s += lin([x + 3 + a * k, y + 3], [x + 3 + a * k, y + h - 5]) });
    return s },
  // Cabina suelta: como la imagen que mandó el usuario (14-dic-2026); costado con ventana, asiento y espejo
  cabina: function(){
    return '<path d="M 21.3 11.2 L 34.3 3.9 L 33.1 46.0 L 21.3 38.5 Z" fill="' + LADO + '"/>' +
      '<path d="M 33.1 46.0 L 32.8 9.4 Q 33.7 5.7 35.3 3.7 L 52.3 3.7 Q 55.7 3.7 56.6 7.5 L 62.2 20.6 L 62.2 28.6 L 63.8 28.6 L 63.8 34.2 Q 58.5 34.8 57.0 39.8 L 56.0 46.0 Z" fill="' + FR + '"/>' +
      '<path d="M 36.2 39.1 V 11.6 Q 36.2 9.7 38.0 9.7 H 52.6 Q 53.9 9.7 54.8 11.2 L 60.1 24.9 L 54.8 24.9 Q 52.6 24.9 52.3 26.8 L 50.8 37.9 Q 50.5 39.1 49.2 39.1 Z" fill="' + FR + '" stroke="none"/>' +
      '<path d="M 36.2 39.1 V 11.6 Q 36.2 9.7 38.0 9.7 H 49.2 L 56.3 24.9 H 54.8 Q 52.6 24.9 52.3 26.8 L 50.8 37.9 Q 50.5 39.1 49.2 39.1 Z" fill="' + '#D8DFE9' + '" stroke="none"/>' +
      '<path d="M 36.2 39.1 V 27.7 H 43.9 Q 45.5 27.7 45.5 29.2 V 39.1 Z" fill="' + FR + '" stroke="none"/>' +
      '<path d="M 36.2 27.7 H 43.9 Q 45.5 27.7 45.5 29.2 V 39.1" fill="none"/>' +
      '<path d="M 49.2 9.7 L 56.3 24.9" fill="none"/>' +
      '<path d="M 36.2 39.1 V 11.6 Q 36.2 9.7 38.0 9.7 H 52.6 Q 53.9 9.7 54.8 11.2 L 60.1 24.9 L 54.8 24.9 Q 52.6 24.9 52.3 26.8 L 50.8 37.9 Q 50.5 39.1 49.2 39.1 Z" fill="none"/>' +
      lin([21.6, 13.2], [32.7, 9.1]) +
      '<path d="M 52.6 45.0 Q 54.5 33.6 58.5 31.8 Q 61.6 30.8 63.8 30.8" fill="none"/>' +
      '<rect x="62.2" y="19.8" width="5.9" height="9.0" rx="1.5" fill="' + FR + '"/>' },
  toldo: function(){ var x = 24, y = 16, w = 46, h = 28, s = '';
    function pata(px, y1, y2){ return rect(px - 1.3, y1, 2.6, y2 - y1, FR) }
    s += pata(x + 3 + DX, y + DY + 3, y + h + DY) + pata(x + w - 3 + DX, y + DY + 3, y + h + DY);
    s += lin([x + w - 3 + DX, y + DY + 9], [x + w - 9 + DX, y + DY + 3]);
    s += pol([[x - 3, y], [x - 3 + DX, y + DY], [x + w + 3 + DX, y + DY], [x + w + 3, y]], TECHO) +
      pol([[x - 3, y], [x - 3 + DX, y + DY], [x - 3 + DX, y + DY + 3], [x - 3, y + 3]], LADO) + rect(x - 3, y, w + 6, 3, FR);
    s += pata(x + 3, y + 3, y + h) + pata(x + w - 3, y + 3, y + h);
    s += lin([x + 4.3, y + 10], [x + 10, y + 3]) + lin([x + w - 4.3, y + 10], [x + w - 10, y + 3]);
    return s },
  pipa: function(){ var x = 27, y = 14, w = 42, h = 24, r = h / 2;
    return '<path d="M' + x + ' ' + y + ' H' + (x + w) + ' A6 ' + r + ' 0 0 1 ' + (x + w) + ' ' + (y + h) + ' H' + x + ' Z" fill="' + FR + '"/>' +
      '<ellipse cx="' + x + '" cy="' + (y + r) + '" rx="6" ry="' + r + '" fill="' + LADO + '"/>' +
      rect(x + 18, y - 4, 8, 4, TECHO) +
      pol([[x + 6, y + h], [x + 12, y + h], [x + 14, y + h + 5], [x + 4, y + h + 5]], LADO) + pol([[x + w - 12, y + h], [x + w - 6, y + h], [x + w - 4, y + h + 5], [x + w - 14, y + h + 5]], LADO) }
};
function tipoAdit(nombre){
  var n = X.norm ? X.norm(nombre) : String(nombre).toLowerCase();
  return /food/.test(n) ? 'foodtruck' : /venta/.test(n) ? 'venta' : /seca/.test(n) ? 'seca' : /garraf/.test(n) ? 'garrafonero' :
    /pipa/.test(n) ? 'pipa' : /toldo|cachucha/.test(n) ? 'toldo' : /cabina/.test(n) ? 'cabina' : null;
}
function icoAdit(nombre){
  var k = tipoAdit(nombre);
  if(!k) return '<span class="sil-c hr-caja">' + ico('box') + '</span>';
  return '<span class="sil-c hr-adit" title="' + esc(nombre) + '"><svg viewBox="0 0 80 50" fill="none" stroke="' + LIN + '" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' + DIB_ADIT[k]() + '</svg></span>';
}
Vistas.icoAdit = icoAdit;
// Herrería: cada paso pide confirmar, con la ficha del aditamento (pedido del usuario, 14-dic-2026)
var SIG_H = {porhacer:'Herrería', herreria:'Pintura', pintura:'Forrado', forrado:'Listo para montar'};
Vistas.confirmarTaller = function(id){
  var t = conjuntos().filter(function(c){ return c.id === id || String(c.real) === String(id).replace(/^T-/, '') })[0]; if(!t) return;
  var aInv = t.etapa === 'listo' && sinVehH(t), a = aInv ? 'Inventario' : t.etapa === 'listo' ? 'Entregado' : SIG_H[t.etapa], e = ETQ_H[t.para], x = t.veh ? B.ver(t.veh.version) : null;
  var rem = t.venta && t.venta.remision ? 'Rem. ' + t.venta.remision + (t.venta.sucursal ? ' - ' + t.venta.sucursal : '') : e[1];
  var ficha = '<div class="cf-veh">' + icoAdit(t.nombre) + '<div class="cf-d"><b>' + esc(rem) + '</b><span>' + esc(t.nombre) + '</span>' +
    '<small><span class="chip ' + e[0] + '">' + e[1] + '</span></small>' +
    (x ? '<small>' + X.pc(t.veh.color) + esc(x.modelo + ' · ' + B.color(t.veh.color).nombre) + '</small>' : '') + '</div></div>';
  var tit = aInv ? '¿Mandar a inventario?' : t.etapa === 'listo' ? '¿Entregar?' : t.etapa === 'porhacer' ? '¿Pasar a Herrería?' : '¿Terminó ' + PASOS_H.filter(function(p){ return p[0] === t.etapa })[0][1].toLowerCase() + '?';
  var m = X.abrirModal(tit, ficha + '<p class="cf-p">' + (t.etapa === 'listo' && !aInv ? 'Se marca como <b>entregado</b>.' : 'Pasa a <b>' + esc(a) + '</b>.') + '</p>',
    '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>' + (aInv ? 'Sí, mandar a inventario' : t.etapa === 'listo' ? 'Sí, entregar' : 'Sí, pasar a ' + esc(a)) + '</button>', {chico:true});
  $('[data-x]', m).onclick = X.cerrarModal;
  $('[data-ok]', m).onclick = function(){ X.cerrarModal(); if(Pruebas.taller(t.id)){ X.toast(t.etapa === 'listo' && !aInv ? 'Entregado' : 'Pasa a ' + a); if(X.UI.panel && X.UI.panel.id === t.id) X.UI.panel.refrescar() } };
};
// Ficha del aditamento (pedido del usuario, 14-dic-2026): al picar un aditamento de Herrería se abre la suya, no la del vehículo
var PASOS_FA = [['porhacer', 'Por hacer', 'inbox']].concat(PASOS_H);
Vistas.fichaAdit = function(id){
  var buscar = function(){ return conjuntos().filter(function(c){ return c.id === id })[0] };
  if(!buscar()) return;
  var p = X.abrirPanel(function(){ var t = buscar(); return t ? t.nombre : 'Aditamento' }, function(b, pie){
    var t = buscar(); if(!t){ X.cerrarPanel(); return }
    var e = ETQ_H[t.para], vt = t.venta || {}, x = t.veh ? B.ver(t.veh.version) : null, o = t.veh ? B.ordenDe(t.veh) : null;
    var fin = t.para === 'sola' ? 'Entregado' : sinVehH(t) ? 'En inventario' : 'Montado';
    var i = t.etapa === 'montado' || t.etapa === 'inventario' ? PASOS_FA.length : PASOS_FA.map(function(q){ return q[0] }).indexOf(t.etapa);
    var dato = function(a, v){ return '<div><small>' + a + '</small><b>' + v + '</b></div>' };
    var entro = function(et){ var hs = t.hist.filter(function(x){ return x.etapa === et }); return hs.length ? hs[hs.length - 1].ts : et === 'porhacer' ? t.creado : null };
    var nomEt = function(et){ var q = PASOS_FA.concat([['montado', fin], ['inventario', fin]]).filter(function(z){ return z[0] === et })[0]; return q ? q[1] : et };
    var h = '<div class="exp-top"><div class="fa-dib">' + icoAdit(t.nombre) + '</div>' +
      '<h2>' + esc(t.nombre) + '</h2>' + (t.nota ? '<div class="sub">' + esc(t.nota) + '</div>' : '') +
      '<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap"><span class="chip ' + e[0] + '">' + e[1] + '</span>' +
        '<span class="chip">' + (t.etapa === 'montado' ? ico('check') + fin : ico((PASOS_FA[i] || [])[2] || 'box') + esc((PASOS_FA[i] || [])[1] || '')) + '</span></div>' +
      '<div class="datos">' +
        (vt.remision ? dato('Remisión', esc(vt.remision + (vt.sucursal ? ' - ' + vt.sucursal : ''))) : dato('Para', e[1])) +
        (vt.partes > 1 ? dato('Parte', vt.parte + ' de ' + vt.partes) : '') +
        (vt.vendedor || (o && o.vendedor) ? dato('Vendedor', esc(vt.vendedor || o.vendedor)) : '') +
        (vt.destino ? dato('Destino', esc(vt.destino)) : '') +
        dato('En este paso desde', X.fecha(t.desde, true)) +
      '</div></div>';
    // Su vehículo (si tiene): se puede abrir su ficha
    if(t.veh) h += '<div class="linea-t"><h4>' + ico('truck') + 'Su vehículo</h4><div class="fa-veh" data-faveh="' + t.veh.id + '">' + X.sil(t.veh) +
      '<div style="min-width:0"><b>' + X.pc(t.veh.color) + esc(x.modelo) + ' <span style="font-weight:500;color:var(--muted)">' + esc(x.conf) + '</span></b>' +
      '<small>' + esc(B.color(t.veh.color).nombre) + ' · ' + dondeVeh(t) + '</small>' +
      (t.veh.serie || t.veh.motor ? '<small>' + [t.veh.serie && 'Serie ' + esc(t.veh.serie), t.veh.motor && 'Motor ' + esc(t.veh.motor)].filter(Boolean).join(' · ') + '</small>' : '') + '</div><span class="fa-ir">Ver ficha ' + ico('chevR') + '</span></div></div>';
    // Sus pasos
    h += '<div class="linea-t"><h4>' + ico('anvil') + 'Pasos en Herrería</h4><div class="tl">' + PASOS_FA.concat([['montado', fin, 'check']]).map(function(q, k){
      var cl = k < i ? 'ok' : k === i ? 'act' : '';
      return '<div class="tl-p ' + cl + '"><span class="p">' + ico(k < i ? 'check' : q[2]) + '</span><div><b>' + esc(q[1]) + '</b><small>' +
        (k === i ? 'Desde ' + X.fecha(t.desde, true) : k < i ? (entro(q[0]) ? X.fecha(entro(q[0]), true) : 'Hecho') : 'Pendiente') + '</small></div></div>';
    }).join('') + '</div></div>';
    // Historial: cada vez que avanzó o regresó, con la hora y quién (lo más reciente arriba)
    var hs = t.hist.slice().reverse().map(function(x){ return '<div><small>' + X.fecha(x.ts, true) + '</small><span><b style="font-weight:600">' +
      esc((x.regresa ? 'Regresó a ' : x.etapa === 'montado' ? '' : 'Pasó a ') + (x.etapa === 'montado' ? fin : nomEt(x.etapa))) + '</b>' + (x.regresa ? ' · desde ' + esc(nomEt(x.de)) : '') + (x.quien ? '<br><small>' + esc(x.quien) + '</small>' : '') + '</span></div>' });
    if(t.creado) hs.push('<div><small>' + X.fecha(t.creado, true) + '</small><span><b style="font-weight:600">Entró a Por hacer</b><br><small>Al guardar el pedido</small></span></div>');
    h += '<div class="linea-t"><h4>' + ico('history') + 'Historial</h4><div class="hist">' + hs.join('') + '</div></div>';
    b.innerHTML = h;
    var fv = $('[data-faveh]', b); if(fv) fv.onclick = function(){ X.abrirVeh(fv.dataset.faveh) };
    // Pie: el botón de su paso
    var txt = t.etapa === 'montado' ? '' : t.etapa === 'inventario' ? '' : t.etapa === 'listo' ? (t.para === 'sola' ? 'Entregar' : sinVehH(t) ? 'Mandar a inventario' : '') : t.etapa === 'porhacer' ? 'Pasar a herrería' : '✓ Terminar ' + PASOS_H.filter(function(q){ return q[0] === t.etapa })[0][1].toLowerCase();
    pie.classList.remove('hidden');
    pie.innerHTML = txt ? '<button class="btn grande pri" style="flex:1" data-faacc>' + esc(txt) + '</button>'
      : '<span style="flex:1;color:var(--muted);align-self:center">' + (t.etapa === 'listo' ? 'Lista para montar: se monta desde Montaje' : t.etapa === 'inventario' ? 'En inventario' : fin) + '</span>';
    var ant = Pruebas.anteriorTaller ? Pruebas.anteriorTaller(t) : null;
    if(ant) pie.innerHTML += '<button class="btn grande sec" data-famenu title="Más acciones">' + ico('more') + '</button>';
    var ba = $('[data-faacc]', pie); if(ba) ba.onclick = function(){ Vistas.confirmarTaller(t.id) };
    var bm = $('[data-famenu]', pie); if(bm) bm.onclick = function(ev){ ev.stopPropagation(); X.pop(bm, [{t:'↩ Regresar a ' + nomEt(ant), fn:function(){ regresarAdit(t, nomEt(ant)) }}], 'arriba') };
  }, {id:id});
};
// Regresar un aditamento al paso anterior, con confirmación (por si se le dio clic sin querer a un paso)
function regresarAdit(t, a){
  var e = ETQ_H[t.para], vt = t.venta || {};
  var ficha = '<div class="cf-veh">' + icoAdit(t.nombre) + '<div class="cf-d"><b>' + esc(vt.remision ? 'Rem. ' + vt.remision + (vt.sucursal ? ' - ' + vt.sucursal : '') : e[1]) + '</b><span>' + esc(t.nombre) + '</span>' +
    '<small><span class="chip ' + e[0] + '">' + e[1] + '</span></small></div></div>';
  var m = X.abrirModal('¿Regresar a ' + a + '?', ficha + '<p class="cf-p">Úsalo para corregir un error. Queda anotado en el historial.</p>',
    '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Sí, regresar a ' + esc(a) + '</button>', {chico:true});
  $('[data-x]', m).onclick = X.cerrarModal;
  $('[data-ok]', m).onclick = function(){ X.cerrarModal(); if(Pruebas.tallerAtras(t.id)){ X.toast('Regresó a ' + a); if(X.UI.panel && X.UI.panel.id === t.id) X.UI.panel.refrescar() } };
}
document.addEventListener('click', function(e){
  var r = e.target.closest('[data-adit]');
  if(r && !e.target.closest('[data-hacc]') && !e.target.closest('button')) Vistas.fichaAdit(r.dataset.adit);
});
// Para el mapa: el dibujo del aditamento dentro del plano (sin trazo fijo, porque el plano se escala)
Vistas.svgAdit = function(nombre, x, y, w, h){
  var k = tipoAdit(nombre), cont = k ? DIB_ADIT[k]().replace(new RegExp(NS, 'g'), '') : cajaAd(22, 16, 40, 26);
  return '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" viewBox="0 0 80 50" fill="none" stroke="' + LIN + '" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"><title>' + esc(nombre) + '</title>' + cont + '</svg>';
};
function dibH(t){ return icoAdit(t.nombre) }
function dondeVeh(t){
  if(t.para === 'sola') return t.etapa === 'listo' || t.etapa === 'montado' ? 'Lista para entregar' : 'Se vende sola';
  if(t.para === 'existencia' && !t.veh) return 'Se queda en bodega';
  if(!t.veh) return t.para === 'showroom' ? 'Para showroom' : 'Su vehículo todavía no tiene lugar';
  var f = t.veh.fase;
  if(f === 'montaje') return t.etapa === 'listo' ? 'Su vehículo ya la espera en Montaje' : '<b class="hr-esp">Su vehículo ya la espera en Montaje</b>';
  if(f === 'orden' || f === 'plan') return 'Su vehículo todavía no entra a armado';
  return 'Su vehículo va en ' + B.fase(f).nombre;
}
var ETQ_H = {venta:['azul', 'Venta'], showroom:['verde', 'Para stock'], existencia:['verde', 'Para stock'], sola:['naranja', 'Se vende solo']};
function filaH(t){
  var x = t.veh ? B.ver(t.veh.version) : null, e = ETQ_H[t.para];
  var btn = t.etapa === 'montado' ? '<span class="chip verde">' + ico('check') + (t.para === 'sola' ? 'Entregado' : 'Montado') + '</span>'
    : t.etapa === 'listo' ? (t.para === 'sola' ? '<button class="btn pri chico" data-hacc="' + t.id + '">Entregar</button>' : sinVehH(t) ? '<button class="btn pri chico" data-hacc="' + t.id + '">Mandar a inventario</button>' : '<span class="chip gris">Lista para montar</span>')
    : '<button class="btn pri chico" data-hacc="' + t.id + '">' + (t.etapa === 'porhacer' ? 'Pasar a herrería' : '✓ Terminar ' + PASOS_H.filter(function(p){ return p[0] === t.etapa })[0][1].toLowerCase()) + '</button>';
  return '<div class="hr-f" data-adit="' + t.id + '">' + remH(t) +
    '<div class="veh">' + dibH(t) + '<div style="min-width:0"><b>' + esc(t.nombre) + '</b><small>' +
      (x ? X.pc(t.veh.color) + esc(x.modelo + ' · ' + B.color(t.veh.color).nombre) : '') + (t.nota ? (x ? ' · ' : '') + esc(t.nota) : '') + '</small></div></div>' +
    '<div><span class="chip ' + e[0] + '">' + e[1] + '</span></div>' +
    '<div class="hr-donde">' + dondeVeh(t) + '</div>' +
    '<div>' + pasosH(t) + '</div><div class="acc">' + btn + '</div></div>';
}
// En el Mapa, Herrería muestra los aditamentos, no los vehículos (pedido del usuario, 14-dic-2026)
Vistas.conjuntosMapa = function(q){
  return deTaller().filter(function(t){ return t.etapa !== 'montado' && (!q || esRemH(t, q)) })
    .sort(function(a, b){ return a.llegada - b.llegada || a.real - b.real });
};
Vistas.filaAditMapa = function(t){
  var e = ETQ_H[t.para], x = t.veh ? B.ver(t.veh.version) : null;
  var btn = t.etapa === 'listo' ? (t.para === 'sola' ? '<button class="btn pri chico" data-hacc="' + t.id + '">Entregar</button>' : sinVehH(t) ? '<button class="btn pri chico" data-hacc="' + t.id + '">Mandar a inventario</button>' : '<span class="chip gris">Lista para montar</span>')
    : '<button class="btn pri chico" data-hacc="' + t.id + '">' + (t.etapa === 'porhacer' ? 'Pasar a herrería' : '✓ Terminar ' + PASOS_H.filter(function(p){ return p[0] === t.etapa })[0][1].toLowerCase()) + '</button>';
  return '<div class="mv-f mv-h" data-adit="' + t.id + '">' + remH(t) + dibH(t) +
    '<div class="mv-q"><b>' + esc(t.nombre) + '</b><small><span class="chip ' + e[0] + '">' + e[1] + '</span> ' +
      (x ? X.pc(t.veh.color) + esc(x.modelo + ' · ' + B.color(t.veh.color).nombre) : '') + '</small>' +
      '<small class="hr-donde">' + dondeVeh(t) + '</small>' + pasosH(t) + '</div>' +
    '<div class="mv-a">' + btn + '</div></div>';
};
Vistas.noGuarda = function(){ noGuarda() };
function noGuarda(){ var u = X.U(); X.toastError('Estás viendo como ' + (u ? u.nombre : 'la bodega') + ': aquí todavía no se guarda nada.') }
// Hacer aditamento: qué aditamento, para qué (Showroom con su sucursal o Existencia) y cuántos
/* Nuevo pedido (pedido del usuario, 14-dic-2026): primero vehículo o aditamento y para quién; luego el catálogo de siempre */
// Sucursales del pedido: las de siempre más Independiente (no es de ninguna sucursal; se muestra con el vendedor, como ya se hace)
function porNombre(a, b){ return a.nombre.localeCompare(b.nombre, 'es') }
// En orden alfabético (pedido del usuario, 14-dic-2026); Independiente al final porque no es una sucursal
function SUC_PED(){ return B.SUCURSALES.slice().sort(porNombre).concat([{id:'IND', nombre:'Independiente'}]) }
var BOD_SB = {b1:'bodega1', b2:'bodega2'};
// Guarda en la tabla de pruebas, vuelve a leer y regresa a la pantalla con el pedido ya en la lista
function guardando(btn, prom){
  btn.disabled = true; var txt = btn.innerHTML; btn.textContent = 'Guardando…';
  prom.then(function(){ X.cerrarModal(); X.toast('Pedido guardado'); X.pintar() },
    function(){ btn.disabled = false; btn.innerHTML = txt; avisoEncima('No se guardó. Revisa tu conexión y vuelve a intentar.') });
}
function nuevoPedido(antes){
  // Desde Producción solo se piden ventas; lo de stock se agrega en el Plan de armado (16-dic-2026)
  var sel = {que:antes && antes.que || null, para:'venta'};
  var QUE = [['vehiculo', 'Vehículo', 'Motocarro o mototaxi', 'truck'], ['aditamento', 'Aditamento', 'Caja, toldo o lo que haga Herrería', 'package']];
  var PARA = {vehiculo:[['venta', 'Venta', 'Para un cliente', 'file'], ['existencia', 'Para stock', 'Se queda en bodega', 'layers']],
    aditamento:[['venta', 'Venta', 'Para un cliente', 'file'], ['existencia', 'Para stock', 'Se queda en bodega', 'layers']]};
  function cartas(ops, actual, attr){
    return '<div class="esc" style="grid-template-columns:repeat(2,1fr)">' + ops.map(function(o){
      return '<button class="esc-o' + (actual === o[0] ? ' on' : '') + '" data-' + attr + '="' + o[0] + '" style="padding:18px"><span class="ico-g">' + ico(o[3]) + '</span><b style="font-size:16px">' + o[1] + '</b><small>' + o[2] + '</small></button>';
    }).join('') + '</div>';
  }
  function cuerpo(){
    return '<div class="lbl">¿Qué vas a pedir?</div>' + cartas(QUE, sel.que, 'npq');
  }
  var m = X.abrirModal('Nuevo pedido', cuerpo(), '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Siguiente</button>', {sinFoco:true});
  function pintarM(){ $('.modal-b', m).innerHTML = cuerpo(); $('[data-ok]', m).disabled = !(sel.que && sel.para) }
  m.addEventListener('click', function(e){
    var b = e.target.closest('[data-npq],[data-npp]'); if(!b) return;
    if(b.dataset.npq) sel.que = b.dataset.npq;
    if(b.dataset.npp) sel.para = b.dataset.npp;
    pintarM();
  });
  pintarM();
  $('[data-x]', m).onclick = X.cerrarModal;
  $('[data-ok]', m).onclick = function(){ if(sel.que === 'vehiculo') pedidoVehiculo(sel.para); else hacerAditamento(sel.para) };
}
/* Lista para escoger fuera del pedido de vehículo (aditamento): misma ventana que Nuevo pedido */
function escogerLista(tit, ops, actual, alPicar){
  var v = document.createElement('div'); v.className = 'np-velo';
  var w = document.createElement('div'); w.className = 'np-ven';
  w.innerHTML = '<div class="np-vh"><b>' + esc(tit) + '</b><button class="icb" data-vx>' + ico('x') + '</button></div><div class="np-vb"><div class="np-ops">' + ops.map(function(o){
    return '<button class="np-op' + (String(o[0]) === String(actual) ? ' on' : '') + '" data-val="' + esc(o[0]) + '"><span>' + esc(o[1]) + '</span>' + (String(o[0]) === String(actual) ? ico('check') : '') + '</button>';
  }).join('') + '</div></div>';
  document.body.appendChild(v); document.body.appendChild(w);
  var cerrar = function(){ v.remove(); w.remove(); document.removeEventListener('keydown', esc1, true) };
  var esc1 = function(e){ if(e.key === 'Escape'){ e.stopImmediatePropagation(); cerrar() } };
  document.addEventListener('keydown', esc1, true);
  v.onclick = cerrar;
  w.onclick = function(e){ var b = e.target.closest('button'); if(!b) return; cerrar(); if(b.dataset.vx == null) alPicar(b.dataset.val) };
}
// Series de los kits de esa versión (en vivo, 28-dic-2026). Regresa null si se quiere escribir otra
Vistas.escogerSerie = function(v, actual, fn){
  var ks = B.seriesPara(v), v0 = document.createElement('div'), w = document.createElement('div'); v0.className = 'np-velo'; w.className = 'np-ven';
  var ops = function(q){
    var l = ks.filter(function(k){ return !q || k.serie.indexOf(q) >= 0 });
    return l.map(function(k){ return '<button class="np-op' + (k.serie === actual ? ' on' : '') + '" data-s="' + esc(k.serie) + '"><span>' + esc(k.serie) + (k.color ? '<small>' + esc(B.color(k.color).nombre) + '</small>' : '') + '</span>' + (k.serie === actual ? ico('check') : '') + '</button>' }).join('') +
      '<button class="np-op np-otra" data-otra><span>+ Escribir otra serie</span></button>';
  };
  w.innerHTML = '<div class="np-vh"><b>Número de serie · ' + esc(B.nombreVeh(v)) + '</b><button class="icb" data-vx>' + ico('x') + '</button></div><div class="np-vb">' + (ks.length > 8 ? '<input class="np-bus" placeholder="Buscar serie">' : '') + '<div class="np-ops">' + ops('') + '</div></div>';
  document.body.appendChild(v0); document.body.appendChild(w);
  var cerrar = function(){ v0.remove(); w.remove(); document.removeEventListener('keydown', t, true) };
  var t = function(e){ if(e.key === 'Escape'){ e.stopImmediatePropagation(); cerrar() } };
  document.addEventListener('keydown', t, true); v0.onclick = cerrar;
  var i = $('.np-bus', w); if(i) i.oninput = function(){ $('.np-ops', w).innerHTML = ops(i.value.trim().toUpperCase()) };
  w.onclick = function(e){ var b = e.target.closest('button'); if(!b) return; cerrar(); if(b.dataset.s) fn(b.dataset.s); else if(b.dataset.otra != null) fn(null) };
};
/* Aditamento: Caja y Frente con su lista cada uno, nada de botones regados (pedido del usuario, 16-dic-2026).
   En Caja también va el "Toldo" (solo ese: el toldo corto y la cachucha no). */
function hacerAditamento(para, op){
  op = op || {};
  var ops = Datos.opcionesAdit(), sel = {caja:null, frente:null, para:para || null, suc:null, n:1, nota:'', rem:''};
  var opCaja = ops.filter(function(o){ return o.car === 'Caja' || o.car === 'Toldo' && /^toldo$/i.test(o.nombre.trim()) });
  var opFrente = ops.filter(function(o){ return o.car === 'Toldo' });
  var nom = function(id){ var o = ops.filter(function(x){ return String(x.id) === String(id) })[0]; return o ? o.nombre : '' };
  var cajaToldo = function(){ return sel.caja && /toldo/i.test(nom(sel.caja)) };
  function campo(id, lab, val, gris){ return '<button class="np-c' + (val && !gris ? ' lleno' : '') + '" data-hc="' + id + '"><small>' + lab + '</small><span class="np-v">' + esc(val || 'Escoge') + '</span>' + ico('chevD') + '</button>' }
  function cuerpo(){
    var h = '<div class="hr-sec"><b>1. ¿Qué aditamento?</b><div class="np-g dos">' + campo('caja', 'Caja', sel.caja ? nom(sel.caja) : 'Ninguna', !sel.caja) +
      (cajaToldo() ? '<span></span>' : campo('frente', 'Frente', sel.frente ? nom(sel.frente) : 'Ninguno', !sel.frente)) + '</div>' +
      '<div class="grupo" style="margin-top:10px"><div class="campo"><label>Nota</label><input id="hrNota" value="' + esc(sel.nota) + '"></div></div></div>';
    var k = 2;
    if(!para) h += '<div class="hr-sec"><b>' + (k++) + '. ¿Para qué?</b><div class="np-g dos">' + campo('para', 'Para', sel.para ? 'Para stock' + (sel.para === 'showroom' ? ' · showroom' : '') : '') + '</div></div>';
    if(sel.para === 'venta') h += '<div class="hr-sec"><b>' + (k++) + '. Remisión</b><input class="hr-in" id="hrRem" inputmode="numeric" value="' + esc(sel.rem) + '"></div>';
    if(sel.para === 'showroom' || sel.para === 'venta'){ var su = sel.suc && (SUC_PED().concat(B.SUCURSALES).filter(function(x){ return x.id === sel.suc })[0] || {}).nombre;
      h += '<div class="hr-sec"><b>' + (k++) + '. ' + (sel.para === 'venta' ? 'Sucursal de venta' : '¿A qué sucursal?') + '</b><div class="np-g dos">' + campo('suc', 'Sucursal', su || '') + '</div></div>' }
    h += '<div class="hr-sec"><b>' + k + '. ¿Cuántos?</b><span class="stepper"><button data-n="-1">−</button><input id="hrN" value="' + sel.n + '" inputmode="numeric"><button data-n="1">+</button></span></div>';
    return h;
  }
  var m = X.abrirModal(op.titulo ? op.titulo : para ? 'Nuevo pedido · Aditamento ' + (para === 'venta' ? 'para venta' : 'para stock') : 'Hacer aditamento', cuerpo(), '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Guardar</button>', {sinFoco:true});
  function pintarM(){
    pintarM.leer();
    var nn = $('#hrN', m); if(nn) sel.n = Math.max(1, parseInt(nn.value, 10) || 1);
    $('.modal-b', m).innerHTML = cuerpo();
    $$('[data-hc]', m).forEach(function(b){ b.onclick = function(){
      var id = b.dataset.hc; pintarM.leer();
      if(id === 'caja') escogerLista('Caja', [['', 'Ninguna']].concat(opCaja.map(function(o){ return [o.id, o.nombre] })), sel.caja || '', function(v){ sel.caja = v || null; if(cajaToldo()) sel.frente = null; pintarM() });
      if(id === 'frente') escogerLista('Frente', [['', 'Ninguno']].concat(opFrente.map(function(o){ return [o.id, o.nombre] })), sel.frente || '', function(v){ sel.frente = v || null; pintarM() });
      if(id === 'para') escogerLista('¿Para qué?', [['existencia', 'Para stock'], ['showroom', 'Para stock · showroom']], sel.para || '', function(v){ sel.para = v; pintarM() });
      if(id === 'suc') escogerLista('Sucursal', (sel.para === 'venta' ? SUC_PED() : B.SUCURSALES.slice().sort(porNombre)).map(function(x){ return [x.id, x.nombre] }), sel.suc || '', function(v){ sel.suc = v; pintarM() });
    } });
    $$('[data-n]', m).forEach(function(b){ b.onclick = function(){ var nn = $('#hrN', m); sel.n = Math.max(1, (parseInt(nn.value, 10) || 0) + +b.dataset.n); nn.value = sel.n } });
  }
  pintarM.leer = function(){ var nota = $('#hrNota', m); if(nota) sel.nota = nota.value; var rem = $('#hrRem', m); if(rem) sel.rem = rem.value; var nn = $('#hrN', m); if(nn) sel.n = Math.max(1, parseInt(nn.value, 10) || 1) };
  pintarM();
  // Solo se sale con la ✕ o Cancelar, y pregunta antes (pedido del usuario, 16-dic-2026)
  $('[data-x]', m).onclick = X.blindar(m, op.atras || X.cerrarModal);
  $('[data-ok]', m).onclick = function(){
    var nota = $('#hrNota', m); if(nota) sel.nota = nota.value.trim();
    var rem = $('#hrRem', m); if(rem) sel.rem = rem.value.trim();
    pintarM.leer();
    var falta = !sel.caja && !sel.frente && !sel.nota ? 'Escoge caja o frente, o escribe una nota.'
      : !sel.para ? 'Escoge para qué es.' : sel.para === 'venta' && !sel.rem ? 'Escribe la remisión.' : (sel.para === 'showroom' || sel.para === 'venta') && !sel.suc ? 'Escoge la sucursal.' : '';
    if(falta){ avisoEncima(falta); return }
    if(!para){ X.cerrarModal(); noGuarda(); return }
    var u = X.U(), bod = u.bodega || (X.UI.bodega !== 'todas' ? X.UI.bodega : 'b1');
    guardando(this, Datos.guardarPedido({tipo:'aditamento', para:sel.para, bodega:BOD_SB[bod] || 'bodega1', sucursal:sel.suc, remision:sel.para === 'venta' ? sel.rem : null,
      plan:op.plan ? diaDe(op.plan) : null,
      lineas:[{n:sel.n, aditamentos:[sel.caja, sel.frente].filter(Boolean).map(Number), nota:sel.nota || null}]}));
  };
}
/* Herrería ya no es un módulo aparte (pedido del usuario, 14-dic-2026): su submenú va abajo del de Producción, en la Lista,
   y su mapa es la franja de arriba del Mapa de Producción. Quien llegue a #/herreria va a Producción › Lista › Herrería. */
function esVentaH(t){ return t.para === 'venta' || t.para === 'sola' }
// Herrería solo con Todos y Listos para montar (pedido del usuario, 14-dic-2026)
var MENU_H = [['h-todos', 'Todos', 'list'], ['h-listo', 'Listos para montar', 'package']];
function listaHerreria(ts, est){
  var e = est.slice(2), vs = ts.filter(function(t){ return e === 'todos' ? t.etapa !== 'montado' : t.etapa === e }).sort(function(a, b){ return a.llegada - b.llegada || a.real - b.real });
  return '<div class="lista">' + (vs.length ? '<div class="hr-f hr-h"><span>Remisión</span><span>Aditamento</span><span>Para</span><span>Su vehículo</span><span>Pasos</span><span style="text-align:right">Siguiente</span></div>' + vs.map(filaH).join('') : vacio('Nada por aquí', '')) + '</div>';
}
function cuentaHerreria(ts){
  var n = {'h-todos':0}; MENU_H.forEach(function(m){ if(m[0] !== 'h-todos') n[m[0]] = 0 });
  ts.forEach(function(t){ n['h-' + t.etapa] = (n['h-' + t.etapa] || 0) + 1; if(t.etapa !== 'montado') n['h-todos']++ });
  return n;
}
Vistas.herreria = {titulo:'Herrería', dibujar:function(c){ recordar('prodVistaBod', 'lista'); recordar('prodPara', 'herreria'); recordar('prodEstH', 'h-todos'); X.ir('produccion') }};

/* ======================================================================
   CONTENEDORES Y PLAN DE ARMADO (página de pruebas, 15-dic-2026, pedido del usuario)
   Los mismos módulos de la app de siempre, con el diseño de Operaciones: menú a la izquierda,
   botón principal arriba a la derecha, ventanas para escoger y confirmar.
   ====================================================================== */
var VEN = null;
function cerrarVen(){ if(VEN){ VEN.v.remove(); VEN.w.remove(); VEN = null } }
function ventanita(tit, cuerpo, ancha, alPicar, pie){
  cerrarVen();
  var v = document.createElement('div'); v.className = 'np-velo';
  var w = document.createElement('div'); w.className = 'np-ven' + (ancha ? ' ancha' : '');
  w.innerHTML = '<div class="np-vh"><b>' + tit + '</b><button class="icb" data-vx>' + ico('x') + '</button></div><div class="np-vb">' + cuerpo + '</div>' + (pie ? '<div class="np-vp">' + pie + '</div>' : '');
  document.body.appendChild(v); document.body.appendChild(w); VEN = {v:v, w:w};
  v.onclick = cerrarVen;
  w.onclick = function(e){ var b = e.target.closest('button'); if(!b) return; if(b.dataset.vx != null){ cerrarVen(); return } if(b.disabled) return; alPicar(b.dataset, w) };
  return w;
}
document.addEventListener('keydown', function(e){ if(VEN && e.key === 'Escape'){ e.stopImmediatePropagation(); cerrarVen() } }, true);
function carsTxt(z){ return z.conf && z.conf !== 'Normal' ? z.conf.split(' · ') : [] }
function catalogoVer(actual){
  var fams = []; B.VERS.forEach(function(z){ if(fams.indexOf(z.fam) < 0) fams.push(z.fam) });
  return fams.map(function(fa){
    return '<div class="esc-fila">' + B.VERS.filter(function(z){ return z.fam === fa }).map(function(z){
      return '<button class="esc-o vcard' + (actual === z.id ? ' on' : '') + '" data-ver="' + z.id + '">' + X.silVer(z.id) + '<b>' + z.modelo + '</b>' +
        '<span class="vc-cars">' + carsTxt(z).map(function(t){ return '<span>' + esc(t) + '</span>' }).join('') + '</span></button>';
    }).join('') + '</div>';
  }).join('');
}
function verTxt(id){ var x = B.ver(id); return x.modelo + (x.conf && x.conf !== 'Normal' ? ' · ' + x.conf : '') }
function coloresTxt(cs){ return cs.map(function(c){ return B.color(c).nombre }).join(', ') }
function puntos(cs){ return cs.map(function(c){ return X.pc(c) }).join('') }
function hoyISO(d){ d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
function numCont(ct){ return String(ct.numero || ct.id).replace(/^Contenedor /, '') }
// Número de contenedor (punto 5, 17-dic-2026): para comparar solo cuentan letras y números.
function numLimpio(s){ return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '') }
// Formato internacional (4 letras y 7 números; el último comprueba los demás). Solo avisa, no bloquea.
function numIsoMal(s){
  var n = numLimpio(s), mm = /^([A-Z]{4})(\d+)$/.exec(n);
  if(!mm) return '';
  if(mm[2].length !== 7) return 'Los contenedores suelen llevar 4 letras y 7 números, y este tiene ' + mm[2].length + ' números.';
  var val = {}, v = 10;
  for(var c = 65; c <= 90; c++){ if(v % 11 === 0) v++; val[String.fromCharCode(c)] = v++ }
  var suma = 0;
  for(var i = 0; i < 10; i++){ var ch = n[i]; suma += (i < 4 ? val[ch] : +ch) * Math.pow(2, i) }
  var dig = suma % 11 % 10;
  return dig === +n[10] ? '' : 'Parece que tiene un error: el último número no cuadra con los demás.';
}
function contsMios(){ return S().contenedores.filter(function(x){ return x.estado !== 'anulado' && X.alcance({bodega:x.bodega}) }) }
function totalCont(ct){ return ct.esperado.reduce(function(s, l){ return s + l.n }, 0) }
function puedeCapturar(){ return rol() === 'bodega' || rol() === 'admin' }

/* ---------- Contenedores: Por revisar · Revisados, y Recibir contenedor ---------- */
function filaCont(ct){
  var tot = totalCont(ct), rec = ct.recibido && ct.recibido.length ? ct.recibido.reduce(function(s, l){ return s + l.n }, 0) : null;
  var dan = (ct.danos || []).reduce(function(s, d){ return s + d.n }, 0);
  return '<div class="fila-h ct-f" data-ct="' + esc(ct.id) + '"><div class="ct-num"><b>' + esc(numCont(ct)) + '</b><small>' + B.bodega(ct.bodega).nombre + '</small></div>' +
    '<div class="ct-dib">' + ct.esperado.slice(0, 3).map(function(l){ return X.silVer(l.ver, l.cols.length === 1 ? l.cols[0] : null) }).join('') + '</div>' +
    '<div style="min-width:0;flex:1"><b>' + (tot ? tot + (tot === 1 ? ' vehículo' : ' vehículos') : 'Sin detalle') + '</b><small>Llegó ' + X.fecha(ct.llegada) + '</small></div>' +
    '<div class="der">' + (rec != null ? '<span class="chip ' + (rec === tot ? 'verde' : 'naranja') + '">Llegaron ' + rec + ' de ' + tot + '</span>' : '') +
      (dan ? '<span class="chip rojo">' + dan + (dan === 1 ? ' dañada' : ' dañadas') + '</span>' : '') +
      (ct.estado === 'por revisar' && ct.esperado.length && puedeCapturar() ? '<button class="btn pri chico" data-rev="' + esc(ct.id) + '">Revisar</button>' : '') +
      (puedeCapturar() ? '<button class="icb" data-ctmenu title="Más acciones">' + ico('more') + '</button>' : '') + '</div></div>';
}
Vistas.contenedores = {titulo:'Contenedores', dibujar:function(c){
  var cs = contsMios().sort(function(a, b){ return (b.llegada || 0) - (a.llegada || 0) });
  var est = mem('contEst', 'revisar'), por = cs.filter(function(x){ return x.estado === 'por revisar' }), rev = cs.filter(function(x){ return x.estado !== 'por revisar' });
  if(est !== 'revisados') est = 'revisar';
  var vs = est === 'revisados' ? rev : por;
  c.innerHTML = '<div class="pbar">' + (puedeCapturar() ? '<button class="btn pri" data-recibir style="margin-left:auto">' + ico('plus') + 'Recibir contenedor</button>' : '') + '</div>' +
    '<div class="lst">' + menuLado([['revisar', 'Por revisar', 'inbox'], ['revisados', 'Revisados', 'check']], est, {revisar:por.length, revisados:rev.length}, 'ce') +
    '<div class="lst-d"><div class="grupo">' + (vs.length ? vs.map(filaCont).join('') : vacio(est === 'revisados' ? 'Ningún contenedor revisado' : 'No hay contenedores por revisar', '')) + '</div></div></div>';
  $$('[data-ce]', c).forEach(function(b){ b.onclick = function(){ recordar('contEst', b.dataset.ce); X.pintar() } });
  var r = $('[data-recibir]', c); if(r) r.onclick = recibirCont;
  $$('[data-ct]', c).forEach(function(f){ f.onclick = function(e){
    var ct = cs.filter(function(x){ return x.id === f.dataset.ct })[0];
    var mb = e.target.closest('[data-ctmenu]');
    if(mb){ e.stopPropagation(); menuCont(ct, mb); return }
    if(e.target.closest('[data-rev]')) revisarContP(ct); else fichaCont(ct);
  } });
}};
// Los tres puntos del contenedor: corregirlo o anularlo mientras no se revise (pedido del usuario, 15-dic-2026)
function menuCont(ct, btn){
  if(ct.estado !== 'por revisar'){ X.pop(btn, [{t:'Corregir revisión', fn:function(){ revisarContP(ct, true) }}, {t:'Ver ficha', fn:function(){ fichaCont(ct) }}]); return }
  X.pop(btn, [{t:'Corregir', fn:function(){ recibirCont(ct) }}, {t:'Anular contenedor', fn:function(){
    var m = X.abrirModal('¿Anular el contenedor ' + esc(numCont(ct)) + '?', '<p class="cf-p">Deja de contar y ya no se puede revisar. Su número queda libre.</p>',
      '<button class="btn sec" data-x>Cancelar</button><button class="btn rojo" data-ok>Sí, anular</button>', {chico:true});
    $('[data-x]', m).onclick = X.cerrarModal;
    $('[data-ok]', m).onclick = function(){ if(X.hacer('anularContenedor', ct)){ X.cerrarModal(); X.toast('Contenedor ' + numCont(ct) + ' anulado') } };
  }}]);
}
function fichaCont(ct){
  var tot = totalCont(ct), dan = ct.danos || [];
  var h = '<div class="datos ct-datos"><div><small>Llegó el</small><b>' + X.fecha(ct.llegada) + '</b></div><div><small>Bodega</small><b>' + B.bodega(ct.bodega).nombre + '</b></div>' +
    '<div><small>Vehículos</small><b>' + (tot || '—') + '</b></div><div><small>Estado</small><b>' + (ct.estado === 'por revisar' ? 'Por revisar' : 'Revisado') + '</b></div></div>';
  h += '<div class="lbl">Contenido</div><div class="grupo">' + (ct.esperado.length ? ct.esperado.map(function(l){
    var cont = (ct.recibido || []).filter(function(x){ return x.ver === l.ver && l.cols.indexOf(x.col) >= 0 }), n = cont.reduce(function(s, x){ return s + x.n }, 0);
    return '<div class="fila-h"><span class="np-cant">' + l.n + '</span>' + X.silVer(l.ver, l.cols.length === 1 ? l.cols[0] : null) + '<div style="flex:1"><b>' + esc(verTxt(l.ver)) + '</b><small>' + puntos(l.cols) + esc(coloresTxt(l.cols)) + '</small>' +
      (cont.length ? '<small style="display:block">Se contaron: ' + cont.filter(function(x){ return x.n }).map(function(x){ return B.color(x.col).nombre + ' ' + x.n }).join(', ') + '</small>' : '') + '</div>' +
      (cont.length && n !== l.n ? '<span class="chip naranja">' + (n < l.n ? 'Faltan ' + (l.n - n) : 'Sobran ' + (n - l.n)) + '</span>' : '') + '</div>';
  }).join('') : '<div style="padding:14px;color:var(--muted)">Este contenedor no tiene detalle.</div>') + '</div>';
  if(ct.estado !== 'por revisar') h += '<div class="lbl">Piezas dañadas</div><div class="grupo">' + (dan.length ? dan.map(function(d){
    return '<div class="fila-h"><div style="flex:1"><b>' + d.n + ' × ' + esc(d.pieza) + '</b></div>' + (d.reparable == null ? '' : '<span class="chip ' + (d.reparable ? 'azul' : 'rojo') + '">' + (d.reparable ? 'Reparable' : 'Irreparable') + '</span>') + '</div>';
  }).join('') : '<div style="padding:14px;color:var(--muted)">No hubo daños</div>') + '</div>';
  if((ct.correcciones || []).length) h += '<div class="lbl">Correcciones</div><div class="grupo">' + ct.correcciones.slice().reverse().map(function(x){
    return '<div class="fila-h"><div style="flex:1"><b class="rc-mot">' + esc(x.motivo) + '</b><small>' + X.fecha(x.ts, true) + (x.quien ? ' · ' + esc(x.quien) : '') + '</small></div></div>' }).join('') + '</div>';
  var rv = ct.estado === 'por revisar' && ct.esperado.length && puedeCapturar();
  var m = X.abrirModal('Contenedor ' + esc(numCont(ct)), h, '<button class="btn sec" data-x>Cerrar</button>' + (rv ? '<button class="btn pri" data-ok>Revisar contenedor</button>' : ''), {chico:true});
  $('[data-x]', m).onclick = X.cerrarModal;
  var ok = $('[data-ok]', m); if(ok) ok.onclick = function(){ revisarContP(ct) };
}
// Recibir contenedor: datos arriba y "Lo que trae" con "+ Agregar vehículo" (como Nuevo pedido); varios colores y el total
function recibirCont(ct){
  if(ct && ct.target) ct = null;
  var u = X.U(), R = ct ? {bodega:ct.bodega, numero:numCont(ct), fecha:hoyISO(new Date(ct.llegada || Date.now())), lineas:ct.esperado.map(function(l){ return {ver:l.ver, cols:l.cols.slice(), n:l.n} }), err:false}
    : {bodega:u.bodega || (X.UI.bodega !== 'todas' ? X.UI.bodega : 'b1'), numero:'', fecha:hoyISO(), lineas:[], err:false}, m = null, vista = 'cont', edita = null, F = null;
  function leer(){
    var n = $('#rcNum', m); if(n) R.numero = n.value.trim();
    var f = $('#rcFecha', m); if(f) R.fecha = f.value;
    var c = $('#rcN', m); if(c && F) F.n = c.value === '' ? null : Math.max(1, parseInt(c.value, 10) || 1);
  }
  function dibCont(){
    var e = R.err, h = '';
    if(!u.bodega) h += '<div class="lbl">Bodega</div><div class="seg" style="margin-bottom:6px">' + B.BODEGAS.map(function(bb){ return '<button data-bod="' + bb.id + '" class="' + (R.bodega === bb.id ? 'on' : '') + '">' + bb.nombre + '</button>' }).join('') + '</div>';
    h += '<div class="lbl">Contenedor</div><div class="grupo">' +
      '<div class="campo' + (e && !R.numero ? ' err' : '') + '"><label>Número</label><input id="rcNum" value="' + esc(R.numero) + '"></div>' +
      '<div class="campo' + (e && !R.fecha ? ' err' : '') + '"><label>Fecha de llegada</label><input id="rcFecha" type="date" value="' + R.fecha + '"></div></div>';
    h += '<div class="lbl">Lo que trae</div>';
    if(R.lineas.length) h += '<div class="grupo">' + R.lineas.map(function(l, i){
      return '<div class="fila-h np-linea" data-editar="' + i + '" title="Cambiar"><span class="np-cant">' + l.n + '</span>' + X.silVer(l.ver, l.cols.length === 1 ? l.cols[0] : null) +
        '<div style="flex:1"><b>' + esc(verTxt(l.ver)) + '</b><small>' + puntos(l.cols) + esc(coloresTxt(l.cols)) + '</small></div><div class="der"><button class="icb" data-quitar="' + i + '" title="Quitar">' + ico('x') + '</button></div></div>';
    }).join('') + '</div>';
    h += '<button class="np-add" data-fnew>' + ico('plus') + (R.lineas.length ? 'Agregar otro vehículo' : 'Agregar vehículo') + '</button>';
    $('.modal-b', m).innerHTML = h;
  }
  function dibVeh(){
    var x = F.ver && B.ver(F.ver), h = '<div class="np-fv">';
    h += x ? '<button class="np-mod" data-campo="modelo">' + X.silVer(x.id, F.cols.length === 1 ? F.cols[0] : null) + '<span class="np-mt"><b>' + x.modelo + '</b><span class="vc-cars">' + carsTxt(x).map(function(t){ return '<span>' + esc(t) + '</span>' }).join('') + '</span></span><span class="np-cambiar">Cambiar</span></button>'
      : '<button class="np-c" data-campo="modelo"><span class="np-v">Escoge el modelo</span>' + ico('chevR') + '</button>';
    if(x) h += '<div class="np-g"><button class="np-c' + (F.cols.length ? ' lleno' : '') + '" data-campo="colores"><small>Colores</small><span class="np-v">' + (F.cols.length ? puntos(F.cols) + esc(coloresTxt(F.cols)) : 'Escoge') + '</span>' + ico('chevD') + '</button></div>' +
      '<div class="lbl">¿Cuántos?</div><span class="stepper"><button data-n="-1">−</button><input id="rcN" value="' + (F.n == null ? '' : F.n) + '" placeholder="0" inputmode="numeric"><button data-n="1">+</button></span>';
    $('.modal-b', m).innerHTML = h + '</div>';
  }
  function dib(){ leer(); if(vista === 'veh') dibVeh(); else dibCont() }
  function abrirModelo(){ ventanita('Modelo', catalogoVer(F.ver), true, function(d){ if(!d.ver) return; F.ver = d.ver; cerrarVen(); dib(); if(!F.cols.length) abrirColores() }) }
  function abrirColores(){
    var sel = F.cols.slice();
    function cuerpo(){ return '<div class="np-ops">' + B.COLORES.map(function(c){ var on = sel.indexOf(c.id) >= 0; return '<button class="np-op' + (on ? ' on' : '') + '" data-col="' + c.id + '"><i class="np-sw" style="background:' + (c.hex || '#ccc') + '"></i><span>' + esc(c.nombre) + '</span>' + (on ? ico('check') : '') + '</button>' }).join('') + '</div>' }
    ventanita('Colores', cuerpo(), false, function(d, w){
      if(d.col){ var i = sel.indexOf(d.col); if(i >= 0) sel.splice(i, 1); else sel.push(d.col); $('.np-vb', w).innerHTML = cuerpo(); return }
      if(d.listo != null){ F.cols = sel; cerrarVen(); dib() }
    }, '<button class="btn pri" data-listo>Listo</button>');
  }
  function agregar(){
    leer();
    if(!F.ver){ avisoEncima('Escoge el modelo.'); return false }
    if(!F.cols.length){ avisoEncima('Escoge al menos un color.'); return false }
    if(!F.n){ avisoEncima('Escribe cuántos vehículos trae.'); return false }
    // Candado: no puede haber más colores que vehículos
    if(F.cols.length > F.n){ avisoEncima('Hay más colores que vehículos: ' + F.cols.length + ' colores y ' + F.n + (F.n === 1 ? ' vehículo.' : ' vehículos.')); return false }
    if(edita != null) R.lineas.splice(edita, 1);
    var igual = R.lineas.filter(function(l){ return l.ver === F.ver })[0];
    if(igual){ igual.n += F.n; F.cols.forEach(function(c){ if(igual.cols.indexOf(c) < 0) igual.cols.push(c) }) }
    else if(edita != null) R.lineas.splice(edita, 0, {ver:F.ver, cols:F.cols, n:F.n}); else R.lineas.push({ver:F.ver, cols:F.cols, n:F.n});
    return true;
  }
  function abrirCont(){
    vista = 'cont'; edita = null; F = null;
    m = X.abrirModal(ct ? 'Corregir contenedor' : 'Recibir contenedor', '', '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" id="rcGuardar">' + (ct ? 'Guardar cambios' : 'Guardar contenedor') + '</button>', {sinFoco:true});
    if(R.numero || R.lineas.length) m.dataset.tocado = '1';
    m.onclick = clic; dib();
  }
  function abrirVeh(i){
    vista = 'veh'; edita = i == null ? null : i;
    var l = edita != null ? R.lineas[edita] : null;
    F = l ? {ver:l.ver, cols:l.cols.slice(), n:l.n} : {ver:null, cols:[], n:null};
    m = X.abrirModal(edita != null ? 'Cambiar vehículo' : 'Agregar vehículo', '', '<button class="btn sec" id="rcVolver">Cancelar</button><button class="btn pri" id="rcListo">' + ico('check') + (edita != null ? 'Guardar cambios' : 'Agregar al contenedor') + '</button>', {sinFoco:true});
    m.onclick = clic;
    $('.cerrar', m).onclick = m.previousElementSibling.onclick = abrirCont;
    dib();
    if(!F.ver) abrirModelo();
  }
  function clic(e){
    var t = e.target.closest('button,[data-editar]'); if(!t || !m.contains(t)) return;
    var d = t.dataset; leer();
    if(d.x != null){ X.cerrarModal(); return }
    if(d.campo === 'modelo'){ abrirModelo(); return }
    if(d.campo === 'colores'){ abrirColores(); return }
    if(d.bod){ R.bodega = d.bod; dib() }
    if(d.n){ F.n = Math.max(1, (F.n || 0) + +d.n); var rn = $('#rcN', m); if(rn) rn.value = F.n; dib() }
    if(d.quitar != null){ e.stopPropagation(); R.lineas.splice(+d.quitar, 1); dib(); return }
    if(d.fnew != null){ abrirVeh(); return }
    if(d.editar != null){ abrirVeh(+d.editar); return }
    if(t.id === 'rcVolver') abrirCont();
    if(t.id === 'rcListo'){ if(agregar()) abrirCont() }
    if(t.id === 'rcGuardar'){
      R.numero = String(R.numero || '').trim().toUpperCase();
      if(!R.numero || !R.fecha){ R.err = true; dib(); avisoEncima('Falta: ' + listaY([!R.numero && 'Número de contenedor', !R.fecha && 'Fecha de llegada'].filter(Boolean)) + '.'); return }
      // Punto 5 (17-dic-2026): solo cuentan letras y números (C-900 = c 900 = C900).
      if(S().contenedores.some(function(x){ return x !== ct && x.estado !== 'anulado' && numLimpio(numCont(x)) === numLimpio(R.numero) })){ R.err = true; dib(); avisoEncima('Ya hay un contenedor con ese número.'); return }
      if(!R.lineas.length){ avisoEncima('Agrega al menos un vehículo.'); return }
      var mal = numIsoMal(R.numero);
      if(mal){ X.seguro('Revisa el número', mal, 'Así está bien', function(){ guardarCont(t) }, 'Corregir número', true); return }
      guardarCont(t);
    }
  }
  function guardarCont(t){
      if(ct){
        if(X.hacer('corregirContenedor', ct, {numero:R.numero, llegada:new Date(R.fecha + 'T12:00:00').getTime(), bodega:R.bodega, esperado:R.lineas})){ X.cerrarModal(); X.toast('Contenedor ' + R.numero + ' corregido') }
        return;
      }
      var datos = {tipo:'contenedor', bodega:BOD_SB[R.bodega] || 'bodega1', numero:R.numero, fecha:R.fecha,
        lineas:R.lineas.map(function(l){ var x = B.ver(l.ver); return {modelo_id:x.modelo_id, opciones:x.ops, colores:l.cols.map(function(c){ return +String(c).slice(1) }), n:l.n} })};
      t.disabled = true; t.textContent = 'Guardando…';
      Datos.guardarPedido(datos).then(function(){ X.cerrarModal(); X.toast('Contenedor ' + R.numero + ' guardado'); recordar('contEst', 'revisar'); X.ir('contenedores') },
        function(){ t.disabled = false; t.textContent = 'Guardar contenedor'; avisoEncima('No se guardó. Revisa tu conexión y vuelve a intentar.') });
  }
  document.addEventListener('keydown', function esc2(e){
    if(!m || !m.isConnected){ if(m) document.removeEventListener('keydown', esc2, true); return }
    if(vista === 'veh' && !VEN && e.key === 'Escape'){ e.stopImmediatePropagation(); abrirCont() }
  }, true);
  abrirCont();
}
/* Pieza dañada: lista con buscador, y al final "+ Escribir otra pieza" (22-dic-2026: escrita a mano, la misma pieza quedaba de varias formas).
   Salen las del catálogo y las que ya se escribieron en otros contenedores. */
function escogerPiezaP(actual, propias, fn){
  var vis = {}, lista = [], cl = function(t){ return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim() };
  var mete = function(n){ n = String(n || '').trim(); if(n && cl(n) !== 'piezas danadas' && !vis[cl(n)]){ vis[cl(n)] = n; lista.push(n) } };
  Datos.piezas().forEach(mete); S().contenedores.forEach(function(c){ (c.danos || []).forEach(function(d){ mete(d.pieza) }) }); propias.forEach(mete);
  lista.sort(function(a, b){ return a.localeCompare(b, 'es') });
  var v = document.createElement('div'); v.className = 'np-velo';
  var w = document.createElement('div'); w.className = 'np-ven';
  document.body.appendChild(v); document.body.appendChild(w);
  var cerrar = function(){ v.remove(); w.remove(); document.removeEventListener('keydown', tecla, true) };
  var cab = function(t){ return '<div class="np-vh"><b>' + t + '</b><button class="icb" data-vx>' + ico('x') + '</button></div>' };
  var usar = function(t){ t = String(t || '').replace(/\s+/g, ' ').trim(); if(!t) return; t = vis[cl(t)] || t.charAt(0).toUpperCase() + t.slice(1); cerrar(); fn(t) };
  var ops = function(q){ return lista.filter(function(n){ return cl(n).indexOf(cl(q)) >= 0 }).map(function(n){
    return '<button class="np-op' + (n === actual ? ' on' : '') + '" data-pz="' + esc(n) + '"><span>' + esc(n) + '</span>' + (n === actual ? ico('check') : '') + '</button>' }).join('') +
    '<button class="np-op np-otra" data-otra><span>+ Escribir otra pieza</span></button>' };
  function pintarL(){
    w.innerHTML = cab('¿Qué pieza?') + '<div class="np-vb">' + (lista.length > 8 ? '<input class="np-bus" placeholder="Buscar pieza">' : '') + '<div class="np-ops">' + ops('') + '</div></div>';
    var i = $('.np-bus', w); if(i) i.oninput = function(){ $('.np-ops', w).innerHTML = ops(i.value) };
  }
  function pintarT(t){
    w.innerHTML = cab('Escribe la pieza') + '<div class="np-vb"><input class="np-bus" maxlength="60" value="' + esc(t) + '"><div style="display:flex;justify-content:flex-end;gap:8px"><button class="btn sec" data-volver>Atrás</button><button class="btn pri" data-lista>Listo</button></div></div>';
    $('.np-bus', w).focus();
  }
  function tecla(e){
    if(e.key === 'Escape'){ e.stopImmediatePropagation(); cerrar() }
    if(e.key === 'Enter' && $('[data-lista]', w)){ e.preventDefault(); e.stopImmediatePropagation(); usar($('.np-bus', w).value) }
  }
  document.addEventListener('keydown', tecla, true);
  v.onclick = cerrar;
  w.onclick = function(e){
    var b = e.target.closest('button'); if(!b) return; var d = b.dataset, i = $('.np-bus', w);
    if(d.vx != null) cerrar(); else if(d.pz != null) usar(d.pz); else if(d.otra != null) pintarT(i ? i.value : ''); else if(d.volver != null) pintarL(); else if(d.lista != null) usar(i.value);
  };
  pintarL();
}
// Revisar: cuántos llegaron de cada color (con un solo color basta "Coincide") y las piezas dañadas
function revisarContP(ct, corrige){
  // Las cantidades empiezan en blanco, con el 0 de fondo (pedido del usuario, 15-dic-2026); al corregir, con lo que se contó
  var ya = function(ver, col){ var r = (ct.recibido || []).filter(function(x){ return x.ver === ver && x.col === col })[0]; return r ? r.n : null };
  var rec = ct.esperado.map(function(l){ return {ver:l.ver, esp:l.n, cols:l.cols.map(function(c){ return {col:c, n:corrige ? ya(l.ver, c) : null} })} });
  var danos = corrige ? (ct.danos || []).map(function(d){ return {pieza:d.pieza, n:d.n, reparable:d.reparable !== false} }) : [], motivo = '', errMot = false;
  var m = X.abrirModal((corrige ? 'Corregir revisión ' : 'Revisar contenedor ') + esc(numCont(ct)), '', '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>' + (corrige ? 'Guardar cambios' : 'Guardar revisión') + '</button>', {sinFoco:true});
  function suma(l){ return l.cols.reduce(function(s, c){ return s + (c.n || 0) }, 0) }
  function dib(){
    var h = '<div class="lbl">Vehículos que llegaron</div><div class="grupo">' + rec.map(function(l, i){
      var n = suma(l), uno = l.cols.length === 1;
      var est = uno && l.cols[0].n == null ? '<button class="btn sec chico" data-co="' + i + '">' + ico('check') + 'Coincide</button>'
        : n === l.esp ? '<span class="chip verde">' + ico('check') + n + ' de ' + l.esp + '</span>' : '<span class="chip naranja">Llevas ' + n + ' de ' + l.esp + '</span>';
      return '<div class="rc-l"><div class="fila-h">' + X.silVer(l.ver, uno ? l.cols[0].col : null) + '<div style="flex:1"><b>' + esc(verTxt(l.ver)) + '</b><small>La hoja dice ' + l.esp + ' · ' + esc(coloresTxt(l.cols.map(function(c){ return c.col }))) + '</small></div><div class="der">' + est + '</div></div>' +
        l.cols.map(function(c, j){
          return '<div class="rc-c"><span>' + X.pc(c.col) + esc(B.color(c.col).nombre) + '</span><span class="stepper"><button data-d="' + i + '.' + j + '">−</button><input data-c="' + i + '.' + j + '" value="' + (c.n == null ? '' : c.n) + '" placeholder="0" inputmode="numeric"><button data-u="' + i + '.' + j + '">+</button></span></div>';
        }).join('') + '</div>';
    }).join('') + '</div>';
    h += '<div class="lbl">Piezas dañadas</div><div class="grupo">' + (danos.length ? danos.map(function(d, i){
      return '<div class="campo rc-d"><button class="np-c' + (d.pieza ? ' lleno' : '') + '" data-dp="' + i + '"><small>Pieza</small><span class="np-v">' + esc(d.pieza || 'Escoge') + '</span>' + ico('chevD') + '</button><span class="stepper"><button data-dd="' + i + '">−</button><input data-dn="' + i + '" value="' + (d.n == null ? '' : d.n) + '" placeholder="0" inputmode="numeric"><button data-du="' + i + '">+</button></span>' +
        '<span class="seg">' + [[true, 'Reparable'], [false, 'Irreparable']].map(function(o){ return '<button data-dr="' + i + '" data-rv="' + (o[0] ? 1 : 0) + '" class="' + (d.reparable === o[0] ? 'on' : '') + '">' + o[1] + '</button>' }).join('') + '</span><button class="icb" data-dq="' + i + '" title="Quitar">' + ico('x') + '</button></div>';
    }).join('') : '<div style="padding:14px;color:var(--muted);font-size:14px">No hay piezas dañadas</div>') + '</div>' +
      '<button class="np-add" data-addd>' + ico('plus') + 'Agregar pieza dañada</button>';
    if(corrige) h += '<div class="lbl">¿Por qué se corrige?</div><div class="grupo"><div class="campo' + (errMot && !motivo.trim() ? ' err' : '') + '"><textarea id="rcMot" rows="2" maxlength="300">' + esc(motivo) + '</textarea></div></div>';
    $('.modal-b', m).innerHTML = h;
  }
  m.onclick = function(e){
    var t = e.target.closest('button'); if(!t) return; var d = t.dataset, ij = function(s){ var p = s.split('.'); return rec[+p[0]].cols[+p[1]] };
    if(d.x != null){ X.cerrarModal(); return }
    if(d.co) rec[+d.co].cols[0].n = rec[+d.co].esp;
    if(d.d){ var c = ij(d.d); c.n = Math.max(0, (c.n || 0) - 1) }
    if(d.u){ var c2 = ij(d.u); c2.n = (c2.n || 0) + 1 }
    if(d.addd != null) danos.push({pieza:'', n:null, reparable:null});
    if(d.dp){ var iz = +d.dp; escogerPiezaP(danos[iz].pieza, danos.map(function(x){ return x.pieza }), function(t){ danos[iz].pieza = t; m.dataset.tocado = '1'; dib() }); return }
    if(d.dd) danos[+d.dd].n = Math.max(1, (danos[+d.dd].n || 0) - 1);
    if(d.du) danos[+d.du].n = (danos[+d.du].n || 0) + 1;
    if(d.dr) danos[+d.dr].reparable = d.rv === '1';
    if(d.dq) danos.splice(+d.dq, 1);
    if(d.ok != null){
      if(rec.some(function(l){ return l.cols.length === 1 && l.cols[0].n == null })){ avisoEncima('Falta contar algunos vehículos.'); return }
      // Candado: cada color que dice la hoja debe tener al menos un vehículo contado
      var sinColor = []; rec.forEach(function(l){ l.cols.forEach(function(c){ if(!c.n) sinColor.push(B.color(c.col).nombre + ' (' + B.ver(l.ver).modelo + ')') }) });
      if(sinColor.length){ avisoEncima('La hoja dice que vienen estos colores y no contaste ninguno: ' + sinColor.join(', ') + '.'); return }
      if(danos.some(function(x){ return !x.pieza.trim() })){ avisoEncima('Escoge qué pieza viene dañada.'); return }
      if(danos.some(function(x){ return !x.n })){ avisoEncima('Escribe cuántas piezas vienen dañadas.'); return }
      if(danos.some(function(x){ return x.reparable == null })){ avisoEncima('Escoge si la pieza dañada es Reparable o Irreparable.'); return }
      if(corrige && !motivo.trim()){ errMot = true; dib(); avisoEncima('Escribe por qué se corrige.'); return }
      var recibido = [], faltan = [];
      rec.forEach(function(l){ l.cols.forEach(function(c){ recibido.push({ver:l.ver, col:c.col, n:c.n}) }); var n = suma(l); if(n < l.esp) faltan.push({pieza:'Kit ' + verTxt(l.ver), n:l.esp - n}) });
      if(corrige){ if(X.hacer('corregirRevision', ct, recibido, danos.map(function(x){ return {pieza:x.pieza.trim(), n:x.n, reparable:x.reparable} }), faltan, motivo.trim())){ X.cerrarModal(); X.toast('Revisión del contenedor ' + numCont(ct) + ' corregida') } return }
      if(X.hacer('recibirContenedor', ct, recibido, danos.map(function(x){ return {pieza:x.pieza.trim(), n:x.n, reparable:x.reparable} }), faltan)){ X.cerrarModal(); X.toast('Contenedor ' + numCont(ct) + ' revisado: sus kits ya están en Inventario') }
      return;
    }
    dib();
  };
  m.oninput = function(e){ var i = e.target.dataset; if(i.c){ var p = i.c.split('.'); rec[+p[0]].cols[+p[1]].n = e.target.value === '' ? null : Math.max(0, parseInt(e.target.value, 10) || 0) } if(e.target.id === 'rcMot') motivo = e.target.value; if(i.dn) danos[+i.dn].n = e.target.value === '' ? null : Math.max(1, parseInt(e.target.value, 10) || 1) };
  m.onchange = function(e){ if(e.target.dataset.c) dib() };
  dib();
}

/* ---------- Plan de armado: Hoy · Mañana, lo que se va a armar y las recomendaciones ---------- */
function diaDe(k){ var d = new Date(); if(k === 'manana') d.setDate(d.getDate() + 1); return hoyISO(d) }
function remCorta(v){
  var o = B.ordenDe(v);
  var rem = String(o.remision || '—'); if(o.sucursal && rem.slice(-(o.sucursal.length + 3)) === ' - ' + o.sucursal) rem = rem.slice(0, -(o.sucursal.length + 3));
  if(o.tipo === 'venta') return '<div class="ct-num"><b' + (rem.length > 5 ? ' class="l"' : '') + '>' + esc(rem) + '</b><small>' + esc(o.sucursal || o.vendedor || '') + '</small></div>';
  return '<div class="ct-num"><b class="l st">Para stock</b><small>' + esc(o.sucursal || '') + '</small></div>';
}
function filaPlan(v, der){
  var x = B.ver(v.version);
  return '<div class="fila-h pl-f" data-veh="' + v.id + '">' + remCorta(v) + X.sil(v) + '<div style="min-width:0;flex:1"><b>' + X.pc(v.color) + esc(x.modelo) + ' <span style="font-weight:500;color:var(--muted)">' + esc(x.conf && x.conf !== 'Normal' ? x.conf : '') + '</span></b>' +
    '<small>' + esc(B.color(v.color).nombre) + (v.especial ? ' · Especial: ' + esc(v.especial.caja) : '') + '</small></div><div class="der">' + der + '</div></div>';
}
function fechaLarga(iso){ var d = new Date(iso + 'T12:00:00'); var t = d.toLocaleDateString('es-MX', {weekday:'long', day:'numeric', month:'long'}); return t.charAt(0).toUpperCase() + t.slice(1) }
/* Agregar al plan (pedido del usuario, 15-dic-2026): el mismo formulario de Nuevo pedido, para existencia, y entra al plan del día */
// También puede ser un aditamento para existencia, que entra a Herrería › Por hacer (pedido del usuario, 16-dic-2026)
function agregarAlPlan(dia){
  var sel = null, cuando = dia === 'hoy' ? 'hoy' : 'mañana';
  var QUE = [['vehiculo', 'Vehículo', 'Motocarro o mototaxi', 'truck'], ['aditamento', 'Aditamento', 'Caja, toldo o lo que haga Herrería', 'package']];
  function cuerpo(){
    return '<div class="lbl">¿Qué vas a agregar?</div><div class="esc" style="grid-template-columns:repeat(2,1fr)">' + QUE.map(function(o){
      return '<button class="esc-o' + (sel === o[0] ? ' on' : '') + '" data-apq="' + o[0] + '" style="padding:18px"><span class="ico-g">' + ico(o[3]) + '</span><b style="font-size:16px">' + o[1] + '</b><small>' + o[2] + '</small></button>';
    }).join('') + '</div>';
  }
  var m = X.abrirModal('Agregar al plan de ' + cuando, cuerpo(), '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok disabled>Siguiente</button>', {sinFoco:true});
  m.addEventListener('click', function(e){
    var b = e.target.closest('[data-apq]'); if(!b) return;
    sel = b.dataset.apq; $('.modal-b', m).innerHTML = cuerpo(); $('[data-ok]', m).disabled = false;
  });
  $('[data-x]', m).onclick = X.cerrarModal;
  $('[data-ok]', m).onclick = function(){
    var atras = function(){ agregarAlPlan(dia) };
    if(sel === 'vehiculo') pedidoVehiculo('existencia', {plan:dia, atras:atras});
    else hacerAditamento('existencia', {atras:atras, titulo:'Agregar al plan de ' + cuando + ' · Aditamento'});
  };
}
/* Plan de armado como lista de trabajo del día (16-dic-2026, pedido del usuario): tres columnas.
   Izquierda: kits por modelo y color (hay, programados, libres) y + para existencia.
   Centro: el plan de hoy o mañana; se ordena arrastrando, se quita, se cambia de día y se pasa a armado; lo enviado queda como hecho.
   Derecha: ventas que no han empezado, con su kit, para agregarlas al plan. */
function diasEntre(a, b){ return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / B.DIA) }
function hace(ms){ var d = Math.floor((Date.now() - ms) / B.DIA); return d <= 0 ? 'Hoy' : d === 1 ? '1 día' : d + ' días' }
function nomVer(id){ var x = B.ver(id); return {m:x.modelo, c:x.conf && x.conf !== 'Normal' ? x.conf : ''} }
function quitarDelPlan(v){
  if(!v) return;
  var venta = B.ordenDe(v).tipo === 'venta';
  var m = X.abrirModal('¿Quitar del plan?', X.fichaVeh(v) + '<p class="cf-p">' + (venta ? 'Sale del plan y sigue en <b>Producción › Por armar</b>.' : 'Es para stock: <b>se cancela</b> y su kit queda libre.') + '</p>',
    '<button class="btn sec" data-x>Cancelar</button><button class="btn rojo" data-ok>' + (venta ? 'Sí, quitar' : 'Sí, cancelar') + '</button>', {chico:true});
  $('[data-x]', m).onclick = X.cerrarModal;
  $('[data-ok]', m).onclick = function(){
    var ok = venta ? X.hacer('desprogramar', v) : X.hacer('cancelarStock', v);
    if(ok){ X.cerrarModal(); X.toast(venta ? B.corto(v) + ' se quitó del plan' : 'Se canceló; su kit quedó libre') }
  };
}
// Existencia desde un kit: un pedido de existencia de 1 vehículo y entra al plan de ese día
function alPlanKit(bod, ver, col, dia, btn){
  var x = B.ver(ver);
  // Un solo vehículo por clic: el + se apaga un momento aunque la pantalla se vuelva a pintar (17-dic-2026)
  var llave = bod + '|' + ver + '|' + (col || '');
  if(alPlanKit.ocupado && alPlanKit.ocupado[llave] > Date.now()) return;
  (alPlanKit.ocupado = alPlanKit.ocupado || {})[llave] = Date.now() + 800;
  if(btn){ btn.disabled = true }
  Datos.guardarPedido({tipo:'vehiculo', para:'existencia', bodega:BOD_SB[bod] || 'bodega1', sucursal:null, tomados:[], remision:null, vendedor:null, destino:null, cp:null,
    lineas:[{modelo_id:x.modelo_id, opciones:x.ops, color_id:col ? +String(col).slice(1) : null, n:1, especial:false, aditamentos:[], nota:null}]}).then(function(id){
    var v = B.V('U-P' + id + '-1'); if(v) X.hacer('programar', v, dia);
    X.toast(x.modelo + ' al plan de ' + (dia === 'hoy' ? 'hoy' : 'mañana')); X.pintar();
  }, function(){ if(btn) btn.disabled = false; X.toastError('No se guardó. Revisa tu conexión y vuelve a intentar.') });
}
Vistas.armado = {titulo:'Plan de armado', dibujar:function(c){
  var dia = mem('planDia', 'hoy'); if(dia !== 'manana') dia = 'hoy';
  var hoy = diaDe('hoy'), man = diaDe('manana'), vs = mios(), puede = puedeCapturar(), F = dia === 'hoy' ? hoy : man;
  var bod = X.U().bodega || (X.UI.bodega !== 'todas' ? X.UI.bodega : 'b1');
  // Lo que falta del día (lo de días pasados que no se armó pasa solo a hoy) y lo ya enviado a armado ese día
  var pendDe = function(f){ return vs.filter(function(v){ return v.fase === 'plan' && v.planDia && (v.planDia === f || f === hoy && v.planDia < hoy) }) };
  var hechoDe = function(f){ return vs.filter(function(v){ return v.fase !== 'plan' && v.fase !== 'orden' && (v.armadoDia || v.planDia) === f && v.planOrig }) };
  var pend = pendDe(F).sort(function(a, b){ return (a.planOrden || 0) - (b.planOrden || 0) }), hecho = dia === 'hoy' ? hechoDe(hoy) : [];
  // Aditamentos agregados al plan (16-dic-2026): se pasan a Herrería desde aquí
  var ads = conjuntos().filter(function(t){ return t.planDia });
  var hoyDe = function(ms){ return hoyISO(new Date(ms)) };
  var pendA = function(f){ return ads.filter(function(t){ return t.etapa === 'porhacer' && (t.planDia === f || f === hoy && t.planDia < hoy) }) };
  var aHerr = function(t){ var h = t.hist.filter(function(x){ return x.etapa === 'herreria' && x.de === 'porhacer' && !x.regresa }).pop(); return h ? hoyDe(h.ts) : null };
  var adP = pendA(F), adH = dia === 'hoy' ? ads.filter(function(t){ return t.etapa !== 'porhacer' && aHerr(t) === hoy }) : [];
  var total = pend.length + hecho.length + adP.length + adH.length;
  var nHoy = pendDe(hoy).length + pendA(hoy).length, nMan = pendDe(man).length + pendA(man).length;

  // ---- Izquierda: kits por modelo y color
  var ks = S().kits.filter(function(k){ return (k.estado === 'disponible' || k.estado === 'reservado') && X.alcance({bodega:k.bodega}) }), gr = {}, orden = [];
  ks.forEach(function(k){ var g = k.version + '|' + (k.color || '') + '|' + k.bodega; if(!gr[g]){ gr[g] = {ver:k.version, col:k.color, bod:k.bodega, hay:0, prog:0}; orden.push(g) } gr[g].hay++; if(k.estado === 'reservado') gr[g].prog++ });
  var iv = function(id){ return B.VERS.map(function(v){ return v.id }).indexOf(id) };
  orden.sort(function(a, b){ var A = gr[a], Z = gr[b]; return iv(A.ver) - iv(Z.ver) || B.color(A.col).nombre.localeCompare(B.color(Z.col).nombre) });
  var libresT = orden.reduce(function(s, g){ return s + gr[g].hay - gr[g].prog }, 0);
  var izq = '<section class="pa-col"><header class="pa-h"><b>Kits disponibles</b><span class="pa-n">' + libresT + ' libres</span></header>' +
    '<div class="pa-l">' + (orden.length ? (function(){
      // Por modelo como en Inventario (pedido del usuario, 16-dic-2026): título del modelo, cada versión con su dibujo y un renglón por color con Hay, Prog. y Libres
      var h = '', famAnt = null, verAnt = null;
      orden.forEach(function(g){
        var k = gr[g], x = B.ver(k.ver), lib = k.hay - k.prog;
        if(x.fam !== famAnt){
          if(verAnt) h += '</div>';
          verAnt = null; famAnt = x.fam;
          var tf = orden.filter(function(o){ return B.ver(gr[o].ver).fam === x.fam }).reduce(function(s, o){ return s + gr[o].hay - gr[o].prog }, 0);
          h += '<div class="pa-fam"><span>' + esc(x.fam) + ' <small>' + tf + '</small></span><i>Hay</i><i>Prog.</i><i>Libres</i><i></i></div>';
        }
        if(k.ver !== verAnt){
          if(verAnt) h += '</div>';
          verAnt = k.ver;
          h += '<div class="pa-kv"><div class="pa-kvh">' + X.silVer(k.ver) + '<b>' + esc(x.conf && x.conf !== 'Normal' ? x.conf : x.modelo) + '</b></div>';
        }
        h += '<div class="pa-kc' + (lib ? '' : ' agotado') + '"><span class="pa-col-n">' + (k.col ? X.pc(k.col) + esc(B.color(k.col).nombre) : '<span style="color:var(--muted)">Color en el kit</span>') + '</span>' +
          '<span class="pa-num">' + k.hay + '</span><span class="pa-num m">' + k.prog + '</span><span class="pa-num ' + (lib ? 'v' : 'm') + '">' + lib + '</span>' +
          (puede ? '<button class="icb pa-mas" data-kit="' + g + '" title="Agregar 1 para existencia al plan de ' + (dia === 'hoy' ? 'hoy' : 'mañana') + '"' + (lib ? '' : ' disabled') + '>' + ico('plus') + '</button>' : '<span></span>') + '</div>';
      });
      return h + (verAnt ? '</div>' : '');
    })() : vacio('No hay kits en bodega', '')) + '</div></section>';

  // ---- Centro: el plan del día
  // "Para stock" ya va a la izquierda, en lugar de la remisión: solo las ventas llevan etiqueta (16-dic-2026)
  function tag(v){ return B.ordenDe(v).tipo === 'venta' ? '<span class="chip azul">Venta</span>' : '' }
  // Una tarjeta por vehículo: dibujo grande, datos y, a la derecha, Pasar a armado / Agendar y la ✕ (16-dic-2026)
  function filaP(v){
    var n = nomVer(v.version), atr = v.planOrig && v.planOrig < hoy ? diasEntre(v.planOrig, hoy) : 0;
    var tags = tag(v) + (atr ? '<span class="chip naranja" title="Programado el ' + esc(fechaCorta(v.planOrig)) + '">Pendiente · ' + atr + (atr === 1 ? ' día' : ' días') + '</span>' : '');
    return '<div class="pa-p" draggable="' + (puede ? 'true' : 'false') + '" data-pv="' + v.id + '">' + (puede ? '<span class="pa-grip" title="Arrastra para ordenar">' + ico('grip') + '</span>' : '<span></span>') + remCorta(v) + X.sil(v) +
      '<div class="pa-t"><b>' + esc(n.m) + (n.c ? ' <span>· ' + esc(n.c) + '</span>' : '') + '</b><small>' + X.pc(v.color) + esc(B.color(v.color).nombre) + (v.especial ? ' · Especial' : '') + '</small>' +
      (tags ? '<div class="pa-tags">' + tags + '</div>' : '') + '</div>' +
      (puede ? '<div class="pa-acc"><div class="pa-bts"><button class="btn pri chico" data-armar="' + v.id + '">Pasar a armado</button>' +
        '<button class="btn sec chico" data-dia="' + v.id + '">' + ico('calendar') + (dia === 'hoy' ? 'Agendar para mañana' : 'Agendar para hoy') + '</button></div>' +
        '<button class="icb" data-quitar="' + v.id + '" title="Quitar del plan">' + ico('x') + '</button></div>' : '<span></span>') + '</div>';
  }
  function filaH(v){
    var n = nomVer(v.version), tags = tag(v);
    // Tarjeta compacta para la columna de la derecha (Enviados a armado, 16-dic-2026)
    return '<div class="pa-e" data-veh="' + v.id + '">' + remCorta(v) + X.sil(v) +
      '<div class="pa-t"><b>' + esc(n.m) + (n.c ? ' <span>· ' + esc(n.c) + '</span>' : '') + '</b><small>' + X.pc(v.color) + esc(B.color(v.color).nombre) + '</small>' +
      '<span class="pa-env">' + ico('check') + 'En ' + esc(B.fase(v.fase).corto) + '</span></div></div>';
  }
  function filaA(t){
    var atr = t.planDia < hoy ? diasEntre(t.planDia, hoy) : 0;
    return '<div class="pa-p pa-ad" data-adit="' + t.id + '"><span></span><div class="ct-num"><b class="l st">Para stock</b></div>' + icoAdit(t.nombre) +
      '<div class="pa-t"><b>' + esc(t.nombre) + '</b>' + (t.nota ? '<small>' + esc(t.nota) + '</small>' : '') +
      '<div class="pa-tags"><span class="chip morado">Aditamento</span>' + (atr ? '<span class="chip naranja">Pendiente · ' + atr + (atr === 1 ? ' día' : ' días') + '</span>' : '') + '</div></div>' +
      (puede ? '<div class="pa-acc"><div class="pa-bts"><button class="btn pri chico" data-tacc="' + t.id + '">Pasar a herrería</button>' +
        '<button class="btn sec chico" data-tdia="' + t.id + '">' + ico('calendar') + (dia === 'hoy' ? 'Agendar para mañana' : 'Agendar para hoy') + '</button></div>' +
        '<button class="icb" data-tquitar="' + t.id + '" title="Quitar del plan">' + ico('x') + '</button></div>' : '<span></span>') + '</div>';
  }
  function filaAH(t){
    return '<div class="pa-e" data-adit="' + t.id + '"><div class="ct-num"><b class="l st">Para stock</b></div>' + icoAdit(t.nombre) +
      '<div class="pa-t"><b>' + esc(t.nombre) + '</b><span class="pa-env">' + ico('check') + 'En ' + esc((PASOS_FA.filter(function(p){ return p[0] === t.etapa })[0] || [0, t.etapa])[1]) + '</span></div></div>';
  }
  var pct = total ? Math.round((hecho.length + adH.length) / total * 100) : 0;
  var cen = '<section class="pa-col pa-c"><header class="pa-h pa-h3"><div class="pa-hl">' + seg([['hoy', 'Hoy', null, nHoy], ['manana', 'Mañana', null, nMan]], dia, 'pd') + '<span class="pa-fecha">' + esc(fechaLarga(F)) + '</span></div>' +
    '<div class="pa-hc"></div><div class="pa-hr">' + (puede ? '<button class="btn pri" data-alplankit>' + ico('plus') + 'Agregar aditamento a plan de armado</button>' : '') + '</div>' +
    '</header><div class="pa-dos"><div class="pa-l" id="paLista">' +
    (pend.length || adP.length ? pend.map(filaP).join('') + adP.map(filaA).join('') : '<div class="pa-vacio">' + (hecho.length || adH.length ? 'Todo lo de ' + (dia === 'hoy' ? 'hoy' : 'mañana') + ' ya se envió a armado' : 'Nada en el plan de ' + (dia === 'hoy' ? 'hoy' : 'mañana') + '. Agrega ventas de abajo o kits para stock de la izquierda.') + '</div>') +
    '</div><div class="pa-envs"><div class="pa-envh"><b>Enviados a armado</b>' +
    '<span class="pa-cump"><b>' + (hecho.length + adH.length) + ' de ' + total + '</b> enviadas</span><i class="pa-bar"><em style="width:' + pct + '%"></em></i></div>' +
    '<div class="pa-envl">' + (hecho.length || adH.length ? hecho.map(filaH).join('') + adH.map(filaAH).join('') : '<div class="pa-vacio">Todavía no se envía nada a armado' + (dia === 'hoy' ? ' hoy' : '') + '.</div>') + '</div></div></div></section>';

  // ---- Derecha: ventas que no han empezado; Hay kit = de su color y con el mismo reparto de la Lista (22-dic-2026)
  var conKit = repartirKits(vs);
  var ven = vs.filter(function(v){ return v.fase === 'orden' && B.ordenDe(v).tipo === 'venta' }).sort(function(a, b){ return (B.ordenDe(a).fecha || 0) - (B.ordenDe(b).fecha || 0) });
  var der = '<section class="pa-col"><header class="pa-h"><b>Ventas pendientes</b><span class="pa-n">' + ven.length + '</span></header><div class="pa-l">' +
    (ven.length ? ven.map(function(v){
      var n = nomVer(v.version), o = B.ordenDe(v), hay = conKit[v.id] === 'armar';
      return '<div class="pa-v" data-veh="' + v.id + '">' + remCorta(v) + X.sil(v) + '<div class="pa-t"><b>' + esc(n.m) + '</b>' + (n.c ? '<small>' + esc(n.c) + '</small>' : '') +
        '<small>' + X.pc(v.color) + esc(B.color(v.color).nombre) + '</small><small>' + esc(o.destino || '—') + ' · ' + hace(o.fecha || Date.now()) + '</small></div>' +
        '<div class="pa-vd"><span class="chip ' + (hay ? 'verde' : 'morado') + '">' + (hay ? 'Hay kit' : 'Sin kit') + '</span>' +
        (puede ? '<button class="btn pri chico" data-alplan="' + v.id + '"' + (hay ? '' : ' disabled') + '>' + ico('plus') + (dia === 'hoy' ? 'Hoy' : 'Mañana') + '</button>' : '') + '</div></div>';
    }).join('') : vacio('No hay ventas pendientes', '')) + '</div></section>';

  c.innerHTML = '<div class="pa3">' + izq + '<div class="pa-der">' + cen + der + '</div></div>';
  var ajustar = function(){ var g = $('.pa3', c); if(g && innerWidth >= 1100) g.style.height = Math.max(420, innerHeight - g.getBoundingClientRect().top - 16) + 'px' };
  ajustar(); if(window._paAjustar) removeEventListener('resize', window._paAjustar); window._paAjustar = ajustar; addEventListener('resize', ajustar);

  var cuando = function(){ return dia === 'hoy' ? 'hoy' : 'mañana' };
  $$('[data-pd]', c).forEach(function(b){ b.onclick = function(){ recordar('planDia', b.dataset.pd); X.pintar() } });
  $$('[data-alplankit]', c).forEach(function(b){ b.onclick = function(){ hacerAditamento('existencia', {cancelar:true, atras:X.cerrarModal, titulo:'Agregar aditamento a plan de ' + cuando(), plan:dia}) } });
  $$('[data-kit]', c).forEach(function(b){ b.onclick = function(){ var k = gr[b.dataset.kit]; alPlanKit(k.bod, k.ver, k.col, dia, b) } });
  $$('[data-alplan]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); var v = B.V(b.dataset.alplan); if(X.hacer('programar', v, dia)) X.toast(B.corto(v) + ' al plan de ' + cuando()) } });
  // Quitar del plan pide confirmar; si es para stock, se cancela y su kit queda libre (17-dic-2026)
  $$('[data-quitar]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); quitarDelPlan(B.V(b.dataset.quitar)) } });
  $$('[data-dia]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); var v = B.V(b.dataset.dia), a = dia === 'hoy' ? 'manana' : 'hoy'; if(X.hacer('cambiarDia', v, a)) X.toast(B.corto(v) + ' pasa a ' + (a === 'hoy' ? 'hoy' : 'mañana')) } });
  $$('[data-armar]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); X.ejecutar(B.V(b.dataset.armar), 'iniciar') } });
  $$('[data-tdia]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); var a = dia === 'hoy' ? 'manana' : 'hoy'; if(Pruebas.tallerPlan(b.dataset.tdia, diaDe(a))) X.toast('El aditamento pasa a ' + (a === 'hoy' ? 'hoy' : 'mañana')) } });
  $$('[data-tquitar]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); if(Pruebas.tallerPlan(b.dataset.tquitar, null)) X.toast('Se quitó del plan; sigue en Herrería › Por hacer') } });
  $$('[data-tacc]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); Vistas.confirmarTaller(b.dataset.tacc) } });
  $$('[data-adit]', c).forEach(function(f){ f.onclick = function(e){ if(e.target.closest('button')) return; if(Vistas.fichaAdit) Vistas.fichaAdit(f.dataset.adit) } });
  $$('[data-veh]', c).forEach(function(f){ f.onclick = function(e){ if(e.target.closest('button')) return; X.abrirVeh(f.dataset.veh) } });
  $$('[data-pv]', c).forEach(function(f){ f.onclick = function(e){ if(e.target.closest('button,.pa-grip')) return; X.abrirVeh(f.dataset.pv) } });

  // Ordenar arrastrando: se guarda solo el lugar del que se movió (entre sus vecinos)
  var lista = $('#paLista', c), arr = null;
  if(lista && puede){
    lista.addEventListener('dragstart', function(e){ var f = e.target.closest('[data-pv]'); if(!f) return; arr = f; f.classList.add('arrastra'); e.dataTransfer.effectAllowed = 'move'; try{ e.dataTransfer.setData('text/plain', f.dataset.pv) }catch(_){} });
    lista.addEventListener('dragend', function(){ if(arr) arr.classList.remove('arrastra'); arr = null; $$('.pa-p', lista).forEach(function(x){ x.classList.remove('antes', 'despues') }) });
    lista.addEventListener('dragover', function(e){
      if(!arr) return; var f = e.target.closest('[data-pv]'); e.preventDefault();
      $$('.pa-p', lista).forEach(function(x){ x.classList.remove('antes', 'despues') });
      if(!f || f === arr) return; var r = f.getBoundingClientRect(); f.classList.add(e.clientY < r.top + r.height / 2 ? 'antes' : 'despues');
    });
    lista.addEventListener('drop', function(e){
      if(!arr) return; e.preventDefault();
      var f = e.target.closest('[data-pv]'); if(!f || f === arr) return;
      var r = f.getBoundingClientRect(), antes = e.clientY < r.top + r.height / 2;
      var ids = pend.map(function(v){ return v.id }).filter(function(id){ return id !== arr.dataset.pv }), k = ids.indexOf(f.dataset.pv) + (antes ? 0 : 1);
      var ord = function(id){ return id ? B.V(id).planOrden || 0 : null }, a = ord(ids[k - 1]), z = ord(ids[k]);
      var n = a == null && z == null ? Date.now() : a == null ? z - 1000 : z == null ? a + 1000 : (a + z) / 2;
      X.hacer('ordenPlan', B.V(arr.dataset.pv), n);
    });
  }
}};
})();
