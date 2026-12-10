const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const newsDirectory = path.join(root, 'file', 'news');
const pageDirectory = path.join(root, 'page');
const templatePath = path.join(pageDirectory, 'news.html');
const indexPath = path.join(newsDirectory, 'new_index.json');
const siteUrl = new URL(process.env.SITE_URL || 'https://informaticon2025-creator.github.io/LearnCPNB/');
siteUrl.pathname = `${siteUrl.pathname.replace(/\/+$/, '')}/`;
const shareImagePath = path.join(root, 'assets', 'IMGCMP.jpg');
const shareImageUrl = new URL('assets/IMGCMP.jpg', siteUrl);

if (!['http:', 'https:'].includes(siteUrl.protocol)) {
  throw new Error('SITE_URL debe usar HTTP o HTTPS.');
}
if (!fs.existsSync(shareImagePath)) {
  throw new Error('No se encontró assets/IMGCMP.jpg para las vistas previas de noticias.');
}

function escapeAttribute(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceMeta(html, selector, replacement) {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`<meta ${escapedSelector} content="[^"]*">`);
  if (!pattern.test(html)) {
    throw new Error(`No se encontró el metadato ${selector} en page/news.html.`);
  }
  return html.replace(pattern, `<meta ${selector} content="${escapeAttribute(replacement)}">`);
}

const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
if (!index || !Array.isArray(index.ids)) {
  throw new Error('file/news/new_index.json debe contener una lista "ids".');
}

const template = fs.readFileSync(templatePath, 'utf8');
const uniqueIds = [...new Set(index.ids)];
uniqueIds.forEach(id => {
  if (!Number.isSafeInteger(id) || id < 1 || id > 999) {
    throw new Error(`ID de noticia inválido en new_index.json: ${id}`);
  }

  const filename = `new_${String(id).padStart(2, '0')}.json`;
  const item = JSON.parse(fs.readFileSync(path.join(newsDirectory, filename), 'utf8'));
  if (
    !item ||
    typeof item.titulo !== 'string' ||
    typeof item.descripcion !== 'string' ||
    (item.img !== undefined && typeof item.img !== 'string')
  ) {
    throw new Error(`El archivo ${filename} no contiene título, descripción e imagen válidos.`);
  }

  if (item.img) {
    const articleImageUrl = new URL(item.img);
    if (!['http:', 'https:'].includes(articleImageUrl.protocol)) {
      throw new Error(`La noticia ${id} tiene una URL de imagen inválida.`);
    }
  }

  const pageName = `noticia-${id}.html`;
  const canonicalUrl = new URL(`page/${pageName}`, siteUrl);
  let html = template;
  html = replaceMeta(html, 'name="description"', item.descripcion);
  html = replaceMeta(html, 'property="og:title"', item.titulo);
  html = replaceMeta(html, 'property="og:description"', item.descripcion);
  html = replaceMeta(html, 'property="og:image"', shareImageUrl.href);
  html = replaceMeta(html, 'property="og:image:secure_url"', shareImageUrl.href);
  html = replaceMeta(html, 'property="og:image:alt"', 'Tu Aprendes Funcionario - Noticia de hoy');
  html = replaceMeta(html, 'property="og:url"', canonicalUrl.href);
  html = replaceMeta(html, 'name="twitter:title"', item.titulo);
  html = replaceMeta(html, 'name="twitter:description"', item.descripcion);
  html = replaceMeta(html, 'name="twitter:image"', shareImageUrl.href);
  html = replaceMeta(html, 'name="twitter:image:alt"', 'Tu Aprendes Funcionario - Noticia de hoy');
  html = html.replace(
    /<title>[^<]*<\/title>/,
    `<title>${escapeAttribute(`${item.titulo} | Tu learn | CPNB`)}</title>`
  );
  html = html.replace(
    /<link rel="canonical" href="[^"]*">/,
    `<link rel="canonical" href="${escapeAttribute(canonicalUrl.href)}">`
  );

  fs.writeFileSync(path.join(pageDirectory, pageName), html);
});

console.log(`Se generaron ${uniqueIds.length} páginas de noticias.`);
