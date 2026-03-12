const express = require("express");
const app = express();
const rateLimitStore = new Map();
const { createClient } = require("redis");

const redisClient = createClient();

(async () => {
  await redisClient.connect();
})();

const limits = {
  free: 5,
  premium: 100,
};

async function rateLimiter(req, res, next) {
  const userId = req.query.id;
  const plan = req.query.plan;

  const limit = plan === "premium" ? 100 : 5;
  const key = `rate:${userId}`;

  const count = await redisClient.incr(key);
  if (count === 1) {
    await redisClient.expire(key, 60);
  }

  if (count > limit) {
    return res.status(429).json({
      error: "Rate limit exceeded",
      message: `Your ${plan} plan allows ${limit} requests per minute.`,
    });
  }

  next();
}

app.get("/api/stock-price", rateLimiter, async (req, res) => {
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
