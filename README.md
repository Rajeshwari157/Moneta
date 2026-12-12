# MONETA – Personal Finance Dashboard

Track income and expenses, see monthly summaries, category and daily spending charts, and export to CSV.

**Tech:** HTML, CSS, JavaScript · Node.js · Express · MySQL · JWT auth · bcrypt

## Run locally
1. Create the database: `mysql -u root -p < schema.sql`
2. Copy `.env.example` to `.env` and fill in your MySQL password and a JWT secret.
3. `npm install`
4. `npm start`, then open http://localhost:3000

## Features
- Register / sign in with hashed passwords and JWT tokens
- Each user sees only their own transactions
- Add, edit, delete and search transactions
- Monthly summary, previous-month comparison, category and daily charts
- CSV export, currency/date-format settings, dark mode
## Screenshots

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Transactions
![Transactions](screenshots/transactions.png)

### Analytics
![Analytics](screenshots/analytics.png)
