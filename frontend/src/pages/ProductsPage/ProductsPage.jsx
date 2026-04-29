import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api';
import './ProductsPage.scss'; // Ваш SCSS

export default function ProductsPage() {
  const { user, logout } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: '',
    price: '',
    stock: '',
    rating: '',
  });

  const loadProducts = async () => {
    try {
      const { data } = await api.getProducts();
      setProducts(data);
    } catch (err) {
      alert('Ошибка загрузки товаров');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleAddNew = () => {
    setShowForm(true);
    setEditingProduct(null);
    setFormData({ name: '', category: '', description: '', price: '', stock: '', rating: '' });
  };

  const handleEdit = (product) => {
    setShowForm(true);
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category: product.category,
      description: product.description,
      price: product.price,
      stock: product.stock,
      rating: product.rating || '',
    });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const productData = {
      name: formData.name,
      category: formData.category,
      description: formData.description,
      price: Number(formData.price),
      stock: Number(formData.stock),
      rating: Number(formData.rating) || 0,
    };

    try {
      if (editingProduct) {
        await api.updateProduct(editingProduct.id, productData);
      } else {
        await api.createProduct(productData);
      }
      setShowForm(false);
      loadProducts();
    } catch (err) {
      console.error('Ошибка при сохранении товара:', err);
      alert('Ошибка при сохранении товара');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Удалить товар?')) return;
    try {
      await api.deleteProduct(id);
      loadProducts();
    } catch (err) {
      alert('Ошибка при удалении товара');
    }
  };

  if (loading) return <div className="page">Загрузка...</div>;

  return (
    <div className="page">
      {/* Шапка с навигацией */}
      <header className="header">
        <div className="header_inner container" style={{ display: 'flex', alignItems: 'center' }}>
          <span className="brand">🛍️ Магазин</span>
          <nav style={{ display: 'flex', gap: '1rem', marginLeft: 'auto', alignItems: 'center' }}>
            <Link to="/products" className="btn">Товары</Link>
            {user?.role === 'admin' && <Link to="/users" className="btn">Пользователи</Link>}
            <span style={{ marginLeft: '1rem' }}>{user?.email}</span>
            <button onClick={logout} className="btn">Выйти</button>
          </nav>
        </div>
      </header>

      {/* Основной контент */}
      <main className="main">
        <div className="container">
          <div className="toolbar">
            <h2 className="title">Товары</h2>
            <button className="btn btn--primary" onClick={handleAddNew}>
              + Добавить товар
            </button>
          </div>

          {/* Сетка карточек */}
          <div className="list">
            {products.length === 0 && (
              <div className="empty">Товары не найдены</div>
            )}
            {products.map((product) => (
              <div className="productCard" key={product.id}>
                <div className="productCard__content">
                  <div className="productCard__id">ID: {product.id}</div>
                  <div className="productCard__name">{product.name}</div>
                  <div className="productCard__category">{product.category}</div>
                  <div className="productCard__description">{product.description}</div>
                  <div className="productCard__price">{product.price} ₽</div>
                  <div className="productCard__stock">В наличии: {product.stock} шт.</div>
                  <div className="productCard__rating">★ {product.rating}</div>
                </div>
                {(user?.role === 'admin' || user?.role === 'seller') && (
                  <div className="productCard__actions">
                    <button className="btn btn--primary" onClick={() => handleEdit(product)} title="Редактировать">
                      ✎
                    </button>
                    {user?.role === 'admin' && (
                      <button className="btn btn--danger" onClick={() => handleDelete(product.id)} title="Удалить">
                        🗑
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Футер */}
      <footer className="footer">
        <div className="footer_inner container">
          © 2025 Магазин. Все права защищены.
        </div>
      </footer>

      {/* Модальное окно формы */}
      {showForm && (
        <div className="backdrop" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <span className="modal__title">
                {editingProduct ? 'Редактировать товар' : 'Новый товар'}
              </span>
              <button className="iconBtn" onClick={() => setShowForm(false)}>
                ✕
              </button>
            </div>
            <form className="form" onSubmit={handleSubmit}>
              <label className="label">
                Название
                <input className="input" name="name" value={formData.name} onChange={handleChange} required />
              </label>
              <label className="label">
                Категория
                <input className="input" name="category" value={formData.category} onChange={handleChange} required />
              </label>
              <label className="label">
                Описание
                <textarea className="input" name="description" value={formData.description} onChange={handleChange} required />
              </label>
              <label className="label">
                Цена
                <input className="input" type="number" name="price" value={formData.price} onChange={handleChange} required />
              </label>
              <label className="label">
                Количество
                <input className="input" type="number" name="stock" value={formData.stock} onChange={handleChange} required />
              </label>
              <label className="label">
                Рейтинг
                <input className="input" type="number" step="0.1" name="rating" value={formData.rating} onChange={handleChange} />
              </label>
              <div className="modal__footer">
                <button type="submit" className="btn btn--primary">
                  {editingProduct ? 'Сохранить' : 'Создать'}
                </button>
                <button type="button" className="btn" onClick={() => setShowForm(false)}>
                  Отмена
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}