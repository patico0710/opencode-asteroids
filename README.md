# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye power-ups especiales, tipos de asteroides únicos como la estrella fugaz y un OVNI enemigo que dispara proyectiles.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla       | Acción                  |
| ----------- | ----------------------- |
| `←` `→`     | Rotar nave              |
| `↑`         | Propulsar               |
| `Espacio`   | Disparar                |
| `1` `2` `3` `4` | Cambiar skin de la nave |

## Skins

La apariencia de la nave se puede cambiar en cualquier momento con las teclas `1`, `2`, `3` y `4`:

- **Clásica** — silueta original en blanco.
- **Interceptor** — perfil de dardo en verde menta con doble propulsor.
- **Cometa** — alas en flecha y cola partida en rosa.
- **Morada** — silueta clásica en color morado, el doble de grande que la original. Su radio de colisión también se duplica (incluido el escudo) y, mientras esté equipada, todos los puntos obtenidos se multiplican por 2 (indicado en el HUD como `PUNTOS x2`).

La skin elegida se guarda en el navegador y se mantiene entre partidas. Las skins Clásica, Interceptor y Cometa son solo visuales (no afectan el tamaño, la colisión, el disparo ni el puntaje); la Morada sí modifica tamaño, colisión y puntaje.

## Puntuación

| Blanco            | Puntos |
| ----------------- | ------ |
| Asteroide grande  | 20     |
| Asteroide mediano | 50     |
| Asteroide pequeño | 100    |
| Estrella Fugaz    | 200    |
| OVNI enemigo      | 150    |

Con la skin **Morada** equipada, todos los puntajes de la tabla se multiplican por 2.

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-up **Velocidad**: diamante cian que aparece periódicamente; al recogerlo la nave se mueve el doble de rápido durante 5 segundos (indicado en el HUD)
- Power-up **Triple Shot**: diamante magenta que aparece periódicamente (elegido al azar junto con Velocidad y Escudo); al recogerlo la nave dispara una ráfaga de 3 balas en línea recta durante 5 segundos (indicado en el HUD)
- Power-up **Escudo**: diamante verde que aparece periódicamente (elegido al azar junto con Velocidad y Triple Shot); al recogerlo rodea la nave con un anillo verde durante 8 segundos y bloquea los proyectiles enemigos (indicado en el HUD). No protege contra asteroides ni contra la Estrella Fugaz
- Asteroide especial **Estrella Fugaz**: aparece desde un borde, se mueve mucho más rápido que los asteroides normales y desaparece tras unos segundos; al destruirlo otorga puntos extra
- **OVNI enemigo**: platillo rojo que cruza la pantalla y dispara proyectiles rojos apuntando a la nave; puede destruirse con un disparo para sumar 150 puntos. Solo hay un OVNI activo a la vez
