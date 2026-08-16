const fs = require('fs');
const path = require('path');

const cssPath = path.join('c:', 'AssetFlow', 'asset', 'src', 'app', 'globals.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Replace remaining rgba values and --info-text
css = css.replace(/--info-text:\s*#124e66;/g, '--info-text: #1D4ED8;');
css = css.replace(/--info-bg:\s*#e2eaef;/g, '--info-bg: #EFF6FF;');
css = css.replace(/rgba\(18,\s*78,\s*102,\s*0\.12\)/g, 'rgba(37, 99, 235, 0.12)'); // old teal focus ring
css = css.replace(/rgba\(33,\s*42,\s*49,\s*0\.06\)/g, 'rgba(15, 23, 42, 0.05)'); // old ink shadow

fs.writeFileSync(cssPath, css);
console.log('done');
