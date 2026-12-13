# Choque Multiverso

Juego de peleas por equipos (1 a 3 luchadores) para el navegador. Funciona en PC y celular.

## Jugar
Abre la página publicada con GitHub Pages. No hace falta iniciar sesión.

## Modo en línea
1. Un jugador pulsa **En línea → Crear sala** y pasa el código de 4 letras.
2. El otro abre el mismo enlace, pulsa **En línea**, escribe el código y pulsa **Unirse**.

La conexión es directa entre los dos jugadores (WebRTC con [PeerJS](https://peerjs.com/)).
El emparejamiento usa el servidor público gratuito de PeerJS.

## Publicar con GitHub Pages
Settings → Pages → Build and deployment → Source: *Deploy from a branch* → Branch: `main` / `(root)` → Save.

## Créditos
PeerJS © Michelle Bu y Eric Zhang, licencia MIT (ver `PEERJS-LICENSE.txt`).
