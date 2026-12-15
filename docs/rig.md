# Piezas modulares (rig): cadenas y efectos unidos al cuerpo

Este sistema dibuja piezas separadas del cuerpo, como la cadena de Jeff, sus puntas y los efectos de fuego. Cada pieza se une a un **punto de anclaje medido en cada cuadro**, por ejemplo la mano. Sirve para cualquier luchador (Kaen, Cryon, Doctor Eclipse, Coraza Escarlata, Huaso).

Todo es **solo visual**: no modifica el estado de la partida, así que no afecta las cajas de golpe ni la sincronización en línea.

## Activar y probar

| Dirección | Qué hace |
|---|---|
| `index.html?rig=1` | Usa el rig aunque esté apagado (`live:false`). Sirve para probar recursos nuevos sin publicarlos. |
| `index.html?debug=1` o tecla **F8** | Muestra el modo de depuración. |
| `index.html?rig=1&debug=1` | Ambas cosas. Es lo recomendado para revisar entregas. |

Para publicarlo, cambia `live:false` a `live:true` en `RIGSPEC` (`index.html`).

**Si falta un solo recurso de un golpe** (cuerpo, eslabón, punta o efecto), el juego usa la animación original con la cadena dibujada en el cuerpo. La depuración indica qué archivos faltan.

### Qué muestra la depuración

- **Verde**: caja de daño de cada luchador.
- **Rojo**: caja de golpe del ataque. Con línea discontinua mientras el ataque se prepara o se recupera; rellena mientras está **ACTIVO**. Incluye el texto `alcance N px`.
- **Cian**: pivote (punto entre los pies).
- **Magenta**: anclajes del cuadro (`hand`, etc.).
- **Amarillo**: punta de la cadena, con `punta actual/alcance px`. Durante el impacto debe marcar **492/492** (Látigo de fuego) o **588/588** (Gancho infernal).
- Sobre cada luchador: animación y número de cuadro (`whip_body #3`).
- Arriba a la izquierda: estado del rig por personaje, archivos que faltan y si se usa el atlas al 100 % o al 50 %.
- Aviso amarillo si el `reach` declarado en el rig no coincide con el alcance real del golpe.

## Flujo de trabajo para arte

1. Prepara los PNG originales en una carpeta de trabajo, por ejemplo `arte/jeff_rig/`. **No** van en `sprites/`.
2. Escribe `rig_fuente.json` (ver más abajo) y `jeff_hand_anchors.json`.
3. Ejecuta:
   ```
   python3 tools/rig_atlas.py arte/jeff_rig sprites/jeff
   ```
   La herramienta genera:
   - `sprites/jeff/atlas/<nombre>.webp`: hoja al 100 %.
   - `sprites/jeff/atlas_h/<nombre>.webp`: la misma hoja al 50 % exacto, reducida con alfa premultiplicado para que no aparezcan halos.
   - `sprites/jeff/rig_atlas.json`: rectángulos, pivotes y anclajes. Es lo único que lee el juego.
   - `arte/jeff_rig/rig_vista.png`: vista de control con los pivotes en cian y los anclajes en magenta.
4. Abre `index.html?rig=1&debug=1`. En **Entrenamiento**, elige a Jeff y lanza los golpes.

Requisito: Python 3 con Pillow (`pip install pillow`).

### Requisitos de los PNG

- RGBA de 32 bits, sRGB, alfa **sin premultiplicar**, sin fondo y sin halo oscuro en los bordes.
- Dibujados al **tamaño final**. 1 px de imagen × `s` = 1 px de pantalla a 1080p. Para piezas nuevas usa `s = 1`. Los cuerpos de Jeff mantienen `s = 1.0334` (330 px de alto de referencia).
- El juego escala sin suavizado. Solo las piezas con `smooth:true` (la cadena y sus efectos) se suavizan al girarlas.
- Hojas de 4096 px de ancho como máximo. La herramienta pasa a una fila nueva si hace falta.

## Cómo declarar rectángulos y pivotes (`rig_fuente.json`)

Coordenadas siempre en **px del PNG al 100 %**, con el origen arriba a la izquierda. La versión al 50 % la genera la herramienta, que además coloca los cuadros en posiciones y tamaños **pares**, así que coinciden exactamente al dividir por 2. No hay que declarar nada para `atlas_h/`.

Cada hoja admite tres formas de definir los cuadros. Los tamaños de cuadro pueden variar en las formas 1 y 3:

