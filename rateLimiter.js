const chatRateLimit = Number.parseInt(process.env.CHAT_RATE_LIMIT || "10", 10);
const rateBuckets = new Map();
const chatRateWindowMs = Number.parseInt(process.env.CHAT_RATE_WINDOW_MS || "60000", 10);

setInterval(() => {
    const now = Date.now();
    for (const [key,bucket] of rateBuckets) {
         if (now >= bucket.resetAt) rateBuckets.delete(key);
    }
},chatRateWindowMs).unref()

function chatLimiter(req, res, next) {
    const now = Date.now();
    const clientKey = req.user.id;
    const bucket = rateBuckets.get(clientKey);

    if (!bucket || now >= bucket.resetAt) {
        rateBuckets.set(clientKey, { count: 1, resetAt: now + chatRateWindowMs });
        return next();
    }

    if (bucket.count >= chatRateLimit) {
        const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
        res.set("Retry-After", String(retryAfterSeconds));
        return res.status(429).json({ error: "Too many requests. Please try again later." });
    }

    bucket.count += 1;
    next();
}

module.exports = { chatLimiter }
