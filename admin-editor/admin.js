const elements = {
  badge: document.getElementById('connectionBadge'),
  connectionPanel: document.querySelector('.connection-panel'),
  connectionStatus: document.getElementById('connectionStatus'),
  token: document.getElementById('tokenInput'),
  connect: document.getElementById('connectButton'),
  disconnect: document.getElementById('disconnectButton'),
  navigation: document.getElementById('adminNavigation'),
  tabs: [...document.querySelectorAll('.admin-tab')],
  eventsPanel: document.getElementById('eventsPanel'),
  authenticationPanel: document.getElementById('authenticationPanel'),
  messagesPanel: document.getElementById('messagesPanel'),
  accountEmail: document.getElementById('accountEmailInput'),
  accountFirstName: document.getElementById('accountFirstNameInput'),
  accountLastName: document.getElementById('accountLastNameInput'),
  pasteRegistrationMessage: document.getElementById('pasteRegistrationMessageButton'),
  approveAccount: document.getElementById('approveAccountButton'),
  denyAccount: document.getElementById('denyAccountButton'),
  refreshAccounts: document.getElementById('refreshAccountsButton'),
  accountStatus: document.getElementById('accountStatus'),
  accountSummary: document.getElementById('accountSummary'),
  approvedAccountsList: document.getElementById('approvedAccountsList'),
  recoveryEmail: document.getElementById('recoveryEmailInput'),
  recoveryCode: document.getElementById('recoveryCodeSelect'),
  recoveryMessage: document.getElementById('recoveryMessagePreview'),
  prepareRecoveryEmail: document.getElementById('prepareRecoveryEmailButton'),
  recoveryStatus: document.getElementById('recoveryStatus'),
  messageTitle: document.getElementById('messageTitleInput'),
  messageBody: document.getElementById('messageBodyInput'),
  publishMessage: document.getElementById('publishMessageButton'),
  refreshMessages: document.getElementById('refreshMessagesButton'),
  messagesStatus: document.getElementById('messagesStatus'),
  publishedMessagesList: document.getElementById('publishedMessagesList'),
  collection: document.getElementById('collectionSelect'),
  resource: document.getElementById('resourceSelect'),
  refresh: document.getElementById('refreshButton'),
  create: document.getElementById('newButton'),
  meta: document.getElementById('fileMeta'),
  fields: document.getElementById('editorFields'),
  promotionCategoryField: document.getElementById('promotionCategoryField'),
  promotionCategorySelect: document.getElementById('promotionCategorySelect'),
  newPromotionCategoryField: document.getElementById('newPromotionCategoryField'),
  promotionCategoryInput: document.getElementById('promotionCategoryInput'),
  promotionCategoryManager: document.getElementById('promotionCategoryManager'),
  promotionCategoryCount: document.getElementById('promotionCategoryCount'),
  promotionCategoryList: document.getElementById('promotionCategoryList'),
  deletePromotionCategorySelect: document.getElementById('deletePromotionCategorySelect'),
  deletePromotionCategoryButton: document.getElementById('deletePromotionCategoryButton'),
  form: document.getElementById('editorForm'),
  commit: document.getElementById('commitInput'),
  remove: document.getElementById('deleteButton'),
  save: document.getElementById('saveButton'),
  status: document.getElementById('statusOutput')
};

let resources = [];
let nextPromotionNumber = 1;
let currentResource = null;
let connected = false;
let isCreating = false;
let editorData = null;
let addingNewPromotionCategory = false;
let registrationRecords = { users: [], denied: [], messages: [] };
let recoveryCodes = [];
let currentAdminPanel = 'events';

const fieldLabels = {
  titulo: 'Título',
  subtitulo: 'Subtítulo',
  descripcion: 'Descripción',
  fecha: 'Fecha (DD/MM/AAAA)',
  img: 'URL de la imagen',
  iframe: 'URL del video',
  link: 'Enlace',
  enlace: 'Enlace o ruta',
  textoBoton: 'Texto del botón',
  siguiente: 'Siguiente',
  contenido: 'Contenido',
  tipo: 'Tipo',
  num: 'Número',
  categoria: 'Categorías',
  nombre: 'Nombre',
  subcategorias: 'Subcategorías',
  articulos: 'Artículos',
  number: 'Número del artículo',
  title: 'Título',
  text: 'Texto',
  numART: 'Número del artículo',
  tituloART: 'Título del artículo',
  parrafoART: 'Texto del artículo',
  imgART: 'URL de la imagen',
  preguntas: 'Preguntas',
  pregunta: 'Pregunta',
  opciones: 'Opciones',
  correcta: 'Respuesta correcta',
  explicacion: 'Explicación'
};

const inputLabels = {
  news: 'noticia',
  promotions: 'promoción',
  laws: 'artículo',
  functions: 'artículo',
  guides: 'guía'
};

function getPromotionCategoryOptions() {
  const categories = new Set();
  for (const resource of resources) {
    const item = JSON.parse(resource.content);
    if (typeof item.categoria === 'string' && item.categoria.trim()) {
      categories.add(item.categoria.trim());
    }
  }
  return [...categories];
}

function getPromotionCategoryCounts() {
  const counts = new Map();
  for (const resource of resources) {
    const item = JSON.parse(resource.content);
    const category = typeof item.categoria === 'string' ? item.categoria.trim() : '';
    if (category) counts.set(category, (counts.get(category) || 0) + 1);
  }
  return counts;
}

