/* Página de pruebas · modo tablet (15-dic-2026, pedido del usuario).
   Una sola cuenta "Tablets" para todas las tablets: cada tablet escoge su bodega una vez (se recuerda en el navegador)
   y cada empleado entra con su nombre y su PIN. Por ahora solo las dos revisiones:
   Revisión, mecánica y activación y Revisión final. Si algo sale mal, pide nota y foto; al pasar la revisión final,
   una foto del vehículo terminado. Las fotos van a Supabase Storage (prueba-fotos) y se ven en la ficha del vehículo. */
(function(){
'use strict';
var B = BMA, X = UIx, ico = X.ico, esc = X.esc, $ = X.$;

/* Empleados de prueba (los nombres reales nunca van en el repo: el usuario los pasará y se guardarán en Supabase) */
var PERSONAS = (window.PERSONAS_PRUEBA || []).concat([
  {id:'e-b1', nombre:'Encargado Bodega 1', bodega:'b1', pin:'1111'},
  {id:'e-b2', nombre:'Encargado Bodega 2', bodega:'b2', pin:'2222'}
]);
var ESTACIONES = [
  {id:'revision', n:'Revisión, mecánica y activación', ic:'clipboard'},
  {id:'final', n:'Revisión final', ic:'shield'}
];
var T = {cont:null, bod:localStorage.getItem('bma-tablet-bodega') || null, persona:null, elegido:null, pin:'', est:null, veh:null, rev:null, det:'', fotos:[], q:'', guardando:false, cambio:null};

/* ---------- Fotos (también las usa la computadora: "Agregar foto" de la ficha) ---------- */
// Achica la foto (lado mayor 1280 px, JPEG) antes de subirla, para no gastar datos ni espacio
function preparar(file){
  return new Promise(function(ok, mal){
    if(!file) return mal(new Error('Sin foto'));
    var r = new FileReader();
    r.onerror = function(){ mal(new Error('No se pudo leer la foto')) };
    r.onload = function(){
      var img = new Image();
      img.onerror = function(){ mal(new Error('No se pudo leer la foto')) };
      img.onload = function(){
        var k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        var url = c.toDataURL('image/jpeg', .72);
        c.toBlob(function(blob){ ok({blob:blob, url:url}) }, 'image/jpeg', .72);
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}
function quien(){ var u = X.U(); return X.UI.persona ? X.UI.persona.nombre : u ? u.nombre : '' }
// Sube la foto y la anota en el vehículo; regresa una promesa
function guardar(v, prep, nota, fase){
  var ts = Date.now(), ruta = v.id + '/' + ts + '-' + Math.random().toString(36).slice(2, 7) + '.jpg';
  return Datos.subirFoto(ruta, prep.blob, prep.url).then(function(guardada){
    var f = {tipo:'foto', veh:v.id, fase:fase || v.fase, ruta:guardada, ts:ts, quien:quien(), nota:nota || null};
    return Datos.guardarAccion(f).then(function(){
      (B.S.fotos[v.id] = B.S.fotos[v.id] || []).push({ts:ts, fase:f.fase, ruta:guardada, src:prep.url, quien:f.quien, nota:f.nota});
      return f;
    });
  });
}
window.Fotos = {preparar:preparar, guardar:guardar};

/* ---------- Tablet ---------- */
// En vivo los nombres y su PIN vienen de Supabase (logistica.ops_personas)
function gente(){ return window.EN_VIVO ? Datos.personas || [] : PERSONAS }
function persona(id){ return gente().filter(function(p){ return p.id === id })[0] }
function bodNom(id){ var b = B.bodega(id); return b ? b.nombre + (b.apodo ? ' · ' + b.apodo : '') : id }
function deEst(id){
  return B.S.vehiculos.filter(function(v){ return v.bodega === T.bod && v.fase === id })
    .sort(function(a, b){ return a.desde - b.desde });
}
// Mensaje grande al guardar (consejo, 15-dic-2026: que se vea claro que se guardó y a dónde pasó)
function hecho(t, sub, rep){
  var d = document.createElement('div'); d.className = 'hecho tb-hecho' + (rep ? ' rep' : '');
  d.innerHTML = '<div>' + ico('check') + '<span>' + esc(t) + '</span>' + (sub ? '<small style="font-weight:500;color:var(--muted);font-size:16px">' + esc(sub) + '</small>' : '') + '</div>';
  document.body.appendChild(d);
  d.onclick = function(){ d.remove() }; setTimeout(function(){ d.remove() }, 3500);
}
function remDe(v){ return B.corto(v) }
function datosVeh(v){
  return '<b class="tb-rem">' + esc(remDe(v)) + '</b><span>' + esc(B.nombreVeh(v)) + '</span><span>' + X.pc(v.color) + ' ' + esc(B.color(v.color).nombre) + '</span>' +
    (v.serie ? '<span>Serie ' + esc(v.serie) + '</span>' : '') + (v.especial ? '<span class="chip navy">Especial</span>' : '');
}

function teclado(titulo, pista){
  return '<div class="tab-b"><div class="pin"><b style="font-size:20px">' + esc(titulo) + '</b><div class="pin-pts">' + [0, 1, 2, 3].map(function(i){ return '<i class="' + (T.pin.length > i ? 'on' : '') + '"></i>' }).join('') + '</div>' +
    (T.pinMal ? '<span style="color:var(--red-t);font-weight:600">PIN incorrecto</span>' : '<span style="color:var(--muted)">' + (esc(pista) || '&nbsp;') + '</span>') +
    '<div class="pin-k">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(function(k){ return k === '' ? '<span></span>' : '<button data-k="' + k + '">' + k + '</button>' }).join('') + '</div></div></div>';
}

function pintar(){
  var c = T.cont; if(!c) return;
  var top = function(titulo, atras){
    return '<div class="tab-top">' + (atras ? '<button class="tab-atras" data-atras="' + atras + '">' + ico('chevL') + 'Atrás</button>' : '') + '<span class="tb-esp"></span>' +
      (T.bod && !T.rev ? '<button class="tab-atras tb-act' + (T.actualizando ? ' gira' : '') + '" data-act title="Actualizar">' + ico('refresh') + '<span>Actualizar</span></button>' : '') +
      (T.persona ? '<span class="chip" style="height:40px;font-size:16px">' + esc(T.persona.nombre) + '</span><button class="tab-atras" data-salir>Salir</button>'
        : '<button class="tab-atras" data-demo>' + ico('users') + (window.EN_VIVO ? 'Cuenta' : 'Ver la app como') + '</button>') + '</div>' +
      // El título de la estación va en su propio renglón, abajo de la barra (pedido del usuario, 15-dic-2026: no se alcanzaba a ver)
      '<h1 class="tb-tit">' + esc(titulo) + '</h1>' };
  var h = '';
  if(!T.bod || T.cambio === 'escoger'){
    h = top('¿De qué bodega es esta tablet?', T.bod ? 'cambio' : '') + '<div class="tab-b"><div class="est">' + B.BODEGAS.map(function(b){
      return '<button class="est-o" data-bod="' + b.id + '"><span class="ic">' + ico('layers') + '</span><b>' + esc(b.nombre) + '</b><small>' + esc(b.apodo || '') + '</small></button>' }).join('') +
      '</div><p class="tb-nota">Se escoge una sola vez; la tablet la recuerda.</p></div>';
  } else if(T.cambio === 'pin'){
    h = top('Cambiar bodega', 'cambio') + teclado('Escribe el PIN de alguien de ' + B.bodega(T.bod).nombre, '');
  } else if(!T.persona && !T.elegido){
    var ps = gente().filter(function(p){ return p.bodega === T.bod });
    h = top('¿Quién eres?') + '<div class="tab-b"><div class="pin"><div class="quien">' + ps.map(function(p){
      return '<button data-p="' + p.id + '"><span class="av" style="background:#8E8E93">' + esc(p.nombre.split(' ').map(function(x){ return x[0] }).join('').slice(0, 2)) + '</span>' + esc(p.nombre) + '</button>' }).join('') + '</div>' +
      '<button class="tb-link" data-cambod>' + esc(bodNom(T.bod)) + ' · Cambiar bodega</button></div></div>';
  } else if(!T.persona){
    var pp = persona(T.elegido);
    h = top(pp.nombre, 'quien') + teclado('Escribe tu PIN', window.EN_VIVO ? '' : 'PIN de prueba: ' + pp.pin);
  } else if(!T.est){
    h = top('¿Qué vas a revisar?') + '<div class="tab-b"><div class="est">' + ESTACIONES.map(function(e){
      var n = deEst(e.id).length;
      return '<button class="est-o" data-est="' + e.id + '"><span class="ic">' + ico(e.ic) + '</span><b>' + e.n + '</b><small>' + n + ' vehículo' + (n === 1 ? '' : 's') + '</small></button>';
    }).join('') + '</div></div>';
  } else if(!T.rev){
    var e = ESTACIONES.filter(function(x){ return x.id === T.est })[0], q = X.norm(T.q || '');
    var vs = deEst(T.est).filter(function(v){ return !q || X.norm(remDe(v)).indexOf(q) >= 0 || X.norm(v.serie || '').indexOf(q) >= 0 });
    h = top(e.n, 'est') + '<div class="tab-b"><div class="tb-busca">' + ico('search') + '<input id="tbQ" placeholder="Buscar remisión" value="' + esc(T.q || '') + '" inputmode="search"></div>' +
      (vs.length ? '<div class="tvs">' + vs.map(function(v){
        return '<button class="tvs-o" data-v="' + v.id + '">' + X.sil(v) + '<div class="tb-dat">' + datosVeh(v) + '</div></button>';
      }).join('') + '</div>' : '<div class="vacio-g" style="font-size:18px"><b>' + (q ? 'No hay esa remisión aquí' : 'No hay vehículos por revisar') + '</b></div>') + '</div>';
  } else {
    var v = B.V(T.veh), r = T.rev, malos = r.filter(function(x){ return x.r === 'mal' }), falta = r.filter(function(x){ return !x.r }).length, fin = T.est === 'final';
    var pideFoto = malos.length || fin;
    h = top(fin ? 'Revisión final' : 'Revisión, mecánica y activación', 'veh') + '<div class="tab-b"><div class="tvd"><div>' + X.sil(v) + '<div class="tb-dat grande">' + datosVeh(v) + '</div></div><div class="grandes">' +
      '<div class="check">' + r.map(function(x, i){ return '<div class="check-r"><span>' + esc(x.t) + '</span>' +
        (x.r === 'na' ? '<span class="chip" style="flex:0">No aplica</span>' : '<div class="tri tb-tri"><button class="ok' + (x.r === 'ok' ? ' on' : '') + '" data-i="' + i + '" data-r="ok">' + ico('check') + '</button><button class="mal' + (x.r === 'mal' ? ' on' : '') + '" data-i="' + i + '" data-r="mal">' + ico('x') + '</button></div>') + '</div>' }).join('') + '</div>' +
      (malos.length ? '<div class="instr">' + ico('alert') + '<span>Se va a Reparación. Escribe qué encontraste y toma una foto.</span></div>' +
        '<textarea id="tDet" class="tb-det" placeholder="¿Qué encontraste?">' + esc(T.det || '') + '</textarea>' : '') +
      (pideFoto ? '<div class="tb-fotos">' + T.fotos.map(function(f, i){ return '<span class="tb-ft"><img src="' + f.url + '" alt=""><button data-qf="' + i + '" title="Quitar">' + ico('x') + '</button></span>' }).join('') +
        '<label class="tb-ft nueva">' + ico('camera') + '<span>' + (malos.length ? 'Foto de lo que encontraste' : 'Foto del vehículo terminado') + '</span><input type="file" accept="image/*" capture="environment" hidden id="tFoto"></label></div>' : '') +
      '<button class="gbtn ' + (malos.length ? 'rojo' : 'verde') + '" data-fin' + (falta || T.guardando ? ' disabled' : '') + '>' + ico(malos.length ? 'hammer' : 'check') +
        (T.guardando ? 'Guardando…' : falta ? 'Faltan ' + falta + ' punto' + (falta === 1 ? '' : 's') : malos.length ? 'Mandar a Reparación' : 'Pasó la revisión') + '</button></div></div></div>';
  }
  c.innerHTML = h;
  var tq = $('#tbQ', c); if(tq){ tq.oninput = function(){ T.q = tq.value; var p = tq.selectionStart; pintar(); var n = $('#tbQ'); if(n){ n.focus(); n.setSelectionRange(p, p) } } }
  var tf = $('#tFoto', c); if(tf) tf.onchange = function(){
    var td = $('#tDet', c); if(td) T.det = td.value;
    preparar(tf.files[0]).then(function(p){ T.fotos.push(p); pintar() }, function(e){ X.toastError(e.message) });
  };
  var td2 = $('#tDet', c); if(td2) td2.oninput = function(){ T.det = td2.value };
  X.anotarCapa();
}

function abrirRevision(v){
  var lista = T.est === 'final' ? B.CHECK_FINAL : B.CHECK_REV;
  T.veh = v.id; T.fase0 = v.fase; T.abierto = Date.now(); T.det = ''; T.fotos = [];
  T.rev = lista.map(function(x){ return {t:x.t, crit:x.crit, r:T.est === 'final' && !v.especial && /Caja/.test(x.t) ? 'na' : null} });
}
function cerrarRevision(){ T.rev = null; T.veh = null; T.fotos = []; T.det = ''; T.guardando = false }
// ¿Ya marcó algo en la revisión? Entonces Atrás y Salir preguntan antes (pedido del usuario, 16-dic-2026)
function hayAlgo(){
  if(!T.rev) return false;
  var td = $('#tDet'); if(td) T.det = td.value;
  return T.rev.some(function(x){ return x.r === 'ok' || x.r === 'mal' }) || !!(T.det && T.det.trim()) || T.fotos.length > 0;
}
function salirDe(fn){
  if(!hayAlgo()){ fn(); return }
  X.seguro('¿Salir de la revisión?', 'Se va a perder lo que marcaste y no se guarda nada.', 'Sí, salir', fn);
}
// El técnico sigue adentro si se recarga la página (solo en esta tablet, sessionStorage); regresa a la pantalla principal
function recordarPersona(p){ try{ if(p) sessionStorage.setItem('bma-tablet-persona', p.id); else sessionStorage.removeItem('bma-tablet-persona') }catch(e){} }

// Quién lo movió, a dónde y a qué hora: lo último de su historial
function yaCambio(v){
  if(!v) return 'Ya no está en la lista de la bodega.';
  var ult = v.historial.filter(function(x){ return x.accion === 'entra' }).slice(-1)[0], f = B.fase(v.fase), a = f ? f.nombre : 'otra estación';
  if(!ult) return remDe(v) + ' ahora está en ' + a + '.';
  var d = new Date(ult.ts), hoy = d.toDateString() === new Date().toDateString();
  return (ult.quien || 'Alguien más') + ' pasó ' + remDe(v) + ' a ' + a + (hoy ? '' : ' el ' + d.toLocaleDateString('es-MX', {day:'numeric', month:'long'})) + ' a las ' + d.toLocaleTimeString('es-MX', {hour:'numeric', minute:'2-digit'}).replace(/\.$/, '') + '.';
}
// Ventana grande que se queda hasta picar Entendido
function avisoGrande(t, txt){
  X.seguro(t, txt, 'Entendido', null, null);
  var w = document.querySelector('.np-ven.seguro'); if(!w) return;
  w.classList.add('tb-aviso'); if(w.previousElementSibling) w.previousElementSibling.onclick = null;
}

function terminar(){
  var malos = T.rev.filter(function(x){ return x.r === 'mal' }), fin = T.est === 'final';
  if(malos.length && !(T.det || '').trim()){ X.toastError('Escribe qué encontraste'); return }
  if((malos.length || fin) && !T.fotos.length){ X.toastError(malos.length ? 'Toma una foto de lo que encontraste' : 'Toma una foto del vehículo terminado'); return }
  T.guardando = true; pintar();
  var id = T.veh, fase0 = T.fase0;
  // Antes de guardar, se vuelve a leer cómo está: si otra tablet o la computadora ya lo movió, no se duplica
  Datos.cargar().then(function(){
    var v = B.V(id);
    if(!v || v.fase !== fase0){
      // La nota y las fotos de lo que salió mal se quedan en la ficha (punto 6, 17-dic-2026). Si no se pueden guardar, la revisión sigue abierta
      var txt = yaCambio(v), guarda = v && malos.length;
      return Promise.all(guarda ? T.fotos.map(function(p){ return guardar(v, p, T.det.trim(), fase0) }) : []).then(function(){
        cerrarRevision(); pintar();
        avisoGrande('Este vehículo ya cambió', txt + (guarda ? ' Tu nota y tus fotos quedaron en su ficha, en Fotografías.' : ''));
      });
    }
    var nota = malos.length ? T.det.trim() : null;
    return Promise.all(T.fotos.map(function(p){ return guardar(v, p, nota) })).then(function(){
      try{ B.hacer('revisar', v, T.rev, malos.length ? {detalle:nota, fotos:T.fotos.length, porConfirmar:true} : null) }
      catch(err){ T.guardando = false; pintar(); X.toastError(typeof err === 'string' ? err : err.message); return }
      hecho(malos.length ? 'Se fue a Reparación' : 'Listo, se guardó', remDe(v) + (malos.length ? ' · el encargado lo va a confirmar' : fin ? ' pasó a Listo' : ' pasó a Detallado y pintura'), malos.length);
      cerrarRevision(); pintar();
    });
  }).catch(function(e){ T.guardando = false; pintar(); X.toastError('No se guardó: ' + (e && e.message || 'revisa tu conexión') + '. Vuelve a intentar.') });
}

function clic(e){
  var b = e.target.closest('button'); if(!b || !T.cont.contains(b)) return;
  var d = b.dataset;
  if(d.demo !== undefined){ X.menuDemo(b); return }
  if(d.act !== undefined){ actualizar(true); return }
  if(d.bod){ T.bod = d.bod; T.cambio = null; localStorage.setItem('bma-tablet-bodega', d.bod); X.U().bodega = d.bod; pintar(); return }
  if(d.cambod !== undefined){ X.seguro('¿Cambiar la bodega de esta tablet?', 'Ahora es de ' + bodNom(T.bod) + '. Te va a pedir el PIN de alguien de esa bodega.', 'Sí, cambiar', function(){ T.cambio = 'pin'; T.pin = ''; T.pinMal = false; pintar() }, 'No', true); return }
  if(d.salir !== undefined){ salirDe(function(){ T.persona = null; X.UI.persona = null; recordarPersona(null); T.elegido = null; T.est = null; cerrarRevision(); T.pin = ''; pintar() }); return }
  if(d.atras){
    if(T.guardando) return;
    if(d.atras === 'veh'){ salirDe(function(){ cerrarRevision(); pintar() }); return }
    if(d.atras === 'cambio'){ T.cambio = null; T.pin = ''; T.pinMal = false }
    if(d.atras === 'quien'){ T.elegido = null; T.pin = '' }
    if(d.atras === 'est'){ T.est = null; T.q = '' }
    pintar(); return;
  }
  if(d.p){ T.elegido = d.p; T.pin = ''; T.pinMal = false; pintar(); return }
  if(d.k !== undefined){
    T.pinMal = false;
    if(d.k === '⌫') T.pin = T.pin.slice(0, -1); else if(T.pin.length < 4) T.pin += d.k;
    if(T.cambio === 'pin'){
      if(T.pin.length === 4){
        if(gente().some(function(x){ return x.bodega === T.bod && x.pin === T.pin })) T.cambio = 'escoger'; else T.pinMal = true;
        T.pin = '';
      }
      pintar(); return;
    }
    if(T.pin.length === 4){ var p = persona(T.elegido); if(p.pin === T.pin){ T.persona = p; X.UI.persona = p; recordarPersona(p) } else { T.pinMal = true; T.pin = '' } }
    pintar(); return;
  }
  if(d.est){ T.est = d.est; T.q = ''; pintar(); return }
  if(d.v){ abrirRevision(B.V(d.v)); pintar(); return }
  if(d.r){ T.rev[+d.i].r = T.rev[+d.i].r === d.r ? null : d.r; var td = $('#tDet'); if(td) T.det = td.value; pintar(); return }
  if(d.qf){ T.fotos.splice(+d.qf, 1); pintar(); return }
  if(d.fin !== undefined && !T.guardando) terminar();
}

// La lista se vuelve a leer sola cada 20 segundos (lo que hacen las otras tablets o la computadora), salvo a media revisión
var reloj = null;
function refrescar(){
  if(!T.cont || !document.body.contains(T.cont) || T.rev || T.guardando || document.hidden) return;
  if(document.activeElement && document.activeElement.id === 'tbQ') return;
  actualizar(false);
}
// Botón Actualizar (pedido del usuario, 15-dic-2026) y cada 20 segundos o al volver a la tablet
function actualizar(aviso){
  if(T.actualizando) return;
  T.actualizando = true; if(aviso) pintar();
  Datos.cargar().then(function(){ T.actualizando = false; if(!T.rev) pintar() }, function(){ T.actualizando = false; if(!T.rev) pintar(); if(aviso) X.toastError('No se pudo actualizar. Revisa tu conexión.') });
}
document.addEventListener('visibilitychange', function(){ if(!document.hidden) refrescar() });
window.Tablet = {
  abrir:function(c){
    T.cont = c; T.persona = null; T.elegido = null; T.est = null; T.cambio = null; cerrarRevision(); T.pin = ''; X.UI.persona = null;
    var guard = null; try{ guard = persona(sessionStorage.getItem('bma-tablet-persona')) }catch(e){}
    if(guard && guard.bodega === T.bod){ T.persona = guard; X.UI.persona = guard }
    if(T.bod) X.U().bodega = T.bod;
    c.onclick = clic; pintar();
    if(!reloj) reloj = setInterval(refrescar, 20000);
  },
  pintar:function(){ if(!T.rev) pintar() }
};
})();
