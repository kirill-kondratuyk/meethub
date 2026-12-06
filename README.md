# MeetHub

Microservice platform for meeting room booking and scheduling.

## Services

| Service | Description | Port |
| --- | --- | --- |
| eureka-server | Service discovery | 8761 |
| api-gateway | Single entry point for client requests | 8000 |
| auth-service | Authentication and authorization | 8081 |
| room-service | Meeting room management (PostgreSQL, jsonb equipment) | 8082 |
| booking-service | Booking management with overlap detection (RabbitMQ events) | 8083 |
| notification-service | Web push notifications (VAPID) | 8084 |
| frontend | Web client | 3000 |
| rabbitmq | Message broker | 5672, 15672 |

## Requirements

- Java 17
- Maven 3.9+
- Docker and Docker Compose

## Local run

```bash
cd eureka-server
mvn spring-boot:run
```

Eureka dashboard: http://localhost:8761

## Room Service API

| Method | Path | Access |
| --- | --- | --- |
| GET | /api/rooms | Public |
| GET | /api/rooms/{id} | Public |
| POST | /api/rooms | ADMIN |
| PUT | /api/rooms/{id} | ADMIN |
| DELETE | /api/rooms/{id} | ADMIN |

Room service stores equipment as PostgreSQL `jsonb` and uses soft delete through the `isActive` flag. The service is available on port 8082, its database on port 5433.

## Booking Service API

| Method | Path | Access |
| --- | --- | --- |
| POST | /api/bookings | Authenticated |
| GET | /api/bookings/my | Authenticated |
| DELETE | /api/bookings/{id}/cancel | Authenticated |
| GET | /api/bookings/room/{roomId}?date=YYYY-MM-DD | Authenticated |
| GET | /api/bookings/admin/all | ADMIN |

Booking service runs on port 8083 with PostgreSQL on port 5434. Bookings are limited to working hours 09:00 - 18:00, minimum duration 30 minutes, and overlapping bookings for the same room are rejected with 409. Created and cancelled bookings are published to RabbitMQ exchange `booking.exchange` with routing keys `booking.created` and `booking.cancelled`. RabbitMQ management UI is available on http://localhost:15672.

## Notification Service API

| Method | Path | Description |
| --- | --- | --- |
| POST | /api/notifications/subscribe | Save push subscription |
| DELETE | /api/notifications/unsubscribe?endpoint=... | Remove push subscription |
| GET | /api/notifications/vapid-public-key | Public VAPID key for frontend |

Notification service runs on port 8084 with PostgreSQL on port 5435. It consumes `booking.created` and `booking.cancelled` events from the `booking.events` queue and sends web push notifications to subscribed devices.

Для генерации VAPID ключей используйте команду: npx web-push generate-vapid-keys

## Frontend

The web client is built with React, TypeScript, Vite and Material UI. It uses the Slate and Blue color palette and runs on port 3000 in Docker.

```bash
cd frontend
npm install
npm run dev
```

The development server is available on http://localhost:5173. The API gateway address is configured through `VITE_API_GATEWAY_URL` in `frontend/.env` (default `http://localhost:8000`).

Production build:

```bash
cd frontend
npm run build
```

## Docker

```bash
docker compose up --build
```

## Мониторинг

Prometheus и Grafana запускаются в составе docker-compose и используют сеть `meethub-network`.

- Prometheus доступен по адресу http://localhost:9090
- Grafana доступна по адресу http://localhost:3001 (логин: admin, пароль: admin)
- Prometheus автоматически скрапит метрики со всех сервисов через /actuator/prometheus
- В Grafana уже настроен datasource Prometheus. Вы можете создавать дашборды для визуализации метрик.

Пример запроса PromQL:

```promql
rate(http_server_requests_seconds_count[5m])
```

Конфигурация находится в `monitoring/prometheus/prometheus.yml` и `monitoring/grafana`. Данные Prometheus и Grafana сохраняются в volumes `prometheus-data` и `grafana-data`.
