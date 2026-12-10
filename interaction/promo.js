const promoContent = document.getElementById('promoContent');
document.body.classList.add('promo-page');
let promoFeedbackTimeout;
let promoFeedbackElement;
const completedPromosStorageKey = 'learncpnb-completed-promos-v2';
const practiceLives = window.LearnCPNBPracticeLives;
const practiceLivesStorageKey = practiceLives.storageKey;
const practiceRouteSessionKey = 'learncpnb-practice-route-v2';
const officialPromotionNotificationKey = 'learncpnb-official-promotion-notified-v2';
const maxPracticeLives = practiceLives.maxLives;
const freePracticeLevelLimit = 40;
let practiceAudioContext;

function playPracticeSound(type) {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;

  practiceAudioContext ||= new AudioContext();
  const context = practiceAudioContext;
  if (context.state === 'suspended') context.resume().catch(() => {});

  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.connect(context.destination);

  const scheduleTone = (frequency, start, duration, volume = 0.09, wave = 'sine') => {
    const oscillator = context.createOscillator();
    const toneGain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime + start);
    toneGain.gain.setValueAtTime(0.0001, context.currentTime + start);
    toneGain.gain.exponentialRampToValueAtTime(volume, context.currentTime + start + 0.015);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + start + duration);
    oscillator.connect(toneGain);
    toneGain.connect(gain);
    oscillator.start(context.currentTime + start);
    oscillator.stop(context.currentTime + start + duration + 0.02);
  };

  if (type === 'victory') {
    [523.25, 659.25, 783.99].forEach((frequency, index) =>
      scheduleTone(frequency, index * 0.11, 0.22, 0.075, 'triangle')
    );
  } else if (type === 'defeat') {
    [330, 261.63, 196].forEach((frequency, index) =>
      scheduleTone(frequency, index * 0.14, 0.28, 0.065, 'triangle')
    );
  } else if (type === 'section-victory') {
    [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) =>
      scheduleTone(frequency, index * 0.13, 0.3, 0.085, 'triangle')
    );
    for (let clap = 0; clap < 12; clap += 1) {
      scheduleTone(1300 + (clap % 4) * 120, 0.45 + clap * 0.075, 0.055, 0.025, 'sine');
    }
  } else if (type === 'total-defeat') {
    [196, 174.61, 146.83, 98].forEach((frequency, index) =>
      scheduleTone(frequency, index * 0.18, 0.38, 0.08, 'sawtooth')
    );
  }
}

function getPracticeLifeState() {
  return practiceLives.getState();
}

function updateLifeMeter(state) {
  const indicator = document.getElementById('practiceLivesIndicator');
  const count = document.getElementById('practiceLivesCount');
  if (!indicator || !count) return;
  count.textContent = String(state.lives);
  practiceLives.updatePracticePoints();
}

function losePracticeLife() {
  const state = practiceLives.loseLife();
  updateLifeMeter(state);
  return state;
}

function awardAnswerPoints(startedAt) {
  try {
    practiceLives.awardAnswerPoints(performance.now() - startedAt);
    return true;
  } catch (error) {
    console.error('No se pudieron guardar los puntos estrella de la respuesta.', error);
    return false;
  }
}

function getLifeLossMessage(state) {
  if (state.lives === 0) {
    return 'Espera tus vidas, sigue aprendiendo...';
  }
  return `Te queda${state.lives === 1 ? '' : 'n'} ${state.lives} ${state.lives === 1 ? 'vida' : 'vidas'}.`;
}

function redirectToFunctionMaterial(cooldownUntil) {
  const url = new URL('index.html', document.baseURI);
  url.searchParams.set('view', 'guides');
  url.searchParams.set('material', '1');
  url.searchParams.set('exhausted', '1');
  url.searchParams.set('until', String(cooldownUntil));
  window.location.replace(url.href);
}

function getCompletedPromoIds() {
  const saved = localStorage.getItem(completedPromosStorageKey);
  if (!saved) return [];

  const ids = JSON.parse(saved);
  if (!Array.isArray(ids) || ids.some(id => !Number.isSafeInteger(id) || id < 1 || id > 999)) {
    throw new Error('El registro de actividades completadas no es válido.');
  }
  return ids;
}

async function getPracticeRouteIds() {
  const cachedRoute = sessionStorage.getItem(practiceRouteSessionKey);
  if (cachedRoute) {
    const ids = JSON.parse(cachedRoute);
    if (
      !Array.isArray(ids) ||
      !ids.length ||
      ids.some(id => !Number.isSafeInteger(id) || id < 1 || id > 999) ||
      new Set(ids).size !== ids.length
    ) {
      throw new Error('La ruta de prácticas guardada no es válida.');
    }
    return ids;
  }

  const response = await fetch('file/news/promo_index.json');
  if (!response.ok) {
    throw new Error(`No se pudo validar la ruta de prácticas (HTTP ${response.status}).`);
  }
  const index = await response.json();
  if (
    !index ||
    !Array.isArray(index.ids) ||
    index.ids.some(id => !Number.isSafeInteger(id) || id < 1 || id > 999) ||
    new Set(index.ids).size !== index.ids.length
  ) {
    throw new Error('El índice de actividades no contiene una ruta válida.');
  }
  if (Array.isArray(index.activities)) {
    if (
      index.activities.length !== index.ids.length ||
      index.activities.some(item =>
        !item ||
        !Number.isSafeInteger(item.id) ||
        !index.ids.includes(item.id) ||
        typeof item.enlace !== 'string'
      )
    ) {
      throw new Error('El índice de actividades no contiene una ruta válida.');
    }
    const activitiesById = index.activities
      .filter(item => {
        const destination = new URL(item.enlace, document.baseURI);
        return destination.origin === window.location.origin &&
          destination.pathname === new URL('page/promo.html', document.baseURI).pathname;
      })
      .sort((first, second) => first.id - second.id);
    const sections = new Map();
    activitiesById.forEach(item => {
      const sectionName = typeof item.categoria === 'string' && item.categoria.trim()
        ? item.categoria.trim()
        : 'Otras actividades';
      if (!sections.has(sectionName)) sections.set(sectionName, []);
      sections.get(sectionName).push(item.id);
    });
    const ids = [...sections.values()].flat();
    sessionStorage.setItem(practiceRouteSessionKey, JSON.stringify(ids));
    return ids;
  }

  const ids = [...index.ids].sort((first, second) => first - second);
  sessionStorage.setItem(practiceRouteSessionKey, JSON.stringify(ids));
  return ids;
}

