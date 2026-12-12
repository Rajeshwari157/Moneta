# MONETA – Personal Finance Dashboard

MONETA is a full-stack personal finance management application that helps users track income and expenses, manage financial transactions, and monitor their spending habits through an interactive dashboard.

## Features

- **User Authentication** – Secure user registration and login.
- **Interactive Dashboard** – Overview of total income, expenses, and balance.
- **Transaction Management** – Add, edit, view, and delete transactions.
- **Expense Categorization** – Organize transactions by category.
- **Transaction History** – View and manage financial records.
- **Data Visualization** – Charts to understand income and expense patterns.
- **Responsive Design** – User-friendly interface across different screen sizes.

## Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Page structure |
| CSS3 | Styling and responsive design |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | Backend framework |
| MySQL | Database management |
| JWT | User authentication |

## Screenshots

Screenshots of the application will be added here.

<!-- Add screenshots in this section after creating the screenshots folder. -->

## Project Structure

```text
MONETA/
│
├── public/              # Frontend files
├── screenshots/         # Application screenshots
├── db.js                # MySQL database connection
├── server.js            # Express server
├── schema.sql           # Database schema
├── .env.example         # Environment configuration template
├── .gitignore           # Git ignored files
├── package.json         # Project dependencies
└── README.md            # Project documentation
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to the Project Directory

```bash
cd moneta
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root directory and configure the following:

```env
PORT=3000
DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=moneta
JWT_SECRET=your_random_secret
```

Replace the example values with your own local database credentials and secret.

**Important:** Never upload your `.env` file or database credentials to GitHub.

### 5. Set Up the Database

- Open MySQL Workbench.
- Execute the `schema.sql` file.
- Ensure the database and required tables are created successfully.

### 6. Run the Application

```bash
npm start
```

Open your browser and visit:

```text
http://localhost:3000
```

## Future Enhancements

- Monthly financial reports.
- Budget planning and tracking.
- Export financial reports.
- Additional analytics and insights.

## Author

**Rajeshwari V**

Computer Science Engineering Graduate

GitHub: [Add your GitHub profile link](https://github.com/)

---

**MONETA – Making personal finance tracking simpler.**