1. **Detección automática** (sin `cuadros` ni `rejilla`). Los cuadros se separan por columnas totalmente transparentes y cada uno se ajusta a su contenido. Cómoda para cuerpos de ancho variable.
   - Cuidado: cualquier resto suelto separado del cuerpo se convierte en otro cuadro. La herramienta lo detecta si el número de cuadros no coincide con el de anclajes.
   - `"separacion": N` fija cuántas columnas vacías seguidas separan dos cuadros (por defecto 2).
2. **Rejilla** `"rejilla": {"ancho": 96, "alto": 80, "separacion": 6}`. Celdas de tamaño fijo, **sin recortar**, de izquierda a derecha y de arriba abajo. Las celdas vacías se omiten.
   - **Úsala para eslabones, puntas y efectos**: al no recortar, el centro no tiembla entre cuadros.
3. **Rectángulos explícitos** `"cuadros": [[x, y, w, h], ...]`. Control total, con tamaños distintos en cada cuadro.

Pivote (`"pivote"`):

| Valor | Punto |
|---|---|
| `"pies"` | Base del cuadro; en horizontal, el centro de lo opaco en las 8 filas inferiores. Para cuerpos. |
| `"izquierda"` | Centro del borde izquierdo. Para eslabones y puntas: el punto de unión con la cadena. |
| `"centro"` | Centro del cuadro. Para efectos (bucle, impacto). |
| `[[px, py], ...]` | Un punto por cuadro. Con `"pivote_espacio": "hoja"` (por defecto) son coordenadas del PNG; con `"cuadro"`, relativas al rectángulo. |

Para que el cuerpo no salte respecto a las animaciones actuales, conviene declarar los pivotes explícitos de los cuerpos. Son los de `recortes_y_pivotes.json` del ZIP de recursos originales si se conserva el mismo encuadre.

Ejemplo para Jeff:

```json
{
 "personaje": "jeff",
 "anclajes": "jeff_hand_anchors.json",
 "hojas": {
  "whip_body":      {"png": "fire_whip_body.png",     "s": 1.0334, "pivote": "pies"},
  "hook_body":      {"png": "infernal_hook_body.png", "s": 1.0334, "pivote": "pies"},
  "chain_link":     {"png": "chain_link.png",     "s": 1, "rejilla": {"ancho": 24,  "alto": 16,  "separacion": 2}, "pivote": "izquierda"},
  "chain_tip_whip": {"png": "chain_tip_whip.png", "s": 1, "rejilla": {"ancho": 96,  "alto": 96,  "separacion": 2}, "pivote": "izquierda"},
  "chain_tip_hook": {"png": "chain_tip_hook.png", "s": 1, "rejilla": {"ancho": 112, "alto": 112, "separacion": 2}, "pivote": "izquierda"},
  "chain_coil_fx":  {"png": "chain_coil_fx.png",  "s": 1, "rejilla": {"ancho": 96,  "alto": 96,  "separacion": 2}, "pivote": "centro"},
  "chain_hit_fx":   {"png": "chain_hit_fx.png",   "s": 1, "rejilla": {"ancho": 128, "alto": 128, "separacion": 2}, "pivote": "centro"}
 }
}
```

### Anclajes por cuadro (`jeff_hand_anchors.json`)

```json
{
 "espacio": "hoja",
 "whip": [[hx, hy], [hx, hy], null, ...],
 "hook": {"hand": [[hx, hy], ...], "hand2": [[hx, hy], ...]}
}
```

- Debe haber **un punto por cuadro**, en el mismo orden que los cuadros de la hoja. Usa `null` en los cuadros sin mano visible.
- `"espacio": "hoja"` (por defecto): coordenadas del PNG entregado, tal como las marca el cursor en el editor. Es lo más fiable con la detección automática.
- `"espacio": "cuadro"`: coordenadas relativas a la esquina del rectángulo. Úsalo solo con `cuadros` explícitos o con `rejilla`, porque en la detección automática el rectángulo depende del contenido.
- La clave puede ser el golpe (`whip`, que se asigna a `whip_body`) o el nombre exacto de la hoja.
- Una lista sola equivale a `{"hand": [...]}`. Se pueden declarar varios anclajes con nombre.

### Formato antiguo de las tablas (`JEFF_TABLE`, `KAEN_TABLE`...)

Cada cuadro es `[archivo, x, y, pivote_x, pivote_y, ancho, alto, m]`. Cuidado con el orden: el pivote va **antes** del ancho y el alto. El pivote es relativo al recorte y `m` es un multiplicador de escala opcional. Ambos formatos conviven; el cargador (`regAnim`) acepta tuplas y objetos.

## Declarar el rig de un personaje (programación)

En `index.html`, `RIGSPEC`:

