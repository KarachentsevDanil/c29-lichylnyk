# Лічильник — сервіси оплати

`payments`, `provider-gw`, `receipts`. TypeScript (strict), Node 22, Fastify 5, Drizzle ORM, Postgres 16, Vitest, npm workspaces.

- packages/telemetry — OpenTelemetry; сервіс підключає його через `node --require @lichylnyk/telemetry/register`
- services/payments — `POST /payments/confirm` (src/routes/confirm.ts), рахунки (src/bills.ts), клієнт provider-gw (src/provider-gw-client.ts)
- services/provider-gw — `POST /charge` (src/app.ts), списання (src/charge.ts), пул Postgres (src/db.ts), платежі в БД (src/repo.ts), клієнт «Світлоенерго» (src/provider-client.ts), очікування з'єднання з пулу (src/pool-wait.ts)
- services/receipts — `GET /receipts/<payment_id>.pdf` (src/app.ts), шаблон квитанції (src/template.ts), PDF (src/pdf.ts)
- services/*/drizzle — SQL-міграції від drizzle-kit
- catalog/team-graph.json — власники сервісів і залежності
- docs/runbooks — ранбуки алертів
- handouts/ — матеріали чергування, не в git

## Команди

```bash
npm run typecheck
npx eslint .
npx vitest run
npm run build
```

## Правила

- Події з полями клієнта пиши через `events` із src/log.ts, а не через `req.log`: у stdout полів клієнта не має бути.
- Схему БД міняй у src/schema.ts і генеруй міграцію `npm run db:generate`; міграцію комітимо.
- Змінюй лише те, що потрібно для задачі.
