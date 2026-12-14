const MAX_BODY_SIZE = 10 * 1024;

function sendHtml(res, statusCode, html) {
    res.writeHead(statusCode, {
        "Content-Type": "text/html; charset=utf-8"
    });

    res.end(html);
}

function sendJson(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data, null, 2));
}

function parseQuery(url) {
    return Object.fromEntries(url.searchParams);
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        let tooLarge = false;

        req.on("data", (chunk) => {
            if (tooLarge) return;

            size += chunk.length;

            if (size > MAX_BODY_SIZE) {
                tooLarge = true;
                chunks.length = 0;

                const error = new Error("Request body is too large");
                error.statusCode = 413;

                reject(error);
                return;
            }

            chunks.push(chunk);
        });

        req.on("end", () => {
            if (tooLarge) return;

            const body = Buffer.concat(chunks).toString("utf8");

            const params = new URLSearchParams(body);

            resolve(Object.fromEntries(params));
        });

        req.on("error", reject);

        req.on("aborted", () => {
            reject(new Error("Request aborted"));
        });
    });
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

module.exports = {
    sendHtml,
    sendJson,
    parseQuery,
    readBody,
    escapeHtml
};