```js
jeff:{live:false, atlas:'rig_atlas.json', moves:{
  whip:{body:'whip_body', reach:492, parts:[...], hit:{anim:'chain_hit_fx', k:1, layer:'front'}},
  hook:{body:'hook_body', reach:588, parts:[...], hit:{...}}}}
```

- La clave de `moves` es la animación del golpe en la tabla HD (la que nombra `HDSPEC[id].atk`: `whip`, `hook`, `proj`, `cut`...).
- `body`: animación del cuerpo sin la pieza. Reemplaza a la original solo cuando cargaron todos los recursos del golpe.
- `ph`: `[[arranque], [impacto], [recuperación]]` si el cuerpo nuevo tiene otra cantidad de cuadros. Si no se indica, se usan los de la animación original (látigo: `[0,1,2] [3,4] [5,6,7]`; gancho: `[0,1,2] [3,4] [5,6,7,8]`).
- `reach`: alcance de la punta en px a 1080p desde el pivote. Debe coincidir con el golpe: `rng × escala del luchador × 2`. Látigo: 205 × 1,2 × 2 = **492**; gancho: 245 × 1,2 × 2 = **588**. La depuración avisa si no coinciden.

Piezas (`parts`):

| Campo | Tipo `chain` | Tipo `fx` |
|---|---|---|
| `layer` | `'back'` (detrás del cuerpo) o `'front'` (delante) | igual |
| `link`, `tip` | hoja del eslabón y de la punta | — |
| `anim` | — | hoja del efecto |
| `at` | anclaje de origen (`'hand'` por defecto) | `'hand'` u otro anclaje, `'feet'` o `'tip'` (punta de la cadena) |
| `off` | — | desplazamiento `[x, y]` en px a 1080p (x hacia delante) |
| `ph`, `from`, `until` | — | ventana de tiempo: fase `'su'`, `'ac'`, `'re'` o `'all'`; `from`/`until` en ticks (si `until` es negativo, cuenta desde el final de la fase) |
| `loop` | — | `true`: repite los cuadros; `false`: los reparte en la ventana |
| `lead` | ticks de salida antes del impacto (3) | — |
| `ret` | fracción de la recuperación usada para recoger la cadena (0,6) | — |
| `arc` | curvatura mientras sale o se recoge (+ hacia arriba) | — |
| `sag` | caída constante (+ hacia abajo) | — |
| `pitch` | separación entre eslabones en px (por defecto, el ancho del eslabón) | — |
| `tipK`, `k` | escala de la punta / del efecto | escala |
| `smooth` | suavizado al girar (recomendado `true`) | igual |
| `blend` | modo de mezcla del canvas, por ejemplo `'lighter'` (aditivo) | igual |
| `flash` | `false` para que no se aclare con el destello al recibir un golpe | igual |
| `rot` | — | giro fijo en radianes |

La cadena es una curva desde el anclaje hasta un punto a `reach` px del pivote. Durante el impacto llega exactamente al alcance. Los eslabones se reparten a distancia fija y se giran según la curva; el último se recorta si no cabe entero. El brillo de los eslabones y de la punta va rotando cuadro a cuadro (cada eslabón con un desfase).

`hit`: efecto en el punto de contacto cuando el golpe conecta (impacto o bloqueo). Su duración es de 3 ticks por cuadro, salvo que se indique `dur`.

### Dónde se dibujan las piezas

`drawBody()` dibuja: capa `back` → cuerpo → capa `front`. Se usa en:

- el combate normal, incluido el destello blanco al recibir un golpe;
- las estelas de dash y de súper desplazamiento;
- la cinemática de súper.

Los efectos de impacto se dibujan en dos pasadas: `back` antes de los luchadores y `front` después de los proyectiles.

### Reutilizar con otros luchadores

1. Prepara las hojas y los anclajes de ese luchador y ejecuta `tools/rig_atlas.py` sobre su carpeta (`sprites/kaen`, etc.).
2. Añade una entrada en `RIGSPEC` con sus golpes. Una pieza `fx` sin `body` funciona sobre la animación original: basta con declarar el anclaje en `rig_atlas.json` con el mismo nombre de animación.

## Límites actuales

- Las asistencias (`hdAssist`) todavía no dibujan piezas del rig.
- Las piezas `chain` necesitan un ataque en curso. En súpers sin ataque (cinemática, ráfaga) solo funcionan piezas `fx`, sincronizadas con el número de cuadro.
- Los efectos antiguos de cada luchador (`shield_fx`, `anti_air_cut_fx`, `laser_fx`, etc.) siguen programados aparte. Se pueden pasar a `RIGSPEC` uno por uno.
- Las cajas de golpe son rectángulos definidos por números (`rng`). El arte se ajusta a ellos, no al revés.
