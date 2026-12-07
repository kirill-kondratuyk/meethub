# MeetHub - Микросервисная система бронирования переговорных комнат

MeetHub - учебный микросервисный проект для бронирования переговорных комнат. Система покрывает полный цикл работы с бронированиями: регистрацию и аутентификацию пользователей, управление комнатами, проверку пересечений по времени, отмену броней и push-уведомления.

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
| rabbitmq | 5672 | Брокер сообщений, используется для межсервисной коммуникации |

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
- RabbitMQ

## Быстрый старт

Требования: Docker Desktop с Docker Compose v2, свободные порты 3000, 5432-5435, 5672, 8000, 8081-8084, 8761.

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

### Получение роли администратора

Регистрация создает пользователя с ролью USER. Для доступа к админ-панели назначьте роль ADMIN:

```bash
docker exec -it meethub-postgres-auth psql -U postgres -d auth_db -c "UPDATE users SET role='ADMIN' WHERE email='user@example.com';"
```

После повторного входа пользователь получит токен с ролью ADMIN.

## Доступные сервисы

| Сервис | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| API Gateway | http://localhost:8000 |
| Eureka Server | http://localhost:8761 |
| Swagger UI (через Gateway) | http://localhost:8000/swagger-ui.html |

Swagger UI через Gateway открывает документацию auth-service. Документация остальных сервисов доступна напрямую:

| Сервис | Swagger UI |
| --- | --- |
| auth-service | http://localhost:8081/swagger-ui.html |
| room-service | http://localhost:8082/swagger-ui.html |
| booking-service | http://localhost:8083/swagger-ui.html |
| notification-service | http://localhost:8084/swagger-ui.html |

## API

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
| PUT | /api/rooms/{id} | ADMIN | Обновление комнаты, включая isActive |
| DELETE | /api/rooms/{id} | ADMIN | Мягкое удаление (isActive = false) |

Оборудование комнаты хранится в PostgreSQL в колонке типа `jsonb`. Статус активности можно менять через `PUT` с частичным телом `{ "isActive": true }`.

### Бронирования

| Метод | Путь | Доступ | Описание |
| --- | --- | --- | --- |
| POST | /api/bookings | Аутентифицированный | Создание бронирования |
| GET | /api/bookings/my | Аутентифицированный | Брони текущего пользователя |
| GET | /api/bookings/room/{roomId}?date=YYYY-MM-DD | Аутентифицированный | Брони комнаты на дату |
| GET | /api/bookings/current-busy | Публичный | ID комнат, занятых в текущий момент |
| GET | /api/bookings/today-busy-room-ids | Публичный | ID комнат с подтвержденными бронями на сегодня |
| GET | /api/bookings/{id}/export-ics | Аутентифицированный | Экспорт брони в формате iCalendar |
| DELETE | /api/bookings/{id}/cancel | Владелец | Отмена своей брони |
| GET | /api/bookings/admin/all | ADMIN | Все бронирования системы |
| DELETE | /api/bookings/admin/{id}/cancel | ADMIN | Отмена любой брони |

### Уведомления

| Метод | Путь | Описание |
| --- | --- | --- |
| POST | /api/notifications/subscribe | Сохранение push-подписки |
| DELETE | /api/notifications/unsubscribe?endpoint=... | Удаление подписки |
| GET | /api/notifications/vapid-public-key | Публичный VAPID ключ |

Notification Service слушает очередь `booking.events` и отправляет web push уведомления подписанным устройствам.

## Бизнес-логика системы

### Роли и права доступа

| Роль | Возможности |
| --- | --- |
| USER | Просмотр активных комнат и их занятости, создание собственных бронирований, просмотр своих броней, отмена своих броней, экспорт броней в календарь и управление push-подписками |
| ADMIN | Все права USER, создание, редактирование, открытие и закрытие комнат, просмотр всех бронирований системы, отмена любой брони, просмотр статистики |

Аутентификация выполняется через JWT. Токен передается в заголовке `Authorization: Bearer <token>` и содержит email пользователя, роль и идентификатор пользователя. API Gateway проверяет токен через общий секрет, сервисы применяют ролевые ограничения.

### Правила бронирования

