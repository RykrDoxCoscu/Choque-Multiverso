#!/usr/bin/env python3
"""Genera las hojas de piezas modulares (rig) de un personaje para Choque Multiverso.

Uso:
    python3 tools/rig_atlas.py <carpeta_fuente> <carpeta_personaje> [--sin-perdida] [--calidad 90]

Ejemplo:
    python3 tools/rig_atlas.py arte/jeff_rig sprites/jeff

<carpeta_fuente> contiene los PNG entregados por arte y un archivo rig_fuente.json.
<carpeta_personaje> es la carpeta del personaje en sprites/ (por ejemplo sprites/jeff).

Resultado:
    <carpeta_personaje>/atlas/<nombre>.webp     hoja al 100 % (PC)
    <carpeta_personaje>/atlas_h/<nombre>.webp   la misma hoja al 50 % exacto (celulares)
    <carpeta_personaje>/rig_atlas.json          rectángulos, pivotes y anclajes que lee el juego
    <carpeta_fuente>/rig_vista.png              vista de control con pivotes (cian) y anclajes (magenta)

Formato completo de rig_fuente.json y de los anclajes: docs/rig.md.
Necesita Pillow con soporte WebP (pip install pillow).
"""
import argparse
import json
import os
import sys

from PIL import Image, ImageDraw

ALFA_MIN = 8          # alfa por debajo de esto cuenta como transparente al detectar cuadros
MARGEN = 4            # px transparentes entre cuadros en la hoja de salida (2 px al 50 %)
ANCHO_MAX = 4096      # ancho máximo de una hoja


def par(v):
    return v + (v & 1)


def detectar_cuadros(im, separacion):
    """Cuadros separados por columnas totalmente transparentes. Devuelve [x, y, w, h] ajustados al contenido."""
    a = im.getchannel('A').point(lambda v: 255 if v > ALFA_MIN else 0)
    w, h = im.size
    cols = [a.crop((x, 0, x + 1, h)).getbbox() is not None for x in range(w)]
    tramos, x = [], 0
    while x < w:
        if not cols[x]:
            x += 1
            continue
        x0 = x
        hueco = 0
        while x < w and (cols[x] or hueco < separacion):
            hueco = 0 if cols[x] else hueco + 1
            x += 1
        x1 = x - hueco
        caja = a.crop((x0, 0, x1, h)).getbbox()
        if caja:
            tramos.append([x0 + caja[0], caja[1], caja[2] - caja[0], caja[3] - caja[1]])
    return tramos


def cuadros_rejilla(im, g):
    """Celdas de tamaño fijo, de izquierda a derecha y de arriba abajo; se omiten las vacías. No recorta."""
    w, h, sep = g['ancho'], g['alto'], g.get('separacion', 0)
    out = []
    for y in range(0, im.height - h + 1, h + sep):
        for x in range(0, im.width - w + 1, w + sep):
            if im.getchannel('A').crop((x, y, x + w, y + h)).point(lambda v: 255 if v > ALFA_MIN else 0).getbbox():
                out.append([x, y, w, h])
    return out


def pivote_auto(im, r, regla):
    x, y, w, h = r
    if regla == 'izquierda':
        return [0, h / 2]
    if regla == 'centro':
        return [w / 2, h / 2]
    if regla == 'pies':
        a = im.getchannel('A').crop((x, y + max(0, h - 8), x + w, y + h)).point(lambda v: 255 if v > ALFA_MIN else 0)
        caja = a.getbbox()
        cx = (caja[0] + caja[2]) / 2 if caja else w / 2
        return [round(cx, 1), h]
    raise SystemExit(f'Regla de pivote desconocida: {regla} (usa pies, izquierda, centro o una lista de puntos)')


def a_cuadro(p, r, espacio):
    """Convierte un punto a coordenadas del recorte (origen arriba a la izquierda del cuadro)."""
    if p is None:
        return None
    return [p[0] - r[0], p[1] - r[1]] if espacio == 'hoja' else [p[0], p[1]]


def guardar_webp(im, ruta, sin_perdida, calidad):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    if sin_perdida:
        im.save(ruta, 'WEBP', lossless=True, method=6)
    else:
        im.save(ruta, 'WEBP', quality=calidad, method=6, alpha_quality=100)


