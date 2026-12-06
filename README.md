# MeetHub - Микросервисная система бронирования переговорных комнат

MeetHub - учебный микросервисный проект для бронирования переговорных комнат. Система покрывает полный цикл работы с бронированиями: регистрацию и аутентификацию пользователей, управление комнатами, проверку пересечений по времени, отмену броней, push-уведомления и мониторинг.

Проект построен на Spring Boot и Spring Cloud, взаимодействие между сервисами организовано через API Gateway и Eureka, асинхронные события передаются через RabbitMQ, данные хранятся в отдельных базах PostgreSQL. Клиентская часть выполнена на React и TypeScript.

## Архитектура

```
                        +------------------------------+
                        |    Frontend (React, :3000)   |
                        +--------------+---------------+
                                       |
                                       v
                        +------------------------------+
                        |    API Gateway (:8000)       |
                        +--+-----------+-----------+---+
                           |           |           |
             +-------------+           |           +--------------+
             |                         |                          |
             v                         v                          v
   +------------------+      +------------------+      +-------------------+
   |  Auth Service    |      |  Room Service    |      |  Booking Service  |
   |  :8081           |      |  :8082           |      |  :8083            |
   +--------+---------+      +--------+---------+      +---------+---------+
            |                         |                          |
            v                         v                          v
      postgres-auth            postgres-room              postgres-booking
        :5432                    :5433                       :5434
                                                                 |
                                                                 v
                                                        RabbitMQ (:5672)
                                                                 |
                                                                 v
                                                  Notification Service (:8084)
                                                                 |
                                                                 v
                                                  postgres-notification (:5435)

   Eureka Server (:8761) - регистрация и обнаружение сервисов
   Prometheus (:9090) - сбор метрик, Grafana (:3001) - визуализация
```

| Сервис | Порт | Назначение |
| --- | --- | --- |
| frontend | 3000 | Web-клиент на React, раздается через Nginx |
| api-gateway | 8000 | Единая точка входа, маршрутизация и CORS |
| eureka-server | 8761 | Service discovery |
| auth-service | 8081 | Регистрация, аутентификация, JWT, профиль пользователя |
| room-service | 8082 | Управление переговорными комнатами |
| booking-service | 8083 | Бронирования, проверка пересечений, события RabbitMQ |
| notification-service | 8084 | Push-подписки и уведомления по событиям бронирования |
| postgres-auth | 5432 | База данных `auth_db` |
| postgres-room | 5433 | База данных `room_db` |
| postgres-booking | 5434 | База данных `booking_db` |
| postgres-notification | 5435 | База данных `notification_db` |
| rabbitmq | 5672, 15672 | Брокер сообщений и management UI |
| prometheus | 9090 | Сбор метрик |
| grafana | 3001 | Дашборды и визуализация |

## Стек технологий

**Backend**

- Java 17, Maven
- Spring Boot 3.2.x
- Spring Cloud 2023.0.1: Netflix Eureka, Spring Cloud Gateway
- Spring Security, JWT (jjwt 0.12.3)
- Spring Data JPA, Hibernate
- PostgreSQL 15
- RabbitMQ (Spring AMQP)
- Springdoc OpenAPI (Swagger UI)
- Micrometer, Prometheus
- Lombok

**Frontend**

- React 18, TypeScript
- Vite 5
- Material UI 9, Emotion
- Axios, React Router
- date-fns

**Infrastructure**

- Docker, Docker Compose
- Nginx
- Prometheus, Grafana
- RabbitMQ

## Быстрый старт

Требования: Docker Desktop с Docker Compose v2, свободные порты 3000, 3001, 5432-5435, 5672, 8000, 8081-8084, 8761, 9090, 15672.

1. Скопируйте .env.example в .env. При необходимости измените значения переменных.

   ```bash
   cp .env.example .env
   ```

   Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Запустите команду: docker compose up -d --build

   ```bash
   docker compose up -d --build
   ```

