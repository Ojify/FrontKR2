import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api';

// Функция извлечения соли из bcrypt-хеша (чисто для отображения)
const extractSalt = (hash) => {
  if (!hash) return '—';
  const parts = hash.split('$');
  if (parts.length >= 4) {
    // $2b$10$<salt>...
    return parts[3] ? parts[3].substring(0, 22) : '—'; // соль - 22 символа
  }
  return '—';
};

export default function UsersPage() {
  const { user, logout } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);

  const loadUsers = async () => {
    try {
      const { data } = await api.getUsers();
      setUsers(data);
    } catch (err) {
      alert('Ошибка загрузки пользователей');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(); }, []);

  const handleBlock = async (id) => {
    if (!window.confirm('Заблокировать пользователя?')) return;
    try {
      await api.deleteUser(id);
      loadUsers();
    } catch (err) {
      alert('Ошибка при блокировке');
    }
  };

  const handleActivate = async (id) => {
    try {
      await api.activateUser(id);
      loadUsers();
    } catch (err) {
      alert('Ошибка при разблокировке');
    }
  };

  const handleDeletePermanently = async (id) => {
    if (!window.confirm('Удалить пользователя навсегда? Это действие необратимо!')) return;
    try {
      await api.deleteUserPermanently(id);
      loadUsers();
    } catch (err) {
      alert('Ошибка при удалении');
    }
  };

  const handleUpdate = async (id) => {
    const updates = {
      first_name: editing.first_name,
      last_name: editing.last_name,
      role: editing.role,
    };
    try {
      await api.updateUser(id, updates);
      loadUsers();
      setEditing(null);
    } catch (err) {
      alert('Ошибка при сохранении пользователя');
    }
  };

  if (loading) return <div className="page">Загрузка...</div>;

  return (
    <div className="page">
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

      <main className="main">
        <div className="container">
          <div className="toolbar">
            <h2 className="title">Управление пользователями</h2>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="users-table" border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Имя</th>
                  <th>Фамилия</th>
                  <th>Роль</th>
                  <th>Статус</th>
                  <th>Хеш пароля</th>
                  <th>Соль (из хеша)</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>{u.email}</td>
                    <td>
                      {editing?.id === u.id ? (
                        <input
                          value={editing.first_name}
                          onChange={e => setEditing({ ...editing, first_name: e.target.value })}
                        />
                      ) : (u.first_name || '—')}
                    </td>
                    <td>
                      {editing?.id === u.id ? (
                        <input
                          value={editing.last_name}
                          onChange={e => setEditing({ ...editing, last_name: e.target.value })}
                        />
                      ) : (u.last_name || '—')}
                    </td>
                    <td>
                      {editing?.id === u.id ? (
                        <select
                          value={editing.role}
                          onChange={e => setEditing({ ...editing, role: e.target.value })}
                        >
                          <option value="user">Пользователь</option>
                          <option value="seller">Продавец</option>
                          <option value="admin">Администратор</option>
                        </select>
                      ) : u.role}
                    </td>
                    <td>{u.is_active ? 'Активен' : 'Заблокирован'}</td>
                    <td style={{ maxWidth: '200px', wordBreak: 'break-all' }}>
                      {u.password_hash}
                    </td>
                    <td style={{ maxWidth: '150px', wordBreak: 'break-all' }}>
                      {extractSalt(u.password_hash)}
                    </td>
                    <td>
                      {editing?.id === u.id ? (
                        <>
                          <button className="btn btn--primary" onClick={() => handleUpdate(u.id)}>Сохранить</button>
                          <button className="btn" onClick={() => setEditing(null)}>Отмена</button>
                        </>
                      ) : (
                        <>
                          <button className="btn" onClick={() => setEditing({ id: u.id, first_name: u.first_name || '', last_name: u.last_name || '', role: u.role })}>
                            Редактировать
                          </button>
                          {u.is_active ? (
                            <button className="btn btn--danger" onClick={() => handleBlock(u.id)}>Заблокировать</button>
                          ) : (
                            <button className="btn" onClick={() => handleActivate(u.id)}>Разблокировать</button>
                          )}
                          <button className="btn" onClick={() => handleDeletePermanently(u.id)} style={{ color: 'red' }}>
                            Удалить
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <footer className="footer">
        <div className="footer_inner container">
          © 2025 Магазин. Все права защищены.
        </div>
      </footer>
    </div>
  );
}