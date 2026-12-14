const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const { calculateDeposit } = require("./lib/calculator");
const { validateDeposit } = require("./lib/validate");

const {
    saveCalculation,
    getHistory,
    clearHistory
} = require("./lib/storage");

const {
    sendHtml,
    sendJson,
    parseQuery,
    readBody,
    escapeHtml
} = require("./lib/http-utils");

const PORT = process.env.PORT || 3000;

const STUDENT_NAME = "Iskander Shaimerdinov";
const STUDENT_ID = "YOUR_STUDENT_ID";

const publicDir = path.join(__dirname, "public");

const money = (value) => Number(value).toFixed(2) + " KZT";

function page(title, content) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(title)}</title>
    <link rel="stylesheet" href="/style.css">
</head>
<body>
    <header>
        <h1>Personal Finance Tracker</h1>
        <nav>
            <a href="/">Calculator</a>
            <a href="/?history=1#history">History</a>
            <a href="/about">About</a>
        </nav>
    </header>
    <main>
        ${content}
    </main>
    <footer>
        ${escapeHtml(STUDENT_NAME)} |
        Student ID: ${escapeHtml(STUDENT_ID)}
    </footer>
</body>
</html>`;
}

function renderHistory(history) {
    if (history.length === 0) {
        return "<p>No calculations yet.</p>";
    }

    const rows = history.map(record => `
        <tr>
            <td>${escapeHtml(record.createdAt)}</td>
            <td>${money(record.input.initialAmount)}</td>
            <td>${escapeHtml(record.input.months)}</td>
            <td>${money(record.result.finalBalance)}</td>
        </tr>
    `).join("");

    return `
        <div class="table-wrapper">
            <table>
                <tr>
                    <th>Date</th>
                    <th>Initial amount</th>
                    <th>Months</th>
                    <th>Final balance</th>
                </tr>
                ${rows}
            </table>
        </div>`;
}

async function renderForm(values = {}, errors = {}, history = null) {
    const template = await fs.readFile(
        path.join(publicDir, "index.html"),
        "utf8"
    );

    const replacements = {
        initialAmount: escapeHtml(values.initialAmount ?? ""),
        monthlyTopUp: escapeHtml(values.monthlyTopUp ?? ""),
        annualRate: escapeHtml(values.annualRate ?? ""),
        months: escapeHtml(values.months ?? ""),

        monthlySelected:
            values.capitalization !== "none" ? "selected" : "",

        noneSelected:
            values.capitalization === "none" ? "selected" : "",

        errors: Object.entries(errors).map(([field, message]) => `
            <p class="error">
                ${escapeHtml(field)}: ${escapeHtml(message)}
                (Entered: ${escapeHtml(values[field] ?? "")})
            </p>
        `).join(""),

        history: history === null ? "" : `
            <section id="history">
                <h2>Last 10 calculations</h2>
                ${renderHistory(history)}
            </section>
        `
    };

    const content = template.replace(
        /\{\{(\w+)\}\}/g,
        (_, key) => replacements[key] ?? ""
    );

    return page("Deposit Calculator", content);
}

function renderResult(input, result) {
    const category = input.capitalization === "monthly"
        ? "Monthly capitalization"
        : "Without capitalization";

    const rows = result.schedule.map(item => `
        <tr>
            <td>${item.month}</td>
            <td>${money(item.contribution)}</td>
            <td>${money(item.interest)}</td>
            <td>${money(item.balance)}</td>
        </tr>
    `).join("");

    return page("Calculation Result", `
        <h2>Calculation Result</h2>

        <p class="category ${input.capitalization}">
            ${category}
        </p>

        <h3>Input information</h3>

        <p>Initial amount: ${money(input.initialAmount)}</p>
        <p>Monthly top-up: ${money(input.monthlyTopUp)}</p>
        <p>Annual interest rate: ${input.annualRate}%</p>
        <p>Period: ${input.months} months</p>

        <div class="results">
            <h3>Final balance</h3>
            <p>${money(result.finalBalance)}</p>

            <h3>Total contributed</h3>
            <p>${money(result.totalContributed)}</p>

            <h3>Interest earned</h3>
            <p>${money(result.interestEarned)}</p>
        </div>

        <h2>Monthly breakdown</h2>

        <div class="table-wrapper">
            <table>
                <tr>
                    <th>Month</th>
                    <th>Contribution</th>
                    <th>Interest</th>
                    <th>Balance</th>
                </tr>
                ${rows}
            </table>
        </div>

        <p><a href="/">Calculate again</a></p>
        <p><a href="/?history=1#history">Last 10 calculations</a></p>
    `);
}

function sendError(res, status, message, isApi) {
    if (isApi) {
        return sendJson(res, status, { error: message });
    }

    return sendHtml(res, status, page(
        "Error " + status,
        `<h2>Error ${status}</h2>
         <p>${escapeHtml(message)}</p>
         <a href="/">Back to calculator</a>`
    ));
}

const routes = new Map();

routes.set("GET /", async (req, res, url) => {
    const history = url.searchParams.get("history") === "1"
        ? await getHistory(10)
        : null;

    sendHtml(res, 200, await renderForm({}, {}, history));
});

routes.set("GET /style.css", async (req, res) => {
    const css = await fs.readFile(
        path.join(publicDir, "style.css"),
        "utf8"
    );

    res.writeHead(200, {
        "Content-Type": "text/css; charset=utf-8"
    });

    res.end(css);
});

routes.set("POST /calculate", async (req, res) => {
    const raw = await readBody(req);
    const validation = validateDeposit(raw);

    if (!validation.ok) {
        return sendHtml(
            res,
            400,
            await renderForm(raw, validation.errors)
        );
    }

    const input = validation.values;
    const result = calculateDeposit(input);

    await saveCalculation(input, result);

    sendHtml(res, 200, renderResult(input, result));
});

routes.set("GET /api/calculate", async (req, res, url) => {
    const raw = parseQuery(url);
    const validation = validateDeposit(raw);

    if (!validation.ok) {
        return sendJson(res, 400, {
            error: "ValidationError",
            details: validation.errors
        });
    }

    const input = validation.values;
    const result = calculateDeposit(input);
    const record = await saveCalculation(input, result);

    sendJson(res, 200, {
        input,
        result,
        calculatedAt: record.createdAt
    });
});

routes.set("GET /api/history", async (req, res, url) => {
    const rawLimit = url.searchParams.get("limit") ?? "20";
    const limit = Number(rawLimit);

    if (
        !/^\d+$/.test(rawLimit) ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
    ) {
        return sendJson(res, 400, {
            error: "ValidationError",
            details: {
                limit: "Limit must be an integer between 1 and 100"
            }
        });
    }

    sendJson(res, 200, await getHistory(limit));
});

routes.set("DELETE /api/history", async (req, res) => {
    await clearHistory();
    res.writeHead(204);
    res.end();
});

routes.set("GET /about", async (req, res) => {
    sendHtml(res, 200, page("About", `
        <h2>About the project</h2>
        <p>Student: ${escapeHtml(STUDENT_NAME)}</p>
        <p>Student ID: ${escapeHtml(STUDENT_ID)}</p>
        <p>Variant: 4</p>
        <p>Domain: Personal Finance Tracker</p>
        <p>Course: Web Technologies 2 (Back End)</p>
        <p>Assignment 1 — Node.js Fundamentals</p>
    `));
});

const server = http.createServer(async (req, res) => {
    const start = process.hrtime.bigint();

    res.on("finish", () => {
        const duration =
            Number(process.hrtime.bigint() - start) / 1000000;

        console.log(
            `${new Date().toISOString()} ` +
            `${req.method} ${req.url} ` +
            `${res.statusCode} ${duration.toFixed(1)}ms`
        );
    });

    let isApi = false;

    try {
        const url = new URL(req.url, "http://localhost");

        const pathname = url.pathname;
        isApi = pathname.startsWith("/api/");

        const key = `${req.method} ${pathname}`;
        const handler = routes.get(key);

        if (handler) {
            await handler(req, res, url);
            return;
        }

        const allowedMethods = [...routes.keys()]
            .filter(route => route.split(" ")[1] === pathname)
            .map(route => route.split(" ")[0]);

        if (allowedMethods.length > 0) {
            res.setHeader("Allow", allowedMethods.join(", "));

            return sendError(
                res, 405, "Method Not Allowed", isApi
            );
        }

        sendError(res, 404, "Not Found", isApi);

    } catch (error) {
        console.error(error.message);

        if (res.headersSent) {
            res.destroy();
            return;
        }

        const status = error.statusCode === 413 ? 413 : 500;

        if (status === 413) {
            res.setHeader("Connection", "close");
        }

        sendError(
            res,
            status,
            status === 413
                ? "Request body is too large"
                : "Internal Server Error",
            isApi
        );
    }
});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});