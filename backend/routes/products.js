const express = require('express');
const { nanoid } = require('nanoid');
const pool = require('../db/pool');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// GET all products
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products ORDER BY id');
    res.json(result.rows);
  } catch (error) {
    console.error('GET /products error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET single product
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Product not found' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error('GET /products/:id error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST create product
router.post('/', authenticate, authorize('seller', 'admin'), async (req, res) => {
  const { name, category, description, price, stock, rating } = req.body;
  if (!name || !category || !description || price === undefined || stock === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const id = nanoid(6);
    const result = await pool.query(
      `INSERT INTO products (id, name, category, description, price, stock, rating)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [id, name.trim(), category.trim(), description.trim(), Number(price), Number(stock), rating ? Number(rating) : 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('POST /products error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH update product
router.patch('/:id', authenticate, authorize('seller', 'admin'), async (req, res) => {
  const productId = req.params.id;
  const { name, category, description, price, stock, rating } = req.body;
  try {
    const fields = [];
    const values = [];
    let idx = 1;
    if (name !== undefined) { fields.push(`name = $${idx++}`); values.push(name.trim()); }
    if (category !== undefined) { fields.push(`category = $${idx++}`); values.push(category.trim()); }
    if (description !== undefined) { fields.push(`description = $${idx++}`); values.push(description.trim()); }
    if (price !== undefined) { fields.push(`price = $${idx++}`); values.push(Number(price)); }
    if (stock !== undefined) { fields.push(`stock = $${idx++}`); values.push(Number(stock)); }
    if (rating !== undefined) { fields.push(`rating = $${idx++}`); values.push(Number(rating)); }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    fields.push('updated_at = NOW()');
    values.push(productId);
    const query = `UPDATE products SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`;
    const result = await pool.query(query, values);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Product not found' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error('PATCH /products/:id error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE product
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Product not found' });
    res.status(204).send();
  } catch (error) {
    console.error('DELETE /products/:id error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;