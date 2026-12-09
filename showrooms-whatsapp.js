/* Mandar por WhatsApp lo que pidió una sucursal para su showroom (pedido del usuario, 30-nov-2026; solo la cuenta
   admin). Como las notas de la app de GVF: se arma una imagen con dos columnas (lo que pidió y lo que hay en bodega)
   y un mensaje con lo que pidió, separado por negocio y ordenado por categoría (sin títulos de categoría). Antes de
   compartir se pregunta si va con el mensaje o solo la imagen. En computadora sin menú de compartir, la imagen se
   abre en otra pestaña y el mensaje se copia.
   Uso: ShowroomWA.mandar({sucursal, pedidos, marcas, copia}) — pedidos ya ordenados y con .marcaNombre */
(function(){
  var ESC = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ESC[c] }) }
  function num(n){ n = Math.round((+n || 0) * 10) / 10; return Number.isInteger(n) ? String(n) : n.toFixed(1) }
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function hoy(){ var d = new Date(); return d.getDate() + ' de ' + MESES[d.getMonth()] + ' de ' + d.getFullYear() }

  // ---------- Mensaje ----------
  function linea(p){
    var cols = (p.pide_colores || []).map(function(c){ return num(c.n) + ' ' + String(c.color).toLowerCase() }).join(', ');
    var t = p.rollo ? 'rollos de ' + p.textoCorto.charAt(0).toLowerCase() + p.textoCorto.slice(1) : p.textoCorto; // "10 rollos de pasto ágata"
    return '• ' + (p.cantidad == null ? '' : num(p.cantidad) + ' ') + t + (cols ? ' (' + cols + ')' : '');
  }
  function mensaje(o){
    var t = ['*Showroom ' + o.sucursal + '*'];
    o.marcas.forEach(function(m){
      var suyos = o.pedidos.filter(function(p){ return p.marcaNombre === m });
      if(!suyos.length) return;
      t.push('', '*' + m + '*');
      suyos.forEach(function(p){ t.push(linea(p)) });
    });
    return t.join('\n');
  }

  // ---------- Imagen ----------
  var W = 900, PAD = 36, COL = 520, ESCALA = 2;
  var F = '"Geist", system-ui, sans-serif';
  var C = {fondo: '#ffffff', texto: '#121310', gris: '#5d5f58', claro: '#8a8c85', banda: '#ebebe6', linea: '#e0e0da', rojo: '#c0392b'};
  function partir(ctx, texto, ancho){
    var palabras = String(texto).split(/\s+/), lineas = [], l = '';
    palabras.forEach(function(w){
      var prueba = l ? l + ' ' + w : w;
      if(ctx.measureText(prueba).width > ancho && l){ lineas.push(l); l = w } else l = prueba;
    });
    if(l) lineas.push(l);
    return lineas;
  }
  function circulo(ctx, x, y, color){
    var c = window.Siluetas ? Siluetas.muestraColor(color) : [];
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2);
    if(!c.length){ ctx.strokeStyle = C.claro; ctx.lineWidth = 1.5; ctx.stroke() }
    else {
      ctx.clip(); ctx.fillStyle = c[0]; ctx.fillRect(x - 7, y - 7, 14, 14);
      if(c[1]){ ctx.fillStyle = c[1]; ctx.fillRect(x, y - 7, 7, 14) }
      ctx.restore(); ctx.save(); ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.restore();
  }
  // Dibuja (o solo mide, con dibujar=false) un lado: número grande, texto, detalle y colores uno por renglón
  function lado(ctx, x, y, ancho, d, dibujar){
    var yy = y;
    ctx.font = '700 30px ' + F;
    var anchoNum = Math.max(44, ctx.measureText(d.n).width + 14);
    if(dibujar){ ctx.fillStyle = d.rojo ? C.rojo : C.texto; ctx.textBaseline = 'top'; ctx.fillText(d.n, x, yy) }
    var tx = x + anchoNum, tw = ancho - anchoNum;
    ctx.font = '600 19px ' + F;
    var ls = partir(ctx, d.titulo, tw);
    ls.forEach(function(l, i){ if(dibujar){ ctx.fillStyle = C.texto; ctx.fillText(l, tx, yy + 4 + i * 25) } });
    var h = 4 + ls.length * 25;
    if(d.sub){
      ctx.font = '400 16px ' + F;
      if(dibujar){ ctx.fillStyle = C.gris; ctx.fillText(d.sub, tx, yy + h + 2) }
      h += 24;
    }
    yy += Math.max(h, 38) + 6;
    (d.colores || []).forEach(function(c){
      ctx.font = '600 17px ' + F;
      if(dibujar){
        ctx.fillStyle = C.texto; ctx.textAlign = 'right'; ctx.fillText(num(c.n), tx - 14, yy); ctx.textAlign = 'left';
        circulo(ctx, tx + 7, yy + 10, c.color);
        ctx.font = '400 17px ' + F; ctx.fillStyle = C.gris; ctx.fillText(c.color, tx + 24, yy);
      }
      yy += 26;
    });
    return yy - y;
  }
  /* Íconos de vehículo en la imagen (pedido del usuario, 30-nov-2026): las mismas siluetas de la app (siluetas.js),
     azules sobre su cuadrito azul claro. Se cargan al abrir la pregunta, para que al compartir ya estén listos. */
  var AZUL = '#1d5fbf', HUECO = '#e5edf8', ICO_W = 72, ICO_H = 45, ICO_ESP = 86;
  function figuraDe(p){ return window.Siluetas ? Siluetas.figura(p.texto + ' ' + (p.odoo || '')) : '' }
  function cargarIconos(o){
    var figs = {};
    o.pedidos.forEach(function(p){ var f = figuraDe(p); if(f) figs[f] = true });
    return Promise.all(Object.keys(figs).map(function(f){
      var m = [0, Siluetas.plano(f)]; // sin color ni contorno: el canvas no carga las imágenes de los dibujos nuevos
      if(!m) return null;
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 40" width="256" height="160"><style>.h{fill:' + HUECO + '}</style>' +
        '<g fill="' + AZUL + '" color="' + AZUL + '">' + m[1].replace(/var\(--hueco\)/g, HUECO) + '</g></svg>';
      return new Promise(function(res){
        var img = new Image();
        img.onload = function(){ res([f, img]) }; img.onerror = function(){ res(null) };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    })).then(function(l){ var r = {}; l.forEach(function(x){ if(x) r[x[0]] = x[1] }); return r });
  }
  function filas(o){
    var r = [];
    o.marcas.forEach(function(m){
      var suyos = o.pedidos.filter(function(p){ return p.marcaNombre === m });
      if(!suyos.length) return;
      r.push({marca: m});
      suyos.forEach(function(p){
        var falta = p.existe && p.cantidad != null && +p.cantidad > (+p.bodega || 0);
        r.push({
          fig: figuraDe(p),
          izq: {n: p.cantidad == null ? '–' : num(p.cantidad), titulo: p.textoCorto + (p.rollo ? ' (rollos)' : ''), colores: p.pide_colores},
          der: p.existe
            ? {n: num(p.bodega), titulo: p.rollo ? 'rollos en bodega' : 'en bodega', sub: 'Bodega 1: ' + num(p.bodega1) + ' · Bodega 2: ' + num(p.bodega2),
               colores: p.bodega_colores, rojo: falta}
            : {n: '–', titulo: 'No está en Odoo'}
        });
      });
    });
    return r;
  }
  function imagen(o, iconos){
    iconos = iconos || {};
    var medir = document.createElement('canvas').getContext('2d');
    var rs = filas(o), anchoIzq = COL - PAD - 24 - ICO_ESP, anchoDer = W - COL - PAD - 8;
    var alto = PAD + 40 + 30 + 24 + 52;
    rs.forEach(function(r){
      r.h = r.marca ? 58 : Math.max(ICO_H, lado(medir, 0, 0, anchoIzq, r.izq, false), lado(medir, 0, 0, anchoDer, r.der, false)) + 28;
      alto += r.h;
    });
    alto += 50;
    var cv = document.createElement('canvas');
    cv.width = W * ESCALA; cv.height = alto * ESCALA;
    var ctx = cv.getContext('2d'); ctx.scale(ESCALA, ESCALA); ctx.textBaseline = 'top';
    ctx.fillStyle = C.fondo; ctx.fillRect(0, 0, W, alto);
    var y = PAD;
    ctx.fillStyle = C.texto; ctx.font = '700 32px ' + F; ctx.fillText('Showroom ' + o.sucursal, PAD, y); y += 44;
    ctx.fillStyle = C.gris; ctx.font = '400 17px ' + F; ctx.fillText(hoy(), PAD, y); y += 40;
    // Fila de los nombres de las columnas, con relleno gris (igual que en la app)
    ctx.fillStyle = C.banda; redondo(ctx, PAD - 12, y, W - 2 * PAD + 24, 44, 12); ctx.fill();
    ctx.fillStyle = C.texto; ctx.font = '600 17px ' + F;
    ctx.fillText('Lo que pidió', PAD + 4, y + 13); ctx.fillText('Inventario en bodega', COL + 8, y + 13);
    y += 62;
    rs.forEach(function(r){
      if(r.marca){
        ctx.fillStyle = C.texto; ctx.font = '700 22px ' + F; ctx.fillText(r.marca, PAD, y + 18);
      } else {
        var ico = iconos[r.fig];
        if(ico){ ctx.fillStyle = HUECO; redondo(ctx, PAD, y - 4, ICO_W, ICO_H, 10); ctx.fill(); ctx.drawImage(ico, PAD + 6, y - 4 + 3, ICO_W - 12, ICO_H - 6) }
        lado(ctx, PAD + ICO_ESP, y, anchoIzq, r.izq, true);
        lado(ctx, COL + 8, y, anchoDer, r.der, true);
        ctx.strokeStyle = C.linea; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(COL - 8, y - 4); ctx.lineTo(COL - 8, y + r.h - 20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(PAD, y + r.h - 10); ctx.lineTo(W - PAD, y + r.h - 10); ctx.stroke();
      }
      y += r.h;
    });
    ctx.fillStyle = C.claro; ctx.font = '400 14px ' + F;
    ctx.fillText('Grupo BMA · Logística' + (o.copia ? ' · Odoo al ' + o.copia : ''), PAD, alto - 36);
    return cv;
  }
  function redondo(ctx, x, y, w, h, r){
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // ---------- Preguntar y compartir ----------
  function aviso(t){
    var a = document.createElement('div'); a.className = 'srw-aviso'; a.textContent = t; document.body.appendChild(a);
    setTimeout(function(){ a.remove() }, 4000);
  }
  function compartir(o, conTexto, iconos){
    var texto = conTexto ? mensaje(o) : '';
    var listo = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.all([listo, iconos || cargarIconos(o)]).then(function(r){
      var cv; try { cv = imagen(o, r[1]) } catch(e){ console.error(e); aviso('No se pudo armar la imagen'); return }
      cv.toBlob(function(blob){
        if(!blob){ aviso('No se pudo armar la imagen'); return }
        var f; try { f = new File([blob], 'Showroom ' + o.sucursal + '.png', {type: 'image/png'}) } catch(e){}
        if(f && navigator.canShare && navigator.canShare({files: [f]})){
          var datos = {files: [f]}; if(texto){ datos.title = 'Showroom ' + o.sucursal; datos.text = texto }
          navigator.share(datos).catch(function(){});
        } else {
          window.open(URL.createObjectURL(blob), '_blank');
          if(texto && navigator.clipboard) navigator.clipboard.writeText(texto).then(function(){ aviso('Imagen lista; el mensaje quedó copiado para pegarlo') }, function(){ aviso('Imagen lista') });
          else aviso('Imagen lista; guárdala o compártela desde ahí');
        }
      }, 'image/png');
    });
  }
  function mandar(o){
    var iconos = cargarIconos(o); // ya cargados cuando se pique Sí o No
    var fondo = document.createElement('div'); fondo.className = 'srw-fondo';
    fondo.innerHTML = '<div class="srw-caja" role="dialog" aria-label="Mandar por WhatsApp"><h3>¿Mandar con este mensaje?</h3>' +
      '<pre class="srw-msg">' + esc(mensaje(o)) + '</pre>' +
      '<button type="button" class="srw-si">Sí, con el mensaje</button><button type="button" class="srw-no">No, solo la imagen</button></div>';
    function cerrar(){ fondo.remove(); document.removeEventListener('keydown', tecla) }
    function tecla(e){ if(e.key === 'Escape') cerrar() }
    fondo.addEventListener('click', function(e){
      if(e.target === fondo){ cerrar(); return }
      if(e.target.closest('.srw-si')){ cerrar(); compartir(o, true, iconos) }
      else if(e.target.closest('.srw-no')){ cerrar(); compartir(o, false, iconos) }
    });
    document.addEventListener('keydown', tecla);
    document.body.appendChild(fondo);
    fondo.querySelector('.srw-si').focus();
  }
  window.ShowroomWA = {mandar: mandar, mensaje: mensaje, imagen: imagen, cargarIconos: cargarIconos};
})();
