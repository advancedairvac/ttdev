# Tech Tracker

Tech Tracker starts with a login page and a protected dashboard. Active admins, technicians, and developers share access to the dashboard and its navigation.

## Local development

1. Install packages with `npm ci`.
2. Set `DATABASE_URL` to the Tech Tracker PostgreSQL database and `AUTH_SECRET` to a unique secret of at least 32 characters.
3. For an empty Tech Tracker database, run `npx prisma db push` to create the schema.
4. Run `npx prisma generate`, then `npm run dev`.

Run `npx prisma db seed` to provision the admin, developer, and technician accounts. The seed uses the temporary password `1234` for new accounts. Run it only against the Tech Tracker test database.

For an existing Tech Tracker database with the user table and without department support, run `npx prisma db execute --file prisma/add-departments.sql` once. This adds departments and assigns the original technician roster.

For an existing database without user job titles, run `npx prisma db execute --file prisma/add-user-title.sql` once.

For an existing database without the Leave status or session versioning, run `npx prisma db execute --file prisma/add-technician-account-controls.sql` once.

For an existing database without daily technician hours, run `npx prisma db execute --file prisma/add-technician-daily-hours.sql` once.

For an existing database with daily technician hours, run `npx prisma db execute --file prisma/add-technician-hours-save-details.sql` to add save attribution, then run `npx prisma generate`.
