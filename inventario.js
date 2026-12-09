/* Inventario de bodegas dentro de Logística (fase 1).
   Datos: solo por las funciones public.inv_* de Supabase, que revisan rol y bodega.
   Diseño (pedido del usuario): muy limpio, para gente a la que no se le da la tecnología.
   Nada de <select>: toda elección abre la "lista para escoger" (la misma de la app de Catálogo).
   Nada de filtros regados: se navega con el menú. */
(function(){
  var I = window.Inventario;
  var E = {sb: null, raiz: null, salir: null, rol: null, bodega: null, verBodega: null, seccion: null, cat: null, iniciado: false};
  var BODEGAS = [{valor: 'bodega1', nombre: 'Bodega 1'}, {valor: 'bodega2', nombre: 'Bodega 2'}];

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] }) }
  function q(sel, base){ return (base||document).querySelector(sel) }
  function nombreBodega(b){ var x = BODEGAS.filter(function(o){ return o.valor===b })[0]; return x ? x.nombre : 'Las dos bodegas' }
  function puedeEscribir(){ return E.rol==='admin' || E.rol==='bodega' }
  // Mensaje de Supabase en palabras: los nuestros ya vienen en español; los demás, uno genérico
  function mensaje(err){
    var m = err && err.message || '';
    if(/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ ]/.test(m) && !/permission|violates|syntax|function|column|relation/i.test(m)) return m;
    return 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.';
  }
  function rpc(nombre, args){
    return E.sb.rpc(nombre, args||{}).then(function(r){ if(r.error) throw r.error; return r.data });
  }
  function fechaLarga(iso){
    if(!iso) return '';
    var d = new Date(iso + (String(iso).length===10 ? 'T12:00:00' : ''));
    return d.toLocaleDateString('es-MX', {day:'numeric', month:'long', year:'numeric'});
  }
  function hoyISO(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0') }

  // ---------------------------------------------------------------- Íconos (líneas, como Logística)
  var ICO = {
    recibir: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5 10 4l7 3.5v7L10 18l-7-3.5z"/><path d="M3 7.5 10 11l7-3.5M10 11v7"/></svg>',
    contenedores: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="2.5" y="4" width="15" height="12" rx="1.5"/><path d="M6 7v6M10 7v6M14 7v6"/></svg>',
    inventario: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h14M3 10h14M3 14h9"/></svg>',
    catalogos: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3.5h9.5L16 6v10.5H4z"/><path d="M7 8h6M7 11h6M7 14h3"/></svg>',
    cambios: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="7"/><path d="M10 6v4l3 2"/></svg>',
    venta: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="7"/><path d="M10 6.5v7M6.5 10h7"/></svg>',
    ventas: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.5h10v13l-2.5-1.5L10 16.5 7.5 15 5 16.5z"/><path d="M7.5 7.5h5M7.5 10.5h5"/></svg>',
    vehiculos: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12.5h2l1.5-4h5l2 4H17"/><path d="M3 12.5V15h14v-2.5"/><circle cx="6" cy="15" r="1.6"/><circle cx="14" cy="15" r="1.6"/></svg>',
    kits: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2.5l6.5 3.2v8.6L10 17.5l-6.5-3.2V5.7z"/><path d="M3.5 5.7L10 9l6.5-3.3M10 9v8.5M6.8 4.1l6.5 3.3"/></svg>',
    piezas: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="3"/><path d="M10 2.5v2.2M10 15.3v2.2M2.5 10h2.2M15.3 10h2.2M4.7 4.7l1.6 1.6M13.7 13.7l1.6 1.6M4.7 15.3l1.6-1.6M13.7 6.3l1.6-1.6"/></svg>',
    produccion: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12.5 4.5a3 3 0 0 0 3.5 3.8l-7.7 7.7a1.6 1.6 0 0 1-2.3-2.3l7.7-7.7a3 3 0 0 0-1.2-1.5z"/></svg>',
    mapa: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="3.5" width="15" height="13" rx="1.5"/><path d="M2.5 9.5h6v7M8.5 3.5v3M12 9.5h5.5"/></svg>',
    plegar: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="3.5" width="15" height="13" rx="2"/><path d="M7.5 3.5v13"/></svg>',
    plan: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="13" rx="2"/><path d="M3 8h14M7 2.5v3M13 2.5v3M6.5 11.5l1.5 1.5 3-3"/></svg>',
    taller: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16.5h14"/><path d="M5 16.5V8.5h10v8"/><path d="M8 8.5V5.5h4v3"/><path d="M8 12h4"/></svg>',
    showrooms: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5 4.5 4h11L17 8.5"/><path d="M3 8.5h14v8H3z"/><path d="M8 16.5v-4h4v4"/></svg>',
    flecha: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 3 5 5-5 5"/></svg>'
  };

  // ---------------------------------------------------------------- Secciones del menú
  // Por módulos, en el orden que pidió el usuario (21-nov-2026): Contenedores, Ventas, Inventario; luego Producción y Administración
  ICO.vh_ventas = ICO.ventas; ICO.vh_showroom = ICO.showrooms;
  var SECCIONES = [
    // Mapa de la bodega: inicio de las bodegas en computadora (pedido del usuario, 26-nov-2026; inventario-mapa.js)
    {id: 'mapa',         grupo: 'Inicio',       nombre: 'Mapa de la bodega',    sub: 'Todo de un vistazo',               roles: ['admin','bodega','lectura']},
    {id: 'recibir',      grupo: 'Contenedores', nombre: 'Recibir contenedor',   sub: 'Registrar lo que llegó',           roles: ['admin','bodega']},
    {id: 'contenedores', grupo: 'Contenedores', nombre: 'Lista de contenedores', sub: 'Revisar y consultar',             roles: ['admin','bodega','lectura']},
    // "Ventas" pasó a "Órdenes": de cliente o de showroom (pedido del usuario, 26-nov-2026)
    {id: 'ventas',       grupo: 'Órdenes',      nombre: 'Lista de órdenes',     sub: 'Por armar, esperando piezas…',     roles: ['admin','bodega','lectura']},
    {id: 'venta',        grupo: 'Órdenes',      nombre: 'Nueva orden',          sub: 'De cliente o de showroom',         roles: ['admin','bodega']},
    // Control (1-dic-2026, pedido del usuario): la computadora del mapa; el inventario de vehículos pasó aquí e Inventario solo maneja piezas
    {id: 'vehiculos',    grupo: 'Control',      nombre: 'Vehículos',            sub: 'Listos, en proceso, en espera…',   roles: ['admin','bodega','lectura']},
    // Ventas y Showroom (9-dic-2026, pedido del usuario): un vehículo por renglón, como en el Drive
    {id: 'vh_ventas',    grupo: 'Control',      nombre: 'Ventas',               sub: 'Como la hoja del Drive',           roles: ['admin','bodega','lectura']},
    {id: 'vh_showroom',  grupo: 'Control',      nombre: 'Showroom',             sub: 'Showroom y existencia',            roles: ['admin','bodega','lectura']},
    // Kits de armado y Piezas van separados (8-dic-2026, pedido del usuario): en Piezas irán dañadas, faltantes y prestadas
    {id: 'kits',         grupo: 'Inventario',   nombre: 'Kits de armado',       sub: 'Un kit por chasis, con todo el despiece', roles: ['admin','bodega','lectura']},
    {id: 'piezas',       grupo: 'Inventario',   nombre: 'Piezas',               sub: 'Dañadas y faltantes',              roles: ['admin','bodega','lectura']},
    {id: 'plan',         grupo: 'Producción',   nombre: 'Plan de armado',       sub: 'Lo que se arma hoy',       roles: ['admin','bodega','lectura']},
    {id: 'produccion',   grupo: 'Producción',   nombre: 'Línea de producción',  sub: 'Pasar vehículos de etapa',         roles: ['admin','bodega','lectura']},
    // Taller de aditamentos (30-nov-2026): cajas y toldos de los especiales, aparte del vehículo (inventario-taller.js)
    {id: 'taller',       grupo: 'Producción',   nombre: 'Herrería', sub: 'Cajas y toldos de los especiales', roles: ['admin','bodega','lectura']},
    {id: 'catalogos',    grupo: 'Administración', nombre: 'Catálogos',          sub: 'Modelos, colores, piezas',         roles: ['admin']},
    {id: 'cambios',      grupo: 'Administración', nombre: 'Cambios',            sub: 'Lo que corrigieron las bodegas',   roles: ['admin']}  ];
  var DIBUJAR = {};          // id de sección -> function(main)
  var CUENTA = {};           // id de sección -> número para la burbuja (o '')
  var NUEVO = {};            // id de sección -> true: entró algo nuevo (punto naranja hasta que se visita)
  function marcarNuevo(id){ if(E.seccion !== id){ NUEVO[id] = true; dibujarMenu(); } }

  // Letrero que aparece abajo unos segundos ("Se guardó la venta 153"), en lugar de una pantalla de "Listo"
  var letrero = null, letreroT = null;
  function avisar(texto){
    if(!letrero){ letrero = document.createElement('div'); letrero.className = 'inv-letrero'; letrero.setAttribute('role', 'status'); document.body.appendChild(letrero); }
    letrero.innerHTML = '<span class="ok">✓</span>' + esc(texto);
    letrero.classList.add('on');
    clearTimeout(letreroT); letreroT = setTimeout(function(){ letrero.classList.remove('on') }, 3800);
  }

  // Plegado por omisión, para que el mapa y las pantallas tengan más espacio; se recuerda en el navegador
  function menuChico(){ try { return localStorage.getItem('logistica.menuChico')!=='0' } catch(e){ return true } }
  // Carlos (8-dic-2026, pedido del usuario) tampoco lleva menú: solo ve el mapa a pantalla completa (window.SOLO_MAPA lo pone index.html)
  function sinMenu(){ return (E.rol==='bodega' || !!window.SOLO_MAPA) && !!(H.mapaCabe && H.mapaCabe()) }
  // Para las bodegas, su nombre va en la barra de arriba (ya no hay menú donde ponerlo). "Salir" se quitó el 30-nov-2026:
  // ahora se cierra sesión desde el círculo de la cuenta, junto al logo (cuenta.js)
  function barraBodega(){
    var bar = document.querySelector('header.bar'), x = document.querySelector('.inv-bar-bodega');
    var carlos = E.rol!=='bodega' && !!window.SOLO_MAPA;
    if((E.rol!=='bodega' && !carlos) || !bar){ if(x) x.remove(); return; }
    if(!x){
      // Va antes del círculo de la cuenta, que queda hasta la derecha (8-dic-2026, pedido del usuario)
      x = document.createElement('div'); x.className = 'inv-bar-bodega'; bar.insertBefore(x, document.getElementById('cuentaDer'));
      x.addEventListener('click', function(e){
        var b = e.target.closest('[data-bar-sec]'); if(b && b.getAttribute('aria-selected')!=='true') ir(b.dataset.barSec);
        var d = e.target.closest('[data-bar-bod]'); if(d && d.getAttribute('aria-selected')!=='true'){ E.verBodega = d.dataset.barBod; ir(E.seccion); barraBodega(); }
      });
    }
    // Carlos (8-dic-2026, pedido del usuario): un botón para ver una bodega u otra
    if(carlos){
      if(!E.verBodega) E.verBodega = 'bodega1';
      x.innerHTML = '<div class="inv-bar-pest" role="tablist" aria-label="Qué bodega ver">'+BODEGAS.map(function(b){
        return '<button type="button" role="tab" data-bar-bod="'+b.valor+'" aria-selected="'+(E.verBodega===b.valor)+'">'+esc(b.nombre)+'</button>';
      }).join('')+'</div>';
      return;
    }
    // Dos pestañas en computadora (5-dic-2026, pedido del usuario): el Mapa de la bodega y Vehículos (todos y en qué paso van)
    var pest = '';
    if(H.mapaCabe && H.mapaCabe()){
      // Vehículos primero: es con la que entran las bodegas (9-dic-2026); luego Ventas y Showroom, como en el Drive
      var tabs = [['vehiculos', ICO.vehiculos, 'Vehículos'], ['vh_ventas', ICO.ventas, 'Ventas'], ['vh_showroom', ICO.showrooms, 'Showroom']];
      var enAlguna = tabs.some(function(b){ return E.seccion===b[0] });
      pest = '<div class="inv-bar-pest" role="tablist">'+tabs.map(function(b){
        return '<button type="button" role="tab" data-bar-sec="'+b[0]+'" aria-selected="'+(E.seccion===b[0])+'">'+b[1]+b[2]+'</button>';
      }).join('')+'<button type="button" role="tab" data-bar-sec="mapa" aria-selected="'+!enAlguna+'">'+ICO.mapa+'Mapa</button></div>';
    }
    // El nombre de la bodega ya va junto al círculo de la cuenta (más grande y en negritas)
    x.innerHTML = pest;
  }
  function secciones(){ return SECCIONES.filter(function(s){ return s.roles.indexOf(E.rol) > -1 && (!s.solo || E.sesion && E.sesion[s.solo]) }) }

  function dibujarMenu(){
    var m = q('.inv-menu', E.raiz); if(!m) return;
    var quien = E.rol==='bodega' ? nombreBodega(E.bodega) : (E.rol==='admin' ? 'Administrador' : 'Consulta');
    // El menú se pliega a una columna de íconos para dar más espacio (pedido del usuario, 26-nov-2026)
    var chico = menuChico(), inv = q('.inv', E.raiz);
    if(inv) inv.classList.toggle('menu-chico', chico);
    // Las bodegas en computadora no llevan menú: el mapa es el menú (pedido del usuario, 28-nov-2026)
    if(inv) inv.classList.toggle('sin-menu', sinMenu());
    var html = '<div class="inv-quien"><span class="iq-txt">Inventario<b>'+esc(quien)+'</b></span>'+
      '<button type="button" class="inv-plegar" data-accion="plegar" aria-expanded="'+(!chico)+'" aria-label="'+(chico ? 'Abrir el menú' : 'Plegar el menú')+'" title="'+(chico ? 'Abrir el menú' : 'Plegar el menú')+'">'+ICO.plegar+'</button></div>';
    if(E.rol!=='bodega'){
      html += '<button type="button" class="elegir" data-accion="bodega" style="margin:0 0 10px">'+
        '<span><span class="et">Viendo</span><span class="va">'+esc(nombreBodega(E.verBodega))+'</span></span><span class="fl">'+ICO.flecha+'</span></button>';
    }
    var grupo = null;
    secciones().forEach(function(s){
      if(s.grupo !== grupo){ grupo = s.grupo; html += '<div class="inv-grupo">'+esc(grupo)+'</div>'; }
      var n = CUENTA[s.id], nuevo = NUEVO[s.id] && E.seccion !== s.id;
      html += '<button class="mi" type="button" data-sec="'+s.id+'" aria-current="'+(E.seccion===s.id)+'">'+
        '<span class="ic" title="'+esc(s.nombre)+'">'+ICO[s.id]+(nuevo ? '<span class="punto-nuevo" title="Entró algo nuevo"></span>' : '')+'</span><span><b>'+esc(s.nombre)+'</b><small>'+esc(s.sub)+'</small></span>'+
        '<span class="c">'+(n ? '<span class="burbuja">'+n+'</span>' : '')+'</span></button>';
    });
    m.innerHTML = html;
    barraBodega();
  }

  function ir(id){
    var antes = E.seccion;
    E.seccion = id; delete NUEVO[id];
    H.alIr.forEach(function(f){ try { f(id, antes) } catch(e){} });
    dibujarMenu();
    var main = q('.inv-main', E.raiz);
    main.innerHTML = '<p class="inv-cargando">Cargando…</p>';
    window.scrollTo({top: 0});
    var f = DIBUJAR[id];
    Promise.resolve(E.cat || cargarCatalogo()).then(function(){
      if(E.seccion !== id) return;
      if(f) f(main); else main.innerHTML = '';
    }).catch(function(err){ main.innerHTML = '<p class="inv-error">'+esc(mensaje(err))+'</p>' });
  }

  function cargarCatalogo(){ return rpc('inv_catalogo').then(function(c){ E.cat = c; return c }) }

  // ---------------------------------------------------------------- Lista para escoger (como Catálogo)
  // abrirLista({titulo, ayuda, grupos:[{titulo, opciones:[{valor, nombre, detalle, n, ico, color}]}], elegido}) -> Promise(valor|null)
  var hoja = null, hojaFin = null, hojaPop = false;
  function hojaEl(){
    if(!hoja){ hoja = document.createElement('div'); hoja.className = 'hoja'; hoja.hidden = true; document.body.appendChild(hoja); }
    return hoja;
  }
  function abrirHoja(htmlCaja, alTerminar){
    cerrarHoja(null);
    var h = hojaEl();
    h.innerHTML = '<div class="hoja-fondo" data-hoja-cerrar></div><div class="hoja-caja" role="dialog" aria-modal="true">'+
      '<div class="hoja-asa" aria-hidden="true"></div>'+htmlCaja+'</div>';
    hojaFin = alTerminar;
    h.hidden = false; document.documentElement.classList.add('hoja-on');
    // "Atrás" del navegador cierra la lista en vez de salir
    history.pushState(Object.assign({}, history.state, {invHoja: true}), '');
    requestAnimationFrame(function(){
      h.classList.add('abierta');
      var s = q('.h-op.sel', h) || q('input,textarea', h) || q('.h-op', h);
      if(s){ s.focus({preventScroll: true}); if(s.classList.contains('sel')) s.scrollIntoView({block: 'center'}); }
    });
  }
  function cerrarHoja(valor, desdeHistorial){
    if(!hojaFin) return;
    var fin = hojaFin; hojaFin = null;
    var h = hojaEl(); h.classList.remove('abierta'); document.documentElement.classList.remove('hoja-on');
    if(!desdeHistorial && history.state && history.state.invHoja){ hojaPop = true; history.back(); }
    setTimeout(function(){ if(!hojaFin){ h.hidden = true; h.innerHTML = ''; } }, 220);
    fin(valor);
  }
  window.addEventListener('popstate', function(){
    if(hojaPop){ hojaPop = false; return; }
    if(hojaFin) cerrarHoja(null, true);
  });
  document.addEventListener('keydown', function(e){ if(e.key==='Escape' && hojaFin){ e.stopPropagation(); cerrarHoja(null); } }, true);

  function cabHoja(titulo, ayuda){
    return '<div class="hoja-cab"><b>'+esc(titulo)+'</b>'+(ayuda ? '<span>'+esc(ayuda)+'</span>' : '')+
      '<button type="button" class="hoja-x" data-hoja-cerrar aria-label="Cerrar">✕</button></div>';
  }

  function abrirLista(o){
    return new Promise(function(res){
      var vals = [], html = '';
      (o.grupos||[]).forEach(function(g){
        var filas = (g.opciones||[]).map(function(op){
          var i = vals.push(op.valor) - 1;
          var ico = op.color ? '<span class="h-punto" style="background:'+esc(op.color)+'"></span>' : (op.ico ? '<span class="h-ico">'+op.ico+'</span>' : '');
          // op.apagado: no se puede escoger (p. ej. "No va con Cabina cerrada"); sale gris con el motivo abajo
          return '<button type="button" class="h-op'+(op.valor===o.elegido ? ' sel' : '')+'" data-hoja-i="'+i+'"'+(op.apagado ? ' disabled' : '')+(op.siempre ? ' data-siempre' : '')+'>'+ico+
            '<span class="h-nom">'+esc(op.nombre)+(op.apagado || op.detalle ? '<small>'+esc(op.apagado || op.detalle)+'</small>' : '')+'</span>'+
            (op.n!=null && op.n!=='' ? '<span class="h-n">'+esc(op.n)+'</span>' : '')+'</button>';
        }).join('');
        if(filas) html += '<div class="h-grupo">'+(g.titulo ? '<div class="h-tit-grupo">'+esc(g.titulo)+'</div>' : '')+filas+'</div>';
      });
      // o.buscar: listas largas (p. ej. las piezas) llevan un buscador arriba (5-dic-2026)
      var busca = o.buscar ? '<div class="h-buscar"><input type="search" placeholder="Buscar" autocomplete="off" aria-label="Buscar"></div>' : '';
      abrirHoja(cabHoja(o.titulo, o.ayuda)+busca+'<div class="hoja-lista">'+html+'</div>', res);
      hojaEl().onclick = function(e){
        if(e.target.closest('[data-hoja-cerrar]')){ cerrarHoja(null); return; }
        var b = e.target.closest('[data-hoja-i]'); if(b && !b.disabled) cerrarHoja(vals[+b.dataset.hojaI]);
      };
      if(o.buscar){
        var inp = hojaEl().querySelector('.h-buscar input');
        var norm = function(t){ return (t||'').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase() };
        inp.oninput = function(){
          var t = norm(inp.value.trim());
          hojaEl().querySelectorAll('.h-op').forEach(function(b){ b.hidden = !!t && !b.hasAttribute('data-siempre') && norm(b.textContent).indexOf(t) < 0 });
        };
      }
    });
  }

  // Escoger una pieza (5-dic-2026, pedido del usuario: los daños son solo pieza + reparable o irreparable).
  // o.piezas: las de la lista del modelo; sin lista, todas las del catálogo. Al final, "Escribir otra pieza":
  // se crea con inv_pieza_agregar (o regresa la que ya existe con ese nombre). -> Promise(pieza_id|null)
  function escogerPieza(o){
    var lista = (o.piezas && o.piezas.length ? o.piezas : (E.cat.piezas||[]).filter(function(p){ return p.activo!==false }))
      .slice().sort(function(a, b){ return a.nombre.localeCompare(b.nombre, 'es') });
    var ops = lista.map(function(p){ return {valor: p.id, nombre: p.nombre, ico: H.icoPieza ? H.icoPieza(p.nombre) : ''} });
    ops.push({valor: '__otra', nombre: '+ Escribir otra pieza', detalle: 'Si no está en la lista', siempre: true});
    return abrirLista({titulo: o.titulo || '¿Qué pieza?', ayuda: o.ayuda, buscar: lista.length > 8, grupos: [{opciones: ops}], elegido: o.elegido})
      .then(function(v){
        if(v!=='__otra') return v;
        return pedirTexto({titulo: 'Escribe la pieza', etiqueta: 'Nombre de la pieza', boton: 'Listo', falta: 'Escribe el nombre de la pieza.'})
          .then(function(t){
            if(t==null) return null;
            return rpc('inv_pieza_agregar', {p_nombre: t}).then(function(id){ return cargarCatalogo().then(function(){ return id }) });
          });
      });
  }

  // Catálogo en una ventana (2-dic-2026, pedido del usuario): tarjetas con dibujo en rejilla; picar una la escoge y cierra.
  // escogerTarjetas({titulo, ayuda, grupos:[{titulo, opciones:[{valor, nombre, ico}]}], elegido}) -> Promise(valor|null)
  function escogerTarjetas(o){
    return new Promise(function(res){
      var vals = [], html = '';
      (o.grupos||[]).forEach(function(g){
        var tj = (g.opciones||[]).map(function(op){
          var i = vals.push(op.valor) - 1, sel = op.valor===o.elegido;
          return '<button type="button" class="cat-t'+(sel ? ' sel' : '')+'" aria-pressed="'+sel+'" data-hoja-i="'+i+'">'+(op.ico||'')+'<b>'+esc(op.nombre)+'</b></button>';
        }).join('');
        if(tj) html += (g.titulo ? '<div class="cat-grupo">'+esc(g.titulo)+'</div>' : '')+'<div class="cat-rejilla">'+tj+'</div>';
      });
      abrirHoja(cabHoja(o.titulo, o.ayuda)+'<div class="hoja-lista hoja-cat">'+html+'</div>', res);
      hojaEl().onclick = function(e){
        if(e.target.closest('[data-hoja-cerrar]')){ cerrarHoja(null); return; }
        var b = e.target.closest('[data-hoja-i]'); if(b) cerrarHoja(vals[+b.dataset.hojaI]);
      };
    });
  }

  // Casillas para escoger una o varias opciones (por ejemplo, los colores de la hoja).
  // escogerVarios({titulo, ayuda, opciones:[{valor, nombre, color}], elegidos:[valores], boton, falta}) -> Promise([valores]|null)
  function escogerVarios(o){
    return new Promise(function(res){
      var sel = (o.elegidos||[]).slice(), vals = o.opciones.map(function(op){ return op.valor });
      var filas = o.opciones.map(function(op, i){
        var on = sel.indexOf(op.valor) > -1;
        return '<button type="button" class="h-op h-check'+(on ? ' sel' : '')+'" role="checkbox" aria-checked="'+on+'" data-hoja-i="'+i+'">'+
          '<span class="h-casilla" aria-hidden="true"></span>'+
          (op.color ? '<span class="h-punto" style="background:'+esc(op.color)+'"></span>' : '')+
          '<span class="h-nom">'+esc(op.nombre)+'</span></button>';
      }).join('');
      abrirHoja(cabHoja(o.titulo, o.ayuda)+'<div class="hoja-lista">'+filas+'</div>'+
        '<div class="hoja-pie"><p class="inv-error" hidden></p><div class="acciones">'+
        '<button type="button" class="btn" data-hoja-cerrar>Cancelar</button>'+
        '<button type="button" class="btn prin der" data-listo></button></div></div>', res);
      var h = hojaEl();
      function contar(){ q('[data-listo]', h).textContent = (o.boton||'Listo') + (sel.length ? ' ('+sel.length+')' : '') }
      contar();
      h.onclick = function(e){
        if(e.target.closest('[data-hoja-cerrar]')){ cerrarHoja(null); return; }
        if(e.target.closest('[data-listo]')){
          if(!sel.length){ var er = q('.inv-error', h); er.textContent = o.falta || 'Escoge al menos una.'; er.hidden = false; return; }
          cerrarHoja(vals.filter(function(v){ return sel.indexOf(v) > -1 }));
          return;
        }
        var b = e.target.closest('[data-hoja-i]'); if(!b) return;
        var v = vals[+b.dataset.hojaI], k = sel.indexOf(v);
        if(k > -1) sel.splice(k, 1); else sel.push(v);
        b.classList.toggle('sel', k===-1); b.setAttribute('aria-checked', String(k===-1));
        q('.inv-error', h).hidden = true; contar();
      };
    });
  }

  // Tabla con casillas: un renglón por característica y una casilla por opción (se escoge una por renglón).
  // escogerTabla({titulo, ayuda, filas:[{nombre, opciones:[{valor, nombre}]}], elegidos:[valores], boton}) -> Promise([valores]|null)
  function escogerTabla(o){
    return new Promise(function(res){
      var sel = o.filas.map(function(f){
        var e = f.opciones.filter(function(op){ return (o.elegidos||[]).indexOf(op.valor) > -1 })[0];
        return e ? e.valor : null;
      });
      var html = o.filas.map(function(f, i){
        return '<div class="h-fila" role="radiogroup" aria-label="'+esc(f.nombre)+'"><span class="h-fila-nom">'+esc(f.nombre)+'</span>'+
          f.opciones.map(function(op, j){
            var on = sel[i]===op.valor;
            return '<button type="button" class="h-op h-check h-celda'+(on ? ' sel' : '')+'" role="radio" aria-checked="'+on+'" data-f="'+i+'" data-o="'+j+'">'+
              '<span class="h-casilla" aria-hidden="true"></span><span class="h-nom">'+esc(op.nombre)+'</span></button>';
          }).join('')+'</div>';
      }).join('');
      abrirHoja(cabHoja(o.titulo, o.ayuda)+'<div class="hoja-lista h-tabla">'+html+'</div>'+
        '<div class="hoja-pie"><p class="inv-error" hidden></p><div class="acciones">'+
        '<button type="button" class="btn" data-hoja-cerrar>Cancelar</button>'+
        '<button type="button" class="btn prin der" data-listo>'+esc(o.boton||'Siguiente')+'</button></div></div>', res);
      var h = hojaEl();
      h.onclick = function(e){
        if(e.target.closest('[data-hoja-cerrar]')){ cerrarHoja(null); return; }
        if(e.target.closest('[data-listo]')){
          var faltan = o.filas.filter(function(f, i){ return sel[i]==null }).map(function(f){ return f.nombre });
          if(faltan.length){ var er = q('.inv-error', h); er.textContent = 'Falta escoger: ' + faltan.join(', ') + '.'; er.hidden = false; return; }
          cerrarHoja(sel.slice());
          return;
        }
        var b = e.target.closest('[data-f]'); if(!b) return;
        var i = +b.dataset.f, op = o.filas[i].opciones[+b.dataset.o];
        sel[i] = op.valor;
        b.parentNode.querySelectorAll('[data-f]').forEach(function(x){ var on = x===b; x.classList.toggle('sel', on); x.setAttribute('aria-checked', String(on)); });
        q('.inv-error', h).hidden = true;
      };
    });
  }

  // Pide un texto (motivo, nombre…) en la misma caja. -> Promise(texto|null)
  function pedirTexto(o){
    return new Promise(function(res){
      abrirHoja(cabHoja(o.titulo, o.ayuda)+'<form class="hoja-cuerpo" novalidate>'+
        '<label class="campo" style="max-width:none"><span>'+esc(o.etiqueta||'')+'</span>'+
        (o.largo ? '<textarea name="t" maxlength="300"></textarea>' : '<input name="t" maxlength="80" autocomplete="off">')+'</label>'+
        '<p class="inv-error" hidden></p>'+
        '<div class="acciones" style="margin-top:8px"><button type="button" class="btn" data-hoja-cerrar>Cancelar</button>'+
        '<button type="submit" class="btn prin der">'+esc(o.boton||'Guardar')+'</button></div></form>', res);
      var h = hojaEl(), f = q('form', h), t = f.elements.t;
      t.value = o.valor || '';
      if(o.numerico){ t.setAttribute('inputmode', 'numeric'); if(o.max) t.maxLength = o.max; }
      h.onclick = function(e){ if(e.target.closest('[data-hoja-cerrar]')) cerrarHoja(null) };
      f.onsubmit = function(e){
        e.preventDefault();
        var v = t.value.trim();
        if(!v){ var er = q('.inv-error', f); er.textContent = o.falta || 'Escribe algo para continuar.'; er.hidden = false; t.focus(); return; }
        // o.validar(v) regresa un mensaje si no sirve (p. ej. el código postal)
        var mal = o.validar && o.validar(v);
        if(mal){ var er2 = q('.inv-error', f); er2.textContent = mal; er2.hidden = false; t.focus(); return; }
        cerrarHoja(v);
      };
      setTimeout(function(){ t.focus() }, 60);
    });
  }

  // Pide una cantidad con − / + grandes. -> Promise(número|null)
  function pedirCantidad(o){
    return new Promise(function(res){
      abrirHoja(cabHoja(o.titulo, o.ayuda)+'<form class="hoja-cuerpo" novalidate>'+
        '<div style="display:flex;justify-content:center;margin:8px 0 4px">'+contador('n', o.valor==null ? 0 : o.valor, o.min==null ? 1 : o.min)+'</div>'+
        '<p class="inv-error" hidden></p>'+
        '<div class="acciones"><button type="button" class="btn" data-hoja-cerrar>Cancelar</button>'+
        '<button type="submit" class="btn prin der">'+esc(o.boton||'Listo')+'</button></div></form>', res);
      var h = hojaEl(), f = q('form', h), min = o.min==null ? 1 : o.min;
      h.onclick = function(e){ if(e.target.closest('[data-hoja-cerrar]')) cerrarHoja(null) };
      f.onsubmit = function(e){
        e.preventDefault();
        var v = valorContador(q('.contador', f));
        if(v < min){ var er = q('.inv-error', f); er.textContent = v ? 'La cantidad debe ser '+min+' o más.' : 'Escribe la cantidad.'; er.hidden = false; return; }
        cerrarHoja(v);
      };
      setTimeout(function(){ var i = q('.contador input', h); if(i){ i.focus(); i.select(); } }, 60);
    });
  }

  // Pregunta sí/no con botones grandes. -> Promise(true|false)
  function confirmar(o){
    return new Promise(function(res){
      abrirHoja(cabHoja(o.titulo, o.ayuda)+'<div class="hoja-cuerpo"><div class="acciones" style="margin-top:0">'+
        '<button type="button" class="btn" data-hoja-cerrar>'+esc(o.no||'Cancelar')+'</button>'+
        '<button type="button" class="btn prin der" data-si>'+esc(o.si||'Sí')+'</button></div></div>', function(v){ res(!!v) });
      hojaEl().onclick = function(e){
        if(e.target.closest('[data-si]')){ cerrarHoja(true); return; }
        if(e.target.closest('[data-hoja-cerrar]')) cerrarHoja(false);
      };
    });
  }

  // Botón − número + . Regresa HTML; leer con valorContador(el).
  // El 0 se deja en blanco: con un 0 a la vista, al escribir "5" quedaba "05" y confundía.
  function contador(nombre, valor, min){
    return '<span class="contador" data-contador="'+esc(nombre)+'" data-min="'+(min||0)+'">'+
      '<button type="button" data-paso="-1" aria-label="Uno menos">−</button>'+
      '<input type="text" inputmode="numeric" value="'+(valor ? valor : '')+'" aria-label="Cantidad">'+
      '<button type="button" data-paso="1" aria-label="Uno más">+</button></span>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest('.contador [data-paso]'); if(!b) return;
    var c = b.closest('.contador'), inp = q('input', c), min = +c.dataset.min || 0;
    var v = Math.max(min, (parseInt(inp.value, 10) || 0) + (+b.dataset.paso));
    inp.value = v ? v : ''; inp.dispatchEvent(new Event('input', {bubbles: true}));
  });
  document.addEventListener('input', function(e){
    var inp = e.target; if(!inp.closest || !inp.closest('.contador')) return;
    var limpio = inp.value.replace(/\D/g, '').replace(/^0+/, ''); if(limpio !== inp.value) inp.value = limpio;
  });
  function valorContador(c){ return parseInt(q('input', c).value, 10) || 0 }

  // ---------------------------------------------------------------- Eventos del menú
  function alClic(e){
    var s = e.target.closest('[data-sec]'); if(s){ ir(s.dataset.sec); return; }
    var a = e.target.closest('[data-accion]'); if(!a) return;
    if(a.dataset.accion==='plegar'){
      try { localStorage.setItem('logistica.menuChico', menuChico() ? '0' : '1') } catch(e){}
      dibujarMenu(); window.dispatchEvent(new Event('resize')); return;
    }
    if(a.dataset.accion==='bodega'){
      abrirLista({titulo: 'Qué bodega ver', grupos: [{opciones: [{valor: '', nombre: 'Las dos bodegas'}].concat(BODEGAS)}],
        elegido: E.verBodega || ''}).then(function(v){
          if(v==null) return; E.verBodega = v || null; ir(E.seccion);
        });
    }
  }

  // ---------------------------------------------------------------- Arranque
  function iniciar(o){
    E.sb = o.sb; E.raiz = o.contenedor; E.salir = o.salir;
    var listo = o.sesion ? Promise.resolve(o.sesion) : rpc('inv_sesion');
    E.raiz.hidden = false;
    if(E.iniciado) return listo;
    E.iniciado = true;
    E.raiz.innerHTML = '<div class="inv"><nav class="inv-menu" aria-label="Menú de inventario"></nav><section class="inv-main" aria-live="polite"></section></div>';
    E.raiz.addEventListener('click', alClic);
    return listo.then(function(s){
      E.rol = s.rol; E.bodega = s.bodega || null; E.sesion = s;
      E.verBodega = E.rol==='bodega' ? E.bodega : window.SOLO_MAPA ? 'bodega1' : null;
      barraBodega();
      H.alIniciar.forEach(function(f){ try { f() } catch(e){} });
      // Las bodegas empiezan en el mapa en computadora; en pantallas chicas, en la línea de producción
      // Quien solo consulta (Carlos, 8-dic-2026) también empieza en el mapa en computadora
      var cabe = H.mapaCabe && H.mapaCabe();
      // Desde el 9-dic-2026 las bodegas entran directo a Vehículos (pedido del usuario): ahí se avanza cada vehículo con un clic
      ir(E.rol==='bodega' ? 'vehiculos' : window.SOLO_MAPA ? (cabe ? 'mapa' : 'produccion') : E.rol==='lectura' && cabe ? 'mapa' : 'contenedores');
    }).catch(function(err){ q('.inv-main', E.raiz).innerHTML = '<p class="inv-error">'+esc(mensaje(err))+'</p>' });
  }
  function cerrar(){
    cerrarHoja(null);
    if(E.raiz){ E.raiz.innerHTML = ''; E.raiz.hidden = true; }
    var bb = document.querySelector('.inv-bar-bodega'); if(bb) bb.remove();
    E.iniciado = false; E.cat = null; E.rol = null; E.sesion = null; E.bodega = null; E.verBodega = null; E.seccion = null;
    Object.keys(CUENTA).forEach(function(k){ delete CUENTA[k] });
  }

  // Lo que usan las secciones (Tareas 4-6)
  var H = {E: E, I: I, esc: esc, q: q, rpc: rpc, mensaje: mensaje, ir: ir, dibujarMenu: dibujarMenu, cargarCatalogo: cargarCatalogo,
    abrirLista: abrirLista, escogerPieza: escogerPieza, escogerTarjetas: escogerTarjetas, sinMenu: sinMenu, escogerVarios: escogerVarios, escogerTabla: escogerTabla, pedirTexto: pedirTexto, pedirCantidad: pedirCantidad, confirmar: confirmar, contador: contador, valorContador: valorContador,
    abrirHoja: abrirHoja, cerrarHoja: cerrarHoja, cabHoja: cabHoja, hojaEl: hojaEl,
    nombreBodega: nombreBodega, puedeEscribir: puedeEscribir, fechaLarga: fechaLarga, hoyISO: hoyISO, ICO: ICO, BODEGAS: BODEGAS,
    DIBUJAR: DIBUJAR, CUENTA: CUENTA, alIniciar: [], alIr: [], avisar: avisar, marcarNuevo: marcarNuevo, secciones: secciones};

  // Secciones todavía sin pantalla: un aviso amable
  ['recibir','contenedores','vehiculos','piezas','catalogos','cambios'].forEach(function(id){
    DIBUJAR[id] = function(main){
      var s = SECCIONES.filter(function(x){ return x.id===id })[0];
      main.innerHTML = '<header class="inv-cab"><h1>'+esc(s.nombre)+'</h1><p>'+esc(s.sub)+'</p></header>'+
        '<div class="inv-vacio"><b>En construcción</b>Esta pantalla está por llegar.</div>';
    };
  });

  // irMapa: para Carlos, que no tiene menú en computadora; vuelve a dibujar el menú (o lo quita) y abre el mapa
  // (en pantallas chicas, donde no cabe el mapa, la línea de producción, como las bodegas)
  function irMapa(){ if(!E.iniciado || !E.rol) return; dibujarMenu(); if(!window.SOLO_MAPA) return; var d = H.mapaCabe && H.mapaCabe() ? 'mapa' : 'produccion'; if(E.seccion!==d) ir(d); }
  window.InventarioApp = {iniciar: iniciar, cerrar: cerrar, abrirLista: abrirLista, irMapa: irMapa, _h: H};
})();
