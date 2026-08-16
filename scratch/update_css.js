const fs = require('fs');
const path = require('path');

const cssPath = path.join('c:', 'AssetFlow', 'asset', 'src', 'app', 'globals.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Replace the root variables block
const newRoot = `:root {
  --canvas: #F8FAFC;
  --surface: #FFFFFF;
  --sidebar: #0F172A;
  --sidebar-muted: #1E293B;
  --primary: #2563EB;
  --primary-dark: #1D4ED8;
  --text: #0F172A;
  --muted-text: #64748B;
  --border: #E2E8F0;
  --subtle: #F1F5F9;
  
  --radius: 4px;
  --radius-sm: 4px;

  --positive-bg: #e4ece8;
  --positive-text: #1d6a50;
  --info-bg: #e2eaef;
  --info-text: #124e66;
  --warn-bg: #f0ede2;
  --warn-text: #8a7a52;
  --danger-bg: #f3e6e3;
  --danger-text: #9a4b44;
  --danger-strong: #c03c34;
}`;

css = css.replace(/:root\s*\{[^}]+\}/, newRoot);

// Mapping old variables to new ones
// Be careful with --mist, as it was used for both backgrounds and borders.
// Background uses var(--mist) -> var(--canvas)
// Border uses var(--mist) -> var(--border)
// For simplicity, let's map:
css = css.replace(/var\(--ink\)/g, 'var(--text)');
css = css.replace(/var\(--ink-soft\)/g, 'var(--muted-text)');
css = css.replace(/var\(--slate\)/g, 'var(--sidebar-muted)');
css = css.replace(/var\(--teal\)/g, 'var(--primary)');
css = css.replace(/var\(--sage\)/g, 'var(--muted-text)');
css = css.replace(/var\(--sage-deep\)/g, 'var(--muted-text)');
css = css.replace(/var\(--white\)/g, 'var(--surface)');
css = css.replace(/var\(--panel\)/g, 'var(--subtle)');
css = css.replace(/var\(--line\)/g, 'var(--border)');
css = css.replace(/var\(--mist-deep\)/g, 'var(--border)');

// Handle --mist specifically
// If it's used in background, replace with var(--canvas). If in border, var(--border).
css = css.replace(/background:\s*var\(--mist\)/g, 'background: var(--canvas)');
css = css.replace(/background-color:\s*var\(--mist\)/g, 'background-color: var(--canvas)');
css = css.replace(/border:\s*([^;]+)\s*var\(--mist\)/g, 'border: $1 var(--border)');
css = css.replace(/border-color:\s*var\(--mist\)/g, 'border-color: var(--border)');
css = css.replace(/color:\s*var\(--mist\)/g, 'color: var(--canvas)'); // Usually in sidebar for text

// Sidebar specific fixes
css = css.replace(/\.admin-sidebar\s*\{[\s\S]*?\}/, match => {
  return match.replace(/background:\s*var\(--text\)/, 'background: var(--sidebar)')
              .replace(/color:\s*var\(--canvas\)/, 'color: var(--subtle)');
});

css = css.replace(/\.admin-sidebar-brand\s*\{[\s\S]*?\}/, match => {
  return match.replace(/color:\s*var\(--surface\)/, 'color: var(--surface)'); // surface is white, good
});

css = css.replace(/\.admin-nav-link\s*\{[\s\S]*?\}/, match => {
  return match.replace(/color:\s*var\(--canvas\)/, 'color: var(--subtle)');
});

// Remove gradients, glassmorphism, heavy shadows from auth pages
// Look for .auth-page-wrapper
css = css.replace(/\.auth-page-wrapper\s*\{[\s\S]*?\}/, `.auth-page-wrapper {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--canvas);
  padding: 2rem 1rem;
}`);

// Look for .auth-card
css = css.replace(/\.auth-card\s*\{[\s\S]*?\}/, `.auth-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 2.5rem;
  width: 100%;
  max-width: 440px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}`);

// Remove .auth-card:hover
css = css.replace(/\.auth-card:hover\s*\{[\s\S]*?\}/, '');

// .auth-title
css = css.replace(/\.auth-title\s*\{[\s\S]*?\}/, `.auth-title {
  font-size: 1.6rem;
  font-weight: 700;
  text-align: center;
  margin-bottom: 0.4rem;
  color: var(--text);
  letter-spacing: -0.02em;
}`);

// .auth-subtitle
css = css.replace(/\.auth-subtitle\s*\{[\s\S]*?\}/, `.auth-subtitle {
  text-align: center;
  color: var(--muted-text);
  margin-bottom: 2rem;
  font-size: 0.95rem;
}`);

css = css.replace(/\.auth-subtitle\s*a\s*\{[\s\S]*?\}/, `.auth-subtitle a {
  color: var(--primary);
  font-weight: 600;
  text-decoration: none;
}`);

css = css.replace(/\.auth-subtitle\s*a:hover\s*\{[\s\S]*?\}/, `.auth-subtitle a:hover {
  text-decoration: underline;
}`);

// .auth-input
css = css.replace(/\.auth-input\s*\{[\s\S]*?\}/, `.auth-input {
  width: 100%;
  padding: 0.7rem 0.85rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 0.95rem;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}`);

// .auth-input:focus
css = css.replace(/\.auth-input:focus\s*\{[\s\S]*?\}/, `.auth-input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}`);

// .auth-button
css = css.replace(/\.auth-button\s*\{[\s\S]*?\}/, `.auth-button {
  margin-top: 0.5rem;
  padding: 0.7rem 1rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--primary);
  background: var(--primary);
  color: var(--surface);
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  transition: background 0.15s, border-color 0.15s;
}`);

// .auth-button:hover
css = css.replace(/\.auth-button:hover\s*\{[\s\S]*?\}/, `.auth-button:hover {
  background: var(--primary-dark);
  border-color: var(--primary-dark);
}`);

fs.writeFileSync(cssPath, css);
console.log('done');
