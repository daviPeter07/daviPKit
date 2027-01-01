# Spring Boot with JPA and Flyway

Add to `<dependencies>` in `pom.xml`. The versions come from Spring Boot:

```xml
		<dependency>
			<groupId>org.springframework.boot</groupId>
			<artifactId>spring-boot-starter-data-jpa</artifactId>
		</dependency>
		<dependency>
			<groupId>org.springframework.boot</groupId>
			<artifactId>spring-boot-starter-flyway</artifactId>
		</dependency>
		<dependency>
			<groupId>org.flywaydb</groupId>
			<artifactId>flyway-database-postgresql</artifactId>
		</dependency>
		<dependency>
			<groupId>org.postgresql</groupId>
			<artifactId>postgresql</artifactId>
			<scope>runtime</scope>
		</dependency>
		<dependency>
			<groupId>org.springframework.boot</groupId>
			<artifactId>spring-boot-docker-compose</artifactId>
			<scope>runtime</scope>
			<optional>true</optional>
		</dependency>
		<dependency>
			<groupId>org.springframework.boot</groupId>
			<artifactId>spring-boot-testcontainers</artifactId>
			<scope>test</scope>
		</dependency>
		<dependency>
			<groupId>org.testcontainers</groupId>
			<artifactId>testcontainers-junit-jupiter</artifactId>
			<scope>test</scope>
		</dependency>
		<dependency>
			<groupId>org.testcontainers</groupId>
			<artifactId>testcontainers-postgresql</artifactId>
			<scope>test</scope>
		</dependency>
```

Add to `application.yaml`:

```yaml
spring:
  datasource:
    url: ${DATABASE_URL}
    username: ${DATABASE_USER}
    password: ${DATABASE_PASSWORD}
  jpa:
    open-in-view: false
    hibernate:
      ddl-auto: validate
    properties:
      hibernate.jdbc.time_zone: UTC
  docker:
    compose:
      lifecycle-management: start-only
```

- In development, Spring Boot starts `compose.yaml` and connects by itself, with no variables.
- In production, the variables are required, and `DATABASE_URL` starts with `jdbc:postgresql://`.
- `validate` only compares the classes with the tables. Flyway is the one that changes the database.

## Migration

`src/main/resources/db/migration/V1__create_products.sql`:

```sql
CREATE TABLE products (
    id UUID PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    price NUMERIC(14, 2) NOT NULL CHECK (price >= 0),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX products_name_id_idx ON products (name, id);
```

One file per change, with the next number. Flyway refuses to start if an applied file changes.

## Entity

```java
@Entity
@Table(name = "products")
class Product {

	@Id
	@UuidGenerator(style = UuidGenerator.Style.VERSION_7)
	private UUID id;

	private String name;

	private BigDecimal price;

	@CreationTimestamp
	private Instant createdAt;

	@UpdateTimestamp
	private Instant updatedAt;

	protected Product() {
	}
}
```

- `Instant` for `TIMESTAMPTZ`, `LocalDate` for `DATE`, `BigDecimal` for money.
- Every `@ManyToOne` is `LAZY`. A list that shows data of another table uses `@EntityGraph` or `join fetch`, so that it does not run one query per row.

## Tests

`src/test/java/.../TestcontainersConfiguration.java`:

```java
package com.example.api;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

	@Bean
	@ServiceConnection
	public PostgreSQLContainer postgresContainer() {
		return new PostgreSQLContainer(DockerImageName.parse("postgres:18-alpine"));
	}

}
```

Each test class that starts the app uses `@Import(TestcontainersConfiguration.class)`. With `@Transactional`, each test undoes its own data.
