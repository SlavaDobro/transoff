# AGENTS.md

Сайт «Трансофф» на SvelteKit 3 и Svelte 5 (руны), Tailwind 4, GSAP. Подробности о структуре есть в `README.md`, история работы в `PROGRESS.md`.

## Команды

- Установка: `npm install`
- Разработка: `npm run dev`. Если порт 5173 занят другим проектом, запускай `npx vite dev --port 5180 --strictPort`.
- Проверка типов и разметки: `npm run check`. Перед каждым коммитом должно быть 0 ошибок и 0 предупреждений. Автотестов в проекте нет.
- Сборка: `npm run build`, запуск собранного сервера: `node build`.
- Демо-сборка как на GitHub Pages: `BASE_PATH=/transoff DEMO=1 npm run build`.

## Ветки и выкладка

- Работа идёт в ветке `redesign`. Ветку `main` не переключай.
- Пуш в `main` сразу выкладывает демо на https://slavadobro.github.io/transoff/ (`.github/workflows/pages.yml`).
- Порядок выкладки:
  1. `git push origin redesign:main && git push origin redesign`
  2. Дождись сборки через `gh run watch` (репозиторий `SlavaDobro/transoff`, workflow `pages.yml`).
  3. Проверь живую страницу по адресу со слешем на конце.

## Боевой сервер

- Сайт на сервере заказчика запускается в Docker: `docker compose up -d --build` в папке `~/transoff`. Настройки в `~/transoff/.env` (шаблон `.env.example`): `ORIGIN`, `HTTP_PORT=80`, позже `LEAD_WEBHOOK_URL` для CRM.
- Обновление сервера: `cd ~/transoff && git pull && docker compose up -d --build`. Само по пушу сервер не обновляется.
- Код на сервер идёт только из `github.com/SlavaDobro/transoff`. Адрес сервера и доступы в репозиторий не пиши, он открытый.
- Пароль sudo сервера не вводи. Команды с `sudo` пользователь запускает сам.
- Сервер рабочий, не демо. Перед каждым обновлением резервная копия базы админки: `docker compose exec -T cmsdb pg_dump -U strapi strapi | gzip > ~/backups/cms-$(date +%F-%H%M).sql.gz`. Команды пользователю давать по шагам: копия, обновление, проверка.
- Админка Strapi лежит в `cms/` (описание в `cms/README.md`). На сервере включается `COMPOSE_PROFILES=cms` в `.env`, порт только `127.0.0.1:1337`, вход через SSH-туннель. Секреты в `cms/.env` и `cms/db.env`, в git их не клади.
- На сервере сайт берёт из Strapi (`CMS_URL=http://cms:1337` в `.env`) статьи, услуги, контакты и вакансии: `src/lib/server/` (`cms.ts` кэш и запасной вариант, `articles.ts`, `services.ts`, `contacts.ts`, `vacancies.ts`). На сервере ни одна страница не пререндерится (`prerender = __DEMO__` в корневом layout), демо собирается из файлов `src/lib/content/`. Эти файлы остаются запасной копией: новое пишем в админке, перенесённые разделы в коде не правим.
- Перенос раздела в админку: схема в `cms/src/api` или `cms/src/components`, права Public в `cms/src/public-access.ts`, подписи в `cms/src/labels.ts`, данные в `cms/seed/content.json` + `cms/scripts/import-content.js`, чтение в `src/lib/server/`. Seed выгружается из `src/lib/content` скриптом `scripts/cms-seed.ts` (команда в его шапке), руками не правится. Проверка: сайт с `CMS_URL` и без него должен отдавать все страницы байт в байт, и без `CMS_URL` так же, как до переноса (кроме имён файлов сборки).
- В enum Strapi значение не может начинаться с цифры (поэтому «Пятитонник», а не «5-тонник»).
- `npm install` для `cms/` в OneDrive падает (EPERM/ENOTEMPTY): ставь пакеты в копии вне OneDrive и переноси только `package.json` и `package-lock.json`.

## Без разрешения пользователя нельзя

- Пушить, в `main` и в `redesign`. Перед коммитом спрашивай «Выложить?», выкладывай только после «Да, выложить».
- Указывать Claude или Anthropic в коммитах и PR, менять `git config`.
- Делать `stash`, `reset` и переключать ветки.
- Скачивать файлы со сторонних сайтов, включая фото со старого transoff.ru.

## Правила кода и текстов

- Внутренние ссылки и пути к файлам из `static/` пиши только через `url()` из `src/lib/url.ts`. Сравнивай с текущей страницей через `route()`. Иначе на Pages ссылки сломаются.
- Тексты лежат в `src/lib/content/`. Факты не выдумывай. Не используй длинные тире и обороты, по которым видно ИИ.
- Закреплённые статьи на «О компании»: `about.articles.pinned` в `src/lib/content/company.ts`, обложки `static/articles/{photo}-800.webp` и `-1600.webp` (3:2).
- Фото «Корпоративной культуры»: `static/culture/{photo}-{480,640,800,960,1200}.webp` (3:2), данные в `about.culture.items`. `sizes` указывай по настоящему размеру на экране: файл больше чем вдвое крупнее места рябит.
- Если класс в компоненте совпадёт с глобальным (`.sign`, `.dock` и другие в `app.css` и компонентах), стили перебьют друг друга. Проверяй имя поиском по `src` перед тем, как его взять.
- ПК и мобильную версию меняй вместе. Проверяй на ширинах 1440, 1024, 390 и 320: без горизонтальной прокрутки, с реальной прокруткой страницы.
- Instagram на сайт не добавляй. В подвале только Telegram, VK и MAX.
