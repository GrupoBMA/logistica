/* Página de pruebas: todo se guarda (pedido del usuario, 14-dic-2026: "como si ya tuviera la aplicación en blanco y ya
   estuviera metiendo datos"). Cada acción (pasar a armado, terminar, revisión, reparación, Herrería, montaje, embarques…)
   se guarda como un renglón en logistica.prueba_pedidos (tipo 'accion', aparte de todo lo demás). Al abrir la página se
   leen los pedidos y se vuelven a hacer las acciones en orden, con su hora original. */
(function(){
'use strict';
var B = window.BMA;
var P = window.Pruebas = {repitiendo:false};
var hacerOriginal = B.hacer;

function contenedor(id){ return B.S.contenedores.filter(function(c){ return c.id === id })[0] }
// Los vehículos, embarques y contenedores se guardan por su id
function ser(a){
  if(a && typeof a === 'object' && !Array.isArray(a) && a.id){
    // Por su id, no por ser el mismo objeto: la lista se vuelve a leer sola mientras hay una ventana abierta
    if(a.fase && B.V(a.id)) return {$v:a.id};
    if(a.vehiculos && B.E(a.id)) return {$e:a.id};
    if(a.esperado && contenedor(a.id)) return {$c:a.id};
  }
  return a;
}
function des(a){
  if(a && a.$v) return B.V(a.$v);
  if(a && a.$e) return B.E(a.$e);
  if(a && a.$c) return contenedor(a.$c);
  return a;
}
// fase: en cuál estaba el vehículo; si al repetir ya no está ahí, otra persona lo movió antes y no se repite
function grabar(accion, args, fase){
  if(P.repitiendo) return;
  var u = window.UIx && UIx.U ? UIx.U() : null;
  Datos.guardarAccion({tipo:'accion', accion:accion, args:args, fase:fase || undefined, ts:Date.now(), quien:UIx.UI && UIx.UI.persona ? UIx.UI.persona.nombre : u ? u.nombre : ''}).catch(function(){
    UIx.toastError('No se guardó. Revisa tu conexión: al volver a abrir la página no va a estar.');
  });
}

/* Herrería: los conjuntos vienen de Datos.crudo.taller. Orden real: Herrería → Pintura → Forrado → Listo */
var SIG = {porhacer:'herreria', herreria:'pintura', pintura:'forrado', forrado:'listo'};
var ANT = {herreria:'porhacer', pintura:'herreria', forrado:'pintura', listo:'forrado', montado:'listo', inventario:'listo'};
var FASE_VEH = {porhacer:'pendiente', herreria:'herreria', pintura:'pintura', forrado:'forrado', listo:'lista', montado:'montada'};
function fila(id){ id = String(id).replace(/^T-/, ''); return (Datos.crudo.taller || []).filter(function(t){ return String(t.id) === id })[0] }
function vehDe(unidad){ return unidad ? B.S.vehiculos.filter(function(v){ return v.unidad === unidad })[0] : null }
function moverTaller(t, etapa, regresa){
  // Historial de pasos (pedido del usuario, 14-dic-2026)
  var u = window.UIx && UIx.U ? UIx.U() : null;
  (t.hist = t.hist || []).push({etapa:etapa, de:t.etapa, regresa:!!regresa, ts:Date.now(), quien:P.repitiendo ? P.quienRep || '' : u ? u.nombre : ''});
  t.etapa = etapa; t.etapa_desde = new Date(Date.now()).toISOString();
  var v = vehDe(t.unidad_id);
  if(v && v.especial){
    v.especial.fase = FASE_VEH[etapa] || etapa; v.especial.desde = Date.now();
    if(etapa === 'listo' && v.fase === 'montaje' && v.estado === 'espera') v.estado = 'pendiente';
    if(regresa && etapa !== 'listo' && v.fase === 'montaje' && v.estado === 'pendiente') v.estado = 'espera';
  }
}
function avanzarTaller(id){
  var t = fila(id); if(!t) throw 'No se encontró ese aditamento';
  if(t.etapa === 'listo'){
    // Sin vehículo (showroom o existencia): pasa a Inventario (pedido del usuario, 15-dic-2026)
    if(!t.sola && !t.unidad_id){ moverTaller(t, 'inventario'); return 'inventario' }
    if(!t.sola) throw 'Ya está listo para montar'; moverTaller(t, 'montado'); return 'Entregado' }
  var n = SIG[t.etapa]; if(!n) throw 'Ya no tiene más pasos';
  moverTaller(t, n);
  return n;
}
// Regresar al paso anterior (para corregir un error)
function regresarTaller(id){
  var t = fila(id); if(!t) throw 'No se encontró ese aditamento';
  if(t.etapa === 'montado' && !t.sola) throw 'Ya se montó: se regresa desde el vehículo';
  var n = ANT[t.etapa]; if(!n) throw 'Ya está en el primer paso';
  moverTaller(t, n, true);
  return n;
}
P.tallerAtras = function(id){
  if(solo()) return false;
  try{ var r = regresarTaller(id) }catch(e){ UIx.toastError(typeof e === 'string' ? e : e.message); return false }
  grabar('_tallerAtras', [id]); B.avisar();
  return r;
};
// Aditamento del Plan de armado: cambiar de día o quitarlo del plan (dia = null); sigue en Herrería › Por hacer (16-dic-2026)
function planTaller(id, dia){ var t = fila(id); if(!t) throw 'No se encontró ese aditamento'; if(t.etapa !== 'porhacer') throw 'Ya pasó a Herrería'; t.planDia = dia || null }
P.tallerPlan = function(id, dia){
  if(solo()) return false;
  try{ planTaller(id, dia) }catch(e){ UIx.toastError(typeof e === 'string' ? e : e.message); return false }
  grabar('_tallerPlan', [id, dia || null]); B.avisar();
  return true;
};
P.anteriorTaller = function(t){ return t.etapa === 'montado' && !t.sola ? null : ANT[t.etapa] || null };
// Desde la pantalla: avanza, guarda y vuelve a pintar
function solo(){ if(window.EN_VIVO && Datos.cuenta.ver){ UIx.toastError('Aquí solo consultas: no se guarda nada.'); return true } return false }
P.taller = function(id){
  if(solo()) return false;
  var de = (fila(id) || {}).etapa;
  try{ var r = avanzarTaller(id) }catch(e){ UIx.toastError(typeof e === 'string' ? e : e.message); return false }
  grabar('_taller', [id], de); B.avisar();
  return r;
};
// Por el vehículo (botón "Avanzar caja")
P.cajaDe = function(v){ var t = (Datos.crudo.taller || []).filter(function(x){ return x.unidad_id === v.unidad })[0]; return t ? P.taller(t.id) : false };

/* Cada acción del sistema se guarda después de hacerse bien */
B.hacer = function(nombre){
  var args = [].slice.call(arguments, 1), guardados = args.map(ser), fase0 = args[0] && args[0].fase || null;
  // La versión de ahora del vehículo, por si la lista se volvió a leer con la ventana abierta
  args = args.map(function(a, i){ return guardados[i] !== a ? des(guardados[i]) : a });
  if(fase0 && args[0].fase !== fase0) throw 'Este vehículo ya cambió: ahora está en ' + (B.fase(args[0].fase) || {}).nombre;
  // Al montar, el aditamento queda montado antes de volver a pintar (así se ve viajar a Montaje antes que el vehículo)
  var t = nombre === 'montar' && args[0] ? (Datos.crudo.taller || []).filter(function(x){ return x.unidad_id === args[0].unidad })[0] : null, antes = t && t.etapa;
  if(t) t.etapa = 'montado';
  // Si un especial regresa de Revisión final a Montaje, su aditamento vuelve a "Para montar" (pedido del usuario, 14-dic-2026)
  var v0 = nombre === 'regresar' ? args[0] : null, tr = null, guarda = null;
  if(v0 && v0.especial && v0.fase === 'final'){
    tr = (Datos.crudo.taller || []).filter(function(x){ return x.unidad_id === v0.unidad && x.etapa === 'montado' })[0];
    if(tr){ guarda = {etapa:tr.etapa, desde:tr.etapa_desde, n:(tr.hist || []).length, fase:v0.especial.fase, edesde:v0.especial.desde}; moverTaller(tr, 'listo', true) }
  }
  try{ var r = hacerOriginal.apply(null, [nombre].concat(args)) }catch(e){
    if(t) t.etapa = antes;
    if(tr){ tr.etapa = guarda.etapa; tr.etapa_desde = guarda.desde; tr.hist.length = guarda.n; v0.especial.fase = guarda.fase; v0.especial.desde = guarda.edesde }
    throw e;
  }
  if(t){ var u = window.UIx && UIx.U ? UIx.U() : null; (t.hist = t.hist || []).push({etapa:'montado', de:antes, ts:Date.now(), quien:P.repitiendo ? P.quienRep || '' : u ? u.nombre : ''}) }
  grabar(nombre, guardados, fase0);
  return r;
};

/* Al leer los datos: vuelve a hacer todo en orden, con la hora en que se hizo */
P.repetir = function(renglones){
  var ahora = Date.now, fallaron = 0;
  P.repitiendo = true; B.bloquear(null);
  // En vivo cuenta el orden y la hora de la base, no el reloj de cada aparato
  var hora = function(p){ return window.EN_VIVO && p.creado ? Date.parse(p.creado) : p.ts || 0 };
  // En el orden en que se hicieron (por su hora), no en el que llegaron: dos guardados casi juntos pueden llegar al revés (15-dic-2026)
  (renglones || []).filter(function(p){ return p.tipo === 'accion' }).map(function(p, i){ return {p:p, i:i} })
    .sort(function(a, b){ return (window.EN_VIVO ? 0 : (a.p.ts || 0) - (b.p.ts || 0)) || a.i - b.i }).map(function(x){ return x.p }).forEach(function(p){
    Date.now = function(){ return hora(p) || ahora() }; P.quienRep = p.quien;
    try{
      if(p.accion === '_taller'){ var tt = fila(p.args[0]); if(p.fase && tt && tt.etapa !== p.fase) throw 'Ya se había movido'; avanzarTaller(p.args[0]) }
      else if(p.accion === '_tallerAtras') regresarTaller(p.args[0]);
      else if(p.accion === '_tallerPlan') planTaller(p.args[0], p.args[1]);
      else {
        var as = (p.args || []).map(des);
        if(p.fase && as[0] && as[0].fase !== p.fase) throw 'Ya se había movido';
        if((p.args || [])[0] && p.args[0].$v && !as[0]) throw 'Ese vehículo ya no está';
        B.hacer.apply(null, [p.accion].concat(as));
      }
    }catch(e){ fallaron++; console.warn('No se pudo repetir', p.accion, e) }
  });
  Date.now = ahora; P.repitiendo = false;
  if(window.EN_VIVO && Datos.cuenta.ver) B.bloquear('Aquí solo consultas: no se guarda nada.');
  if(fallaron) console.warn(fallaron + ' acciones guardadas no se pudieron repetir');
};
})();
