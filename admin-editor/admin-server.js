const http = require('node:http');
const { randomUUID } = require('node:crypto');
const { execFile } = require('node:child_process');
const { readFile } = require('node:fs/promises');
const { isAbsolute, join } = require('node:path');

const HOST = '127.0.0.1';
const PORT = Number(process.env.ADMIN_EDITOR_PORT || 4177);
const OWNER = 'informaticon2025-creator';
const REPO = 'LearnCPNB';
const BRANCH = 'main';
const GITHUB_API = 'https://api.github.com';
const ADMIN_DIR = __dirname;
const MAX_BODY_BYTES = 1024 * 1024;
const PROMOTION_INDEX_PATH = 'file/news/promo_index.json';
const REGISTRATION_REGISTRY_PATH = 'file/notRepeatUser.json';
const catalogs = {
  news: { label: 'Noticias', directory: 'file/news', prefix: 'new', indexPath: 'file/news/new_index.json' },
  promotions: { label: 'Promociones', directory: 'file/news', prefix: 'promo' },
  laws: { label: 'Leyes', directory: 'file/gacetas', prefix: 'ley', indexPath: 'file/gacetas/ley_index.json' },
  functions: { label: 'Funciones', directory: 'file/funcion', prefix: 'fuc', indexPath: 'file/funcion/fuc_index.json' },
  guides: { label: 'Guías', directory: 'file/guias', prefix: 'guia', indexPath: 'file/guias/guia_index.json' }
};

let githubToken = null;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(JSON.stringify(value));
}

function assertLocalRequest(request) {
  const host = request.headers.host;
  if (host !== `${HOST}:${PORT}` && host !== `localhost:${PORT}`) {
    throw new HttpError(403, 'Solo se aceptan conexiones locales.');
  }

  const origin = request.headers.origin;
  if (request.method !== 'GET' && request.url.startsWith('/api/') && !origin) {
    throw new HttpError(403, 'La solicitud debe originarse en este editor local.');
  }
  if (origin && origin !== `http://${host}`) {
    throw new HttpError(403, 'La solicitud debe originarse en este editor local.');
  }
}

async function readJsonBody(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'El contenido supera el límite permitido.');
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'La solicitud no contiene JSON válido.');
  }
}

function getCatalog(type) {
  const catalog = catalogs[type];
  if (!catalog) throw new HttpError(400, 'Selecciona una colección válida.');
  return catalog;
}

function getResourcePattern(catalog) {
  return new RegExp(`^${catalog.directory}/${catalog.prefix}_(\\d{2,})\\.json$`);
}

function getResourceNumber(path, catalog) {
  const match = getResourcePattern(catalog).exec(path);
  if (!match) throw new HttpError(400, 'La ruta del archivo no pertenece a esta colección.');
  const number = Number(match[1]);
  if (!Number.isSafeInteger(number) || number < 1 || number > 999) {
    throw new HttpError(400, 'El número del archivo debe estar entre 1 y 999.');
  }
  return number;
}

function resourcePath(catalog, number) {
  return `${catalog.directory}/${catalog.prefix}_${String(number).padStart(2, '0')}.json`;
}

