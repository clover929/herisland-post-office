import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const layout = read('src/layout.html');
const css = read('src/styles.css');
const arrivalCss = read('src/arrival.css');
const diaryCss = read('src/diary.css');
const cabinCss = read('src/cabin.css');
const license = read('src/assets/LICENSE');
const cover = readFileSync(new URL('src/assets/island-welcome.webp', import.meta.url)).toString('base64');
const js = execFileSync('esbuild', [
  'src/main.js', '--bundle', '--format=iife', '--target=es2022', '--minify', '--legal-comments=none', '--loader:.mp3=dataurl',
], { cwd: root, encoding: 'utf8', maxBuffer: 12 * 1024 * 1024 }).replace(/<\/script/gi, '<\\/script');
const html = layout
  .replace('<link rel="stylesheet" href="./styles.css">', () => '<style>\n' + css + '</style>')
  .replace('<link rel="stylesheet" href="./arrival.css">', () => '<style>\n' + arrivalCss + '</style>')
  .replace('<link rel="stylesheet" href="./diary.css">', () => '<style>\n' + diaryCss + '</style>')
  .replace('<link rel="stylesheet" href="./cabin.css">', () => '<style>\n' + cabinCss + '</style>')
  .replace('src="./assets/island-welcome.webp"', () => 'src="data:image/webp;base64,' + cover + '"')
  .replace('<script type="module" src="./main.js"></script>', () => '<!-- Three.js 0.180.0\n' + license + '\n-->\n<script>\n' + js + '</script>');
mkdirSync(new URL('dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('dist/index.html', import.meta.url), html);
copyFileSync(new URL('src/assets/audio/SOURCES.md', import.meta.url), new URL('dist/audio-credits.md', import.meta.url));
