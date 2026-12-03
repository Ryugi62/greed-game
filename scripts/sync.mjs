// Copies pure game code into public/core so the browser imports the same modules the tests cover.
import { cpSync, rmSync, mkdirSync, copyFileSync } from 'node:fs';
rmSync('public/core', { recursive: true, force: true });
mkdirSync('public/core', { recursive: true });
cpSync('src/domain', 'public/core/domain', { recursive: true });
cpSync('src/application', 'public/core/application', { recursive: true });
mkdirSync('public/vendor', { recursive: true });
copyFileSync('node_modules/peerjs/dist/peerjs.min.js', 'public/vendor/peerjs.min.js');
console.log('synced');
