#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

const rootDir = __dirname;
const backendDir = path.join(rootDir, 'backend');
const frontendDir = path.join(rootDir, 'frontend');

console.log('\n========================================');
console.log('   AS-TECH-CI - Application');
console.log('========================================\n');

console.log('📍 Démarrage de l\'application...\n');
console.log('🌐 Frontend: http://localhost:3000');
console.log('🔌 Backend:  http://localhost:5000\n');

// Fonction pour démarrer un processus
function startProcess(name, command, cwd, args = []) {
  console.log(`\n[${name}] Démarrage...`);
  
  const process = spawn(command, args, {
    cwd,
    stdio: 'inherit',
    shell: true
  });

  process.on('error', (error) => {
    console.error(`[${name}] ❌ Erreur:`, error.message);
  });

  process.on('exit', (code) => {
    console.log(`[${name}] Fermé (code: ${code})`);
  });

  return process;
}

// Démarrer le backend avec npm start
const backendProcess = startProcess(
  'Backend',
  'npm',
  backendDir,
  ['start']
);

// Attendre un peu avant de démarrer le frontend
setTimeout(() => {
  // Démarrer le frontend avec npm start dans son répertoire
  const frontendProcess = startProcess(
    'Frontend',
    'npm',
    frontendDir,
    ['start']
  );
}, 3000);

// Gestion de Ctrl+C
process.on('SIGINT', () => {
  console.log('\n\n[Système] Arrêt de l\'application...');
  process.exit(0);
});

console.log('\n[Système] ✓ Application lancée!');
console.log('[Système] Appuyez sur Ctrl+C pour arrêter\n');
