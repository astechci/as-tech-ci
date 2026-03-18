const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '../database.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error('Erreur connexion DB:', err);
  else console.log('✓ Base de données SQLite connectée');
});

function initDatabase() {
  db.serialize(() => {
    // Table des utilisateurs
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT CHECK(role IN ('admin', 'user')) DEFAULT 'user',
        status TEXT CHECK(status IN ('active', 'pending', 'inactive')) DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) console.error('Erreur création table users:', err);
      else console.log('✓ Table users prête');

      // Créer un utilisateur admin par défaut
      db.run(`
        INSERT OR IGNORE INTO users (username, email, password, role, status)
        VALUES (?, ?, ?, ?, ?)
      `, ['admin', 'admin@example.com', bcrypt.hashSync('admin123', 10), 'admin', 'active']);
    });

    // Table des entrées/sorties
    db.run(`
      CREATE TABLE IF NOT EXISTS entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        entry_date DATE NOT NULL,
        entry_type TEXT CHECK(entry_type IN ('entrée', 'sortie')) NOT NULL,
        amount REAL NOT NULL,
        description TEXT,
        comments TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        UNIQUE(user_id, entry_date, entry_type)
      )
    `, (err) => {
      if (err) console.error('Erreur création table entries:', err);
      else console.log('✓ Table entries prête');
    });

    // Table des logs de connexion
    db.run(`
      CREATE TABLE IF NOT EXISTS login_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        username TEXT NOT NULL,
        login_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        logout_time DATETIME,
        ip_address TEXT,
        user_agent TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `, (err) => {
      if (err) console.error('Erreur création table login_logs:', err);
      else console.log('✓ Table login_logs prête');
    });
  });
}

module.exports = { db, initDatabase };
