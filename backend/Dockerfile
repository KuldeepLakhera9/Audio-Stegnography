# Multi-stage Dockerfile for Spring Boot 3.4.x with Java 21

# Stage 1: Build JAR with Maven
FROM maven:3.9.9-eclipse-temurin-21 AS builder
WORKDIR /workspace

# Cache Maven dependencies layer
COPY pom.xml .
RUN mvn dependency:go-offline -B || true

# Copy source and build production artifact
COPY src ./src
RUN mvn clean package -DskipTests -B

# Stage 2: Lightweight JRE 21 Runtime
FROM eclipse-temurin:21-jre-jammy
WORKDIR /app

# Run as non-privileged system user for security
RUN groupadd -r appgroup && useradd -r -g appgroup appuser
USER appuser

# Copy executable jar from builder stage
COPY --from=builder --chown=appuser:appgroup /workspace/target/*.jar app.jar

ENV PORT=8080
ENV SPRING_PROFILES_ACTIVE=prod
ENV STORAGE_DIR=/app/storage

EXPOSE 8080

HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:${PORT}/api/v1/health || exit 1

ENTRYPOINT ["java", "-XX:+UseZGC", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
