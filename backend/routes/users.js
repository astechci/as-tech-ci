const express = require('express');
const { db } = require('../config/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const bcrypt = require('bcryptjs');

const router = express.Router();

// Obtenir tous les utilisateurs (admin seulement)
router.get('/', authenticateToken, authorizeRole(['admin']), (req, res) => {
  db.all('SELECT id, username, email, role, status FROM users', (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Erreur serveur' });
    }
    res.json(rows);
  });
});

// Obtenir les utilisateurs en attente d'approbation
router.get('/pending', authenticateToken, authorizeRole(['admin']), (req, res) => {
  db.all("SELECT id, username, email FROM users WHERE status = 'pending'", (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Erreur serveur' });
    }
    res.json(rows);
  });
});

// Approuver un utilisateur
router.post('/:id/approve', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { id } = req.params;

  db.run(
    "UPDATE users SET status = 'active' WHERE id = ?",
    [id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Utilisateur non trouvé' });
      }

      res.json({ message: 'Utilisateur approuvé' });
    }
  );
});

// Rejeter un utilisateur
router.post('/:id/reject', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { id } = req.params;

  db.run(
    "DELETE FROM users WHERE id = ? AND status = 'pending'",
    [id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Utilisateur non trouvé' });
      }

      res.json({ message: 'Utilisateur rejeté' });
    }
  );
});

// Obtenir le profil utilisateur courant
router.get('/me', authenticateToken, (req, res) => {
  db.get(
    'SELECT id, username, email, role FROM users WHERE id = ?',
    [req.user.id],
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }
      res.json(row);
    }
  );
});

// Obtenir les logs de connexion - Admin seulement
router.get('/logs/login', authenticateToken, authorizeRole(['admin']), (req, res) => {
  db.all(
    `SELECT id, user_id, username, login_time, logout_time, ip_address 
     FROM login_logs 
     ORDER BY login_time DESC 
     LIMIT 100`,
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }
      res.json(rows);
    }
  );
});

// Enregistrer la déconnexion
router.post('/logout', authenticateToken, (req, res) => {
  const userId = req.user.id;

  // Mettre à jour le dernier log de connexion de cet utilisateur
  db.run(
    `UPDATE login_logs 
     SET logout_time = datetime("now") 
     WHERE user_id = ? AND logout_time IS NULL
     ORDER BY login_time DESC
     LIMIT 1`,
    [userId],
    function(err) {
      if (err) {
        console.error('Erreur enregistrement logout:', err);
        // Ne pas renvoyer d'erreur au client, la déconnexion doit quand même fonctionner
      }
      res.json({ message: 'Déconnexion enregistrée' });
    }
  );
});

// Changer le mot de passe de l'utilisateur courant
router.post('/change-password', authenticateToken, (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const userId = req.user.id;

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: 'Ancien et nouveau mot de passe requisis' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères' });
  }

  db.get('SELECT password FROM users WHERE id = ?', [userId], (err, user) => {
    if (err || !user) {
      return res.status(500).json({ error: 'Utilisateur non trouvé' });
    }

    bcrypt.compare(oldPassword, user.password, (err, isMatch) => {
      if (err || !isMatch) {
        return res.status(400).json({ error: 'Ancien mot de passe incorrect' });
      }

      bcrypt.hash(newPassword, 10, (err, hashedPassword) => {
        if (err) {
          return res.status(500).json({ error: 'Erreur lors du hachage du mot de passe' });
        }

        db.run(
          'UPDATE users SET password = ? WHERE id = ?',
          [hashedPassword, userId],
          function(err) {
            if (err) {
              return res.status(500).json({ error: 'Erreur serveur' });
            }
            res.json({ message: 'Mot de passe modifié avec succès' });
          }
        );
      });
    });
  });
});

// Modifier un utilisateur (secrétaire) - Admin seulement
router.put('/:id', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { id } = req.params;
  const { username, email } = req.body;

  if (!username || !email) {
    return res.status(400).json({ error: 'Nom d\'utilisateur et email requis' });
  }

  db.run(
    'UPDATE users SET username = ?, email = ? WHERE id = ? AND role = ?',
    [username, email, id, 'user'],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ error: 'Secrétaire non trouvé' });
      }

      res.json({ message: 'Secrétaire modifié' });
    }
  );
});

// Changer le mot de passe d'un secrétaire - Admin seulement
router.post('/:id/reset-password', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { id } = req.params;
  const { newPassword } = req.body;

  if (!newPassword) {
    return res.status(400).json({ error: 'Nouveau mot de passe requis' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères' });
  }

  bcrypt.hash(newPassword, 10, (err, hashedPassword) => {
    if (err) {
      return res.status(500).json({ error: 'Erreur lors du hachage du mot de passe' });
    }

    db.run(
      'UPDATE users SET password = ? WHERE id = ? AND role = ?',
      [hashedPassword, id, 'user'],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Erreur serveur' });
        }

        if (this.changes === 0) {
          return res.status(404).json({ error: 'Secrétaire non trouvé' });
        }

        res.json({ message: 'Mot de passe du secrétaire réinitialisé' });
      }
    );
  });
});

// Changer le statut d'un secrétaire (activer/désactiver) - Admin seulement
router.post('/:id/toggle-status', authenticateToken, authorizeRole(['admin']), (req, res) => {
  const { id } = req.params;

  // D'abord récupérer le statut actuel
  db.get('SELECT status FROM users WHERE id = ? AND role = ?', [id, 'user'], (err, user) => {
    if (err || !user) {
      return res.status(404).json({ error: 'Secrétaire non trouvé' });
    }

    // Basculer le statut
    const newStatus = user.status === 'active' ? 'inactive' : 'active';

    db.run(
      'UPDATE users SET status = ? WHERE id = ?',
      [newStatus, id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Erreur serveur' });
        }

        res.json({ message: `Compte ${newStatus === 'active' ? 'activé' : 'désactivé'}`, status: newStatus });
      }
    );
  });
});

module.exports = router;
