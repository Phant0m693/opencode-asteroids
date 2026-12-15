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

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar   |

## Puntuación

| Asteroide | Puntos |
| --------- | ------ |
| Grande    | 20     |
| Mediano   | 50     |
| Pequeño   | 100    |
| Estrella fugaz | 200 |

## Estrella fugaz

| Característica | Detalle |
| --- | --- |
| Apariencia | Asteroide dorado con estela, mucho más rápido que los normales (~210 px/s frente a 32–85 px/s) |
| Aparición | Desde el nivel 2, con un 35 % de probabilidad por nivel y un máximo de una estrella activa a la vez. Entra por un borde y cruza el campo hacia el interior |
| Duración | Desaparece sola a los 7 segundos (parpadea y se desvanece antes de apagarse), sin dar puntos |
| Al destruirla | Otorga 200 puntos y se parte en dos asteroides pequeños |
| Fin de nivel | No bloquea el avance: si es el único objeto en pantalla, el nivel termina igualmente |

## Power-ups

| Power-up | Efecto | Cómo se obtiene |
| --- | --- | --- |
| **Velocidad** (rayo cian) | La nave se propulsa al doble de velocidad durante 5 segundos. Se pierde al morir y el HUD muestra el tiempo restante. | Al destruir un asteroide puede aparecer un pickup flotante (12 % de probabilidad, 12 s en pantalla); la nave lo recoge al tocarlo. Volver a recogerlo reinicia el temporizador a 5 s. |
| **Escudo** (escudo verde) | Anillo protector durante 6 segundos: desintegra asteroides y estrellas fugaces al contacto con puntos, división y drops normales. No se gasta con el impacto y el HUD muestra el tiempo restante. Se pierde al morir. | Al destruir un asteroide puede aparecer un pickup flotante (8 % de probabilidad, 12 s en pantalla, máximo 1 en campo); la nave lo recoge al tocarlo. Volver a recogerlo reinicia el temporizador a 6 s. |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Estrella fugaz dorada: rápida, vale 200 puntos y desaparece a los pocos segundos
- Escudo verde: anillo temporal que desintegra asteroides al contacto con puntos y división normales
