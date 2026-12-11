const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { pool, init } = require("./db");

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.get("/healthz", (_req, res) => res.json({ status: "ok" }));

app.get("/api/posts", async (_req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, title, body, created_at FROM posts ORDER BY created_at DESC LIMIT 100"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "failed to load posts" });
  }
});

app.post("/api/posts", async (req, res) => {
  const { title, body } = req.body || {};
  if (typeof title !== "string" || typeof body !== "string" || !title.trim() || !body.trim()) {
    return res.status(400).json({ error: "title and body are required" });
  }
  if (title.length > 200) {
    return res.status(400).json({ error: "title must be 200 characters or fewer" });
  }
  try {
    // parameterised query (no string concatenation) to prevent SQL injection
    const { rows } = await pool.query(
      "INSERT INTO posts (title, body) VALUES ($1, $2) RETURNING id, title, body, created_at",
      [title.trim(), body.trim()]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "failed to create post" });
  }
});

const port = Number(process.env.PORT || 3000);

init()
  .then(() => app.listen(port, () => console.log(`blog-backend listening on ${port}`)))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