function renderPromotionCategoryManager() {
  const isPromotion = elements.collection.value === 'promotions';
  elements.promotionCategoryManager.hidden = !isPromotion;
  if (!isPromotion) return;

  const counts = getPromotionCategoryCounts();
  const categories = [...counts.entries()].sort(([first], [second]) => first.localeCompare(second, 'es'));
  elements.promotionCategoryCount.textContent = `${categories.length} ${categories.length === 1 ? 'sección' : 'secciones'}`;
  elements.promotionCategoryList.replaceChildren();
  if (!categories.length) {
    const empty = document.createElement('li');
    empty.textContent = 'Aún no hay secciones guardadas.';
    elements.promotionCategoryList.append(empty);
  } else {
    for (const [category, count] of categories) {
      const item = document.createElement('li');
      item.textContent = `${category} — ${count} ${count === 1 ? 'actividad' : 'actividades'}`;
      elements.promotionCategoryList.append(item);
    }
  }

  const selectedCategory = elements.deletePromotionCategorySelect.value;
  elements.deletePromotionCategorySelect.replaceChildren(
    new Option('Selecciona una sección', ''),
    ...categories.map(([category, count]) =>
      new Option(`${category} (${count} ${count === 1 ? 'actividad' : 'actividades'})`, category)
    )
  );
  if (counts.has(selectedCategory)) elements.deletePromotionCategorySelect.value = selectedCategory;
  elements.deletePromotionCategoryButton.disabled =
    !connected || !elements.deletePromotionCategorySelect.value;
}

function updatePromotionCategoryField() {
  const isPromotion = elements.collection.value === 'promotions';
  elements.promotionCategoryField.hidden = !isPromotion;
  renderPromotionCategoryManager();
  if (!isPromotion) return;

  const categories = getPromotionCategoryOptions();
  const currentCategory = typeof editorData?.categoria === 'string' ? editorData.categoria.trim() : '';
  if (currentCategory && !categories.includes(currentCategory)) categories.push(currentCategory);
  elements.promotionCategorySelect.replaceChildren(
    new Option('Selecciona una sección desplegable', ''),
    ...categories.map(category => new Option(category, category)),
    new Option('＋ Agregar nueva sección desplegable', '__new_category__')
  );
  if (addingNewPromotionCategory) {
    elements.promotionCategorySelect.value = '__new_category__';
    elements.newPromotionCategoryField.hidden = false;
    elements.promotionCategoryInput.value = currentCategory;
  } else {
    elements.newPromotionCategoryField.hidden = true;
    elements.promotionCategoryInput.value = '';
    elements.promotionCategorySelect.value = currentCategory;
  }
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    cache: 'no-store',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers
    }
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || `El servidor respondió ${response.status}.`);
  return result;
}

function setStatus(message, kind = '') {
  const statusElement = connected ? elements.status : elements.connectionStatus;
  statusElement.textContent = message;
  statusElement.className = `status${kind ? ` is-${kind}` : ''}`;
}

function setAccountStatus(message, kind = '') {
  elements.accountStatus.textContent = message;
  elements.accountStatus.className = `status${kind ? ` is-${kind}` : ''}`;
}

function setRecoveryStatus(message, kind = '') {
  elements.recoveryStatus.textContent = message;
  elements.recoveryStatus.className = `status${kind ? ` is-${kind}` : ''}`;
}

function setMessagesStatus(message, kind = '') {
  elements.messagesStatus.textContent = message;
  elements.messagesStatus.className = `status${kind ? ` is-${kind}` : ''}`;
}

