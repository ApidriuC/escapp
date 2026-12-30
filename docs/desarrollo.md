# Desarrollo

Necesita Node 22.19 o más nuevo.

| Comando | Qué hace |
| --- | --- |
| `npm install` | Instala las dependencias |
| `npm run dev` | Abre el juego en http://localhost:5193. Con `-- --host` también se puede abrir desde otros aparatos de la misma red Wi-Fi |
| `npm test` | Corre las pruebas: movimientos, combos, niveles y progreso |
| `npm run check` | Revisa los tipos |
| `npm run build` | Revisa los tipos y arma la versión final en `dist` |
| `npm run preview` | Sirve la versión final en http://localhost:5194 |

## Publicación

Cada cambio en `main` prueba, compila y publica el juego en GitHub Pages. Si una prueba falla, no se publica. El juego es solo archivos: no usa servidor ni base de datos.

## Cómo encajan las piezas

- **La simulación manda.** `src/sim` avanza a 120 pasos por segundo, siempre igual, sin importar la velocidad de la pantalla. No conoce los gráficos, y por eso las pruebas pueden correr un nivel completo en un instante.
- **El dibujo la sigue.** `src/render` toma cada cuadro la posición de la simulación y la interpola.
- **Las escenas son guiones.** En `src/game/scenes.ts` y `src/game/prologue.ts` cada escena se lee de arriba abajo: quién entra, qué dice y dónde se pone la cámara.

## Agregar o cambiar un nivel

Los niveles están en `src/sim/levels.ts` y se arman por tramos: `gap` deja un vacío, `roof` pone una azotea, `inside` una oficina, `shout` una viñeta lanzada, `say` una línea de diálogo y `commit` un punto de guardado. `npm test` revisa que el piloto automático pueda terminarlo.

## Rendimiento

- Los cuerpos se esculpen en segundo plano, en varios hilos, mientras se levanta la ciudad.
- Cada personaje tiene tres versiones de su malla. Se usa la más liviana que se vea igual a la distancia de la cámara.
- El cielo se dibuja de último, solo donde quedó espacio libre.
- Los materiales y las texturas suben a la tarjeta gráfica durante la carga, para que nada se trabe a mitad de una carrera.

En desarrollo, la consola tiene `escapp.bench(nivel)`: recorre un nivel con el piloto automático y devuelve cuánto tarda cada cuadro, cuántos triángulos dibuja y cuánta memoria gasta.
