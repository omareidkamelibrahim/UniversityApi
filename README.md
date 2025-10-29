University API - Next.js 14 (App Router) + Prisma (SQL Server)

Quickstart:

1. Copy .env.example to .env and set DATABASE_URL and JWT_SECRET.
2. npm install
3. npx prisma migrate dev --name init
4. npm run dev

Endpoints:
- POST /api/auth/register
- POST /api/auth/login
- GET/POST/PUT/DELETE /api/users
- GET/POST/PUT/DELETE /api/universities
- GET/POST/PUT/DELETE /api/courses
