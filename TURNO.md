# Despacho Sabores · Servicio sin gluten

## Cómo jugar

Con el servidor iniciado abre http://localhost:3000. Crea una sala y comparte el código con otras pestañas o jugadores conectados al mismo servidor. Pulsa Abrir restaurante cuando estéis todos. La estrella identifica al anfitrión. Si se desconecta, le sustituye otro jugador. Sin reconexión durante el turno. Una sola instancia de Node mantiene salas temporales. Los datos se pierden al reiniciar. El código de sala no es autenticación. Para jugar por internet falta desplegar el servidor.

- WASD y Shift para desplazarse. Acércate hasta ver el borde amarillo. Con E o espacio tomas la comanda, recoges y entregas. Suelta y vuelve a pulsar para cada paso. Mantén E para preparar, cocinar o lavar.
- R cambia el producto seleccionado entre comandas abiertas. Si faltan ingredientes los recoges juntos en la heladera pulsando E. Sigue las estaciones del panel. Para bebidas y tortas empieza directamente en barra. Cada comensal recibe la receta elegida, sin opción de sustituir componentes.
- Q rota la bandeja. X descarta la primera preparación y deja la vajilla sucia si ya estaba emplatada. Al entregar en mesa se busca automáticamente el primer producto correcto.
- El pase acepta hasta tres platos terminados por el lado de cocina. Se recogen en orden desde la sala. También puedes llevarlos tú mismo por la puerta. Las mesas sucias se vacían con una pulsación por pieza. Lleva la vajilla por la puerta izquierda y pulsa E junto a la bacha por cada pieza. Para lavar mantén E. El progreso se conserva y solo lava una persona a la vez.
- B selecciona la producción de tartas saladas o moussaka. Pulsa E en Depósito con una mano libre. Mantén E en Preparación, pulsa E en Horno, vuelve al cabo de 15 segundos y pulsa E. Tienes 14 segundos para retirar el lote antes de que se queme. Se guarda automáticamente en la heladera. El horno ocupado bloquea otros usos. El resto de ingredientes es ilimitado.
- Cocina prepara un 30 % más rápido. Bachero lava un 40 % más rápido y prepara un 15 % más rápido. Sala se mueve un 20 % más rápido. Barra prepara bebidas y tortas un 30 % más rápido. Sala y Barra llevan dos objetos. Todos pueden hacer todas las tareas.
- La ronda cambia cada tres minutos hasta el minuto 21. Con cuatro jugadores se abren las siete mesas. Para equipos pequeños se reduce el número de mesas y aumenta la paciencia. A cero de reputación termina el servicio. Abandono −15, fallo de entrega −5, cada 30 segundos sin limpiar −5, lote quemado −3. Una mesa completada devuelve 2 o 5.

## Desarrollo

En la carpeta nueva ejecuta npm --prefix backend start. Para editar Angular en vivo usa una segunda terminal con npm --prefix frontend start y entra desde http://localhost:4200. Para actualizar la versión servida en el puerto 3000 usa npm --prefix frontend run build. Desde un clon fresco instala primero con npm --prefix backend ci y npm --prefix frontend ci.

- backend/turno/map.js define posiciones y colisiones. menu.js contiene productos y rutas. service.js controla servicio, lavado y tandas. survival.js aporta reglas al constructor de Engine. Un modo de campaña podrá reemplazar rules y finished. Quedan por desarrollar niveles, selector, objetivos y persistencia.
- frontend/src/turno contiene la interfaz Angular y la escena Phaser. El dibujo de las estaciones es independiente de las colisiones. Los elementos decorativos no bloquean el paso.
- Ejecuta node --test backend/turno/map.test.js backend/turno/turno.test.js para probar las reglas. Con el servidor en el puerto 3000 ejecuta node frontend/smoke.cjs para probar cuatro clientes y un quinto rechazado.

## Historial y recuperación

La carpeta original sigue en main. La carpeta vecina DespachoSabores-restaurante está vinculada al mismo repositorio con git worktree. No borres ni muevas a mano ninguna de ellas. Comprueba git worktree list y git log --graph --oneline --decorate. Las etiquetas ds/base-v2 y ds/restaurante-v2 marcan el antes y el después. Usa git switch -c feature/tu-cambio desde develop para futuras modificaciones. Para probar una versión anterior sin destruir nada ejecuta git worktree add -b fix/rescate ../DespachoSabores-rescate ds/restaurante-v2 y reinstala las dependencias allí. Para la base usa ds/base-v2, que aún no contiene el juego. La carpeta original ya está en esa base si no has hecho cambios.

Para publicar la rama cuando quieras usa git push -u origin develop y revisa sus cambios antes de fusionarla con main. Las etiquetas son locales salvo que las publiques. No hay despliegue automático incluido.
