import React, { useState, useEffect } from 'react';
import { getReportByPeriod, getCurrentWeekData, exportToExcel, exportToPDF } from '../utils/api';
import '../styles/Reports.css';

const FinancialSummary = ({ data }) => {
  const calculateSummary = () => {
    let totalIncome = 0;
    let totalExpense = 0;

    data.forEach((entry) => {
      if (entry.entry_type === 'entrée' || entry.entry_type === 'wifi') {
        totalIncome += entry.amount;
      } else if (entry.entry_type === 'sortie') {
        totalExpense += entry.amount;
      }
    });

    const balance = totalIncome - totalExpense;

    return { totalIncome, totalExpense, balance };
  };

  const { totalIncome, totalExpense, balance } = calculateSummary();

  return (
    <div className="financial-summary">
      <div className="summary-card income">
        <div className="summary-label">Entrées</div>
        <div className="summary-amount">{totalIncome.toFixed(2)} FCFA</div>
      </div>
      <div className="summary-card expense">
        <div className="summary-label">Sorties</div>
        <div className="summary-amount">{totalExpense.toFixed(2)} FCFA</div>
      </div>
      <div className={`summary-card balance ${balance >= 0 ? 'positive' : 'negative'}`}>
        <div className="summary-label">Solde Net</div>
        <div className="summary-amount">{balance.toFixed(2)} FCFA</div>
      </div>
    </div>
  );
};

const ReportsPage = () => {
  const [reports, setReports] = useState([]);
  const [weekData, setWeekData] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('custom');

  useEffect(() => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];
    
    setStartDate(sevenDaysAgoStr);
    setEndDate(todayStr);

    loadWeekData();
  }, []);

  const loadWeekData = async () => {
    try {
      const response = await getCurrentWeekData();
      setWeekData(response.data);
    } catch (err) {
      setError('Erreur lors du chargement des données');
    }
  };

  const handleLoadReport = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!startDate || !endDate) {
      setError('Veuillez sélectionner les dates');
      setLoading(false);
      return;
    }

    try {
      const response = await getReportByPeriod(startDate, endDate);
      setReports(response.data);
    } catch (err) {
      setError('Erreur lors du chargement du rapport');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      await exportToExcel(startDate, endDate);
    } catch (err) {
      setError('Erreur lors de l\'export Excel');
    }
  };

  const handleExportPDF = async () => {
    try {
      await exportToPDF(startDate, endDate);
    } catch (err) {
      setError('Erreur lors de l\'export PDF');
    }
  };

  return (
    <div className="container">
      <div className="reports-content">
        <div className="page-header">
          <h2>🔐 CYBER ASTECH CI - Rapports</h2>
          <p>Rapports et Bilans Financiers</p>
        </div>

        {error && <div className="alert error">{error}</div>}

        <div className="tabs">
          <button
            className={`tab-button ${activeTab === 'week' ? 'active' : ''}`}
            onClick={() => setActiveTab('week')}
          >
            Semaine Actuelle
          </button>
          <button
            className={`tab-button ${activeTab === 'custom' ? 'active' : ''}`}
            onClick={() => setActiveTab('custom')}
          >
            Rapport sur Période
          </button>
        </div>

        {activeTab === 'week' && (
          <div className="card">
            <h3>Données de la Semaine en Cours</h3>
            {weekData.length === 0 ? (
              <p>Aucune donnée disponible pour cette semaine.</p>
            ) : (
              <>
                <FinancialSummary data={weekData} />
                <table>
                  <thead>
                    <tr>
                      <th>Utilisateur</th>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Montant</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weekData.map((entry, index) => (
                      <tr key={index}>
                        <td>{entry.username}</td>
                        <td>{entry.entry_date}</td>
                        <td>
                          <span className={`badge ${['entrée', 'wifi'].includes(entry.entry_type) ? 'success' : 'danger'}`}>
                            {entry.entry_type}
                          </span>
                        </td>
                        <td>{entry.amount}</td>
                        <td>{entry.description || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        )}

        {activeTab === 'custom' && (
          <>
            <div className="card">
              <h3>Sélectionner la Période</h3>
              <form onSubmit={handleLoadReport}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Date de début:</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Date de fin:</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group align-end">
                    <button type="submit" disabled={loading}>
                      {loading ? 'Chargement...' : 'Charger le rapport'}
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {reports.length > 0 && (
              <div className="card">
                <div className="export-buttons">
                  <h3>Rapport ({reports.length} entrées)</h3>
                  <div className="buttons">
                    <button className="export" onClick={handleExportExcel}>
                      📊 Exporter en Excel
                    </button>
                    <button className="export" onClick={handleExportPDF}>
                      📄 Exporter en PDF
                    </button>
                  </div>
                </div>

                <FinancialSummary data={reports} />

                <table>
                  <thead>
                    <tr>
                      <th>Utilisateur</th>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Montant</th>
                      <th>Description</th>
                      <th>Commentaires</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((entry, index) => (
                      <tr key={index}>
                        <td>{entry.username}</td>
                        <td>{entry.entry_date}</td>
                        <td>
                          <span className={`badge ${['entrée', 'wifi'].includes(entry.entry_type) ? 'success' : 'danger'}`}>
                            {entry.entry_type}
                          </span>
                        </td>
                        <td>{entry.amount}</td>
                        <td>{entry.description || '-'}</td>
                        <td>{entry.comments || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
