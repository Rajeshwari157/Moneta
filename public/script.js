
// ============================================
// MONETA - PERSONAL FINANCE DASHBOARD
// ============================================


// 1. GET HTML ELEMENTS

const loginScreen = document.getElementById("login-screen");
const signupScreen = document.getElementById("signup-screen");
const dashboardScreen = document.getElementById("dashboard-screen");

const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");

const transactionForm = document.getElementById("transaction-form");

const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const monthFilter = document.getElementById("month-filter");
const searchInput = document.getElementById("search");

const transactionList = document.getElementById("transaction-list");


// 2. APPLICATION DATA

let transactions = [];
let editingId = null;


let currency = localStorage.getItem("moneta-currency") || "INR";
let dateFormat = localStorage.getItem("moneta-date-format") || "full";

const chartColours = ["#0EA371", "#2F6FED", "#F59E0B", "#8B5CF6", "#EF4444",
    "#06B6D4", "#EC4899", "#84CC16", "#F97316", "#64748B"];

// One bright colour per category, used in charts and the table
const CATEGORY_COLOURS = {
    Food: "#F97316", Travel: "#06B6D4", Shopping: "#EC4899", Bills: "#2F6FED",
    Education: "#8B5CF6", Health: "#EF4444", Entertainment: "#F59E0B",
    Salary: "#0EA371", Freelance: "#14B8A6", Savings: "#EAB308", Other: "#64748B"
};

function categoryColour(category) {
    if (CATEGORY_COLOURS[category]) return CATEGORY_COLOURS[category];
    let hash = 0;
    for (let i = 0; i < category.length; i++) hash = (hash * 31 + category.charCodeAt(i)) | 0;
    return chartColours[Math.abs(hash) % chartColours.length];
}


// 3. DATE HELPERS

function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
    if (!dateString) return "";

    const date = new Date(dateString + "T00:00:00");

    if (Number.isNaN(date.getTime())) return dateString;

    if (dateFormat === "short") {
        return new Intl.DateTimeFormat("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }).format(date);
    }

    if (dateFormat === "numeric") {
        return new Intl.DateTimeFormat("en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        }).format(date);
    }

    return new Intl.DateTimeFormat("en-IN", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
    }).format(date);
}

function updateDatePreview() {
    const preview = document.getElementById("date-day-display");

    if (preview) {
        preview.textContent = dateInput.value
            ? formatDate(dateInput.value)
            : "";
    }
}


// 4. CURRENCY FORMAT

function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: currency,
        maximumFractionDigits: 2
    }).format(amount);
}


// 5. API HELPERS (talks to the Express backend)

let authToken = localStorage.getItem("moneta-token");

async function api(path, options = {}) {
    const response = await fetch(path, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(authToken ? { Authorization: "Bearer " + authToken } : {})
        },
        body: options.body ? JSON.stringify(options.body) : undefined
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 && authToken) {
        logout();
    }

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

async function loadTransactions() {
    try {
        const rows = await api("/api/transactions");
        transactions = rows.map(function(row) {
            return {
                id: row.id,
                description: row.description || "",
                amount: Number(row.amount),
                type: row.type,
                category: row.category,
                date: String(row.transaction_date).slice(0, 10)
            };
        });
    } catch (error) {
        console.error("Could not load transactions:", error);
        transactions = [];
    }
}

// 6. MONTH HELPERS

function getSelectedMonthKey() {
    return monthFilter.value || getToday().slice(0, 7);
}

function getSelectedMonthTransactions() {
    const selectedMonth = getSelectedMonthKey();

    return transactions.filter(function(transaction) {
        return transaction.date.startsWith(selectedMonth);
    });
}

function getPreviousMonth() {
    const [year, month] = getSelectedMonthKey().split("-").map(Number);
    const date = new Date(year, month - 2, 1);

    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}


// 7. ADD OR UPDATE TRANSACTION

transactionForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const amount = Number(amountInput.value);

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid amount.");
        return;
    }

    const transactionData = {
        description: "",
        amount: amount,
        type: typeInput.value,
        category: categoryInput.value,
        transaction_date: dateInput.value
    };

    if (!transactionData.transaction_date) {
        alert("Please select a transaction date.");
        return;
    }
        // Warn if this month's spending and savings will cross income
    if (transactionData.type !== "income") {
        const monthKey = transactionData.transaction_date.slice(0, 7);
        let income = 0;
        let used = amount;

        transactions.forEach(function(t) {
            if (!t.date.startsWith(monthKey) || t.id === editingId) return;
            if (t.type === "income") income += t.amount;
            else used += t.amount;
        });

        if (used > income) {
            const proceed = confirm(
                "Your expenses and savings will be " +
                formatCurrency(used - income) +
                " more than your income this month. Save anyway?"
            );
            if (!proceed) return;
        }
    }

    try {
        if (editingId) {
            await api("/api/transactions/" + editingId, { method: "PUT", body: transactionData });
        } else {
            await api("/api/transactions", { method: "POST", body: transactionData });
        }
    } catch (error) {
        alert(error.message);
        return;
    }

    await loadTransactions();
    resetForm();
    updateDashboard();
});


