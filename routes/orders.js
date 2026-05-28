const express = require('express');
const { pool } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.post('/', async (req, res) => {
  const { items, shipping_address } = req.body;
  if (!items || !items.length) return res.status(400).json({ error: 'Cart is empty.' });
  if (!shipping_address) return res.status(400).json({ error: 'Shipping address required.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let total = 0;
    const enriched = [];

    for (const item of items) {
      const { rows } = await client.query('SELECT * FROM products WHERE id = $1', [item.id]);
      const product = rows[0];
      if (!product) throw new Error(`Product not found`);
      if (product.stock < item.quantity) throw new Error(`Not enough stock for "${product.name}"`);
      total += product.price * item.quantity;
      enriched.push({ product, quantity: item.quantity });
    }

    const orderRes = await client.query(
      'INSERT INTO orders (user_id, total, status, shipping_address) VALUES ($1,$2,$3,$4) RETURNING id',
      [req.session.userId, total, 'confirmed', JSON.stringify(shipping_address)]
    );
    const orderId = orderRes.rows[0].id;

    for (const { product, quantity } of enriched) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1,$2,$3,$4)',
        [orderId, product.id, quantity, product.price]
      );
      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [quantity, product.id]);
    }

    await client.query('COMMIT');
    res.json({ success: true, orderId, total });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

router.get('/', async (req, res) => {
  const { rows: orders } = await pool.query(
    'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
    [req.session.userId]
  );
  const result = await Promise.all(orders.map(async order => {
    const { rows: items } = await pool.query(
      `SELECT oi.*, p.name, p.image FROM order_items oi
       JOIN products p ON p.id = oi.product_id WHERE oi.order_id = $1`, [order.id]
    );
    return { ...order, items, shipping_address: JSON.parse(order.shipping_address || '{}') };
  }));
  res.json(result);
});

router.get('/:id', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT * FROM orders WHERE id = $1 AND user_id = $2', [req.params.id, req.session.userId]
  );
  if (!rows.length) return res.status(404).json({ error: 'Order not found' });
  const order = rows[0];
  const { rows: items } = await pool.query(
    `SELECT oi.*, p.name, p.image FROM order_items oi
     JOIN products p ON p.id = oi.product_id WHERE oi.order_id = $1`, [order.id]
  );
  res.json({ ...order, items, shipping_address: JSON.parse(order.shipping_address || '{}') });
});

module.exports = router;
