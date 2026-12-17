# Трансофф

Единый сайт транспортной компании «Трансофф»: три направления (межгород, негабарит, город) вместо трёх отдельных сайтов. Только для юридических лиц.

Стек: SvelteKit 3, Svelte 5, Tailwind CSS 4, GSAP. Сервер на Node (`@sveltejs/adapter-node`).

## Запуск

```sh
npm install
npm run dev
```

Проверка типов: `npm run check`. Сборка: `npm run build`, затем `node build`.

## Демо на GitHub Pages

Каждый пуш в `main` собирает статичную копию сайта и выкладывает её на https://slavadobro.github.io/transoff/ (`.github/workflows/pages.yml`). Сборка идёт с `BASE_PATH=/transoff` и `DEMO=1`: все ссылки получают подпапку, форма вместо отправки заявки просит позвонить, страницы закрыты от поисковиков (`noindex`). Для боевого сервера эти переменные не задаются.

## Docker

```sh
cp .env.example .env   # заполнить переменные
docker compose up -d --build
```

Сайт поднимется на порту из `HTTP_PORT` (по умолчанию 3000, на сервере 80). Обновить сайт после изменений в репозитории: `git pull && docker compose up -d --build`. Заявки пишутся в том `leads` (`/data/leads.jsonl`) и, если заданы переменные, уходят в Telegram или на вебхук.

## Админка (Strapi)

Папка `cms/`: админка Strapi 5 с базой PostgreSQL для текстов, цен и статей. В Docker включается строкой `COMPOSE_PROFILES=cms` в `.env`, секреты создаёт `sh cms/init-env.sh`. Подробно в `cms/README.md`. Статьи, услуги, контакты и вакансии сайт на сервере берёт из админки (переменная `CMS_URL`), не чаще раза в минуту; если админка не отвечает, показывает последнюю полученную копию. Поэтому на сервере страницы собираются при запросе, а не заранее. Демо на GitHub Pages и разработка без `CMS_URL` берут всё из `src/lib/content/`. Остальные тексты пока только там.

## Переменные окружения

| Переменная | Зачем |
| --- | --- |
| `ORIGIN` | Публичный адрес сайта, например `https://transoff.ru` |
| `HTTP_PORT` | Внешний порт сайта в Docker: `80`, если сайт один на сервере, `3000`, если перед ним nginx |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Отправка заявок в Telegram |
| `LEAD_WEBHOOK_URL` | POST с JSON заявки в CRM |
| `LEADS_FILE` | Файл с копией каждой заявки |
| `CMS_URL` | Адрес админки Strapi для статей, в Docker `http://cms:1337`. Без него статьи из `articles.json` |

## Где что лежит

- `src/lib/content/` — весь контент. `divisions.ts` (направления), `services.ts` (страницы услуг), `company.ts` (контакты, цифры, отзывы, вакансии), `articles.json` (статьи). Новая услуга — новый объект в `services.ts`: страница, пункт меню и строка в sitemap появятся сами.
- `src/lib/content/site.ts` — навигация и таблица 301-редиректов со старых адресов трёх сайтов.
- `src/lib/components/HeroGlobe.svelte` — глобус на первом экране (WebGL2, `src/lib/map/globe.ts`); без WebGL2 показывается плоская карта `HeroMap.svelte`.
- `src/lib/fit.ts` — правила подбора машины по массе и габаритам груза.
- `src/routes/api/lead/+server.ts` — приём заявок.

## Служебные скрипты

- `scripts/relief/` — сборка карты первого экрана: рельеф в Blender, города, трассы. Порядок шагов в `scripts/relief/README.md`.
- `node scripts/import-articles.mjs <папка с html>` — переносит статьи из выгрузки старого сайта в `articles.json`.
