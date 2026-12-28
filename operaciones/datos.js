/* Operaciones · datos reales (etapa 1, 11-dic-2026).
   Lee de Supabase con las mismas funciones que la app de bodegas (public.inv_*) y las traduce al estado que usan las
   pantallas del rediseño (core.js). Por ahora SOLO LEE: la página la abre únicamente la cuenta admin, que escoge
   "Ver como" Bodega 1, Bodega 2 o Carlos; cualquier acción avisa que aquí no se guarda nada. */
(function(){
'use strict';
var B = window.BMA;
var SUPABASE_URL = 'https://jlfendrdwptwmttrahre.supabase.co';
var SUPABASE_KEY = 'sb_publishable_RNnR7jV42dGEGLFWdRVfvQ_cP1xSwuO';
/* En vivo (28-dic-2026, operaciones/vivo): Bodega 1 y las tablets. Usa la misma sesión de la app de Logística (por pestaña, ver
   PESTANA en index.html), lee con ops_leer y guarda con ops_guardar en logistica.ops_registros. Las demás páginas siguen igual. */
var VIVO = !!window.EN_VIVO;
var PESTANA = VIVO ? (function(){ try{ return sessionStorage.getItem('logistica.pestana') || 'unica' }catch(e){ return 'unica' } })() : null;
if(VIVO && !window.DATOS_VIVO){
  var latido = function(){ try{ localStorage.setItem('logistica-vivo-' + PESTANA, String(Date.now())) }catch(e){} };
  latido(); setInterval(latido, 5000);
  window.addEventListener('pagehide', function(){ try{ localStorage.setItem('logistica-vivo-' + PESTANA, String(Date.now() - 600000)) }catch(e){} });
  window.addEventListener('pageshow', latido);
}
var CUBETA = VIVO ? 'ops-fotos' : 'prueba-fotos';
// Su propia sesión, para no pisar la de la app de Logística en otras pestañas
var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{persistSession:true, autoRefreshToken:true, storageKey:VIVO ? 'logistica-sesion-' + PESTANA : 'operaciones-sesion'}});
// Solo funciones que leen: aunque la sesión es admin, desde aquí no se puede cambiar nada
var LECTURA = ['inv_sesion', 'inv_catalogo', 'inv_produccion', 'inv_ventas', 'inv_taller', 'inv_inventario', 'inv_contenedores', 'inv_plan', 'inv_vehiculo', 'logistica_ver_como'];
// Página de pruebas: sus pedidos sí se guardan, en su propia tabla (logistica.prueba_pedidos), aparte de todo lo demás
if(window.SIN_VEHICULOS) LECTURA.push('prueba_pedidos', 'prueba_pedido_guardar');
if(VIVO) LECTURA = ['ops_leer', 'ops_guardar'];
// Pruebas de la página en vivo en la computadora, sin Supabase (no está en el repo)
function rpcVivoLocal(f, args){
  var k = 'ops-local', l = JSON.parse(localStorage.getItem(k) || '[]');
  if(window.SIN_INTERNET) return Promise.reject(new Error('Failed to fetch'));
  if(f === 'ops_leer') return Promise.resolve(Object.assign({}, window.DATOS_VIVO, {registros:(window.DATOS_VIVO.registros || []).concat(l)}));
  var ya = l.filter(function(x){ return x._uid === args.p_uid })[0]; if(ya) return Promise.resolve(ya.id);
  var d = JSON.parse(JSON.stringify(args.p_datos)); d.id = 1000 + l.length; d._uid = args.p_uid; d.creado = new Date().toISOString(); l.push(d);
  localStorage.setItem(k, JSON.stringify(l)); return Promise.resolve(d.id);
}
function rpcLocal(f, args){
  var l = JSON.parse(localStorage.getItem('prueba-pedidos') || '[]');
  if(f === 'prueba_pedidos') return Promise.resolve(l);
  var d = JSON.parse(JSON.stringify(args.p_datos)); d.id = l.length + 1; d.creado = new Date().toISOString(); l.push(d);
  localStorage.setItem('prueba-pedidos', JSON.stringify(l)); return Promise.resolve(d.id);
}
function rpc(f, args){
  if(LECTURA.indexOf(f) < 0) return Promise.reject(new Error('Aquí no se guarda nada.'));
  // Pruebas en la computadora: una copia de las respuestas (no está en el repo)
  if(VIVO && window.DATOS_VIVO) return rpcVivoLocal(f, args);
  if(window.DATOS_PRUEBA && /^prueba_/.test(f)) return rpcLocal(f, args);
  if(window.DATOS_PRUEBA) return Promise.resolve(window.DATOS_PRUEBA[f + (args && args.p_bodega && f === 'inv_plan' ? ':' + args.p_bodega : '')] || null);
  return sb.rpc(f, args || {}).then(function(r){ if(r.error) throw r.error; return r.data });
}

var HEX = {blanco:'#F4F4F2', azul:'#2563eb', rojo:'#dc2626', tinto:'#7f1d1d', plata:'#c0c4c8', negro:'#4a4c50',
  rosa:'#ec4899', verde:'#16a34a', naranja:'#f97316', amarillo:'#facc15', gris:'#a3a5a1'};
