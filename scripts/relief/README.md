# Карта первого экрана: рельеф из Blender

Картинка `static/map/russia-*.webp` и подписи `src/lib/map/relief.json` собираются этими скриптами. Сайт при сборке их не запускает: результат лежит в репозитории готовым.

## Что нужно

- Node (зависимости проекта: `d3-geo`, `topojson-client`, `world-atlas`).
- Python 3 с `numpy` и `Pillow`.
- Blender 4.2+ (проверено на 5.3, Cycles; на видеокарте рендер около 40 секунд).
- Рабочая папка вне репозитория, например `C:\tmp\relief`. Дальше она называется `WORK`.

## Данные о высотах

Terrain Tiles (AWS Open Data, формат terrarium), уровень 5: x 17–31 и x 0, y 2–12, всего 176 файлов, около 10 МБ. Источники в тайлах: SRTM, GMTED, ETOPO1. Строка об этом есть в подвале сайта.

```bash
mkdir -p "$WORK/terrain"
for x in 0 $(seq 17 31); do for y in $(seq 2 12); do
  curl -sf -o "$WORK/terrain/t_${x}_${y}.png" "https://elevation-tiles-prod.s3.amazonaws.com/terrarium/5/$x/$y.png"
done; done
```

## Порядок

1. `node scripts/relief/export-geo.mjs . "$WORK/geo.json"`: проекция сайта и контуры стран.
2. `python scripts/relief/build-height.py "$WORK"`: карта высот в той же проекции (`out/height.npy`, маски).
3. `python scripts/relief/prep-blender.py "$WORK"`: сетки рельефа, изолинии, контур плиты.
4. `python scripts/relief/points.py "$WORK"`: города, МКАД и ЦКАД, трассы. Список городов здесь: что добавить на карту, добавлять сюда.
5. Blender: задать `RELIEF_WORK=$WORK` в окружении, запустить Blender, во вкладке Scripting выполнить `scene.py`, затем `overlay.py`. Сцена создаётся отдельной (`TransoffMap`), остальное в файле не трогается. Рендер сцены сохранить в `$WORK/render/russia.png` (F12, затем Image → Save As, PNG RGBA).
6. `python scripts/relief/finish.py "$WORK" .`: обрезка, три размера webp и `relief.json`.

Какие города подписаны и с какой стороны от точки, задаётся в `src/lib/components/HeroMap.svelte` (`LABELS`, `SIDE` и узкие варианты для телефона).
