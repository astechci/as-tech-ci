import React, { useState, useEffect } from 'react';
import { getPendingUsers, approveUser, rejectUser } from '../utils/api';
import '../styles/Admin.css';

const AdminApprovalPage = () => {
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadPendingUsers();
  }, []);

  const loadPendingUsers = async () => {
    try {
      const response = await getPendingUsers();
      setPendingUsers(response.data);
      setLoading(false);
    } catch (err) {
      setError('Erreur lors du chargement des utilisateurs en attente');
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await approveUser(id);
      setSuccess('Utilisateur approuvé!');
      setPendingUsers(pendingUsers.filter(u => u.id !== id));
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de l\'approbation');
    }
  };

  const handleReject = async (id) => {
    try {
      await rejectUser(id);
      setSuccess('Utilisateur rejeté');
      setPendingUsers(pendingUsers.filter(u => u.id !== id));
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors du rejet');
    }
  };

  if (loading) return <div className="container"><p>Chargement...</p></div>;

  return (
    <div className="container">
      <div className="admin-content">
        <h2>Approbation des Utilisateurs</h2>

        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        <div className="card">
          {pendingUsers.length === 0 ? (
            <p>Aucune demande d'inscription en attente.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Nom d'utilisateur</th>
                  <th>Email</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingUsers.map((user) => (
                  <tr key={user.id}>
                    <td>{user.username}</td>
                    <td>{user.email}</td>
                    <td>
                      <button 
                        className="success"
                        onClick={() => handleApprove(user.id)}
                      >
                        Approuver
                      </button>
                      <button 
                        className="danger"
                        onClick={() => handleReject(user.id)}
                      >
                        Rejeter
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminApprovalPage;
