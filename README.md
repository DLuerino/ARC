# Taller del dúo · ARC Raiders

Herramienta web no oficial para dos jugadores: objetivos del taller y misiones, planificador de raid, alijo y crafteo, y calculadora de equipo.
Es un sitio estático (HTML, CSS y JS sin build), así que funciona tal cual en GitHub Pages.

## Primera vez
1. `pip install pillow`
2. `python tools/build_data.py` (baja los datos y las imágenes a `data/` e `img/`; usa la API de ARC Tracker y, de respaldo, el repo RaidTheory)
3. Probar en local: `python -m http.server 8000` y abrir http://localhost:8000

## Subir a GitHub Pages
1. Subí la carpeta completa a un repo (incluidas `data/` e `img/`).
2. En el repo: Settings, Pages, Deploy from a branch, rama `main`, carpeta `/ (root)`.

## Notas
- El progreso se guarda en el navegador de cada uno. Con los botones de la izquierda se copia y pega el progreso entre ustedes.
- Datos y créditos: RaidTheory/arcraiders-data (ARC Raiders Data, ARC Tracker). Proyecto no afiliado a Embark Studios.

## Guardar o vender
La pestaña “Guardar o vender” recomienda, con las cuentas a la vista, qué hacer con cada ítem (guardar, reciclar o vender) según tus metas activas, las recetas y el valor de reciclaje. Es una guía automática basada en los datos del juego.

## Sobrantes y qué levantar
En “Guardar o vender”, si tenés más de lo que piden tus metas pendientes (con un colchón para los materiales muy usados), la app te dice cuánto guardar y qué hacer con el resto. “Qué levantar” rankea los ítems por valor por kg, por slot o precio de venta.

El reciclaje cuenta al doble los materiales que te faltan para tus metas o que se usan en muchas recetas, así que los ítems de tipo “Recyclable” suelen caer en Reciclar. Si ya tenés de sobra, deja de contarlos al doble.

## Actualización automática
`.github/workflows/actualizar-datos.yml` corre todos los días: vuelve a bajar los datos y, si hay ítems o cambios nuevos, los sube solo al repo (y GitHub Pages se republica).
Para que funcione: en el repo, Settings, Actions, General, Workflow permissions: “Read and write permissions”. También se puede correr a mano desde la pestaña Actions.
GitHub pausa los workflows programados si el repo pasa 60 días sin actividad. Para reactivarlo, corré el workflow a mano una vez.

## Alijo
La pestaña “Alijo” sirve para cargar lo que tenés: buscador por nombre, botones − / + / +10, filtros por tipo, rareza y “lo que me falta”, y orden por recientes, A–Z, cantidad, valor, rareza o tipo. Lo último que tocás queda arriba.

## Caché
`index.html` pide `app.js` y `style.css` con un número de versión que cambia cada minuto, y `game.json` se revalida en cada carga. Así, después de subir cambios, el navegador no se queda con archivos viejos (GitHub Pages igual puede tardar unos minutos en publicar).
