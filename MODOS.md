# Despacho de Sabores · Seis modos

## Primera partida

Si descargaste la versión completa, extrae el ZIP en una carpeta nueva. Con Node.js instalado, abre `Jugar.cmd` en Windows. También puedes ejecutar `node backend/server.js` desde la carpeta que contiene este documento y abrir [localhost:3000](http://localhost:3000). El lanzador de Windows usa [localhost:3077](http://localhost:3077) para que puedas probarlo junto a tu versión anterior. Para parar el servidor pulsa Ctrl+C en la terminal.

Elige un modo y crea una sala. Los demás eligen **Unirme con código** e introducen las seis cifras en la misma instancia del juego. En local puedes abrir varias pestañas. En un servidor publicado todos deben abrir la misma URL.

El anfitrión lleva una estrella. Puede cambiar de modo en la sala y elegir al encargado. Durante la partida, **Volver a sala** termina el turno para todos tras confirmarlo. El código se mantiene. Si se desconecta alguien y quedan menos jugadores de los necesarios, el grupo regresa a la sala para esperar un reemplazo. La partida interrumpida se reinicia.

| Modo | Jugadores | Objetivo |
| --- | --- | --- |
| Supervivencia | 1–4 | Mantener la reputación por encima de cero durante el mayor tiempo posible. |
| Cumpleaños | 1–4 | Completar seis fases antes de que venza el reloj de cada una. |
| El encargado | 3 contra 1 | El equipo aguanta 10 minutos. El encargado gana si la reputación llega a cero. |
| La cadena humana | 4 | Servir 8 mesas en 6 minutos. Los puestos rotan cada 90 segundos. |
| La última propina | 2–4 | Ganar más propinas en 5 minutos. Si la reputación cae a cero, pierden todos. |
| Let’s Cook | 1 | Preparar una receta de la carta y mejorar tu récord personal. |

## Controles del restaurante

| Tecla | Acción |
| --- | --- |
| WASD y Mayús | Moverse y dar un impulso. |
| E o espacio | Tomar comandas, recoger o entregar. Mantén pulsado para preparar, cocinar en hornillas, lavar, limpiar charcos, reparar o apagar un incendio. |
| R | Cambiar el producto seleccionado entre los pedidos abiertos. |
| Q | Cambiar el orden de la bandeja. |
| F | Lanzar un objeto en la dirección del último movimiento. |
| X | Soltar en el suelo. En La cadena humana descarta directamente. |
| B | Cambiar el lote del depósito. |

El horno cocina solo. Pulsa E para meter la preparación y vuelve a pulsar E para retirarla cuando esté lista. El panel indica cuándo se quemará. Si se prende fuego, mantén E frente al horno.

## Cumpleaños

1. **Montaje.** Mantén E junto a las mesas con el globo. Se activan de dos a cuatro mesas según el grupo.
2. **Recepción.** Toma todas las comandas. El banquete empieza cuando todos tienen pedido.
3. **Banquete.** Prepara y sirve los pedidos. Con tres o cuatro jugadores también hay comandas dobles.
4. **La torta.** Mezcla en la tabla de preparación, hornea durante ocho segundos, retira y decora en el estante de tortas. Llévala a la mesa 1. Se puede pasar entre jugadores. Si se quema, retírala y vuelve a mezclar.
5. **Las velas.** En la mesa 1 pulsa E cuando la aguja entre en el verde. Acierta tres veces.
6. **Limpieza.** Recoge las mesas, limpia los charcos y lava toda la vajilla. Revisa también el pase y el suelo.

## El encargado

Cada acción consume energía. Empiezas con 60 de 100 y recuperas 1,5 por segundo. Hay 5 segundos de espera entre acciones y un tiempo de recarga propio para cada poder.

| Tecla | Incidente | Coste |
| --- | --- | ---: |
| 1 | Charcos en las zonas de paso | 18 |
| 2 | Bacha averiada | 28 |
| 3 | Hasta siete mesas durante 30 segundos | 38 |
| 4 | Incendio del horno | 50 |
| 5 | Bloquear nuevas llamadas a Alejo durante 45 segundos | 24 |
| 6 | Duplicar una comanda simple con al menos 15 segundos de paciencia | 25 |

El encargado puede usar las teclas o hacer clic. Un intento sin objetivo válido no gasta energía.

## La cadena humana

La sala toma la comanda. El primer puesto recoge los ingredientes en la heladera, el segundo prepara, el tercero hornea o cocina en hornillas y el cuarto sirve y recoge. Solo salen recetas que pasan por los cuatro puestos.

Pulsa E en las flechas para dejar o recoger una preparación. Cada pase admite tres objetos. F permite lanzar la preparación al siguiente puesto por la abertura. Al rotar, la bandeja se queda en el puesto. Los ingredientes se reponen y la vajilla vuelve automáticamente al recoger la mesa.

## La última propina

Las propinas son personales y se cuentan aparte de la caja común. Al cobrar la mesa, quien tomó la comanda gana 1 €. Cada persona que preparó un producto gana 2 € por ese producto. Servirlo aporta 3 €, con 2 € extra por rapidez y 2 € extra si el cliente es generoso. Cada pieza cobrada habilita 1 € por lavar vajilla de ese tipo. Alejo no compite. Los empates se comparten.

## Let’s Cook

Elige una receta. En cada paso pulsa espacio, E o el botón cuando la aguja pase por el centro verde. La precisión da más puntos y tardar más de 3,5 segundos por paso empieza a restar. Bronce desde 55, plata desde 75 y oro desde 90. Los récords se guardan por receta en este navegador y dirección.

## Desarrollo y comprobaciones

Con el parche aplicado, ejecuta desde la raíz del proyecto. Los dos comandos de instalación solo hacen falta en una copia sin dependencias.

```powershell
npm --prefix backend ci
npm --prefix frontend ci
npm --prefix backend test
node frontend/modes-smoke.cjs
npm --prefix frontend run build
npm --prefix backend start
```

La prueba de red abre su propio servidor local temporal. Para jugar tras compilar, entra en [localhost:3000](http://localhost:3000). Si ya tenías una partida abierta en el navegador, actualiza con Ctrl+F5.

## Actualización Gustavo y controles táctiles

- WASD o flechas para caminar. En pantallas táctiles aparecen botones de dirección y acción y una lista de todas las comandas tomadas.
- Junto al telefonillo: E llama a Alejo, B llama a Flor. Cada uno cuesta 50 € y trabaja 60 segundos. Flor toma comandas, sirve desde el pase y devuelve vajilla sucia al pase. No está disponible en cadena humana.
- Cumpleaños: terraza con distribución diferente, Gustavo en la mesa de honor y reto de ritmo. Let's Cook no cambia.