function selectAdminPanel(panelName) {
  currentAdminPanel = panelName;
  const panels = {
    events: elements.eventsPanel,
    authentication: elements.authenticationPanel,
    messages: elements.messagesPanel
  };
  for (const [name, panel] of Object.entries(panels)) {
    panel.hidden = !connected || name !== panelName;
  }
  for (const tab of elements.tabs) {
    const selected = tab.dataset.adminPanel === panelName;
    tab.classList.toggle('is-active', selected);
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
}

function setConnected(value) {
  connected = value;
  elements.badge.textContent = value ? 'Conectado' : 'Conexion Fallida';
  elements.badge.classList.toggle('is-connected', value);
  elements.connectionPanel.hidden = value;
  elements.token.disabled = value;
  elements.connect.hidden = value;
  elements.disconnect.hidden = !value;
  elements.refresh.disabled = !value;
  elements.collection.disabled = !value;
  elements.create.disabled = !value;
  elements.resource.disabled = !value || resources.length === 0;
  elements.navigation.hidden = !value;
  elements.accountEmail.disabled = !value;
  elements.accountFirstName.disabled = !value;
  elements.accountLastName.disabled = !value;
  elements.pasteRegistrationMessage.disabled = !value;
  elements.approveAccount.disabled = !value;
  elements.denyAccount.disabled = !value;
  elements.refreshAccounts.disabled = !value;
  elements.recoveryEmail.disabled = !value;
  elements.recoveryCode.disabled = !value || recoveryCodes.length === 0;
  elements.recoveryMessage.disabled = !value;
  elements.prepareRecoveryEmail.disabled = !value || recoveryCodes.length === 0;
  elements.messageTitle.disabled = !value;
  elements.messageBody.disabled = !value;
  elements.publishMessage.disabled = !value;
  elements.refreshMessages.disabled = !value;
  selectAdminPanel(value ? currentAdminPanel : '');
  if (!value) {
    resources = [];
    nextPromotionNumber = 1;
    currentResource = null;
    isCreating = false;
    editorData = null;
    elements.resource.replaceChildren(new Option('Conecta el Servidor para cargar', ''));
    elements.form.replaceChildren(Object.assign(document.createElement('p'), {
      className: 'empty-form',
      textContent: 'Conecta y selecciona un archivo para editar sus campos.'
    }));
    elements.fields.disabled = true;
    elements.save.disabled = true;
    elements.remove.hidden = true;
    elements.meta.hidden = true;
    registrationRecords = { users: [], denied: [], messages: [] };
    recoveryCodes = [];
    elements.accountEmail.value = '';
    elements.accountFirstName.value = '';
    elements.accountLastName.value = '';
    elements.accountSummary.textContent = '';
    elements.approvedAccountsList.replaceChildren();
    elements.recoveryEmail.value = '';
    elements.recoveryCode.replaceChildren(new Option('Conecta GitHub para cargar códigos', ''));
    elements.recoveryMessage.value = '';
    elements.messageTitle.value = '';
    elements.messageBody.value = '';
    elements.publishedMessagesList.replaceChildren();
    setAccountStatus('Conecta GitHub para administrar registros.');
    setRecoveryStatus('Conecta GitHub para cargar los códigos.');
    setMessagesStatus('Conecta GitHub para publicar novedades.');
  }
}

function updateEditorState() {
  const hasSelection = connected && (isCreating || Boolean(currentResource));
  elements.fields.disabled = !hasSelection;
  elements.save.disabled = !hasSelection;
  elements.remove.hidden = !connected || isCreating || !currentResource ||
    resources.at(-1)?.path !== currentResource.path;
  elements.meta.hidden = !currentResource || isCreating;
  elements.meta.textContent = currentResource?.path || '';
}

function setCurrentResource(resource) {
  currentResource = resource;
  isCreating = false;
  addingNewPromotionCategory = false;
  elements.resource.value = resource?.path || '';
  editorData = resource ? JSON.parse(resource.content) : null;
  renderEditor();
  elements.commit.value = resource
    ? `Actualizar ${resource.path.split('/').pop()} desde el editor local`
    : 'Actualizar contenido desde el editor local';
  updateEditorState();
}

async function loadResources(selectedPath = '') {
  if (!connected) return;
  setStatus('Cargando archivos desde del cloud...');
  elements.refresh.disabled = true;
  try {
    const result = await api(`/api/resources?type=${encodeURIComponent(elements.collection.value)}`);
    resources = result.resources;
    if (elements.collection.value === 'promotions') {
      nextPromotionNumber = result.nextNumber || (resources.at(-1)?.number || 0) + 1;
    }
    elements.resource.replaceChildren();
    if (!resources.length) {
      elements.resource.add(new Option('No hay archivos en esta colección', ''));
      setCurrentResource(null);
      setStatus('No se encontraron archivos para esta sección. Puedes crear el primero con «+ Nuevo».');
      return;
    }
    for (const resource of resources) {
      elements.resource.add(new Option(resource.path.split('/').pop(), resource.path));
    }
    elements.resource.disabled = resources.length === 0;
    const selected = resources.find(resource => resource.path === selectedPath) || resources[0];
    setCurrentResource(selected);
    setStatus(`Se cargaron ${resources.length} archivo(s).`);
  } catch (error) {
    setStatus(error.message, 'error');
  } finally {
    elements.refresh.disabled = !connected;
  }
}

function blankResource(type) {
  if (type === 'news') {
    const now = new Date();
    return {
      titulo: '',
      fecha: [
        String(now.getDate()).padStart(2, '0'),
        String(now.getMonth() + 1).padStart(2, '0'),
        now.getFullYear()
      ].join('/'),
      descripcion: '',
      img: '',
      iframe: '',
      link: ''
    };
  }
  if (type === 'promotions') {
    return {
      titulo: '',
      descripcion: '',
      categoria: '',
      enlace: '',
      siguiente: null,
      textoBoton: 'Ver más',
      contenido: []
    };
  }
  if (type === 'laws') {
    return { titulo: '', subtitulo: '', descripcion: '', articulos: [] };
  }
  if (type === 'guides') {
    return { titulo: '', enlace: '' };
  }
  return {
    tipo: 'claves',
    num: '',
    titulo: '',
    categoria: [{
      nombre: '',
      subcategorias: [{
        nombre: '',
        articulos: [{ numART: '', tituloART: '', parrafoART: '' }]
      }]
    }]
  };
}

function labelFor(key) {
  if (key === 'categoria' && elements.collection.value === 'promotions') {
    return 'Categoría de actividad';
  }
  return fieldLabels[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, character => character.toUpperCase());
}

function isLongText(key, value) {
  return ['descripcion', 'parrafoART', 'text', 'explicacion'].includes(key) ||
    (typeof value === 'string' && value.length > 100);
}

function emptyValueLike(value) {
  if (Array.isArray(value)) return value.length ? [emptyValueLike(value[0])] : [];
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, emptyValueLike(child)]));
  }
  if (typeof value === 'boolean') return false;
  if (typeof value === 'number') return 0;
  return value === null ? null : '';
}

