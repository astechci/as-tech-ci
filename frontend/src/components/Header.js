import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { recordLogout } from '../utils/api';
import './Header.css';

const Header = ({ user, onLogout }) => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    // Enregistrer la déconnexion
    await recordLogout();
    
    onLogout();
    navigate('/login');
  };

  return (
    <header className="header">
      <div className="header-content">
        <div className="header-title">
          <div className="company-branding">
            <h1>🔐 CYBER ASTECH CI</h1>
            <p className="tagline">Gestion Entrées/Sorties</p>
          </div>
        </div>
        
        <nav className="nav">
          {user && (
            <>
              <Link to="/dashboard">Tableau de Bord</Link>
              <Link to="/change-password">Modifier Mot de Passe</Link>
              {user.role === 'admin' && (
                <>
                  <Link to="/admin">Administration</Link>
                  <Link to="/admin/approvals">Approbations</Link>
                  <Link to="/admin/users">Secrétaires</Link>
                  <Link to="/admin/reports">Rapports</Link>
                  <Link to="/admin/logs">Logs</Link>
                </>
              )}
            </>
          )}
        </nav>

        <div className="header-user">
          {user && (
            <>
              <span>{user.username} ({user.role})</span>
              <button className="logout" onClick={handleLogout}>Déconnexion</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
