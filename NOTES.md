# Correction du bug XLSX
Les dépendances suivantes doivent être installées correctement pour les exports :

1. **xlsx** - Pour les exports Excel
2. **pdfkit** - Pour les exports PDF

Si vous rencontrez des erreurs lors de l'export, veuillez :
1. Vous assurer que toutes les dépendances sont installées
2. Redémarrer le serveur backend
3. Vérifier les logs de la console

## Notes de développement

- La base de données SQLite est créée automatiquement à la première exécution
- Un utilisateur admin par défaut est créé (username: admin, password: admin123)
- Les tokens JWT expirent après 7 jours
- Les utilisateurs ne peuvent enregistrer des entrées que jusqu'à 2 jours après la date

## Prochaines améliorations possibles

- Authentification 2FA
- Notifications par email
- Historique des modifications
- Statistiques graphiques
- Export CSV
- Import de fichiers
- Calendrier de présence
- Gestion des congés