function newArrayItem(path, items, requestedType = '') {
  const key = path.at(-1);
  if (key === 'contenido') {
    if (requestedType === 'quiz') {
      return {
        tipo: 'quiz',
        titulo: '',
        preguntas: [{ pregunta: '', opciones: [{ texto: '', correcta: false }], explicacion: '' }]
      };
    }
    return { tipo: 'texto', titulo: '', texto: '' };
  }
  if (items.length) return emptyValueLike(items[0]);
  if (key === 'categoria') return { nombre: '', subcategorias: [] };
  if (key === 'subcategorias') return { nombre: '', articulos: [] };
  if (key === 'articulos' && elements.collection.value === 'laws') {
    return { number: '', title: '', text: '' };
  }
  if (key === 'articulos') return { numART: '', tituloART: '', parrafoART: '' };
  if (key === 'preguntas') {
    return { pregunta: '', opciones: [{ texto: '', correcta: false }], explicacion: '' };
  }
  if (key === 'opciones') return { texto: '', correcta: false };
  return '';
}

function itemLabel(key, index) {
  const itemName = key === 'categoria' ? 'Categoría'
    : key === 'subcategorias' ? 'Subcategoría'
      : key === 'articulos' ? inputLabels[elements.collection.value]
        : key === 'preguntas' ? 'Pregunta'
          : key === 'opciones' ? 'Opción'
            : key === 'contenido' ? 'Bloque' : 'Elemento';
  return `${itemName} ${index + 1}`;
}

function renderEditor() {
  elements.form.replaceChildren();
  updatePromotionCategoryField();
  if (!editorData || typeof editorData !== 'object' || Array.isArray(editorData)) {
    elements.form.append(Object.assign(document.createElement('p'), {
      className: 'empty-form',
      textContent: 'Selecciona o crea un archivo para mostrar sus campos.'
    }));
    return;
  }
  const grid = document.createElement('div');
  grid.className = 'editor-grid';
  const fields = elements.collection.value === 'promotions'
    ? Object.fromEntries(Object.entries(editorData).filter(([key]) => key !== 'categoria'))
    : editorData;
  renderObjectFields(fields, [], grid, (key, value) => {
    editorData[key] = value;
  });
  elements.form.append(grid);
}

function renderObjectFields(value, path, container, onChange) {
  for (const [key, child] of Object.entries(value)) {
    renderField(key, child, [...path, key], container, nextValue => onChange(key, nextValue));
  }
}

function renderField(key, value, path, container, onChange) {
  if (Array.isArray(value)) {
    const section = document.createElement('section');
    section.className = 'array-editor editor-field editor-field-wide';
    const heading = document.createElement('div');
    heading.className = 'array-heading';
    const label = document.createElement('label');
    label.textContent = `${labelFor(key)} (${value.length})`;
    const addButtons = document.createElement('div');
    addButtons.className = 'add-buttons';
    const addItem = (buttonText, requestedType = '') => {
      const addButton = document.createElement('button');
      addButton.type = 'button';
      addButton.className = 'mini-button';
      addButton.textContent = buttonText;
      addButton.addEventListener('click', () => {
        value.push(newArrayItem(path, value, requestedType));
        onChange(value);
        renderEditor();
      });
      addButtons.append(addButton);
    };
    if (key === 'contenido') {
      addItem('＋ Texto', 'texto');
      addItem('＋ Cuestionario', 'quiz');
    } else {
      addItem('＋ Agregar');
    }
    heading.append(label, addButtons);
    const items = document.createElement('div');
    items.className = 'array-items';
    value.forEach((item, index) => {
      const itemPath = [...path, index];
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        const details = document.createElement('details');
        details.className = 'array-item';
        const summary = document.createElement('summary');
        summary.textContent = itemLabel(key, index);
        const contents = document.createElement('div');
        contents.className = 'array-item-content editor-grid';
        renderObjectFields(item, itemPath, contents, (childKey, nextValue) => {
          item[childKey] = nextValue;
        });
        const removeButton = document.createElement('button');
        removeButton.type = 'button';
        removeButton.className = 'mini-button remove-item';
        removeButton.textContent = 'Eliminar';
        removeButton.addEventListener('click', () => {
          value.splice(index, 1);
          onChange(value);
          renderEditor();
        });
        contents.append(removeButton);
        details.append(summary, contents);
        items.append(details);
      } else {
        renderField(itemLabel(key, index), item, itemPath, items, nextValue => {
          value[index] = nextValue;
        });
      }
    });
    section.append(heading, items);
    container.append(section);
    return;
  }

  if (value && typeof value === 'object') {
    const details = document.createElement('details');
    details.className = 'object-editor editor-field editor-field-wide';
    const summary = document.createElement('summary');
    summary.textContent = labelFor(key);
    const children = document.createElement('div');
    children.className = 'editor-grid';
    renderObjectFields(value, path, children, (childKey, nextValue) => {
      value[childKey] = nextValue;
    });
    details.append(summary, children);
    container.append(details);
    return;
  }

  const field = document.createElement('div');
  field.className = 'editor-field';
  if (typeof value === 'string' && isLongText(key, value)) field.classList.add('editor-field-wide');
  const label = document.createElement('label');
  label.textContent = labelFor(key);
  if (typeof value === 'boolean') {
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = value;
    checkbox.addEventListener('change', () => onChange(checkbox.checked));
    label.prepend(checkbox);
    field.append(label);
  } else if (value === null) {
    const nullLabel = document.createElement('label');
    nullLabel.textContent = labelFor(key);
    const nullRow = document.createElement('label');
    nullRow.className = 'null-row';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = true;
    checkbox.addEventListener('change', () => {
      onChange(checkbox.checked ? null : '');
      renderEditor();
    });
    nullRow.append(checkbox, document.createTextNode('Sin valor (null)'));
    field.append(nullLabel, nullRow);
  } else {
    const options = key === 'tipo' && elements.collection.value === 'functions' && path.length === 1
      ? ['claves', 'documento', 'actas', 'procedimiento', 'updf', 'updfm']
      : key === 'tipo' && path.includes('contenido') ? ['texto', 'quiz'] : null;
    const control = options
      ? document.createElement('select')
      : document.createElement(typeof value === 'string' && isLongText(key, value) ? 'textarea' : 'input');
    if (control instanceof HTMLInputElement) {
      control.type = typeof value === 'number' ? 'number' : 'text';
      if (key === 'categoria' && elements.collection.value === 'promotions') {
        control.setAttribute('list', 'promotionCategoryOptions');
        control.maxLength = 80;
      }
    }
    control.value = value ?? '';
    if (options) {
      control.replaceChildren(...options.map(option => new Option(option, option)));
      control.value = value;
    }
    control.addEventListener('input', () => {
      onChange(typeof value === 'number' && control.value !== '' ? Number(control.value) : control.value);
    });
    field.append(label, control);
    if (key === 'categoria' && elements.collection.value === 'promotions') {
      const optionsList = document.createElement('datalist');
      optionsList.id = 'promotionCategoryOptions';
      optionsList.replaceChildren(...getPromotionCategoryOptions().map(category => new Option(category, category)));
      const help = document.createElement('small');
      help.className = 'field-help';
      help.textContent = 'Elige una categoría existente o escribe un nombre para crear una nueva.';
      field.append(optionsList, help);
    }
  }
  container.append(field);
}

