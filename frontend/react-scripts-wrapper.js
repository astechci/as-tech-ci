#!/usr/bin/env node
// Wrapper pour react-scripts pour contourner les problèmes Windows/npm

const path = require('path');
const spawn = require('child_process').spawn;

// Obtenir les arguments (en excluant le chemin du node et du script)
const args = process.argv.slice(2);

// Chemin vers react-scripts
const reactScriptsPath = path.join(__dirname, 'node_modules', '.bin', 'react-scripts.js');

// Démarrer react-scripts
const child = spawn('node', [reactScriptsPath, ...args], {
  stdio: 'inherit',
  shell: false
});

child.on('exit', (code) => {
  process.exit(code);
});
