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
    var num = o.num && o.sucursal && o.num.indexOf(o.sucursal + '-') === 0 ? o.num.slice(o.sucursal.length + 1) : o.num;
    // Si la remisión es larga (FACT-13), la letra baja para que se vea completa (pedido del usuario, 12-dic-2026)
    var largo = String(num || '').length, tam = largo >= 7 ? ' l7' : largo === 6 ? ' l6' : '';
    return '<div class="rm grande' + tam + '"><b>' + esc(num) + '</b>' + (abajo ? '<small>' + esc(abajo) + '</small>' : '') + '</div>';
  }
  if(o.tipo !== 'venta') return '<div class="rm otro"><b>' + (o.tipo === 'showroom' ? 'Showroom' : 'Existencia') + '</b>' + (v.parte ? '<small>' + esc(v.parte) + '</small>' : '') + '</div>';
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
      (v.estado === 'bloqueado' ? '<span class="chip rojo">' + ico('lock') + esc(v.problema.motivo) + '</span>' : v.estado === 'trabajo' ? '<span class="chip azul"><span class="d"></span>En trabajo</span>' : v.estado === 'espera' ? '<span class="chip naranja"><span class="d"></span>En espera</span>' : '') +
      (v.prioridad === 'alta' ? '<span class="chip rojo" title="Prioridad">' + ico('star') + '</span>' : '') +
      (s && s.ok && v.estado !== 'bloqueado' ? '<button class="btn pri chico avz" data-acc="' + v.id + '">' + esc(s.texto) + '</button>' : '') +
    '</div></div>';
}
function cabLista(){ return '<div class="lh"><span>Remisión</span><span>Vehículo</span><span>Destino</span><span>Progreso</span><span>Fecha de compra</span><span>Estado</span><span style="text-align:right">Siguiente acción</span></div>' }
function filaLista(v){
  var o = B.ordenDe(v), x = B.ver(v.version);
  return '<div class="lr" data-veh="' + v.id + '">' + remCelda(v, true) +
    '<div class="veh">' + X.sil(v) + '<div style="min-width:0"><b>' + X.pc(v.color) + esc(x.modelo) + ' <span style="font-weight:500;color:var(--muted)">' + esc(x.conf) + '</span>' + (v.prioridad === 'alta' ? '<span style="color:var(--red)" title="Prioridad">' + ico('star') + '</span>' : '') + '</b><small>' + esc(B.color(v.color).nombre) + (v.especial ? ' · ' + esc(v.especial.caja) : '') + '</small></div></div>' +
    '<div class="dest"><b>' + esc(B.destinoDe(v)) + '</b><small>' + B.bodega(v.bodega).nombre + '</small></div>' +
    '<div>' + X.progreso(v) + (v.especial ? '<div style="margin-top:4px;display:flex;align-items:center;gap:6px"><small style="color:var(--muted);font-size:11px">Caja</small>' + X.progresoCaja(v) + '</div>' : '') + '</div>' +
    '<div class="fcompra">' + fechaCompra(o) + '</div><div>' + X.chipEstado(v) + '</div>' +
    '<div class="acc">' + (GRUPO[v.id] === 'espera' ? '<span class="chip morado">' + ico('lock') + 'Esperan piezas</span>' : X.botonAccion(v, true)) + '</div></div>';
}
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
  $('#nuevaOrden', c).onclick = nuevaOrden;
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
  var num = qRem(o.num), solo = o.sucursal && num.indexOf(qRem(o.sucursal) + '-') === 0 ? num.slice(o.sucursal.length + 1) : num;
  return solo.indexOf(q) === 0 || num.indexOf(q) === 0;
}
Vistas.produccion = {titulo:'Producción', dibujar:function(c){
  var vista = mem('prodVistaBod', 'lista'), para = mem('prodPara', 'ventas');
  if(vista === 'flujo') vista = 'lista';
  // La Lista lleva también los pedidos que no han entrado a producción (pedido del usuario, 12-dic-2026); Flujo y Mapa no
  var base = mios().filter(function(v){ return vista === 'lista' || (B.enFlujo(v) && v.fase !== 'orden') });
  GRUPO = repartirKits(base);
  // Ventas = órdenes de cliente; Showroom = showroom y existencia
  var esVenta = function(v){ return B.ordenDe(v).tipo === 'venta' };
  var nVen = base.filter(esVenta).length;
  // Las pestañas Ventas/Showroom solo aplican en Lista; Flujo y Mapa llevan los dos juntos (pedido del usuario, 11-dic-2026)
  var q = qRem(PQ), hallados = q ? base.filter(function(v){ return esRem(v, q) }) : [];
  // Al buscar, la Lista deja solo las remisiones buscadas (sin importar la pestaña Ventas/Showroom)
  var vs = vista !== 'lista' ? base : q ? hallados : base.filter(function(v){ return para === 'showroom' ? !esVenta(v) : esVenta(v) });
  // Todos · En producción · Por armar · Esperan piezas (abre en Todos para que nada se esconda)
  var est = mem('prodEstado', 'todos'), cuentaEst = {todos:0, listo:0, prod:0, armar:0, espera:0, entregado:0};
  vs.forEach(function(v){ var g = grupoDe(v); cuentaEst[g]++; if(g !== 'entregado') cuentaEst.todos++ });
  if(vista === 'lista' && !q) vs = vs.filter(function(v){ var g = grupoDe(v); return est === 'todos' ? g !== 'entregado' : g === est });
  var h = '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">' + seg([['lista', 'Lista', 'list'], ['mapa', 'Mapa', 'map']], vista, 'vista') +
    '<div class="busca busca-rem">' + ico('search') + '<input id="bRem" inputmode="search" placeholder="Remisión" autocomplete="off" value="' + esc(PQ) + '">' +
      (PQ ? '<button class="busca-x" id="bRemX" title="Borrar">' + ico('x') + '</button>' : '') + '</div>' +
    (vista === 'lista' && !q ? seg([['ventas', 'Ventas', null, nVen], ['showroom', 'Showroom', null, base.length - nVen]], para, 'para') : '') +
    (q && vista !== 'lista' ? '<span class="busca-n">' + (hallados.length ? hallados.length + (hallados.length === 1 ? ' vehículo' : ' vehículos') : 'No hay esa remisión') + '</span>' : '') + '</div>';
  if(vista === 'lista') h += '<div class="lst' + (q ? ' sin-menu' : '') + '">' + (q ? '' : menuEst(est, cuentaEst)) + '<div class="lst-d">' +
    (q && !vs.length ? '<div class="lista">' + vacio('No hay esa remisión', 'Revisa el número.') + '</div>' : listaGrupos(vs)) + '</div></div>';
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
  $$('[data-est]', c).forEach(function(b){ b.onclick = function(){ recordar('prodEstado', b.dataset.est); X.pintar() } });
  $$('[data-col]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); var k = b.dataset.col; plegadas[k] = !plegadas[k]; recordar('plegadas', JSON.stringify(plegadas)); X.pintar() } });
  $$('[data-area]', c).forEach(function(b){ b.onclick = function(){ panelArea(b.dataset.area) } });
  $$('.tv', c).forEach(function(t){ t.onkeydown = function(e){ if(e.key === 'Enter') X.abrirVeh(t.dataset.veh) } });
}};
/* Pedidos sin empezar: los kits libres se reparten primero a lo programado, luego a clientes y luego a showroom, por fecha.
   Al que le toca kit queda "Por armar"; al que no (o está marcado esperando piezas), "Esperan piezas". */
var GRUPO = {};
// Orden del menú pedido por el usuario (14-dic-2026); Todos no lleva los entregados
var EST = [['todos','Todos','list'],['listo','Listos para enviar','flag'],['prod','En producción','wrench'],['armar','Por armar','package'],['espera','Esperando piezas','lock'],['entregado','Entregados','check']];
function grupoDe(v){ return !B.enFlujo(v) ? 'entregado' : v.fase === 'listo' ? 'listo' : GRUPO[v.id] || 'prod' }
// Menú de la izquierda de la Lista, como el de la app de Logística (pedido del usuario, 14-dic-2026)
function menuEst(est, n){ return menuLado(EST, est, n, 'est') }
// Menú a la izquierda: [id, nombre, ícono], lo elegido, conteos y el atributo que lo identifica
function menuLado(ops, actual, n, attr){
  return '<nav class="lmenu">' + ops.map(function(e){
    return '<button class="lm-op' + (e[0] === actual ? ' on' : '') + '" data-' + attr + '="' + e[0] + '"><span class="lm-ic">' + ico(e[2]) + '</span><span class="lm-n">' + e[1] + '</span>' + (n[e[0]] == null ? '' : '<span class="lm-c">' + n[e[0]] + '</span>') + '</button>';
  }).join('') + '</nav>';
}
function repartirKits(vs){
  var g = {}, usados = {};
  var pend = vs.filter(function(v){ return v.fase === 'orden' || v.fase === 'plan' });
  pend.sort(function(a, b){
    var A = B.ordenDe(a), Z = B.ordenDe(b);
    return (b.fase === 'plan') - (a.fase === 'plan') || (A.tipo === 'venta' ? 0 : 1) - (Z.tipo === 'venta' ? 0 : 1) || (A.fecha || 0) - (Z.fecha || 0);
  });
  pend.forEach(function(v){
    if(v.estado === 'espera'){ g[v.id] = 'espera'; return }
    var k = B.kitsLibres(v.bodega, v.version, v.color).filter(function(k){ return !usados[k.id] })
      .sort(function(a, b){ return (b.color === v.color) - (a.color === v.color) })[0];
    if(k){ usados[k.id] = 1; g[v.id] = 'armar' } else g[v.id] = 'espera';
  });
  return g;
}
// En Todos van primero los de producción, luego Por armar y al final Esperan piezas, cada grupo con su título
// Sin separar por grupo: el menú de la izquierda filtra. Van como en el Drive, en el orden en que se subieron
// (fecha de compra, luego el número de orden y la parte; pedido del usuario, 14-dic-2026)
function porLlegada(a, b){
  var oa = B.ordenDe(a), ob = B.ordenDe(b);
  return (oa.fecha || 0) - (ob.fecha || 0) || (oa.real || 0) - (ob.real || 0) || String(a.parte || '').localeCompare(String(b.parte || ''), 'es', {numeric:true});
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
    $$('[data-caja]', b).forEach(function(x){ x.onclick = function(e){ e.stopPropagation(); if(X.hacer('caja', B.V(x.dataset.caja))) X.toast('La caja avanzó') } });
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
  var h = '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:12px">' + seg([['venta', 'Ventas', null, cuenta('venta')], ['showroom', 'Showroom', null, cuenta('showroom')], ['existencia', 'Existencia', null, cuenta('existencia')]], PF.tipo, 'tipo') +
    '<span style="flex:1"></span>' + (puedeCapturar ? '<button class="btn pri" id="nuevaOrden">' + ico('plus') + 'Nueva orden</button>' : '') + '</div>' +
    '<div class="rapidos">' + RAP.map(function(x){ return '<button class="rap' + (PF.rap === x[0] ? ' on' : '') + '" data-rap="' + x[0] + '">' + x[1] + ' <span class="n">' + filtrado.filter(x[2]).length + '</span></button>' }).join('') + '</div>' +
    '<div class="filtros"><div class="busca" style="width:260px">' + ico('search') + '<input id="pq" placeholder="Serie, folio, remisión…" value="' + esc(PF.q) + '"></div>' +
      filtroBtn('vend', 'Vendedor', PF.vend) + filtroBtn('suc', 'Sucursal', PF.suc && B.suc(PF.suc).nombre) + filtroBtn('modelo', 'Modelo', PF.modelo) + filtroBtn('dest', 'Destino', PF.dest) +
      filtroBtn('fecha', 'Fecha', PF.fecha && 'Últimos ' + PF.fecha + ' días') +
      (PF.vend || PF.suc || PF.modelo || PF.dest || PF.fecha || PF.q ? '<button class="link" id="limpiar" style="font-size:13px">Quitar filtros</button>' : '') + '</div>' + lista(vs);
  c.innerHTML = h;
  $$('[data-tipo]', c).forEach(function(b){ b.onclick = function(){ PF.tipo = b.dataset.tipo; X.pintar() } });
  $$('[data-rap]', c).forEach(function(b){ b.onclick = function(){ PF.rap = b.dataset.rap; X.pintar() } });
  var nq = $('#nuevaOrden', c); if(nq) nq.onclick = nuevaOrden;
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
function nuevaOrden(){
  var u = X.U(), N = {paso:1, tipo:null, lineas:[], cur:{n:1, acc:[]}, bodega:u.bodega || (X.UI.bodega !== 'todas' ? X.UI.bodega : 'b1'), remision:'', sucursal:null, vendedor:null, destino:null, requerida:null, nota:''};
  var m = X.abrirModal('Nueva orden', '', '<span class="izq" id="noInfo"></span><button class="btn sec" id="noAtras">Cancelar</button><button class="btn pri" id="noSig">Siguiente</button>', {sinFoco:true, pasos:' '});
  function pasos(){ return ['Tipo de orden', 'Vehículos', 'Datos de la orden'].map(function(t, i){ var n = i + 1; return (i ? '<span class="sep"></span>' : '') + '<span class="ps' + (N.paso === n ? ' on' : N.paso > n ? ' ok' : '') + '"><i>' + (N.paso > n ? '✓' : n) + '</i>' + t + '</span>' }).join('') }
  function disp(l, sinEsta){
    var usados = N.lineas.filter(function(x){ return x !== sinEsta && x.ver === l.ver }).reduce(function(s, x){ return s + x.n }, 0);
    return B.kitsLibres(N.bodega, l.ver).length - usados;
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
      h += '<div class="lbl">Modelo</div><div class="esc">' + B.VERS.map(function(v){
        var k = B.kitsLibres(N.bodega, v.id).length;
        return '<button class="esc-o' + (cv.ver === v.id ? ' on' : '') + '" data-ver="' + v.id + '" style="padding:10px">' + X.silVer(v.id, cv.ver === v.id ? cv.col : null) + '<b>' + v.modelo + '</b><small>' + v.conf + ' · ' + (k ? k + ' kits' : '<span style="color:var(--red-t)">sin kits</span>') + '</small></button>';
      }).join('') + '</div>';
      if(x){
        h += '<div class="lbl">Color</div><div class="colores">' + B.COLORES.map(function(cc){ return '<button class="colo' + (cv.col === cc.id ? ' on' : '') + '" data-col="' + cc.id + '" style="background:' + cc.hex + '" title="' + cc.nombre + '"></button>' }).join('') + '</div>' +
          '<div class="lbl">Caja especial</div><div class="pild"><button class="pil' + (!cv.caja ? ' on' : '') + '" data-caja="">Ninguna</button>' + B.CAJAS.map(function(cj){ var no = cj === 'Pipa 1000 L' && x.modelo !== 'MC 300' || x.fam === 'Mototaxis'; return '<button class="pil' + (cv.caja === cj ? ' on' : '') + '" data-caja="' + cj + '"' + (no ? ' disabled title="No va con este modelo"' : '') + '>' + cj + '</button>' }).join('') + '</div>' +
          '<div class="lbl">Accesorios</div><div class="pild">' + B.ACCESORIOS.map(function(a){ return '<button class="pil' + (cv.acc.indexOf(a) >= 0 ? ' on' : '') + '" data-acc2="' + a + '">' + a + '</button>' }).join('') + '</div>' +
          '<div class="lbl">Cantidad</div><div style="display:flex;align-items:center;gap:14px"><span class="stepper"><button data-n="-1">−</button><input id="noN" value="' + cv.n + '" inputmode="numeric"><button data-n="1">+</button></span>' +
          '<button class="btn pri" id="noAdd"' + (cv.col ? '' : ' disabled') + '>' + ico('plus') + 'Agregar a la orden</button></div>';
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
    $('#noSig', m).textContent = N.paso === 3 ? 'Guardar orden' : 'Siguiente';
    $('#noSig', m).disabled = N.paso === 1 && !N.tipo || N.paso === 2 && !N.lineas.length;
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
  m.onclick = function(e){
    var t = e.target.closest('button'); if(!t || !m.contains(t)) return;
    var d = t.dataset, cv = N.cur;
    if(d.t){ N.tipo = d.t; dib() }
    if(d.bod){ N.bodega = d.bod; dib() }
    if(d.ver){ cv.ver = d.ver; if(cv.caja === 'Pipa 1000 L' && B.ver(d.ver).modelo !== 'MC 300') cv.caja = null; dib() }
    if(d.col){ cv.col = d.col; dib() }
    if(d.caja !== undefined){ cv.caja = d.caja || null; dib() }
    if(d.acc2){ var i = cv.acc.indexOf(d.acc2); i >= 0 ? cv.acc.splice(i, 1) : cv.acc.push(d.acc2); dib() }
    if(d.n){ cv.n = Math.max(1, cv.n + +d.n); dib() }
    if(d.quitar){ N.lineas.splice(+d.quitar, 1); dib() }
    if(d.req !== undefined){ N.requerida = d.req ? +d.req : null; dib() }
    if(t.id === 'noAdd'){ var n = Math.max(1, parseInt($('#noN', m).value, 10) || 1);
      var igual = N.lineas.filter(function(l){ return l.ver === cv.ver && l.col === cv.col && l.caja === cv.caja && l.acc.join() === cv.acc.join() })[0];
      if(igual) igual.n += n; else N.lineas.push({ver:cv.ver, col:cv.col, n:n, caja:cv.caja || null, acc:cv.acc.slice()});
      N.cur = {n:1, acc:[]}; dib() }
    if(t.id === 'noAtras'){ if(N.paso === 1) X.cerrarModal(); else { N.paso--; dib() } }
    if(t.id === 'noSig'){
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
    if(o.tipo === 'venta') p += 10; else r.push(o.tipo === 'showroom' ? 'Showroom' : 'Existencia');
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
  var tab = mem('invTabBod', 'kits'), kt = mem('kitTab', 'disponible'), pt = mem('pzTab', 'disponible');
  if(tab !== 'kits' && tab !== 'piezas') tab = 'kits';
  var ks = S().kits.filter(function(k){ return X.alcance({bodega:k.bodega}) });
  var conts = S().contenedores.filter(function(x){ return X.alcance({bodega:x.bodega}) });
  var term = mios().filter(function(v){ return v.fase === 'listo' && B.ordenDe(v).tipo !== 'venta' });
  var h = '<div style="display:flex;gap:12px;align-items:center;margin-bottom:16px;flex-wrap:wrap">' + seg([['kits', 'Kits', null, ks.filter(function(k){ return k.estado === 'disponible' }).length], ['piezas', 'Piezas']], tab, 'it') + '</div>';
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
    h += '<div class="lst">' + menuLado([['disponible', 'Disponibles', 'box'], ['reservado', 'Reservados', 'lock'], ['usado', 'Utilizados', 'check']], kt, nk, 'kt') + '<div class="lst-d">';
    var fams = []; B.VERS.forEach(function(v){ if(fams.indexOf(v.fam) < 0) fams.push(v.fam) });
    // Tarjetas chicas (dibujo a la izquierda) para que quepan todas en una pantalla
    fams.forEach(function(f){
      var vers = B.VERS.filter(function(v){ return v.fam === f }), tot = sub.filter(function(k){ return B.ver(k.version).fam === f }).length;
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
  if(tab === 'term') h += lista(term);
  c.innerHTML = h;
  $$('[data-it]', c).forEach(function(b){ b.onclick = function(){ recordar('invTabBod', b.dataset.it); X.pintar() } });
  $$('[data-kt]', c).forEach(function(b){ b.onclick = function(){ recordar('kitTab', b.dataset.kt); X.pintar() } });
  $$('[data-pt]', c).forEach(function(b){ b.onclick = function(){ recordar('pzTab', b.dataset.pt); X.pintar() } });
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
      llegada:Date.parse(vt.fecha || t.creado) || 0, desde:Date.parse(t.etapa_desde || t.creado) || Date.now()};
  });
}
Vistas.herreriaCuenta = function(){ return conjuntos().filter(function(t){ return t.etapa !== 'montado' }).length };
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
  return '<div class="rm otro"><b>' + (t.para === 'showroom' ? 'Showroom' : 'Existencia') + '</b></div>';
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
var ETQ_H = {venta:['azul', 'Venta'], showroom:['morado', 'Showroom'], existencia:['verde', 'Existencia'], sola:['naranja', 'Se vende solo']};
function filaH(t){
  var x = t.veh ? B.ver(t.veh.version) : null, e = ETQ_H[t.para];
  var btn = t.etapa === 'montado' ? '<span class="chip verde">' + ico('check') + (t.para === 'sola' ? 'Entregado' : 'Montado') + '</span>'
    : t.etapa === 'listo' ? (t.para === 'sola' ? '<button class="btn pri chico" data-hacc="' + t.id + '">Entregar</button>' : '<span class="chip gris">Lista para montar</span>')
    : '<button class="btn pri chico" data-hacc="' + t.id + '">✓ Terminar ' + PASOS_H.filter(function(p){ return p[0] === t.etapa })[0][1].toLowerCase() + '</button>';
  return '<div class="hr-f"' + (t.veh ? ' data-veh="' + t.veh.id + '"' : '') + '>' + remH(t) +
    '<div class="veh">' + dibH(t) + '<div style="min-width:0"><b>' + esc(t.nombre) + '</b><small>' +
      (x ? X.pc(t.veh.color) + esc(x.modelo + ' · ' + B.color(t.veh.color).nombre) : '') + (t.nota ? (x ? ' · ' : '') + esc(t.nota) : '') + '</small></div></div>' +
    '<div><span class="chip ' + e[0] + '">' + e[1] + '</span></div>' +
    '<div class="hr-donde">' + dondeVeh(t) + '</div>' +
    '<div>' + pasosH(t) + '</div><div class="acc">' + btn + '</div></div>';
}
// En el Mapa, Herrería muestra los aditamentos, no los vehículos (pedido del usuario, 14-dic-2026)
Vistas.conjuntosMapa = function(q){
  return conjuntos().filter(function(t){ return t.etapa !== 'montado' && (!q || (t.veh ? esRem(t.veh, q) : String(t.venta.remision || '').toLowerCase().indexOf(q) === 0)) })
    .sort(function(a, b){ return a.llegada - b.llegada || a.real - b.real });
};
Vistas.filaAditMapa = function(t){
  var e = ETQ_H[t.para], x = t.veh ? B.ver(t.veh.version) : null;
  var btn = t.etapa === 'listo' ? (t.para === 'sola' ? '<button class="btn pri chico" data-hacc="' + t.id + '">Entregar</button>' : '<span class="chip gris">Lista para montar</span>')
    : '<button class="btn pri chico" data-hacc="' + t.id + '">✓ Terminar ' + PASOS_H.filter(function(p){ return p[0] === t.etapa })[0][1].toLowerCase() + '</button>';
  return '<div class="mv-f mv-h"' + (t.veh ? ' data-veh="' + t.veh.id + '"' : '') + '>' + remH(t) + dibH(t) +
    '<div class="mv-q"><b>' + esc(t.nombre) + '</b><small><span class="chip ' + e[0] + '">' + e[1] + '</span> ' +
      (x ? X.pc(t.veh.color) + esc(x.modelo + ' · ' + B.color(t.veh.color).nombre) : '') + '</small>' +
      '<small class="hr-donde">' + dondeVeh(t) + '</small>' + pasosH(t) + '</div>' +
    '<div class="mv-a">' + btn + '</div></div>';
};
Vistas.noGuarda = function(){ noGuarda() };
function noGuarda(){ var u = X.U(); X.toastError('Estás viendo como ' + (u ? u.nombre : 'la bodega') + ': aquí todavía no se guarda nada.') }
// Hacer aditamento: qué aditamento, para qué (Showroom con su sucursal o Existencia) y cuántos
function hacerAditamento(){
  var ops = Datos.opcionesAdit(), cars = [], sel = {adit:{}, para:null, suc:null, n:1, nota:''};
  ops.forEach(function(o){ if(cars.indexOf(o.car) < 0) cars.push(o.car) });
  function pild(attr, val, txt, on){ return '<button class="pild' + (on ? ' on' : '') + '" data-' + attr + '="' + esc(val) + '">' + esc(txt) + '</button>' }
  function cuerpo(){
    var h = '<div class="hr-sec"><b>1. ¿Qué aditamento?</b>' + cars.map(function(c){
      return '<div class="hr-car"><small>' + esc(c) + '</small><div class="pilds">' + ops.filter(function(o){ return o.car === c }).map(function(o){ return pild('ad', o.id, o.nombre, sel.adit[c] === o.id) }).join('') + '</div></div>';
    }).join('') + '<div class="hr-car"><small>Nota</small><input class="hr-in" id="hrNota" value="' + esc(sel.nota) + '"></div></div>';
    h += '<div class="hr-sec"><b>2. ¿Para qué?</b><div class="pilds">' + pild('pa', 'showroom', 'Showroom', sel.para === 'showroom') + pild('pa', 'existencia', 'Existencia', sel.para === 'existencia') + '</div></div>';
    if(sel.para === 'showroom') h += '<div class="hr-sec"><b>3. ¿A qué sucursal?</b><div class="pilds">' + B.SUCURSALES.map(function(s){ return pild('su', s.id, s.nombre, sel.suc === s.id) }).join('') + '</div></div>';
    h += '<div class="hr-sec"><b>' + (sel.para === 'showroom' ? '4' : '3') + '. ¿Cuántos?</b><div class="hr-cuantos"><button class="btn sec" data-n="-1">−</button><b>' + sel.n + '</b><button class="btn sec" data-n="1">+</button></div></div>';
    return h;
  }
  var m = X.abrirModal('Hacer aditamento', cuerpo(), '<button class="btn sec" data-x>Cancelar</button><button class="btn pri" data-ok>Guardar</button>', {sinFoco:true});
  function pintarM(){
    var nota = $('#hrNota', m); if(nota) sel.nota = nota.value;
    $('.modal-b', m).innerHTML = cuerpo();
    $$('[data-ad]', m).forEach(function(b){ b.onclick = function(){ var o = ops.filter(function(x){ return String(x.id) === b.dataset.ad })[0]; sel.adit[o.car] = sel.adit[o.car] === o.id ? null : o.id; pintarM() } });
    $$('[data-pa]', m).forEach(function(b){ b.onclick = function(){ sel.para = b.dataset.pa; pintarM() } });
    $$('[data-su]', m).forEach(function(b){ b.onclick = function(){ sel.suc = b.dataset.su; pintarM() } });
    $$('[data-n]', m).forEach(function(b){ b.onclick = function(){ sel.n = Math.max(1, sel.n + +b.dataset.n); pintarM() } });
  }
  pintarM();
  $('[data-x]', m).onclick = X.cerrarModal;
  $('[data-ok]', m).onclick = function(){
    var nota = $('#hrNota', m); if(nota) sel.nota = nota.value.trim();
    var falta = !Object.keys(sel.adit).some(function(k){ return sel.adit[k] }) && !sel.nota ? 'Escoge un aditamento o escribe una nota.'
      : !sel.para ? 'Escoge para qué es.' : sel.para === 'showroom' && !sel.suc ? 'Escoge la sucursal.' : '';
    if(falta){ X.toastError(falta); return }
    X.cerrarModal(); noGuarda();
  };
}
/* Herrería con Lista y Mapa, como Producción (pedido del usuario, 14-dic-2026).
   Lista: Ventas (lo que lleva remisión: venta y lo que se vende solo) o Showroom (showroom y existencia), con el menú por paso.
   Mapa: el taller con sus cuatro pasos y los dibujos de los aditamentos, y a la derecha la lista de un paso a la vez. */
var COL_H = {herreria:'#6C7A91', pintura:'#E7698A', forrado:'#9A6EE0', listo:'#3F9F5D'};
var HSEL = {paso:'herreria', id:null};
function esVentaH(t){ return t.para === 'venta' || t.para === 'sola' }
function listaH(c, ts){
  var est = mem('herrEst', 'todos'), para = mem('herrPara', 'ventas'), n = {todos:0, montado:0};
  var nVen = ts.filter(function(t){ return t.etapa !== 'montado' && esVentaH(t) }).length, nSr = ts.filter(function(t){ return t.etapa !== 'montado' && !esVentaH(t) }).length;
  var del = ts.filter(function(t){ return para === 'ventas' ? esVentaH(t) : !esVentaH(t) });
  PASOS_H.forEach(function(p){ n[p[0]] = 0 });
  del.forEach(function(t){ n[t.etapa] = (n[t.etapa] || 0) + 1; if(t.etapa !== 'montado') n.todos++ });
  var vs = del.filter(function(t){ return est === 'todos' ? t.etapa !== 'montado' : t.etapa === est }).sort(function(a, b){ return a.llegada - b.llegada || a.real - b.real });
  var menu = [['todos', 'Todos', 'list']].concat(PASOS_H, [['montado', 'Montados o entregados', 'check']]);
  return seg([['ventas', 'Ventas', null, nVen], ['showroom', 'Showroom', null, nSr]], para, 'hpara') +
    '<div class="lst" style="margin-top:14px">' + menuLado(menu, est, n, 'hest') + '<div class="lst-d"><div class="lista">' +
    (vs.length ? '<div class="hr-f hr-h"><span>Remisión</span><span>Aditamento</span><span>Para</span><span>Su vehículo</span><span>Pasos</span><span style="text-align:right">Siguiente</span></div>' + vs.map(filaH).join('') : vacio('Nada por aquí', '')) +
    '</div></div></div>';
}
function svgIco(nombre, x, y, t, color){ return ico(nombre).replace('<svg class="i"', '<svg class="i" x="' + x + '" y="' + y + '" width="' + t + '" height="' + t + '" style="color:' + color + ';width:' + t + 'px;height:' + t + 'px"') }
function mapaH(caja, ts){
  var vivos = ts.filter(function(t){ return t.etapa !== 'montado' }).sort(function(a, b){ return a.llegada - b.llegada || a.real - b.real });
  var por = {}; PASOS_H.forEach(function(p){ por[p[0]] = vivos.filter(function(t){ return t.etapa === p[0] }) });
  if(HSEL.id && !vivos.some(function(t){ return t.id === HSEL.id })) HSEL.id = null;
  // Columnas bajitas (pedido del usuario, 14-dic-2026): miden lo que ocupan sus aditamentos (mínimo 3 renglones)
  // y solo crecen hasta lo que cabe en la pantalla; el ancho es fijo y los dibujos van dos por renglón
  var W = 900, x0 = 30, gap = 24, w = (W - 2 * x0 - 3 * gap) / 4, y0 = 40, s = '';
  var cols = 2, cw = (w - 16) / cols, ch = cw * .7, mas = 0;
  PASOS_H.forEach(function(p){ mas = Math.max(mas, por[p[0]].length) });
  var renglones = Math.max(3, Math.ceil(mas / cols)), maxH = mapaH.maxH || 1e9;
  while(renglones > 3 && y0 + 104 + renglones * (ch + 8) + 8 + 120 > maxH) renglones--;
  var h = 104 + renglones * (ch + 8) + 8, H = y0 + h + 130;
  s += '<rect x="6" y="6" width="' + (W - 12) + '" height="' + (H - 12) + '" rx="26" fill="var(--surface)" stroke="#C7C7CC" stroke-width="6"/>';
  // La banda corre abajo de los pasos, de izquierda a derecha, y sale a Montaje
  var by = y0 + h + 50;
  s += '<path class="mv-banda" d="M 20 ' + by + ' H ' + (W - 70) + '"/><path class="mv-flujo" d="M 20 ' + by + ' H ' + (W - 70) + '"/>' +
    '<path d="M ' + (W - 72) + ' ' + (by - 22) + ' l 44 22 l -44 22 z" fill="#1D4049"/>' +
    '<text class="mv-t" x="' + (W - 60) + '" y="' + (by + 52) + '" style="text-anchor:end">A Montaje</text>';
  PASOS_H.forEach(function(p, k){
    var x = x0 + k * (w + gap), col = COL_H[p[0]], on = HSEL.paso === p[0], en = por[p[0]];
    s += '<line x1="' + (x + w / 2) + '" y1="' + (y0 + h) + '" x2="' + (x + w / 2) + '" y2="' + by + '" stroke="#1D4049" stroke-opacity=".85" stroke-width="10"/>';
    s += '<g class="mv-z" data-hmz="' + p[0] + '">' + (on ? '<rect class="mv-halo" x="' + (x - 9) + '" y="' + (y0 - 9) + '" width="' + (w + 18) + '" height="' + (h + 18) + '" rx="26" stroke="' + col + '"/>' : '') +
      '<rect x="' + x + '" y="' + y0 + '" width="' + w + '" height="' + h + '" rx="18" fill="' + col + '" fill-opacity="' + (on ? .2 : .08) + '" stroke="' + col + '" stroke-opacity="' + (on ? 1 : .45) + '" stroke-width="' + (on ? 6 : 2) + '"/>' +
      // Arriba al centro: el ícono con su conteo a un lado y abajo el nombre del paso
      svgIco(p[2], x + w / 2 - 34, y0 + 14, 34, col) +
      '<g transform="translate(' + (x + w / 2 + 20) + ' ' + (y0 + 31) + ')"><circle r="17" fill="' + (en.length ? '#1D1D1F' : '#C7C7CC') + '"/><text class="mv-n" y="6">' + en.length + '</text></g>' +
      '<text class="mv-t" x="' + (x + w / 2) + '" y="' + (y0 + 78) + '" style="text-anchor:middle">' + (p[0] === 'listo' ? 'Para montar' : esc(p[1])) + '</text>';
    var cupo = cols * renglones, ver = en.length > cupo ? en.slice(0, cupo - 1) : en;
    ver.forEach(function(t, i){
      var ax = x + 8 + (i % cols) * cw, ay = y0 + 100 + Math.floor(i / cols) * (ch + 8);
      s += '<g class="mv-v hm-a' + (HSEL.id === t.id ? ' sel' : '') + '" data-ha="' + t.id + '"><rect class="aro" x="' + (ax + 2) + '" y="' + ay + '" width="' + (cw - 4) + '" height="' + ch + '" rx="10"/>' +
        '<rect x="' + (ax + 5) + '" y="' + (ay + 3) + '" width="' + (cw - 10) + '" height="' + (ch - 6) + '" rx="8" fill="var(--surface)"/>' +
        Vistas.svgAdit(t.nombre + (t.venta.remision ? ' · ' + t.venta.remision : ''), ax + 8, ay + 5, cw - 16, ch - 10) + '</g>';
    });
    if(en.length > cupo){ var i2 = cupo - 1; s += '<text class="mv-mas" x="' + (x + 8 + (i2 % cols) * cw + cw / 2) + '" y="' + (y0 + 100 + Math.floor(i2 / cols) * (ch + 8) + ch / 2 + 7) + '">+' + (en.length - ver.length) + '</text>' }
    s += '</g>';
  });
  var k = PASOS_H.map(function(p){ return p[0] }).indexOf(HSEL.paso), P = PASOS_H[k], en = por[HSEL.paso];
  var cab = '<div class="mv-cab"><button class="mv-fl" data-hmp="-1"' + (k ? '' : ' disabled') + '>' + ico('chevL') + '</button>' +
    '<div class="mv-tit">' + ico(P[2]).replace('<svg class="i"', '<svg class="i" style="color:' + COL_H[P[0]] + '"') + '<b>' + esc(P[1]) + '</b><span class="n">' + en.length + '</span></div>' +
    '<button class="mv-fl" data-hmp="1"' + (k < PASOS_H.length - 1 ? '' : ' disabled') + '>' + ico('chevR') + '</button></div>';
  var viejo = caja.querySelector('.mv-filas'), arriba = viejo ? viejo.scrollTop : 0;
  caja.innerHTML = '<div class="mv"><div class="mv-mapa"><svg class="mv-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">' + s + '</svg></div>' +
    '<div class="mv-lado">' + cab + '<div class="mv-filas">' + (en.map(function(t){ return Vistas.filaAditMapa(t).replace('class="mv-f mv-h', 'data-hid="' + t.id + '" class="mv-f mv-h' + (HSEL.id === t.id ? ' sel' : '')) }).join('') ||
      '<div class="vacio-g"><b>Sin aditamentos aquí</b></div>') + '</div></div></div>';
  if(window.MapaLista) MapaLista.medir(caja);
  // La lista más angosta que en Producción, para que el mapa y sus dibujos salgan más grandes
  var mv = caja.querySelector('.mv'); if(window.innerWidth >= 900) mv.style.gridTemplateColumns = 'minmax(0,1fr) ' + (window.innerWidth < 1250 ? 440 : 520) + 'px';
  // Lo más alto que puede ser el plano sin salirse de la pantalla; si cambió, se vuelve a dibujar
  var m = caja.querySelector('.mv-mapa'), mx = m.clientWidth && mv.clientHeight ? Math.round(mv.clientHeight * W / m.clientWidth) : 0;
  if(window.innerWidth >= 900 && mx && Math.abs(mx - (mapaH.maxH || 0)) > 20){ mapaH.maxH = mx; return mapaH(caja, ts) }
  var filasEl = caja.querySelector('.mv-filas'); filasEl.scrollTop = arriba;
  if(HSEL.id){ var r = filasEl.querySelector('[data-hid="' + HSEL.id + '"]'); if(r) r.scrollIntoView({block:'nearest'}) }
  caja.querySelector('.mv').onclick = function(e){
    if(e.target.closest('[data-hacc]')){ e.stopPropagation(); noGuarda(); return }
    var a = e.target.closest('[data-ha]');
    if(a){ var t = vivos.filter(function(x){ return x.id === a.dataset.ha })[0]; HSEL.id = HSEL.id === t.id ? null : t.id; HSEL.paso = t.etapa; mapaH(caja, ts); return }
    var fl = e.target.closest('[data-hmp]');
    if(fl){ var n2 = k + +fl.dataset.hmp; if(n2 >= 0 && n2 < PASOS_H.length){ HSEL.paso = PASOS_H[n2][0]; HSEL.id = null; mapaH(caja, ts) } return }
    var z = e.target.closest('[data-hmz]');
    if(z && HSEL.paso !== z.dataset.hmz){ HSEL.paso = z.dataset.hmz; HSEL.id = null; mapaH(caja, ts) }
  };
  filasEl.onmouseover = function(e){ var r = e.target.closest('[data-hid]'); marcarH(caja, r && r.dataset.hid) };
  filasEl.onmouseleave = function(){ marcarH(caja, null) };
}
function marcarH(caja, id){
  [].forEach.call(caja.querySelectorAll('.hm-a.hi'), function(g){ g.classList.remove('hi') });
  if(id){ var g = caja.querySelector('.hm-a[data-ha="' + id + '"]'); if(g) g.classList.add('hi') }
}
// ← → cambian de paso en el mapa de Herrería
document.addEventListener('keydown', function(e){
  var caja = document.getElementById('hmBod'); if(!caja || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;
  var k = PASOS_H.map(function(p){ return p[0] }).indexOf(HSEL.paso) + (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0);
  if(k >= 0 && k < PASOS_H.length && PASOS_H[k][0] !== HSEL.paso){ HSEL.paso = PASOS_H[k][0]; HSEL.id = null; mapaH(caja, conjuntos()) }
});
var tResH = 0;
window.addEventListener('resize', function(){ clearTimeout(tResH); tResH = setTimeout(function(){ var c = document.getElementById('hmBod'); if(c) mapaH(c, conjuntos()) }, 120) });
Vistas.herreria = {titulo:'Herrería', dibujar:function(c){
  var vista = mem('herrVista', 'lista'), ts = conjuntos();
  c.innerHTML = '<div class="hr-top">' + seg([['lista', 'Lista', 'list'], ['mapa', 'Mapa', 'map']], vista, 'hvista') +
    '<button class="btn pri" data-hnuevo>' + ico('plus') + 'Hacer aditamento</button></div>' +
    (vista === 'mapa' ? '<div id="hmBod"></div>' : listaH(c, ts));
  $$('[data-hvista]', c).forEach(function(b){ b.onclick = function(){ recordar('herrVista', b.dataset.hvista); X.pintar() } });
  $$('[data-hpara]', c).forEach(function(b){ b.onclick = function(){ recordar('herrPara', b.dataset.hpara); X.pintar() } });
  $$('[data-hest]', c).forEach(function(b){ b.onclick = function(){ recordar('herrEst', b.dataset.hest); X.pintar() } });
  $$('[data-hacc]', c).forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); noGuarda() } });
  $('[data-hnuevo]', c).onclick = hacerAditamento;
  if(vista === 'mapa') mapaH($('#hmBod', c), ts);
}};
})();
