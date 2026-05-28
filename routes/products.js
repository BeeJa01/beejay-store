const express = require('express');
const { pool } = require('../db/database');

const router = express.Router();

router.get('/', async (req, res) => {
  const { category, search, sort = 'id', order = 'ASC' } = req.query;
  const allowedSort = ['id', 'price', 'name'];
  const allowedOrder = ['ASC', 'DESC'];
  const sortCol = allowedSort.includes(sort) ? sort : 'id';
  const sortDir = allowedOrder.includes(order.toUpperCase()) ? order.toUpperCase() : 'ASC';

  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  let i = 1;

  if (category && category !== 'All') { sql += ` AND category = $${i++}`; params.push(category); }
  if (search) { sql += ` AND (name ILIKE $${i} OR description ILIKE $${i})`; params.push(`%${search}%`); i++; }
  sql += ` ORDER BY ${sortCol} ${sortDir}`;

  const { rows: products } = await pool.query(sql, params);
  const { rows: cats } = await pool.query('SELECT DISTINCT category FROM products ORDER BY category');
  res.json({ products, categories: cats.map(r => r.category) });
});

router.get('/:id', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Product not found' });
  res.json(rows[0]);
});

module.exports = router;
