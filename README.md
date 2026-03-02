# Лічильник — сервіси оплати

«Лічильник» — застосунок, у якому люди передають показники лічильників і платять за комунальні послуги. У цьому репозиторії три сервіси оплати; `bills-api` (рахунки й показники) сюди не входить.

Навчальний репозиторій курсу (кейс C29). Компанія, постачальник «Світлоенерго» і всі дані вигадані.

## Сервіси

| Сервіс | Порт | Що робить | Команда |
| --- | --- | --- | --- |
| `payments` | 3101 | `POST /payments/confirm`: читає рахунок із БД, списує через `provider-gw`; 402 — постачальник відмовив, 503 — списання не вдалося | Платежі |
| `provider-gw` | 3102 | `POST /charge`: записує платіж у БД, викликає API «Світлоенерго», оновлює статус платежу | Інтеграції |
| `receipts` | 3103 | `GET /receipts/<payment_id>.pdf`: квитанція в PDF | Платежі |

```
клієнт ──► payments ──► provider-gw ──► «Світлоенерго» (POST /v2/charge)
              │              │
           Postgres       Postgres
           (payments)     (provider_gw)
```

Власники сервісів і залежності — у `catalog/team-graph.json`. Поля запитів описані JSON-схемами в маршрутах сервісів.

## Структура

```
packages/telemetry/    OpenTelemetry: трейси, метрики й логи через OTLP
services/<сервіс>/     src/, test/, drizzle/ (SQL-міграції), Dockerfile
catalog/               власники сервісів і залежності
```

Стек: TypeScript (strict), Node 22, Fastify 5, Drizzle ORM, Postgres 16, Vitest, npm workspaces.

## Перевірки

```bash
npm ci
npm run typecheck                      # tsc --noEmit
npx eslint .
npx vitest run                         # усі тести
npx vitest run services/provider-gw    # тести одного сервісу
```

Тестам не потрібна БД: репозиторії в них підроблені, а зовнішні сервіси замінено локальними заглушками. CI (`.github/workflows/ci.yml`) запускає ті самі три перевірки на кожен pull request.

## Запуск

Кожен сервіс працює з власною БД у Postgres. Образ застосовує міграції на старті, локально — `npm run db:migrate`.

```bash
npm ci && npm run build
cd services/provider-gw
PGDATABASE=provider_gw npm run db:migrate
PGDATABASE=provider_gw npm start       # node --require @lichylnyk/telemetry/register dist/server.js
```

Образ збирається з кореня репозиторію: `docker build -f services/<сервіс>/Dockerfile --build-arg SERVICE_VERSION=<версія> .`

Рахунки для локального запуску: `PGDATABASE=payments node services/payments/dist/seed.js` (кількість — `BILLS_COUNT`).

| Змінна | Сервіс | Що задає |
| --- | --- | --- |
| `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | усі | підключення до Postgres (стандартні змінні libpq) |
| `PORT` | усі | порт HTTP |
| `PROVIDER_GW_URL` | `payments` | адреса `provider-gw` |
| `SVITLOENERHO_URL` | `provider-gw` | адреса API «Світлоенерго» |
| `PG_POOL_MAX` | `provider-gw` | розмір пулу з'єднань з Postgres, за замовчуванням 8 |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | усі | куди слати телеметрію (OTLP/HTTP) |
| `OTEL_SERVICE_NAME`, `OTEL_RESOURCE_ATTRIBUTES` | усі | ім'я сервісу й атрибути ресурсу; в образі `OTEL_SERVICE_NAME` уже задано |
| `SERVICE_VERSION` | усі | `service.version` у телеметрії; образ отримує його з `--build-arg` |

## Телеметрія

- **Трейси:** вхідні HTTP-запити, Fastify, вихідні запити через `fetch`, Postgres (`pg`, `pg-pool`).
- **Метрики:** HTTP-сервер і клієнт, тривалість запитів до БД. Метрики пулу з'єднань не експортуються. Інтервал експорту — 10 с (`OTEL_METRIC_EXPORT_INTERVAL`).
- **Логи:** події сервісів (`payment confirmed`, `payment failed`, `charge`, `receipt rendered`). Назва події — тіло запису, поля події — атрибути запису OTLP. У stdout сервіси пишуть лише старт і помилки.

## Релізи

Кожен сервіс версіонується окремо. Тег `<сервіс>/vX.Y.Z` стоїть на коміті, з якого зібрано образ цієї версії.

## Папка `handouts/`

Матеріали чергування (алерт, чат інциденту). Вона в `.gitignore`, у git не потрапляє.
