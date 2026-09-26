# Deployment Guide: Intelligent Audio Steganography Using Reinforcement Learning

This repository is designed for production deployment on **Railway** (3 services in 1 project) and includes a self-contained local fallback via **Docker Compose**.

---

## 1. Railway Deployment (Production Target)

Deploy all three services inside a single Railway Project:

### Step A: Provision MySQL Plugin
1. In your Railway Dashboard, click **New Project** (or open your existing project).
2. Click **Create** -> **Database** -> **Add MySQL**.
3. Once provisioned, navigate to the **Variables** tab of the MySQL plugin and note:
   - `MYSQL_URL` or `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE`

### Step B: Deploy Backend Service (Docker)
1. In the same project, click **New** -> **GitHub Repo** -> select `audio-steg-rl`.
2. Under **Service Settings**:
   - Set **Root Directory** to `/backend`.
   - Railway will automatically detect `backend/Dockerfile` and build with Maven + JRE 21.
3. Under **Variables**, add the following environment variables:
   ```env
   SPRING_PROFILES_ACTIVE=prod
   PORT=8080
   DB_URL=jdbc:mysql://${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/${{MySQL.MYSQLDATABASE}}?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
   DB_USER=${{MySQL.MYSQLUSER}}
   DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   CORS_ALLOWED_ORIGIN=https://${{Frontend.RAILWAY_PUBLIC_DOMAIN}},http://localhost:5173
   STORAGE_DIR=/app/storage
   ```
4. Under **Settings**:
   - Set **Healthcheck Path** to: `/api/v1/health`
   - Generate a private networking domain or public domain for the backend.

### Step C: Deploy Frontend Service (Docker / Static Nginx)
1. Click **New** -> **GitHub Repo** -> select `audio-steg-rl`.
2. Under **Service Settings**:
   - Set **Root Directory** to `/frontend`.
   - Railway will build `frontend/Dockerfile` (Node 22 build -> Nginx alpine).
3. Under **Variables**, specify:
   ```env
   VITE_API_URL=https://${{Backend.RAILWAY_PUBLIC_DOMAIN}}
   ```
4. Under **Settings**:
   - Click **Generate Domain** to get your public production URL (e.g., `https://audiosteg-production.up.railway.app`).
   - Add this domain to `CORS_ALLOWED_ORIGIN` in your backend variables.

---

## 2. Local Fallback Deployment (Docker Compose)

To run the complete system offline on your local machine with MySQL 8, Spring Boot 3.4, and Nginx:

```bash
cd audio-steg-rl

# 1. Create storage directory
mkdir -p storage

# 2. Build and start all 3 services
docker compose up --build
```

### Verified Local Endpoints:
- **Frontend Web UI**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:8080](http://localhost:8080)
- **Actuator Health Check**: [http://localhost:8080/api/v1/health](http://localhost:8080/api/v1/health)
- **MySQL Database**: `localhost:3306` (user: `root`, password: `rootpassword`, database: `audiosteg`)

To tear down:
```bash
docker compose down -v
```

---

## 3. Local Bare-Metal Development (Without Docker)

### Prerequisites:
- Java 21 (`brew install openjdk@21`)
- Maven 3.9+ (`brew install maven`)
- Node.js 18+ & npm (`node -v`)

### Start Backend:
```bash
cd audio-steg-rl/backend
export JAVA_HOME=/opt/homebrew/opt/openjdk@21
export PATH="$JAVA_HOME/bin:$PATH"

# Runs on in-memory H2 (test profile) or local MySQL (dev profile):
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

### Start Frontend:
```bash
cd audio-steg-rl/frontend
npm install
npm run dev
# Accessible at http://localhost:5173
```
