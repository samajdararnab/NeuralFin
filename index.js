const express = require("express");
const app = express();
const rateLimitStore = new Map();

const limits = {
  free: 5,
  premium: 100,
};

function stockApiRateLimiter(req, res, next) {
  const userId = req.query.id;
  const plan = req.query.plan || "free";

  const limit = limits[plan];

  const now = Date.now();
  const windowTime = 60 * 1000;

  if (!rateLimitStore.has(userId)) {
    rateLimitStore.set(userId, []);
  }

  const timestamps = rateLimitStore.get(userId);

  // remove requests older than 1 minute
  const validRequests = timestamps.filter((ts) => now - ts < windowTime);
  if (validRequests.length >= limit) {
    return res.status(429).json({
      error: "Rate limit exceeded",
      message: `Your ${plan} plan allows ${limit} stock price requests per minute. Please wait a moment before trying again.`,
    });
  }

  validRequests.push(now);
  rateLimitStore.set(userId, validRequests);

  next();
}

app.get("/api/stock-price", stockApiRateLimiter, async (req, res) => {
  const price = getStockPrice(req.query.symbol);
  res.json({
    symbol: req.query.symbol,
    price,
  });
});
app.listen(8000, () => {
  console.log(`Server started on port 8000`);
});

function getStockPrice(stock) {
  const value = [...stock].reduce((sum, char) => {
    return sum + (char.toLowerCase().charCodeAt(0) - 96);
  }, 0);
  return value;
}