// 8. RESET FORM

function resetForm() {
    transactionForm.reset();

    editingId = null;

    document.getElementById("form-heading").textContent = "Add transaction";
    document.getElementById("submit-button").textContent = "Add transaction";
    document.getElementById("cancel-edit").hidden = true;

    dateInput.value = getToday();
    updateDatePreview();
}

document.getElementById("cancel-edit").addEventListener("click", resetForm);

dateInput.addEventListener("change", updateDatePreview);


// 9. UPDATE DASHBOARD

function updateDashboard() {
    const selectedTransactions = getSelectedMonthTransactions();

    let income = 0;
    let expenses = 0;
    let saved = 0;

    selectedTransactions.forEach(function(transaction) {
        const amount = Number(transaction.amount);
        if (transaction.type === "income") income += amount;
        else if (transaction.type === "savings") saved += amount;
        else expenses += amount;
    });

    const balance = income - expenses - saved;
    const surplus = saved;

    document.getElementById("balance").textContent =
        formatCurrency(balance);

    document.getElementById("income").textContent =
        formatCurrency(income);

    document.getElementById("expense").textContent =
        formatCurrency(expenses);

    document.getElementById("savings").textContent =
        formatCurrency(surplus);

    const savingsRate = income > 0
        ? ((saved / income) * 100).toFixed(1)
        : 0;

    document.getElementById("savings-rate").textContent =
        `${savingsRate}% of this month's income saved`;

    const [year, month] = getSelectedMonthKey().split("-").map(Number);

    document.getElementById("month-heading").textContent =
        new Intl.DateTimeFormat("en-IN", {
            month: "long",
            year: "numeric"
        }).format(new Date(year, month - 1, 1));

    updateComparison();
    displayTransactions();
    updateCategoryChart();
    updateDailyChart();
    updateFlowChart();
}


// 10. MONTHLY COMPARISON

function updateComparison() {
    const previousMonth = getPreviousMonth();

    let previousExpenses = 0;
    let currentExpenses = 0;

    transactions.forEach(function(transaction) {
        if (transaction.type !== "expense") return;

        if (transaction.date.startsWith(previousMonth)) {
            previousExpenses += Number(transaction.amount);
        }

        if (transaction.date.startsWith(getSelectedMonthKey())) {
    currentExpenses += Number(transaction.amount);
}
    });

    const text = document.getElementById("comparison-text");
    const value = document.getElementById("comparison-value");

    if (previousExpenses === 0) {
        text.textContent = "No previous-month expense records available.";
        value.textContent = "--";
        return;
    }

    const difference = currentExpenses - previousExpenses;
    const percentage = Math.abs(difference / previousExpenses * 100);

    if (difference > 0) {
        text.textContent =
            `${formatCurrency(difference)} more spending than last month.`;
        value.textContent = `+${percentage.toFixed(1)}%`;
        value.style.color = "var(--red)";
    } else if (difference < 0) {
        text.textContent =
            `${formatCurrency(Math.abs(difference))} less spending than last month.`;
        value.textContent = `-${percentage.toFixed(1)}%`;
        value.style.color = "var(--green)";
    } else {
        text.textContent = "Spending is unchanged from last month.";
        value.textContent = "0%";
        value.style.color = "var(--muted)";
    }
}


// 11. DISPLAY TRANSACTIONS