function markPromoCompleted(promoId) {
  const completedIds = getCompletedPromoIds();
  let promotion = null;
  if (!completedIds.includes(promoId)) {
    const previousCount = new Set(completedIds).size;
    completedIds.push(promoId);
    localStorage.setItem(completedPromosStorageKey, JSON.stringify(completedIds));
    const completedCount = new Set(completedIds).size;
    if (
      previousCount < freePracticeLevelLimit &&
      completedCount >= freePracticeLevelLimit &&
      localStorage.getItem(officialPromotionNotificationKey) !== 'true'
    ) {
      localStorage.setItem(officialPromotionNotificationKey, 'true');
      promotion = 'official';
    }
    window.dispatchEvent(new Event('learncpnb:user-data-updated'));
    window.dispatchEvent(new CustomEvent('learncpnb:practice-completed', {
      detail: { promoId }
    }));
  }
  const draftPrefix = `learncpnb-promo-progress-${promoId}-`;
  Object.keys(localStorage)
    .filter(key => key.startsWith(draftPrefix))
    .forEach(key => localStorage.removeItem(key));
  sessionStorage.removeItem(`learncpnb-practice-content-${promoId}`);
  return promotion;
}

async function loadPromoActivity(promoId) {
  const storageKey = `learncpnb-practice-content-${promoId}`;
  const prefetched = sessionStorage.getItem(storageKey);
  if (prefetched) return JSON.parse(prefetched);

  const filename = `file/news/promo_${String(promoId).padStart(2, '0')}.json`;
  if ('caches' in window) {
    const cachedResponse = await caches.match(new URL(filename, document.baseURI).href);
    if (cachedResponse) return cachedResponse.json();
  }

  const response = await fetch(filename);
  if (!response.ok) throw new Error(`No se pudo cargar la actividad (${response.status}).`);
  const activity = await response.json();
  sessionStorage.setItem(storageKey, JSON.stringify(activity));
  return activity;
}

function promoQuizDraftKey(promoId, blockIndex) {
  return `learncpnb-promo-progress-${promoId}-${blockIndex}`;
}

function readPromoQuizDraft(promoId, blockIndex, questions) {
  const saved = localStorage.getItem(promoQuizDraftKey(promoId, blockIndex));
  if (!saved) return [];
  const answers = JSON.parse(saved);
  if (
    !Array.isArray(answers) ||
    answers.length !== questions.length ||
    answers.some((selected, questionIndex) =>
      !Array.isArray(selected) ||
      selected.some(optionIndex =>
        !Number.isSafeInteger(optionIndex) ||
        optionIndex < 0 ||
        optionIndex >= questions[questionIndex].opciones.length
      ) ||
      new Set(selected).size !== selected.length ||
      (questions[questionIndex].opciones.filter(option => option.correcta).length === 1 &&
        selected.length > 1)
    )
  ) {
    throw new Error('El avance guardado de la actividad no es válido.');
  }
  return answers;
}

function savePromoQuizDraft(promoId, blockIndex, form) {
  const fieldsets = [...form.querySelectorAll('.promo-question')];
  const answers = Array.from({ length: fieldsets.length }, () => []);
  fieldsets.forEach(fieldset => {
    const questionIndex = Number(fieldset.dataset.questionIndex);
    if (!Number.isSafeInteger(questionIndex) || questionIndex < 0 || questionIndex >= answers.length) {
      throw new Error('No se pudo guardar el avance del cuestionario.');
    }
    answers[questionIndex] = [...fieldset.querySelectorAll('input:checked')]
      .map(input => Number(input.value));
  });
  localStorage.setItem(promoQuizDraftKey(promoId, blockIndex), JSON.stringify(answers));
}

