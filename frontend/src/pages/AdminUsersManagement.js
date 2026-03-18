import React, { useState, useEffect } from 'react';
import { getUsers, updateUser, resetUserPassword, toggleUserStatus } from '../utils/api';
import '../styles/AdminUsers.css';

const AdminUsersManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [resetPasswordId, setResetPasswordId] = useState(null);
  const [editForm, setEditForm] = useState({ username: '', email: '' });
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await getUsers();
      // Filtrer pour ne montrer que les secrétaires (users)
      const secretaries = response.data.filter(u => u.role === 'user');
      setUsers(secretaries);
    } catch (err) {
      setError('Erreur lors du chargement des secrétaires');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (user) => {
    setEditingId(user.id);
    setEditForm({ username: user.username, email: user.email });
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm({
      ...editForm,
      [name]: value
    });
  };

  const handleEditSubmit = async (userId) => {
    if (!editForm.username || !editForm.email) {
      setError('Nom d\'utilisateur et email requis');
      return;
    }

    try {
      await updateUser(userId, editForm.username, editForm.email);
      setSuccess('Secrétaire modifié avec succès');
      setEditingId(null);
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de la modification');
    }
  };

  const handleResetPasswordClick = (userId) => {
    setResetPasswordId(userId);
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleResetPasswordSubmit = async (userId) => {
    if (!newPassword || !confirmPassword) {
      setError('Tous les champs de mot de passe sont requis');
      return;
    }

    if (newPassword.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    try {
      await resetUserPassword(userId, newPassword);
      setSuccess('Mot de passe réinitialisé avec succès');
      setResetPasswordId(null);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de la réinitialisation');
    }
  };

  const handleToggleStatus = async (userId) => {
    try {
      setError('');
      await toggleUserStatus(userId);
      setSuccess('Statut du compte modifié avec succès');
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de la modification du statut');
    }
  };

  if (loading) return <div className="container"><p>Chargement...</p></div>;

  return (
    <div className="container">
      <div className="admin-users-content">
        <h2>Gestion des Secrétaires</h2>

        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        {users.length === 0 ? (
          <p>Aucun secrétaire disponible.</p>
        ) : (
          <div className="users-table">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nom d'utilisateur</th>
                  <th>Email</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.id}</td>
                    <td>
                      {editingId === user.id ? (
                        <input
                          type="text"
                          name="username"
                          value={editForm.username}
                          onChange={handleEditChange}
                          className="edit-input"
                        />
                      ) : (
                        user.username
                      )}
                    </td>
                    <td>
                      {editingId === user.id ? (
                        <input
                          type="email"
                          name="email"
                          value={editForm.email}
                          onChange={handleEditChange}
                          className="edit-input"
                        />
                      ) : (
                        user.email
                      )}
                    </td>
                    <td>
                      <span className={`badge ${user.status === 'active' ? 'active' : 'pending'}`}>
                        {user.status}
                      </span>
                    </td>
                    <td className="actions">
                      {editingId === user.id ? (
                        <>
                          <button
                            className="btn-save"
                            onClick={() => handleEditSubmit(user.id)}
                          >
                            Enregistrer
                          </button>
                          <button
                            className="btn-cancel"
                            onClick={() => setEditingId(null)}
                          >
                            Annuler
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="btn-edit"
                            onClick={() => handleEditClick(user)}
                          >
                            Modifier
                          </button>
                          <button
                            className="btn-password"
                            onClick={() => handleResetPasswordClick(user.id)}
                          >
                            Mot de passe
                          </button>
                          <button
                            className={`btn-status ${user.status === 'active' ? 'btn-deactivate' : 'btn-activate'}`}
                            onClick={() => handleToggleStatus(user.id)}
                          >
                            {user.status === 'active' ? 'Désactiver' : 'Activer'}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Modal pour réinitialiser le mot de passe */}
        {resetPasswordId && (
          <div className="modal-overlay">
            <div className="modal">
              <h3>Réinitialiser le Mot de Passe</h3>
              <div className="form-group">
                <label>Nouveau Mot de Passe:</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Entrez le nouveau mot de passe"
                />
              </div>
              <div className="form-group">
                <label>Confirmer le Mot de Passe:</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirmez le mot de passe"
                />
              </div>
              <div className="modal-buttons">
                <button
                  className="btn-save"
                  onClick={() => handleResetPasswordSubmit(resetPasswordId)}
                >
                  Réinitialiser
                </button>
                <button
                  className="btn-cancel"
                  onClick={() => {
                    setResetPasswordId(null);
                    setNewPassword('');
                    setConfirmPassword('');
                  }}
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsersManagement;
