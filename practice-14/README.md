# Практическая работа № 14 — Релиз 1.0.0

- **ФИО:** Щеглов Никита
- **Группа:** ЭФБО-12-25
- **Вариант:** 3
- **Версия:** 1.0.0

## Назначение и архитектура
Production-ready HTTP API управления задачами на Node.js 24 + Express 5 с постоянным хранением в PostgreSQL 17. Включает валидацию конфигурации среды, раздельные endpoints `/health/live` и `/health/ready` (с таймаутом `ping` по варианту 3), структурированное JSON-логирование с `X-Request-Id` и маскированием секретов, идемпотентный graceful shutdown, двухэтапный `Dockerfile`, оркестрацию `compose.yaml` и CI в GitHub Actions.

## Быстрый запуск через Docker Compose
```bash
cp .env.example .env
# Указать локальный POSTGRES_PASSWORD в .env
docker compose up --build -d
docker compose ps
npm run smoke
```

## Команды проверок
```bash
npm ci
npm run quality
npm run db:prepare
npm run test:db
npm run release:files
```

## Endpoints состояния
- `GET /health/live` — liveness без обращения к БД (`200 { "status": "ok" }`).
- `GET /health/ready` — readiness с `store.ping()` и ограничением времени (`200` / `503`).
- `GET /api/health` — прикладная проверка доступности API и БД.
