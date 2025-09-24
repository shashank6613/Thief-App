require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Load countries and make a case-insensitive set
const countries = JSON.parse(fs.readFileSync(path.join(__dirname, 'countries.json'), 'utf-8'));
const countrySet = new Set(countries.map(c => c.toLowerCase()));

// MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'db',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'rootpw',
  database: process.env.DB_NAME || 'appdb',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

app.get('/api/countries', (req, res) => {
  res.json(countries);
});

function validName(name) {
  if (typeof name !== 'string') return false;
  // letters, spaces, apostrophes, hyphens; 2-50 chars, no numbers
  return /^[A-Za-z][A-Za-z\s'\-]{1,49}$/.test(name.trim());
}

function normalizeCountry(c) {
  return String(c || '').trim().toLowerCase();
}

app.post('/api/submit', async (req, res) => {
  try {
    const { name, country } = req.body || {};
    if (!validName(name)) {
      return res.status(400).json({ ok: false, error: 'Invalid name. Only letters, spaces, apostrophes, and hyphens allowed.' });
    }
    const c = normalizeCountry(country);
    if (!countrySet.has(c)) {
      return res.status(400).json({ ok: false, error: 'Invalid country. Choose an existing country from the list.' });
    }

    const [result] = await pool.execute(
      'INSERT INTO users (name, country) VALUES (?, ?)',
      [name.trim(), countries.find(x => x.toLowerCase() === c)]
    );
    res.status(201).json({ ok: true, id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Server error.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