function createPracticeComments(practiceKey, onFinish) {
  const storageKey = `learncpnb-practice-comments-${practiceKey}`;
  const readComments = () => {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return [];
    const comments = JSON.parse(saved);
    if (!Array.isArray(comments) || comments.some(comment =>
      !comment ||
      typeof comment.id !== 'string' ||
      typeof comment.text !== 'string' ||
      typeof comment.createdAt !== 'string'
    )) throw new Error('El formato de los comentarios de práctica no es válido.');
    return comments;
  };

  const backdrop = createPromoElement('div', 'practice-comments-backdrop');
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'practiceCommentsTitle');

  const card = createPromoElement('section', 'practice-comments');
  const close = createPromoElement('button', 'practice-comments-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Cerrar opinión');
  close.onclick = () => {
    backdrop.remove();
    if (onFinish) onFinish();
  };
  const title = createPromoElement(
    'h2',
    'practice-comments-title',
    '¿Qué tal te ha parecido LearnPNB?'
  );
  title.id = 'practiceCommentsTitle';
  const form = createPromoElement('form', 'practice-comments-form');
  const textLabel = createPromoElement('label', 'practice-comment-field');
  textLabel.append(document.createTextNode('¿Qué crees que deberíamos cambiar o mejorar en la app?'));
  const textInput = document.createElement('textarea');
  textInput.className = 'practice-comment-input practice-comment-textarea';
  textInput.name = 'comment';
  textInput.rows = 5;
  textInput.maxLength = 3000;
  textInput.required = true;
  textLabel.appendChild(textInput);
  const status = createPromoElement('p', 'practice-comments-status');
  status.setAttribute('role', 'status');
  const submit = createPromoElement('button', 'practice-comment-submit');
  submit.type = 'submit';
  submit.textContent = 'Enviar';

  form.append(textLabel, status, submit);
  card.append(close, title, form);
  backdrop.appendChild(card);

  form.onsubmit = event => {
    event.preventDefault();
    const text = textInput.value.trim();
    if (!text) {
      status.textContent = 'Escribe tu opinión antes de enviarla.';
      textInput.focus();
      return;
    }
    const comment = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      text,
      createdAt: new Date().toISOString()
    };
    try {
      const comments = readComments();
      comments.push(comment);
      localStorage.setItem(storageKey, JSON.stringify(comments));
      card.replaceChildren(
        createPromoCheckIcon('practice-comments-success-icon'),
        createPromoElement('p', 'practice-comments-success-title', 'Tu opinión vale por mil'),
        createPromoElement('p', 'practice-comments-success-text', 'Se envió')
      );
      window.setTimeout(() => {
        backdrop.remove();
        if (onFinish) onFinish();
      }, 1400);
    } catch (error) {
      console.error('No se pudo guardar el comentario de práctica.', error);
      status.textContent = 'No se pudo enviar tu opinión.';
    }
  };

  document.body.appendChild(backdrop);
  textInput.focus();
  return backdrop;
}

function createPromoElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function createPromoCheckIcon(className) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.classList.add(className);
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('focusable', 'false');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'm5 12 4 4L19 6');
  icon.appendChild(path);
  return icon;
}

