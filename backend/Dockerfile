
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app

COPY pom.xml .
COPY src ./src

RUN mvn clean package -DskipTests

FROM eclipse-temurin:17-jre
WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

ENV SPRING_PROFILES_ACTIVE=render

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "unset SPRING_DATASOURCE_URL; exec java -Dserver.port=${PORT:-8080} -jar app.jar"]
