const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const dataDir = path.join(__dirname, "../data");
const historyFile = path.join(dataDir, "history.json");

let queue = Promise.resolve();

function enqueue(operation) {
    const task = queue.then(operation);
    queue = task.catch(() => {});
    return task;
}

async function loadHistory() {
    try {
        const content = await fs.readFile(historyFile, "utf8");
        const history = JSON.parse(content);

        if (!Array.isArray(history)) {
            throw new Error("Invalid history format");
        }

        return history;
    } catch (error) {
        if (error.code === "ENOENT") {
            await fs.mkdir(dataDir, { recursive: true });
            await fs.writeFile(historyFile, "[]", "utf8");
            return [];
        }

        console.error("History read error:", error.message);
        throw error;
    }
}

async function writeHistory(history) {
    await fs.writeFile(
        historyFile,
        JSON.stringify(history, null, 2),
        "utf8"
    );
}

function saveCalculation(input, result) {
    return enqueue(async () => {
        const history = await loadHistory();

        const record = {
            id: randomUUID(),
            input,
            result,
            createdAt: new Date().toISOString()
        };

        history.push(record);

        await writeHistory(history);

        return record;
    });
}

function getHistory(limit = 20) {
    return enqueue(async () => {
        const history = await loadHistory();

        return history.reverse().slice(0, limit);
    });
}

function clearHistory() {
    return enqueue(async () => {
        await loadHistory();
        await writeHistory([]);
    });
}

module.exports = {
    saveCalculation,
    getHistory,
    clearHistory
};