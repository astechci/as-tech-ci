# Gestion Entrées/Sorties - Application Full Stack

Une application web complète en Node.js et React pour la gestion des entrées/sorties avec système de rôles et d'approbations.

## 🎯 Fonctionnalités

### Page de Connexion
- Authentification des utilisateurs
- Compte admin par défaut (username: `admin`, password: `admin123`)

### Page d'Inscription
- Inscription des nouveaux utilisateurs
- Approbation requise par un administrateur avant activation

### Page d'Insertion des Entrées/Sorties
- Enregistrement journalier des entrées et sorties
- Limitation à 2 jours après la date pour les utilisateurs
- Identification automatique de l'utilisateur (secrétaire)
- Admin: accès complet aux modifications

### Page d'Affichage des Bilans (Admin uniquement)
- Visualisation des bilans par période
- Possibilité d'exporter en Excel
- Possibilité d'exporter en PDF
- Données de la semaine en cours visibles par les utilisateurs

## 📋 Structure du Projet

```
as-tech-ci/
├── backend/
│   ├── config/
│   │   ├── config.js
│   │   └── database.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── entries.js
│   │   ├── reports.js
│   │   └── users.js
│   ├── .env
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   │   ├── index.css
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.css
│   │   │   ├── Header.js
│   │   │   └── PrivateRoute.js
│   │   ├── pages/
│   │   │   ├── AdminApprovalPage.js
│   │   │   ├── AdminDashboard.js
│   │   │   ├── DashboardPage.js
│   │   │   ├── LoginPage.js
│   │   │   ├── RegisterPage.js
│   │   │   └── ReportsPage.js
│   │   ├── styles/
│   │   │   ├── Admin.css
│   │   │   ├── Auth.css
│   │   │   ├── Dashboard.css
│   │   │   └── Reports.css
│   │   ├── utils/
│   │   │   └── api.js
│   │   ├── App.css
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
└── package.json
```

## 🚀 Installation et Démarrage

### Prérequis
- Node.js (v14 ou supérieur)
- npm ou yarn

### Installation des dépendances

```bash
# À partir du dossier racine
npm run install-all
```

### Démarrage de l'application

```bash
# À partir du dossier racine
npm run dev
```

Cela lancera simultanément:
- Le backend sur `http://localhost:5000`
- Le frontend sur `http://localhost:3000`

## 🔑 Comptes de Test

### Admin
- **Username:** admin
- **Password:** admin123
- **Rôle:** Admin (accès total)

### Créer des comptes utilisateurs
1. Allez sur `/register`
2. Remplissez le formulaire d'inscription
3. Connectez-vous en tant qu'admin
4. Allez dans "Approbations"
5. Approuvez le nouvel utilisateur

## 📊 Fonctionnalités par Rôle

### Utilisateurs (Secrétaires)
- ✅ Connexion/Déconnexion
- ✅ Enregistrement des entrées/sorties (max 2 jours après)
- ✅ Visualisation de leurs propres entrées
- ✅ Visualisation de la semaine en cours
- ❌ Modification des données
- ❌ Suppression des données

### Admin
- ✅ Tout ce que les utilisateurs peuvent faire
- ✅ Approbation des nouvelles inscriptions
- ✅ Visualisation de toutes les entrées/sorties
- ✅ Modification de toutes les entrées
- ✅ Suppression des entrées
- ✅ Génération de rapports par période
- ✅ Export en Excel
- ✅ Export en PDF

## 📝 API Endpoints

### Authentification
- `POST /api/auth/login` - Connexion
- `POST /api/auth/register` - Inscription

### Utilisateurs
- `GET /api/users` - Récupérer tous les utilisateurs (admin)
- `GET /api/users/pending` - Utilisateurs en attente d'approbation (admin)
- `POST /api/users/:id/approve` - Approuver un utilisateur (admin)
- `POST /api/users/:id/reject` - Rejeter un utilisateur (admin)

### Entrées/Sorties
- `POST /api/entries` - Créer une entrée
- `GET /api/entries` - Récupérer ses propres entrées
- `GET /api/entries/all` - Récupérer toutes les entrées (admin)
- `PUT /api/entries/:id` - Modifier une entrée (admin)
- `DELETE /api/entries/:id` - Supprimer une entrée (admin)

### Rapports
- `GET /api/reports/period` - Rapport par période (admin)
- `GET /api/reports/week-current` - Données de la semaine (tous)
- `GET /api/reports/export/excel` - Export Excel (admin)
- `GET /api/reports/export/pdf` - Export PDF (admin)

## 🛠️ Configuration

### Variables d'environnement (backend/.env)

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=your_jwt_secret_key_change_in_production
JWT_EXPIRE=7d
```

### Base de données

- SQLite (automatiquement créée au démarrage)
- Fichier: `backend/database.db`

## ⚙️ Commandes Utiles

```bash
# Installer les dépendances de tous les dossiers
npm run install-all

# Démarrer l'application complète
npm run dev

# Démarrer seulement le backend
cd backend && npm start

# Démarrer seulement le frontend
cd frontend && npm start

# Démarrer le backend en mode développement (watch)
cd backend && npm run dev
```

## 🔐 Sécurité

- Authentification par JWT
- Hachage des mots de passe avec bcrypt
- Validation des données côté serveur
- Autorisation basée sur les rôles (RBAC)

## 📦 Dépendances Principales

### Backend
- **express** - Framework web
- **bcryptjs** - Hachage des mots de passe
- **jsonwebtoken** - Authentification JWT
- **sqlite3** - Base de données
- **xlsx** - Export Excel
- **pdfkit** - Export PDF
- **cors** - CORS middleware

### Frontend
- **react** - Framework UI
- **react-router-dom** - Routage
- **axios** - Client HTTP

## 🐛 Dépannage

### Le backend ne démarre pas
1. Assurez-vous que le port 5000 est disponible
2. Vérifiez que Node.js est correctement installé
3. Exécutez `npm install` dans le dossier `backend`

### Le frontend ne se connecte pas au backend
1. Assurez-vous que le backend est en cours d'exécution
2. Vérifiez que la proxy dans `frontend/package.json` est correcte
3. Vérifiez les logs du navigateur (F12)

### Les exports Excel/PDF ne fonctionnent pas
1. Vérifiez que les dépendances `xlsx` et `pdfkit` sont installées
2. Assurez-vous que le serveur retourne les bonnes en-têtes

## 📄 Licence

MIT

## 👨‍💻 Auteur

Créé avec ❤️ pour la gestion optimale des entrées/sorties