function displayTransactions() {
    const selectedTransactions = getSelectedMonthTransactions();

    const searchText = searchInput.value.trim().toLowerCase();

    const filteredTransactions = selectedTransactions
        .filter(function(transaction) {
            return (transaction.category + " " + transaction.description + " " +
                transaction.amount).toLowerCase().includes(searchText);
        })
        .sort(function(a, b) {
            return b.date.localeCompare(a.date);
        });

    transactionList.innerHTML = "";

    if (filteredTransactions.length === 0) {
        transactionList.innerHTML = `
            <tr>
                <td colspan="5" class="empty-cell">
                    No transactions found for this month.
                </td>
            </tr>
        `;
    }

    filteredTransactions.forEach(function(transaction) {
        const row = document.createElement("tr");

        const categoryCell = document.createElement("td");
        const chip = document.createElement("span");
        chip.className = "category-chip";
        chip.style.setProperty("--chip", categoryColour(transaction.category));
        chip.textContent = transaction.category;
        categoryCell.appendChild(chip);
        if (transaction.description) {
            categoryCell.append(" " + transaction.description);
        }

        const dateCell = document.createElement("td");
        dateCell.textContent = formatDate(transaction.date);

        const typeCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = "type-badge type-" + transaction.type;
        badge.textContent = transaction.type[0].toUpperCase() + transaction.type.slice(1);
        typeCell.appendChild(badge);

        const amountCell = document.createElement("td");
        amountCell.textContent =
            (transaction.type === "income" ? "+ " : "- ") +
            formatCurrency(Number(transaction.amount));

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "action-button";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", function() {
            editTransaction(transaction.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "action-button delete-button";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", function() {
            deleteTransaction(transaction.id);
        });

        actionCell.append(editButton, deleteButton);

        row.append(
            categoryCell,
            dateCell,
            typeCell,
            amountCell,
            actionCell
        );

        transactionList.appendChild(row);
    });

    document.getElementById("transaction-count").textContent =
        `${filteredTransactions.length} transaction(s)`;
}


// 12. EDIT TRANSACTION

