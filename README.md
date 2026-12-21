# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye power-ups especiales y tipos de asteroides únicos como la estrella fugaz.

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
| `1` `2` `3` | Cambiar skin de la nave |

## Skins

La apariencia de la nave se puede cambiar en cualquier momento con las teclas `1`, `2` y `3`:

- **Clásica** — silueta original en blanco.
- **Interceptor** — perfil de dardo en verde menta con doble propulsor.
- **Cometa** — alas en flecha y cola partida en rosa.

La skin elegida se guarda en el navegador y se mantiene entre partidas. El cambio es solo visual: no afecta el tamaño, la colisión ni el disparo.

## Puntuación

| Asteroide | Puntos |
| --------- | ------ |
| Grande    | 20     |
| Mediano   | 50     |
| Pequeño   | 100    |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-up **Velocidad**: diamante cian que aparece periódicamente; al recogerlo la nave se mueve el doble de rápido durante 5 segundos (indicado en el HUD)
- Power-up **Triple Shot**: diamante magenta que aparece periódicamente; al recogerlo la nave dispara una ráfaga de 3 balas en línea recta durante 5 segundos (indicado en el HUD)
- Asteroide especial **Estrella Fugaz**: aparece desde un borde, se mueve mucho más rápido que los asteroides normales y desaparece tras unos segundos; al destruirlo otorga puntos extra
