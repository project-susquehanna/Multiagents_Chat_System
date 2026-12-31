require("dotenv").config();

const sql = require("./db");
sql`SELECT NOW()`

    .then((result) => {

        console.log("Database connection successful:", result[0]);

    })

    .catch((error) => {

        console.error("Database connection failed:", error);

    });

const Groq = require("groq-sdk");
const express = require("express");
const path = require("path");
const { clerkMiddleware, getAuth } = require("@clerk/express");
const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});
const app = express();
const chatRouter = require("./chat");
const { chatLimiter } = require("./rateLimiter.js");

function identifyUser(req, res, next) {
    const { isAuthenticated, userId } = getAuth(req);
    if (!isAuthenticated || !userId) {
        return res.status(401).json({ error: "Please sign in first" });
    }
    req.user = { id: userId };
    next();
}

app.use(clerkMiddleware());
app.use(express.json());
app.get("/auth/config", (req, res) => {
    if (!process.env.CLERK_PUBLISHABLE_KEY) {
        return res.status(503).json({ error: "Clerk Publishable Key is not configured" });
    }
    res.json({ publishableKey: process.env.CLERK_PUBLISHABLE_KEY });
});
app.use("/chat", identifyUser, (req, res, next) => {
    if (req.method === "POST" && req.path === "/") {
        return chatLimiter(req, res, next);
    }
    next();
}, chatRouter);

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "chatdemo.html"));
});
app.get("/chatdemo.html", (req, res) => {
    res.sendFile(path.join(__dirname, "chatdemo.html"));
});
for (const file of ["style.css", "index.js", "auth.js"]) {
    app.get(`/${file}`, (req, res) => {
        res.sendFile(path.join(__dirname, file));
    });
}

const port = Number.parseInt(process.env.PORT || "3000", 10);

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
