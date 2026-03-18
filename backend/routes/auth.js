const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/database');
const config = require('../config/config');

const router = express.Router();

// Connexion
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username et password requis' });
  }

  db.get(
    'SELECT * FROM users WHERE username = ?',
    [username],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur serveur' });
      }

      if (!user) {
        return res.status(401).json({ error: 'Utilisateur non trouvé' });
      }

      if (user.status !== 'active') {
        return res.status(401).json({ error: 'Compte non actif' });
      }

      bcrypt.compare(password, user.password, (err, isMatch) => {
        if (err) {
          return res.status(500).json({ error: 'Erreur serveur' });
        }

        if (!isMatch) {
          return res.status(401).json({ error: 'Mot de passe incorrect' });
        }

        const token = jwt.sign(
          { id: user.id, username: user.username, role: user.role },
          config.JWT_SECRET,
          { expiresIn: config.JWT_EXPIRE }
        );

        // Enregistrer le log de connexion
        const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
        const userAgent = req.get('user-agent') || 'unknown';
        
        db.run(
          'INSERT INTO login_logs (user_id, username, login_time, ip_address, user_agent) VALUES (?, ?, datetime("now"), ?, ?)',
          [user.id, user.username, ipAddress, userAgent],
          (err) => {
            if (err) console.error('Erreur enregistrement log connexion:', err);
          }
        );

        res.json({ 
          message: 'Connexion réussie',
          token,
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role
          }
        });
      });
    }
  );
});

// Inscription (requête d'inscription)
router.post('/register', (req, res) => {
  const { username, email, password, passwordConfirm } = req.body;

  if (!username || !email || !password || !passwordConfirm) {
    return res.status(400).json({ error: 'Tous les champs requis' });
  }

  if (password !== passwordConfirm) {
    return res.status(400).json({ error: 'Les mots de passe ne correspondent pas' });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);

  db.run(
    'INSERT INTO users (username, email, password, role, status) VALUES (?, ?, ?, ?, ?)',
    [username, email, hashedPassword, 'user', 'pending'],
    (err) => {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(400).json({ error: 'Username ou email déjà utilisé' });
        }
        return res.status(500).json({ error: 'Erreur serveur' });
      }

      res.status(201).json({
        message: 'Inscription en attente d\'approbation admin',
        status: 'pending'
      });
    }
  );
});

module.exports = router;