var SUCURSALES = [['ZAP','Zapopan'],['GDL','Guadalajara'],['AGS','Aguascalientes'],['MLM','Morelia'],['TEP','Tepic'],['NAU','Naucalpan'],
  ['TIJ','Tijuana'],['PUE','Puebla'],['QRO','Querétaro'],['MAZ','Mazatlán'],['LPZ','La Paz']];
var BOD = {bodega1:'b1', bodega2:'b2'};
var ETAPA = {armado:'armado', revision:'revision', reparacion:'reparacion', detallado:'pintura', herreria:'pintura', forrado:'pintura',
  montaje:'montaje', revision_final:'final', listo:'listo', entregado:'entregado', inventario:'inventario', cancelado:'cancelado'};
var CAJA = {porhacer:'pendiente', herreria:'herreria', forrado:'forrado', pintura:'pintura', listo:'lista', montado:'montada'};

function sinAcentos(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') }
function ms(f){ return f ? new Date(String(f).length === 10 ? f + 'T12:00:00' : f).getTime() : null }
function porId(l, id){ for(var i = 0; i < (l || []).length; i++) if(l[i].id === id) return l[i]; return null }

var CAT = null, carTrasera = null, carAdit = {};
function prepararCatalogo(cat){
  CAT = cat;
  cat.caracteristicas.forEach(function(c){ if(c.aditamento) carAdit[c.id] = true; if(/trasera|atr[aá]s/i.test(c.nombre)) carTrasera = c.id });
  B.COLORES.length = 0;
  cat.colores.forEach(function(c){ B.COLORES.push({id:'c' + c.id, nombre:c.nombre, hex:HEX[sinAcentos(c.nombre)] || null}) });
  B.SUCURSALES.length = 0;
  SUCURSALES.forEach(function(s){ B.SUCURSALES.push({id:s[0], nombre:s[1], vend:[]}) });
}
function opcion(id){ var r = null; CAT.caracteristicas.forEach(function(c){ (c.opciones || []).forEach(function(o){ if(o.id === id) r = {car:c, op:o} }) }); return r }
// Lo de fábrica (sin aditamentos ni parte trasera) define la versión; "En chasis" va como aditamento
function deFabrica(ops){ return (ops || []).map(Number).filter(function(id){ var x = opcion(id); return x && !carAdit[x.car.id] && x.car.id !== carTrasera }).sort(function(a, b){ return a - b }) }
function figura(modelo, ops){
  var m = porId(CAT.modelos, modelo), n = m ? m.nombre : '';
  if(/mototaxi/i.test(n)) return 'mototaxi';
  var noms = ops.map(opcion).filter(Boolean);
  var cab = noms.some(function(x){ return /cabina/i.test(x.car.nombre) && !/^sin/i.test(x.op.nombre) });
  var cerrada = noms.some(function(x){ return /cabina/i.test(x.car.nombre) && /cerrada/i.test(x.op.nombre) });
  var hid = noms.some(function(x){ return /hidr/i.test(x.car.nombre) && /^s/i.test(x.op.nombre) });
  var dr = /^MC 3[05]0$/i.test(n) ? 'DR' : '';
  return cerrada ? 'motocarroCerrada' : 'motocarro' + (cab ? 'Cab' : '') + (hid ? 'Hid' : '') + dr;
}
/* Lo de fábrica que tiene cada modelo, en el orden en que se muestra (la primera opción es la que se toma si no se sabe).
   Así un kit que no dice cabina cuenta como "Sin cabina" y no sale repetido (pedido del usuario, 14-dic-2026). */
var FAB = {'MC 150':[['Cabina', ['Sin cabina', 'Con cabina (plus)']]], 'MC 200':[['Cabina', ['Sin cabina', 'Con cabina']]],
  'MC 300':[['Cabina', ['Sin cabina', 'Con cabina', 'Cabina cerrada']], ['Hidráulico', ['No', 'Sí']]], 'MC 350':[['Cabina', ['Sin cabina', 'Con cabina']]],
  // Mototaxis: por ahora solo el 200 sin cabina (pedido del usuario, 14-dic-2026; quizá luego el Mini)
  'Mototaxi 200':[['Cabina', ['Sin cabina']], ['Tipo', ['Normal']]]};
function carPorNombre(n){ return (CAT.caracteristicas || []).filter(function(c){ return sinAcentos(c.nombre) === sinAcentos(n) })[0] }
function opPorNombre(c, n){ return c && (c.opciones || []).filter(function(o){ return sinAcentos(o.nombre) === sinAcentos(n) })[0] }
function specDe(modelo){ var m = porId(CAT.modelos, modelo); return m ? FAB[m.nombre] : null }
function canon(modelo, ops){
  var sp = specDe(modelo); if(!sp) return ops;
  var res = [];
  sp.forEach(function(x){
    var c = carPorNombre(x[0]); if(!c) return;
    var tiene = ops.filter(function(o){ var y = opcion(o); return y && y.car.id === c.id })[0];
    var def = opPorNombre(c, x[1][0]);
    if(tiene != null) res.push(tiene); else if(def) res.push(def.id);
  });
  return res.sort(function(a, b){ return a - b });
}
// Todas las versiones que existen, para el catálogo (MC 300 con cabina cerrada no lleva hidráulico)
function todasVersiones(){
  (CAT.modelos || []).forEach(function(m){
    var sp = FAB[m.nombre]; if(!sp) return;
    var combos = [[]];
    sp.forEach(function(x){
      var c = carPorNombre(x[0]); if(!c) return;
      var nuevos = [];
      combos.forEach(function(cb){ x[1].forEach(function(n){ var o = opPorNombre(c, n); if(o) nuevos.push(cb.concat([{c:x[0], n:n, id:o.id}])) }) });
      combos = nuevos;
    });
    combos.forEach(function(cb){
      if(cb.some(function(o){ return o.n === 'Cabina cerrada' }) && cb.some(function(o){ return o.c === 'Hidráulico' && o.n === 'Sí' })) return;
      version(m.id, cb.map(function(o){ return o.id }));
    });
  });
}
// Por cilindraje (el orden del modelo) y dentro, en el orden de FAB
function ordenarVersiones(){
  function rango(v){
    var sp = FAB[v.modelo] || [], r = 0;
    sp.forEach(function(x){ var c = carPorNombre(x[0]); r *= 10; v.ops.forEach(function(o){ var y = opcion(o); if(y && c && y.car.id === c.id) r += Math.max(0, x[1].map(sinAcentos).indexOf(sinAcentos(y.op.nombre))) }) });
    return r;
  }
  B.VERS.sort(function(a, b){ return a.orden - b.orden || rango(a) - rango(b) });
}
// La versión se crea la primera vez que se pide: "MC 300" + "Con cabina · Hidráulico"
function version(modelo, opsTodas){
  var ops = canon(modelo, deFabrica(opsTodas)), id = 'm' + modelo + '-' + ops.join('.');
  if(B.VERS.some(function(v){ return v.id === id })) return id;
  var m = porId(CAT.modelos, modelo), nm = m ? m.nombre : '?', partes = [];
  ops.forEach(function(o){
    var x = opcion(o); if(!x || /^no$/i.test(x.op.nombre) || /^normal$/i.test(x.op.nombre)) return;
    partes.push(/^s[ií]$/i.test(x.op.nombre) ? x.car.nombre : x.op.nombre);
  });
  if(/^MC 3[05]0$/i.test(nm) && !partes.some(function(p){ return /cerrada/i.test(p) })) partes.push('Doble rodado');
  B.VERS.push({id:id, modelo:nm, conf:partes.join(' · ') || 'Normal', fam:/mototaxi/i.test(nm) ? 'Mototaxis' : nm,
    fig:figura(modelo, ops), modelo_id:modelo, ops:ops, orden:m ? m.orden : 99});
  return id;
}
function aditamentos(ops, nota){
  var res = [];
  (ops || []).map(Number).forEach(function(id){ var x = opcion(id); if(x && (carAdit[x.car.id] || (x.car.id === carTrasera && x.op.solo_orden))) res.push(x.op.nombre) });
  if(nota) res.push(nota);
  return res.join(' · ');
}
// La remisión va primero y luego la sucursal: 152 - GDL, nunca GDL-152 (pedido del usuario, 14-dic-2026)
function remSuc(v){ return v.sucursal ? v.remision + ' - ' + v.sucursal : v.remision + (v.vendedor ? ' · ' + v.vendedor : '') }

/* ---------- Del formato de Supabase al del rediseño ---------- */
function traducir(r){
  var prod = r.prod || [], ventas = r.ventas || [], taller = r.taller || [], inv = r.inv || {}, plan = r.plan || [];
  var S = B.vacio(), ord = {}, tallerDe = {};
  taller.forEach(function(t){ if(t.unidad_id) tallerDe[t.unidad_id] = t });
  var enPlan = {};
  plan.forEach(function(p){ (p.items || []).forEach(function(x){ if(x.unidad_id) enPlan[x.unidad_id] = p.semana }) });

  function orden(v, venta_id, bodega){
    var id = 'O-' + venta_id;
    if(ord[id]) return ord[id];
    var tipo = v.tipo === 'showroom' ? 'showroom' : v.tipo === 'existencia' ? 'existencia' : 'venta';
    return ord[id] = {id:id, real:venta_id, tipo:tipo, remision:tipo === 'venta' ? remSuc(v) : null, num:tipo === 'venta' ? v.remision + (v.sucursal ? ' - ' + v.sucursal : '') : null, sucursal:v.sucursal || null,
      vendedor:v.vendedor || null, destino:v.destino || (tipo === 'existencia' ? 'Existencia en bodega' : tipo === 'showroom' ? 'Showroom' : ''),
      tipoDestino:v.tipo_destino || null, cp:v.cp || null, fecha:ms(v.fecha), creado:v.creado ? ms(v.creado) : null, requerida:null, nota:v.nota || '', bodega:BOD[bodega] || bodega};
  }
  function especial(unidad, esEsp, adit){
    var t = tallerDe[unidad];
    if(!t && !esEsp) return null;
    return {caja:t ? aditamentos(t.aditamentos, t.nota) : (adit || 'Especial'), fase:t ? (CAJA[t.etapa] || 'herreria') : 'pendiente',
      desde:t ? ms(t.etapa_desde) : Date.now(), estado:'trabajo', historial:[], real:t ? t.id : null};
  }
  function problema(v, motivo, detalle){
    S.seq.prob++;
    v.problema = {id:'P-' + S.seq.prob, motivo:motivo, detalle:detalle || '', causa:detalle || motivo, desde:v.desde, resp:null, compromiso:null, prioridad:'normal', solucion:'', evidencia:0};
    v.estado = 'bloqueado';
  }

  // Vehículos en la línea
  var unidadesEnLinea = {};
  prod.forEach(function(h){
    var vt = h.venta || {}, o = orden(vt, h.venta_id || vt.id, h.bodega);
    unidadesEnLinea[h.unidad_id] = true;
    var v = {id:'V-' + h.id, real:h.id, unidad:h.unidad_id, orden:o.id, version:version(h.modelo_id, h.opciones), color:h.color_id != null ? 'c' + h.color_id : null,
      bodega:BOD[h.bodega], serie:h.serie || null, fase:ETAPA[h.etapa] || 'pintura', estado:'pendiente', desde:ms(h.etapa_desde),
      prioridad:'normal', especial:null, accesorios:[], problema:null, kit:null, embarque:null, revisiones:[], historial:[], resp:null,
      parte:vt.partes > 1 ? vt.parte + ' de ' + vt.partes : null, mecanica:!!h.mecanica_pendiente, importado:!!h.importado, motor:h.motor || null};
    v.historial.push({ts:v.desde, fase:v.fase, accion:'entra', quien:''});
    v.especial = especial(h.unidad_id, h.especial, vt.especial_que);
    if(h.no_paso) problema(v, 'No pasó la revisión', 'Revisión final');
    else if(h.faltantes) problema(v, 'Falta refacción', 'Faltan piezas');
    else if(h.etapa === 'reparacion') problema(v, 'No pasó la revisión', 'En reparación');
    else if(v.fase === 'montaje' && v.especial && v.especial.fase !== 'lista' && v.especial.fase !== 'montada') v.estado = 'espera';
    S.vehiculos.push(v);
  });
  // Lo vendido que todavía no entra a la línea (Por armar, Esperando piezas o en el plan del día)
  ventas.forEach(function(u){
    if(u.vehiculo || u.entregada || unidadesEnLinea[u.unidad_id] || u.estado === 'cancelada') return;
    var o = orden(u, u.id, u.bodega);
    var v = {id:'U-' + u.unidad_id, real:null, unidad:u.unidad_id, orden:o.id, version:version(u.modelo_id, u.opciones), color:u.color_id != null ? 'c' + u.color_id : null,
      bodega:BOD[u.bodega], serie:null, fase:enPlan[u.unidad_id] ? 'plan' : 'orden', estado:u.esperando ? 'espera' : 'pendiente', desde:ms(u.creado) || ms(u.fecha),
      prioridad:'normal', especial:null, accesorios:[], problema:null, kit:null, embarque:null, revisiones:[], historial:[], resp:null,
      parte:u.partes > 1 ? u.parte + ' de ' + u.partes : null, faltante:u.faltante || null};
    v.historial.push({ts:v.desde, fase:v.fase, accion:'entra', quien:''});
    v.especial = especial(u.unidad_id, u.especial, aditamentos(u.aditamentos, u.nota));
    S.vehiculos.push(v);
  });
  S.ordenes = Object.keys(ord).map(function(k){ return ord[k] });

  // En vivo cada kit trae su serie (los chasis que había en Odoo el día que empezó)
  (r.kits || []).forEach(function(k){
    S.seq.kit++;
    S.kits.push({id:'K-' + S.seq.kit, bodega:BOD[k.bodega], version:version(k.modelo_id, k.opciones), color:k.color_id != null ? 'c' + k.color_id : null,
      estado:'disponible', serie:k.serie || null, vehiculo:null, contenedor:null, nombre:k.kit || null});
  });
  // Kits libres: Supabase los manda contados; aquí van uno por uno
  (inv.kits || []).forEach(function(k){
    ['bodega1', 'bodega2'].forEach(function(b){
      for(var i = 0; i < (+k[b] || 0); i++){
        S.seq.kit++;
        S.kits.push({id:'K-' + S.seq.kit, bodega:BOD[b], version:version(k.modelo_id, k.opciones), color:k.color_id != null ? 'c' + k.color_id : null,
          estado:'disponible', serie:null, vehiculo:null, contenedor:null, nombre:k.kit});
      }
    });
  });
  // Contenedores
  (r.cont || []).filter(function(c){ return c.estado !== 'anulado' }).forEach(function(c){
    S.contenedores.push({id:VIVO ? 'CT-' + c.id : 'Contenedor ' + c.numero, numero:VIVO ? c.numero : undefined, real:c.id, bodega:BOD[c.bodega], llegada:ms(c.fecha), estado:c.estado === 'revisado' ? 'revisado' : 'por revisar',
      esperado:(c.lineas || []).map(function(l){ return {ver:version(l.modelo_id, l.opciones || []), cols:(l.colores || []).map(function(x){ return 'c' + x }), n:+l.n || 1} }),
      recibido:[], danos:+c.danos ? [{pieza:'Piezas dañadas', n:+c.danos}] : [], faltan:[], prueba:!!c.prueba, nota:c.nota || ''});
  });
  S.bitacora.push({ts:Date.now(), quien:'Sistema', accion:'Datos leídos de Supabase', detalle:S.vehiculos.length + ' vehículos · ' + S.kits.length + ' kits'});
  return S;
}

/* ---------- Vendedores por sucursal (de las órdenes; los que no tienen sucursal son independientes, IND) ---------- */
var VEND = {};
function vendedoresDe(ventas){
  var v = {};
  ventas.forEach(function(u){ if(u.tipo !== 'cliente' || !u.vendedor) return; var k = u.sucursal || 'IND'; (v[k] = v[k] || {})[u.vendedor] = true });
  if(Object.keys(v).length) VEND = v;
}
function vendedores(suc){ return Object.keys(VEND[suc] || {}).sort(function(a, b){ return a.localeCompare(b, 'es') }) }
/* ---------- Pedidos de la página de pruebas: se vuelven órdenes y conjuntos de Herrería como los de Supabase ---------- */
function dePedidos(ps){
  var ventas = [], taller = [], conts = [], prod = [], kits = [];
  ps.forEach(function(p){
    if(p.tipo === 'accion' || p.tipo === 'foto') return;
    // Lo que se cargó del Drive el día que empezó (28-dic-2026)
    if(p.tipo === 'inicial'){ prod = prod.concat(p.prod || []); ventas = ventas.concat(p.ventas || []); taller = taller.concat(JSON.parse(JSON.stringify(p.taller || []))); kits = kits.concat(p.kits || []); return }
    // Contenedores recibidos en la página de pruebas (15-dic-2026)
    if(p.tipo === 'contenedor'){ conts.push({id:'P' + p.id, numero:p.numero, bodega:p.bodega, fecha:p.fecha, estado:'por revisar', danos:0, lineas:p.lineas || [], nota:p.nota || '', prueba:true}); return }
    var tipo = p.para === 'venta' ? 'cliente' : p.para, suc = p.sucursal === 'IND' ? null : p.sucursal || null, dia = diaLocal(p.creado);
    var base = {tipo:tipo, remision:p.remision || null, sucursal:suc, vendedor:p.vendedor || null, destino:p.destino || null, cp:p.cp || null, fecha:dia, creado:p.creado};
    var total = (p.lineas || []).reduce(function(s, l){ return s + (+l.n || 1) }, 0) + (p.tomados || []).length, parte = 0;
    (p.lineas || []).forEach(function(l, i){
      for(var k = 0; k < (+l.n || 1); k++){
        parte++;
        var unidad = 'P' + p.id + '-' + parte, adit = l.aditamentos || [];
        if(p.tipo === 'vehiculo'){
          ventas.push(Object.assign({}, base, {id:'P' + p.id, unidad_id:unidad, bodega:p.bodega, modelo_id:l.modelo_id, opciones:(l.opciones || []).concat(adit),
            color_id:l.color_id, partes:total, parte:parte, especial:!!l.especial, aditamentos:adit, nota:l.nota || null}));
          if(l.especial) taller.push({id:unidad, unidad_id:unidad, bodega:p.bodega, etapa:'porhacer', etapa_desde:p.creado, creado:p.creado,
            modelo_id:l.modelo_id, aditamentos:adit, nota:l.nota || null, venta:Object.assign({}, base, {partes:total, parte:parte})});
        } else {
          taller.push({id:unidad, unidad_id:null, bodega:p.bodega, etapa:'porhacer', etapa_desde:p.creado, creado:p.creado, modelo_id:null, planDia:p.plan || null,
            aditamentos:adit, nota:l.nota || null, sola:p.para === 'venta', venta:p.para === 'existencia' ? null : Object.assign({}, base, {partes:total, parte:parte})});
        }
      }
    });
    // Vehículos tomados del Plan de armado (15-dic-2026): pasan a ser de este pedido, con todo lo que ya traían
    (p.tomados || []).forEach(function(vid){
      var un = String(vid).replace(/^U-/, ''), ven = ventas.filter(function(x){ return x.unidad_id === un })[0];
      if(!ven) return;
      parte++;
      Object.assign(ven, base, {id:'P' + p.id, partes:total, parte:parte});
      taller.forEach(function(t){ if(t.unidad_id === un) t.venta = Object.assign({}, base, {partes:total, parte:parte}) });
    });
  });
  return {ventas:ventas, taller:taller, conts:conts, prod:prod, kits:kits};
}
// El día de aquí, no el de Greenwich (en la tarde ya era "mañana")
function diaLocal(f){ var d = f ? new Date(f) : new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
/* ---------- Guardar en vivo: una fila en orden ----------
   Cada acción espera su turno y se guarda en Supabase una por una, así llegan en el orden en que se hicieron. Si se va el
   internet, se quedan en este navegador (también si se cierra la página) y se vuelven a intentar solas; arriba sale un aviso.
   Cada una lleva su clave (uid) para que un reintento no la guarde dos veces. */
var CUENTA = {}, FILA = 'ops-fila-' + PESTANA, vaciando = null, movs = 0;
function nuevoUid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 12) }
function fila(){ try{ return JSON.parse(localStorage.getItem(FILA) || '[]').filter(function(x){ return x.cuenta === CUENTA.id }) }catch(e){ return [] } }
function ponerFila(l){ localStorage.setItem(FILA, JSON.stringify(l)); avisoFila(l.length) }
// Rechazada por la base (no es falla de internet): reintentar no sirve
function rechazada(e){ return !!(e && e.code && /^(P0001|42501|22|23)/.test(e.code)) }
function avisoFila(n, falla){
  var d = document.getElementById('sinGuardar');
  if(!n || !falla){ if(!n && d) d.remove(); return }
  if(!d){ d = document.createElement('div'); d.id = 'sinGuardar'; d.style.cssText = 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:400;background:#B3261E;color:#fff;font-weight:600;font-size:15px;padding:10px 18px;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.25)'; document.body.appendChild(d) }
  d.textContent = 'Sin internet · ' + n + (n === 1 ? ' cambio por guardar' : ' cambios por guardar');
}
function vaciar(){
  if(vaciando) return vaciando;
  function sigue(){
    var l = fila(); if(!l.length){ avisoFila(0); return Promise.resolve() }
    return rpc('ops_guardar', {p_datos:l[0].d, p_uid:l[0].uid}).then(function(){ ponerFila(fila().slice(1)); return sigue() }, function(e){
      if(rechazada(e)){
        ponerFila(fila().slice(1));
        if(window.UIx && UIx.toastError) UIx.toastError('No se guardó: ' + e.message);
        setTimeout(function(){ cargar().catch(function(){}) }, 0);
        return sigue();
      }
      avisoFila(fila().length, true); throw e;
    });
  }
  vaciando = sigue().then(function(){ vaciando = null }, function(e){ vaciando = null; throw e });
  return vaciando;
}
if(VIVO){
  setInterval(function(){ if(CUENTA.id && fila().length) vaciar().catch(function(){}) }, 5000);
  window.addEventListener('online', function(){ if(CUENTA.id) vaciar().catch(function(){}) });
}
function guardarAccion(d){
  if(!VIVO) return rpc('prueba_pedido_guardar', {p_datos:d});
  if(CUENTA.ver) return Promise.reject(new Error('Aquí solo consultas: no se guarda nada'));
  movs++;
  // Las fotos esperan a guardarse de verdad; las acciones van a la fila
  if(d.tipo === 'foto') return vaciar().then(function(){ return rpc('ops_guardar', {p_datos:d, p_uid:nuevoUid()}) });
  ponerFila(fila().concat([{uid:nuevoUid(), cuenta:CUENTA.id, d:d}]));
  vaciar().catch(function(){});
  return Promise.resolve();
}
// Fotos de la página de pruebas (15-dic-2026): Supabase Storage 'prueba-fotos'; en prueba.html (sin sesión) se guarda la foto misma
function subirFoto(ruta, blob, url){
  if(window.DATOS_PRUEBA || window.DATOS_VIVO) return Promise.resolve(url);
  return sb.storage.from(CUBETA).upload(ruta, blob, {contentType:'image/jpeg'}).then(function(r){ if(r.error) throw r.error; return ruta });
}
var urlsFoto = {};
function ponerFotos(renglones){
  var S = B.S; S.fotos = {}; var faltan = [];
  (renglones || []).filter(function(p){ return p.tipo === 'foto' }).forEach(function(p){
    var src = /^data:/.test(p.ruta) ? p.ruta : urlsFoto[p.ruta] || null;
    if(!src) faltan.push(p.ruta);
    (S.fotos[p.veh] = S.fotos[p.veh] || []).push({ts:p.ts, fase:p.fase, ruta:p.ruta, src:src, quien:p.quien, nota:p.nota});
  });
  if(!faltan.length || window.DATOS_PRUEBA || window.DATOS_VIVO) return;
  sb.storage.from(CUBETA).createSignedUrls(faltan, 60 * 60 * 12).then(function(r){
    if(r.error || !r.data) return;
    r.data.forEach(function(x){ if(x.signedUrl) urlsFoto[x.path] = x.signedUrl });
    Object.keys(B.S.fotos).forEach(function(k){ B.S.fotos[k].forEach(function(f){ if(!f.src && urlsFoto[f.ruta]) f.src = urlsFoto[f.ruta] }) });
    B.avisar();
  });
}
var pedAntes = null;   // si se reintenta el mismo pedido porque falló el internet, lleva la misma clave
function guardarPedido(d){
  if(VIVO){
    if(CUENTA.ver) return Promise.reject(new Error('Aquí solo consultas: no se guarda nada'));
    var j = JSON.stringify(d); if(!pedAntes || pedAntes.j !== j) pedAntes = {j:j, uid:nuevoUid()};
    movs++;
    return vaciar().then(function(){ return rpc('ops_guardar', {p_datos:d, p_uid:pedAntes.uid}) }).then(function(id){
      pedAntes = null; movs++;
      // Ya quedó guardado: si falla volver a leer, no se dice que no se guardó
      return cargar().then(function(){ return id }, function(){ return id });
    });
  }
  return rpc('prueba_pedido_guardar', {p_datos:d}).then(function(id){ return cargar().then(function(){ return id }) });
}
// Id de una opción del catálogo por su nombre (En chasis, Caja venta…)
function opId(nombre){ var r = null; (CAT ? CAT.caracteristicas : []).forEach(function(c){ (c.opciones || []).forEach(function(o){ if(!r && sinAcentos(o.nombre) === sinAcentos(nombre)) r = o.id }) }); return r }

/* ---------- Cargar ---------- */
var hoy = new Date(), hoyISO = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0') + '-' + String(hoy.getDate()).padStart(2, '0');
// Lo que regresa Supabase tal cual (lo usa el Mapa de la bodega de operaciones/bodegas)
var crudo = {};
// En vivo: lee todo lo capturado y lo vuelve a hacer en orden. Antes guarda lo que falte; si mientras se leía se hizo algo, lee otra vez
function cargarVivo(){
  var m0;
  return vaciar().then(function(){ m0 = movs; return rpc('ops_leer') }).then(function(r){
    if(m0 !== movs) return cargarVivo();
    CUENTA.rol = r.rol; CUENTA.bodega = r.bodega; CUENTA.ver = r.rol === 'admin';
    Datos.personas = (r.personas || []).map(function(p){ return {id:p.id, nombre:p.nombre, bodega:BOD[p.bodega], pin:p.pin} });
    if(!CAT) prepararCatalogo(r.catalogo);
    var regs = r.registros || [], pp = dePedidos(regs);
    var v = {}; (r.vendedores || []).forEach(function(x){ (v[x[1]] = v[x[1]] || {})[x[0]] = true }); VEND = v;
    B.VERS.length = 0;
    crudo.prod = pp.prod; crudo.taller = pp.taller; crudo.inv = {};
    var S = traducir({prod:pp.prod, ventas:pp.ventas, taller:pp.taller, inv:{}, kits:pp.kits, cont:pp.conts, plan:[]});
    todasVersiones(); ordenarVersiones();
    B.ponerS(S); Pruebas.repetir(regs); ponerFotos(regs); B.avisar();
    return S;
  });
}
function cargar(){
  if(VIVO) return cargarVivo();
  return Promise.all([
    rpc('inv_produccion', {p_bodega:null}), rpc('inv_ventas', {p_bodega:null}), rpc('inv_taller', {p_bodega:null}),
    rpc('inv_inventario', {p_bodega:null}), rpc('inv_contenedores', {p_bodega:null}),
    rpc('inv_plan', {p_bodega:'bodega1', p_semana:hoyISO}).catch(function(){ return null }),
    rpc('inv_plan', {p_bodega:'bodega2', p_semana:hoyISO}).catch(function(){ return null }),
    window.SIN_VEHICULOS ? rpc('prueba_pedidos') : null
  ]).then(function(x){
    vendedoresDe(x[1] || []);
    // Página de pruebas (operaciones/pruebas): igual a bodegas pero sin vehículos, órdenes ni aditamentos; solo los pedidos que se guardan ahí
    if(window.SIN_VEHICULOS){ var pp = dePedidos(x[7] || []); x[0] = []; x[1] = pp.ventas; x[2] = pp.taller; x[4] = (x[4] || []).concat(pp.conts); x[5] = null; x[6] = null }
    B.VERS.length = 0;
    crudo.prod = x[0]; crudo.taller = x[2]; crudo.inv = x[3];
    var S = traducir({prod:x[0], ventas:x[1], taller:x[2], inv:x[3], cont:x[4], plan:[x[5], x[6]].filter(Boolean)});
    todasVersiones(); ordenarVersiones();
    B.ponerS(S);
    if(window.SIN_VEHICULOS && window.Pruebas){ Pruebas.repetir(x[7] || []); ponerFotos(x[7]) }
    B.avisar();
    return S;
  });
}
// Historial real de un vehículo (se pide al abrir su ficha)
var detalles = {};
function detalle(v){
  if(!v || !v.real || VIVO) return Promise.resolve(null);
  if(detalles[v.real]) return Promise.resolve(detalles[v.real]);
  return rpc('inv_vehiculo', {p_id:v.real}).then(function(f){
    detalles[v.real] = f;
    var NOM = {importado:'Importado del Drive'};
    v.historial = (f.historial || []).map(function(h){
      return {ts:ms(h.fecha), fase:ETAPA[h.etapa] || h.etapa, accion:h.accion === 'avanza' || h.accion === 'entra' ? 'entra' : (NOM[h.accion] || h.accion), quien:'', nota:h.nota || ''};
    });
    if(!v.historial.length) v.historial.push({ts:v.desde, fase:v.fase, accion:'entra', quien:''});
    return f;
  }).catch(function(){ return null });
}

/* ---------- Entrada: solo admin ---------- */
function pantallaEntrar(msg){
  document.body.className = 'entrar';
  document.getElementById('app').innerHTML =
    '<form class="login" id="login"><span class="brand-m">BMA</span><h1>Operaciones</h1>' +
    '<label class="campo-l"><span>Usuario</span><input name="u" autocomplete="username" required></label>' +
    '<label class="campo-l"><span>Contraseña</span><input name="p" type="password" autocomplete="current-password" required></label>' +
    (msg ? '<p class="login-err">' + msg + '</p>' : '') +
    '<button class="btn pri" type="submit">Entrar</button></form>';
  document.getElementById('login').onsubmit = function(e){
    e.preventDefault();
    var u = this.u.value.trim(), p = this.p.value;
    sb.auth.signInWithPassword({email:u.indexOf('@') > 0 ? u : u + '@logistica.bma', password:p}).then(function(r){
      if(r.error) pantallaEntrar('Usuario o contraseña incorrectos.'); else arrancar();
    });
  };
}
function pantallaMensaje(t){
  document.body.className = 'entrar';
  document.getElementById('app').innerHTML = '<div class="login"><span class="brand-m">BMA</span><h1>Operaciones</h1><p>' + t + '</p>' +
    '<button class="btn sec" id="salirOp">Salir</button></div>';
  document.getElementById('salirOp').onclick = salir;
}
function salir(){
  if(VIVO){
    if(CUENTA.ver || window.DATOS_VIVO){ location.replace('../../'); return }
    vaciar().then(function(){ return sb.auth.signOut({scope:'local'}) }).then(function(){ location.replace('../../') }, function(){ UIx.toastError('Hay cambios sin guardar. Espera a que regrese el internet para salir.') });
    return;
  }
  sb.auth.signOut({scope:'local'}).then(function(){ location.reload() });
}
function arrancarVivo(){
  document.body.className = 'entrar';
  document.getElementById('app').innerHTML = '<div class="login"><span class="brand-m">BMA</span><p>Leyendo los datos…</p></div>';
  (window.DATOS_VIVO ? Promise.resolve({data:{session:{user:{id:'local'}}}}) : sb.auth.getSession()).then(function(r){
    if(!r.data.session){ location.replace('../../'); return }
    CUENTA.id = r.data.session.user.id;
    return cargar().then(function(){ window.UIx.arrancar() });
  }).catch(function(e){
    console.error(e);
    document.getElementById('app').innerHTML = '<div class="login"><span class="brand-m">BMA</span><h1>Operaciones</h1><p>' + (rechazada(e) ? 'Esta cuenta no tiene acceso.' : 'No se pudieron leer los datos. Revisa tu conexión.') + '</p><button class="btn pri" id="otraVez">Volver a intentar</button></div>';
    document.getElementById('otraVez').onclick = function(){ rechazada(e) ? location.replace('../../') : arrancarVivo() };
  });
}
function arrancar(){
  if(VIVO) return arrancarVivo();
  (window.DATOS_PRUEBA ? Promise.resolve({data:{session:true}}) : sb.auth.getSession()).then(function(r){
    if(!r.data.session) return pantallaEntrar();
    document.body.className = 'entrar';
    document.getElementById('app').innerHTML = '<div class="login"><span class="brand-m">BMA</span><p>Leyendo los datos…</p></div>';
    // logistica_ver_como solo la puede usar la cuenta admin: así se sabe que esta pantalla está en prueba para las demás
    rpc('logistica_ver_como').then(function(){
      return rpc('inv_catalogo').then(prepararCatalogo).then(cargar);
    }).then(function(){
      window.UIx.arrancar();
    }).catch(function(err){
      var m = err && err.message || '';
      if(/admin|acceso|permiso|permission/i.test(m) || err && err.code === 'P0001') pantallaMensaje('Esta pantalla todavía está en prueba.');
      else pantallaMensaje('No se pudieron leer los datos. Revisa tu conexión.');
    });
  });
}

// Opciones de aditamento del catálogo (para "Hacer aditamento" de Herrería)
function opcionesAdit(){
  var res = [];
  (CAT ? CAT.caracteristicas : []).forEach(function(c){
    if(!carAdit[c.id] || c.activa === false) return;
    (c.opciones || []).forEach(function(o){ if(o.activa !== false) res.push({id:o.id, nombre:o.nombre, car:c.nombre, carId:c.id}) });
  });
  return res;
}
// Nombres de las piezas del catálogo (página de pruebas: pieza dañada)
function piezas(){ return (CAT && CAT.piezas || []).filter(function(p){ return p.activo !== false }).map(function(p){ return p.nombre }) }
window.Datos = {cuenta:CUENTA, personas:null, piezas:piezas, cargar:cargar, detalle:detalle, salir:salir, sb:sb, crudo:crudo, aditamentos:aditamentos, opcionesAdit:opcionesAdit,
  vendedores:vendedores, subirFoto:subirFoto, guardarPedido:guardarPedido, guardarAccion:guardarAccion, opId:opId};
window.addEventListener('DOMContentLoaded', arrancar);
})();