3. Дождитесь здорового состояния всех сервисов (проверка через docker compose ps).

   ```bash
   docker compose ps
   ```

   Сервисы с healthcheck-ами переходят в состояние `healthy` после запуска. Первый запуск может занять несколько минут из-за сборки Maven- и npm-образов.

4. Откройте frontend: http://localhost:3000

Значения из `.env` подставляются в docker-compose. Если файл `.env` отсутствует, используются значения по умолчанию, заданные через `${VAR:-default}`.

### Получение роли администратора

Регистрация создает пользователя с ролью USER. Для доступа к админ-панели назначьте роль ADMIN:

```bash
docker exec -it meethub-postgres-auth psql -U postgres -d auth_db -c "UPDATE users SET role='ADMIN' WHERE email='user@example.com';"
```

После повторного входа пользователь получит токен с ролью ADMIN.

### Тестовые данные

При первом запуске на чистых volumes сервисы создают демонстрационные данные TechCorp.

| Логин | Email | Пароль | Роль |
| --- | --- | --- | --- |
| testuser | test@example.com | test123 | USER |
| developer | developer@example.com | test123 | USER |
| admin | admin@example.com | test123 | ADMIN |

Создаются 8 переговорных комнат: Alpha, Beta, Gamma, Delta, Epsilon, Zeta, Eta (активные) и Theta (закрыта на ремонт). Бронирования распределены на сегодня, завтра, послезавтра и следующую неделю, включая одну отмененную встречу для проверки фильтрации.

Для повторного заполнения демонстрационными данными удалите volumes:

```bash
docker compose down -v
docker compose up -d --build
```

### Генерация VAPID ключей

Для генерации VAPID ключей используйте команду:

```bash
npx web-push generate-vapid-keys
```

Публичный и приватный ключи укажите в `.env` как `VAPID_PUBLIC_KEY` и `VAPID_PRIVATE_KEY`. Значения по умолчанию предназначены для локальной разработки.

## Доступные сервисы

| Сервис | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| API Gateway | http://localhost:8000 |
| Eureka Server | http://localhost:8761 |
| Swagger UI (через Gateway) | http://localhost:8000/swagger-ui.html |
| RabbitMQ Management | http://localhost:15672 (guest/guest) |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3001 (admin/admin) |

Swagger UI через Gateway открывает документацию auth-service. Документация остальных сервисов доступна напрямую:

| Сервис | Swagger UI |
| --- | --- |
| auth-service | http://localhost:8081/swagger-ui.html |
| room-service | http://localhost:8082/swagger-ui.html |
| booking-service | http://localhost:8083/swagger-ui.html |
| notification-service | http://localhost:8084/swagger-ui.html |

## API и бизнес-логика

### Аутентификация

| Метод | Путь | Доступ | Описание |
| --- | --- | --- | --- |
| POST | /api/auth/register | Публичный | Регистрация, возвращает JWT |
| POST | /api/auth/login | Публичный | Аутентификация, возвращает JWT |
| GET | /api/auth/me | Аутентифицированный | Профиль текущего пользователя |
| GET | /api/users/{id} | Аутентифицированный | Профиль пользователя по ID |

JWT содержит subject (email), claim `role` и claim `userId`. Токен передается в заголовке `Authorization: Bearer <token>`.

### Комнаты

| Метод | Путь | Доступ | Описание |
| --- | --- | --- | --- |
| GET | /api/rooms | Публичный | Активные комнаты |
| GET | /api/rooms/{id} | Публичный | Активная комната по ID |
| GET | /api/rooms/admin/all | ADMIN | Все комнаты, включая неактивные |
| POST | /api/rooms | ADMIN | Создание комнаты |
| PUT | /api/rooms/{id} | ADMIN | Обновление комнаты |
| DELETE | /api/rooms/{id} | ADMIN | Мягкое удаление (isActive = false) |

Оборудование комнаты хранится в PostgreSQL в колонке типа `jsonb`.

### Бронирования