function isValidDate(value) {
  if (typeof value !== 'string') return false;
  const dayFirst = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const iso = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dayFirst && !iso) return false;
  const year = Number(dayFirst ? dayFirst[3] : iso[1]);
  const month = Number(dayFirst ? dayFirst[2] : iso[2]);
  const day = Number(dayFirst ? dayFirst[1] : iso[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

function validateResource(type, item, number) {
  const fail = message => {
    throw new HttpError(400, `${catalogs[type].label} ${number}: ${message}`);
  };
  if (!item || Array.isArray(item) || typeof item !== 'object') {
    fail('el archivo debe contener un objeto JSON.');
  }

  if (type === 'news') {
    if (
      ['titulo', 'fecha', 'descripcion'].some(key => typeof item[key] !== 'string') ||
      isValidDate(item.fecha) === false ||
      (item.img !== undefined && typeof item.img !== 'string') ||
      (item.iframe !== undefined && typeof item.iframe !== 'string') ||
      (!item.img?.trim() && !item.iframe?.trim()) ||
      (item.link !== undefined && typeof item.link !== 'string') ||
      (item.contenido !== undefined && typeof item.contenido !== 'string')
    ) {
      fail('incluye titulo, fecha válida, descripcion y una URL en img (imagen) o iframe (video).');
    }
    return;
  }

  if (type === 'promotions') {
    if (
      ['titulo', 'descripcion', 'enlace', 'textoBoton'].some(key => typeof item[key] !== 'string') ||
      typeof item.categoria !== 'string' ||
      !item.categoria.trim() ||
      item.categoria.trim().length > 80 ||
      (item.fecha !== undefined && !isValidDate(item.fecha))
    ) {
      fail('incluye titulo, descripcion, categoria, enlace y textoBoton; la categoría debe tener hasta 80 caracteres y fecha es opcional.');
    }
    return;
  }

  if (type === 'laws') {
    if (
      ['titulo', 'subtitulo', 'descripcion'].some(key => typeof item[key] !== 'string' || !item[key].trim()) ||
      !Array.isArray(item.articulos) ||
      item.articulos.some(article =>
        !article ||
        ['number', 'title', 'text'].some(key => typeof article[key] !== 'string')
      )
    ) {
      fail('incluye titulo, subtitulo, descripcion y una lista articulos con number, title y text.');
    }
    return;
  }

  if (type === 'guides') {
    let url;
    try {
      url = new URL(item.enlace, 'http://localhost');
    } catch {
      fail('incluye un titulo y un enlace válido.');
    }
    if (
      typeof item.titulo !== 'string' || !item.titulo.trim() ||
      typeof item.enlace !== 'string' || !item.enlace.trim() ||
      !['http:', 'https:'].includes(url.protocol)
    ) {
      fail('incluye un titulo y un enlace HTTP, HTTPS o una ruta local válida.');
    }
    return;
  }

  const allowedTypes = ['claves', 'documento', 'actas', 'procedimiento', 'updf', 'updfm'];
  const categoriesAreValid = Array.isArray(item.categoria) &&
    item.categoria.every(category =>
      category &&
      typeof category.nombre === 'string' &&
      Array.isArray(category.subcategorias) &&
      category.subcategorias.every(subcategory =>
        subcategory &&
        typeof subcategory.nombre === 'string' &&
        Array.isArray(subcategory.articulos) &&
        subcategory.articulos.every(article =>
          article &&
          typeof article.numART === 'string' &&
          typeof article.tituloART === 'string' &&
          typeof article.parrafoART === 'string' &&
          (article.imgART === undefined || typeof article.imgART === 'string')
        )
      )
    );
  if (
    typeof item.titulo !== 'string' || !item.titulo.trim() ||
    typeof item.num !== 'string' || !item.num.trim() ||
    !allowedTypes.includes(item.tipo) ||
    !categoriesAreValid
  ) {
    fail('incluye titulo, num, tipo permitido y categoria con subcategorias y articulos.');
  }
}

function requireToken() {
  if (!githubToken) throw new HttpError(401, 'Conecta primero una cuenta de GitHub.');
}

function encodedPath(path) {
  return path.split('/').map(encodeURIComponent).join('/');
}

async function githubRequest(path, options = {}) {
  requireToken();
  const response = await fetch(`${GITHUB_API}${path}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${githubToken}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const status = response.status === 409 ? 409 : response.status === 404 ? 404 : 502;
    const details = response.status === 403
      ? 'GitHub rechazó el acceso. Comprueba que el token tenga permiso Contents: Read and write.'
      : response.status === 404
        ? 'No se encontró el repositorio o archivo. Comprueba que el token tenga acceso.'
        : response.status === 409
          ? 'El archivo cambió en GitHub desde que lo abriste. Recarga el contenido antes de guardar.'
          : `GitHub respondió ${response.status}: ${body.message || 'error inesperado'}`;
    throw new HttpError(status, details);
  }
  return body;
}

function normalizeRegistrationEntries(entries, label) {
  if (!Array.isArray(entries)) {
    throw new HttpError(502, `El campo ${label} de notRepeatUser.json debe ser una lista.`);
  }

  return entries.flatMap(entry => {
    if (
      !entry ||
      typeof entry.email !== 'string' ||
      (entry.phone !== undefined && typeof entry.phone !== 'string') ||
      (entry.firstName !== undefined && typeof entry.firstName !== 'string') ||
      (entry.lastName !== undefined && typeof entry.lastName !== 'string')
    ) {
      throw new HttpError(502, `Hay una entrada inválida en ${label} de notRepeatUser.json.`);
    }

    const email = entry.email.trim().toLowerCase();
    const firstName = typeof entry.firstName === 'string' ? entry.firstName.trim() : '';
    const lastName = typeof entry.lastName === 'string' ? entry.lastName.trim() : '';
    if (!email) return [];
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      firstName.length > 40 ||
      lastName.length > 40
    ) {
      throw new HttpError(502, `Hay un correo o nombre inválido en ${label} de notRepeatUser.json.`);
    }
    return [{
      email,
      ...(firstName ? { firstName } : {}),
      ...(lastName ? { lastName } : {})
    }];
  });
}

function normalizeAppMessages(messages) {
  if (!Array.isArray(messages)) {
    throw new HttpError(502, 'El campo messages de notRepeatUser.json debe ser una lista.');
  }
  return messages.map(message => {
    if (
      !message ||
      typeof message.id !== 'string' ||
      typeof message.title !== 'string' ||
      typeof message.body !== 'string' ||
      typeof message.createdAt !== 'string' ||
      !message.id.trim() ||
      !message.title.trim() ||
      !message.body.trim() ||
      message.title.length > 100 ||
      message.body.length > 1000 ||
      !Number.isFinite(Date.parse(message.createdAt))
    ) {
      throw new HttpError(502, 'Hay un mensaje inválido en notRepeatUser.json.');
    }
    return {
      id: message.id,
      title: message.title.trim(),
      body: message.body.trim(),
      createdAt: message.createdAt
    };
  });
}

async function getRegistrationRegistry() {
  const file = await githubRequest(
    `/repos/${OWNER}/${REPO}/contents/${encodedPath(REGISTRATION_REGISTRY_PATH)}?ref=${encodeURIComponent(BRANCH)}`
  );
  if (file.encoding !== 'base64' || typeof file.content !== 'string' || typeof file.sha !== 'string') {
    throw new HttpError(502, 'GitHub no entregó notRepeatUser.json en el formato esperado.');
  }

  let parsed;
  try {
    parsed = JSON.parse(Buffer.from(file.content.replace(/\s/g, ''), 'base64').toString('utf8'));
  } catch {
    throw new HttpError(502, 'notRepeatUser.json contiene JSON inválido.');
  }
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.users)) {
    throw new HttpError(502, 'notRepeatUser.json debe tener version 1 y una lista users.');
  }

  return {
    sha: file.sha,
    records: {
      version: 1,
      users: normalizeRegistrationEntries(parsed.users, 'users'),
      denied: normalizeRegistrationEntries(parsed.denied === undefined ? [] : parsed.denied, 'denied'),
      messages: normalizeAppMessages(parsed.messages === undefined ? [] : parsed.messages)
    }
  };
}

async function saveRegistrationRegistry(records, sha, message) {
  const saved = await githubRequest(
    `/repos/${OWNER}/${REPO}/contents/${encodedPath(REGISTRATION_REGISTRY_PATH)}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        message,
        content: Buffer.from(`${JSON.stringify(records, null, 2)}\n`, 'utf8').toString('base64'),
        branch: BRANCH,
        sha
      })
    }
  );
  return {
    path: REGISTRATION_REGISTRY_PATH,
    commit: saved.commit?.html_url || ''
  };
}