function nextResourcePath() {
  const prefixByType = {
    news: ['file/news', 'new'],
    promotions: ['file/news', 'promo'],
    laws: ['file/gacetas', 'ley'],
    functions: ['file/funcion', 'fuc'],
    guides: ['file/guias', 'guia']
  };
  const [directory, prefix] = prefixByType[elements.collection.value];
  const number = elements.collection.value === 'promotions'
    ? nextPromotionNumber
    : (resources.at(-1)?.number || 0) + 1;
  return `${directory}/${prefix}_${String(number).padStart(2, '0')}.json`;
}

function renderApprovedAccounts() {
  elements.approvedAccountsList.replaceChildren();
  if (!registrationRecords.users.length) {
    const empty = document.createElement('li');
    empty.textContent = 'No hay cuentas aprobadas.';
    elements.approvedAccountsList.append(empty);
    return;
  }

  for (const account of registrationRecords.users) {
    const item = document.createElement('li');
    const copy = document.createElement('span');
    copy.className = 'registration-item-copy';
    const displayName = [account.firstName, account.lastName].filter(Boolean).join(' ');
    copy.textContent = displayName ? `${displayName} · ${account.email}` : account.email;
    const removeButton = document.createElement('button');
    removeButton.className = 'button button-danger';
    removeButton.type = 'button';
    removeButton.textContent = 'Quitar de aprobados';
    removeButton.disabled = !connected;
    removeButton.addEventListener('click', () => void removeApprovedAccount(account));
    item.append(copy, removeButton);
    elements.approvedAccountsList.append(item);
  }
}

function renderPublishedMessages() {
  elements.publishedMessagesList.replaceChildren();
  if (!registrationRecords.messages.length) {
    const empty = document.createElement('li');
    empty.textContent = 'No hay mensajes publicados.';
    elements.publishedMessagesList.append(empty);
    return;
  }

  for (const message of registrationRecords.messages) {
    const item = document.createElement('li');
    const copy = document.createElement('span');
    copy.className = 'registration-item-copy';
    copy.textContent = `${message.title} — ${message.body}`;
    const removeButton = document.createElement('button');
    removeButton.className = 'button button-danger';
    removeButton.type = 'button';
    removeButton.textContent = 'Eliminar';
    removeButton.disabled = !connected;
    removeButton.addEventListener('click', () => void deleteAppMessage(message));
    item.append(copy, removeButton);
    elements.publishedMessagesList.append(item);
  }
}

async function pasteRegistrationMessage() {
  if (!connected) return;
  if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
    setAccountStatus('Este navegador no permite leer el portapapeles. Copia manualmente el correo.', 'error');
    return;
  }

  elements.pasteRegistrationMessage.disabled = true;
  setAccountStatus('Leyendo el mensaje del portapapeles...');
  try {
    const message = await navigator.clipboard.readText();
    const email = message.match(/^\s*(?:Correo|Email)\s*:\s*([^\s]+)\s*$/im)?.[1];
    const firstName = message.match(/^\s*Nombre\s*:\s*(.+)\s*$/im)?.[1]?.trim() || '';
    const lastName = message.match(/^\s*Apellidos?\s*:\s*(.+)\s*$/im)?.[1]?.trim() || '';

    if (!email || !firstName || !lastName) {
      setAccountStatus('No se encontraron las líneas «Correo:», «Nombre:» y «Apellidos:» en el mensaje. No se modificaron los campos.', 'error');
      return;
    }

    elements.accountEmail.value = email.trim().toLowerCase();
    elements.accountFirstName.value = firstName;
    elements.accountLastName.value = lastName;
    if (
      !elements.accountEmail.checkValidity() ||
      !elements.accountFirstName.checkValidity() ||
      !elements.accountLastName.checkValidity()
    ) {
      setAccountStatus('Se pegaron los datos, pero el correo, el nombre o los apellidos no tienen un formato válido. Revísalos antes de continuar.', 'error');
      return;
    }
    setAccountStatus('Correo, nombre y apellidos copiados del mensaje. Revisa los datos antes de aprobar o negar la cuenta.', 'success');
  } catch (error) {
    setAccountStatus(`No se pudo leer el portapapeles: ${error.message}`, 'error');
  } finally {
    elements.pasteRegistrationMessage.disabled = !connected;
  }
}

