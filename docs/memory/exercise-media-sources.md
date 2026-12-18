# Fuentes de imágenes para explicar ejercicios

> Revisado el 2026-12-17. No es asesoría legal.

## Estado

Las fotos de `free-exercise-db` se retiraron: su proyecto original,
`wrkout/exercises.json`, dice en `CONTRIBUTING.md` que se sacaron de internet sin poseer
los derechos. Ahora hay 180 ejercicios ilustrados de 220. Los otros 40 muestran el icono
porque ninguna fuente tiene un dibujo fiel del mismo movimiento.

## Comparación

| Fuente | Licencia de las imágenes | Contenido | Decisión |
|---|---|---|---|
| [Workout Guide](https://github.com/bryllim/workout-guide) | CC BY-SA 4.0 (`LICENSE-ASSETS`) | 302 ejercicios, 3 fotogramas SVG | **En uso** |
| [Everkinetic](https://github.com/everkinetic/data) | CC BY-SA 4.0 | Dibujos SVG: pose inicial y final | **En uso** para huecos |
| [wger](https://wger.de) | 308 CC BY-SA 4, 88 CC BY-SA 3, 6 CC0 | 402 imágenes, 178 vídeos | Estilos mezclados; 104 imágenes sin autor indicado |
| free-exercise-db | Sin licencia clara | Fotos de inicio y final | Retirada |
| hasaneyldrm/exercises-dataset | Media de Gym visual, excluida | GIF | Prohibida |

No apareció ninguna colección completa CC0 o de dominio público.

## Condiciones de CC BY-SA 4.0

- Permite uso comercial.
- Exige crédito a Bryl Lim y Everkinetic, enlace a la licencia e indicar los cambios,
  en una pantalla de créditos accesible desde Ajustes.
- Las ilustraciones modificadas conservan la misma licencia.

## Mantenimiento

- `scripts/generate-exercise-art.mjs` contiene el emparejamiento, revisado dibujo a dibujo.
- Añadir un ejercicio: nueva entrada en `MAP`, ejecutar el script y mirar el resultado.
- El fotograma 2 de Workout Guide usa otro grosor: se usan el 1 y el 3 salvo excepción, y
  el script iguala el trazo.
- Algunos originales cortan ligeramente el equipo en el borde; no es un fallo del recorte.
