# Tech Tracker

Tech Tracker starts with a login page and a protected dashboard. Active admins, technicians, and developers share access to the dashboard and its navigation.

## Local development

1. Install packages with `npm ci`.
2. Set `DATABASE_URL` to the Tech Tracker PostgreSQL database and `AUTH_SECRET` to a unique secret of at least 32 characters.
3. For an empty Tech Tracker database, run `npx prisma db push` to create the user table.
4. Run `npx prisma generate`, then `npm run dev`.

Run `npx prisma db seed` to provision the admin, developer, and technician accounts. The seed uses the temporary password `1234` for new accounts. Run it only against the Tech Tracker test database.
