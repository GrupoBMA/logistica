/* Grupo BMA — Operaciones · reglas del negocio sobre los datos reales (los carga datos.js desde Supabase).
   Todo vive en un solo estado (S); todas las pantallas leen de él. */
(function(){
'use strict';
var HORA = 3600e3, DIA = 24 * HORA;

/* ---------- Catálogos ---------- */
var BODEGAS = [
  {id:'b1', nombre:'Bodega 1', apodo:'Granja', cap:6},
  {id:'b2', nombre:'Bodega 2', apodo:'Tlajomulco', cap:5}
];


var COLORES = [];
var VERS = [];
var CAJAS = ['Caja seca', 'Caja venta', 'Food truck', 'Garrafonero', 'Pipa 1000 L'];
var ACCESORIOS = ['Toldo', 'Parrilla', 'Defensa'];

var SUCURSALES = [];
var DESTINOS = [];

/* Fases del vehículo: id, nombre, nombre corto, ícono, horas objetivo */
var FASES = [
  {id:'orden', nombre:'Pedido sin programar', corto:'Pedido', ico:'inbox', obj:48},
  {id:'plan', nombre:'Programado', corto:'Programado', ico:'calendar', obj:24},
  {id:'armado', nombre:'Armado', corto:'Armado', ico:'wrench', obj:24},
  {id:'revision', nombre:'Revisión, mecánica y activación', corto:'Revisión', ico:'clipboard', obj:8},
  {id:'reparacion', nombre:'Reparación', corto:'Reparación', ico:'hammer', obj:24, cond:true},
  {id:'pintura', nombre:'Detallado y pintura', corto:'Pintura', ico:'brush', obj:24},
  {id:'montaje', nombre:'Montaje', corto:'Montaje', ico:'box', obj:8, cond:true},
  {id:'final', nombre:'Revisión final', corto:'Rev. final', ico:'shield', obj:4},
  {id:'listo', nombre:'Listo', corto:'Listo', ico:'flag', obj:72},
  {id:'embarcado', nombre:'Embarcado', corto:'Embarcado', ico:'truck', obj:0},
  {id:'entregado', nombre:'Entregado', corto:'Entregado', ico:'check', obj:0},
  {id:'inventario', nombre:'Inventario', corto:'Inventario', ico:'layers', obj:0},
  {id:'cancelado', nombre:'Cancelado', corto:'Cancelado', ico:'x', obj:0}
];
var FASES_CAJA = [
  {id:'pendiente', nombre:'Pendiente de fabricación', corto:'Pendiente', ico:'inbox', obj:24},
  {id:'herreria', nombre:'Herrería', corto:'Herrería', ico:'anvil', obj:24},
  {id:'forrado', nombre:'Forrado', corto:'Forrado', ico:'scissors', obj:16},
  {id:'pintura', nombre:'Pintura', corto:'Pintura', ico:'brush', obj:16},
  {id:'lista', nombre:'Caja lista', corto:'Lista', ico:'package', obj:0},
  {id:'montada', nombre:'Montada', corto:'Montada', ico:'check', obj:0}
];
var ESTADOS = {
  pendiente:{nombre:'Pendiente', color:''}, trabajo:{nombre:'En trabajo', color:'azul'},
  espera:{nombre:'En espera', color:'naranja'}, bloqueado:{nombre:'Bloqueado', color:'rojo'},
  completado:{nombre:'Completado', color:'verde'}
};
var MOTIVOS = ['Falta refacción', 'Pieza dañada', 'No pasó la revisión', 'Esperando caja especial', 'Falta personal', 'Esperando autorización', 'Otro'];
var CHECK_REV = [
  {t:'Frenos delanteros y traseros', crit:true}, {t:'Luces y direccionales', crit:true}, {t:'Motor enciende y acelera bien', crit:true},
  {t:'Dirección y suspensión', crit:true}, {t:'Llantas y presión'}, {t:'Batería y activación', crit:true}, {t:'Sin fugas de aceite o gasolina', crit:true}
];
var CHECK_FINAL = [
  {t:'Pintura sin raspones'}, {t:'Accesorios completos', crit:true}, {t:'Caja bien montada (especiales)', crit:true},
  {t:'Llaves y documentos', crit:true}, {t:'Limpieza'}
];
var PERSONAS = [];
var USUARIOS = [
  {id:'carlos', nombre:'Carlos', rol:'gerente', ini:'C', color:'#AF52DE', detalle:'Gerente operativo'},
  {id:'bodega1', nombre:'Bodega 1 · Granja', rol:'bodega', bodega:'b1', ini:'B1', color:'#5B7FB8', detalle:'Encargado de bodega'},
  {id:'bodega2', nombre:'Bodega 2', rol:'bodega', bodega:'b2', ini:'B2', color:'#B8925B', detalle:'Encargado de bodega'}
];
/* Posición de cada área en el mapa (columna, fila, ancho, alto en una rejilla de 12 columnas); se puede cambiar en Ajustes */
var MAPA = {
  recepcion:[1,1,2,2], kits:[3,1,3,1], pedidos:[6,1,2,1], plan:[8,1,2,1], herreria:[10,1,3,2],
  armado:[3,2,3,1], revision:[6,2,4,1],
  reparacion:[1,3,2,1], pintura:[3,3,4,2], montaje:[7,3,3,1], final:[10,3,3,1],
  listo:[7,4,6,1]
};

/* ---------- Utilidades ---------- */
function rnd(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; } }
function ver(id){ return VERS.filter(function(v){ return v.id === id })[0] || {id:id, modelo:'?', conf:'', fam:'Otros', fig:'motocarro', ops:[]} }
var SIN_COLOR = {id:null, nombre:'Sin color', hex:null};
function color(id){ return COLORES.filter(function(c){ return c.id === id })[0] || SIN_COLOR }
function fase(id){ return FASES.filter(function(f){ return f.id === id })[0] }
function faseCaja(id){ return FASES_CAJA.filter(function(f){ return f.id === id })[0] }
function bodega(id){ return BODEGAS.filter(function(b){ return b.id === id })[0] }
function suc(id){ return SUCURSALES.filter(function(s){ return s.id === id })[0] || (id ? {id:id, nombre:id} : null) }
function persona(id){ return PERSONAS.filter(function(p){ return p.id === id })[0] }

/* ---------- Estado vacío: los datos llegan de Supabase (datos.js) ---------- */
function vacio(){
  var S = {version:3, creado:Date.now(), seq:{veh:0, ord:0, emb:0, prob:0, cont:0, kit:0, ruta:0},
    vehiculos:[], ordenes:[], kits:[], contenedores:[], rutas:[], embarques:[], bitacora:[], fotos:{},
    objetivos:{}, capacidad:{b1:6, b2:5}, motivos:MOTIVOS.slice(), mapa:JSON.parse(JSON.stringify(MAPA)), showroom:{}};
  FASES.forEach(function(f){ S.objetivos[f.id] = f.obj });
  FASES_CAJA.forEach(function(f){ S.objetivos['caja_' + f.id] = f.obj });
  return S;
}
function serieNueva(verId, R){
  // En vivo no se inventa: la serie se escribe al terminar armado (28-dic-2026)
  if(window.EN_VIVO) return null;
  var pre = {'150s':'L5Y15', '150c':'L5Y15', '200s':'L5Y20', '200c':'L5Y20', '300d':'L5Y30', '300h':'L5Y30', '300cc':'L5Y3C', '350':'L5Y35', 'mt200':'L5T20'}[verId] || 'L5Y00';
  return pre + 'A' + String(Math.floor((R ? R() : Math.random()) * 900000) + 100000);
}

/* ---------- Estado ---------- */
var S = vacio();
function guardar(){}
function restablecer(){ return S }
function ponerS(n){ S = n }

/* ---------- Lecturas ---------- */
function V(id){ return S.vehiculos.filter(function(v){ return v.id === id })[0] }
function O(id){ return S.ordenes.filter(function(o){ return o.id === id })[0] }
function E(id){ return S.embarques.filter(function(e){ return e.id === id })[0] }
function ruta(id){ return S.rutas.filter(function(r){ return r.id === id })[0] }
function rutaDe(destino){ return S.rutas.filter(function(r){ return r.destinos.indexOf(destino) >= 0 })[0] || null }
function ordenDe(v){ return O(v.orden) }
function destinoDe(v){ var o = ordenDe(v); return o.tipo === 'existencia' ? 'Existencia en bodega' : o.destino }
function horasEn(v){ return (Date.now() - v.desde) / HORA }
function objetivo(faseId){ return S.objetivos[faseId] || 0 }
function atraso(v){
  // 0 = a tiempo, 1 = pasó el objetivo, 2 = más del doble
  var o = objetivo(v.fase); if(!o || v.fase === 'embarcado' || v.fase === 'entregado') return 0;
  var h = horasEn(v); return h > 2 * o ? 2 : h > o ? 1 : 0;
}
function enFlujo(v){ return v.fase !== 'cancelado' && v.fase !== 'embarcado' && v.fase !== 'entregado' && v.fase !== 'inventario' }
function enProduccion(v){ return ['armado', 'revision', 'reparacion', 'pintura', 'montaje', 'final'].indexOf(v.fase) >= 0 }
function nombreVeh(v){ var x = ver(v.version); return x.modelo + ' · ' + x.conf }
function etiqueta(v){
  var o = ordenDe(v);
  var parte = v.parte ? ' (' + v.parte + ')' : '';
  if(o.tipo === 'venta') return 'Rem. ' + o.remision + parte;
  if(o.tipo === 'showroom') return (v.serie || 'Showroom') + (o.sucursal ? ' · ' + (suc(o.sucursal) || {}).nombre : '');
  return v.serie || 'Existencia';
}
function corto(v){ var o = ordenDe(v); return o.tipo === 'venta' ? 'Rem. ' + o.remision + (v.parte ? ' (' + v.parte + ')' : '') : v.serie || (o.tipo === 'showroom' ? 'Showroom' : 'Existencia') }
function isoDia(ms){ var d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
function kitsLibres(b, verId, col){
  var x = verId ? ver(verId) : null;
  return S.kits.filter(function(k){
    if(k.estado !== 'disponible' || (b && k.bodega !== b)) return false;
    if(x){ var kv = ver(k.version); if(kv.modelo_id !== x.modelo_id || !kv.ops.every(function(o){ return x.ops.indexOf(o) >= 0 })) return false }
    return !col || !k.color || k.color === col;
  });
}
/* Fases que recorre un vehículo (para el progreso): reparación y montaje solo si aplican */
function recorrido(v){
  var c = ['armado', 'revision'];
  if(v.fase === 'reparacion' || v.historial.some(function(h){ return h.fase === 'reparacion' })) c.push('reparacion');
  c.push('pintura');
  if(v.especial) c.push('montaje');
  c.push('final', 'listo');
  return c;
}
var ORDEN_F = FASES.map(function(f){ return f.id });
function antesDe(a, b){ return ORDEN_F.indexOf(a) < ORDEN_F.indexOf(b) }

/* Serie escogida al terminar armado (28-dic-2026): el vehículo se queda con el kit de esa serie. Si el kit estaba apartado
   para otro, se intercambian; si la serie no es de ningún kit, el suyo queda libre otra vez (si se sabía su serie). */
function kitPorSerie(b, serie){ return S.kits.filter(function(k){ return k.serie === serie && k.bodega === b })[0] }
function seriesPara(v){
  return S.kits.filter(function(k){ return k.serie && k.bodega === v.bodega && k.version === v.version && (k.estado !== 'usado' || k.vehiculo === v.id) && !S.vehiculos.some(function(x){ return x.serie === k.serie && x.id !== v.id }) })
    .sort(function(a, b){ return (b.color === v.color) - (a.color === v.color) || String(a.serie).localeCompare(b.serie) });
}
function tomarKit(v, serie){
  var mio = S.kits.filter(function(k){ return k.id === v.kit })[0], k = kitPorSerie(v.bodega, serie);
  if(k && k === mio) return;
  if(k && k.estado === 'usado' && k.vehiculo !== v.id) throw 'El kit de esa serie ya se usó en otro vehículo';
  if(!k){ if(mio && mio.serie){ mio.estado = 'disponible'; mio.vehiculo = null; v.kit = null } return }
  var otro = k.estado === 'reservado' ? V(k.vehiculo) : null;
  if(mio){
    if(otro && mio.version === k.version){ mio.estado = 'reservado'; mio.vehiculo = otro.id; otro.kit = mio.id; otro = null }
    else { mio.estado = 'disponible'; mio.vehiculo = null }
  }
  if(otro){
    var r = kitsLibres(otro.bodega, otro.version, otro.color).filter(function(x){ return x !== k })[0];
    otro.kit = r ? r.id : null; if(r){ r.estado = 'reservado'; r.vehiculo = otro.id }
  }
  k.estado = 'usado'; k.vehiculo = v.id; v.kit = k.id;
}

/* ---------- Bitácora ---------- */
var usuarioActual = function(){ return 'Sistema' };
function anotar(accion, detalle, extra){
  S.bitacora.unshift(Object.assign({ts:Date.now(), quien:usuarioActual(), accion:accion, detalle:detalle || ''}, extra || {}));
  if(S.bitacora.length > 400) S.bitacora.length = 400;
}
function hist(v, accion, nota){ v.historial.push({ts:Date.now(), fase:v.fase, accion:accion, quien:usuarioActual(), nota:nota || ''}) }
function moverA(v, faseId, nota){
  var antes = v.fase;
  v.fase = faseId; v.desde = Date.now(); v.estado = 'pendiente';
  hist(v, 'entra', nota);
  anotar('Cambio de fase', v.id + ' · ' + nombreVeh(v), {antes:fase(antes).nombre, despues:fase(faseId).nombre});
}

/* ---------- Reglas: qué sigue para cada vehículo ---------- */
/* Regresa {accion, texto, ok, motivo} con la acción principal del vehículo para quien la puede hacer */
function siguiente(v){
  if(v.estado === 'bloqueado') return {accion:'resolver', texto:'Resolver problema', ok:true};
  switch(v.fase){
    case 'orden':
      if(!kitsLibres(v.bodega, v.version).length) return {accion:'programar', texto:'Sin kits disponibles', ok:false, motivo:'No hay kits de ' + nombreVeh(v) + ' en ' + bodega(v.bodega).nombre};
      return {accion:'programar', texto:'Programar armado', ok:true};
    case 'plan': return {accion:'iniciar', texto:'Iniciar armado', ok:true};
    case 'armado': return v.estado === 'trabajo' ? {accion:'terminar', texto:'Terminar armado', ok:true} : {accion:'empezar', texto:'Empezar trabajo', ok:true};
    case 'revision': return {accion:'revisar', texto:'Hacer revisión', ok:true};
    case 'reparacion': return {accion:'reparado', texto:'Confirmar reparación', ok:true};
    case 'pintura': return v.estado === 'trabajo' ? {accion:'terminar', texto:'Terminar pintura', ok:true} : {accion:'empezar', texto:'Empezar trabajo', ok:true};
    case 'montaje':
      if(!v.especial || v.especial.fase !== 'lista' && v.especial.fase !== 'montada') return {accion:'montar', texto:'Esperando su caja', ok:false, motivo:'La caja va en ' + faseCaja(v.especial.fase).nombre};
      return {accion:'montar', texto:'Terminar montaje', ok:true};
    case 'final': return {accion:'revisarFinal', texto:'Revisión final', ok:true};
    case 'listo': return {accion:'embarcar', texto:'Agregar a embarque', ok:true};
    case 'embarcado': return {accion:'entregar', texto:'Confirmar entrega', ok:true};
    default: return null;
  }
}
function puede(u, v){
  if(!u) return false;
  if(u.rol === 'admin' || u.rol === 'gerente') return true;
  if(u.rol === 'bodega' || u.rol === 'tablet') return v.bodega === u.bodega;
  if(u.rol === 'logistica') return v.fase === 'listo' || v.fase === 'embarcado';
  return false;
}

/* Acciones (cada una valida, cambia el estado, anota en la bitácora y guarda) */
var A = {
  programar: function(v, dia, directo){
    if(v.fase !== 'orden') throw 'Ya estaba programado';
    var k = kitsLibres(v.bodega, v.version, v.color)[0] || kitsLibres(v.bodega, v.version)[0];
    if(!k) throw 'No hay kits disponibles de ' + nombreVeh(v) + ' en ' + bodega(v.bodega).nombre;
    k.estado = 'reservado'; k.vehiculo = v.id; v.kit = k.id; v.dia = dia || 'hoy';
    // Día del plan (Plan de armado de la página de pruebas, 15-dic-2026)
    v.planDia = isoDia(Date.now() + (dia === 'manana' ? DIA : 0));
    // Fecha original y orden en la lista (Plan de armado como lista de trabajo, 16-dic-2026)
    // "Pasar a armado" directo desde Producción no cuenta como parte del plan
    if(!directo && !v.planOrig) v.planOrig = v.planDia;
    v.planOrden = Date.now();
    moverA(v, 'plan', 'Programado para ' + (dia === 'manana' ? 'mañana' : 'hoy'));
  },
  desprogramar: function(v){
    var k = S.kits.filter(function(x){ return x.id === v.kit })[0];
    if(k){ k.estado = 'disponible'; k.vehiculo = null } v.kit = null; v.planOrig = null;
    moverA(v, 'orden', 'Se quitó del plan');
  },
  // Cancelar un vehículo para stock que se quita del plan: su kit queda libre y deja de existir (17-dic-2026)
  cancelarStock: function(v){
    if(ordenDe(v).tipo === 'venta') throw 'Las ventas no se cancelan desde el plan';
    if(v.fase !== 'plan' && v.fase !== 'orden') throw 'Ya entró a producción: ya no se puede cancelar';
    var k = S.kits.filter(function(x){ return x.id === v.kit })[0];
    if(k){ k.estado = 'disponible'; k.vehiculo = null }
    S.vehiculos = S.vehiculos.filter(function(x){ return x.id !== v.id });
    anotar('Vehículo para stock cancelado', nombreVeh(v));
  },
  // Cambiar el día del plan; conserva la fecha original (16-dic-2026)
  cambiarDia: function(v, dia){
    if(v.fase !== 'plan') throw 'Ya no está en el plan';
    v.planDia = isoDia(Date.now() + (dia === 'manana' ? DIA : 0)); v.planOrden = Date.now();
    hist(v, 'plan', 'Pasa a ' + (dia === 'manana' ? 'mañana' : 'hoy'));
  },
  // Lugar en la lista del plan (al arrastrar)
  ordenPlan: function(v, n){ if(v.fase !== 'plan') throw 'Ya no está en el plan'; v.planOrden = n },
  iniciar: function(v){
    if(v.fase !== 'plan') throw 'Primero hay que programarlo';
    var k = S.kits.filter(function(x){ return x.id === v.kit })[0];
    // Si su kit se lo llevó otro (se escogió esa serie), toma otro igual
    if(!k || k.estado === 'usado' && k.vehiculo !== v.id) k = kitsLibres(v.bodega, v.version, v.color)[0] || kitsLibres(v.bodega, v.version)[0];
    if(k) v.kit = k.id;
    if(!k || k.estado === 'usado' && k.vehiculo !== v.id) throw 'El kit ya fue usado por otro vehículo';
    k.estado = 'usado'; k.vehiculo = v.id; v.armadoDia = isoDia(Date.now());
    moverA(v, 'armado', 'Se tomó el kit ' + k.id);
    v.estado = 'trabajo'; hist(v, 'inicia');
  },
  empezar: function(v){ v.estado = 'trabajo'; hist(v, 'inicia'); anotar('Inicia trabajo', v.id + ' · ' + fase(v.fase).nombre) },
  /* Terminar armado pide el número de serie */
  terminar: function(v, serie, motor){
    if(v.fase === 'armado'){
      serie = (serie || '').trim().toUpperCase();
      if(!serie) throw 'Falta el número de serie';
      var otro = S.vehiculos.filter(function(x){ return x.serie === serie && x.id !== v.id })[0];
      if(otro) throw 'Ese número de serie ya lo tiene ' + (window.BMA && BMA.corto || corto)(otro);
      // Número de motor (página de pruebas, 15-dic-2026): si la pantalla lo pide, es obligatorio y no se repite
      if(motor !== undefined){
        motor = (motor || '').trim().toUpperCase();
        if(!motor) throw 'Falta el número de motor';
        var otroM = S.vehiculos.filter(function(x){ return x.motor === motor && x.id !== v.id })[0];
        if(otroM) throw 'Ese número de motor ya lo tiene ' + (window.BMA && BMA.corto || corto)(otroM);
      }
      tomarKit(v, serie);
      if(motor !== undefined) v.motor = motor;
      v.serie = serie;
      moverA(v, 'revision', 'Serie ' + serie + (v.motor ? ' · Motor ' + v.motor : ''));
    } else if(v.fase === 'pintura'){
      moverA(v, v.especial ? 'montaje' : 'final');
      if(v.especial && v.especial.fase !== 'lista' && v.especial.fase !== 'montada') v.estado = 'espera';
    } else throw 'Esta fase no se termina así';
  },
  /* Revisión: resultados [{t, r:'ok'|'mal'|'na', crit}] */
  revisar: function(v, resultados, problema){
    var lista = v.fase === 'final' ? CHECK_FINAL : CHECK_REV;
    if(resultados.length < lista.length || resultados.some(function(x){ return !x.r })) throw 'Falta marcar puntos de la revisión';
    var malos = resultados.filter(function(x){ return x.r === 'mal' });
    v.revisiones.push({ts:Date.now(), fase:v.fase, quien:usuarioActual(), resultados:resultados, paso:!malos.length});
    if(!malos.length){
      if(v.fase === 'final'){ moverA(v, 'listo', 'Pasó la revisión final'); v.estado = 'completado' }
      else moverA(v, 'pintura', 'Pasó la revisión');
      return true;
    }
    if(!problema || !problema.detalle) throw 'Describe el problema para mandarlo a reparación';
    var de = v.fase;
    S.seq.prob++;
    v.problema = {id:'P-' + S.seq.prob, motivo:'No pasó la revisión', detalle:problema.detalle, causa:malos.map(function(x){ return x.t }).join(', '),
      desde:Date.now(), resp:null, compromiso:null, prioridad: malos.some(function(x){ return x.crit }) ? 'alta' : 'media', solucion:'', evidencia:problema.fotos || 0, regresa:de, porConfirmar:!!problema.porConfirmar, quien:usuarioActual()};
    hist(v, 'no pasó', problema.detalle);
    moverA(v, 'reparacion', 'No pasó: ' + problema.detalle);
    v.estado = 'pendiente';
    anotar('No pasó la revisión', v.id + ' · ' + problema.detalle);
    return false;
  },
  // Lo que no pasó en la tablet lo confirma el encargado en la computadora; no frena la reparación (consejo, 15-dic-2026)
  confirmarNoPaso: function(v){
    if(!v.problema || !v.problema.porConfirmar) throw 'Ya estaba confirmado';
    v.problema.porConfirmar = false; v.problema.confirmo = usuarioActual(); v.problema.confirmado = Date.now();
    hist(v, 'confirmó', 'Confirmó que no pasó la revisión');
    anotar('Confirmó que no pasó', v.id);
  },
  reparado: function(v, solucion){
    var regresa = v.problema && v.problema.regresa || 'revision';
    if(v.problema){ v.problema.solucion = solucion || 'Reparado'; v.problema.resuelto = Date.now(); v.problemasViejos = (v.problemasViejos || []).concat([v.problema]); v.problema = null }
    moverA(v, regresa, 'Regresa a revisar después de la reparación');
  },
  montar: function(v){
    if(!v.especial || v.especial.fase !== 'lista') throw 'Su caja todavía no está lista';
    v.especial.fase = 'montada'; v.especial.desde = Date.now();
    v.especial.historial.push({ts:Date.now(), fase:'montada', quien:usuarioActual()});
    moverA(v, 'final', 'Caja montada');
  },
  bloquear: function(v, motivo, detalle, causa){
    if(!detalle) throw 'Escribe qué pasa';
    S.seq.prob++;
    v.problema = {id:'P-' + S.seq.prob, motivo:motivo, detalle:detalle, causa:causa || detalle, desde:Date.now(), resp:null, compromiso:null, prioridad:'alta', solucion:'', evidencia:0};
    v.estado = 'bloqueado'; hist(v, 'bloqueado', motivo + ': ' + detalle);
    anotar('Problema registrado', v.id + ' · ' + motivo + ': ' + detalle);
  },
  resolver: function(v, solucion){
    if(!v.problema) return;
    if(v.fase === 'reparacion') return A.reparado(v, solucion);
    v.problema.solucion = solucion || 'Resuelto'; v.problema.resuelto = Date.now();
    v.problemasViejos = (v.problemasViejos || []).concat([v.problema]); v.problema = null;
    v.estado = 'pendiente'; hist(v, 'resuelto', solucion);
    anotar('Problema resuelto', v.id + ' · ' + (solucion || ''));
  },
  regresar: function(v){
    var c = ['plan', 'armado', 'revision', 'pintura'].concat(v.especial ? ['montaje'] : [], ['final', 'listo']);
    var i = c.indexOf(v.fase); if(i <= 0) throw 'No se puede regresar';
    if(v.fase === 'armado'){ v.serie = null; v.motor = null }
    moverA(v, c[i - 1], 'Regresado por corrección');
  },
  prioridad: function(v, p){ var a = v.prioridad; v.prioridad = p; anotar('Cambio de prioridad', v.id, {antes:a, despues:p}) },
  asignar: function(v, pid){ var a = v.problema && v.problema.resp; if(v.problema) v.problema.resp = pid; v.resp = pid; anotar('Responsable asignado', v.id + ' · ' + persona(pid).nombre, {antes:a ? persona(a).nombre : '—', despues:persona(pid).nombre}) },
  caja: function(v){
    var c = ['pendiente', 'herreria', 'forrado', 'pintura', 'lista'], e = v.especial, i = c.indexOf(e.fase);
    if(i < 0 || i >= c.length - 1) throw 'La caja ya está lista';
    e.fase = c[i + 1]; e.desde = Date.now(); e.estado = e.fase === 'lista' ? 'completado' : 'pendiente';
    e.historial.push({ts:Date.now(), fase:e.fase, quien:usuarioActual()});
    anotar('Caja especial', v.id + ' · ' + e.caja + ' pasa a ' + faseCaja(e.fase).nombre);
    if(e.fase === 'lista' && v.fase === 'montaje') { v.estado = 'pendiente'; hist(v, 'caja lista') }
  },
  /* Embarques */
  crearEmbarque: function(rutaId, ids, datos){
    ids.forEach(function(id){
      var v = V(id);
      if(v.fase !== 'listo') throw v.id + ' todavía no está listo';
      if(v.embarque && E(v.embarque) && E(v.embarque).estado !== 'entregado') throw v.id + ' ya está en el embarque ' + v.embarque;
    });
    if(!ids.length) throw 'Escoge al menos un vehículo';
    S.seq.emb++;
    var e = Object.assign({id:'E-' + S.seq.emb, ruta:rutaId, vehiculos:ids.slice(), estado:'programado', pagado:false, entrega:null, evidencia:false}, datos);
    S.embarques.push(e);
    ids.forEach(function(id){ V(id).embarque = e.id; hist(V(id), 'en embarque', e.id) });
    anotar('Embarque programado', e.id + ' · ' + ruta(rutaId).nombre + ' · ' + ids.length + ' vehículos');
    return e;
  },
  // Página de pruebas: de Listo directo a Entregados, con destino, fecha y chofer (pedido del usuario, 14-dic-2026)
  /* Código postal que quedó pendiente en la orden (página de pruebas, 15-dic-2026) */
  ponerCP: function(v, cp){
    var o = ordenDe(v); cp = String(cp || '').trim();
    if(o.tipo !== 'venta') throw 'Solo las ventas llevan código postal';
    if(!/^\d{5}$/.test(cp)) throw 'El código postal lleva 5 números';
    o.cp = cp; anotar('Código postal', (o.remision || o.id) + ' · ' + cp);
  },
  // Showroom y existencia: de Listo a Inventario (página de pruebas, 15-dic-2026)
  mandarInventario: function(v){
    if(v.fase !== 'listo') throw 'Solo los que están en Listo';
    if(ordenDe(v).tipo === 'venta') throw 'Las ventas van a entregados';
    moverA(v, 'inventario', 'Pasó a inventario');
  },
  mandarEntregado: function(v, d){
    if(v.fase !== 'listo') throw 'Solo los que están en Listo';
    if(!d || !d.chofer) throw 'Escribe el chofer';
    v.entregaDatos = d; moverA(v, 'entregado', 'Entregado · ' + (d.destino || '') + ' · ' + d.fecha + ' · chofer ' + d.chofer);
  },
  embarcar: function(e){
    e.estado = 'embarcado'; e.salida = Date.now();
    e.vehiculos.forEach(function(id){ moverA(V(id), 'embarcado', 'Salió en ' + e.id) });
    anotar('Embarque salió', e.id + ' · chofer ' + e.chofer);
  },
  entregar: function(e){
    e.estado = 'entregado'; e.entrega = Date.now();
    e.vehiculos.forEach(function(id){ moverA(V(id), 'entregado', 'Entregado · ' + e.id) });
    anotar('Entrega confirmada', e.id);
  },
  pagar: function(e, si){ e.pagado = si; anotar(si ? 'Flete pagado' : 'Flete marcado sin pagar', e.id + ' · $' + e.flete.toLocaleString('es-MX'), {antes:si ? 'Pendiente' : 'Pagado', despues:si ? 'Pagado' : 'Pendiente'}) },
  cancelarEmbarque: function(e){
    if(e.estado !== 'programado') throw 'Ya salió';
    e.vehiculos.forEach(function(id){ V(id).embarque = null });
    S.embarques.splice(S.embarques.indexOf(e), 1);
    anotar('Embarque cancelado', e.id);
  },
  /* Órdenes nuevas: un folio por vehículo */
  nuevaOrden: function(d){
    S.seq.ord++;
    var o = {id:'O-' + S.seq.ord, tipo:d.tipo, remision:d.remision || null, sucursal:d.sucursal || null, vendedor:d.vendedor || null,
      destino:d.tipo === 'existencia' ? 'Bodega' : d.destino, fecha:Date.now(), requerida:d.requerida || null, nota:d.nota || ''};
    S.ordenes.push(o);
    var hechos = [];
    d.lineas.forEach(function(l){
      for(var i = 0; i < l.n; i++){
        S.seq.veh++;
        var v = {id:'V-' + S.seq.veh, orden:o.id, version:l.ver, color:l.col, bodega:d.bodega, serie:null, fase:'orden', estado:'pendiente',
          desde:Date.now(), prioridad:'normal', especial: l.caja ? {caja:l.caja, fase:'pendiente', desde:Date.now(), estado:'pendiente', historial:[]} : null,
          accesorios:l.acc || [], problema:null, kit:null, embarque:null, revisiones:[], historial:[], resp:null};
        v.historial.push({ts:Date.now(), fase:'orden', accion:'entra', quien:usuarioActual(), nota:'Orden ' + o.id});
        if(!kitsLibres(v.bodega, v.version).length) v.estado = 'espera';
        S.vehiculos.push(v); hechos.push(v);
      }
    });
    anotar('Orden capturada', o.id + ' · ' + (o.remision ? 'Rem. ' + o.remision + ' · ' : '') + hechos.length + ' vehículo(s)');
    return {orden:o, vehiculos:hechos};
  },
  recibirContenedor: function(c, recibido, danos, faltan){
    c.estado = 'revisado'; c.recibido = recibido; c.danos = danos; c.faltan = faltan; c.revisado = Date.now();
    recibido.forEach(function(l){ for(var i = 0; i < l.n; i++){ S.seq.kit++; S.kits.push({id:'K-' + S.seq.kit, bodega:c.bodega, version:l.ver, color:l.col, estado:'disponible', serie:serieNueva(l.ver), vehiculo:null, contenedor:c.id}) } });
    // Los pedidos que esperaban kits ya pueden programarse
    S.vehiculos.forEach(function(v){ if(v.fase === 'orden' && v.estado === 'espera' && kitsLibres(v.bodega, v.version).length) v.estado = 'pendiente' });
    anotar('Contenedor revisado', c.id + ' · ' + recibido.reduce(function(s, l){ return s + l.n }, 0) + ' kits nuevos');
  },
  // Página de pruebas (15-dic-2026): corregir o anular un contenedor que no se ha revisado
  corregirContenedor: function(c, d){
    if(c.estado !== 'por revisar') throw 'Ya se revisó: ya no se puede corregir';
    c.numero = d.numero; c.llegada = d.llegada; c.bodega = d.bodega; c.esperado = d.esperado;
    anotar('Contenedor corregido', 'Contenedor ' + d.numero);
  },
  // Corregir la revisión de un contenedor ya revisado (página de pruebas, 15-dic-2026): rehace los kits que no se han usado
  corregirRevision: function(c, recibido, danos, faltan, motivo){
    if(c.estado !== 'revisado') throw 'Este contenedor todavía no se revisa';
    var de = S.kits.filter(function(k){ return k.contenedor === c.id }), usados = function(ver, col){ return de.filter(function(k){ return k.version === ver && k.color === col && k.estado !== 'disponible' }).length };
    de.filter(function(k){ return k.estado !== 'disponible' }).forEach(function(k){
      var l = recibido.filter(function(x){ return x.ver === k.version && x.col === k.color })[0], u = usados(k.version, k.color);
      if(!l || l.n < u) throw 'Ya se usaron ' + u + ' kits ' + nombreVeh({version:k.version}) + ' ' + color(k.color).nombre + ' de este contenedor: no puedes poner menos de ' + u;
    });
    for(var i = S.kits.length - 1; i >= 0; i--) if(S.kits[i].contenedor === c.id && S.kits[i].estado === 'disponible') S.kits.splice(i, 1);
    recibido.forEach(function(l){ for(var j = usados(l.ver, l.col); j < l.n; j++){ S.seq.kit++; S.kits.push({id:'K-' + S.seq.kit, bodega:c.bodega, version:l.ver, color:l.col, estado:'disponible', serie:serieNueva(l.ver), vehiculo:null, contenedor:c.id}) } });
    c.recibido = recibido; c.danos = danos; c.faltan = faltan;
    if(motivo) (c.correcciones = c.correcciones || []).push({ts:Date.now(), quien:usuarioActual(), motivo:motivo});
    anotar('Revisión corregida', 'Contenedor ' + (c.numero || c.id) + (motivo ? ' · ' + motivo : ''));
  },
  anularContenedor: function(c){
    if(c.estado !== 'por revisar') throw 'Ya se revisó: ya no se puede anular';
    c.estado = 'anulado'; anotar('Contenedor anulado', 'Contenedor ' + (c.numero || c.id));
  },
  asignarExistencia: function(v, sucId){
    var o = ordenDe(v);
    if(o.tipo !== 'existencia') throw 'No es de existencia';
    S.seq.ord++;
    var n = {id:'O-' + S.seq.ord, tipo:'showroom', remision:null, sucursal:sucId, vendedor:null, destino:suc(sucId).nombre, fecha:Date.now(), requerida:null, nota:'Tomado de existencia'};
    S.ordenes.push(n); v.orden = n.id; hist(v, 'asignado', 'Showroom ' + suc(sucId).nombre);
    anotar('Existencia asignada a showroom', v.id + ' → ' + suc(sucId).nombre);
  }
};
/* Corre una acción, guarda y avisa a las pantallas */
var oyentes = [];
var bloqueo = null;   // mientras se ve "como" otra cuenta: el texto del aviso
function hacer(nombre){
  if(bloqueo) throw bloqueo;
  var args = [].slice.call(arguments, 1);
  var r = A[nombre].apply(null, args);
  guardar(); oyentes.forEach(function(f){ f() });
  return r;
}

window.BMA = {
  HORA:HORA, DIA:DIA, BODEGAS:BODEGAS, VERS:VERS, COLORES:COLORES, CAJAS:CAJAS, ACCESORIOS:ACCESORIOS, SUCURSALES:SUCURSALES, DESTINOS:DESTINOS,
  FASES:FASES, FASES_CAJA:FASES_CAJA, ESTADOS:ESTADOS, CHECK_REV:CHECK_REV, CHECK_FINAL:CHECK_FINAL, PERSONAS:PERSONAS, USUARIOS:USUARIOS,
  get S(){ return S }, ver:ver, color:color, fase:fase, faseCaja:faseCaja, bodega:bodega, suc:suc, persona:persona,
  V:V, O:O, E:E, ruta:ruta, rutaDe:rutaDe, ordenDe:ordenDe, destinoDe:destinoDe, horasEn:horasEn, objetivo:objetivo, atraso:atraso,
  enFlujo:enFlujo, enProduccion:enProduccion, nombreVeh:nombreVeh, etiqueta:etiqueta, corto:corto, kitsLibres:kitsLibres, seriesPara:seriesPara, recorrido:recorrido, antesDe:antesDe,
  siguiente:siguiente, puede:puede, hacer:hacer, anotar:anotar, guardar:guardar, restablecer:restablecer,
  alCambiar:function(f){ oyentes.push(f) }, avisar:function(){ oyentes.forEach(function(f){ f() }) }, ponerS:ponerS, bloquear:function(t){ bloqueo = t }, vacio:vacio, setUsuario:function(f){ usuarioActual = f }
};
})();
