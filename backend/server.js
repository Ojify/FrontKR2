const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const { nanoid } = require('nanoid');
require('dotenv').config();

const pool = require('./db/pool');
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const productsRoutes = require('./routes/products');

const app = express();

app.use(cors({ origin: 'http://localhost:3001', credentials: true }));
app.use(express.json());

// Функция инициализации базы данных (создание таблиц и админа)
const initDatabase = async () => {
  try {
    // Таблица users
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(50) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        first_name VARCHAR(255),
        last_name VARCHAR(255),
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'user',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Таблица refresh_tokens
    await pool.query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id SERIAL PRIMARY KEY,
        user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
        token TEXT UNIQUE NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    // Таблица products
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100),
        description TEXT,
        price DECIMAL(10,2) NOT NULL,
        stock INTEGER NOT NULL DEFAULT 0,
        rating DECIMAL(3,1) DEFAULT 0,
        image TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    console.log('✅ Таблицы проверены / созданы');

    // Создание администратора, если его ещё нет
    const adminCheck = await pool.query("SELECT id FROM users WHERE email = 'admin@example.com'");
    if (adminCheck.rows.length === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await pool.query(
        `INSERT INTO products (id, name, category, description, price, stock, rating)
        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [nanoid(6), 'admin@example.com', 'Admin', 'User', hashedPassword, 'admin']
      );
      console.log('✅ Администратор создан: admin@example.com / admin123');
    } else {
      // Если админ есть, но поля имени пустые – обновим их
      const { rows: [admin] } = await pool.query(
        "SELECT id, first_name, last_name, password_hash FROM users WHERE email = 'admin@example.com'"
      );
      const updates = [];
      const values = [];
      let idx = 1;
      if (!admin.first_name) {
        updates.push(`first_name = $${idx++}`);
        values.push('Admin');
      }
      if (!admin.last_name) {
        updates.push(`last_name = $${idx++}`);
        values.push('User');
      }
      if (!admin.password_hash) {
        const hash = await bcrypt.hash('admin123', 10);
        updates.push(`password_hash = $${idx++}`);
        values.push(hash);
      }
      if (updates.length > 0) {
        values.push(admin.id);
        await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${idx}`, values);
        console.log('✅ Поля администратора обновлены');
      }
    }

    // Добавление тестовых товаров, если таблица products пуста
    const productsCount = await pool.query('SELECT COUNT(*) FROM products');
    if (parseInt(productsCount.rows[0].count) === 0) {
      const sampleProducts = [
        ['Браслет', 'Браслеты', 'Браслет из серебра', 1200, 5, 4.5],
        ['Алмаз', 'Камни', 'Драгоценный камень', 25, 20, 4.2],
        ['Серьги', 'Серьги', 'Серебряные серьги с лунным камнем', 80, 15, 4.7],
        ['Браслет', 'Браслеты', 'Золотой браслет', 35, 8, 4.9],
        ['Рубин', 'Камни', 'Драгоценный камень', 90, 12, 4.3]
      ];
      for (const p of sampleProducts) {
        await pool.query(
          `INSERT INTO products (id, name, category, description, price, stock, rating, image)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [nanoid(6), p[0], p[1], p[2], Number(p[3]), Number(p[4]), Number(p[5]), null]
        );
      }
      console.log('✅ Тестовые товары добавлены');
    }

  } catch (error) {
    console.error('❌ Ошибка инициализации БД:', error.message);
  }
};

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/products', productsRoutes);

// 404 и обработчик ошибок
app.use((req, res) => { res.status(404).json({ error: 'Not found' }); });
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  } else if (err) {
    console.error('Unhandled error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
  next();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  await initDatabase();
  console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
});