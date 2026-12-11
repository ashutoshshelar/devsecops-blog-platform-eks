const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "blog",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "blog",
});

async function init(retries = 20) {
  for (let i = 1; i <= retries; i += 1) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS posts (
          id SERIAL PRIMARY KEY,
          title VARCHAR(200) NOT NULL,
          body TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`);
      return;
    } catch (err) {
      console.log(`database not ready (attempt ${i}/${retries}): ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
  throw new Error("database never became ready");
}

module.exports = { pool, init };