function shufflePromoItems(items) {
  const shuffled = items.slice();
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function showQuizFeedback(isCorrect, onDismiss, detail, message) {
  window.clearTimeout(promoFeedbackTimeout);
  promoFeedbackElement?.remove();

  const backdrop = createPromoElement(
    'div',
    `promo-feedback-backdrop ${isCorrect ? 'promo-feedback-backdrop--correct' : 'promo-feedback-backdrop--incorrect'}`
  );
  backdrop.setAttribute('role', 'alert');
  backdrop.setAttribute('aria-live', 'assertive');
  backdrop.setAttribute('aria-atomic', 'true');

  const card = createPromoElement('div', 'promo-feedback-card');
  const icon = isCorrect
    ? createPromoCheckIcon('promo-feedback-icon')
    : createPromoElement('span', 'promo-feedback-icon', '!');
  if (!isCorrect) icon.setAttribute('aria-hidden', 'true');
  card.append(
    icon,
    createPromoElement(
      'p',
      'promo-feedback-message',
      message || (isCorrect ? '¡Correcto!' : 'Respuesta incorrecta')
    ),
    ...(!isCorrect
      ? [createPromoElement('p', 'promo-feedback-hint', detail || 'Inténtalo de nuevo.')]
      : detail ? [createPromoElement('p', 'promo-feedback-hint', detail)] : [])
  );
  backdrop.appendChild(card);
  document.body.appendChild(backdrop);
  promoFeedbackElement = backdrop;

  promoFeedbackTimeout = window.setTimeout(() => {
    backdrop.remove();
    promoFeedbackElement = undefined;
    promoFeedbackTimeout = undefined;
    if (onDismiss) onDismiss();
  }, detail ? 3000 : 1500);
}

function promoUrl(value, label) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Falta el enlace de ${label}.`);
  }

  try {
    const url = new URL(value, document.baseURI);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error();
    return url;
  } catch {
    throw new Error(`El enlace de ${label} no es válido.`);
  }
}

function appendExternalLink(container, value, label, buttonText = 'Abrir enlace') {
  const url = promoUrl(value, label);
  const link = createPromoElement('a', 'promo-action', buttonText);
  link.href = url.href;
  if (url.origin !== window.location.origin) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  container.appendChild(link);
}

function normalizeVideoUrl(value) {
  const url = promoUrl(value, 'el video');
  if (url.protocol !== 'https:') throw new Error('El video debe usar una dirección HTTPS.');

  if (url.hostname === 'youtu.be') {
    const id = url.pathname.slice(1);
    if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
  }
  if (['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(url.hostname)) {
    const id = url.pathname === '/watch' ? url.searchParams.get('v') : '';
    if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
    if (url.pathname.startsWith('/embed/')) return url.href;
  }
  if (url.hostname === 'www.youtube-nocookie.com' && url.pathname.startsWith('/embed/')) {
    return url.href;
  }
  if (url.hostname === 'player.vimeo.com' && url.pathname.startsWith('/video/')) {
    return url.href;
  }
  throw new Error('Usa un enlace de inserción de YouTube o Vimeo para el video.');
}

function renderTextBlock(block, section) {
  if (block.texto) section.appendChild(createPromoElement('p', 'promo-copy', block.texto));
}

function renderImageBlock(block, section) {
  const url = promoUrl(block.url, 'la imagen');
  const image = createPromoElement('img', 'promo-image');
  image.src = url.href;
  image.alt = block.alt || block.titulo || 'Imagen de la actividad';
  image.loading = 'lazy';
  section.appendChild(image);
  renderTextBlock(block, section);
}

function renderVideoBlock(block, section) {
  const frame = document.createElement('iframe');
  frame.className = 'promo-video';
  frame.src = normalizeVideoUrl(block.url);
  frame.title = block.titulo || 'Video de la actividad';
  frame.loading = 'lazy';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  frame.allowFullscreen = true;
  section.appendChild(frame);
  renderTextBlock(block, section);
}

function renderLinkBlock(block, section) {
  renderTextBlock(block, section);
  appendExternalLink(section, block.url, 'el recurso', block.textoBoton || 'Abrir recurso');
}

function renderOfferBlock(block, section) {
  renderTextBlock(block, section);
  if (block.precio) section.appendChild(createPromoElement('p', 'promo-price', block.precio));
  if (block.condiciones) section.appendChild(createPromoElement('p', 'promo-copy', block.condiciones));
  appendExternalLink(section, block.url, 'la promoción', block.textoBoton || 'Ver promoción');
}

function renderQuizBlock(block, section, blockIndex, nextPromoId, onComplete, completionContext, promoId) {
  if (!Array.isArray(block.preguntas) || !block.preguntas.length) {
    throw new Error(`El cuestionario ${blockIndex + 1} debe tener al menos una pregunta.`);
  }
  const form = document.createElement('form');
  form.className = 'promo-quiz';

  const fieldsetsByQuestionIndex = new Map();
  const shuffledQuestions = shufflePromoItems(
    block.preguntas.map((question, questionIndex) => ({ question, questionIndex }))
  );
  shuffledQuestions.forEach(({ question, questionIndex }) => {
    const correctOptions = Array.isArray(question?.opciones)
      ? question.opciones.filter(option => option && option.correcta === true).length
      : 0;
    const isMultipleSelection = correctOptions > 1;
    if (
      !question ||
      typeof question.pregunta !== 'string' ||
      !Array.isArray(question.opciones) ||
      question.opciones.length < 2 ||
      correctOptions < 1 ||
      question.opciones.some(option =>
        !option ||
        typeof option.texto !== 'string' ||
        typeof option.correcta !== 'boolean'
      )
    ) {
      throw new Error(`La pregunta ${questionIndex + 1} del cuestionario ${blockIndex + 1} tiene datos inválidos.`);
    }

    const fieldset = document.createElement('fieldset');
    fieldset.className = 'promo-question';
    fieldset.dataset.questionIndex = String(questionIndex);
    fieldset.dataset.shownAt = String(performance.now());
    fieldsetsByQuestionIndex.set(questionIndex, fieldset);
    const legend = createPromoElement('legend', '', question.pregunta);
    fieldset.appendChild(legend);
    if (isMultipleSelection) {
      fieldset.appendChild(createPromoElement('p', 'promo-quiz-progress', 'Selecciona todas las respuestas correctas.'));
    }

    const shuffledOptions = shufflePromoItems(
      question.opciones.map((option, optionIndex) => ({ option, optionIndex }))
    );
    shuffledOptions.forEach(({ option, optionIndex }) => {
      const label = createPromoElement('label', 'promo-option');
      const input = document.createElement('input');
      input.type = isMultipleSelection ? 'checkbox' : 'radio';
      input.name = `promo-${blockIndex}-question-${questionIndex}`;
      input.value = String(optionIndex);
      input.required = !isMultipleSelection;
      const optionText = createPromoElement('span', 'promo-option-text', option.texto);
      const selectionMark = createPromoCheckIcon('promo-option-check');
      label.append(input, optionText, selectionMark);
      input.addEventListener('change', () => {
        fieldset.querySelectorAll('.promo-option').forEach(optionLabel => {
          const answerInput = optionLabel.querySelector('input');
          optionLabel.classList.toggle('is-selected', answerInput.checked);
        });
      });
      fieldset.appendChild(label);
    });
    form.appendChild(fieldset);
  });
  const savedAnswers = readPromoQuizDraft(promoId, blockIndex, block.preguntas);
  savedAnswers.forEach((selectedOptions, questionIndex) => {
    const fieldset = fieldsetsByQuestionIndex.get(questionIndex);
    selectedOptions.forEach(optionIndex => {
      fieldset.querySelector(`input[value="${optionIndex}"]`).checked = true;
    });
    fieldset.querySelectorAll('.promo-option').forEach(label => {
      label.classList.toggle('is-selected', label.querySelector('input').checked);
    });
  });

  const progress = createPromoElement('div', 'promo-lesson-progress');
  const progressLabel = createPromoElement(
    'span',
    'promo-lesson-progress-label',
    `Reto ${blockIndex + 1} · ${block.preguntas.length} ${block.preguntas.length === 1 ? 'pregunta' : 'preguntas'}`
  );
  const progressTrack = createPromoElement('div', 'promo-lesson-progress-track');
  progressTrack.setAttribute('role', 'progressbar');
  progressTrack.setAttribute('aria-label', 'Preguntas respondidas');
  progressTrack.setAttribute('aria-valuemin', '0');
  progressTrack.setAttribute('aria-valuemax', String(block.preguntas.length));
  progressTrack.setAttribute('aria-valuenow', '0');
  const progressFill = createPromoElement('span', 'promo-lesson-progress-fill');
  progressTrack.appendChild(progressFill);
  progress.append(progressLabel, progressTrack);

  const updateProgress = () => {
    const answered = [...form.querySelectorAll('.promo-question')].filter(fieldset =>
      fieldset.querySelector('input:checked')
    ).length;
    progressTrack.setAttribute('aria-valuenow', String(answered));
    progressFill.style.width = `${(answered / block.preguntas.length) * 100}%`;
  };
  form.addEventListener('change', () => {
    updateProgress();
    savePromoQuizDraft(promoId, blockIndex, form);
  });
  updateProgress();

  const submit = createPromoElement('button', 'promo-action promo-action--icon-only');
  submit.type = 'submit';
  submit.setAttribute('aria-label', 'Verificar respuestas');
  submit.title = 'Verificar respuestas';
  submit.appendChild(createPromoCheckIcon('promo-action-icon'));
  const status = createPromoElement('p', 'promo-quiz-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  form.prepend(progress);
  form.append(submit, status);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const formData = new FormData(form);
    const incorrectFieldsets = [];
    const selectedAnswers = [];
    let pointsSaveFailed = false;
    block.preguntas.forEach((question, questionIndex) => {
      const fieldset = fieldsetsByQuestionIndex.get(questionIndex);
      const name = `promo-${blockIndex}-question-${questionIndex}`;
      const correctCount = question.opciones.filter(option => option.correcta).length;
      const selectedOptions = correctCount > 1
        ? formData.getAll(name).map(Number)
        : [Number(formData.get(name))];
      const correct = selectedOptions.length === correctCount &&
        selectedOptions.every(selected => question.opciones[selected]?.correcta);
      selectedOptions.forEach(selected => {
        const selectedInput = fieldset.querySelector(`input[value="${selected}"]`);
        selectedAnswers.push({
          label: selectedInput.closest('.promo-option'),
          correct: question.opciones[selected].correcta
        });
      });
      if (!correct) {
        incorrectFieldsets.push(fieldset);
      } else if (fieldset.dataset.starPointsAwarded !== 'true') {
        if (awardAnswerPoints(Number(fieldset.dataset.shownAt))) {
          fieldset.dataset.starPointsAwarded = 'true';
        } else {
          pointsSaveFailed = true;
        }
      }
    });

    if (incorrectFieldsets.length) {
      selectedAnswers.forEach(({ label, correct }) => {
        label.classList.add(correct ? 'is-correct' : 'is-incorrect');
      });
      const state = losePracticeLife();
      playPracticeSound(state.lives === 0 ? 'total-defeat' : 'defeat');
      const onDismiss = state.lives === 0
        ? () => redirectToFunctionMaterial(state.cooldownUntil)
        : () => {
            incorrectFieldsets.forEach(fieldset => {
              fieldset.querySelectorAll('.promo-option').forEach(optionLabel => {
                const input = optionLabel.querySelector('input');
                input.checked = false;
                optionLabel.classList.remove('is-selected', 'is-incorrect', 'is-correct');
              });
            });
            savePromoQuizDraft(promoId, blockIndex, form);
          };
      showQuizFeedback(false, onDismiss, getLifeLossMessage(state));
      if (pointsSaveFailed) {
        status.textContent = 'No se pudieron guardar los puntos estrella de una o más respuestas correctas.';
      }
      return;
    }
    selectedAnswers.forEach(({ label }) => label.classList.add('is-correct'));
    submit.disabled = true;
    const completionResult = onComplete();
    const activityCompleted = Boolean(completionResult);
    const promotion = completionResult && typeof completionResult === 'object'
      ? completionResult.promotion
      : null;
    const sectionCompleted = activityCompleted && completionContext.isLastActivity;
    playPracticeSound(sectionCompleted ? 'section-victory' : 'victory');
    showQuizFeedback(true, () => {
      if (activityCompleted) {
        if (promotion === 'official' && !window.LearnCPNBProfile.hasLocalProfile()) {
          window.LearnCPNBProfile.redirectToOfficialRegistration();
        } else if (sectionCompleted) {
          const returnToCatalog = () => {
            const catalogUrl = new URL('index.html', document.baseURI);
            catalogUrl.searchParams.set('view', 'function');
            catalogUrl.searchParams.set('promos', '1');
            catalogUrl.searchParams.set('section', completionContext.sectionName);
            window.location.assign(catalogUrl.href);
          };
          createPracticeComments(`seccion-${completionContext.sectionName}`, returnToCatalog);
        } else {
          loadNextPromo(nextPromoId).catch(error => {
            console.error('No se pudo cargar la siguiente actividad.', error);
            promoContent.replaceChildren(createPromoElement('p', 'content-status', error.message));
          });
        }
      }
    }, promotion === 'official'
      ? 'Completaste los 40 niveles de la primera fase y alcanzaste el nivel de Oficial.'
      : sectionCompleted ? 'Has completado todas las actividades de esta sección.' : undefined,
    promotion === 'official'
      ? '¡Felicitaciones! Has alcanzado el nivel de Oficial.'
      : sectionCompleted ? `¡Completaste ${completionContext.sectionName}!` : undefined);
    status.textContent = `Resultado: ${block.preguntas.length} de ${block.preguntas.length} respuestas correctas.` +
      (pointsSaveFailed ? ' No se pudieron guardar los puntos estrella de una o más respuestas.' : '');
  });

  section.appendChild(form);
}

function renderContentBlock(block, index, nextPromoId, onQuizComplete, completionContext, promoId) {
  const supportedTypes = ['texto', 'imagen', 'video', 'enlace', 'promocion', 'quiz'];
  if (!block || !supportedTypes.includes(block.tipo)) {
    throw new Error(`El bloque ${index + 1} tiene un tipo no compatible.`);
  }

  const section = createPromoElement('section', `promo-section promo-section--${block.tipo}`);
  if (block.titulo) section.appendChild(createPromoElement('h2', 'promo-section-title', block.titulo));

  switch (block.tipo) {
    case 'texto':
      renderTextBlock(block, section);
      break;
    case 'imagen':
      renderImageBlock(block, section);
      break;
    case 'video':
      renderVideoBlock(block, section);
      break;
    case 'enlace':
      renderLinkBlock(block, section);
      break;
    case 'promocion':
      renderOfferBlock(block, section);
      break;
    case 'quiz':
      renderQuizBlock(block, section, index, nextPromoId, onQuizComplete, completionContext, promoId);
      break;
  }

  return section;
}

function renderPromo(promo, promoId) {
  if (!promo || typeof promo.titulo !== 'string' || typeof promo.descripcion !== 'string') {
    throw new Error('La promoción debe incluir titulo y descripcion.');
  }
  if (promo.contenido !== undefined && !Array.isArray(promo.contenido)) {
    throw new Error('El campo contenido debe ser una lista de bloques.');
  }
  const params = new URLSearchParams(window.location.search);
  const sectionName = params.get('sectionName');
  const sectionIdsValue = params.get('sectionIds');
  const sectionIds = sectionIdsValue === null
    ? null
    : sectionIdsValue.split(',').map(value => Number(value));
  if (
    (sectionName !== null && (!sectionName.trim() || sectionName.length > 80)) ||
    (sectionIds !== null &&
      (!sectionIds.length ||
        sectionIds.some(id => !Number.isSafeInteger(id) || id < 1 || id > 999) ||
        new Set(sectionIds).size !== sectionIds.length ||
        !sectionIds.includes(promoId)))
  ) {
    throw new Error('El orden de actividades de esta sección no es válido.');
  }
  const sectionIndex = sectionIds?.indexOf(promoId) ?? -1;
  const nextPromoId = sectionIds
    ? sectionIds[sectionIndex + 1] ?? null
    : promo.siguiente === undefined ? promoId + 1 : promo.siguiente;
  if (
    nextPromoId !== null &&
    (!Number.isSafeInteger(nextPromoId) || nextPromoId < 1 || nextPromoId > 999)
  ) {
    throw new Error('El enlace a la siguiente actividad no es válido.');
  }

  document.title = `${promo.titulo} | Tu learn | CPNB`;
  const heading = createPromoElement('div', 'promo-heading');
  heading.append(
    createPromoElement('h1', '', promo.titulo),
    createPromoElement('p', '', promo.descripcion)
  );
  const quizBlocks = (promo.contenido || [])
    .map((block, index) => block?.tipo === 'quiz' ? index : -1)
    .filter(index => index >= 0);
  const completedQuizBlocks = new Set();
  const completionContext = {
    isLastActivity: Boolean(sectionIds && sectionName && nextPromoId === null),
    sectionName
  };
  const onQuizComplete = blockIndex => {
    completedQuizBlocks.add(blockIndex);
    if (completedQuizBlocks.size !== quizBlocks.length) return false;
    return { promotion: markPromoCompleted(promoId) };
  };
  const sections = (promo.contenido || []).map((block, index) =>
    renderContentBlock(block, index, nextPromoId, onQuizComplete, completionContext, promoId)
  );
  promoContent.replaceChildren(
    heading,
    ...sections
  );
}

async function loadKeyPracticeEntries() {
  const response = await fetch('file/funcion/fuc_02.json');
  if (!response.ok) {
    throw new Error(`No se pudo cargar el material de claves (${response.status}).`);
  }
  const resource = await response.json();
  if (!resource || !Array.isArray(resource.categoria)) {
    throw new Error('El material de claves no tiene un formato válido.');
  }

  const entries = resource.categoria.flatMap(category => {
    if (
      !category ||
      typeof category.nombre !== 'string' ||
      !Array.isArray(category.subcategorias)
    ) {
      throw new Error('Una categoría del material de claves no tiene un formato válido.');
    }
    return category.subcategorias.flatMap(subcategory => {
      if (!subcategory || !Array.isArray(subcategory.articulos)) {
        throw new Error(`La categoría ${category.nombre} contiene datos de claves inválidos.`);
      }
      return subcategory.articulos
        .filter(article =>
          article &&
          typeof article.numART === 'string' &&
          article.numART.trim() &&
          typeof article.tituloART === 'string' &&
          article.tituloART.trim()
        )
        .map(article => ({
          category: category.nombre.trim(),
          number: article.numART.trim(),
          meaning: article.tituloART.trim()
        }));
    });
  });
  if (entries.length < 4) {
    throw new Error('No hay suficientes claves para preparar la práctica.');
  }
  return entries;
}

function createKeyPracticeQuestionPool(entries) {
  const countBy = selector => {
    const counts = new Map();
    entries.forEach(entry => {
      const value = selector(entry);
      counts.set(value, (counts.get(value) || 0) + 1);
    });
    return counts;
  };
  const meaningCounts = countBy(entry => entry.meaning);
  const categoryMeaningCounts = countBy(entry => `${entry.category}\0${entry.meaning}`);
  const categoryNumberCounts = countBy(entry => `${entry.category}\0${entry.number}`);
  const uniqueMeanings = entries.filter(entry =>
    meaningCounts.get(entry.meaning) === 1 &&
    categoryNumberCounts.get(`${entry.category}\0${entry.number}`) === 1
  );
  const uniqueCategoryMeanings = entries.filter(entry =>
    categoryMeaningCounts.get(`${entry.category}\0${entry.meaning}`) === 1 &&
    categoryNumberCounts.get(`${entry.category}\0${entry.number}`) === 1
  );
  const questions = [];

  function addQuestions(mode, targets, optionEntries) {
    targets.forEach(target => {
      const answer = mode === 'meaning'
        ? target.meaning
        : mode === 'code'
          ? `${target.category} ${target.number}`
          : target.number;
      const getLabel = entry => mode === 'meaning'
        ? entry.meaning
        : mode === 'code'
          ? `${entry.category} ${entry.number}`
          : entry.number;
      const optionsByLabel = new Map();
      optionEntries.forEach(entry => {
        const label = getLabel(entry);
        if (!optionsByLabel.has(label)) {
          optionsByLabel.set(label, { texto: label, correcta: label === answer });
        }
      });
      const correctOption = optionsByLabel.get(answer);
      const distractors = shufflePromoItems(
        Array.from(optionsByLabel.values()).filter(option => !option.correcta)
      ).slice(0, 3);
      if (!correctOption || distractors.length < 3) return;

      questions.push({
        pregunta: mode === 'meaning'
          ? `¿Qué significa ${target.category} ${target.number}?`
          : mode === 'code'
            ? `¿Qué clave corresponde a «${target.meaning}»?`
            : `Completa: ${target.category} ____ = «${target.meaning}».`,
        opciones: shufflePromoItems([...distractors, correctOption]),
        explicacion: `${target.category} ${target.number} significa «${target.meaning}».`
      });
    });
  }

  addQuestions('meaning', uniqueMeanings, uniqueMeanings);
  addQuestions('code', uniqueMeanings, entries);
  entries.forEach(target => {
    addQuestions(
      'number',
      uniqueCategoryMeanings.includes(target) ? [target] : [],
      entries.filter(entry => entry.category === target.category)
    );
  });

  if (!questions.length) {
    throw new Error('No se pudieron preparar preguntas de claves con respuestas válidas.');
  }
  return shufflePromoItems(questions);
}

function renderKeyPracticePage(entries) {
  document.title = 'Práctica de claves policiales | Tu learn | CPNB';
  const heading = createPromoElement('div', 'promo-heading');
  heading.append(
    createPromoElement('h1', '', 'Práctica de claves policiales'),
    createPromoElement('p', '', 'Recuerda las claves y sus significados. Cada pregunta aparece en un orden aleatorio.')
  );

  const section = createPromoElement('section', 'promo-section promo-section--quiz');
  section.appendChild(createPromoElement('h2', 'promo-section-title', 'Responde y practica'));
  const form = document.createElement('form');
  form.className = 'promo-quiz';
  section.appendChild(form);
  let questionPool = createKeyPracticeQuestionPool(entries);
  let questionNumber = 0;
  let previousQuestion;
  let currentQuestion;
  let currentQuestionStartedAt = 0;

  function showQuestion(question) {
    const previousCurrentQuestion = currentQuestion;
    currentQuestion = question || questionPool.shift();
    if (!currentQuestion) {
      questionPool = createKeyPracticeQuestionPool(entries);
      currentQuestion = questionPool.shift();
      if (currentQuestion.pregunta === previousQuestion && questionPool.length) {
        questionPool.push(currentQuestion);
        currentQuestion = questionPool.shift();
      }
    }
    if (currentQuestion !== previousCurrentQuestion) {
      currentQuestionStartedAt = performance.now();
    }
    form.replaceChildren();
    form.appendChild(createPromoElement('p', 'promo-quiz-progress', `Pregunta ${questionNumber + 1}`));
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'promo-question';
    fieldset.appendChild(createPromoElement('legend', '', currentQuestion.pregunta));
    currentQuestion.opciones.forEach((option, index) => {
      const label = createPromoElement('label', 'promo-option');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'key-practice-answer';
      input.value = String(index);
      input.required = true;
      const text = createPromoElement('span', 'promo-option-text', option.texto);
      label.append(input, text, createPromoCheckIcon('promo-option-check'));
      input.addEventListener('change', () => {
        fieldset.querySelectorAll('.promo-option').forEach(optionLabel => {
          optionLabel.classList.toggle(
            'is-selected',
            optionLabel.querySelector('input[type="radio"]').checked
          );
        });
      });
      fieldset.appendChild(label);
    });
    const submit = createPromoElement('button', 'promo-action promo-action--icon-only');
    submit.type = 'submit';
    submit.setAttribute('aria-label', 'Verificar respuesta');
    submit.title = 'Verificar respuesta';
    submit.appendChild(createPromoCheckIcon('promo-action-icon'));
    const status = createPromoElement('p', 'promo-quiz-status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    form.append(fieldset, submit, status);
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const selected = Number(new FormData(form).get('key-practice-answer'));
    const option = currentQuestion.opciones[selected];
    const selectedLabel = form.querySelectorAll('.promo-option')[selected];
    if (!option.correcta) {
      selectedLabel.classList.add('is-incorrect');
      const state = losePracticeLife();
      playPracticeSound(state.lives === 0 ? 'total-defeat' : 'defeat');
      showQuizFeedback(
        false,
        state.lives === 0
          ? () => redirectToFunctionMaterial(state.cooldownUntil)
          : () => showQuestion(currentQuestion),
        getLifeLossMessage(state)
      );
      return;
    }

    selectedLabel.classList.add('is-correct');
    form.querySelector('button[type="submit"]').disabled = true;
    const completedQuestion = currentQuestion;
    const pointsSaved = awardAnswerPoints(currentQuestionStartedAt);
    playPracticeSound('victory');
    showQuizFeedback(true, () => {
      questionNumber += 1;
      previousQuestion = completedQuestion.pregunta;
      showQuestion();
    }, [
      completedQuestion.explicacion,
      pointsSaved ? '' : 'No se pudieron guardar los puntos estrella.'
    ].filter(Boolean).join(' '));
  });

  showQuestion();
  promoContent.replaceChildren(heading, section);
}

async function loadPromo() {
  const lifeState = getPracticeLifeState();
  if (lifeState.lives === 0) {
    redirectToFunctionMaterial(lifeState.cooldownUntil);
    return;
  }
  updateLifeMeter(lifeState);
  window.addEventListener('storage', event => {
    if (event.key === practiceLivesStorageKey) {
      updateLifeMeter(getPracticeLifeState());
    }
  });

  const params = new URLSearchParams(window.location.search);
  const isKeyPractice = params.get('practice') === 'keys';
  const id = isKeyPractice ? null : Number(params.get('id') || 1);
  if (!isKeyPractice && (!Number.isSafeInteger(id) || id < 1 || id > 999)) {
    throw new Error('El enlace de la actividad no es válido.');
  }
  const completedPromoIds = getCompletedPromoIds();
  const routePromise = getPracticeRouteIds();
  const activityPromise = isKeyPractice
    ? loadKeyPracticeEntries()
    : loadPromoActivity(id);
  const settledActivityPromise = activityPromise.then(
    value => ({ value }),
    error => ({ error })
  );
  const routeIds = await routePromise;
  const firstIncompleteId = routeIds.find(id => !completedPromoIds.includes(id));
  const sectionName = 'Ruta de prácticas';
  const practiceIndex = routeIds.indexOf(id);

  const redirectToAvailableActivity = id => {
    const nextUrl = new URL('page/promo.html', document.baseURI);
    const nextParams = new URLSearchParams();
    nextParams.set('id', String(id));
    nextParams.set('sectionIds', routeIds.join(','));
    nextParams.set('sectionName', sectionName);
    nextUrl.search = nextParams.toString();
    window.location.replace(nextUrl.href);
  };

  if (isKeyPractice) {
    if (firstIncompleteId !== undefined) {
      redirectToAvailableActivity(firstIncompleteId);
      return;
    }
    const result = await settledActivityPromise;
    if (result.error) throw result.error;
    renderKeyPracticePage(result.value);
    return;
  }

  if (!routeIds.includes(id)) {
    throw new Error('La actividad no pertenece a la ruta de prácticas.');
  }
  if (practiceIndex >= freePracticeLevelLimit && !window.LearnCPNBProfile.hasLocalProfile()) {
    window.LearnCPNBProfile.redirectToOfficialRegistration();
    return;
  }
  if (completedPromoIds.includes(id)) {
    if (firstIncompleteId !== undefined) {
      redirectToAvailableActivity(firstIncompleteId);
    } else {
      window.location.replace('index.html?view=function&promos=1');
    }
    return;
  }
  if (firstIncompleteId !== id) {
    redirectToAvailableActivity(firstIncompleteId);
    return;
  }

  params.set('sectionIds', routeIds.join(','));
  params.set('sectionName', sectionName);
  window.history.replaceState(null, '', `${window.location.pathname}?${params}`);
  const result = await settledActivityPromise;
  if (result.error) throw result.error;
  await renderPromo(result.value, id);
  const nextPracticeIndex = practiceIndex + 1;
  if (
    nextPracticeIndex < freePracticeLevelLimit ||
    window.LearnCPNBProfile.hasLocalProfile()
  ) {
    prefetchNextPracticeActivity(routeIds[nextPracticeIndex]);
  }
}

function prefetchNextPracticeActivity(promoId) {
  if (!promoId) return;
  const prefetch = () => {
    loadPromoActivity(promoId)
      .catch(error => console.warn(`No se pudo anticipar la siguiente actividad (${promoId}).`, error));
  };
  prefetch();
}

async function loadNextPromo(nextPromoId) {
  if (nextPromoId === null) {
    window.location.assign('index.html?view=function&promos=1');
    return;
  }

  if (!Number.isSafeInteger(nextPromoId) || nextPromoId < 1 || nextPromoId > 999) {
    throw new Error('El enlace a la siguiente actividad no es válido.');
  }
  const routeIds = await getPracticeRouteIds();
  const firstIncompleteId = routeIds.find(id => !getCompletedPromoIds().includes(id));
  if (firstIncompleteId !== nextPromoId) {
    throw new Error('La siguiente actividad no está desbloqueada.');
  }

  const params = new URLSearchParams(window.location.search);
  params.set('id', String(nextPromoId));
  params.set('sectionIds', routeIds.join(','));
  params.set('sectionName', 'Ruta de prácticas');
  window.history.replaceState(null, '', `${window.location.pathname}?${params}`);
  promoContent.replaceChildren(createPromoElement('p', 'content-status', 'Cargando actividad...'));

  const activity = await loadPromoActivity(nextPromoId);
  await renderPromo(activity, nextPromoId);
  prefetchNextPracticeActivity(routeIds[routeIds.indexOf(nextPromoId) + 1]);
}

loadPromo().catch(error => {
  console.error('No se pudo mostrar la actividad.', error);
  promoContent.replaceChildren(createPromoElement('p', 'content-status', error.message));
});