function editTransaction(id) {
    const transaction = transactions.find(function(item) {
        return item.id === id;
    });

    if (!transaction) return;

    editingId = id;

    amountInput.value = transaction.amount;
    typeInput.value = transaction.type;
    categoryInput.value = transaction.category;
    dateInput.value = transaction.date;

    document.getElementById("form-heading").textContent =
        "Edit transaction";

    document.getElementById("submit-button").textContent =
        "Save changes";

    document.getElementById("cancel-edit").hidden = false;

    updateDatePreview();

    showAppPage("dashboard");

    document.getElementById("add-transaction").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// 13. DELETE TRANSACTION

async function deleteTransaction(id) {
    const confirmed = confirm("Delete this transaction?");

    if (!confirmed) return;

    try {
        await api("/api/transactions/" + id, { method: "DELETE" });
    } catch (error) {
        alert(error.message);
        return;
    }

    await loadTransactions();
    updateDashboard();
}


// 14. MONTH FILTER

monthFilter.addEventListener("change", function() {
    if (monthFilter.value) {
        updateDashboard();
    }
});

searchInput.addEventListener("input", displayTransactions);


// 15. CATEGORY PIE CHART

function updateCategoryChart() {
    const chart = document.getElementById("category-chart");

    const expenses = getSelectedMonthTransactions().filter(function(item) {
        return item.type === "expense";
    });

    const totals = {};

    expenses.forEach(function(item) {
        totals[item.category] = (totals[item.category] || 0) +
            Number(item.amount);
    });

    const entries = Object.entries(totals).sort(function(a, b) {
        return b[1] - a[1];
    });

    const total = entries.reduce(function(sum, item) {
        return sum + item[1];
    }, 0);

    if (total === 0) {
        chart.innerHTML =
            '<div class="chart-empty">No expense data available for this month.</div>';
        return;
    }

    // Stable colour for any additional category
    function getCategoryColour(category) {
        if (CATEGORY_COLOURS[category]) {
            return CATEGORY_COLOURS[category];
        }

        let hash = 0;

        for (let i = 0; i < category.length; i++) {
            hash = (hash * 31 + category.charCodeAt(i)) | 0;
        }

        return chartColours[Math.abs(hash) % chartColours.length];
    }

    let currentAngle = 0;
    const segments = [];

    entries.forEach(function(entry) {
        const percentage = entry[1] / total * 100;
        const endAngle = currentAngle + percentage;
        const colour = getCategoryColour(entry[0]);

        segments.push(
            `${colour} ${currentAngle}% ${endAngle}%`
        );

        currentAngle = endAngle;
    });

    const pie = document.createElement("div");
    pie.className = "pie-chart";
    pie.style.background =
        `conic-gradient(${segments.join(", ")})`;

    const legend = document.createElement("div");
    legend.className = "chart-legend";

    entries.forEach(function(entry) {
        const item = document.createElement("div");
        item.className = "legend-item";

        const dot = document.createElement("span");
        dot.className = "legend-dot";
        dot.style.background = getCategoryColour(entry[0]);

        const name = document.createElement("span");
        name.className = "legend-name";
        name.textContent = entry[0];

        const value = document.createElement("span");
        value.className = "legend-value";
        value.textContent =
            `${(entry[1] / total * 100).toFixed(1)}%`;

        item.append(dot, name, value);
        legend.appendChild(item);
    });

    chart.innerHTML = "";
    chart.append(pie, legend);
}

// 16. DAILY EXPENSE LINE CHART

function updateDailyChart() {
    const chart = document.getElementById("daily-chart");
    const expenses = getSelectedMonthTransactions().filter(function(item) {
        return item.type === "expense";
    });

    if (expenses.length === 0) {
        chart.innerHTML = '<div class="chart-empty">No expenses yet this month. Add one to see your daily spending.</div>';
        return;
    }

    // date -> { category: amount }
    const days = {};
    expenses.forEach(function(item) {
        days[item.date] = days[item.date] || {};
        days[item.date][item.category] = (days[item.date][item.category] || 0) + Number(item.amount);
    });

    const dates = Object.keys(days).sort();
    const totals = dates.map(function(d) {
        return Object.values(days[d]).reduce(function(a, b) { return a + b; }, 0);
    });
    const maxValue = Math.max(...totals, 1);

    const width = 560, height = 220, left = 20, right = 20, top = 25, bottom = 35;
    const chartHeight = height - top - bottom;
    const slot = (width - left - right) / dates.length;
    const barWidth = Math.min(38, slot * 0.6);

    let bars = "";
    dates.forEach(function(date, i) {
        const x = left + i * slot + (slot - barWidth) / 2;
        let y = top + chartHeight;

        Object.entries(days[date]).forEach(function([category, amount]) {
            const h = (amount / maxValue) * chartHeight;
            y -= h;
            bars += `<rect x="${x}" y="${y}" width="${barWidth}" height="${h}" rx="4"
                fill="${categoryColour(category)}"><title>${category}: ${formatCurrency(amount)}</title></rect>`;
        });

        if (dates.length <= 12 || i % Math.ceil(dates.length / 12) === 0) {
            const label = new Date(date + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
            bars += `<text x="${x + barWidth / 2}" y="${height - 10}" text-anchor="middle" font-size="10" fill="#788692">${label}</text>`;
        }
        bars += `<text x="${x + barWidth / 2}" y="${y - 6}" text-anchor="middle" font-size="10" font-weight="600" fill="#334155">${Math.round(totals[i])}</text>`;
    });

    chart.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Daily expenses by category">
        <line x1="${left}" y1="${top + chartHeight}" x2="${width - right}" y2="${top + chartHeight}" stroke="#e5eaee"/>
        ${bars}</svg>`;
}

function updateFlowChart() {
    const chart = document.getElementById("flow-chart");
    const sums = { income: 0, expense: 0, savings: 0 };
    getSelectedMonthTransactions().forEach(function(t) {
        sums[t.type] += Number(t.amount);
    });

    const rows = [
        ["Income", sums.income, "#0E9F6E"],
        ["Expenses", sums.expense, "#E5484D"],
        ["Savings", sums.savings, "#EAB308"]
    ];
    const max = Math.max(sums.income, sums.expense, sums.savings, 1);

    chart.innerHTML = rows.map(function([label, value, colour]) {
        return `<div class="flow-row">
            <span class="flow-label">${label}</span>
            <div class="flow-track"><div class="flow-bar" style="width:${(value / max) * 100}%;background:${colour}"></div></div>
            <span class="flow-value" style="color:${colour}">${formatCurrency(value)}</span>
        </div>`;
    }).join("");
}


// 17. SIDEBAR NAVIGATION

const navLinks = document.querySelectorAll(".nav-link");

const mainWorkspace = document.getElementById("main-workspace");
const aboutPage = document.getElementById("about-page");
const settingsPage = document.getElementById("settings-page");

function showAppPage(page) {
    const isSeparatePage = page === "about" || page === "settings";

    mainWorkspace.hidden = isSeparatePage;
    aboutPage.hidden = page !== "about";
    settingsPage.hidden = page !== "settings";

    navLinks.forEach(function(link) {
        link.classList.toggle("active", link.dataset.page === page);
    });

    if (isSeparatePage) {
        document.querySelector(".main-content").scrollTo({
            top: 0,
            behavior: "smooth"
        });
    } else {
        const target = document.getElementById(page);

        if (target) {
            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    }
}

navLinks.forEach(function(link) {
    link.addEventListener("click", function(event) {
        event.preventDefault();
        showAppPage(link.dataset.page);
    });
});


// 18. AUTHENTICATION

async function showDashboard(name, email) {
    loginScreen.hidden = true;
    signupScreen.hidden = true;
    dashboardScreen.hidden = false;

    const safeName = name || "My Account";

    document.getElementById("profile-name").textContent = safeName;
    document.getElementById("profile-email").textContent = email;
    document.getElementById("profile-avatar").textContent =
        safeName.charAt(0).toUpperCase();

    document.getElementById("settings-profile-name").textContent = safeName;
    document.getElementById("settings-profile-email").textContent = email;
    document.getElementById("settings-avatar").textContent =
        safeName.charAt(0).toUpperCase();

    await loadTransactions();
    showAppPage("dashboard");
    updateDashboard();
}

function saveSession(data) {
    authToken = data.token;
    localStorage.setItem("moneta-token", data.token);
    localStorage.setItem("moneta-user", JSON.stringify(data.user));
    showDashboard(data.user.name, data.user.email);
}

document.getElementById("show-signup").addEventListener("click", function() {
    loginScreen.hidden = true;
    signupScreen.hidden = false;
});

document.getElementById("show-login").addEventListener("click", function() {
    signupScreen.hidden = true;
    loginScreen.hidden = false;
});

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    if (!email || !password) return;

    const error = document.getElementById("login-error");
    error.textContent = "";

    try {
        saveSession(await api("/api/auth/login", { method: "POST", body: { email, password } }));
    } catch (err) {
        error.textContent = err.message;
    }
});

signupForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("signup-name").value.trim();
    const email = document.getElementById("signup-email").value.trim();
    const password = document.getElementById("signup-password").value;
    const confirmPassword = document.getElementById("confirm-password").value;

    const error = document.getElementById("signup-error");

    if (password !== confirmPassword) {
        error.textContent = "Passwords do not match.";
        return;
    }

    error.textContent = "";

    try {
        saveSession(await api("/api/auth/register", { method: "POST", body: { name, email, password } }));
    } catch (err) {
        error.textContent = err.message;
    }
});

function logout() {
    authToken = null;
    transactions = [];
    localStorage.removeItem("moneta-token");
    localStorage.removeItem("moneta-user");

    dashboardScreen.hidden = true;
    signupScreen.hidden = true;
    loginScreen.hidden = false;

    loginForm.reset();
    signupForm.reset();
}

document.getElementById("logout-button").addEventListener("click", logout);
document.getElementById("settings-logout-button").addEventListener("click", logout);


// 19. SETTINGS

const currencySetting = document.getElementById("currency-setting");
const dateFormatSetting = document.getElementById("date-format-setting");
const themeSetting = document.getElementById("theme-setting");

currencySetting.value = currency;
dateFormatSetting.value = dateFormat;

function applyTheme(theme) {
    document.body.classList.toggle("dark-theme", theme === "dark");
}

const savedTheme = localStorage.getItem("moneta-theme") || "light";
themeSetting.value = savedTheme;
applyTheme(savedTheme);

currencySetting.addEventListener("change", function() {
    currency = currencySetting.value;
    localStorage.setItem("moneta-currency", currency);
    updateDashboard();
});

dateFormatSetting.addEventListener("change", function() {
    dateFormat = dateFormatSetting.value;
    localStorage.setItem("moneta-date-format", dateFormat);
    updateDashboard();
    updateDatePreview();
});

themeSetting.addEventListener("change", function() {
    const theme = themeSetting.value;
    localStorage.setItem("moneta-theme", theme);
    applyTheme(theme);
});


// 20. CSV EXPORT (current month, current search)

document.getElementById("export-csv").addEventListener("click", function() {
    const rows = getSelectedMonthTransactions();
    const lines = [["Date", "Type", "Category", "Description", "Amount"]];

    rows.forEach(function(t) {
        lines.push([t.date, t.type, t.category, t.description, t.amount]);
    });

    const csv = lines.map(function(line) {
        return line.map(function(cell) {
            return '"' + String(cell).replace(/"/g, '""') + '"';
        }).join(",");
    }).join("\n");

    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "moneta-" + getSelectedMonthKey() + ".csv";
    link.click();
});


// 21. INITIAL SETUP

monthFilter.value = getToday().slice(0, 7);
dateInput.value = getToday();

updateDatePreview();

loginScreen.hidden = false;
signupScreen.hidden = true;
dashboardScreen.hidden = true;

const savedUser = JSON.parse(localStorage.getItem("moneta-user") || "null");

if (authToken && savedUser) {
    showDashboard(savedUser.name, savedUser.email);
}
