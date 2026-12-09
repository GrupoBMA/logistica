/* Showrooms contra Odoo (27-nov-2026, pedido del usuario): lo que pidió cada sucursal para su showroom,
   comparado con lo que tiene hoy en Odoo y lo que vendió en 30 días. Pestaña propia después de Entregados,
   solo para la cuenta con logistica.usuarios.ve_showrooms (hoy admin).
   Datos: public.inv_showrooms() (lee la copia nocturna de Odoo del esquema bma). Regla: Inventario.nivelShowroom.
   Íconos de vehículo: siluetas.js (los mismos de Administración). */
(function(){
  var NIVEL = {
    sospechoso: {nombre: 'Sospechoso', etq: 'rojo'},
    revisar:    {nombre: 'Revisar',    etq: 'pend'},
    bien:       {nombre: 'Va bien',    etq: 'ok'},
    noexiste:   {nombre: 'No hay en Odoo', etq: 'anul'}
  };
  var ORDEN = {sospechoso: 0, revisar: 1, noexiste: 2, bien: 3};
  // Siglas de cada sucursal (las claves de Administración); en Odoo Guadalajara es el almacén "Washington"
  var SIGLAS = {'S-WAS': 'GDL', 'S-MOR': 'MLM'};
  var NOMBRE = {'S-WAS': 'Guadalajara'};
  var ICO_TODAS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>';
  var vista = null, ultimo = null, raiz = null;
  var mandaWA = false; // solo la cuenta admin manda por WhatsApp (30-nov-2026)
  var ICO_WA = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2.1.7 2.8.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3z"/></svg>';

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return '&#' + c.charCodeAt(0) + ';' }) }
  function num(n){ n = Math.round((+n || 0) * 10) / 10; return Number.isInteger(n) ? String(n) : n.toFixed(1) }
  function siglas(alm){ return SIGLAS[alm] || String(alm).replace(/^S-/, '') }
  function nombreSuc(datos, alm){ return NOMBRE[alm] || ((datos.almacenes || {})[alm] || alm).split(' - ')[0] }
  function cuadro(alm){ return '<span class="suc-sig" aria-hidden="true">' + esc(siglas(alm)) + '</span>' }
  function cuadroChico(alm){ return '<span class="suc-sig chico" aria-hidden="true">' + esc(siglas(alm)) + '</span>' }

  function punto(color){
    var c = window.Siluetas ? Siluetas.muestraColor(color) : [];
    var fondo = !c.length ? '' : c.length === 1 ? c[0] : 'linear-gradient(90deg,' + c[0] + ' 50%,' + c[1] + ' 50%)';
    return '<span class="sr-pt' + (c.length ? '' : ' sin') + '"' + (fondo ? ' style="background:' + fondo + '"' : '') + '></span>';
  }

  /* Una fila por color: el número a la izquierda, junto a su círculo, y todos los números en la misma columna */
  function listaColores(cols){
    if(!cols || !cols.length) return '';
    return '<ul class="sr-colores">' + cols.map(function(c){
      return '<li><b>' + num(c.n) + '</b>' + punto(c.color) + '<span>' + esc(c.color) + '</span></li>';
    }).join('') + '</ul>';
  }
  /* El número ya va en grande a la izquierda: se quita del texto ("15 mini ATV" → "Mini ATV"; pedido del usuario, 28-nov-2026) */
  function sinCantidad(p){
    var t = String(p.texto || '').replace(/^\s*(\d+)\s+(rollos?\s+(de\s+)?)?/i, function(m, n){ return +n === +p.cantidad ? '' : m });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function lado(cant, titulo, sub, cols, extra){
    return '<div class="sr-lado"><div class="sr-arr"><span class="cant">' + cant + '</span>' +
      '<span class="txt">' + (titulo ? '<b>' + titulo + '</b>' : '') + (sub ? '<small>' + sub + '</small>' : '') + '</span>' +
      '</div>' + (extra ? '<div class="sr-etq">' + extra + '</div>' : '') + listaColores(cols) + '</div>'; // la etiqueta en su renglón, para no apretar el texto
  }

  /* Cuatro columnas por renglón (27-nov-2026; ¿Alcanza? desde el 30-nov-2026): lo que pidió, lo que tiene la sucursal
     en Odoo, lo que hay en las bodegas y si alcanza. Todas con la misma forma (pedido del usuario, 30-nov-2026: "que
     tenga más orden"): el número grande y qué es en pocas palabras, abajo el detalle, la etiqueta a la derecha y los
     colores, uno por fila. El nombre del producto de Odoo va una sola vez, abajo de lo que pidió. */
  // Color del dibujo (9-dic-2026, pedido del usuario): si todo lo que se pidió es de un solo color, de ese color; si no, gris
  function colorPedidos(l){
    var cs = {};
    l.forEach(function(p){
      var pc = p.pide_colores || [];
      if(pc.length) pc.forEach(function(x){ var c = Siluetas.colorDe(x.color); cs[c || '?'] = 1 });
      else { var c = Siluetas.muestraColor(p.texto); cs[c.length === 1 ? c[0] : '?'] = 1 }
    });
    var k = Object.keys(cs);
    return k.length === 1 && k[0] !== '?' ? k[0] : null;
  }
  function renglon(p, conSuc){
    var nv = NIVEL[p.nivel], rollos = p.rollo ? 'rollos' : '';
    var fig = window.Siluetas ? Siluetas.imagen(Siluetas.figura(p.texto + ' ' + (p.odoo || '')), null, colorPedidos([p])) : '';
    // Si ya trae los colores aparte, el texto va sin el paréntesis de colores
    var texto = sinCantidad(p);
    if((p.pide_colores || []).length) texto = texto.replace(/\s*\([^()]*\)\s*$/, '');
    var pidio = '<div class="sr-lado sr-pidio">' + (conSuc ? cuadro(p.almacen) : '') + fig +
      '<div class="sr-pidio-c">' + lado(p.cantidad == null ? '–' : esc(p.cantidad), esc(texto),
        [conSuc ? esc(p.suc) : '', rollos ? 'En rollos' : '', p.cantidad == null ? 'No dijo cuántas' : '', p.existe ? 'En Odoo: ' + esc(p.odoo) : ''].filter(Boolean).join(' · '), p.pide_colores) + '</div></div>';
    var etq = '<span class="etq ' + nv.etq + '">' + nv.nombre + '</span>';
    var suc = p.existe
      ? lado(num(p.hay), que(rollos ? 'rollos en la sucursal' : 'en la sucursal'), 'Vendió ' + num(p.vendio) + ' en 30 días', p.colores, etq)
      : lado('–', '', 'No está en Odoo', null, etq);
    var g = juntar([p])[0];
    return '<div class="tarjeta sr-fila c4 sr-' + p.nivel + (g.falta > 0 ? ' no-alcanza' : '') + '">' + pidio + suc + celdaBodega(g) + celdaAlcanza(g) + '</div>';
  }
  // Qué es el número, en pocas palabras y sin negritas ("en bodega", "faltan")
  function que(t){ return '<span class="sr-que">' + t + '</span>' }
  function celdaBodega(g){
    var b = g.base;
    return b.existe
      ? lado(num(b.bodega), que(b.rollo ? 'rollos en bodega' : 'en bodega'), 'Bodega 1: ' + num(b.bodega1) + ' · Bodega 2: ' + num(b.bodega2), b.bodega_colores)
      : lado('–', '', 'No está en Odoo');
  }
  // ¿Alcanza? lo que hay en bodega para lo que se pidió; si alcanza en total pero falta algún color, se marca aparte
  function celdaAlcanza(g){
    var b = g.base, fc = faltanColores(g);
    var etq = g.nivel === 'noexiste' ? '<span class="etq anul">No hay en Odoo</span>'
      : g.falta > 0 ? '<span class="etq rojo">No alcanza</span>'
      : fc.length ? '<span class="etq pend">Faltan colores</span>' : '<span class="etq ok">Alcanza</span>';
    return !b.existe ? lado('–', '', '', null, etq)
      : g.falta > 0 ? lado(num(g.falta), que('faltan'), faltanSub(g), fc, etq)
      : fc.length ? lado(num((+b.bodega || 0) - g.total), que('sobran'), 'Pero faltan estos colores', fc, etq)
      : lado(num((+b.bodega || 0) - g.total), que('sobran'), '', null, etq);
  }
  /* Separado por marca (pedido del usuario, 27-nov-2026): SUNL, Pastito, Alzator, Melamina y lo que no tiene marca en Odoo.
     La marca es la primera parte de la categoría de Odoo de los productos que cuentan (inv_showrooms la regresa). */
  var MARCAS = [['SUNL', 'SUNL'], ['PASTITO', 'Pastito'], ['ALZATOR', 'Alzator'], ['MELAMINA', 'Melamina'], ['', 'Otros']];
  function marcaDe(p){
    var m = String(p.marca || '').toUpperCase();
    // La melamina es su propio negocio (pedido del usuario, 27-nov-2026); en Odoo no trae categoría
    if(!m && /melamin/i.test(p.texto + ' ' + (p.odoo || ''))) m = 'MELAMINA';
    return MARCAS.some(function(x){ return x[0] === m }) ? m : '';
  }
  /* Por categoría de Odoo (pedido del usuario, 28-nov-2026): Motocarros, Mototaxis, ATV…, cada una con su subtítulo
     (sin subtítulo si solo hay una) y de menos a más cc */
  function porCategoria(items, baseDe, nombreDe, pintarUno){
    var cats = [];
    items.forEach(function(x){ var t = categoria(baseDe(x)).tipo; if(cats.indexOf(t) < 0) cats.push(t) });
    cats.sort(function(a, b){ return ordenTipo(a) - ordenTipo(b) || a.localeCompare(b, 'es') });
    return cats.map(function(t){
      var deTipo = items.filter(function(x){ return categoria(baseDe(x)).tipo === t })
        .sort(function(a, b){ return categoria(baseDe(a)).cc - categoria(baseDe(b)).cc || nombreDe(a).localeCompare(nombreDe(b), 'es') });
      return (cats.length > 1 && t ? '<h3 class="sr-cat-t">' + esc(nombreTipo(t)) + '</h3>' : '') +
        '<div class="tarjetas">' + deTipo.map(pintarUno).join('') + '</div>';
    }).join('');
  }
  /* Fila fija arriba que dice qué es cada columna (pedido del usuario, 30-nov-2026); se queda al deslizar */
  function cabecera(cols){ return '<div class="sr-cols c' + cols.length + '">' + cols.map(function(c){ return '<span>' + c + '</span>' }).join('') + '</div>' }
  function tabla(lista, conSuc){
    return cabecera(['Lo que pidió', 'Inventario de la sucursal', 'Inventario en bodega', '¿Alcanza?']) + MARCAS.map(function(mk){
      var suyos = lista.filter(function(p){ return marcaDe(p) === mk[0] });
      if(!suyos.length) return '';
      // En cada sucursal, por categoría como en el general (pedido del usuario, 28-nov-2026); "Lo más sospechoso" sigue
      // de lo más a lo menos sospechoso
      var cuerpo = conSuc ? '<div class="tarjetas">' + suyos.map(function(p){ return renglon(p, true) }).join('') + '</div>'
        : porCategoria(suyos, function(p){ return p }, function(p){ return sinCantidad(p) }, function(p){ return renglon(p, false) });
      return '<section class="sr-marca"><h2 class="sr-marca-t">' + esc(mk[1]) + '<span>' + suyos.length + '</span></h2>' + cuerpo + '</section>';
    }).join('');
  }

  /* Showroom general (pedido del usuario, 28-nov-2026): lo que pidieron todas las sucursales junto, por producto de Odoo,
     contra lo que hay en las bodegas. Se juntan los pedidos que cuentan los mismos productos (incluye, excluye y rollo). */
  function juntar(pedidos){
    var grupos = {}, orden = [];
    pedidos.forEach(function(p){
      var k = p.existe ? JSON.stringify([(p.incluye || []).slice().sort(), (p.excluye || []).slice().sort(), p.m2_rollo || null])
        : 'x|' + sinCantidad(p).toLowerCase();
      var g = grupos[k];
      if(!g){
        g = grupos[k] = {nombre: p.existe ? p.odoo : sinCantidad(p), base: p, pedidos: [], total: 0, sinCant: 0};
        orden.push(g);
      }
      g.pedidos.push(p);
      if(p.cantidad == null) g.sinCant++; else g.total += +p.cantidad;
    });
    orden.forEach(function(g){
      var b = g.base;
      g.falta = b.existe ? Math.max(0, g.total - (+b.bodega || 0)) : null;
      g.nivel = !b.existe ? 'noexiste' : g.falta > 0 ? 'sospechoso' : 'bien';
      // Por sucursal, de la que más pidió a la que menos
      var porSuc = {};
      g.pedidos.forEach(function(p){ porSuc[p.almacen] = (porSuc[p.almacen] || 0) + (+p.cantidad || 0) });
      g.sucs = Object.keys(porSuc).map(function(a){
        var suyos = g.pedidos.filter(function(p){ return p.almacen === a });
        return {almacen: a, n: porSuc[a], suc: suyos[0].suc, colores: sumarColores(suyos)};
      }).sort(function(x, y){ return y.n - x.n || x.suc.localeCompare(y.suc, 'es') });
      // Lo que pidieron por color, cuando las sucursales lo dijeron
      g.pideColores = sumarColores(g.pedidos);
      g.dijeron = g.pideColores.reduce(function(a, c){ return a + c.n }, 0);
      // Arriba, solo si todas dijeron sus colores; a medias confunde (6 pedidos y solo 2 con color)
      g.colores = g.dijeron === g.total ? g.pideColores : [];
    });
    return orden;
  }
  function sumarColores(pedidos){
    var cols = {}, nombre = {};
    pedidos.forEach(function(p){ (p.pide_colores || []).forEach(function(c){
      var k = normColor(c.color); nombre[k] = nombre[k] || c.color; cols[k] = (cols[k] || 0) + (+c.n || 0);
    }) });
    return Object.keys(cols).map(function(k){ return {color: nombre[k], n: cols[k]} }).sort(function(x, y){ return y.n - x.n });
  }
  function normColor(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim() }
  /* Cuántos hay en bodega de un color pedido: el mismo nombre ("Rojo"); si no hay, los que empiezan así
     ("Azul" → "Azul Extreme") o los que Odoo dejó cortados ("Naranja extreme" → "Naranja Extrem") */
  function enBodega(color, bodega){
    var p = normColor(color), igual = 0, parecido = 0, hayIgual = false;
    (bodega || []).forEach(function(c){
      var b = normColor(c.color);
      if(b === p){ igual += +c.n || 0; hayIgual = true }
      else if(b.indexOf(p + ' ') === 0 || (b.indexOf(' ') > 0 && p.indexOf(b) === 0)) parecido += +c.n || 0;
    });
    return hayIgual ? igual : parecido;
  }
  /* De qué colores faltan en bodega (pedido del usuario, 30-nov-2026), con lo que dijeron las sucursales */
  function faltanColores(g){
    if(sinColores(g)) return [];
    return g.pideColores.map(function(c){ return {color: c.color, n: Math.max(0, c.n - enBodega(c.color, g.base.bodega_colores))} })
      .filter(function(c){ return c.n > 0 });
  }
  // El pasto no va por colores (pedido del usuario, 30-nov-2026)
  function sinColores(g){ return marcaDe(g.base) === 'PASTITO' || g.base.rollo }
  function faltanSub(g){
    if(sinColores(g)) return '';
    if(!g.dijeron) return 'No dijeron colores';
    var f = faltanColores(g);
    var sin = g.total - g.dijeron;
    return [f.length ? '' : 'De los colores que pidieron sí hay', sin > 0 ? num(sin) + (sin === 1 ? ' no dijo color' : ' no dijeron color') : ''].filter(Boolean).join(' · ');
  }
  // "SUNL / MOTOCARRO / 200 cc" → tipo MOTOCARRO, 200 cc; lo eléctrico y lo que no dice cc va al final de su tipo
  function categoria(p){
    var c = String(p.categoria || '').split(' / ');
    // El modelo ya trae su nombre completo ("ATV 125 sin reversa (Spider)"): el cilindraje es el primer número;
    // lo eléctrico va primero (pedido del usuario, 30-nov-2026: de menor a mayor cilindraje)
    var m = String(c[2] || ''), n = /\d+/.exec(m.replace(/\(.*\)/, ''));
    var cc = n ? +n[0] : /el[eé]ctric/i.test(m) ? 0 : /pocket/i.test(m) ? 49 : 9999;
    return {tipo: (c[1] || '').toUpperCase(), cc: cc};
  }
  // Familias del catálogo comercial (bma.catalogo_comercial, 30-nov-2026): la categoría ya trae familia y modelo
  // ("SUNL / ATV (cuatrimotos) / 125 Spider"), como en "Catalogo de variantes SUNL.xlsx"
  var TIPOS = ['MOTOCARROS', 'MOTOTAXIS', 'ATV (CUATRIMOTOS)', 'UTV (RAZERS)', 'CROSS Y MINIMOTOS', 'GO KARTS', 'ELÉCTRICOS'];
  var NOMBRE_TIPO = {MOTOCARROS: 'Motocarros', MOTOTAXIS: 'Mototaxis', 'ATV (CUATRIMOTOS)': 'ATV (cuatrimotos)', 'UTV (RAZERS)': 'UTV (razers)',
    'CROSS Y MINIMOTOS': 'Cross y minimotos', 'GO KARTS': 'Go karts', 'ELÉCTRICOS': 'Eléctricos'};
  function ordenTipo(t){ var i = TIPOS.indexOf(t); return i < 0 ? (t ? 50 : 99) : i }
  function nombreTipo(t){ return NOMBRE_TIPO[t] || (t.charAt(0) + t.slice(1).toLowerCase()) }
  function renglonGeneral(g){
    var b = g.base, rollos = b.rollo ? 'Rollos' : '';
    var fig = window.Siluetas ? Siluetas.imagen(Siluetas.figura(g.pedidos.map(function(p){ return p.texto }).join(' ') + ' ' + (b.odoo || '')), null, colorPedidos(g.pedidos)) : '';
    // Una fila por sucursal con su número, como los colores: "10 [AGS] Aguascalientes"
    // y abajo, en qué colores lo pidió (pedido del usuario, 30-nov-2026)
    var sucs = '<ul class="sr-colores sr-sucs">' + g.sucs.map(function(x){
      var cols = sinColores(g) ? '' : x.colores.length ? '<small class="sr-suc-cols">' + x.colores.map(function(c){
          return '<i>' + num(c.n) + punto(c.color) + esc(c.color) + '</i>';
        }).join('') + '</small>' : '<small class="sr-suc-cols sin">Sin color</small>';
      return '<li><b>' + num(x.n) + '</b>' + cuadroChico(x.almacen) + '<span>' + esc(x.suc) + cols + '</span></li>';
    }).join('') + '</ul>';
    var sub = [g.sucs.length === 1 ? '1 sucursal' : g.sucs.length + ' sucursales',
      g.sinCant ? (g.sinCant === 1 ? '1 no dijo cuántas' : g.sinCant + ' no dijeron cuántas') : ''].filter(Boolean).join(' · ');
    var pidio = '<div class="sr-lado sr-pidio">' + fig + '<div class="sr-pidio-c">' +
      // Con una sola sucursal, los colores del total serían los mismos que los de la sucursal: van una sola vez (30-nov-2026)
      lado(num(g.total), esc(g.nombre) + (rollos ? ' <small class="sr-unidad">(rollos)</small>' : ''), sub, g.sucs.length > 1 ? g.colores : null) + sucs + '</div></div>';
    return '<div class="tarjeta sr-fila sr-gen sr-' + g.nivel + (g.falta > 0 ? ' no-alcanza' : '') + '">' + pidio + celdaBodega(g) + celdaAlcanza(g) + '</div>';
  }
  function tablaGeneral(pedidos){
    var grupos = juntar(pedidos);
    return cabecera(['Lo que pidieron las sucursales', 'Inventario en bodega', '¿Alcanza?']) + MARCAS.map(function(mk){
      var suyos = grupos.filter(function(g){ return marcaDe(g.base) === mk[0] });
      if(!suyos.length) return '';
      var cuerpo = porCategoria(suyos, function(g){ return g.base }, function(g){ return g.nombre }, renglonGeneral);
      return '<section class="sr-marca"><h2 class="sr-marca-t">' + esc(mk[1]) + '<span>' + suyos.length + '</span></h2>' + cuerpo + '</section>';
    }).join('');
  }

  /* Lo que se manda por WhatsApp de una sucursal: sus pedidos por negocio y, dentro, por categoría y cc (sin títulos
     de categoría en el mensaje; pedido del usuario, 30-nov-2026) */
  function datosWA(alm){
    var datos = ultimo, nombres = {};
    MARCAS.forEach(function(m){ nombres[m[0]] = m[1] });
    var pedidos = (datos.pedidos || []).filter(function(p){ return p.almacen === alm }).map(function(p){
      var t = sinCantidad(p);
      if((p.pide_colores || []).length) t = t.replace(/\s*\([^()]*\)\s*$/, '');
      return Object.assign({}, p, {textoCorto: t, marcaNombre: nombres[marcaDe(p)]});
    }).sort(function(a, b){
      var ca = categoria(a), cb = categoria(b);
      return ordenTipo(ca.tipo) - ordenTipo(cb.tipo) || ca.tipo.localeCompare(cb.tipo, 'es') || ca.cc - cb.cc || a.textoCorto.localeCompare(b.textoCorto, 'es');
    });
    var copia = datos.copia ? new Date(datos.copia).toLocaleString('es-MX', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}) : '';
    return {sucursal: nombreSuc(datos, alm), pedidos: pedidos, marcas: MARCAS.map(function(m){ return m[1] }), copia: copia};
  }

  // Pantalla fija en computadora (pedido del usuario, 30-nov-2026): mide lo que queda de la ventana y el menú de
  // sucursales y el contenido se deslizan cada uno por su lado, para ver todas las sucursales sin bajar la página
  function ajustar(){
    var p = raiz && raiz.querySelector('.sr-pantalla'); if(!p) return;
    if(innerWidth <= 900){ p.style.removeProperty('--sr-alto'); return; }
    var arriba = p.getBoundingClientRect().top + window.scrollY;
    p.style.setProperty('--sr-alto', Math.max(360, innerHeight - arriba - 16) + 'px');
  }
  function pintar(){
    var menu = raiz.querySelector('.vistas-menu'), bajado = menu ? menu.scrollTop : 0; // el menú se queda donde iba
    var datos = ultimo, m = raiz;
    var pedidos = (datos.pedidos || []).map(function(p){
      p.nivel = Inventario.nivelShowroom(p); p.suc = nombreSuc(datos, p.almacen); return p;
    });
    var sucs = [];
    pedidos.forEach(function(p){ if(sucs.indexOf(p.almacen) < 0) sucs.push(p.almacen) });
    sucs.sort(function(a, b){ return nombreSuc(datos, a).localeCompare(nombreSuc(datos, b), 'es') });
    function cuenta(l){ return l.filter(function(p){ return p.nivel === 'sospechoso' }).length }
    var top = pedidos.filter(function(p){ return p.nivel === 'sospechoso' })
      .sort(function(a, b){ return (b.hay - b.vendio) - (a.hay - a.vendio) });
    // Primero el Showroom general (pedido del usuario, 30-nov-2026; es lo que abre), luego las sucursales y al final
    // "Lo más sospechoso" (27-nov-2026)
    var general = {id: 'general', nombre: 'Showroom general', ico: '<span class="suc-sig" aria-hidden="true">' + ICO_TODAS + '</span>',
      n: juntar(pedidos).filter(function(g){ return g.nivel === 'sospechoso' }).length, contenido: function(){ return tablaGeneral(pedidos) }};
    var lista = [general].concat(sucs.map(function(alm){
      var suyos = pedidos.filter(function(p){ return p.almacen === alm })
        .sort(function(a, b){ return ORDEN[a.nivel] - ORDEN[b.nivel] });
      return {id: alm, nombre: nombreSuc(datos, alm), ico: cuadro(alm), n: cuenta(suyos), contenido: function(){ return tabla(suyos, false) }};
    })).concat([{id: 'top', nombre: 'Lo más sospechoso', ico: '<span class="suc-sig alerta" aria-hidden="true">!</span>', n: top.length, contenido: function(){
      return top.length ? tabla(top, true) : '<div class="inv-vacio"><b>Nada sospechoso</b></div>';
    }}]);
    var v = lista.filter(function(x){ return x.id === vista })[0] || lista[0];
    vista = v.id;
    var copia = datos.copia ? new Date(datos.copia).toLocaleString('es-MX', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}) : '';
    m.innerHTML = '<div class="inv-vistas sr-pantalla"><nav class="vistas-menu" aria-label="Sucursales">' + lista.map(function(x){
        // Sin el número de sospechosos (pedido del usuario, 30-nov-2026)
        return '<button type="button" class="vista' + (x.id === v.id ? ' on' : '') + (x.id === 'general' ? ' sr-gen' : x.id === 'top' ? ' sr-top' : '') + '" data-sr="' + esc(x.id) + '">' + x.ico + '<span>' + esc(x.nombre) + '</span></button>';
      }).join('') + (copia ? '<p class="sr-copia">Odoo al ' + esc(copia) + '</p>' : '') +
      '</nav><section class="vistas-cont">' + (mandaWA && !window.VER_COMO && v.id !== 'general' && v.id !== 'top'
        ? '<div class="sr-acciones"><button type="button" class="sr-wa" data-wa="' + esc(v.id) + '">' + ICO_WA + 'Mandar por WhatsApp</button></div>' : '') +
      v.contenido() + '</section></div>';
    ajustar(); // primero el alto, si no el menú todavía no se desliza y no se puede dejar donde iba
    var nuevo = raiz.querySelector('.vistas-menu'); if(nuevo) nuevo.scrollTop = bajado;
  }

  function abrir(contenedor, sb){
    raiz = contenedor; raiz.hidden = false;
    if(!raiz.dataset.listo){
      raiz.dataset.listo = '1';
      addEventListener('resize', function(){ if(!raiz.hidden) ajustar() });
      raiz.addEventListener('click', function(e){
        var w = e.target.closest('[data-wa]');
        if(w && ultimo && window.ShowroomWA){ ShowroomWA.mandar(datosWA(w.dataset.wa)); return; }
        var b = e.target.closest('[data-sr]'); if(!b || !ultimo) return;
        vista = b.dataset.sr; pintar(); window.scrollTo({top: 0});
      });
    }
    if(!ultimo) raiz.innerHTML = '<p class="inv-cargando">Cargando…</p>';
    if(sb.auth) sb.auth.getSession().then(function(r){
      var correo = r.data && r.data.session && r.data.session.user.email;
      var antes = mandaWA; mandaWA = correo === 'admin@logistica.bma';
      if(antes !== mandaWA && ultimo) pintar();
    });
    sb.rpc('inv_showrooms').then(function(r){
      if(r.error) throw r.error;
      ultimo = r.data; pintar();
    }).catch(function(err){ raiz.innerHTML = '<p class="inv-error">' + esc(err && err.message || err) + '</p>' });
  }
  function cerrar(){ if(raiz){ raiz.hidden = true; raiz.innerHTML = ''; } ultimo = null; vista = null; }
  window.Showrooms = {abrir: abrir, cerrar: cerrar};
})();
