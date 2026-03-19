import React, { useState, useEffect } from 'react';
import { createEntry, getUserEntries, getGlobalSummary, getWeeklySummary } from '../utils/api';
import '../styles/Dashboard.css';

const DashboardPage = ({ user }) => {
  const [entries, setEntries] = useState([]);
  const [globalSummary, setGlobalSummary] = useState({
    total_entrees: 0,
    total_sorties: 0,
    solde: 0
  });
  const [formData, setFormData] = useState({
    entry_date: new Date().toISOString().split('T')[0],
    entry_type: 'entrée',
    amount: '',
    description: '',
    comments: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const loadEntries = async () => {
    try {
      const response = await getUserEntries();
      setEntries(response.data);
    } catch (err) {
      setError('Erreur lors du chargement des entrées');
    }
  };

  const loadGlobalSummary = async () => {
    try {
      // Si l'utilisateur est admin, afficher le bilan global
      // Si l'utilisateur est secretary (user), afficher le bilan de la semaine
      const response = user?.role === 'admin' 
        ? await getGlobalSummary() 
        : await getWeeklySummary();
      setGlobalSummary(response.data);
    } catch (err) {
      console.error('Erreur lors du chargement du bilan:', err);
    }
  };

  useEffect(() => {
    loadEntries();
    loadGlobalSummary();
  }, [user?.role]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (!formData.amount) {
      setError('Le montant est requis');
      setLoading(false);
      return;
    }

    try {
      await createEntry(
        formData.entry_date,
        formData.entry_type,
        parseFloat(formData.amount),
        formData.description,
        formData.comments
      );
      setSuccess('Entrée créée avec succès!');
      setFormData({
        entry_date: new Date().toISOString().split('T')[0],
        entry_type: 'entrée',
        amount: '',
        description: '',
        comments: ''
      });
      loadEntries();
      loadGlobalSummary();
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de la création de l\'entrée');
    } finally {
      setLoading(false);
    }
  };

  const today = new Date();
  const maxDate = new Date(today);
  const minDate = new Date(today);
  minDate.setDate(minDate.getDate() - 2);

  const minDateStr = minDate.toISOString().split('T')[0];
  const maxDateStr = maxDate.toISOString().split('T')[0];

  return (
    <div className="container">
      <div className="dashboard-content">
        <div className="page-header">
          <h2>🔐 CYBER ASTECH CI - Tableau de Bord</h2>
          <p>Enregistrement des Entrées/Sorties</p>
        </div>
        <p>Bienvenue, <strong>{user.username}</strong></p>

        {/* Bilan Financier Global */}
        <div className="bilan-financier">
          <div className="stat-card entrees">
            <div className="stat-label">Total Entrées {user?.role === 'admin' ? '(GLOBAL)' : '(SEMAINE)'}</div>
            <div className="stat-value">{globalSummary.total_entrees.toFixed(2)}</div>
            <div className="stat-unit">FCFA</div>
          </div>
          
          <div className="stat-card sorties">
            <div className="stat-label">Total Sorties {user?.role === 'admin' ? '(GLOBAL)' : '(SEMAINE)'}</div>
            <div className="stat-value">{globalSummary.total_sorties.toFixed(2)}</div>
            <div className="stat-unit">FCFA</div>
          </div>
          
          <div className={`stat-card solde ${globalSummary.solde >= 0 ? 'positif' : 'negatif'}`}>
            <div className="stat-label">Solde {user?.role === 'admin' ? '(GLOBAL)' : '(SEMAINE)'}</div>
            <div className="stat-value">{globalSummary.solde.toFixed(2)}</div>
            <div className="stat-unit">FCFA</div>
          </div>
        </div>

        <div className="card">
          <h3>Ajouter une entrée/sortie</h3>
          <p className="info">Vous pouvez enregistrer des entrées/sorties des 2 derniers jours jusqu'à aujourd'hui.</p>

          {error && <div className="alert error">{error}</div>}
          {success && <div className="alert success">{success}</div>}

          <form onSubmit={handleSubmit} className="form">
            <div className="form-row">
              <div className="form-group">
                <label>Date:</label>
                <input
                  type="date"
                  name="entry_date"
                  value={formData.entry_date}
                  onChange={handleChange}
                  min={minDateStr}
                  max={maxDateStr}
                  required
                />
              </div>

              <div className="form-group">
                <label>Type:</label>
                <select
                  name="entry_type"
                  value={formData.entry_type}
                  onChange={handleChange}
                  required
                >
                  <option value="entrée">Entrée</option>
                  <option value="wifi">Wifi</option>
                  <option value="sortie">Sortie</option>
                </select>
              </div>

              <div className="form-group">
                <label>Montant:</label>
                <input
                  type="number"
                  name="amount"
                  value={formData.amount}
                  onChange={handleChange}
                  step="0.01"
                  required
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Description:</label>
              <input
                type="text"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Description optionnelle"
              />
            </div>

            <div className="form-group">
              <label>Commentaires:</label>
              <textarea
                name="comments"
                value={formData.comments}
                onChange={handleChange}
                placeholder="Commentaires optionnels"
                rows="3"
              ></textarea>
            </div>

            <button type="submit" disabled={loading}>
              {loading ? 'Création...' : 'Créer l\'entrée'}
            </button>
          </form>
        </div>

        <div className="card">
          <h3>Mes Entrées/Sorties</h3>
          
          {entries.length === 0 ? (
            <p>Aucune entrée/sortie enregistrée.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Montant</th>
                  <th>Description</th>
                  <th>Commentaires</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{entry.entry_date}</td>
                    <td>
                      <span className={`badge ${['entrée', 'wifi'].includes(entry.entry_type) ? 'success' : 'danger'}`}>
                        {entry.entry_type}
                      </span>
                    </td>
                    <td>{entry.amount.toFixed(2)} FCFA</td>
                    <td>{entry.description || '-'}</td>
                    <td>{entry.comments || '-'}</td>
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

export default DashboardPage;
