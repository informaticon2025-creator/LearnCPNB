(() => {
  const openButton = document.getElementById('openUserProfileButton');
  const profileView = document.getElementById('userProfileView');
  const form = document.getElementById('userProfileForm');
  const hasProfileUi = Boolean(openButton && profileView && form);

  const elements = {
    firstName: document.getElementById('userProfileFirstName'),
    lastName: document.getElementById('userProfileLastName'),
    email: document.getElementById('userProfileEmail'),
    password: document.getElementById('userProfilePassword'),
    passwordConfirm: document.getElementById('userProfilePasswordConfirm'),
    personalFields: document.getElementById('userProfilePersonalFields'),
    registrationFields: document.getElementById('userProfileRegistrationFields'),
    registrationSummary: document.getElementById('userProfileRegistrationSummary'),
    readonlyDetails: document.getElementById('userProfileReadonlyDetails'),
    readonlyFirstName: document.getElementById('userProfileReadonlyFirstName'),
    readonlyLastName: document.getElementById('userProfileReadonlyLastName'),
    readonlyEmail: document.getElementById('userProfileReadonlyEmail'),
    detailsTitle: document.getElementById('userProfileDetailsTitle'),
    title: document.getElementById('userProfileTitle'),
    accountType: document.getElementById('userProfileAccountType'),
    submitButton: document.getElementById('userProfileSubmitButton'),
    nextStepButton: document.getElementById('userProfileNextStepButton'),
    previousStepButton: document.getElementById('userProfilePreviousStepButton'),
    cancelButton: document.getElementById('cancelUserProfileButton'),
    imageInput: document.getElementById('userProfileImageInput'),
    avatarButton: document.getElementById('userProfileAvatarButton'),
    avatar: document.getElementById('userProfileAvatar'),
    avatarPlaceholder: document.getElementById('userProfileAvatarPlaceholder'),
    completedCount: document.getElementById('userProfileCompletedCount'),
    pointsCount: document.getElementById('userProfilePointsCount'),
    progressSection: document.getElementById('userProfileProgressSection'),
    preferencesSection: document.getElementById('userProfilePreferencesSection'),
    currentRank: document.getElementById('userProfileCurrentRank'),
    currentRankInsignia: document.getElementById('userProfileCurrentRankInsignia'),
    currentRankName: document.getElementById('userProfileCurrentRankName'),
    currentRankLevel: document.getElementById('userProfileCurrentRankLevel'),
    rankProgressText: document.getElementById('userProfileRankProgressText'),
    rankProgress: document.getElementById('userProfileRankProgress'),
    rankProgressFill: document.getElementById('userProfileRankProgressFill'),
    invertColors: document.getElementById('userProfileInvertColors'),
    fontSize: document.getElementById('userProfileFontSize'),
    fontSizeValue: document.getElementById('userProfileFontSizeValue'),
    status: document.getElementById('userProfileStatus')
  };
  const profileStorageKey = 'learncpnb-user-profile-v1';
  const backupStorageKey = 'learncpnb-profile-backup-json-v1';
  const completedPromosStorageKey = 'learncpnb-completed-promos-v2';
  const fontSizeStorageKey = 'learncpnb-font-size';
  const invertColorsStorageKey = 'learncpnb-invert-colors';
  const directoryDatabaseName = 'learncpnb-profile-backup';
  const directoryObjectStoreName = 'handles';
  const passwordAlgorithm = 'PBKDF2-SHA-256';
  const passwordIterations = 310000;
  const rankDefinitions = [
    { id: 'aspirante', name: 'Aspirante', requirement: 0 },
    { id: 'oficial', name: 'Oficial', requirement: 45 },
    { id: 'primer-oficial', name: 'Primer Oficial', requirement: 75 },
    { id: 'oficial-jefe', name: 'Oficial Jefe', requirement: 95 },
    { id: 'inspector', name: 'Inspector', locked: true },
    { id: 'primer-inspector', name: 'Primer Inspector', locked: true },
    { id: 'inspector-jefe', name: 'Inspector Jefe', locked: true },
    { id: 'comisario', name: 'Comisario', locked: true },
    { id: 'primer-comisario', name: 'Primer Comisario', locked: true },
    { id: 'comisario-jefe', name: 'Comisario Jefe', locked: true }
  ];
  let pendingAvatarDataUrl = '';
  let backupDirectoryHandle = null;
  let backupDirectoryPersistenceError = null;
  let syncNotice = '';

  function setStatus(message, kind = '') {
    if (!elements.status) return;
    elements.status.textContent = message;
    elements.status.className = `user-profile-status${kind ? ` is-${kind}` : ''}`;
  }

  function navigateProfile(action) {
    window.dispatchEvent(new CustomEvent('learncpnb:profile-navigation', { detail: action }));
  }

  function isAvatarDataUrl(value) {
    return value === '' ||
      (typeof value === 'string' &&
        value.length <= 700000 &&
        /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value));
  }

  function validateProfile(profile) {
    const credential = profile && profile.credential;
    if (
      !profile ||
      typeof profile !== 'object' ||
      Array.isArray(profile) ||
      typeof profile.firstName !== 'string' ||
      !profile.firstName.trim() ||
      profile.firstName.trim().length > 40 ||
      typeof profile.lastName !== 'string' ||
      !profile.lastName.trim() ||
      profile.lastName.trim().length > 40 ||
      typeof profile.email !== 'string' ||
      profile.email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email) ||
      !isAvatarDataUrl(profile.avatarDataUrl) ||
      !credential ||
      credential.algorithm !== passwordAlgorithm ||
      credential.iterations !== passwordIterations ||
      typeof credential.salt !== 'string' ||
      credential.salt.length !== 24 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(credential.salt) ||
      typeof credential.hash !== 'string' ||
      credential.hash.length !== 44 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(credential.hash)
    ) {
      throw new Error('El perfil guardado no tiene un formato válido.');
    }
    return {
      firstName: profile.firstName.trim(),
      lastName: profile.lastName.trim(),
      email: profile.email.trim().toLowerCase(),
      avatarDataUrl: profile.avatarDataUrl,
      credential: {
        algorithm: credential.algorithm,
        iterations: credential.iterations,
        salt: credential.salt,
        hash: credential.hash
      }
    };
  }

  function readProfile() {
    const saved = localStorage.getItem(profileStorageKey);
    if (!saved) return null;
    let profile;
    try {
      profile = JSON.parse(saved);
    } catch (error) {
      throw new Error('No se pudo leer el perfil guardado como JSON.', { cause: error });
    }
    return validateProfile(profile);
  }

  function encodeBase64(bytes) {
    return btoa(String.fromCharCode(...bytes));
  }

  async function createPasswordCredential(password) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('Este navegador no permite crear una contraseña local segura. Usa HTTPS o un navegador actualizado.');
    }
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derivedBits = await window.crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: passwordIterations, hash: 'SHA-256' },
      keyMaterial,
      256
    );
    return {
      algorithm: passwordAlgorithm,
      iterations: passwordIterations,
      salt: encodeBase64(salt),
      hash: encodeBase64(new Uint8Array(derivedBits))
    };
  }

  function showAvatar(dataUrl) {
    if (dataUrl) {
      elements.avatar.src = dataUrl;
      elements.avatar.hidden = false;
      elements.avatarPlaceholder.hidden = true;
      return;
    }
    elements.avatar.removeAttribute('src');
    elements.avatar.hidden = true;
    elements.avatarPlaceholder.hidden = false;
  }

  function getFontSize() {
    const stored = Number(localStorage.getItem(fontSizeStorageKey));
    return Number.isInteger(stored) && stored >= 14 && stored <= 22 ? stored : 16;
  }

  function setRegistrationStep(step, hasProfile = false) {
    const isRegistration = !hasProfile;
    const isPasswordStep = isRegistration && step === 2;
    elements.personalFields.hidden = isPasswordStep || hasProfile;
    elements.registrationFields.hidden = !isPasswordStep;
    elements.personalFields.querySelectorAll('input').forEach(input => {
      input.disabled = isPasswordStep || hasProfile;
    });
    elements.registrationFields.querySelectorAll('input').forEach(input => {
      input.disabled = !isPasswordStep;
    });
    elements.nextStepButton.hidden = !isRegistration || step !== 1;
    elements.previousStepButton.hidden = !isPasswordStep;
    elements.submitButton.hidden = hasProfile || (isRegistration && !isPasswordStep);
    elements.cancelButton.hidden = isPasswordStep;
    elements.detailsTitle.textContent = isPasswordStep ? 'Seguridad de la cuenta' : 'Datos personales';
    elements.readonlyDetails.hidden = !hasProfile;
    elements.currentRank.hidden = !hasProfile;
    elements.progressSection.hidden = isRegistration;
    elements.preferencesSection.hidden = isRegistration;
  }

  function applyPreferences(invertColors, fontSize) {
    localStorage.setItem(invertColorsStorageKey, String(invertColors));
    localStorage.setItem(fontSizeStorageKey, String(fontSize));
    document.documentElement.classList.toggle('color-inverted', invertColors);
    document.documentElement.style.setProperty('--app-font-size', `${fontSize}px`);

    const settingsInvertColors = document.getElementById('invertColorsSetting');
    const settingsFontSize = document.getElementById('fontSizeSetting');
    const settingsFontSizeValue = document.getElementById('fontSizeValue');
    if (settingsInvertColors) settingsInvertColors.checked = invertColors;
    if (settingsFontSize) settingsFontSize.value = String(fontSize);
    if (settingsFontSizeValue) settingsFontSizeValue.value = `${fontSize} px`;
  }

  function readCompletedPromoIds() {
    const saved = localStorage.getItem(completedPromosStorageKey);
    if (!saved) return [];
    let completedIds;
    try {
      completedIds = JSON.parse(saved);
    } catch (error) {
      throw new Error('No se pudo leer el progreso guardado.', { cause: error });
    }
    if (
      !Array.isArray(completedIds) ||
      completedIds.some(id => !Number.isSafeInteger(id) || id < 1 || id > 999)
    ) {
      throw new Error('El progreso guardado tiene un formato inválido.');
    }
    return [...new Set(completedIds)];
  }

  function appendSixPointStar(svg, centerX, centerY, radius) {
    const upperTriangle = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    upperTriangle.setAttribute(
      'd',
      `M ${centerX} ${centerY - radius} L ${centerX + radius * 0.87} ${centerY + radius / 2} L ${centerX - radius * 0.87} ${centerY + radius / 2} Z`
    );
    upperTriangle.setAttribute('class', 'rank-insignia-star');
    const lowerTriangle = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    lowerTriangle.setAttribute(
      'd',
      `M ${centerX} ${centerY + radius} L ${centerX + radius * 0.87} ${centerY - radius / 2} L ${centerX - radius * 0.87} ${centerY - radius / 2} Z`
    );
    lowerTriangle.setAttribute('class', 'rank-insignia-star');
    svg.append(upperTriangle, lowerTriangle);
  }

  function createRankInsignia(rank) {
    if (rank.id === 'aspirante') return null;

    const svgNamespace = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNamespace, 'svg');
    const rankIndex = rankDefinitions.indexOf(rank);
    svg.classList.add('user-profile-rank-svg');
    if (rank.locked) svg.classList.add('is-locked');
    svg.setAttribute('viewBox', '0 0 48 48');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    const shield = document.createElementNS(svgNamespace, 'path');
    shield.setAttribute('class', 'rank-insignia-shield');
    shield.setAttribute('d', 'M24 3 42 10v12c0 11-7.4 18-18 23C13.4 40 6 33 6 22V10L24 3Z');
    svg.append(shield);

    const starCount = rankIndex < 4 ? rankIndex : Math.min(3, ((rankIndex - 4) % 3) + 1);
    const starPositions = starCount === 1
      ? [24]
      : starCount === 2
        ? [18, 30]
        : [14, 24, 34];
    starPositions.forEach(centerX => {
      appendSixPointStar(svg, centerX, rankIndex < 4 ? 23 : 18, rankIndex < 4 ? 4 : 3.2);
    });

    const barCount = rankIndex >= 4 ? Math.floor((rankIndex - 4) / 3) + 1 : 0;
    for (let index = 0; index < barCount; index += 1) {
      const bar = document.createElementNS(svgNamespace, 'path');
      const y = 30 + index * 4;
      bar.setAttribute('class', 'rank-insignia-bar');
      bar.setAttribute('d', `M17 ${y}h14`);
      svg.append(bar);
    }
    return svg;
  }

  function renderRankProgress(completedCount) {
    const availableRanks = rankDefinitions.filter(rank => !rank.locked);
    const currentRank = [...availableRanks].reverse().find(rank => completedCount >= rank.requirement);
    const currentIndex = rankDefinitions.indexOf(currentRank);
    const nextRank = availableRanks.find(rank => rank.requirement > completedCount);
    elements.currentRankName.textContent = currentRank.name;
    elements.currentRankLevel.textContent = `Nivel ${currentIndex}`;
    elements.currentRankInsignia.replaceChildren();
    elements.currentRankInsignia.hidden = currentRank.id === 'aspirante';
    const currentRankInsignia = createRankInsignia(currentRank);
    if (currentRankInsignia) elements.currentRankInsignia.append(currentRankInsignia);

    if (nextRank) {
      const stageStart = currentRank.requirement;
      const stageSize = nextRank.requirement - stageStart;
      const stageProgress = completedCount - stageStart;
      const percent = Math.round((stageProgress / stageSize) * 100);
      elements.rankProgressText.textContent =
        `Faltan ${nextRank.requirement - completedCount} prácticas para alcanzar ${nextRank.name}.`;
      elements.rankProgress.setAttribute('aria-valuenow', String(percent));
      elements.rankProgressFill.style.width = `${percent}%`;
    } else {
      elements.rankProgressText.textContent = 'Las jerarquías desde Inspector permanecen bloqueadas por ahora.';
      elements.rankProgress.setAttribute('aria-valuenow', '100');
      elements.rankProgressFill.style.width = '100%';
    }

  }

  function updateProgress() {
    try {
      const completedCount = readCompletedPromoIds().length;
      elements.completedCount.textContent = String(completedCount);
      elements.pointsCount.textContent = String(completedCount);
      renderRankProgress(completedCount);
    } catch (error) {
      setStatus(error.message, 'error');
    }
  }

  function populateForm() {
    pendingAvatarDataUrl = '';
    elements.password.value = '';
    elements.passwordConfirm.value = '';
    let profile = null;
    try {
      profile = readProfile();
      setStatus(syncNotice);
    } catch (error) {
      setStatus(error.message, 'error');
    }
    elements.firstName.value = profile ? profile.firstName : '';
    elements.lastName.value = profile ? profile.lastName : '';
    elements.email.value = profile ? profile.email : '';
    elements.readonlyFirstName.textContent = profile ? profile.firstName : '';
    elements.readonlyLastName.textContent = profile ? profile.lastName : '';
    elements.readonlyEmail.textContent = profile ? profile.email : '';
    elements.title.textContent = profile
      ? `${profile.firstName} ${profile.lastName}`
      : 'Crear cuenta local';
    elements.accountType.textContent = profile
      ? profile.email
      : 'Regístrate para guardar tus datos en este dispositivo';
    elements.registrationSummary.textContent = '';
    setRegistrationStep(profile ? 0 : 1, Boolean(profile));
    elements.submitButton.textContent = 'Crear cuenta';
    pendingAvatarDataUrl = profile ? profile.avatarDataUrl : '';
    showAvatar(pendingAvatarDataUrl);
    elements.invertColors.checked = localStorage.getItem(invertColorsStorageKey) === 'true';
    elements.fontSize.value = String(getFontSize());
    elements.fontSizeValue.value = `${elements.fontSize.value} px`;
    updateProgress();
  }

  function collectBackupData(profile = readProfile(), preferences = null) {
    if (!profile) throw new Error('Primero debes crear una cuenta local.');
    profile = validateProfile(profile);
    const fontSize = preferences ? preferences.fontSize : getFontSize();
    if (!Number.isInteger(fontSize) || fontSize < 14 || fontSize > 22) {
      throw new Error('El tamaño de texto seleccionado no es válido.');
    }
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      profile,
      progress: { completedPromoIds: readCompletedPromoIds() },
      preferences: {
        fontSize,
        invertColors: preferences
          ? preferences.invertColors
          : localStorage.getItem(invertColorsStorageKey) === 'true'
      }
    };
  }

  function saveLocally() {
    const existingProfile = readProfile();
    if (!existingProfile) throw new Error('Primero debes crear una cuenta local.');
    const profile = validateProfile({
      ...existingProfile,
      avatarDataUrl: pendingAvatarDataUrl
    });
    const preferences = {
      fontSize: Number(elements.fontSize.value),
      invertColors: elements.invertColors.checked
    };
    const backup = collectBackupData(profile, preferences);
    localStorage.setItem(profileStorageKey, JSON.stringify(profile));
    applyPreferences(preferences.invertColors, preferences.fontSize);
    localStorage.setItem(backupStorageKey, JSON.stringify(backup));
    return backup;
  }

  async function registerLocalAccount() {
    let accountSaved = false;
    try {
      if (readProfile()) throw new Error('Ya existe una cuenta local en este dispositivo.');
      const firstName = elements.firstName.value.trim();
      const lastName = elements.lastName.value.trim();
      const email = elements.email.value.trim().toLowerCase();
      const password = elements.password.value;
      if (!firstName || firstName.length > 40 || !lastName || lastName.length > 40) {
        throw new Error('Escribe un nombre y un apellido de hasta 40 caracteres.');
      }
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Escribe un correo electrónico válido.');
      }
      if (password.length < 8 || password.length > 128) {
        throw new Error('La contraseña debe tener entre 8 y 128 caracteres.');
      }
      if (password !== elements.passwordConfirm.value) {
        throw new Error('Las contraseñas no coinciden.');
      }
      if (!window.crypto || !window.crypto.subtle) {
        throw new Error('Este navegador no permite crear una contraseña local segura. Usa HTTPS o un navegador actualizado.');
      }

      const directorySelection = supportsDirectoryPicker()
        ? startDirectorySelection()
        : null;

      const credential = await createPasswordCredential(password);
      const profile = validateProfile({
        firstName,
        lastName,
        email,
        avatarDataUrl: pendingAvatarDataUrl,
        credential
      });
      const preferences = {
        fontSize: Number(elements.fontSize.value),
        invertColors: elements.invertColors.checked
      };
      const backup = collectBackupData(profile, preferences);
      localStorage.setItem(profileStorageKey, JSON.stringify(profile));
      applyPreferences(preferences.invertColors, preferences.fontSize);
      localStorage.setItem(backupStorageKey, JSON.stringify(backup));
      accountSaved = true;
      elements.password.value = '';
      elements.passwordConfirm.value = '';
      populateForm();

      syncNotice = 'Cuenta y respaldo JSON guardados localmente.';
      let backupStatusKind = 'success';
      let backupFileWritten = false;
      if (directorySelection) {
        const directoryResult = await directorySelection;
        if (directoryResult.error) {
          console.error(directoryResult.error);
          syncNotice = directoryResult.error.name === 'AbortError'
            ? 'Cuenta guardada; se canceló el permiso y no se creó LearnPNB/perfil.json.'
            : `Cuenta guardada localmente, pero no se pudo crear LearnPNB/perfil.json: ${directoryResult.error.message}`;
          backupStatusKind = 'error';
        } else {
          try {
            await writeBackupFile(backupDirectoryHandle, true, backup);
            backupFileWritten = true;
            syncNotice = 'Cuenta y copia guardadas automáticamente en LearnPNB/perfil.json.';
          } catch (backupError) {
            console.error(backupError);
            syncNotice = `Cuenta guardada localmente, pero no se pudo escribir LearnPNB/perfil.json: ${backupError.message}`;
            backupStatusKind = 'error';
          }
        }
      } else if (backupDirectoryHandle) {
        try {
          await writeBackupFile(backupDirectoryHandle, false, backup);
          backupFileWritten = true;
          syncNotice = 'Cuenta y copia guardadas automáticamente en LearnPNB/perfil.json.';
        } catch (backupError) {
          console.error(backupError);
          syncNotice = `Cuenta guardada localmente, pero no se pudo escribir LearnPNB/perfil.json: ${backupError.message}`;
          backupStatusKind = 'error';
        }
      } else {
        syncNotice = 'Cuenta y respaldo local guardados. Este navegador no permite crear la carpeta LearnPNB; usa un navegador compatible en un contexto seguro (HTTPS o localhost).';
        backupStatusKind = 'error';
      }
      if (backupDirectoryPersistenceError && backupDirectoryHandle && backupFileWritten) {
        syncNotice = 'LearnPNB/perfil.json se creó, pero el navegador no pudo recordar la carpeta y volverá a pedir permiso después.';
        backupStatusKind = 'error';
      }
      setStatus(syncNotice, backupStatusKind);
    } catch (error) {
      if (error.name === 'AbortError') {
        setStatus('Registro cancelado; no se guardó la cuenta.');
      } else {
        setStatus(
          `${accountSaved ? 'La cuenta quedó guardada localmente, pero falló el respaldo' : 'No se pudo crear la cuenta'}: ${error.message}`,
          'error'
        );
      }
    }
  }

  function openDirectoryDatabase() {
    if (!('indexedDB' in window)) {
      return Promise.reject(new Error('Este navegador no permite recordar la carpeta de respaldo.'));
    }
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(directoryDatabaseName, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(directoryObjectStoreName)) {
          request.result.createObjectStore(directoryObjectStoreName);
        }
      };
      request.onerror = () => reject(request.error || new Error('No se pudo abrir el almacenamiento de respaldos.'));
      request.onsuccess = () => resolve(request.result);
    });
  }

  async function storeBackupDirectory(handle) {
    const database = await openDirectoryDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(directoryObjectStoreName, 'readwrite');
      transaction.objectStore(directoryObjectStoreName).put(handle, 'directory');
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => {
        database.close();
        reject(transaction.error || new Error('No se pudo recordar la carpeta de respaldo.'));
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error || new Error('Se canceló el guardado de la carpeta de respaldo.'));
      };
    });
  }

  async function chooseBackupDirectory() {
    const selectedDirectory = await window.showDirectoryPicker({
      id: 'learncpnb-profile-backup',
      mode: 'readwrite',
      startIn: 'documents'
    });
    await ensureDirectoryWritePermission(selectedDirectory, true);
    backupDirectoryHandle = selectedDirectory.name.toLowerCase() === 'learnpnb'
      ? selectedDirectory
      : await selectedDirectory.getDirectoryHandle('LearnPNB', { create: true });
    try {
      await storeBackupDirectory(backupDirectoryHandle);
      backupDirectoryPersistenceError = null;
    } catch (error) {
      backupDirectoryPersistenceError = error;
      console.error(error);
    }
    return backupDirectoryHandle;
  }

  function supportsDirectoryPicker() {
    return window.isSecureContext && typeof window.showDirectoryPicker === 'function';
  }

  function startDirectorySelection() {
    return chooseBackupDirectory().then(
      handle => ({ handle }),
      error => ({ error })
    );
  }

  async function ensureBackupFileFromProfileOpen() {
    try {
      const profile = readProfile();
      if (!profile) return;
      const backup = collectBackupData(profile);
      if (!backupDirectoryHandle) {
        if (!supportsDirectoryPicker()) {
          throw new Error('Este navegador no permite crear LearnPNB. Abre la app en un navegador compatible y seguro (HTTPS o localhost).');
        }
        const directoryResult = await startDirectorySelection();
        if (directoryResult.error) throw directoryResult.error;
      }
      await writeBackupFile(backupDirectoryHandle, true, backup);
      syncNotice = backupDirectoryPersistenceError
        ? 'LearnPNB/perfil.json se creó, pero el navegador volverá a pedir permiso en otra sesión.'
        : 'Copia guardada automáticamente en LearnPNB/perfil.json.';
      setStatus(syncNotice, backupDirectoryPersistenceError ? 'error' : 'success');
    } catch (error) {
      const message = error.name === 'AbortError'
        ? 'Se canceló el permiso; no se creó LearnPNB/perfil.json. El respaldo local sigue guardado.'
        : `No se pudo crear LearnPNB/perfil.json: ${error.message}`;
      setStatus(message, 'error');
      console.error(error);
    }
  }

  async function ensureDirectoryWritePermission(handle, requestPermission) {
    let permission = await handle.queryPermission({ mode: 'readwrite' });
    if (permission !== 'granted' && requestPermission) {
      permission = await handle.requestPermission({ mode: 'readwrite' });
    }
    if (permission !== 'granted') {
      throw new Error('El navegador no concedió permiso para crear o actualizar la carpeta LearnPNB.');
    }
  }

  async function loadBackupDirectory() {
    const database = await openDirectoryDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(directoryObjectStoreName, 'readonly');
      const request = transaction.objectStore(directoryObjectStoreName).get('directory');
      request.onsuccess = () => {
        database.close();
        resolve(request.result || null);
      };
      request.onerror = () => {
        database.close();
        reject(request.error || new Error('No se pudo recuperar la carpeta de respaldo.'));
      };
    });
  }

  async function writeBackupFile(handle, requestPermission, backup = collectBackupData()) {
    await ensureDirectoryWritePermission(handle, requestPermission);

    const fileHandle = await handle.getFileHandle('perfil.json', { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(backup, null, 2));
    await writable.close();
  }

  async function syncBackup(requestPermission = true, backup = collectBackupData()) {
    if (!backupDirectoryHandle && 'indexedDB' in window) {
      backupDirectoryHandle = await loadBackupDirectory();
    }
    if (!backupDirectoryHandle) {
      setStatus('El perfil y su copia JSON se guardan automáticamente en este dispositivo.', 'success');
      return;
    }
    await writeBackupFile(backupDirectoryHandle, requestPermission, backup);
    syncNotice = 'Copia actualizada en LearnPNB/perfil.json.';
    setStatus(syncNotice, 'success');
  }

  async function saveProfileAndSync() {
    let profileSaved = false;
    try {
      const backup = saveLocally();
      profileSaved = true;
      setStatus('Perfil y preferencias guardados en este dispositivo.');
      await syncBackup(true, backup);
    } catch (error) {
      setStatus(
        `${profileSaved ? 'Perfil guardado localmente, pero falló la copia' : 'No se pudo completar el guardado local'}: ${error.message}`,
        'error'
      );
    }
  }

  async function savePreferencesAndSync() {
    let preferencesSaved = false;
    try {
      const profile = readProfile();
      if (!profile) return;
      const preferences = {
        fontSize: Number(elements.fontSize.value),
        invertColors: elements.invertColors.checked
      };
      applyPreferences(preferences.invertColors, preferences.fontSize);
      const backup = collectBackupData(profile, preferences);
      localStorage.setItem(backupStorageKey, JSON.stringify(backup));
      preferencesSaved = true;
      await syncBackup(true, backup);
    } catch (error) {
      setStatus(
        `${preferencesSaved ? 'Las preferencias quedaron guardadas localmente, pero falló el archivo externo' : 'No se pudieron guardar las preferencias'}: ${error.message}`,
        'error'
      );
    }
  }

  async function syncStoredBackupFromLocalData() {
    try {
      const profile = readProfile();
      if (!profile) return;
      const backup = collectBackupData(profile);
      localStorage.setItem(backupStorageKey, JSON.stringify(backup));
      if (!backupDirectoryHandle && 'indexedDB' in window) {
        backupDirectoryHandle = await loadBackupDirectory();
      }
      if (!backupDirectoryHandle) return;
      const permission = await backupDirectoryHandle.queryPermission({ mode: 'readwrite' });
      if (permission !== 'granted') {
        syncNotice = 'La copia local se actualizó automáticamente. El navegador no concedió acceso al archivo externo.';
        return;
      }
      await writeBackupFile(backupDirectoryHandle, false, backup);
      syncNotice = 'Copia actualizada automáticamente en LearnPNB/perfil.json.';
    } catch (error) {
      syncNotice = `No se pudo actualizar automáticamente la copia: ${error.message}`;
      setStatus(syncNotice, 'error');
      console.error(error);
    }
  }

  function readAvatarFile(file) {
    if (!file.type.startsWith('image/')) {
      return Promise.reject(new Error('Selecciona un archivo de imagen.'));
    }
    if (file.size > 10 * 1024 * 1024) {
      return Promise.reject(new Error('La imagen debe pesar menos de 10 MB.'));
    }
    const objectUrl = URL.createObjectURL(file);
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const scale = Math.min(1, 256 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('No se pudo preparar la foto de perfil.'));
          return;
        }
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(blob => {
          if (!blob) {
            reject(new Error('No se pudo comprimir la foto de perfil.'));
            return;
          }
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('No se pudo leer la foto de perfil.'));
          reader.readAsDataURL(blob);
        }, 'image/jpeg', 0.82);
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('No se pudo abrir la imagen seleccionada.'));
      };
      image.src = objectUrl;
    });
  }

  async function handleFormSubmit() {
    try {
      if (readProfile()) {
        await saveProfileAndSync();
      } else {
        await registerLocalAccount();
      }
    } catch (error) {
      setStatus(error.message, 'error');
    }
  }

  window.addEventListener('learncpnb:user-data-updated', () => {
    void syncStoredBackupFromLocalData();
    if (profileView && !profileView.hidden) updateProgress();
  });
  window.addEventListener('storage', event => {
    if (
      event.key === profileStorageKey ||
      event.key === completedPromosStorageKey ||
      event.key === 'pinnedItems' ||
      event.key === fontSizeStorageKey ||
      event.key === invertColorsStorageKey
    ) {
      void syncStoredBackupFromLocalData();
      if (profileView && !profileView.hidden) updateProgress();
    }
  });
  void syncStoredBackupFromLocalData();

  if (!hasProfileUi) return;

  openButton.addEventListener('click', () => {
    populateForm();
    navigateProfile('open');
    let hasSavedProfile = false;
    try {
      hasSavedProfile = Boolean(readProfile());
    } catch (error) {
      setStatus(error.message, 'error');
    }
    if (hasSavedProfile) void ensureBackupFileFromProfileOpen();
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    void handleFormSubmit();
  });

  elements.nextStepButton.addEventListener('click', () => {
    const personalInputs = elements.personalFields.querySelectorAll('input');
    for (const input of personalInputs) {
      if (!input.reportValidity()) return;
    }
    elements.registrationSummary.textContent =
      `${elements.firstName.value.trim()} ${elements.lastName.value.trim()} · ${elements.email.value.trim()}`;
    setRegistrationStep(2);
    elements.password.focus();
  });

  elements.previousStepButton.addEventListener('click', () => {
    setRegistrationStep(1);
    elements.firstName.focus();
  });

  const closeProfileButton = () => {
    elements.password.value = '';
    elements.passwordConfirm.value = '';
    elements.imageInput.value = '';
    navigateProfile('close');
  };
  document.getElementById('closeUserProfileButton').addEventListener('click', closeProfileButton);
  document.getElementById('cancelUserProfileButton').addEventListener('click', closeProfileButton);

  elements.avatarButton.addEventListener('click', () => elements.imageInput.click());

  elements.fontSize.addEventListener('input', () => {
    elements.fontSizeValue.value = `${elements.fontSize.value} px`;
  });

  elements.fontSize.addEventListener('change', () => {
    void savePreferencesAndSync();
  });

  elements.invertColors.addEventListener('change', () => {
    void savePreferencesAndSync();
  });

  elements.imageInput.addEventListener('change', async () => {
    const file = elements.imageInput.files[0];
    if (!file) return;
    try {
      pendingAvatarDataUrl = await readAvatarFile(file);
      showAvatar(pendingAvatarDataUrl);
      if (readProfile()) {
        await saveProfileAndSync();
      } else {
        setStatus('Foto seleccionada. Se guardará al crear la cuenta.');
      }
    } catch (error) {
      setStatus(error.message, 'error');
    } finally {
      elements.imageInput.value = '';
    }
  });

  if (new URLSearchParams(window.location.search).get('view') === 'profile') {
    populateForm();
    navigateProfile('open');
  }
})();
