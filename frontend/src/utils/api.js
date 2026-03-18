import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Ajouter le token aux headers si disponible
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Fonctions d'authentification
export const login = (username, password) =>
  apiClient.post('/auth/login', { username, password });

export const register = (username, email, password, passwordConfirm) =>
  apiClient.post('/auth/register', { username, email, password, passwordConfirm });

// Fonctions utilisateurs
export const getUsers = () =>
  apiClient.get('/users');

export const getPendingUsers = () =>
  apiClient.get('/users/pending');

export const approveUser = (id) =>
  apiClient.post(`/users/${id}/approve`);

export const rejectUser = (id) =>
  apiClient.post(`/users/${id}/reject`);

export const getCurrentUser = () =>
  apiClient.get('/users/me');

// Fonctions entrées/sorties
export const createEntry = (entry_date, entry_type, amount, description, comments) =>
  apiClient.post('/entries', { entry_date, entry_type, amount, description, comments });

export const getUserEntries = () =>
  apiClient.get('/entries');

export const getGlobalSummary = () =>
  apiClient.get('/entries/summary/global');

export const getWeeklySummary = () =>
  apiClient.get('/entries/summary/week');

export const getAllEntries = () =>
  apiClient.get('/entries/all');

export const updateEntry = (id, entry_type, amount, description, comments) =>
  apiClient.put(`/entries/${id}`, { entry_type, amount, description, comments });

export const deleteEntry = (id) =>
  apiClient.delete(`/entries/${id}`);

// Fonctions pour admin
export const getUserEntriesByPeriod = (userId, startDate, endDate) =>
  apiClient.get(`/entries/user/${userId}`, { params: { startDate, endDate } });

export const getUserSummaryByPeriod = (userId, startDate, endDate) =>
  apiClient.get(`/entries/user/${userId}/summary`, { params: { startDate, endDate } });

// Export functions
export const exportMyEntriesToExcel = (startDate, endDate) => {
  return apiClient.get('/entries/export/my-entries/excel', {
    params: { startDate, endDate },
    responseType: 'blob'
  }).then(response => {
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `mes-entrees_${startDate}_${endDate}.xlsx`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  });
};

export const exportMyEntriesToPDF = (startDate, endDate) => {
  return apiClient.get('/entries/export/my-entries/pdf', {
    params: { startDate, endDate },
    responseType: 'blob'
  }).then(response => {
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `mes-entrees_${startDate}_${endDate}.pdf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  });
};

export const exportUserEntriestoExcel = (userId, startDate, endDate) => {
  return apiClient.get(`/entries/export/user/${userId}/excel`, {
    params: { startDate, endDate },
    responseType: 'blob'
  }).then(response => {
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `bilan-utilisateur_${startDate}_${endDate}.xlsx`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  });
};

export const exportUserEntriestoPDF = (userId, startDate, endDate) => {
  return apiClient.get(`/entries/export/user/${userId}/pdf`, {
    params: { startDate, endDate },
    responseType: 'blob'
  }).then(response => {
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `bilan-utilisateur_${startDate}_${endDate}.pdf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  });
};

export const exportAllEntriesToExcel = (startDate, endDate) => {
  return apiClient.get('/entries/export/all/excel', {
    params: { startDate, endDate },
    responseType: 'blob'
  }).then(response => {
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    const dateRange = startDate && endDate ? `_${startDate}_${endDate}` : '';
    link.setAttribute('download', `toutes-les-entrees${dateRange}.xlsx`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  });
};

export const exportAllEntriesToPDF = (startDate, endDate) => {
  return apiClient.get('/entries/export/all/pdf', {
    params: { startDate, endDate },
    responseType: 'blob'
  }).then(response => {
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    const dateRange = startDate && endDate ? `_${startDate}_${endDate}` : '';
    link.setAttribute('download', `toutes-les-entrees${dateRange}.pdf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  });
};

// Fonctions rapports
export const getReportByPeriod = (startDate, endDate) =>
  apiClient.get('/reports/period', { params: { startDate, endDate } });

export const getCurrentWeekData = () =>
  apiClient.get('/reports/week-current');

export const exportToExcel = (startDate, endDate) => {
  return apiClient.get('/reports/export/excel', { 
    params: { startDate, endDate },
    responseType: 'blob'
  }).then(response => {
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `bilan_${startDate}_${endDate}.xlsx`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  });
};

export const exportToPDF = (startDate, endDate) => {
  return apiClient.get('/reports/export/pdf', { 
    params: { startDate, endDate },
    responseType: 'blob'
  }).then(response => {
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `bilan_${startDate}_${endDate}.pdf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  });
};

// Fonctions gestion des comptes
export const changePassword = (oldPassword, newPassword) =>
  apiClient.post('/users/change-password', { oldPassword, newPassword });

export const updateUser = (id, username, email) =>
  apiClient.put(`/users/${id}`, { username, email });

export const resetUserPassword = (id, newPassword) =>
  apiClient.post(`/users/${id}/reset-password`, { newPassword });

export const toggleUserStatus = (id) =>
  apiClient.post(`/users/${id}/toggle-status`);

export const getLoginLogs = () =>
  apiClient.get('/users/logs/login');

export const recordLogout = () =>
  apiClient.post('/users/logout').catch(() => null); // Ignorer les erreurs

export default apiClient;
