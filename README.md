# Chat App — NestJS + React + WebSocket

Application de chat temps réel avec authentification, 2FA, salons publics/privés, réactions et invitations.

---

## Stack

- NestJS + Prisma + PostgreSQL
- React + Tailwind CSS
- Socket.IO
- Docker / Docker Compose
- Mailhog (emails en local)

---

## Prérequis

- Docker
- Docker Compose

---

## Variables d'environnement

Fichier `back-nest-websocket/.env` :
```env
DATABASE_URL=postgresql://francis:francis@db:5432/chat
JWT_SECRET=Super_secret_websocket
JWT_EXPIRES_IN=7d
MAIL_HOST=mailhog
MAIL_PORT=1025
APP_URL=http://localhost:8000
```

---

## Lancement

```bash
docker compose up --build -d
```

### Premier lancement — initialiser la base de données

```bash
docker compose exec backend npx prisma migrate dev --name init
docker compose exec backend npx prisma db seed
```

---

## Accès

- Frontend : http://localhost:8000
- Backend : http://localhost:3005
- Swagger : http://localhost:3005/api
- Mailhog : http://localhost:8025

---

## Comptes de test (mot de passe : `Password123.`)

- admin@chat.local : ADMIN
- alice@chat.local : USER
- bob@chat.local : USER
- charlie@chat.local : USER