async function loadRegistrationRecords() {
  if (!connected) return;
  elements.refreshAccounts.disabled = true;
  setAccountStatus('Cargando registros de cuentas...');
  try {
    const result = await api('/api/registration-records');
    registrationRecords = result.records;
    elements.accountSummary.textContent =
      `Cuentas aprobadas: ${registrationRecords.users.length} · Solicitudes negadas: ${registrationRecords.denied.length} · Mensajes: ${registrationRecords.messages.length}`;
    renderApprovedAccounts();
    renderPublishedMessages();
    setAccountStatus('Lista de registros actualizada.', 'success');
    setMessagesStatus('Lista de mensajes actualizada.', 'success');
    return true;
  } catch (error) {
    setAccountStatus(error.message, 'error');
    setMessagesStatus(error.message, 'error');
    return false;
  } finally {
    elements.refreshAccounts.disabled = !connected;
  }
}

async function removeApprovedAccount(account) {
  const confirmed = window.confirm(
    `¿Quitar ${account.email} de la lista de aprobados? Esto no borra el perfil guardado en su dispositivo.`
  );
  if (!confirmed) return;

  setAccountStatus(`Quitando ${account.email} de aprobados...`);
  try {
    const result = await api('/api/registration-decision', {
      method: 'POST',
      body: JSON.stringify({
        action: 'remove',
        email: account.email
      })
    });
    const refreshed = await loadRegistrationRecords();
    setAccountStatus(
      `Se quitó ${account.email} de la lista de aprobados. El perfil local no se borra.` +
      (refreshed ? '' : ' No se pudo actualizar la lista; pulsa «Actualizar».') +
      (result.saved.commit ? ` Commit: ${result.saved.commit}` : ''),
      'success'
    );
  } catch (error) {
    setAccountStatus(error.message, 'error');
  }
}

async function submitAccountDecision(action) {
  if (!connected) return;
  if (
    !elements.accountEmail.reportValidity() ||
    (action !== 'remove' && (
      !elements.accountFirstName.reportValidity() ||
      !elements.accountLastName.reportValidity()
    ))
  ) return;

  const email = elements.accountEmail.value.trim().toLowerCase();
  const firstName = elements.accountFirstName.value.trim();
  const lastName = elements.accountLastName.value.trim();
  if (action === 'deny' && !window.confirm(
    `¿Negar la solicitud de ${email}? La app mostrará el aviso de cuenta negada.`
  )) {
    return;
  }

  elements.approveAccount.disabled = true;
  elements.denyAccount.disabled = true;
  elements.refreshAccounts.disabled = true;
  setAccountStatus(action === 'approve' ? 'Publicando la aprobación...' : 'Publicando la negación...');
  try {
    const result = await api('/api/registration-decision', {
      method: 'POST',
      body: JSON.stringify({ action, email, firstName, lastName })
    });
    const refreshed = await loadRegistrationRecords();
    setAccountStatus(
      `${action === 'approve' ? 'Cuenta aprobada' : 'Solicitud negada'} para ${email}. La app aplicará el cambio automáticamente.` +
      (refreshed ? '' : ' No se pudo actualizar la lista; pulsa «Actualizar».') +
      (result.saved.commit ? ` Commit: ${result.saved.commit}` : ''),
      'success'
    );
    elements.accountEmail.value = '';
    elements.accountFirstName.value = '';
    elements.accountLastName.value = '';
  } catch (error) {
    setAccountStatus(error.message, 'error');
  } finally {
    elements.approveAccount.disabled = !connected;
    elements.denyAccount.disabled = !connected;
    elements.refreshAccounts.disabled = !connected;
  }
}

async function loadRecoveryCodes() {
  if (!connected) return;
  elements.recoveryCode.disabled = true;
  elements.prepareRecoveryEmail.disabled = true;
  setRecoveryStatus('Cargando códigos desde dxcode.txt...');
  try {
    const result = await api('/api/recovery-codes');
    recoveryCodes = result.codes;
    elements.recoveryCode.replaceChildren(
      new Option('Selecciona un código', ''),
      ...recoveryCodes.map(code => new Option(code, code))
    );
    elements.recoveryCode.disabled = recoveryCodes.length === 0;
    elements.prepareRecoveryEmail.disabled = recoveryCodes.length === 0;
    setRecoveryStatus(`${recoveryCodes.length} códigos disponibles.`, 'success');
  } catch (error) {
    recoveryCodes = [];
    elements.recoveryCode.replaceChildren(new Option('No se pudieron cargar los códigos', ''));
    setRecoveryStatus(error.message, 'error');
  }
}