- Рабочие часы задаются для каждой комнаты индивидуально. По умолчанию 09:00-18:00; конференц-зал Eta работает до 20:00.
- Минимальная длительность бронирования - 30 минут.
- Максимальная длительность не ограничена, но бронь должна полностью укладываться в рабочие часы комнаты.
- Запрещены пересечения с существующими бронями той же комнаты в статусе CONFIRMED. Смежные интервалы разрешены: 10:00-11:00 и 11:00-12:00 не пересекаются.
- Бронирование возможно только на будущее время.
- Пользователь может отменить только свою бронь, администратор - любую.
- Время окончания должно быть позже времени начала.

### Статусы бронирований

| Статус | Значение |
| --- | --- |
| CONFIRMED | Активная бронь, занимает слот комнаты. Устанавливается при создании |
| CANCELLED | Отмененная бронь. Soft delete: запись сохраняется в БД для истории |
| PENDING | Зарезервирован для будущего сценария подтверждения брони |

### Жизненный цикл бронирования

1. Пользователь выбирает комнату и дату.
2. Система загружает брони комнаты на дату и показывает таймлайн с занятыми слотами.
3. Пользователь выбирает свободный слот, открывается форма бронирования.
4. Выполняется валидация: время в рабочих часах комнаты, длительность не менее 30 минут, отсутствие пересечений, время в будущем.
5. При успехе создается запись в БД со статусом CONFIRMED и публикуется событие `booking.created` в RabbitMQ.
6. Notification Service получает событие и отправляет push-уведомление пользователю.
7. При отмене статус меняется на CANCELLED и публикуется событие `booking.cancelled`.

### Модель данных

| Сущность | Атрибуты |
| --- | --- |
| User | id, username, email, password (BCrypt), role (USER/ADMIN), createdAt |
| Room | id, name, capacity, location, equipment (JSONB), workingHoursStart, workingHoursEnd, isActive, createdAt |
| Booking | id, title, startTime, endTime, status, userId, roomId, notes, createdAt |
| PushSubscription | id, userId, endpoint, p256dh, auth, createdAt |

### Межсервисное взаимодействие

- Синхронное взаимодействие: REST-запросы фронтенда проходят через API Gateway к auth-service, room-service и booking-service.
- Асинхронное взаимодействие: booking-service публикует события `booking.created` и `booking.cancelled` в RabbitMQ, notification-service их потребляет и отправляет push-уведомления.
- Service Discovery: все сервисы регистрируются в Eureka Server и находят друг друга по именам. API Gateway использует Eureka для маршрутизации `lb://`.

## Диаграммы

### Use Case диаграмма

```mermaid
graph LR
    subgraph Actors["Акторы"]
        U["USER"]
        A["ADMIN"]
    end

    subgraph System["MeetHub"]
        UC1["Просмотр комнат"]
        UC2["Создание бронирования"]
        UC3["Отмена своей брони"]
        UC4["Экспорт в календарь"]
        UC5["Просмотр своих броней"]
        UC6["Управление комнатами"]
        UC7["Просмотр всех броней"]
        UC8["Отмена любой брони"]
        UC9["Просмотр статистики"]
    end

    U --> UC1
    U --> UC2
    U --> UC3
    U --> UC4
    U --> UC5
    A -.->|"включает права USER"| U
    A --> UC1
    A --> UC2
    A --> UC6
    A --> UC7
    A --> UC8
    A --> UC9
```

### Sequence диаграмма - создание бронирования

```mermaid
sequenceDiagram
    autonumber
    actor U as Пользователь
    participant FE as Frontend
    participant GW as API Gateway
    participant BS as Booking Service
    participant RS as Room Service
    participant DB as Booking DB
    participant MQ as RabbitMQ
    participant NS as Notification Service

    U->>FE: Выбор слота и отправка формы
    FE->>GW: POST /api/bookings с JWT
    GW->>BS: Маршрутизация запроса
    BS->>RS: GET /api/rooms/:id
    RS-->>BS: Рабочие часы комнаты
    BS->>BS: Проверка времени и пересечений
    BS->>DB: INSERT booking (CONFIRMED)
    DB-->>BS: Идентификатор брони
    BS->>MQ: publish booking.created
    BS-->>GW: 201 BookingResponse
    GW-->>FE: 201 Created
    FE-->>U: Snackbar об успехе
    MQ->>NS: booking.created
    NS->>NS: Поиск подписок и отправка push
```

### Sequence диаграмма - отмена бронирования

