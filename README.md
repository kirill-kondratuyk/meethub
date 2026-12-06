# MeetHub

Microservice platform for meeting room booking and scheduling.

## Services

| Service | Description | Port |
| --- | --- | --- |
| eureka-server | Service discovery | 8761 |
| api-gateway | Single entry point for client requests | 8080 |
| auth-service | Authentication and authorization | 8081 |
| room-service | Meeting room management | 8082 |
| booking-service | Room booking management | 8083 |
| notification-service | Email and in-app notifications | 8084 |
| frontend | Web client | 3000 |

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

## Docker

```bash
docker compose up --build
```
