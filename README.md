# Campus Gate login

An animated student portal login page with a Spring Boot and MySQL backend.

![The campus at night with the sign in form](docs/screenshot.png)

- The sky changes with the time of day, and the tower clock shows the real time.
- Windows light up as you fill in the form.
- The gate opens when you sign in and rattles when the details are wrong.
- Windows, lanterns, trees, and the sun or moon can be clicked.

## Run everything with Docker

You need Docker with Compose.

```bash
git clone https://github.com/MuzanHex/campus-gate-login.git
cd campus-gate-login
cp .env.example .env      # then choose your own password in .env
docker compose up --build
```

Open <http://localhost:8080>. If that port is busy, change `APP_PORT` in `.env`.

Stop it with `docker compose down`. Accounts are kept in a Docker volume; `docker compose down -v` deletes them.

## Try only the design

Open `index.html` in a browser and sign in with `admin` / `1234`. No server needed.

## Files

| Path | What it is |
|---|---|
| `index.html`, `style.css`, `campus.js`, `script.js` | Demo page |
| `api-index.html` | The same page connected to the API, in one file |
| `backend/` | Spring Boot API, which serves its own copy of `api-index.html` |
| `compose.yaml` | Runs the API and MySQL together |

After changing `api-index.html`, copy it to `backend/src/main/resources/static/index.html`.

## API

| Request | Purpose |
|---|---|
| `POST /api/students/signup` | Create an account |
| `POST /api/students/signin` | Sign in |
| `GET /api/students/all` | List students |

## Before real use

This is a learning project. Passwords are stored as plain text and `/api/students/all` returns them without a login, so run it only on your own computer and don't use a real password.
