require("dotenv").config();

const path = require("path");
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    console.error("JWT_SECRET is missing in .env");
    process.exit(1);
}

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ---------- Helpers ----------

const TYPES = ["income", "expense", "savings"];
const CATEGORIES = ["Food", "Travel", "Shopping", "Bills", "Education",
    "Health", "Entertainment", "Salary", "Freelance", "Savings", "Other"];

function validateTransaction(body) {
    const { description = "", amount, category, type, transaction_date } = body;
    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) return "Amount must be greater than 0";
    if (!TYPES.includes(type)) return "Type must be income, expense or savings";
    if (!CATEGORIES.includes(category)) return "Invalid category";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(transaction_date || "")) return "Invalid date";
    if (String(description).length > 255) return "Description is too long";
    return null;
}

// Checks the login token and puts the user id on req.userId
function requireAuth(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) return res.status(401).json({ message: "Please sign in" });

    try {
        req.userId = jwt.verify(token, JWT_SECRET).id;
        next();
    } catch {
        res.status(401).json({ message: "Session expired. Please sign in again" });
    }
}

function createToken(user) {
    return jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "7d" });
}

// ---------- Auth ----------

app.post("/api/auth/register", async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();
        const email = String(req.body.email || "").trim().toLowerCase();
        const password = String(req.body.password || "");

        if (!name || !/^\S+@\S+\.\S+$/.test(email)) {
            return res.status(400).json({ message: "Enter a valid name and email" });
        }
        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters" });
        }

        const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
        if (existing.length > 0) {
            return res.status(409).json({ message: "An account with this email already exists" });
        }

        const hash = await bcrypt.hash(password, 10);
        const [result] = await db.query(
            "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
            [name, email, hash]
        );

        const user = { id: result.insertId, name, email };
        res.status(201).json({ token: createToken(user), user });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Registration failed" });
    }
});

app.post("/api/auth/login", async (req, res) => {
    try {
        const email = String(req.body.email || "").trim().toLowerCase();
        const password = String(req.body.password || "");

        const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
        const user = rows[0];

        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({ message: "Incorrect email or password" });
        }

        res.json({
            token: createToken(user),
            user: { id: user.id, name: user.name, email: user.email }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Login failed" });
    }
});

// ---------- Transactions (only the signed-in user's data) ----------

app.get("/api/transactions", requireAuth, async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM transactions WHERE user_id = ? ORDER BY transaction_date DESC, id DESC",
            [req.userId]
        );
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to fetch transactions" });
    }
});

app.post("/api/transactions", requireAuth, async (req, res) => {
    const error = validateTransaction(req.body);
    if (error) return res.status(400).json({ message: error });

    try {
        const { description = "", amount, category, type, transaction_date } = req.body;
        const [result] = await db.query(
            `INSERT INTO transactions
             (user_id, description, amount, category, type, transaction_date)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [req.userId, description, amount, category, type, transaction_date]
        );
        res.status(201).json({ message: "Transaction added", id: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to add transaction" });
    }
});

app.put("/api/transactions/:id", requireAuth, async (req, res) => {
    const error = validateTransaction(req.body);
    if (error) return res.status(400).json({ message: error });

    try {
        const { description = "", amount, category, type, transaction_date } = req.body;
        const [result] = await db.query(
            `UPDATE transactions
             SET description = ?, amount = ?, category = ?, type = ?, transaction_date = ?
             WHERE id = ? AND user_id = ?`,
            [description, amount, category, type, transaction_date, Number(req.params.id), req.userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Transaction not found" });
        }
        res.json({ message: "Transaction updated" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to update transaction" });
    }
});

app.delete("/api/transactions/:id", requireAuth, async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM transactions WHERE id = ? AND user_id = ?",
            [Number(req.params.id), req.userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Transaction not found" });
        }
        res.json({ message: "Transaction deleted" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to delete transaction" });
    }
});

// ---------- Start ----------

app.listen(PORT, async () => {
    console.log(`MONETA running at http://localhost:${PORT}`);
    try {
        const connection = await db.getConnection();
        console.log("MySQL connected successfully!");
        connection.release();
    } catch (error) {
        console.log("MySQL connection failed:", error.message);
    }
});