async function saveRegistrationDecision(body) {
  if (!body || !['approve', 'deny', 'remove'].includes(body.action)) {
    throw new HttpError(400, 'Selecciona aprobar, negar o quitar una cuenta.');
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
  const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    (body.action !== 'remove' && (
      !firstName ||
      firstName.length > 40 ||
      !lastName ||
      lastName.length > 40
    ))
  ) {
    throw new HttpError(400, 'Ingresa un correo, nombre y apellidos válidos.');
  }

  const { records, sha } = await getRegistrationRegistry();
  const isSameAccount = record => record.email === email;
  if (body.action === 'approve') {
    records.users = records.users.filter(record => !isSameAccount(record));
    records.users.push({ email, firstName, lastName });
    records.denied = records.denied.filter(record => !isSameAccount(record));
  } else if (body.action === 'deny') {
    records.users = records.users.filter(record => !isSameAccount(record));
    records.denied = records.denied.filter(record => !isSameAccount(record));
    records.denied.push({ email, firstName, lastName });
  } else {
    const remainingUsers = records.users.filter(record => !isSameAccount(record));
    if (remainingUsers.length === records.users.length) {
      throw new HttpError(404, 'La cuenta ya no está en la lista de aprobados.');
    }
    records.users = remainingUsers;
  }

  const message = body.action === 'approve'
    ? 'Aprobar cuenta LearnPNB'
    : body.action === 'deny'
      ? 'Negar solicitud de cuenta LearnPNB'
      : 'Quitar cuenta de la lista de aprobados LearnPNB';
  return saveRegistrationRegistry(records, sha, message);
}

