// Inlines the compiled app and styles into www/index.html and copies vendored libraries (works offline).
import fs from 'fs';
const read = f => fs.readFileSync(f, 'utf8');
const eng = read('build/engine.js'), app = read('build/app.js'), css = read('src/styles.css');
for (const s of [eng, app]) if (s.includes('</script')) throw new Error('script contains </script');
fs.mkdirSync('www/vendor', { recursive: true });
for (const f of fs.readdirSync('vendor')) if (!fs.existsSync('www/vendor/' + f) || f !== 'ble-bridge.js') fs.copyFileSync('vendor/' + f, 'www/vendor/' + f);
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#062E48"><title>AquaCheck AI</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sora:wght@500;600;700&family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap">
<style>:root{color-scheme:light}body{margin:0;-webkit-tap-highlight-color:transparent}[hidden]{display:none!important}img{max-width:100%}
${css}</style></head><body>
<div id="root"></div>
<script src="vendor/react.js"></script><script src="vendor/react-dom.js"></script><script src="vendor/pdf-lib.min.js"></script><script src="vendor/ble-bridge.js"></script>
<script>${eng}</script>
<script>${app}</script>
</body></html>`;
fs.writeFileSync('www/index.html', html); console.log('www/index.html', html.length, 'bytes');
