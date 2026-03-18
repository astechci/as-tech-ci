import React, { useState, useEffect } from 'react';
import { getLoginLogs } from '../utils/api';
import '../styles/Reports.css';

const AdminLoginLogsPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    loadLoginLogs();
  }, []);

  const loadLoginLogs = async () => {
    try {
      setLoading(true);
      const response = await getLoginLogs();
      setLogs(response.data);
    } catch (err) {
      setError('Erreur lors du chargement des logs de connexion');
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (dateTimeString) => {
    if (!dateTimeString) return '-';
    try {
      const date = new Date(dateTimeString);
      return date.toLocaleString('fr-FR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (e) {
      return dateTimeString;
    }
  };

  // Transformer les sessions en une liste d'événements chronologiques (Connexions + Déconnexions)
  const events = logs.reduce((acc, log) => {
    // 1. Ajouter l'événement de connexion
    acc.push({
      id: `login-${log.id}`,
      username: log.username,
      action: 'Connexion',
      date: log.login_time,
      ip: log.ip_address,
      type: 'success'
    });
    // 2. Ajouter l'événement de déconnexion s'il existe
    if (log.logout_time) {
      acc.push({
        id: `logout-${log.id}`,
        username: log.username,
        action: 'Déconnexion',
        date: log.logout_time,
        ip: log.ip_address,
        type: 'danger'
      });
    }
    return acc;
  }, []).sort((a, b) => new Date(b.date) - new Date(a.date));

  // Calcul des index pour la pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = events.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(events.length / itemsPerPage);

  if (loading) return <div className="container"><p>Chargement...</p></div>;

  return (
    <div className="container">
      <div className="reports-content">
        <div className="page-header">
          <h2>📋 CYBER ASTECH CI - Logs de Connexion</h2>
          <p>Historique des connexions des utilisateurs</p>
          <button 
            onClick={loadLoginLogs} 
            disabled={loading}
            style={{ marginTop: '10px', padding: '8px 16px', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Chargement...' : '🔄 Actualiser la liste'}
          </button>
        </div>

        {error && <div className="alert error">{error}</div>}

        {logs.length === 0 ? (
          <div className="card">
            <p>Aucun log de connexion disponible.</p>
          </div>
        ) : (
          <div className="card">
            <table>
              <thead>
                <tr>
                  <th>Date/Heure</th>
                  <th>Utilisateur</th>
                  <th>Action</th>
                  <th>Adresse IP</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.map((item) => (
                  <tr key={item.id}>
                    <td>{formatDateTime(item.date)}</td>
                    <td><strong>{item.username}</strong></td>
                    <td>
                      <span className={`badge ${item.type}`}>{item.action}</span>
                    </td>
                    <td><code>{item.ip}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>

            {totalPages > 1 && (
              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '15px' }}>
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  style={{ padding: '5px 15px', cursor: currentPage === 1 ? 'not-allowed' : 'pointer' }}
                >
                  Précédent
                </button>
                <span>Page {currentPage} sur {totalPages}</span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  style={{ padding: '5px 15px', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer' }}
                >
                  Suivant
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminLoginLogsPage;