```mermaid
sequenceDiagram
    autonumber
    actor U as Пользователь
    participant FE as Frontend
    participant GW as API Gateway
    participant BS as Booking Service
    participant DB as Booking DB
    participant MQ as RabbitMQ
    participant NS as Notification Service

    U->>FE: Нажатие "Отменить"
    FE->>GW: DELETE /api/bookings/:id/cancel с JWT
    GW->>BS: Маршрутизация запроса
    BS->>DB: SELECT booking by id
    DB-->>BS: Данные брони
    alt Владелец не совпадает
        BS-->>GW: 403 Forbidden
        GW-->>FE: 403 Forbidden
        FE-->>U: Сообщение об ошибке
    else Владелец брони
        BS->>DB: UPDATE status = CANCELLED
        BS->>MQ: publish booking.cancelled
        BS-->>GW: 204 No Content
        GW-->>FE: 204 No Content
        FE-->>U: Snackbar об отмене
        MQ->>NS: booking.cancelled
        NS->>NS: Отправка push-уведомления
    end
```

### Component диаграмма - архитектура системы

```mermaid
graph TB
    subgraph Client["Клиентский слой"]
        FE["Frontend React TypeScript"]
    end

    subgraph Routing["Маршрутизация и discovery"]
        GW["API Gateway :8000"]
        EU["Eureka Server :8761"]
    end

    subgraph Services["Микросервисы"]
        AUTH["Auth Service :8081"]
        ROOM["Room Service :8082"]
        BOOK["Booking Service :8083"]
        NOTIF["Notification Service :8084"]
    end

    subgraph Data["Хранилища и брокер"]
        DBA[("auth_db")]
        DBR[("room_db")]
        DBB[("booking_db")]
        DBN[("notification_db")]
        MQ["RabbitMQ :5672"]
    end

    FE --> GW
    GW --> AUTH
    GW --> ROOM
    GW --> BOOK
    AUTH --> DBA
    ROOM --> DBR
    BOOK --> DBB
    BOOK -->|"booking.created / booking.cancelled"| MQ
    MQ --> NOTIF
    NOTIF --> DBN
    GW -.-> EU
    AUTH -.-> EU
    ROOM -.-> EU
    BOOK -.-> EU
    NOTIF -.-> EU
```

### ER-диаграмма - модель данных

```mermaid
erDiagram
    USER ||--o{ BOOKING : "создает"
    ROOM ||--o{ BOOKING : "содержит"
    USER ||--o{ PUSH_SUBSCRIPTION : "имеет"

    USER {
        bigint id PK
        string username
        string email
        string password
        string role
        datetime createdAt
    }

    ROOM {
        bigint id PK
        string name
        int capacity
        string location
        jsonb equipment
        time workingHoursStart
        time workingHoursEnd
        boolean isActive
        datetime createdAt
    }

    BOOKING {
        bigint id PK
        string title
        datetime startTime
        datetime endTime
        string status
        bigint userId FK
        bigint roomId FK
        string notes
        datetime createdAt
    }

    PUSH_SUBSCRIPTION {
        bigint id PK
        bigint userId FK
        string endpoint
        string p256dh
        string auth
        datetime createdAt
    }
```

### State диаграмма - статусы бронирования

```mermaid
stateDiagram-v2
    [*] --> CONFIRMED : создание брони
    PENDING --> CONFIRMED : подтверждение

    CONFIRMED --> CANCELLED : отмена
    CANCELLED --> [*]

    note right of CONFIRMED
        Активная бронь
        Занимает слот комнаты
    end note

    note right of CANCELLED
        Soft delete
        Запись сохраняется в БД
    end note
```

## Переменные окружения

| Переменная | Значение по умолчанию | Описание |
| --- | --- | --- |
| DB_USERNAME | postgres | Пользователь PostgreSQL для всех баз |
| DB_PASSWORD | postgres | Пароль PostgreSQL |
| JWT_SECRET | Base64-ключ | Секрет подписи JWT, общий для auth-service, room-service и booking-service |
| RABBITMQ_USER | guest | Пользователь RabbitMQ |
| RABBITMQ_PASSWORD | guest | Пароль RabbitMQ |

Ключи VAPID для push-уведомлений инициализируются автоматически при первом запуске notification-service; отдельная настройка для локального запуска не требуется.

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

Для удаления данных баз:

```bash
docker compose down -v
```