function prepareRecoveryEmailDraft() {
  if (!elements.recoveryEmail.reportValidity() || !elements.recoveryCode.reportValidity()) return;

  const email = elements.recoveryEmail.value.trim().toLowerCase();
  const code = elements.recoveryCode.value;
  if (!recoveryCodes.includes(code)) {
    setRecoveryStatus('Selecciona un código válido de dxcode.txt.', 'error');
    return;
  }

  const subject = 'Código para recuperar tu cuenta LearnPNB';
  const body = [
    'Hola,',
    '',
    'Recibimos tu solicitud para recuperar el acceso a tu cuenta LearnPNB.',
    `Tu código de recuperación es: ${code}`,
    '',
    'Escribe este código en la ventana de recuperación de LearnPNB y luego elige una contraseña nueva.',
    'Si no solicitaste recuperar tu cuenta, puedes ignorar este mensaje.',
    '',
    'Administración LearnPNB'
  ].join('\n');
  elements.recoveryMessage.value = body;
  const gmailUrl = new URL('https://mail.google.com/mail/');
  gmailUrl.search = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: email,
    su: subject,
    body
  }).toString();
  const link = document.createElement('a');
  link.href = gmailUrl.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setRecoveryStatus('Gmail se abrió con el borrador listo. Revisa el destinatario y el código antes de enviarlo.', 'success');
}

async function publishAppMessage() {
  if (!connected) return;
  if (!elements.messageTitle.reportValidity() || !elements.messageBody.reportValidity()) return;

  elements.publishMessage.disabled = true;
  setMessagesStatus('Publicando el mensaje...');
  try {
    const result = await api('/api/app-message', {
      method: 'POST',
      body: JSON.stringify({
        action: 'publish',
        title: elements.messageTitle.value,
        body: elements.messageBody.value
      })
    });
    const refreshed = await loadRegistrationRecords();
    elements.messageTitle.value = '';
    elements.messageBody.value = '';
    setMessagesStatus(
      'Mensaje publicado. Aparecerá como ventana emergente en la app.' +
      (refreshed ? '' : ' No se pudo actualizar la lista; pulsa «Actualizar».') +
      (result.saved.commit ? ` Commit: ${result.saved.commit}` : ''),
      'success'
    );
  } catch (error) {
    setMessagesStatus(error.message, 'error');
  } finally {
    elements.publishMessage.disabled = !connected;
  }
}

async function deleteAppMessage(message) {
  if (!window.confirm(`¿Eliminar el mensaje «${message.title}» de la app?`)) return;
  elements.refreshMessages.disabled = true;
  setMessagesStatus(`Eliminando «${message.title}»...`);
  try {
    const result = await api('/api/app-message', {
      method: 'POST',
      body: JSON.stringify({ action: 'delete', id: message.id })
    });
    const refreshed = await loadRegistrationRecords();
    setMessagesStatus(
      `Se eliminó «${message.title}».` +
      (refreshed ? '' : ' No se pudo actualizar la lista; pulsa «Actualizar».') +
      (result.saved.commit ? ` Commit: ${result.saved.commit}` : ''),
      'success'
    );
  } catch (error) {
    setMessagesStatus(error.message, 'error');
  } finally {
    elements.refreshMessages.disabled = !connected;
  }
}

async function connect() {
  const token = elements.token.value.trim();
  if (!token) {
    setStatus('Pega primero el token personal de GitHub.', 'error');
    elements.token.focus();
    return;
  }
  elements.connect.disabled = true;
  setStatus('Comprobando acceso al repositorio...');
  try {
    const result = await api('/api/connect', {
      method: 'POST',
      body: JSON.stringify({ token })
    });
    elements.token.value = '';
    setConnected(true);
    setStatus('Conexión correcta. El token solo permanece en la memoria del servidor local.', 'success');
    await loadResources();
    await loadRegistrationRecords();
    await loadRecoveryCodes();
  } catch (error) {
    setStatus(error.message, 'error');
  } finally {
    elements.connect.disabled = false;
  }
}

async function disconnect() {
  try {
    await api('/api/disconnect', { method: 'POST', body: '{}' });
    setConnected(false);
    setStatus('Se borró el token de la memoria del servidor.');
  } catch (error) {
    setStatus(error.message, 'error');
  }
}

async function save() {
  if (!editorData || typeof editorData !== 'object' || Array.isArray(editorData)) {
    setStatus('El formulario no contiene un registro válido.', 'error');
    return;
  }
  const path = isCreating ? nextResourcePath() : currentResource.path;
  const saveButtonText = elements.save.textContent;
  elements.save.disabled = true;
  elements.save.textContent = 'Publicando...';
  setStatus(`Publicando ${path} en cloud...`);
  try {
    const result = await api('/api/save', {
      method: 'POST',
      body: JSON.stringify({
        type: elements.collection.value,
        path,
        sha: isCreating ? null : currentResource.sha,
        content: JSON.stringify(editorData, null, 2),
        message: elements.commit.value
      })
    });
    await loadResources(result.saved.path);
    const indexMessage = ['news', 'promotions', 'laws', 'functions', 'guides'].includes(elements.collection.value)
      ? ' El índice de la colección también se actualizó.'
      : '';
    setStatus(`Publicado ${result.saved.path}.${indexMessage} cloud Pages actualizará el sitio en unos momentos.${result.saved.commit ? ` Commit: ${result.saved.commit}` : ''}`, 'success');
  } catch (error) {
    setStatus(error.message, 'error');
  } finally {
    elements.save.textContent = saveButtonText;
    updateEditorState();
  }
}

