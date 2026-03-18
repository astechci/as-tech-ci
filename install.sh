#!/bin/bash

echo ""
echo "========================================"
echo "   Gestion Entrées/Sorties - Installation"
echo "========================================"
echo ""

# Vérifier si Node.js est installé
if ! command -v node &> /dev/null; then
    echo "[ERREUR] Node.js n'est pas installé"
    echo "Veuillez installer Node.js depuis https://nodejs.org/"
    exit 1
fi

echo "[OK] Node.js trouvé"
node --version
npm --version
echo ""

# Installation des dépendances
echo "Installation des dépendances..."
echo ""

cd "$(dirname "$0")"

echo "Installation des dépendances principales..."
npm install

if [ $? -ne 0 ]; then
    echo "[ERREUR] Erreur lors de l'installation des dépendances principales"
    exit 1
fi

cd backend
echo ""
echo "Installation des dépendances du backend..."
npm install

if [ $? -ne 0 ]; then
    echo "[ERREUR] Erreur lors de l'installation du backend"
    exit 1
fi

cd ../frontend
echo ""
echo "Installation des dépendances du frontend..."
npm install

if [ $? -ne 0 ]; then
    echo "[ERREUR] Erreur lors de l'installation du frontend"
    exit 1
fi

cd ..
echo ""
echo "========================================"
echo "   Installation terminée avec succès!"
echo "========================================"
echo ""
echo "Pour démarrer l'application, exécutez:"
echo "   npm run dev"
echo ""
echo "Cela lancera:"
echo "   - Backend sur http://localhost:5000"
echo "   - Frontend sur http://localhost:3000"
echo ""
echo "Compte de test:"
echo "   Username: admin"
echo "   Password: admin123"
echo ""
