# MONETA - Personal Finance Dashboard

A full-stack app to track income and expenses, see monthly summaries and spending charts, and export data to CSV.

## Features
- Register and sign in with hashed passwords and JWT tokens
- Each user sees only their own transactions
- Add, edit, delete and search transactions
- Monthly summary and previous-month comparison
- Category and daily spending charts
- CSV export, currency and date format settings, dark mode

## Tech Stack
| Part | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express |
| Database | MySQL |
| Security | JWT, bcrypt |

## Screenshots

### Dashboard
![Dashboard](Dashboard.png)

### Transactions
![Transactions](transaction.png)

### Analytics
![Analytics](analytics.png)

## Run Locally
1. Clone: `git clone https://github.com/Rajeshwari157/Moneta.git`
2. Go to the folder: `cd Moneta`
3. Install packages: `npm install`
4. Run `schema.sql` in MySQL Workbench
5. Copy `.env.example` to `.env` and fill in your MySQL password and a JWT secret
6. Start the app: `npm start`
7. Open http://localhost:3000

## Author
**Rajeshwari V** - [GitHub](https://github.com/Rajeshwari157)
