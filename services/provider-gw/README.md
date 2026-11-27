# provider-gw

Шлюз до API постачальників. Зараз постачальник один — «Світлоенерго» (`POST /v2/charge`).

## POST /charge

Запит від `payments`: `bill_id`, `amount_kop`, `idempotency_key` і поля клієнта (`account`, `customer_phone`, `address`, `comment`). Схема — у `src/app.ts`.

| Відповідь | Коли |
| --- | --- |
| `200 {payment_id, status}` | постачальник відповів; `status` — `succeeded` або `declined` |
| `502 {error: "provider_error"}` | постачальник відповів помилкою або не відповів за 10 с |
| `500 {error: "pool_timeout"}` | за 5 с не вдалося отримати з'єднання з пулу Postgres |

Платіж зберігається в таблиці `payments` БД `provider_gw`: рахунок, сума, статус, idempotency key. Полів клієнта в БД немає.

## Подія `charge`

Один запис на запит; пишеться, коли відповідь уже сформовано.

| Поле | Значення |
| --- | --- |
| `outcome` | `ok`, `provider_error`, `pool_timeout` або `error` (інша помилка) |
| `provider` | `svitloenerho` |
| `pool_wait_ms` | скільки запит чекав на з'єднання з пулу, сума за всі звернення до БД |
| `provider_ms` | час відповіді постачальника; `null`, якщо до виклику не дійшло |
| `payment_id` | `p_<id>`; `null`, якщо платіж не створено |
| `account`, `customer_phone`, `address`, `comment` | поля клієнта з запиту |