async function updateAppMessage(body) {
  if (!body || !['publish', 'delete'].includes(body.action)) {
    throw new HttpError(400, 'Selecciona publicar o eliminar un mensaje.');
  }

  const { records, sha } = await getRegistrationRegistry();
  if (body.action === 'publish') {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const text = typeof body.body === 'string' ? body.body.trim() : '';
    if (!title || title.length > 100 || !text || text.length > 1000) {
      throw new HttpError(400, 'El título es obligatorio (máximo 100 caracteres) y el mensaje debe tener hasta 1000 caracteres.');
    }
    records.messages.unshift({
      id: randomUUID(),
      title,
      body: text,
      createdAt: new Date().toISOString()
    });
    records.messages = records.messages.slice(0, 30);
    return saveRegistrationRegistry(records, sha, 'Publicar mensaje de LearnPNB');
  }

  const id = typeof body.id === 'string' ? body.id.trim() : '';
  const remainingMessages = records.messages.filter(message => message.id !== id);
  if (!id || remainingMessages.length === records.messages.length) {
    throw new HttpError(404, 'El mensaje ya no existe.');
  }
  records.messages = remainingMessages;
  return saveRegistrationRegistry(records, sha, 'Eliminar mensaje de LearnPNB');
}

async function readRecoveryCodes() {
  let file;
  try {
    file = await readFile(join(ADMIN_DIR, 'dxcode.txt'), 'utf8');
  } catch {
    throw new HttpError(500, 'No se pudo leer admin-editor/dxcode.txt.');
  }
  const codes = file.split(/\r?\n/).map(code => code.trim()).filter(Boolean);
  if (!codes.length || codes.some(code => !/^dx[A-Za-z0-9]{8}$/.test(code))) {
    throw new HttpError(500, 'dxcode.txt no contiene códigos de recuperación válidos.');
  }
  return codes;
}

async function listFiles(type, ref = BRANCH) {
  const catalog = getCatalog(type);
  const directory = await githubRequest(
    `/repos/${OWNER}/${REPO}/contents/${encodedPath(catalog.directory)}?ref=${encodeURIComponent(ref)}`
  );
  if (!Array.isArray(directory)) throw new HttpError(502, 'GitHub no devolvió una lista de archivos.');
  const pattern = new RegExp(`^${catalog.prefix}_(\\d{2,})\\.json$`);
  return directory
    .filter(file => file.type === 'file' && pattern.test(file.name))
    .map(file => ({
      number: Number(pattern.exec(file.name)[1]),
      path: `${catalog.directory}/${file.name}`,
      sha: file.sha
    }))
    .sort((first, second) => first.number - second.number);
}

async function getResources(type, files = null, ref = BRANCH) {
  const entries = files || await listFiles(type, ref);
  const resources = await Promise.all(entries.map(async file => {
    const result = await githubRequest(
      `/repos/${OWNER}/${REPO}/contents/${encodedPath(file.path)}?ref=${encodeURIComponent(ref)}`
    );
    if (result.encoding !== 'base64' || typeof result.content !== 'string') {
      throw new HttpError(502, `GitHub no entregó el contenido de ${file.path} en formato esperado.`);
    }
    const content = Buffer.from(result.content.replace(/\s/g, ''), 'base64').toString('utf8');
    let item;
    try {
      item = JSON.parse(content);
    } catch {
      throw new HttpError(502, `${file.path} contiene JSON inválido y no puede abrirse en el editor.`);
    }
    if (
      type === 'promotions' &&
      item &&
      !Array.isArray(item) &&
      typeof item === 'object' &&
      (typeof item.categoria !== 'string' || !item.categoria.trim())
    ) {
      const localCategory = await getLocalPromotionCategory(file.number);
      if (localCategory) item.categoria = localCategory;
    }
    return { ...file, content: JSON.stringify(item, null, 2) };
  }));
  return resources;
}

