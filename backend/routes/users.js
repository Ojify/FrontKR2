const express = require('express');
const pool = require('../db/pool');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Получить всех пользователей
router.get('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, email, first_name, last_name, role, is_active, password_hash, created_at, updated_at
       FROM users ORDER BY id`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Ошибка в GET /users:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Получить одного пользователя
router.get('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, email, first_name, last_name, role, is_active, password_hash, created_at, updated_at
       FROM users WHERE id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Ошибка в GET /users/:id:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Обновить пользователя (PUT) – только имя, фамилия, роль
router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
  const { first_name, last_name, role } = req.body;
  const userId = req.params.id;

  if (role && !['user', 'seller', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }

  try {
    const result = await pool.query(
      `UPDATE users 
       SET first_name = $1, last_name = $2, role = $3, updated_at = NOW()
       WHERE id = $4
       RETURNING id, email, first_name, last_name, role, is_active, password_hash, created_at, updated_at`,
      [first_name, last_name, role, userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Ошибка в PUT /users/:id:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

// Разблокировать пользователя
router.patch('/:id/activate', authenticate, authorize('admin'), async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE users SET is_active = true, updated_at = NOW() WHERE id = $1 RETURNING id, email, is_active',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User activated', user: result.rows[0] });
  } catch (error) {
    console.error('Ошибка в PATCH /users/:id/activate:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Блокировка пользователя (оставляем текущий DELETE)
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1 RETURNING id, email, is_active',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.status(200).json({ message: 'User blocked', user: result.rows[0] });
  } catch (error) {
    console.error('Ошибка в DELETE /users/:id:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Полное удаление пользователя из БД
router.delete('/:id/permanent', authenticate, authorize('admin'), async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM users WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.status(204).send();
  } catch (error) {
    console.error('Ошибка в DELETE /users/:id/permanent:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;