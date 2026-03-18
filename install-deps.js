const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const rootDir = __dirname;
const backendDir = path.join(rootDir, 'backend');
const frontendDir = path.join(rootDir, 'frontend');

console.log('Installing dependencies...\n');

try {
  // Install backend dependencies
  console.log('📦 Installing backend dependencies...');
  execSync('npm install', { cwd: backendDir, stdio: 'inherit' });
  console.log('✓ Backend dependencies installed\n');

  // Install frontend dependencies
  console.log('📦 Installing frontend dependencies...');
  execSync('npm install', { cwd: frontendDir, stdio: 'inherit' });
  console.log('✓ Frontend dependencies installed\n');

  console.log('✓ All dependencies installed successfully!');
  console.log('\nYou can now run: npm run dev');
} catch (error) {
  console.error('❌ Error installing dependencies:', error.message);
  process.exit(1);
}
