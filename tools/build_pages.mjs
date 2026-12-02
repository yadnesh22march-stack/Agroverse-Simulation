import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
const docsDir = path.join(root, 'docs');

console.log('Building AgroVerse VR for GitHub Pages (/Agroverse-Simulation/)...');
execSync('npx vite build --outDir docs --emptyOutDir --mode pages', {
  cwd: root,
  stdio: 'inherit'
});

// Remove monolithic unused Untitled.glb (350 MB > GitHub 100 MB limit)
const unusedGlb = path.join(docsDir, 'models', 'Untitled.glb');
if (fs.existsSync(unusedGlb)) {
  fs.rmSync(unusedGlb, { force: true });
  console.log('Removed unused docs/models/Untitled.glb (350 MB).');
}

// Disable Jekyll so static assets & underscore/asset hashes serve reliably
fs.writeFileSync(path.join(docsDir, '.nojekyll'), '', 'utf8');
console.log('Created docs/.nojekyll');