async function getLocalPromotionCategory(number) {
  const filename = join(
    ADMIN_DIR,
    '..',
    'file',
    'news',
    `promo_${String(number).padStart(2, '0')}.json`
  );
  let content;
  try {
    content = await readFile(filename, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return '';
    throw error;
  }
  const item = JSON.parse(content);
  return typeof item?.categoria === 'string' ? item.categoria.trim() : '';
}

function getPromotionSummary(id, item) {
  return {
    id,
    titulo: item.titulo,
    descripcion: item.descripcion,
    categoria: item.categoria || '',
    fecha: item.fecha || '',
    enlace: item.enlace,
    textoBoton: item.textoBoton
  };
}

async function getPromotionIndex(files, ref = BRANCH) {
  const fileNumbers = files.map(file => file.number);
  let index;
  try {
    const result = await githubRequest(
      `/repos/${OWNER}/${REPO}/contents/${encodedPath(PROMOTION_INDEX_PATH)}?ref=${encodeURIComponent(ref)}`
    );
    if (result.encoding !== 'base64' || typeof result.content !== 'string') {
      throw new HttpError(502, 'GitHub no entregó el índice de actividades en formato esperado.');
    }
    index = JSON.parse(Buffer.from(result.content.replace(/\s/g, ''), 'base64').toString('utf8'));
  } catch (error) {
    if (!(error instanceof HttpError) || error.status !== 404) throw error;
    index = { ids: fileNumbers, nextId: 1 };
  }
  if (
    !index ||
    !Array.isArray(index.ids) ||
    index.ids.some(id => !Number.isSafeInteger(id) || id < 1 || id > 999) ||
    new Set(index.ids).size !== index.ids.length ||
    (index.activities !== undefined &&
      (!Array.isArray(index.activities) ||
        index.activities.some(item =>
          !item ||
          !Number.isSafeInteger(item.id) ||
          !index.ids.includes(item.id) ||
          ['titulo', 'descripcion', 'enlace', 'textoBoton'].some(key => typeof item[key] !== 'string') ||
          (item.categoria !== undefined && typeof item.categoria !== 'string') ||
          (item.fecha !== undefined && typeof item.fecha !== 'string')
        ) ||
        new Set(index.activities.map(item => item.id)).size !== index.ids.length ||
        index.activities.length !== index.ids.length)) ||
    (index.nextId !== undefined &&
      (!Number.isSafeInteger(index.nextId) || index.nextId < 1 || index.nextId > 1000))
  ) {
    throw new HttpError(502, 'El índice de actividades contiene datos no válidos.');
  }
  const nextId = Math.max(
    index.nextId || 1,
    ...fileNumbers.map(number => number + 1)
  );
  if (nextId > 1000) throw new HttpError(400, 'Se alcanzó el límite de 999 actividades.');
  return { ids: fileNumbers, nextId, activities: index.activities };
}

async function createBranchCommit(entries, message, parentSha = null) {
  const reference = parentSha
    ? { object: { sha: parentSha } }
    : await githubRequest(`/repos/${OWNER}/${REPO}/git/ref/heads/${encodeURIComponent(BRANCH)}`);
  const parent = await githubRequest(`/repos/${OWNER}/${REPO}/git/commits/${reference.object.sha}`);
  const tree = await githubRequest(`/repos/${OWNER}/${REPO}/git/trees`, {
    method: 'POST',
    body: JSON.stringify({ base_tree: parent.tree.sha, tree: entries })
  });
  const commit = await githubRequest(`/repos/${OWNER}/${REPO}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({
      message: message.slice(0, 120),
      tree: tree.sha,
      parents: [reference.object.sha]
    })
  });
  await githubRequest(`/repos/${OWNER}/${REPO}/git/refs/heads/${encodeURIComponent(BRANCH)}`, {
    method: 'PATCH',
    body: JSON.stringify({ sha: commit.sha, force: false })
  });
  return commit;
}

function promotionIndexEntry(ids, nextId, activities) {
  return {
    path: PROMOTION_INDEX_PATH,
    mode: '100644',
    type: 'blob',
    content: `${JSON.stringify({
      ids: [...ids].sort((first, second) => first - second),
      nextId,
      activities: [...activities].sort((first, second) => first.id - second.id)
    }, null, 2)}\n`
  };
}

function resourceIndexEntry(indexPath, ids) {
  return {
    path: indexPath,
    mode: '100644',
    type: 'blob',
    content: `${JSON.stringify({
      ids: [...ids].sort((first, second) => first - second)
    }, null, 2)}\n`
  };
}

async function saveIndexedResource(body, catalog, parsed, files, existing, number, parentSha) {
  const ids = new Set(files.map(file => file.number));
  ids.add(number);
  const commit = await createBranchCommit([
    {
      path: body.path,
      mode: '100644',
      type: 'blob',
      content: `${JSON.stringify(parsed, null, 2)}\n`
    },
    resourceIndexEntry(catalog.indexPath, ids)
  ], typeof body.message === 'string' && body.message.trim()
    ? body.message.trim()
    : `Editar ${catalog.label.toLowerCase()} desde el editor local`, parentSha);
  return { path: body.path, sha: existing?.sha, commit: commit.html_url };
}

async function savePromotionResource(body, parsed, files, existing, number, promotionIndex, parentSha) {
  const ids = new Set(files.map(file => file.number));
  ids.add(number);
  const nextId = existing ? promotionIndex.nextId : number + 1;
  const activities = promotionIndex.activities
    ? [...promotionIndex.activities]
    : (await getResources('promotions', files, parentSha)).map(resource =>
      getPromotionSummary(resource.number, JSON.parse(resource.content))
    );
  const summaryIndex = activities.findIndex(item => item.id === number);
  const summary = getPromotionSummary(number, parsed);
  if (summaryIndex === -1) activities.push(summary);
  else activities[summaryIndex] = summary;
  const content = `${JSON.stringify(parsed, null, 2)}\n`;
  const commit = await createBranchCommit([
    {
      path: body.path,
      mode: '100644',
      type: 'blob',
      content
    },
    promotionIndexEntry(ids, nextId, activities)
  ], typeof body.message === 'string' && body.message.trim()
    ? body.message.trim()
    : 'Editar promoción desde el editor local', parentSha);
  return { path: body.path, sha: existing?.sha, commit: commit.html_url };
}

async function saveResource(body) {
  const catalog = getCatalog(body.type);
  if (typeof body.content !== 'string' || body.content.length > MAX_BODY_BYTES) {
    throw new HttpError(400, 'El contenido debe ser texto JSON y no superar 1 MB.');
  }
  const number = getResourceNumber(body.path, catalog);
  let parsed;
  try {
    parsed = JSON.parse(body.content);
  } catch {
    throw new HttpError(400, 'El contenido no es JSON válido; revisa comas, comillas y llaves.');
  }
  validateResource(body.type, parsed, number);

  const commitBase = body.type === 'promotions' || catalog.indexPath
    ? await githubRequest(`/repos/${OWNER}/${REPO}/git/ref/heads/${encodeURIComponent(BRANCH)}`).then(reference => reference.object.sha)
    : BRANCH;
  const files = await listFiles(body.type, commitBase);
  const existing = files.find(file => file.path === body.path);
  const promotionIndex = body.type === 'promotions' ? await getPromotionIndex(files, commitBase) : null;
  if (existing) {
    if (typeof body.sha !== 'string' || body.sha !== existing.sha) {
      throw new HttpError(409, 'El archivo cambió en GitHub desde que lo abriste. Recarga el contenido antes de guardar.');
    }
  } else {
    const expectedNumber = promotionIndex?.nextId || (files.at(-1)?.number || 0) + 1;
    if (number !== expectedNumber || body.sha !== null) {
      throw new HttpError(409, `El siguiente archivo disponible es ${resourcePath(catalog, expectedNumber)}.`);
    }
  }

  if (body.type === 'promotions') {
    return savePromotionResource(body, parsed, files, existing, number, promotionIndex, commitBase);
  }
  if (catalog.indexPath) {
    return saveIndexedResource(body, catalog, parsed, files, existing, number, commitBase);
  }

  const payload = {
    message: typeof body.message === 'string' && body.message.trim()
      ? body.message.trim().slice(0, 120)
      : `Editar ${catalog.label.toLowerCase()} desde el editor local`,
    content: Buffer.from(`${JSON.stringify(parsed, null, 2)}\n`, 'utf8').toString('base64'),
    branch: BRANCH,
    ...(existing ? { sha: existing.sha } : {})
  };
  const result = await githubRequest(
    `/repos/${OWNER}/${REPO}/contents/${encodedPath(body.path)}`,
    { method: 'PUT', body: JSON.stringify(payload) }
  );
  return {
    path: body.path,
    sha: result.content?.sha,
    commit: result.commit?.html_url
  };
}

async function deletePromotionCategory(body) {
  if (typeof body.category !== 'string' || !body.category.trim()) {
    throw new HttpError(400, 'Selecciona una sección válida.');
  }
  const category = body.category.trim();
  const commitBase = await githubRequest(
    `/repos/${OWNER}/${REPO}/git/ref/heads/${encodeURIComponent(BRANCH)}`
  ).then(reference => reference.object.sha);
  const files = await listFiles('promotions', commitBase);
  const resources = await getResources('promotions', files, commitBase);
  const promotionIndex = await getPromotionIndex(files, commitBase);
  const matchingResources = resources.filter(resource => {
    const item = JSON.parse(resource.content);
    return typeof item.categoria === 'string' && item.categoria.trim() === category;
  });
  if (!matchingResources.length) {
    throw new HttpError(404, 'La sección ya no existe o no tiene actividades.');
  }

  const removedPaths = new Set(matchingResources.map(resource => resource.path));
  const remainingIds = promotionIndex.ids.filter(id =>
    !matchingResources.some(resource => resource.number === id)
  );
  const remainingActivities = promotionIndex.activities
    ? promotionIndex.activities.filter(item => remainingIds.includes(item.id))
    : resources
      .filter(resource => remainingIds.includes(resource.number))
      .map(resource => getPromotionSummary(resource.number, JSON.parse(resource.content)));
  const commit = await createBranchCommit([
    ...matchingResources.map(resource => ({
      path: resource.path,
      mode: '100644',
      type: 'blob',
      sha: null
    })),
    promotionIndexEntry(remainingIds, promotionIndex.nextId, remainingActivities)
  ], `Eliminar sección ${category} y sus ${matchingResources.length} actividades`, commitBase);
  return {
    category,
    count: matchingResources.length,
    paths: [...removedPaths],
    commit: commit.html_url
  };
}

async function deleteLastResource(body) {
  const catalog = getCatalog(body.type);
  const number = getResourceNumber(body.path, catalog);
  if (catalog.indexPath) {
    const commitBase = await githubRequest(
      `/repos/${OWNER}/${REPO}/git/ref/heads/${encodeURIComponent(BRANCH)}`
    ).then(reference => reference.object.sha);
    const files = await listFiles(body.type, commitBase);
    const last = files.at(-1);
    if (!last || last.path !== body.path) {
      throw new HttpError(400, 'Solo se permite eliminar el último archivo para no romper la numeración de la colección.');
    }
    if (typeof body.sha !== 'string' || body.sha !== last.sha) {
      throw new HttpError(409, 'El archivo cambió en GitHub. Recarga el contenido antes de eliminarlo.');
    }
    const ids = files.filter(file => file.number !== number).map(file => file.number);
    const commit = await createBranchCommit([
      { path: body.path, mode: '100644', type: 'blob', sha: null },
      resourceIndexEntry(catalog.indexPath, ids)
    ], `Eliminar ${catalog.label.toLowerCase()} ${number} desde el editor local`, commitBase);
    return { path: body.path, commit: commit.html_url };
  }
  if (body.type === 'promotions') {
    const commitBase = await githubRequest(
      `/repos/${OWNER}/${REPO}/git/ref/heads/${encodeURIComponent(BRANCH)}`
    ).then(reference => reference.object.sha);
    const files = await listFiles(body.type, commitBase);
    const last = files.at(-1);
    if (!last || last.path !== body.path) {
      throw new HttpError(400, 'Solo se permite eliminar el último archivo para no romper la numeración de la colección.');
    }
    if (typeof body.sha !== 'string' || body.sha !== last.sha) {
      throw new HttpError(409, 'El archivo cambió en GitHub. Recarga el contenido antes de eliminarlo.');
    }

    const promotionIndex = await getPromotionIndex(files, commitBase);
    const activities = promotionIndex.activities
      ? promotionIndex.activities.filter(item => item.id !== number)
      : (await getResources('promotions', files, commitBase))
        .filter(resource => resource.number !== number)
        .map(resource => getPromotionSummary(resource.number, JSON.parse(resource.content)));
    const ids = promotionIndex.ids.filter(id => id !== number);
    const commit = await createBranchCommit([
      { path: body.path, mode: '100644', type: 'blob', sha: null },
      promotionIndexEntry(ids, promotionIndex.nextId, activities)
    ], `Eliminar promoción ${number} desde el editor local`, commitBase);
    return { path: body.path, commit: commit.html_url };
  }

  const files = await listFiles(body.type);
  const last = files.at(-1);
  if (!last || last.path !== body.path) {
    throw new HttpError(400, 'Solo se permite eliminar el último archivo para no romper la numeración de la colección.');
  }
  if (typeof body.sha !== 'string' || body.sha !== last.sha) {
    throw new HttpError(409, 'El archivo cambió en GitHub. Recarga el contenido antes de eliminarlo.');
  }
  const result = await githubRequest(
    `/repos/${OWNER}/${REPO}/contents/${encodedPath(body.path)}`,
    {
      method: 'DELETE',
      body: JSON.stringify({
        message: `Eliminar ${catalog.label.toLowerCase()} ${number} desde el editor local`,
        sha: last.sha,
        branch: BRANCH
      })
    }
  );
  return { path: body.path, commit: result.commit?.html_url };
}

async function serveStatic(pathname, response) {
  const files = {
    '/': 'index.html',
    '/index.html': 'index.html',
    '/admin.css': 'admin.css',
    '/admin.js': 'admin.js',
    '/icon.png': join(ADMIN_DIR, '..', 'icon.png'),
    '/source.png': join(ADMIN_DIR, '..', 'source.png')
  };
  const filename = files[pathname];
  if (!filename) throw new HttpError(404, 'No se encontró esa página.');
  const body = await readFile(isAbsolute(filename) ? filename : join(ADMIN_DIR, filename));
  const contentType = filename.endsWith('.css')
    ? 'text/css; charset=utf-8'
    : filename.endsWith('.js')
      ? 'text/javascript; charset=utf-8'
      : filename.endsWith('.png')
        ? 'image/png'
      : 'text/html; charset=utf-8';
  response.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "default-src 'self'; connect-src 'self'; img-src 'self' https:; style-src 'self'; script-src 'self'; base-uri 'none'; frame-ancestors 'none'"
  });
  response.end(body);
}

const server = http.createServer(async (request, response) => {
  try {
    assertLocalRequest(request);
    const url = new URL(request.url, `http://${request.headers.host}`);

    if (request.method === 'GET' && url.pathname.startsWith('/api/')) {
      if (url.pathname === '/api/status') {
        return sendJson(response, 200, { connected: Boolean(githubToken), owner: OWNER, repo: REPO, branch: BRANCH });
      }
      if (url.pathname === '/api/resources') {
        requireToken();
        const type = url.searchParams.get('type');
        const resources = await getResources(type);
        const nextNumber = type === 'promotions'
          ? (await getPromotionIndex(await listFiles(type))).nextId
          : null;
        return sendJson(response, 200, { resources, nextNumber });
      }
      if (url.pathname === '/api/registration-records') {
        requireToken();
        const { records } = await getRegistrationRegistry();
        return sendJson(response, 200, { records });
      }
      if (url.pathname === '/api/recovery-codes') {
        requireToken();
        return sendJson(response, 200, { codes: await readRecoveryCodes() });
      }
      throw new HttpError(404, 'No se encontró esa operación.');
    }

    if (request.method === 'POST' && url.pathname.startsWith('/api/')) {
      const body = await readJsonBody(request);
      if (url.pathname === '/api/connect') {
        const token = typeof body.token === 'string' ? body.token.trim() : '';
        if (!token || token.length > 500) throw new HttpError(400, 'Pega un token de GitHub válido.');
        const previousToken = githubToken;
        githubToken = token;
        try {
          await githubRequest(`/repos/${OWNER}/${REPO}`);
        } catch (error) {
          githubToken = previousToken;
          throw error;
        }
        return sendJson(response, 200, { connected: true, owner: OWNER, repo: REPO, branch: BRANCH });
      }
      if (url.pathname === '/api/disconnect') {
        githubToken = null;
        return sendJson(response, 200, { connected: false });
      }
      if (url.pathname === '/api/save') {
        requireToken();
        return sendJson(response, 200, { saved: await saveResource(body) });
      }
      if (url.pathname === '/api/registration-decision') {
        requireToken();
        return sendJson(response, 200, { saved: await saveRegistrationDecision(body) });
      }
      if (url.pathname === '/api/app-message') {
        requireToken();
        return sendJson(response, 200, { saved: await updateAppMessage(body) });
      }
      if (url.pathname === '/api/delete') {
        requireToken();
        return sendJson(response, 200, { deleted: await deleteLastResource(body) });
      }
      if (url.pathname === '/api/delete-promotion-category') {
        requireToken();
        return sendJson(response, 200, { deleted: await deletePromotionCategory(body) });
      }
      throw new HttpError(404, 'No se encontró esa operación.');
    }

    if (request.method === 'GET') return await serveStatic(url.pathname, response);
    throw new HttpError(405, 'Método no permitido.');
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    const message = error instanceof HttpError ? error.message : 'Error interno del editor.';
    if (status === 500) console.error(error);
    if (!response.headersSent) sendJson(response, status, { error: message });
    else response.destroy();
  }
});

server.on('error', error => {
  if (error.code === 'EADDRINUSE') {
    console.error(`El puerto ${PORT} ya está ocupado. Cierra otra instancia del editor e inténtalo de nuevo.`);
  } else {
    console.error('No se pudo iniciar el editor local.', error);
  }
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  const address = `http://${HOST}:${PORT}/`;
  console.log(`Servidor en Operacion: ${address}`);
  console.log('El token solo se conserva en memoria mientras el editor está abierto.');
  if (process.env.NO_OPEN_BROWSER !== '1') {
    setTimeout(() => {
      execFile('rundll32.exe', ['url.dll,FileProtocolHandler', address], error => {
        if (error) console.log(`Abre esta dirección en tu navegador: ${address}`);
      });
    }, 500);
  }
});
