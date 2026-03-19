import React, { useState, useEffect } from 'react';
import { getAllEntries, updateEntry, deleteEntry, getUsers, getUserEntriesByPeriod, getUserSummaryByPeriod, exportMyEntriesToExcel, exportMyEntriesToPDF, exportUserEntriestoExcel, exportUserEntriestoPDF, exportAllEntriesToExcel, exportAllEntriesToPDF } from '../utils/api';
import '../styles/Admin.css';

const AdminDashboard = ({ user }) => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [activeTab, setActiveTab] = useState('all');
  
  // Filtre tous les entrées
  const [allStartDate, setAllStartDate] = useState('');
  const [allEndDate, setAllEndDate] = useState('');
  const [allLoading, setAllLoading] = useState(false);
  
  // Filtre mes entrées
  const [myStartDate, setMyStartDate] = useState('');
  const [myEndDate, setMyEndDate] = useState('');
  const [myEntries, setMyEntries] = useState([]);
  const [myLoading, setMyLoading] = useState(false);
  
  // Bilan utilisateur
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userStartDate, setUserStartDate] = useState('');
  const [userEndDate, setUserEndDate] = useState('');
  const [userSummary, setUserSummary] = useState(null);
  const [userEntries, setUserEntries] = useState([]);
  const [userLoading, setUserLoading] = useState(false);

  // Format date et heure
  const formatDateTime = (dateTimeString) => {
    if (!dateTimeString) return '-';
    try {
      const date = new Date(dateTimeString);
      return date.toLocaleString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (e) {
      return dateTimeString;
    }
  };

  useEffect(() => {
    loadAllEntries();
    loadUsers();
    
    // Initialiser les dates par défaut (7 derniers jours)
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    
    const defaultStartDate = sevenDaysAgo.toISOString().split('T')[0];
    const defaultEndDate = today.toISOString().split('T')[0];
    
    setAllStartDate(defaultStartDate);
    setAllEndDate(defaultEndDate);
    setMyEndDate(defaultEndDate);
    setMyStartDate(defaultStartDate);
    setUserEndDate(defaultEndDate);
    setUserStartDate(defaultStartDate);
  }, []);

  // Charger automatiquement les données de l'utilisateur sélectionné
  useEffect(() => {
    // Désactiver le chargement automatique - utiliser le bouton "Afficher" au lieu
    // if (activeTab === 'user-summary' && selectedUserId && userStartDate && userEndDate) {
    //   loadUserSummary();
    // }
  }, [selectedUserId, userStartDate, userEndDate, activeTab]);

  const loadAllEntries = async () => {
    try {
      const response = await getAllEntries();
      setEntries(response.data);
      setLoading(false);
    } catch (err) {
      setError('Erreur lors du chargement des entrées');
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const response = await getUsers();
      // Filtrer pour ne montrer que les secrétaires
      const secretaries = response.data.filter(u => u.role === 'user');
      setUsers(secretaries);
    } catch (err) {
      console.error('Erreur lors du chargement des utilisateurs');
    }
  };

  const loadMyEntries = async () => {
    if (!myStartDate || !myEndDate) {
      setError('Veuillez sélectionner les deux dates');
      return;
    }
    
    setMyLoading(true);
    setError('');
    try {
      const response = await getUserEntriesByPeriod(user.id, myStartDate, myEndDate);
      setMyEntries(response.data);
    } catch (err) {
      setError('Erreur lors du chargement des entrées');
    } finally {
      setMyLoading(false);
    }
  };

  const loadUserSummary = async () => {
    if (!selectedUserId || !userStartDate || !userEndDate) {
      setError('Veuillez sélectionner un utilisateur et les deux dates');
      return;
    }

    setUserLoading(true);
    setError('');
    try {
      console.log('Chargement du bilan pour userId:', selectedUserId, 'startDate:', userStartDate, 'endDate:', userEndDate);
      const summaryResponse = await getUserSummaryByPeriod(selectedUserId, userStartDate, userEndDate);
      console.log('Bilan reçu:', summaryResponse.data);
      const entriesResponse = await getUserEntriesByPeriod(selectedUserId, userStartDate, userEndDate);
      console.log('Entrées reçues:', entriesResponse.data);
      setUserSummary(summaryResponse.data);
      setUserEntries(entriesResponse.data);
    } catch (err) {
      console.error('Erreur détaillée:', err.response?.data || err.message);
      setError(`Erreur: ${err.response?.data?.error || err.message || 'Erreur lors du chargement du bilan'}`);
    } finally {
      setUserLoading(false);
    }
  };

  const loadAllEntriesByPeriod = async () => {
    if (!allStartDate || !allEndDate) {
      setError('Veuillez sélectionner les deux dates');
      return;
    }

    setAllLoading(true);
    setError('');
    try {
      const response = await getAllEntries();
      // Filtrer les entrées par période
      const filtered = response.data.filter((entry) => {
        return entry.entry_date >= allStartDate && entry.entry_date <= allEndDate;
      });
      setEntries(filtered);
    } catch (err) {
      setError('Erreur lors du chargement des entrées');
    } finally {
      setAllLoading(false);
    }
  };

  const handleExportMyEntriesToExcel = async () => {
    try {
      setError('');
      await exportMyEntriesToExcel(myStartDate, myEndDate);
    } catch (err) {
      setError('Erreur lors de l\'export Excel');
    }
  };

  const handleExportMyEntriesToPDF = async () => {
    try {
      setError('');
      await exportMyEntriesToPDF(myStartDate, myEndDate);
    } catch (err) {
      setError('Erreur lors de l\'export PDF');
    }
  };

  const handleExportUserToExcel = async () => {
    try {
      setError('');
      await exportUserEntriestoExcel(selectedUserId, userStartDate, userEndDate);
    } catch (err) {
      setError('Erreur lors de l\'export Excel');
    }
  };

  const handleExportUserToPDF = async () => {
    try {
      setError('');
      await exportUserEntriestoPDF(selectedUserId, userStartDate, userEndDate);
    } catch (err) {
      setError('Erreur lors de l\'export PDF');
    }
  };

  const handleExportAllToExcel = async () => {
    try {
      setError('');
      await exportAllEntriesToExcel(allStartDate, allEndDate);
    } catch (err) {
      setError('Erreur lors de l\'export Excel');
    }
  };

  const handleExportAllToPDF = async () => {
    try {
      setError('');
      await exportAllEntriesToPDF(allStartDate, allEndDate);
    } catch (err) {
      setError('Erreur lors de l\'export PDF');
    }
  }

  const handleEdit = (entry) => {
    setEditingId(entry.id);
    setEditData({
      entry_type: entry.entry_type,
      amount: entry.amount,
      description: entry.description,
      comments: entry.comments
    });
  };

  const handleSave = async (id) => {
    try {
      await updateEntry(
        id,
        editData.entry_type,
        parseFloat(editData.amount),
        editData.description,
        editData.comments
      );
      setSuccess('Entrée mise à jour');
      setEditingId(null);
      loadAllEntries();
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de la mise à jour');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr?')) {
      try {
        await deleteEntry(id);
        setSuccess('Entrée supprimée');
        loadAllEntries();
      } catch (err) {
        setError(err.response?.data?.error || 'Erreur lors de la suppression');
      }
    }
  };

  if (loading) return <div className="container"><p>Chargement...</p></div>;

  return (
    <div className="container">
      <div className="admin-content">
        <div className="page-header">
          <h2>🔐 CYBER ASTECH CI - Administration</h2>
          <p>Tableau de Bord Administrateur</p>
        </div>

        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        <div className="tabs">
          <button
            className={`tab-button ${activeTab === 'my-entries' ? 'active' : ''}`}
            onClick={() => setActiveTab('my-entries')}
          >
            Mes Entrées
          </button>
          <button
            className={`tab-button ${activeTab === 'user-summary' ? 'active' : ''}`}
            onClick={() => setActiveTab('user-summary')}
          >
            Bilan Utilisateur
          </button>
          <button
            className={`tab-button ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            Gestion des Entrées
          </button>
        </div>

        {/* Mes Entrées */}
        {activeTab === 'my-entries' && (
          <div className="card">
            <h3>Mes Entrées/Sorties</h3>
            <div className="filter-section">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="my-start-date">Date de début:</label>
                  <input
                    id="my-start-date"
                    type="date"
                    value={myStartDate}
                    onChange={(e) => setMyStartDate(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="my-end-date">Date de fin:</label>
                  <input
                    id="my-end-date"
                    type="date"
                    value={myEndDate}
                    onChange={(e) => setMyEndDate(e.target.value)}
                  />
                </div>
                <div className="form-group align-end">
                  <button onClick={loadMyEntries} disabled={myLoading}>
                    {myLoading ? 'Chargement...' : 'Afficher'}
                  </button>
                </div>
              </div>
            </div>

            {myEntries.length === 0 ? (
              <p>Aucune entrée/sortie pour cette période.</p>
            ) : (
              <>
                <div className="export-buttons" style={{ marginBottom: '15px' }}>
                  <button className="export-btn excel" onClick={handleExportMyEntriesToExcel}>
                    📊 Exporter en Excel
                  </button>
                  <button className="export-btn pdf" onClick={handleExportMyEntriesToPDF}>
                    📄 Exporter en PDF
                  </button>
                </div>
                <div className="table-responsive">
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
                      {myEntries.map((entry) => (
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
                </div>
              </>
            )}
          </div>
        )}

        {/* Bilan Utilisateur */}
        {activeTab === 'user-summary' && (
          <div className="card">
            <h3>Bilan Financier d'un Utilisateur</h3>
            
            <div className="filter-section">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="secretary-select">Secrétaire:</label>
                  <select
                    id="secretary-select"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                  >
                    <option value="">-- Sélectionner un secrétaire --</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.username} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="user-start-date">Date de début:</label>
                  <input
                    id="user-start-date"
                    type="date"
                    value={userStartDate}
                    onChange={(e) => setUserStartDate(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="user-end-date">Date de fin:</label>
                  <input
                    id="user-end-date"
                    type="date"
                    value={userEndDate}
                    onChange={(e) => setUserEndDate(e.target.value)}
                  />
                </div>
                <div className="form-group align-end">
                  <button onClick={loadUserSummary} disabled={userLoading}>
                    {userLoading ? 'Chargement...' : 'Afficher'}
                  </button>
                </div>
              </div>
            </div>

            {userLoading && <p>Chargement des données...</p>}

            {userSummary && (
              <>
                <div className="export-buttons" style={{ marginBottom: '15px' }}>
                  <button className="export-btn excel" onClick={handleExportUserToExcel}>
                    📊 Exporter en Excel
                  </button>
                  <button className="export-btn pdf" onClick={handleExportUserToPDF}>
                    📄 Exporter en PDF
                  </button>
                </div>
                <div className="bilan-financier">
                  <div className="stat-card entrees">
                    <div className="stat-label">Total Entrées</div>
                    <div className="stat-value">{userSummary.total_entrees.toFixed(2)}</div>
                    <div className="stat-unit">FCFA</div>
                  </div>
                  
                  <div className="stat-card sorties">
                    <div className="stat-label">Total Sorties</div>
                    <div className="stat-value">{userSummary.total_sorties.toFixed(2)}</div>
                    <div className="stat-unit">FCFA</div>
                  </div>
                  
                  <div className={`stat-card solde ${userSummary.solde >= 0 ? 'positif' : 'negatif'}`}>
                    <div className="stat-label">Solde</div>
                    <div className="stat-value">{userSummary.solde.toFixed(2)}</div>
                    <div className="stat-unit">FCFA</div>
                  </div>
                </div>

                {userEntries.length > 0 && (
                  <div className="entries-list">
                    <h4>Détails des mouvements</h4>
                    <div className="table-responsive">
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
                          {userEntries.map((entry) => (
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
                    </div>
                  </div>
                )}
              </>
            )}

            {!selectedUserId && !userLoading && !userSummary && (
              <p style={{ textAlign: 'center', color: '#666', marginTop: '20px' }}>
                Veuillez sélectionner un secrétaire pour afficher son bilan financier
              </p>
            )}
          </div>
        )}

        {/* Gestion des Entrées */}
        {activeTab === 'all' && (
          <div className="card">
            <h3>Gestion des Entrées/Sorties</h3>
            <div className="filter-section">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="all-start-date">Date de début:</label>
                  <input
                    id="all-start-date"
                    type="date"
                    value={allStartDate}
                    onChange={(e) => setAllStartDate(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="all-end-date">Date de fin:</label>
                  <input
                    id="all-end-date"
                    type="date"
                    value={allEndDate}
                    onChange={(e) => setAllEndDate(e.target.value)}
                  />
                </div>
                <div className="form-group align-end">
                  <button onClick={loadAllEntriesByPeriod} disabled={allLoading}>
                    {allLoading ? 'Chargement...' : 'Filtrer'}
                  </button>
                </div>
              </div>
            </div>
            {entries.length === 0 ? (
              <p>Aucune entrée/sortie enregistrée.</p>
            ) : (
              <>
                <div className="export-buttons" style={{ marginBottom: '15px' }}>
                  <button className="export-btn excel" onClick={handleExportAllToExcel}>
                    📊 Exporter en Excel
                  </button>
                  <button className="export-btn pdf" onClick={handleExportAllToPDF}>
                    📄 Exporter en PDF
                  </button>
                </div>
                <div className="table-responsive">
                  <table>
                    <thead>
                      <tr>
                        <th>Utilisateur</th>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Montant</th>
                        <th>Description</th>
                        <th>Commentaires</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr key={entry.id}>
                        <td>{entry.username}</td>
                        <td>{entry.entry_date}</td>
                        <td>
                          {editingId === entry.id ? (
                            <select
                              value={editData.entry_type}
                              onChange={(e) => setEditData({...editData, entry_type: e.target.value})}
                            >
                              <option value="entrée">Entrée</option>
                              <option value="wifi">Wifi</option>
                              <option value="sortie">Sortie</option>
                            </select>
                          ) : (
                            <span className={`badge ${['entrée', 'wifi'].includes(entry.entry_type) ? 'success' : 'danger'}`}>
                              {entry.entry_type}
                            </span>
                          )}
                        </td>
                        <td>
                          {editingId === entry.id ? (
                            <input
                              type="number"
                              value={editData.amount}
                              onChange={(e) => setEditData({...editData, amount: e.target.value})}
                              step="0.01"
                            />
                          ) : (
                            `${entry.amount.toFixed(2)} FCFA`
                          )}
                        </td>
                        <td>
                          {editingId === entry.id ? (
                            <input
                              type="text"
                              value={editData.description}
                              onChange={(e) => setEditData({...editData, description: e.target.value})}
                            />
                          ) : (
                            entry.description || '-'
                          )}
                        </td>
                        <td>
                          {editingId === entry.id ? (
                            <textarea
                              value={editData.comments}
                              onChange={(e) => setEditData({...editData, comments: e.target.value})}
                              rows="2"
                            ></textarea>
                          ) : (
                            entry.comments || '-'
                          )}
                        </td>
                        <td>
                          {editingId === entry.id ? (
                            <>
                              <button className="success" onClick={() => handleSave(entry.id)}>
                                Enregistrer
                              </button>
                              <button onClick={() => setEditingId(null)}>
                                Annuler
                              </button>
                            </>
                          ) : (
                            <>
                              <button onClick={() => handleEdit(entry)}>
                                Modifier
                              </button>
                              <button className="danger" onClick={() => handleDelete(entry.id)}>
                                Supprimer
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
