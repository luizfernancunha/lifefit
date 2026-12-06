# Imagem do Life Fit para o Railway: um só serviço, com o Spring servindo a API e o front em React.

# 1) Front: gera frontend/dist
FROM node:24-alpine AS front
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2) Backend: o build do front entra em static/ dentro do jar
FROM maven:3.9-eclipse-temurin-21 AS back
WORKDIR /app
COPY pom.xml ./
RUN mvn -q -B dependency:go-offline
COPY src ./src
COPY --from=front /app/frontend/dist ./src/main/resources/static
# O único teste (contextLoads) precisa de banco; ele não roda no build.
RUN mvn -q -B -DskipTests package

# 3) Execução
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=back /app/target/*.jar app.jar
# Fotos de perfil: montar um volume do Railway em /data.
ENV LIFEFIT_UPLOADS=/data/uploads
# Fuso do Brasil: o servidor grava as horas (treino concluído, diário, mensagens) no fuso dele. Em UTC, um treino
# concluído depois das 21h contaria como do dia seguinte. O -Duser.timezone garante o fuso no Java mesmo sem tzdata.
ENV TZ=America/Sao_Paulo
EXPOSE 8080
CMD ["java", "-XX:MaxRAMPercentage=75", "-Duser.timezone=America/Sao_Paulo", "-jar", "app.jar"]
