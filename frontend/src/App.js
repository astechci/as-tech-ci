import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import AdminDashboard from './pages/AdminDashboard';
import AdminApprovalPage from './pages/AdminApprovalPage';
import ReportsPage from './pages/ReportsPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import AdminUsersManagement from './pages/AdminUsersManagement';
import AdminLoginLogsPage from './pages/AdminLoginLogsPage';
import PrivateRoute from './components/PrivateRoute';
import Header from './components/Header';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      setUser(JSON.parse(userData));
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  if (loading) return <div>Chargement...</div>;

  return (
    <Router>
      <div className="App">
        {user && <Header user={user} onLogout={handleLogout} />}
        
        <Routes>
          <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
          <Route path="/register" element={<RegisterPage />} />
          
          <Route 
            path="/dashboard" 
            element={<PrivateRoute user={user}><DashboardPage user={user} /></PrivateRoute>} 
          />

          <Route 
            path="/change-password" 
            element={<PrivateRoute user={user}><ChangePasswordPage user={user} /></PrivateRoute>} 
          />
          
          <Route 
            path="/admin" 
            element={<PrivateRoute user={user} requiredRole="admin"><AdminDashboard user={user} /></PrivateRoute>} 
          />
          
          <Route 
            path="/admin/approvals" 
            element={<PrivateRoute user={user} requiredRole="admin"><AdminApprovalPage /></PrivateRoute>} 
          />

          <Route 
            path="/admin/users" 
            element={<PrivateRoute user={user} requiredRole="admin"><AdminUsersManagement /></PrivateRoute>} 
          />
          
          <Route 
            path="/admin/reports" 
            element={<PrivateRoute user={user} requiredRole="admin"><ReportsPage /></PrivateRoute>} 
          />

          <Route 
            path="/admin/logs" 
            element={<PrivateRoute user={user} requiredRole="admin"><AdminLoginLogsPage /></PrivateRoute>} 
          />
          
          <Route path="/" element={user ? <Navigate to="/dashboard" /> : <Navigate to="/login" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