async function removeLast() {
  if (!currentResource || !window.confirm(`¿Eliminar ${currentResource.path}? Esta acción crea un commit y solo se permite para el último archivo de la colección.`)) {
    return;
  }
  elements.remove.disabled = true;
  setStatus(`Eliminando ${currentResource.path}...`);
  try {
    const result = await api('/api/delete', {
      method: 'POST',
      body: JSON.stringify({
        type: elements.collection.value,
        path: currentResource.path,
        sha: currentResource.sha
      })
    });
    await loadResources();
    const indexMessage = ['news', 'promotions', 'laws', 'functions', 'guides'].includes(elements.collection.value)
      ? ' El índice de la colección también se actualizó.'
      : '';
    setStatus(`Se eliminó ${result.deleted.path}.${indexMessage}`, 'success');
  } catch (error) {
    setStatus(error.message, 'error');
  } finally {
    elements.remove.disabled = false;
  }
}

elements.connect.addEventListener('click', connect);
elements.disconnect.addEventListener('click', disconnect);
for (const tab of elements.tabs) {
  tab.addEventListener('click', () => selectAdminPanel(tab.dataset.adminPanel));
}
elements.refresh.addEventListener('click', () => loadResources(currentResource?.path));
elements.refreshAccounts.addEventListener('click', loadRegistrationRecords);
elements.refreshMessages.addEventListener('click', loadRegistrationRecords);
elements.pasteRegistrationMessage.addEventListener('click', () => void pasteRegistrationMessage());
elements.approveAccount.addEventListener('click', () => void submitAccountDecision('approve'));
elements.denyAccount.addEventListener('click', () => void submitAccountDecision('deny'));
elements.prepareRecoveryEmail.addEventListener('click', prepareRecoveryEmailDraft);
elements.publishMessage.addEventListener('click', () => void publishAppMessage());
elements.collection.addEventListener('change', () => {
  updatePromotionCategoryField();
  loadResources();
});
elements.resource.addEventListener('change', () => {
  setCurrentResource(resources.find(resource => resource.path === elements.resource.value) || null);
});
elements.create.addEventListener('click', () => {
  currentResource = null;
  isCreating = true;
  addingNewPromotionCategory = false;
  elements.resource.value = '';
  editorData = blankResource(elements.collection.value);
  renderEditor();
  updateEditorState();
  elements.commit.value = `Agregar a ${elements.collection.options[elements.collection.selectedIndex].text}`;
  setStatus(`Nuevo registro. Se guardará en ${nextResourcePath()}.`);
});
elements.promotionCategorySelect.addEventListener('change', () => {
  const selectedCategory = elements.promotionCategorySelect.value;
  addingNewPromotionCategory = selectedCategory === '__new_category__';
  elements.newPromotionCategoryField.hidden = !addingNewPromotionCategory;
  if (editorData && typeof editorData === 'object' && !Array.isArray(editorData)) {
    editorData.categoria = addingNewPromotionCategory ? '' : selectedCategory;
  }
  if (addingNewPromotionCategory) elements.promotionCategoryInput.focus();
});
elements.promotionCategoryInput.addEventListener('input', () => {
  if (editorData && typeof editorData === 'object' && !Array.isArray(editorData)) {
    editorData.categoria = elements.promotionCategoryInput.value;
  }
});
elements.deletePromotionCategorySelect.addEventListener('change', () => {
  elements.deletePromotionCategoryButton.disabled =
    !connected || !elements.deletePromotionCategorySelect.value;
});
elements.deletePromotionCategoryButton.addEventListener('click', async () => {
  const category = elements.deletePromotionCategorySelect.value;
  const count = getPromotionCategoryCounts().get(category) || 0;
  if (!category || !count) return;
  const confirmed = window.confirm(
    `¿Borrar permanentemente la sección «${category}» y sus ${count} actividades? ` +
    'Se eliminarán sus archivos JSON y no se puede deshacer desde el editor.'
  );
  if (!confirmed) return;

  elements.deletePromotionCategoryButton.disabled = true;
  setStatus(`Eliminando la sección «${category}» y sus actividades...`);
  try {
    const result = await api('/api/delete-promotion-category', {
      method: 'POST',
      body: JSON.stringify({ category })
    });
    elements.deletePromotionCategorySelect.value = '';
    await loadResources();
    setStatus(
      `Se eliminó la sección «${result.deleted.category}» y ${result.deleted.count} actividades.` +
      (result.deleted.commit ? ` Commit: ${result.deleted.commit}` : ''),
      'success'
    );
  } catch (error) {
    setStatus(error.message, 'error');
  } finally {
    renderPromotionCategoryManager();
  }
});
elements.save.addEventListener('click', save);
elements.remove.addEventListener('click', removeLast);

api('/api/status')
  .then(async result => {
    setConnected(result.connected);
    if (result.connected) {
      await Promise.all([loadResources(), loadRegistrationRecords(), loadRecoveryCodes()]);
    } else {
      setStatus('Conecta GitHub para comenzar. Los índices de contenido se actualizan automáticamente al publicar.');
    }
  })
  .catch(error => setStatus(error.message, 'error'));
