'use strict';
// DELIBERATELY VULNERABLE DEMO APP - for scanner practice only. Never deploy it.
const express = require('express');
const _ = require('lodash');

const app = express();
app.use(express.json());

// WEAKNESS 1 Fixed: secret committed to source (fake value, for the secrets scanner)
const API_KEY = process.env.API_KEY;

// Stub "database" so the demo has no native dependencies
const db = { query: (sql, params) => ({ sql, params, rows: [] }) };

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// WEAKNESS 2 Fixed: reflected XSS (user input written straight into HTML)
app.get('/hello', (req, res) => {
  res.json({ message: 'Hello ' + String(req.query.name || 'guest') });
});

// WEAKNESS 3 Fixed: SQL injection (query built by string concatenation)
app.get('/user', (req, res) => {
  const result = db.query('SELECT * FROM users WHERE name = ?', [req.query.name]);
  res.json(result);
});

// WEAKNESS 4 Fixed: old lodash (4.17.15) - known prototype-pollution advisories
app.post('/settings', (req, res) => {
  const defaults = { theme: 'light' };
  res.json(_.merge(defaults, req.body));
});

app.listen(3000, () => console.log('listening on 3000'));
