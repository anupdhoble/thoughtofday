// GitHub Pages has no SPA rewrites. Writing a real index.html for each route makes deep links
// and refreshes answer 200; 404.html covers everything else.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';

const ROUTES = ['explore', 'categories', 'favorites', 'history', 'settings', 'thought', 'wallpaper', 'manage'];
for (const route of ROUTES) {
  mkdirSync(`dist/${route}`, { recursive: true });
  copyFileSync('dist/index.html', `dist/${route}/index.html`);
}
copyFileSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
