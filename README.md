# City Service Finder

A small full-stack directory for finding and managing local service listings.
The frontend is plain HTML, CSS, and JavaScript. The REST API uses Java 17,
Spring Boot, Spring Data JPA, and MySQL.

## Requirements

- Java 17
- Maven 3.9 or later
- MySQL 8
- Python 3 (or the VS Code Live Server extension) to serve the frontend

## 1. Create a local MySQL database and user

Run the following using a MySQL administrator account. Use a unique password
for your own local database user:

```sql
CREATE DATABASE city_service_finder;
CREATE USER 'cityfinder'@'localhost' IDENTIFIED BY 'choose-a-local-password';
GRANT ALL PRIVILEGES ON city_service_finder.* TO 'cityfinder'@'localhost';
```

The application creates and updates its tables on startup. It does not insert
sample listings or users.

## 2. Configure and start the backend

In PowerShell, from the project root, set the connection values and generate a
random signing key for local development:

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/city_service_finder?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME = "cityfinder"
$env:DB_PASSWORD = "your-local-database-password"
$env:JWT_SECRET = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

Keep the generated `JWT_SECRET` private and use the same value for every
backend instance that needs to accept the same login tokens. Set these
environment variables again in any new terminal session. Do not commit real
credentials or signing keys.

Start Spring Boot:

```powershell
cd backend
mvn spring-boot:run
```

The API listens on `http://localhost:8080`. You can override the port with
`SERVER_PORT`. By default, CORS permits the local frontend origins on ports
5500 and 8081; set `CORS_ALLOWED_ORIGINS` to a comma-separated list when using
different origins.

## 3. Start the frontend

Open a second terminal at the project root and run:

```powershell
py -m http.server 5500 --directory frontend
```

If `py` is not available, use `python -m http.server 5500 --directory frontend`.
Open `http://localhost:5500`. Alternatively, open the `frontend` folder in VS
Code and use Live Server on port 5500.

## REST API

- `POST /api/auth/register` — create an account (`name`, `email`, `password`)
- `POST /api/auth/login` — authenticate and receive a bearer token
- `GET /api/services?city=...&category=...` — search public listings
- `GET /api/services/{id}` — get a public listing
- `GET /api/services/mine` — list the signed-in user's listings
- `POST /api/services` — create a listing (bearer token required)
- `PUT /api/services/{id}` — update your own listing (bearer token required)
- `DELETE /api/services/{id}` — delete your own listing (bearer token required)

Service categories are `Rental Vehicles`, `Tractors`, `Trucks`, `Welders`,
`Mechanics`, and `Other Services`. Passwords are stored as BCrypt hashes.
Login tokens are signed JWTs and are kept in the browser's session storage.

## Build

From the project root, run `mvn -f backend/pom.xml clean test` to compile the
application and run the backend tests. There are currently no automated
backend test cases in this starter project.
