# Эксплуатационная памятка

## Запуск
1. Скопировать `.env.example` в `.env` и задать `POSTGRES_PASSWORD`.
2. Выполнить `docker compose up --build -d`.

## Проверка состояния
- `docker compose ps`
- `curl http://127.0.0.1:5505/health/live`
- `curl http://127.0.0.1:5505/health/ready`
- `npm run smoke`

## Остановка
- Безопасная остановка с сохранением данных: `docker compose down`.
- Удаление данных учебной БД (только осознанно): `docker compose down -v`.

## Резервирование и восстановление
- Резервная копия: `docker compose exec -T db pg_dump -U tip_app tip_tasks > backup.sql`
- Восстановление: `docker compose exec -T db psql -U tip_app -d tip_tasks < backup.sql`

## Диагностика

| Симптом | Проверка | Безопасное действие |
| --- | --- | --- |
| `/health/ready` возвращает 503 | `docker compose ps` и `docker compose logs db` | Проверить запуск `db` и перезапустить сервис `db`. |
| Порт 5505 занят (`EADDRINUSE`) | Проверить локальные процессы на 5505 | Остановить конфликтующий процесс или изменить `API_PORT` в `.env`. |
| Ошибка запуска в production | `docker compose logs api` | Убедиться, что `ENABLE_DEBUG_RESET=false` и задан `DATABASE_URL`. |
| Зависший `ping` БД | `curl -i http://127.0.0.1:5505/health/ready` | Убедиться в возврате 503 по таймауту и проверить нагрузку на PostgreSQL. |

## Известные ограничения
- Контейнерный запуск рассчитан на одну машину без TLS-терминации, аутентификации пользователей и внешней системы сбора метрик.
