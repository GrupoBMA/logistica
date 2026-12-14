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
    if(B.V(a.id) === a) return {$v:a.id};
    if(B.E(a.id) === a) return {$e:a.id};
    if(contenedor(a.id) === a) return {$c:a.id};
  }
  return a;
}
function des(a){
  if(a && a.$v) return B.V(a.$v);
  if(a && a.$e) return B.E(a.$e);
  if(a && a.$c) return contenedor(a.$c);
  return a;
}
function grabar(accion, args){
  if(P.repitiendo) return;
  Datos.guardarAccion({tipo:'accion', accion:accion, args:args, ts:Date.now()}).catch(function(){
    UIx.toastError('No se guardó. Revisa tu conexión: al volver a abrir la página no va a estar.');
  });
}

/* Herrería: los conjuntos vienen de Datos.crudo.taller. Orden real: Herrería → Pintura → Forrado → Listo */
var SIG = {porhacer:'herreria', herreria:'pintura', pintura:'forrado', forrado:'listo'};
var FASE_VEH = {porhacer:'pendiente', herreria:'herreria', pintura:'pintura', forrado:'forrado', listo:'lista', montado:'montada'};
function fila(id){ id = String(id).replace(/^T-/, ''); return (Datos.crudo.taller || []).filter(function(t){ return String(t.id) === id })[0] }
function vehDe(unidad){ return unidad ? B.S.vehiculos.filter(function(v){ return v.unidad === unidad })[0] : null }
function moverTaller(t, etapa){
  t.etapa = etapa; t.etapa_desde = new Date(Date.now()).toISOString();
  var v = vehDe(t.unidad_id);
  if(v && v.especial){
    v.especial.fase = FASE_VEH[etapa] || etapa; v.especial.desde = Date.now();
    if(etapa === 'listo' && v.fase === 'montaje' && v.estado === 'espera') v.estado = 'pendiente';
  }
}
function avanzarTaller(id){
  var t = fila(id); if(!t) throw 'No se encontró ese aditamento';
  if(t.etapa === 'listo'){ if(!t.sola) throw 'Ya está listo para montar'; moverTaller(t, 'montado'); return 'Entregado' }
  var n = SIG[t.etapa]; if(!n) throw 'Ya no tiene más pasos';
  moverTaller(t, n);
  return n;
}
// Desde la pantalla: avanza, guarda y vuelve a pintar
P.taller = function(id){
  try{ var r = avanzarTaller(id) }catch(e){ UIx.toastError(typeof e === 'string' ? e : e.message); return false }
  grabar('_taller', [id]); B.avisar();
  return r;
};
// Por el vehículo (botón "Avanzar caja")
P.cajaDe = function(v){ var t = (Datos.crudo.taller || []).filter(function(x){ return x.unidad_id === v.unidad })[0]; return t ? P.taller(t.id) : false };

/* Cada acción del sistema se guarda después de hacerse bien */
B.hacer = function(nombre){
  var args = [].slice.call(arguments, 1), guardados = args.map(ser);
  var r = hacerOriginal.apply(null, arguments);
  if(nombre === 'montar' && args[0]){ var t = (Datos.crudo.taller || []).filter(function(x){ return x.unidad_id === args[0].unidad })[0]; if(t) t.etapa = 'montado' }
  grabar(nombre, guardados);
  return r;
};

/* Al leer los datos: vuelve a hacer todo en orden, con la hora en que se hizo */
P.repetir = function(renglones){
  var ahora = Date.now, fallaron = 0;
  P.repitiendo = true; B.bloquear(null);
  (renglones || []).filter(function(p){ return p.tipo === 'accion' }).forEach(function(p){
    Date.now = function(){ return p.ts || ahora() };
    try{
      if(p.accion === '_taller') avanzarTaller(p.args[0]);
      else B.hacer.apply(null, [p.accion].concat((p.args || []).map(des)));
    }catch(e){ fallaron++; console.warn('No se pudo repetir', p.accion, e) }
  });
  Date.now = ahora; P.repitiendo = false;
  if(fallaron) console.warn(fallaron + ' acciones guardadas no se pudieron repetir');
};
})();