| Метод | Путь | Доступ | Описание |
| --- | --- | --- | --- |
| POST | /api/bookings | Аутентифицированный | Создание бронирования |
| GET | /api/bookings/my | Аутентифицированный | Брони текущего пользователя |
| GET | /api/bookings/room/{roomId}?date=YYYY-MM-DD | Аутентифицированный | Брони комнаты на дату |
| GET | /api/bookings/current-busy | Аутентифицированный | ID комнат, занятых в текущий момент |
| DELETE | /api/bookings/{id}/cancel | Владелец | Отмена своей брони |
| GET | /api/bookings/admin/all | ADMIN | Все бронирования системы |
| DELETE | /api/bookings/admin/{id}/cancel | ADMIN | Отмена любой брони |

Правила бронирования:

- Бронь должна находиться в пределах рабочего дня 09:00 - 18:00.
- Время начала должно быть раньше времени окончания.
- Минимальная длительность брони - 30 минут.
- Пересечения по времени для одной комнаты запрещены. Проверка выполняется запросом `startTime < endTimeRequested AND endTime > startTimeRequested` среди броней со статусом, отличным от CANCELLED. Смежные интервалы (окончание одной брони равно началу другой) пересечением не считаются.
- По умолчанию бронь создается со статусом CONFIRMED. Отмена переводит ее в CANCELLED.
- При создании и отмене публикуются события `booking.created` и `booking.cancelled` в exchange `booking.exchange`.

### Уведомления

| Метод | Путь | Описание |
| --- | --- | --- |
| POST | /api/notifications/subscribe | Сохранение push-подписки |
| DELETE | /api/notifications/unsubscribe?endpoint=... | Удаление подписки |
| GET | /api/notifications/vapid-public-key | Публичный VAPID ключ |

Notification Service слушает очередь `booking.events` и отправляет web push уведомления подписанным устройствам.

### Роли

| Роль | Возможности |
| --- | --- |
| USER | Просмотр комнат, создание броней, просмотр и отмена своих броней, управление push-подписками |
| ADMIN | Все возможности USER, управление комнатами, просмотр всех комнат и броней, отмена любой брони, админ-панель |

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

## Переменные окружения

| Переменная | Значение по умолчанию | Описание |
| --- | --- | --- |
| DB_USERNAME | postgres | Пользователь PostgreSQL для всех баз |
| DB_PASSWORD | postgres | Пароль PostgreSQL |
| JWT_SECRET | Base64-ключ | Секрет подписи JWT, общий для auth-service, room-service и booking-service |
| VAPID_PUBLIC_KEY | Сгенерированный ключ | Публичный VAPID ключ |
| VAPID_PRIVATE_KEY | Сгенерированный ключ | Приватный VAPID ключ |
| VAPID_SUBJECT | mailto:admin@meethub.local | Контакт для VAPID |
| RABBITMQ_USER | guest | Пользователь RabbitMQ |
| RABBITMQ_PASSWORD | guest | Пароль RabbitMQ |

## Структура проекта

```
meethub/
├── api-gateway/            Spring Cloud Gateway, маршрутизация и CORS
├── eureka-server/          Service discovery
├── auth-service/           Регистрация, логин, JWT, пользователи
├── room-service/           Управление переговорными комнатами
├── booking-service/        Бронирования и события RabbitMQ
├── notification-service/   Push-подписки и уведомления
├── frontend/               React, TypeScript, Material UI
├── monitoring/             Конфигурации Prometheus и Grafana
├── docker-compose.yml      Инфраструктура и сервисы
├── .env.example            Переменные окружения
└── README.md
```

## Локальная разработка

Backend-модули собираются и запускаются стандартными средствами Maven:

```bash
cd auth-service
mvn spring-boot:run
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Dev-сервер Vite доступен на http://localhost:5173 и обращается к API Gateway по адресу из `VITE_API_GATEWAY_URL` (`frontend/.env`, по умолчанию http://localhost:8000).

Сборка всех модулей:

```bash
mvn clean package
```

## Остановка

```bash
docker compose down
```

Для удаления данных баз и мониторинга:

```bash
docker compose down -v
```
