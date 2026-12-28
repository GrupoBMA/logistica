#!/bin/sh
# Pasa lo que ya se probó en operaciones/pruebas a la página en vivo (operaciones/vivo, la que usan Bodega 1 y las tablets).
# Lo que se cambie en pruebas NO llega a las bodegas hasta correr esto y subirlo. Uso: sh operaciones/publicar-vivo.sh
cd "$(dirname "$0")" || exit 1
mkdir -p vivo
for f in core.js datos.js app.css pruebas/shell.js pruebas/tablet.js pruebas/mapa-lista.js pruebas/vistas.js pruebas/eventos.js; do node --check "$f" 2>/dev/null || case "$f" in *.css) ;; *) echo "Error de sintaxis en $f"; exit 1;; esac; done
cp core.js datos.js app.css pruebas/shell.js pruebas/tablet.js pruebas/mapa-lista.js pruebas/vistas.js pruebas/eventos.js pruebas/mapa.css vivo/
V=$(date +%Y%m%d%H%M)
cat > vivo/index.html <<H
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>BMA Logística</title>
<link rel="icon" href="../../icono.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="app.css?v=$V">
<link rel="stylesheet" href="mapa.css?v=$V">
</head>
<body>
<div id="app"></div>
<script>window.EN_VIVO = true</script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>
<script src="../../siluetas.js?v=$V"></script>
<script src="core.js?v=$V"></script>
<script src="shell.js?v=$V"></script>
<script src="tablet.js?v=$V"></script>
<script src="mapa-lista.js?v=$V"></script>
<script src="vistas.js?v=$V"></script>
<script src="datos.js?v=$V"></script>
<script src="eventos.js?v=$V"></script>
</body>
</html>
H
echo "Listo: vivo/ con la versión $V"
