# DespachoSabores · Turno de mañana

Desde la carpeta de la rama, usa `npm --prefix frontend run build` y luego `npm --prefix backend start`. Abre http://localhost:3000 en varias pestañas. En desarrollo puedes levantar además `npm --prefix frontend start` en otra terminal y jugar desde http://localhost:4200. Una partida necesita un único proceso Node. Al reiniciarlo se pierden las salas.

Crea sala, comparte el código y espera a tus compañeros antes de abrir. La estrella señala al anfitrión. La incorporación se cierra durante la partida. Si el anfitrión sale, el siguiente toma el relevo. Sin reconexión automática. Para jugar en distintas redes queda pendiente publicar el servidor.

WASD mueve, Shift impulsa, Q intercambia los objetos de Sala. Pulsa E junto al borde amarillo para tomar comanda, recoger, entregar o limpiar. Suelta y vuelve a pulsar para cada paso. Mantén E para preparar y lavar. No necesitas tomar vajilla antes de cocinar. Café se sirve directamente o se completa en Leche. Pan va a Tostar, Hojas a Cortar. Pase permite dejar objetos a un compañero. Basura descarta el contenido pero hay que lavar la vajilla. Si una mesa dejó dos platos, retira ambos.

Sala lleva dos objetos, se mueve más rápido y prepara bebidas y lava con bonificación. Cocina prepara comida más rápido. Todos pueden hacerlo todo. Las rondas cambian cada 90 s hasta abrir 6 mesas para cuatro. Los pedidos dobles comienzan a los 180 s. Abandonos restan 15, servicio erróneo y cada 30 s sin limpiar restan 5. Con 0 de reputación termina el turno.

## Extensiones y pruebas

- backend/turno/map.js define posiciones y dimensiones. engine.js procesa los controles cada 50 ms. Añade recetas en recipes y precios en prices. Actualiza la carta del modo y la ayuda visual.
- survival.js exporta rules(tiempo,jugadores) y finished(estado). Para campaña crea otro módulo con esas dos funciones e inyéctalo con new Engine(modo) al crear sala. Quedan por implementar selector, niveles, estrellas y persistencia.
- frontend/src/turno separa Angular, estilos y render Phaser. El componente de bienvenida queda inactivo.
- Pruebas desde la raíz con node --test backend/turno/turno.test.js y, con el servidor en el puerto 3000, node frontend/smoke.cjs.
- Para un clon nuevo ejecuta npm --prefix backend ci y npm --prefix frontend ci antes de compilar.

## Git

El instalador crea un worktree junto al proyecto. La carpeta original permanece en main. No muevas la carpeta vinculada a mano. Para recuperar una versión sin descartar cambios usa git worktree add -b fix/recuperar ../DespachoSabores-rescate ds/turno-v1 y reinstala dependencias allí. Para deshacer cambios ya compartidos usa git revert seguido del SHA en una rama de corrección. Revisa git status y git log --oneline --decorate antes de cada cambio. Para publicar solo la rama usa git push -u origin feature/supervivencia desde la nueva carpeta y revisa el diff antes de fusionar.

Si falla npm, la carpeta original sigue intacta. Revisa git status en la nueva y reanuda los pasos de instalación pendientes en instalar.cjs. Si git am indica conflicto usa git am --abort en la carpeta nueva. El instalador no sobrescribe ramas, etiquetas ni carpetas existentes.