def mitad(im):
    """Reduce al 50 % con alfa premultiplicado (sin halos oscuros en los bordes)."""
    return im.convert('RGBa').resize((im.width // 2, im.height // 2), Image.LANCZOS).convert('RGBA')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('fuente')
    ap.add_argument('personaje')
    ap.add_argument('--sin-perdida', action='store_true', help='WebP sin pérdida (archivos más grandes)')
    ap.add_argument('--calidad', type=int, default=90, help='calidad WebP con pérdida (por defecto 90)')
    ar = ap.parse_args()

    cfg = json.load(open(os.path.join(ar.fuente, 'rig_fuente.json'), encoding='utf-8'))
    hojas = cfg['hojas']
    anc = {}
    if cfg.get('anclajes'):
        anc = json.load(open(os.path.join(ar.fuente, cfg['anclajes']), encoding='utf-8'))
    esp_anc = anc.pop('espacio', 'hoja')
    if esp_anc not in ('hoja', 'cuadro'):
        raise SystemExit('"espacio" de los anclajes debe ser "hoja" o "cuadro"')

    # los anclajes pueden nombrarse por golpe (whip) o por hoja (whip_body)
    def hoja_de(k):
        if k in hojas:
            return k
        if k + '_body' in hojas:
            return k + '_body'
        return (cfg.get('alias') or {}).get(k)

    pts_por_hoja = {}
    for k, v in anc.items():
        n = hoja_de(k)
        if not n:
            print(f'Aviso: anclajes "{k}" no corresponden a ninguna hoja; se ignoran', file=sys.stderr)
            continue
        pts_por_hoja[n] = v if isinstance(v, dict) else {'hand': v}

    salida = {'generado_por': 'tools/rig_atlas.py', 'anims': {}}
    vistas = []
    for nombre, h in hojas.items():
        im = Image.open(os.path.join(ar.fuente, h['png'])).convert('RGBA')
        rects = h.get('cuadros') or (cuadros_rejilla(im, h['rejilla']) if h.get('rejilla') else detectar_cuadros(im, h.get('separacion', 2)))
        if not rects:
            raise SystemExit(f'{h["png"]}: no se encontró ningún cuadro')
        regla = h.get('pivote', 'centro')
        esp_piv = h.get('pivote_espacio', 'hoja')
        if isinstance(regla, list):
            if len(regla) != len(rects):
                raise SystemExit(f'{nombre}: {len(regla)} pivotes para {len(rects)} cuadros')
            pivs = [a_cuadro(p, r, esp_piv) for p, r in zip(regla, rects)]
        else:
            pivs = [pivote_auto(im, r, regla) for r in rects]
        pts = pts_por_hoja.get(nombre, {})
        for q, lista in pts.items():
            if len(lista) != len(rects):
                raise SystemExit(f'{nombre}: {len(lista)} anclajes "{q}" para {len(rects)} cuadros detectados. '
                                 'Revisa la separación entre cuadros o declara "cuadros" a mano.')

        # empaquetado en filas, coordenadas y tamaños pares (exactos al 50 %)
        pos, x, y, fila_h, ancho = [], 0, 0, 0, 0
        for r in rects:
            w, hh = par(r[2]), par(r[3])
            if x and x + w > ANCHO_MAX:
                x, y, fila_h = 0, par(y + fila_h + MARGEN), 0
            pos.append((x, y, w, hh))
            ancho = max(ancho, x + w)
            fila_h = max(fila_h, hh)
            x = par(x + w + MARGEN)
        hoja = Image.new('RGBA', (par(ancho), par(y + fila_h)), (0, 0, 0, 0))
        cuadros = []
        for i, (r, (px_, py_, w, hh)) in enumerate(zip(rects, pos)):
            hoja.paste(im.crop((r[0], r[1], r[0] + r[2], r[1] + r[3])), (px_, py_))
            c = {'x': px_, 'y': py_, 'w': w, 'h': hh, 'px': pivs[i][0], 'py': pivs[i][1]}
            q = {k: a_cuadro(v[i], r, esp_anc) for k, v in pts.items() if v[i] is not None}
            if q:
                c['pts'] = q
            cuadros.append(c)
        if hoja.width > ANCHO_MAX:
            raise SystemExit(f'{nombre}: un cuadro supera {ANCHO_MAX} px de ancho')

        guardar_webp(hoja, os.path.join(ar.personaje, 'atlas', nombre + '.webp'), ar.sin_perdida, ar.calidad)
        guardar_webp(mitad(hoja), os.path.join(ar.personaje, 'atlas_h', nombre + '.webp'), ar.sin_perdida, ar.calidad)
        salida['anims'][nombre] = {'s': h.get('s', 1), 'file': f'atlas/{nombre}.webp', 'f': cuadros}
        vistas.append((nombre, hoja, cuadros))
        print(f'{nombre}: {len(cuadros)} cuadros, hoja {hoja.width}x{hoja.height}'
              + (f', anclajes: {", ".join(pts)}' if pts else ''))

    with open(os.path.join(ar.personaje, 'rig_atlas.json'), 'w', encoding='utf-8') as fp:
        json.dump(salida, fp, ensure_ascii=False, indent=1)

    # vista de control
    W = max(v[1].width for v in vistas)
    H = sum(v[1].height + 24 for v in vistas)
    vista = Image.new('RGBA', (W, H), (36, 36, 52, 255))
    d = ImageDraw.Draw(vista)
    y = 0
    for nombre, hoja, cuadros in vistas:
        d.text((4, y + 4), nombre, fill=(255, 255, 255, 255))
        y += 20
        vista.alpha_composite(hoja, (0, y))
        for c in cuadros:
            d.rectangle((c['x'], y + c['y'], c['x'] + c['w'] - 1, y + c['y'] + c['h'] - 1), outline=(90, 90, 120, 255))
            px_, py_ = c['x'] + c['px'], y + c['y'] + c['py']
            d.line((px_ - 6, py_, px_ + 6, py_), fill=(61, 224, 255, 255), width=2)
            d.line((px_, py_ - 6, px_, py_ + 6), fill=(61, 224, 255, 255), width=2)
            for q in (c.get('pts') or {}).values():
                qx, qy = c['x'] + q[0], y + c['y'] + q[1]
                d.ellipse((qx - 4, qy - 4, qx + 4, qy + 4), outline=(255, 77, 255, 255), width=2)
        y += hoja.height + 4
    vista.save(os.path.join(ar.fuente, 'rig_vista.png'))
    print('Listo: rig_atlas.json, atlas/, atlas_h/ y rig_vista.png')


if __name__ == '__main__':
    main()
