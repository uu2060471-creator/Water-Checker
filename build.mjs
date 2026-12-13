// Inlines the compiled app and styles into www/index.html and copies vendored libraries (works offline).
import fs from 'fs';
const read = f => fs.readFileSync(f, 'utf8');
const eng = read('build/engine.js'), app = read('build/app.js'), css = read('styles.css');
for (const s of [eng, app]) if (s.includes('</script')) throw new Error('script contains </script');
fs.mkdirSync('www/vendor', { recursive: true });
for (const f of ['react.js', 'react-dom.js', 'pdf-lib.min.js']) fs.copyFileSync(f, 'www/vendor/' + f);
if (fs.existsSync('splash_logo.png')) fs.copyFileSync('splash_logo.png', 'www/splash_logo.png');
const splashCss = `
#splash{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#F4FAFC;transition:opacity .6s ease,visibility .6s}
#splash.hide{opacity:0;visibility:hidden}
#splash .logo-wrap{position:relative;width:200px;height:200px;display:grid;place-items:center}
#splash img{width:200px;height:200px;border-radius:34px;animation:sp-in .9s cubic-bezier(.2,1.5,.4,1) both;box-shadow:0 18px 40px -16px rgba(6,46,72,.5)}
#splash .rings i{position:absolute;inset:0;border-radius:42px;border:3px solid #12AFAA;opacity:0;animation:sp-ring 2.2s ease-out .5s infinite}
#splash .rings i:nth-child(2){animation-delay:1.1s}
#splash .rings i:nth-child(3){animation-delay:1.7s}
#splash h1{margin:6px 0 0;font:700 28px Sora,system-ui,sans-serif;letter-spacing:-.02em;color:#062E48;animation:sp-up .7s ease .6s both}
#splash h1 b{color:#12AFAA;font-weight:700}
#splash p{margin:0;font:500 14px Manrope,system-ui,sans-serif;color:#557183;animation:sp-up .7s ease .8s both}
#splash .bar{width:160px;height:6px;border-radius:99px;background:#D3E3EA;overflow:hidden;margin-top:12px;animation:sp-up .5s ease 1s both}
#splash .bar span{display:block;height:100%;width:100%;border-radius:99px;background:linear-gradient(90deg,#0B7FA6,#12AFAA);transform:translateX(-100%);animation:sp-fill 1.5s ease-in-out 1s forwards}
@keyframes sp-in{from{opacity:0;transform:scale(.55) rotate(-6deg)}to{opacity:1;transform:none}}
@keyframes sp-ring{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(1.9)}}
@keyframes sp-up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes sp-fill{to{transform:none}}
@media (prefers-reduced-motion:reduce){#splash *{animation-duration:.01ms!important;animation-delay:0s!important}}
`;
const splashHtml = `<div id="splash"><div class="logo-wrap"><div class="rings"><i></i><i></i><i></i></div><img src="splash_logo.png" alt=""></div><h1>Water <b>Checker</b></h1><p>Smart water quality analyzer</p><div class="bar"><span></span></div></div>`;
const splashJs = `<script>setTimeout(function(){var s=document.getElementById('splash');if(!s)return;s.classList.add('hide');setTimeout(function(){s.remove()},700)},2700)</script>`;
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#062E48"><title>Water Checker</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sora:wght@500;600;700&family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap">
<style>:root{color-scheme:light}body{margin:0;-webkit-tap-highlight-color:transparent}[hidden]{display:none!important}img{max-width:100%}
${css}${splashCss}</style></head><body>
${splashHtml}
<div id="root"></div>
<script src="vendor/react.js"></script><script src="vendor/react-dom.js"></script><script src="vendor/pdf-lib.min.js"></script><script src="vendor/ble-bridge.js"></script>
<script>${eng}</script>
<script>${app}</script>
${splashJs}
</body></html>`;
fs.writeFileSync('www/index.html', html); console.log('www/index.html', html.length, 'bytes');
