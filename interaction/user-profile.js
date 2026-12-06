(() => {
  const openButton = document.getElementById('openUserProfileButton');
  const profileView = document.getElementById('userProfileView');
  const form = document.getElementById('userProfileForm');
  const hasProfileUi = Boolean(openButton && profileView && form);

  function renderHeaderAvatar(dataUrl) {
    if (!openButton) return;
    let image = openButton.querySelector('.user-profile-header-avatar');
    if (!dataUrl) {
      if (image) image.remove();
      openButton.classList.remove('has-profile-avatar');
      return;
    }
    if (!image) {
      image = document.createElement('img');
      image.className = 'user-profile-header-avatar';
      image.alt = '';
      image.setAttribute('aria-hidden', 'true');
      image.draggable = false;
      openButton.appendChild(image);
    }
    image.src = dataUrl;
    openButton.classList.add('has-profile-avatar');
  }

  function updateHeaderAvatarFromProfile() {
    if (!openButton) return;
    try {
      const profile = readProfile();
      renderHeaderAvatar(profile ? profile.avatarDataUrl : '');
    } catch (error) {
      console.error('No se pudo cargar la foto del perfil en el encabezado.', error);
      renderHeaderAvatar('');
    }
  }

  const elements = {
    firstName: document.getElementById('userProfileFirstName'),
    lastName: document.getElementById('userProfileLastName'),
    email: document.getElementById('userProfileEmail'),
    phone: document.getElementById('userProfilePhone'),
    password: document.getElementById('userProfilePassword'),
    passwordConfirm: document.getElementById('userProfilePasswordConfirm'),
    passwordToggle: document.getElementById('userProfilePasswordToggle'),
    passwordConfirmToggle: document.getElementById('userProfilePasswordConfirmToggle'),
    personalFields: document.getElementById('userProfilePersonalFields'),
    registrationFields: document.getElementById('userProfileRegistrationFields'),
    registrationSummary: document.getElementById('userProfileRegistrationSummary'),
    detailsSection: document.getElementById('userProfileDetailsSection'),
    approvalSection: document.getElementById('userProfileApproval'),
    approvalMessage: document.getElementById('userProfileApprovalMessage'),
    approvalCountdown: document.getElementById('userProfileApprovalCountdown'),
    approvalExitButton: document.getElementById('userProfileApprovalExitButton'),
    actions: document.getElementById('userProfileActions'),
    readonlyDetails: document.getElementById('userProfileReadonlyDetails'),
    readonlyFirstName: document.getElementById('userProfileReadonlyFirstName'),
    readonlyLastName: document.getElementById('userProfileReadonlyLastName'),
    readonlyEmail: document.getElementById('userProfileReadonlyEmail'),
    readonlyPhone: document.getElementById('userProfileReadonlyPhone'),
    detailsTitle: document.getElementById('userProfileDetailsTitle'),
    eyebrow: document.querySelector('#userProfileView .user-profile-eyebrow'),
    title: document.getElementById('userProfileTitle'),
    accountSummary: document.getElementById('userProfileAccountSummary'),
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
  const registrationEmailPendingStorageKey = 'learncpnb-registration-email-pending-v1';
  const registrationApprovalStorageKey = 'learncpnb-registration-approval-v1';
  const registrationApprovalDuration = 24 * 60 * 60 * 1000;
  const registrationApprovalPollInterval = 10 * 1000;
  const profileHistoryStorageKey = 'learncpnb-profile-history-pending-v1';
  const profileHistoryFileName = 'historial.json';
  const sessionUnlockedStorageKey = 'learncpnb-session-unlocked-v1';
  const sessionLastActivityStorageKey = 'learncpnb-session-last-activity-v1';
  const starPointsStorageKey = window.LearnCPNBPracticeLives.starPointsStorageKey;
  const weeklyFeedbackNextAtStorageKey = 'learncpnb-weekly-feedback-next-at-v1';
  const weeklyFeedbackShownSessionKey = 'learncpnb-weekly-feedback-shown-session-v1';
  const passwordRecoveryStorageKey = 'learncpnb-password-recovery-request-v1';
  const appMessageDismissalStorageKey = 'learncpnb-dismissed-app-messages-v1';
  const completedPromosStorageKey = 'learncpnb-completed-promos-v2';
  const fontSizeStorageKey = 'learncpnb-font-size';
  const invertColorsStorageKey = 'learncpnb-invert-colors';
  const directoryDatabaseName = 'learncpnb-profile-backup';
  const directoryObjectStoreName = 'handles';
  const passwordAlgorithm = 'PBKDF2-SHA-256';
  const passwordIterations = 310000;
  const sessionIdleTimeout = 3 * 60 * 1000;
  const weeklyFeedbackInterval = 7 * 24 * 60 * 60 * 1000;
  const passwordRecoveryCodes = new Set([
    'dxuHlCG4EP',
    'dxMjammgyw',
    'dxE8haWjKB',
    'dx0XH780ID',
    'dxDjpDmcmL',
    'dxtKYsd448',
    'dxIFIct0me',
    'dxyJiPAusX',
    'dxccq6IAWn',
    'dxfNNUg6VG'
  ]);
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
  let profileHistorySyncPromise = Promise.resolve();
  let syncNotice = '';
  let sessionLockDialog = null;
  let weeklyFeedbackDialog = null;
  let weeklyFeedbackElements = null;
  let weeklyFeedbackTimer = null;
  let weeklyFeedbackSent = false;
  let sessionLockEmailInput = null;
  let sessionLockPasswordInput = null;
  let sessionLockDescription = null;
  let sessionLockHeading = null;
  let sessionLockStatus = null;
  let sessionLockLoginForm = null;
  let sessionLockRegisterButton = null;
  let sessionRecoveryForm = null;
  let sessionRecoveryNote = null;
  let sessionRecoveryEmailLabel = null;
  let sessionRecoveryEmailInput = null;
  let sessionRecoveryCodeLabel = null;
  let sessionRecoveryCodeInput = null;
  let sessionRecoveryPasswordLabel = null;
  let sessionRecoveryPasswordInput = null;
  let sessionRecoveryPasswordConfirmLabel = null;
  let sessionRecoveryPasswordConfirmInput = null;
  let sessionRecoveryStatus = null;
  let sessionRecoverySubmit = null;
  let sessionRecoveryStage = 'request';
  let sessionRecoveryRequest = null;
  let sessionIdleTimer = null;
  let sessionLastActivityAt = 0;
  let sessionLastStoredActivityAt = 0;
  let sessionLastPointerMoveAt = 0;
  let sessionActivityTrackingInstalled = false;
  let sessionLocked = false;
  let registrationApprovalCountdownTimer = null;
  let registrationApprovalPollTimer = null;
  let registrationApprovalCheckInProgress = false;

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

  function normalizePhone(value) {
    return typeof value === 'string' ? value.replace(/\D/g, '') : '';
  }

  function isValidPhone(value) {
    return /^04\d{9}$/.test(normalizePhone(value));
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
      (profile.phone !== undefined &&
        profile.phone !== '' &&
        !isValidPhone(profile.phone)) ||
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
      phone: normalizePhone(profile.phone),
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

  function decodeBase64(value) {
    const binary = atob(value);
    return Uint8Array.from(binary, character => character.charCodeAt(0));
  }

  async function derivePasswordHash(password, salt) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('Este navegador no permite verificar la contraseña de forma segura.');
    }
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
    return new Uint8Array(derivedBits);
  }

  async function createPasswordCredential(password) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('Este navegador no permite crear una contraseña local segura. Usa HTTPS o un navegador actualizado.');
    }
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const hash = await derivePasswordHash(password, salt);
    return {
      algorithm: passwordAlgorithm,
      iterations: passwordIterations,
      salt: encodeBase64(salt),
      hash: encodeBase64(hash)
    };
  }

  async function verifyPassword(password, profile) {
    const actualHash = await derivePasswordHash(password, decodeBase64(profile.credential.salt));
    const expectedHash = decodeBase64(profile.credential.hash);
    if (actualHash.length !== expectedHash.length) return false;
    let difference = 0;
    for (let index = 0; index < actualHash.length; index += 1) {
      difference |= actualHash[index] ^ expectedHash[index];
    }
    return difference === 0;
  }

  function createSessionLockDialog() {
    const dialog = document.createElement('dialog');
    dialog.className = 'session-lock-dialog';
    dialog.setAttribute('aria-labelledby', 'sessionLockTitle');

    const card = document.createElement('section');
    card.className = 'session-lock-card loading-content';
    const brand = document.createElement('div');
    brand.className = 'session-lock-brand';
    const emblem = document.createElement('div');
    emblem.className = 'loading-emblem';
    const emblemImage = document.createElement('img');
    emblemImage.src = new URL('assets/cpnb-emblem.png', document.baseURI).href;
    emblemImage.alt = 'Emblema de la Policía Nacional Bolivariana';
    emblem.appendChild(emblemImage);
    const kicker = document.createElement('p');
    kicker.className = 'loading-kicker';
    kicker.textContent = 'APRENDE FUNCIONARIO';
    const brandTitle = document.createElement('p');
    brandTitle.className = 'loading-title';
    brandTitle.textContent = 'LearnPNB';
    brand.append(emblem, kicker, brandTitle);

    sessionLockHeading = document.createElement('h1');
    sessionLockHeading.className = 'session-lock-heading';
    sessionLockHeading.id = 'sessionLockTitle';
    sessionLockHeading.textContent = 'Iniciar sesión';
    sessionLockDescription = document.createElement('p');
    sessionLockDescription.className = 'session-lock-copy loading-message';
    sessionLockDescription.textContent = 'Bloqueado, ingresa lo requerido.';

    sessionLockLoginForm = document.createElement('form');
    sessionLockLoginForm.className = 'session-lock-form';
    const emailLabel = document.createElement('label');
    emailLabel.className = 'session-lock-label';
    emailLabel.htmlFor = 'sessionLockEmail';
    emailLabel.textContent = 'Correo electrónico';
    sessionLockEmailInput = document.createElement('input');
    sessionLockEmailInput.id = 'sessionLockEmail';
    sessionLockEmailInput.className = 'session-lock-input';
    sessionLockEmailInput.type = 'email';
    sessionLockEmailInput.name = 'email';
    sessionLockEmailInput.autocomplete = 'email';
    sessionLockEmailInput.maxLength = 254;
    sessionLockEmailInput.required = true;
    const passwordLabel = document.createElement('label');
    passwordLabel.className = 'session-lock-label';
    passwordLabel.htmlFor = 'sessionLockPassword';
    passwordLabel.textContent = 'Contraseña';
    sessionLockPasswordInput = document.createElement('input');
    sessionLockPasswordInput.id = 'sessionLockPassword';
    sessionLockPasswordInput.className = 'session-lock-input';
    sessionLockPasswordInput.type = 'password';
    sessionLockPasswordInput.name = 'password';
    sessionLockPasswordInput.autocomplete = 'current-password';
    sessionLockPasswordInput.required = true;
    sessionLockPasswordInput.maxLength = 128;
    sessionLockStatus = document.createElement('p');
    sessionLockStatus.className = 'session-lock-status';
    sessionLockStatus.setAttribute('role', 'alert');
    sessionLockStatus.setAttribute('aria-live', 'assertive');
    const loginSubmit = document.createElement('button');
    loginSubmit.className = 'session-lock-submit';
    loginSubmit.type = 'submit';
    loginSubmit.textContent = 'Iniciar sesión';
    const forgotPasswordButton = document.createElement('button');
    forgotPasswordButton.className = 'session-lock-link';
    forgotPasswordButton.type = 'button';
    forgotPasswordButton.textContent = 'Olvidé mi contraseña';
    sessionLockRegisterButton = document.createElement('button');
    sessionLockRegisterButton.className = 'session-lock-link';
    sessionLockRegisterButton.type = 'button';
    sessionLockRegisterButton.textContent = 'Crear cuenta';
    sessionLockRegisterButton.hidden = true;
    sessionLockRegisterButton.addEventListener('click', openRegistrationFromLogin);

    sessionLockLoginForm.append(
      emailLabel,
      sessionLockEmailInput,
      passwordLabel,
      sessionLockPasswordInput,
      forgotPasswordButton,
      sessionLockRegisterButton,
      sessionLockStatus,
      loginSubmit
    );
    sessionLockLoginForm.addEventListener('submit', event => {
      void handleSessionUnlock(event, loginSubmit);
    });

    sessionRecoveryForm = document.createElement('form');
    sessionRecoveryForm.className = 'session-lock-form';
    sessionRecoveryForm.hidden = true;
    sessionRecoveryNote = document.createElement('p');
    sessionRecoveryNote.className = 'session-lock-recovery-note';
    sessionRecoveryNote.textContent = 'La solicitud se enviará al administrador. Cuando recibas el código por correo, ingrésalo aquí.';
    sessionRecoveryEmailLabel = document.createElement('label');
    sessionRecoveryEmailLabel.className = 'session-lock-label';
    sessionRecoveryEmailLabel.htmlFor = 'sessionRecoveryEmail';
    sessionRecoveryEmailLabel.textContent = 'Correo usado al registrarte';
    sessionRecoveryEmailInput = document.createElement('input');
    sessionRecoveryEmailInput.id = 'sessionRecoveryEmail';
    sessionRecoveryEmailInput.className = 'session-lock-input';
    sessionRecoveryEmailInput.type = 'email';
    sessionRecoveryEmailInput.name = 'email';
    sessionRecoveryEmailInput.autocomplete = 'email';
    sessionRecoveryEmailInput.maxLength = 254;
    sessionRecoveryEmailInput.required = true;
    sessionRecoveryCodeLabel = document.createElement('label');
    sessionRecoveryCodeLabel.className = 'session-lock-label';
    sessionRecoveryCodeLabel.htmlFor = 'sessionRecoveryCode';
    sessionRecoveryCodeLabel.textContent = 'Código recibido por correo';
    sessionRecoveryCodeLabel.hidden = false;
    sessionRecoveryCodeInput = document.createElement('input');
    sessionRecoveryCodeInput.id = 'sessionRecoveryCode';
    sessionRecoveryCodeInput.className = 'session-lock-input';
    sessionRecoveryCodeInput.type = 'text';
    sessionRecoveryCodeInput.name = 'recoveryCode';
    sessionRecoveryCodeInput.autocomplete = 'one-time-code';
    sessionRecoveryCodeInput.maxLength = 10;
    sessionRecoveryCodeInput.spellcheck = false;
    sessionRecoveryCodeInput.autocapitalize = 'off';
    sessionRecoveryCodeInput.required = false;
    sessionRecoveryCodeInput.hidden = false;
    sessionRecoveryPasswordLabel = document.createElement('label');
    sessionRecoveryPasswordLabel.className = 'session-lock-label';
    sessionRecoveryPasswordLabel.htmlFor = 'sessionRecoveryPassword';
    sessionRecoveryPasswordLabel.textContent = 'Nueva contraseña';
    sessionRecoveryPasswordLabel.hidden = true;
    sessionRecoveryPasswordInput = document.createElement('input');
    sessionRecoveryPasswordInput.id = 'sessionRecoveryPassword';
    sessionRecoveryPasswordInput.className = 'session-lock-input';
    sessionRecoveryPasswordInput.type = 'password';
    sessionRecoveryPasswordInput.name = 'newPassword';
    sessionRecoveryPasswordInput.autocomplete = 'new-password';
    sessionRecoveryPasswordInput.minLength = 8;
    sessionRecoveryPasswordInput.maxLength = 128;
    sessionRecoveryPasswordInput.required = false;
    sessionRecoveryPasswordInput.hidden = true;
    sessionRecoveryPasswordConfirmLabel = document.createElement('label');
    sessionRecoveryPasswordConfirmLabel.className = 'session-lock-label';
    sessionRecoveryPasswordConfirmLabel.htmlFor = 'sessionRecoveryPasswordConfirm';
    sessionRecoveryPasswordConfirmLabel.textContent = 'Confirma la nueva contraseña';
    sessionRecoveryPasswordConfirmLabel.hidden = true;
    sessionRecoveryPasswordConfirmInput = document.createElement('input');
    sessionRecoveryPasswordConfirmInput.id = 'sessionRecoveryPasswordConfirm';
    sessionRecoveryPasswordConfirmInput.className = 'session-lock-input';
    sessionRecoveryPasswordConfirmInput.type = 'password';
    sessionRecoveryPasswordConfirmInput.name = 'newPasswordConfirm';
    sessionRecoveryPasswordConfirmInput.autocomplete = 'new-password';
    sessionRecoveryPasswordConfirmInput.minLength = 8;
    sessionRecoveryPasswordConfirmInput.maxLength = 128;
    sessionRecoveryPasswordConfirmInput.required = false;
    sessionRecoveryPasswordConfirmInput.hidden = true;
    sessionRecoveryStatus = document.createElement('p');
    sessionRecoveryStatus.className = 'session-lock-status';
    sessionRecoveryStatus.setAttribute('role', 'status');
    sessionRecoveryStatus.setAttribute('aria-live', 'polite');
    sessionRecoverySubmit = document.createElement('button');
    sessionRecoverySubmit.className = 'session-lock-submit';
    sessionRecoverySubmit.type = 'submit';
    sessionRecoverySubmit.textContent = 'Enviar solicitud';
    const backToLoginButton = document.createElement('button');
    backToLoginButton.className = 'session-lock-link';
    backToLoginButton.type = 'button';
    backToLoginButton.textContent = 'Volver a iniciar sesión';
    sessionRecoveryForm.append(
      sessionRecoveryNote,
      sessionRecoveryEmailLabel,
      sessionRecoveryEmailInput,
      sessionRecoveryCodeLabel,
      sessionRecoveryCodeInput,
      sessionRecoveryPasswordLabel,
      sessionRecoveryPasswordInput,
      sessionRecoveryPasswordConfirmLabel,
      sessionRecoveryPasswordConfirmInput,
      sessionRecoveryStatus,
      sessionRecoverySubmit,
      backToLoginButton
    );
    sessionRecoveryForm.addEventListener('submit', event => {
      void handlePasswordRecovery(event, sessionRecoverySubmit);
    });

    forgotPasswordButton.addEventListener('click', () => {
      sessionRecoveryEmailInput.value = sessionLockEmailInput.value.trim();
      sessionLockStatus.textContent = '';
      sessionRecoveryStatus.textContent = '';
      sessionLockLoginForm.hidden = true;
      sessionRecoveryForm.hidden = false;
      sessionLockHeading.textContent = 'Recuperar acceso';
      sessionLockDescription.textContent = 'Escribe exactamente el correo que registraste para solicitar ayuda.';
      try {
        preparePasswordRecovery();
      } catch (error) {
        sessionRecoveryStatus.textContent = `No se pudo continuar con la recuperación: ${error.message}`;
      }
      sessionRecoveryEmailInput.focus();
    });
    backToLoginButton.addEventListener('click', () => {
      sessionLockStatus.textContent = '';
      sessionLockStatus.classList.remove('is-success');
      sessionRecoveryStatus.textContent = '';
      sessionRecoveryForm.hidden = true;
      sessionLockLoginForm.hidden = false;
      sessionLockHeading.textContent = 'Iniciar sesión';
      sessionLockDescription.textContent = sessionLockRegisterButton && !sessionLockRegisterButton.hidden
        ? 'Inicia sesión con tu correo y contraseña. Si aún no tienes una cuenta, puedes registrarte.'
        : 'Tu sesión está bloqueada. Ingresa tu correo y contraseña para continuar.';
      sessionLockEmailInput.focus();
    });

    dialog.addEventListener('cancel', event => event.preventDefault());
    card.append(brand, sessionLockHeading, sessionLockDescription, sessionLockLoginForm, sessionRecoveryForm);
    dialog.appendChild(card);
    document.body.appendChild(dialog);
    return dialog;
  }

  async function handleSessionUnlock(event, submit) {
    event.preventDefault();
    if (!sessionLocked) return;
    const email = sessionLockEmailInput.value.trim().toLowerCase();
    const password = sessionLockPasswordInput.value;
    sessionLockPasswordInput.value = '';
    submit.disabled = true;
    sessionLockStatus.classList.remove('is-success');
    sessionLockStatus.textContent = 'Verificando contraseña...';
    let focusEmail = false;
    let focusRegister = false;
    try {
      if (readRegistrationApproval()) {
        sessionLockStatus.textContent = 'Tu cuenta todavía está pendiente de aprobación.';
        return;
      }
      const profile = readProfile();
      if (!profile) {
        focusRegister = true;
        sessionLockStatus.textContent = 'No hay una cuenta guardada en este dispositivo. Selecciona «Crear cuenta» para registrarte.';
        return;
      }
      if (email !== profile.email) {
        focusEmail = true;
        sessionLockStatus.textContent = 'El correo no coincide con el que usaste al registrarte.';
        return;
      }
      if (await verifyPassword(password, profile)) {
        sessionRecoveryRequest = null;
        try {
          localStorage.removeItem(passwordRecoveryStorageKey);
        } catch (error) {
          console.error('No se pudo limpiar el estado de recuperación.', error);
        }
        startAuthenticatedSession();
        void retryPendingRegistrationEmail();
        return;
      }
      sessionLockStatus.textContent = 'La contraseña no es correcta. Inténtalo otra vez.';
    } catch (error) {
      console.error(error);
      sessionLockStatus.textContent = `No se pudo verificar la contraseña: ${error.message}`;
    } finally {
      submit.disabled = false;
      if (sessionLocked) {
        if (focusRegister && sessionLockRegisterButton && !sessionLockRegisterButton.hidden) {
          sessionLockRegisterButton.focus();
        } else {
          (focusEmail ? sessionLockEmailInput : sessionLockPasswordInput).focus();
        }
      }
    }
  }

  async function handlePasswordRecovery(event, submit) {
    event.preventDefault();
    submit.disabled = true;
    sessionRecoveryStatus.classList.remove('is-success');
    try {
      if (sessionRecoveryStage === 'request') {
        const email = sessionRecoveryEmailInput.value.trim().toLowerCase();
        sessionRecoveryStatus.textContent = 'Validando el correo...';
        const profile = readProfile();
        if (!profile || email !== profile.email) {
          sessionRecoveryStatus.textContent = 'El correo no coincide con el que usaste al registrarte. Solicitud rechazada.';
          sessionRecoveryEmailInput.focus();
          return;
        }
        if (!window.LearnCPNBEmailJS || typeof window.LearnCPNBEmailJS.send !== 'function') {
          throw new Error('El servicio de correo no está disponible.');
        }
        sessionRecoveryStatus.textContent = 'Enviando solicitud al administrador...';
        await window.LearnCPNBEmailJS.send({
          article_title: 'Solicitud de recuperación de acceso a LearnPNB',
          article_url: new URL('index.html', document.baseURI).href,
          comment_name: `${profile.firstName} ${profile.lastName}`,
          comment_text: `El usuario solicita ayuda para recuperar el acceso. Correo registrado: ${profile.email}. Fecha: ${new Date().toLocaleString('es-VE')}. No se incluyó ninguna contraseña.`
        });
        sessionRecoveryRequest = { email, requestedAt: Date.now() };
        localStorage.setItem(passwordRecoveryStorageKey, JSON.stringify(sessionRecoveryRequest));
        sessionRecoveryEmailInput.value = email;
        setPasswordRecoveryStage('code');
        sessionRecoveryNote.textContent = 'Solicitud enviada. Ingresa aquí el código que recibas del administrador; al validarlo podrás cambiar la contraseña de inmediato.';
        sessionRecoveryStatus.classList.add('is-success');
        sessionRecoveryStatus.textContent = 'Solicitud enviada al administrador.';
        return;
      }

      if (sessionRecoveryStage === 'code') {
        if (!sessionRecoveryRequest) {
          preparePasswordRecovery();
          return;
        }
        if (!passwordRecoveryCodes.has(sessionRecoveryCodeInput.value.trim())) {
          sessionRecoveryStatus.textContent = 'El código no es válido. Revisa el que recibiste por correo.';
          sessionRecoveryCodeInput.value = '';
          sessionRecoveryCodeInput.focus();
          return;
        }
        setPasswordRecoveryStage('password');
        sessionRecoveryStatus.classList.add('is-success');
        sessionRecoveryStatus.textContent = 'Código aceptado. Elige una contraseña nueva.';
        sessionRecoveryPasswordInput.focus();
        return;
      }

      await updatePasswordAfterRecovery();
    } catch (error) {
      console.error('No se pudo enviar la solicitud de recuperación.', error);
      sessionRecoveryStatus.textContent = `No se pudo completar la recuperación: ${error.message}`;
    } finally {
      submit.disabled = false;
    }
  }

  function readPasswordRecoveryRequest() {
    const saved = localStorage.getItem(passwordRecoveryStorageKey);
    if (!saved) return null;
    let request;
    try {
      request = JSON.parse(saved);
    } catch (error) {
      throw new Error('La solicitud guardada está dañada.', { cause: error });
    }
    if (
      !request ||
      typeof request.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(request.email) ||
      !Number.isFinite(request.requestedAt)
    ) {
      throw new Error('La solicitud guardada no tiene un formato válido.');
    }
    return { email: request.email.toLowerCase(), requestedAt: request.requestedAt };
  }

  function preparePasswordRecovery() {
    const request = readPasswordRecoveryRequest();
    let email = sessionRecoveryEmailInput.value.trim().toLowerCase();
    if (!email && request) {
      const profile = readProfile();
      if (profile && profile.email === request.email) {
        email = request.email;
        sessionRecoveryEmailInput.value = email;
      }
    }
    if (request && request.email === email) {
      sessionRecoveryRequest = request;
      setPasswordRecoveryStage('code');
      sessionRecoveryNote.textContent = 'Tu solicitud ya fue enviada. Ingresa el código que recibiste del administrador para cambiar la contraseña de inmediato.';
      sessionRecoveryStatus.textContent = '';
      return;
    }
    sessionRecoveryRequest = null;
    sessionRecoveryCodeInput.value = '';
    sessionRecoveryPasswordInput.value = '';
    sessionRecoveryPasswordConfirmInput.value = '';
    setPasswordRecoveryStage('request');
    sessionRecoveryNote.textContent = 'La solicitud se enviará al administrador. Cuando recibas el código por correo, ingrésalo en este campo.';
    sessionRecoveryStatus.textContent = '';
  }

  function setPasswordRecoveryStage(stage) {
    sessionRecoveryStage = stage;
    const requesting = stage === 'request';
    const enteringCode = stage === 'code';
    const enteringPassword = stage === 'password';
    sessionRecoveryEmailLabel.hidden = !requesting;
    sessionRecoveryEmailInput.hidden = !requesting;
    sessionRecoveryCodeLabel.hidden = !(requesting || enteringCode);
    sessionRecoveryCodeInput.hidden = !(requesting || enteringCode);
    sessionRecoveryCodeInput.required = enteringCode;
    if (enteringCode) {
      sessionRecoveryCodeInput.setAttribute('minlength', '10');
      sessionRecoveryCodeInput.setAttribute('pattern', 'dx[A-Za-z0-9]{8}');
    } else {
      sessionRecoveryCodeInput.removeAttribute('minlength');
      sessionRecoveryCodeInput.removeAttribute('pattern');
    }
    sessionRecoveryPasswordLabel.hidden = !enteringPassword;
    sessionRecoveryPasswordInput.hidden = !enteringPassword;
    sessionRecoveryPasswordInput.required = enteringPassword;
    sessionRecoveryPasswordConfirmLabel.hidden = !enteringPassword;
    sessionRecoveryPasswordConfirmInput.hidden = !enteringPassword;
    sessionRecoveryPasswordConfirmInput.required = enteringPassword;
    sessionRecoverySubmit.textContent = requesting
      ? 'Enviar solicitud'
      : enteringCode
        ? 'Validar código'
        : 'Cambiar contraseña';
  }

  async function updatePasswordAfterRecovery() {
    const password = sessionRecoveryPasswordInput.value;
    const confirmation = sessionRecoveryPasswordConfirmInput.value;
    if (password.length < 8 || password.length > 128) {
      sessionRecoveryStatus.textContent = 'La contraseña debe tener entre 8 y 128 caracteres.';
      sessionRecoveryPasswordInput.focus();
      return;
    }
    if (password !== confirmation) {
      sessionRecoveryStatus.textContent = 'Las contraseñas no coinciden.';
      sessionRecoveryPasswordConfirmInput.focus();
      return;
    }

    sessionRecoverySubmit.disabled = true;
    sessionRecoveryStatus.textContent = 'Guardando la nueva contraseña...';
    const profile = readProfile();
    if (!profile || profile.email !== sessionRecoveryRequest.email) {
      throw new Error('El correo del perfil ya no coincide con la solicitud.');
    }
    let backupPermissionError = null;
    try {
      if (!await ensureBackupDirectoryAccess(true)) {
        backupPermissionError = new Error('No hay una carpeta LearnPNB autorizada para guardar la copia.');
      }
    } catch (error) {
      backupPermissionError = error;
      console.error('No se pudo obtener permiso para actualizar el respaldo.', error);
    }
    const updatedProfile = validateProfile({
      ...profile,
      credential: await createPasswordCredential(password)
    });
    const backup = collectBackupData(updatedProfile);
    localStorage.setItem(profileStorageKey, JSON.stringify(updatedProfile));
    let backupWarning = '';
    try {
      recordProfileHistoryEvent('password_changed');
    } catch (error) {
      console.error('No se pudo registrar el cambio de contraseña.', error);
      backupWarning = ' No se pudo guardar el registro del cambio de contraseña.';
    }
    try {
      localStorage.setItem(backupStorageKey, JSON.stringify(backup));
      if (backupPermissionError) throw backupPermissionError;
      await syncBackup(false, backup);
    } catch (error) {
      console.error('La contraseña se cambió, pero no se pudo actualizar el respaldo.', error);
      backupWarning += ' No se pudo actualizar el respaldo en LearnPNB; revisa los permisos de la carpeta.';
    }
    try {
      localStorage.removeItem(passwordRecoveryStorageKey);
    } catch (error) {
      console.error('No se pudo limpiar el estado de recuperación.', error);
    }
    sessionRecoveryRequest = null;
    sessionRecoveryForm.hidden = true;
    sessionLockLoginForm.hidden = false;
    sessionLockHeading.textContent = 'Iniciar sesión';
    sessionLockDescription.textContent = 'Tu contraseña fue actualizada. Ingresa con tu nueva contraseña.';
    sessionLockEmailInput.value = updatedProfile.email;
    sessionLockPasswordInput.value = '';
    sessionLockStatus.textContent = `Contraseña actualizada correctamente. Ya puedes iniciar sesión.${backupWarning}`;
    sessionLockStatus.classList.add('is-success');
    sessionRecoveryStatus.textContent = '';
    sessionRecoveryCodeInput.value = '';
    sessionRecoveryPasswordInput.value = '';
    sessionRecoveryPasswordConfirmInput.value = '';
    sessionRecoveryNote.textContent = 'La solicitud se enviará al administrador. Cuando recibas el código por correo, ingrésalo en este campo.';
    sessionLockPasswordInput.focus();
  }

  function showSessionLock(message = '', allowRegistration = false) {
    if (!sessionLockDialog) sessionLockDialog = createSessionLockDialog();
    sessionLockLoginForm.hidden = false;
    sessionRecoveryForm.hidden = true;
    sessionLockDescription.textContent = allowRegistration
      ? 'Inicia sesión con tu correo y contraseña. Si aún no tienes una cuenta, puedes registrarte.'
      : 'Tu sesión está bloqueada. Ingresa tu correo y contraseña para continuar.';
    sessionLockRegisterButton.hidden = !allowRegistration;
    sessionLockEmailInput.value = '';
    sessionLockPasswordInput.value = '';
    sessionLockStatus.textContent = message;
    sessionLockStatus.classList.remove('is-success');
    sessionRecoveryStatus.textContent = '';
    sessionRecoveryRequest = null;
    sessionRecoveryStage = 'request';
    if (!sessionLockDialog.open) sessionLockDialog.showModal();
    sessionLockEmailInput.focus();
  }

  function openRegistrationFromLogin() {
    if (!sessionLockRegisterButton || sessionLockRegisterButton.hidden) return;
    try {
      if (readProfile()) {
        sessionLockRegisterButton.hidden = true;
        sessionLockStatus.textContent = 'Ya existe una cuenta guardada en este dispositivo. Inicia sesión con ella.';
        return;
      }
      sessionLockStatus.textContent = '';
      if (sessionLockDialog && sessionLockDialog.open) sessionLockDialog.close();
      populateForm();
      navigateProfile('open');
      elements.firstName.focus();
    } catch (error) {
      sessionLockStatus.textContent = `No se pudo abrir el registro: ${error.message}`;
    }
  }

  function lockSession() {
    if (sessionIdleTimer !== null) {
      window.clearTimeout(sessionIdleTimer);
      sessionIdleTimer = null;
    }
    sessionLocked = true;
    sessionStorage.removeItem(sessionUnlockedStorageKey);
    sessionStorage.removeItem(sessionLastActivityStorageKey);
    showSessionLock();
  }

  function scheduleSessionLock() {
    if (sessionIdleTimer !== null) window.clearTimeout(sessionIdleTimer);
    if (sessionLocked) return;
    const remaining = sessionIdleTimeout - (Date.now() - sessionLastActivityAt);
    if (remaining <= 0) {
      lockSession();
      return;
    }
    sessionIdleTimer = window.setTimeout(lockSession, remaining);
  }

  function recordSessionActivity(event) {
    if (sessionLocked) return;
    const now = Date.now();
    if (event.type === 'pointermove') {
      if (now - sessionLastPointerMoveAt < 1000) return;
      sessionLastPointerMoveAt = now;
    }
    sessionLastActivityAt = now;
    if (
      ['click', 'keydown', 'pointerdown', 'touchstart'].includes(event.type) ||
      now - sessionLastStoredActivityAt >= 10000
    ) {
      sessionStorage.setItem(sessionLastActivityStorageKey, String(now));
      sessionLastStoredActivityAt = now;
    }
    scheduleSessionLock();
  }

  function installSessionActivityTracking() {
    if (sessionActivityTrackingInstalled) return;
    sessionActivityTrackingInstalled = true;
    ['click', 'keydown', 'input', 'change', 'pointerdown', 'pointermove', 'touchstart', 'wheel'].forEach(eventName => {
      document.addEventListener(eventName, recordSessionActivity, { passive: true });
    });
    document.addEventListener('scroll', recordSessionActivity, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || sessionLocked) return;
      if (Date.now() - sessionLastActivityAt >= sessionIdleTimeout) {
        lockSession();
      } else {
        scheduleSessionLock();
      }
    });
    window.addEventListener('pagehide', () => {
      if (!sessionLocked && sessionLastActivityAt) {
        sessionStorage.setItem(sessionLastActivityStorageKey, String(sessionLastActivityAt));
      }
      if (weeklyFeedbackDialog && weeklyFeedbackDialog.open && !weeklyFeedbackSent) {
        sessionStorage.removeItem(weeklyFeedbackShownSessionKey);
      }
    });
    window.addEventListener('pageshow', () => {
      if (!sessionLocked && Date.now() - sessionLastActivityAt >= sessionIdleTimeout) {
        lockSession();
      }
    });
  }

  function startAuthenticatedSession() {
    const now = Date.now();
    sessionLocked = false;
    sessionStorage.removeItem(weeklyFeedbackShownSessionKey);
    sessionLastActivityAt = now;
    sessionLastStoredActivityAt = now;
    sessionStorage.setItem(sessionUnlockedStorageKey, 'true');
    sessionStorage.setItem(sessionLastActivityStorageKey, String(now));
    installSessionActivityTracking();
    if (sessionLockStatus) sessionLockStatus.textContent = '';
    if (sessionLockDialog?.open) sessionLockDialog.close();
    scheduleSessionLock();
    scheduleWeeklyFeedbackPrompt();
  }

  function initializeSessionLock() {
    let profile = null;
    let approval = null;
    try {
      approval = readRegistrationApproval();
      profile = readProfile();
    } catch (error) {
      console.error(error);
      const hasProfile = Boolean(localStorage.getItem(profileStorageKey));
      installSessionActivityTracking();
      sessionLocked = true;
      showSessionLock(
        `No se pudo cargar el estado de la cuenta: ${error.message}`,
        !hasProfile
      );
      return;
    }
    if (approval && profile) {
      sessionLocked = true;
      installSessionActivityTracking();
      showRegistrationApproval(approval);
      return;
    }
    if (approval && !profile) {
      localStorage.removeItem(registrationApprovalStorageKey);
    }
    if (!profile) {
      sessionLocked = true;
      installSessionActivityTracking();
      showSessionLock('', true);
      return;
    }
    installSessionActivityTracking();
    const isUnlocked = sessionStorage.getItem(sessionUnlockedStorageKey) === 'true';
    const lastActivityAt = Number(sessionStorage.getItem(sessionLastActivityStorageKey));
    const elapsed = Date.now() - lastActivityAt;
    if (!isUnlocked || !Number.isFinite(lastActivityAt) || elapsed < 0 || elapsed >= sessionIdleTimeout) {
      lockSession();
      return;
    }
    sessionLastActivityAt = lastActivityAt;
    sessionLastStoredActivityAt = lastActivityAt;
    scheduleSessionLock();
  }

  function showAvatar(dataUrl) {
    if (dataUrl) {
      elements.avatar.src = dataUrl;
      elements.avatar.hidden = false;
      elements.avatarPlaceholder.hidden = true;
      renderHeaderAvatar(dataUrl);
      return;
    }
    elements.avatar.removeAttribute('src');
    elements.avatar.hidden = true;
    elements.avatarPlaceholder.hidden = false;
    renderHeaderAvatar('');
  }

  function getFontSize() {
    const stored = Number(localStorage.getItem(fontSizeStorageKey));
    return Number.isInteger(stored) && stored >= 14 && stored <= 22 ? stored : 16;
  }

  function setRegistrationStep(step, hasProfile = false) {
    const isRegistration = !hasProfile;
    const isPasswordStep = isRegistration && step === 2;
    profileView.classList.toggle('is-registration', isRegistration);
    elements.personalFields.hidden = isPasswordStep || hasProfile;
    elements.registrationFields.hidden = !isPasswordStep;
    elements.personalFields.querySelectorAll('input, select').forEach(field => {
      field.disabled = isPasswordStep || hasProfile;
    });
    elements.registrationFields.querySelectorAll('input, button').forEach(field => {
      field.disabled = !isPasswordStep;
    });
    elements.nextStepButton.hidden = !isRegistration || step !== 1;
    elements.previousStepButton.hidden = !isPasswordStep;
    elements.submitButton.hidden = hasProfile || (isRegistration && !isPasswordStep);
    elements.cancelButton.hidden = isRegistration;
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

  function getCurrentRank(completedCount) {
    const availableRanks = rankDefinitions.filter(rank => !rank.locked);
    return [...availableRanks].reverse().find(rank => completedCount >= rank.requirement);
  }

  function renderRankProgress(completedCount) {
    const availableRanks = rankDefinitions.filter(rank => !rank.locked);
    const currentRank = getCurrentRank(completedCount);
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

  function createWeeklyFeedbackDialog() {
    const dialog = document.createElement('dialog');
    dialog.className = 'weekly-feedback-dialog';
    dialog.setAttribute('aria-labelledby', 'weeklyFeedbackHeading');
    dialog.setAttribute('aria-describedby', 'weeklyFeedbackDescription');

    const card = document.createElement('section');
    card.className = 'weekly-feedback-card';
    const closeButton = document.createElement('button');
    closeButton.className = 'weekly-feedback-close';
    closeButton.type = 'button';
    closeButton.textContent = 'Ahora no';
    closeButton.setAttribute('aria-label', 'Recordarme la próxima semana');

    const heading = document.createElement('h2');
    heading.id = 'weeklyFeedbackHeading';
    heading.textContent = 'COMO VAS DE RACHA';
    const description = document.createElement('p');
    description.id = 'weeklyFeedbackDescription';
    description.className = 'weekly-feedback-description';
    description.textContent = 'Cuéntanos qué tanto te ha gustado LearnPNB esta semana.';

    const stars = document.createElement('div');
    stars.className = 'weekly-feedback-stars';
    stars.setAttribute('role', 'radiogroup');
    stars.setAttribute('aria-label', 'Calificación de la aplicación, de una a cinco estrellas');
    const starButtons = Array.from({ length: 5 }, (_, index) => {
      const rating = index + 1;
      const button = document.createElement('button');
      button.className = 'weekly-feedback-star';
      button.type = 'button';
      button.setAttribute('role', 'radio');
      button.setAttribute('aria-label', `${rating} ${rating === 1 ? 'estrella' : 'estrellas'}`);
      button.setAttribute('aria-checked', 'false');
      button.tabIndex = index === 0 ? 0 : -1;
      button.dataset.rating = String(rating);
      button.textContent = '★';
      button.addEventListener('click', () => selectWeeklyFeedbackRating(rating));
      stars.appendChild(button);
      return button;
    });

    stars.addEventListener('keydown', event => {
      const currentIndex = starButtons.findIndex(button => button.getAttribute('aria-checked') === 'true');
      const startIndex = currentIndex < 0 ? 0 : currentIndex;
      let nextIndex = startIndex;
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') nextIndex = Math.min(4, startIndex + 1);
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') nextIndex = Math.max(0, startIndex - 1);
      else return;
      event.preventDefault();
      selectWeeklyFeedbackRating(nextIndex + 1);
      starButtons[nextIndex].focus();
    });

    const privacyNote = document.createElement('p');
    privacyNote.className = 'weekly-feedback-privacy';
    privacyNote.textContent = 'Al enviar se compartirán por correo tu nombre, correo, jerarquía, calificación y prácticas completadas. Nunca se envía tu contraseña.';
    const status = document.createElement('p');
    status.className = 'weekly-feedback-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const submit = document.createElement('button');
    submit.className = 'weekly-feedback-submit';
    submit.type = 'button';
    submit.textContent = 'Enviar';
    submit.disabled = true;
    submit.addEventListener('click', () => {
      void sendWeeklyFeedback();
    });
    closeButton.addEventListener('click', closeWeeklyFeedbackDialog);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      closeWeeklyFeedbackDialog();
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) closeWeeklyFeedbackDialog();
    });

    card.append(closeButton, heading, description, stars, privacyNote, status, submit);
    dialog.appendChild(card);
    document.body.appendChild(dialog);
    weeklyFeedbackElements = { dialog, starButtons, closeButton, status, submit };
    return dialog;
  }

  function selectWeeklyFeedbackRating(rating) {
    if (!weeklyFeedbackElements) return;
    const hasRating = Number.isSafeInteger(rating) && rating >= 1 && rating <= 5;
    weeklyFeedbackElements.starButtons.forEach((button, index) => {
      const selected = hasRating && Number(button.dataset.rating) === rating;
      button.setAttribute('aria-checked', String(selected));
      button.tabIndex = selected || (!hasRating && index === 0) ? 0 : -1;
    });
    weeklyFeedbackElements.submit.disabled = !hasRating;
  }

  function closeWeeklyFeedbackDialog() {
    if (!weeklyFeedbackDialog || !weeklyFeedbackDialog.open) return;
    if (!weeklyFeedbackSent) {
      try {
        localStorage.setItem(weeklyFeedbackNextAtStorageKey, String(Date.now() + weeklyFeedbackInterval));
      } catch (error) {
        console.error('No se pudo posponer la encuesta semanal.', error);
        if (weeklyFeedbackElements) {
          weeklyFeedbackElements.status.textContent = 'No se pudo guardar el recordatorio. Inténtalo de nuevo.';
        }
        return;
      }
    }
    weeklyFeedbackDialog.close();
    scheduleWeeklyFeedbackPrompt();
  }

  async function sendWeeklyFeedback() {
    if (!weeklyFeedbackElements || weeklyFeedbackElements.submit.disabled) return;
    const selectedButton = weeklyFeedbackElements.starButtons.find(
      button => button.getAttribute('aria-checked') === 'true'
    );
    if (!selectedButton) {
      weeklyFeedbackElements.status.textContent = 'Selecciona de una a cinco estrellas antes de enviar.';
      return;
    }

    const submitButton = weeklyFeedbackElements.submit;
    submitButton.disabled = true;
    weeklyFeedbackElements.status.className = 'weekly-feedback-status';
    weeklyFeedbackElements.status.textContent = 'Enviando tu reporte...';
    try {
      const previousNextAt = localStorage.getItem(weeklyFeedbackNextAtStorageKey);
      const profile = readProfile();
      if (!profile) throw new Error('No se encontró el perfil de usuario.');
      if (!window.LearnCPNBEmailJS || typeof window.LearnCPNBEmailJS.send !== 'function') {
        throw new Error('El servicio de correo no está disponible.');
      }
      const completedIds = readCompletedPromoIds();
      const currentRank = getCurrentRank(completedIds.length);
      const rankLevel = rankDefinitions.indexOf(currentRank);
      const rating = Number(selectedButton.dataset.rating);
      const timestamp = new Date().toLocaleString('es-VE');
      const completedSummary = completedIds.length
        ? completedIds.join(', ')
        : 'Ninguna práctica completada todavía';
      const commentText = [
        'Reporte semanal de LearnPNB',
        `Calificación de la app: ${rating}/5 estrellas`,
        `Nombre: ${profile.firstName} ${profile.lastName}`,
        `Correo registrado: ${profile.email}`,
        `Jerarquía: ${currentRank.name} (Nivel ${rankLevel})`,
        `Prácticas completadas (${completedIds.length}): ${completedSummary}`,
        `Fecha del reporte: ${timestamp}`
      ].join('\n');

      localStorage.setItem(weeklyFeedbackNextAtStorageKey, String(Date.now() + weeklyFeedbackInterval));
      try {
        await window.LearnCPNBEmailJS.send({
          article_title: 'Reporte semanal de LearnPNB',
          article_url: new URL('index.html', document.baseURI).href,
          comment_name: `${profile.firstName} ${profile.lastName}`,
          comment_text: commentText
        });
      } catch (error) {
        if (previousNextAt === null) {
          localStorage.removeItem(weeklyFeedbackNextAtStorageKey);
        } else {
          localStorage.setItem(weeklyFeedbackNextAtStorageKey, previousNextAt);
        }
        throw error;
      }

      weeklyFeedbackSent = true;
      weeklyFeedbackElements.status.classList.add('is-success');
      weeklyFeedbackElements.status.textContent = 'Reporte enviado. Gracias por ayudarnos a mejorar LearnPNB.';
      weeklyFeedbackElements.closeButton.textContent = 'Cerrar';
      weeklyFeedbackElements.closeButton.setAttribute('aria-label', 'Cerrar confirmación');
      submitButton.hidden = true;
      submitButton.disabled = true;
      scheduleWeeklyFeedbackPrompt();
      weeklyFeedbackElements.closeButton.focus();
    } catch (error) {
      console.error('No se pudo enviar el reporte semanal por correo.', error);
      weeklyFeedbackElements.status.classList.add('is-error');
      weeklyFeedbackElements.status.textContent = `No se pudo enviar el reporte: ${error.message}`;
      submitButton.disabled = false;
    }
  }

  function scheduleWeeklyFeedbackPrompt() {
    if (weeklyFeedbackTimer !== null) {
      window.clearTimeout(weeklyFeedbackTimer);
      weeklyFeedbackTimer = null;
    }
    if (!hasProfileUi || sessionLocked) return;

    try {
      if (!readProfile()) return;
      const now = Date.now();
      const savedNextAt = localStorage.getItem(weeklyFeedbackNextAtStorageKey);
      let nextAt = Number(savedNextAt);
      if (savedNextAt === null || !Number.isFinite(nextAt) || nextAt <= 0) {
        nextAt = now + weeklyFeedbackInterval;
        localStorage.setItem(weeklyFeedbackNextAtStorageKey, String(nextAt));
      }
      if (nextAt > now) {
        weeklyFeedbackTimer = window.setTimeout(scheduleWeeklyFeedbackPrompt, nextAt - now);
        return;
      }
      if (weeklyFeedbackDialog && weeklyFeedbackDialog.open) return;
      if (sessionStorage.getItem(weeklyFeedbackShownSessionKey) === 'true') return;
      sessionStorage.setItem(weeklyFeedbackShownSessionKey, 'true');
      weeklyFeedbackSent = false;
      if (!weeklyFeedbackDialog) weeklyFeedbackDialog = createWeeklyFeedbackDialog();
      if (weeklyFeedbackElements) {
        weeklyFeedbackElements.status.textContent = '';
        weeklyFeedbackElements.status.className = 'weekly-feedback-status';
        weeklyFeedbackElements.submit.hidden = false;
        weeklyFeedbackElements.submit.disabled = true;
        weeklyFeedbackElements.closeButton.textContent = 'Ahora no';
        weeklyFeedbackElements.closeButton.setAttribute('aria-label', 'Recordarme la próxima semana');
        selectWeeklyFeedbackRating(0);
      }
      if (!weeklyFeedbackDialog.open) weeklyFeedbackDialog.showModal();
      weeklyFeedbackElements.starButtons[0].focus();
    } catch (error) {
      console.error('No se pudo programar la encuesta semanal.', error);
      setStatus(`No se pudo mostrar la encuesta semanal: ${error.message}`, 'error');
    }
  }

  function updateProgress() {
    try {
      const completedCount = readCompletedPromoIds().length;
      elements.completedCount.textContent = String(completedCount);
      elements.pointsCount.textContent = String(window.LearnCPNBPracticeLives.getStarPoints());
      renderRankProgress(completedCount);
    } catch (error) {
      setStatus(error.message, 'error');
    }
  }

  function populateForm() {
    pendingAvatarDataUrl = '';
    profileView.classList.remove('is-registration');
    elements.detailsSection.hidden = false;
    elements.approvalSection.hidden = true;
    elements.approvalCountdown.parentElement.hidden = false;
    elements.approvalExitButton.hidden = true;
    elements.actions.hidden = false;
    elements.password.value = '';
    elements.passwordConfirm.value = '';
    [elements.passwordToggle, elements.passwordConfirmToggle].forEach(button => {
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', 'Mostrar contraseña');
    });
    elements.password.type = 'password';
    elements.passwordConfirm.type = 'password';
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
    elements.phone.value = profile ? profile.phone : '';
    elements.readonlyFirstName.textContent = profile ? profile.firstName : '';
    elements.readonlyLastName.textContent = profile ? profile.lastName : '';
    elements.readonlyEmail.textContent = profile ? profile.email : '';
    elements.readonlyPhone.textContent = profile ? profile.phone : '';
    elements.eyebrow.textContent = profile ? 'PERFIL DE USUARIO' : 'CREA TU CUENTA';
    elements.title.textContent = profile
      ? `${profile.firstName} ${profile.lastName}`
      : 'Crear cuenta';
    elements.accountSummary.textContent = profile
      ? [profile.email, profile.phone].filter(Boolean).join(' · ')
      : 'Registra tus datos para comenzar.';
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
      progress: {
        completedPromoIds: readCompletedPromoIds(),
        starPoints: window.LearnCPNBPracticeLives.getStarPoints()
      },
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

  function createRegistrationEmailParams(profile) {
    return {
      article_title: 'Nuevo registro de usuario LearnPNB',
      article_url: new URL('index.html', document.baseURI).href,
      comment_name: `${profile.firstName} ${profile.lastName}`,
      comment_text: [
        'Nuevo registro de usuario en LearnPNB',
        `Nombre: ${profile.firstName}`,
        `Apellido: ${profile.lastName}`,
        `Correo: ${profile.email}`,
        `Teléfono: ${profile.phone}`,
        `Fecha de registro: ${new Date().toLocaleString('es-VE')}`,
        'No se incluyó ninguna contraseña ni credencial.'
      ].join('\n')
    };
  }

  function readRegistrationApproval() {
    const saved = localStorage.getItem(registrationApprovalStorageKey);
    if (!saved) return null;

    let approval;
    try {
      approval = JSON.parse(saved);
    } catch (error) {
      throw new Error('El estado de verificación de la cuenta está dañado.', { cause: error });
    }
    if (
      !approval ||
      typeof approval.email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(approval.email) ||
      !isValidPhone(approval.phone) ||
      !Number.isFinite(approval.submittedAt) ||
      !Number.isFinite(approval.expiresAt) ||
      approval.expiresAt <= approval.submittedAt
    ) {
      throw new Error('El estado de verificación de la cuenta no tiene un formato válido.');
    }

    return {
      email: approval.email.trim().toLowerCase(),
      phone: normalizePhone(approval.phone),
      submittedAt: approval.submittedAt,
      expiresAt: approval.expiresAt
    };
  }

  async function showAppAnnouncements() {
    const dialog = document.getElementById('appAnnouncementDialog');
    const title = document.getElementById('appAnnouncementTitle');
    const body = document.getElementById('appAnnouncementBody');
    if (!dialog || !title || !body || typeof dialog.showModal !== 'function') return;

    try {
      const response = await fetch(new URL('file/notRepeatUser.json', document.baseURI).href, {
        cache: 'no-store'
      });
      if (!response.ok) {
        throw new Error(`No se pudieron consultar las novedades (HTTP ${response.status}).`);
      }
      const registry = await response.json();
      if (!registry || !Array.isArray(registry.messages)) return;

      const savedDismissals = localStorage.getItem(appMessageDismissalStorageKey);
      let dismissedIds = [];
      if (savedDismissals) {
        dismissedIds = JSON.parse(savedDismissals);
        if (!Array.isArray(dismissedIds) || dismissedIds.some(id => typeof id !== 'string')) {
          throw new Error('El registro de novedades descartadas no es válido.');
        }
      }
      const dismissed = new Set(dismissedIds);
      const queue = registry.messages.filter(message =>
        message &&
        typeof message.id === 'string' &&
        typeof message.title === 'string' &&
        typeof message.body === 'string' &&
        message.title.trim() &&
        message.body.trim() &&
        !dismissed.has(message.id)
      );
      if (!queue.length) return;

      let activeMessage = null;
      const openNextMessage = () => {
        activeMessage = queue.shift() || null;
        if (!activeMessage) return;
        title.textContent = activeMessage.title;
        body.textContent = activeMessage.body;
        dialog.showModal();
      };
      const dismissActiveMessage = () => {
        if (!dialog.open || !activeMessage) return;
        dismissed.add(activeMessage.id);
        dismissedIds = [...dismissed].slice(-50);
        try {
          localStorage.setItem(appMessageDismissalStorageKey, JSON.stringify(dismissedIds));
        } catch (error) {
          console.error('No se pudo guardar que el mensaje fue descartado.', error);
        }
        dialog.close();
      };
      dialog.addEventListener('click', dismissActiveMessage);
      dialog.addEventListener('cancel', event => {
        event.preventDefault();
        dismissActiveMessage();
      });
      dialog.addEventListener('close', openNextMessage);
      openNextMessage();
    } catch (error) {
      console.error('No se pudieron mostrar las novedades de LearnPNB.', error);
    }
  }

  async function getRegistrationApprovalStatus(email, phone) {
    const registryUrl = new URL('file/notRepeatUser.json', document.baseURI);
    const response = await fetch(registryUrl.href, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`No se pudo consultar la lista de registros (HTTP ${response.status}).`);
    }

    let registry;
    try {
      registry = await response.json();
    } catch (error) {
      throw new Error('La lista de registros no contiene un JSON válido.', { cause: error });
    }
    if (
      !registry ||
      registry.version !== 1 ||
      !Array.isArray(registry.users) ||
      (registry.denied !== undefined && !Array.isArray(registry.denied))
    ) {
      throw new Error('La lista de registros no tiene el formato esperado.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = normalizePhone(phone);
    const findMatch = records => {
      let partialMatch = false;
      for (const user of records) {
        if (!user || typeof user.email !== 'string' || typeof user.phone !== 'string') {
          throw new Error('La lista de registros contiene una entrada con formato inválido.');
        }

        const registeredEmail = user.email.trim().toLowerCase();
        const registeredPhone = normalizePhone(user.phone);
        if (!registeredEmail && !registeredPhone) continue;
        if (!registeredEmail || !isValidPhone(user.phone)) {
          throw new Error('La lista de registros contiene una entrada incompleta.');
        }

        const emailMatches = registeredEmail === normalizedEmail;
        const phoneMatches = registeredPhone === normalizedPhone;
        if (emailMatches && phoneMatches) return 'exact';
        if (emailMatches || phoneMatches) partialMatch = true;
      }

      return partialMatch ? 'conflict' : 'none';
    };

    const deniedMatch = findMatch(registry.denied || []);
    if (deniedMatch === 'exact') return 'denied';
    const approvedMatch = findMatch(registry.users);
    if (approvedMatch === 'exact') return 'approved';
    return deniedMatch === 'conflict' || approvedMatch === 'conflict'
      ? 'conflict'
      : 'pending';
  }

  function clearRegistrationApprovalTimers() {
    if (registrationApprovalCountdownTimer !== null) {
      window.clearInterval(registrationApprovalCountdownTimer);
      registrationApprovalCountdownTimer = null;
    }
    if (registrationApprovalPollTimer !== null) {
      window.clearInterval(registrationApprovalPollTimer);
      registrationApprovalPollTimer = null;
    }
  }

  function updateRegistrationApprovalCountdown(approval) {
    const remaining = Math.max(0, approval.expiresAt - Date.now());
    const totalSeconds = Math.ceil(remaining / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    elements.approvalCountdown.textContent = [hours, minutes, seconds]
      .map(value => String(value).padStart(2, '0'))
      .join(':');
  }

  function showRegistrationApproval(approval) {
    populateForm();
    profileView.classList.add('is-registration');
    elements.detailsSection.hidden = true;
    elements.approvalSection.hidden = false;
    elements.approvalMessage.textContent =
      'Enviamos tus datos a administración por EmailJS. Espera hasta 24 horas mientras agregamos tu correo y teléfono al JSON. Si los agregamos antes, tu cuenta se abrirá automáticamente; si vence el plazo sin aprobación, será negada.';
    elements.approvalCountdown.parentElement.hidden = false;
    elements.approvalExitButton.hidden = true;
    elements.progressSection.hidden = true;
    elements.preferencesSection.hidden = true;
    elements.actions.hidden = true;
    elements.title.textContent = 'Verificación de cuenta';
    elements.accountSummary.textContent = 'Solicitud enviada a administración.';
    navigateProfile('open');

    clearRegistrationApprovalTimers();
    updateRegistrationApprovalCountdown(approval);
    registrationApprovalCountdownTimer = window.setInterval(
      () => updateRegistrationApprovalCountdown(approval),
      1000
    );
    registrationApprovalPollTimer = window.setInterval(
      () => void pollRegistrationApproval(approval),
      registrationApprovalPollInterval
    );
    void pollRegistrationApproval(approval);
  }

  async function pollRegistrationApproval(approval) {
    if (registrationApprovalCheckInProgress) return;
    registrationApprovalCheckInProgress = true;
    try {
      const status = await getRegistrationApprovalStatus(approval.email, approval.phone);
      if (status === 'denied') {
        rejectRegistrationApproval();
        return;
      }
      if (status === 'approved') {
        completeRegistrationApproval();
        return;
      }
      if (Date.now() >= approval.expiresAt) {
        rejectRegistrationApproval();
        return;
      }
      elements.approvalMessage.textContent = status === 'conflict'
        ? 'El correo y el teléfono aún no coinciden con los datos de verificación. Administración debe agregarlos correctamente al JSON.'
        : 'Enviamos tus datos a administración por EmailJS. Espera hasta 24 horas mientras agregamos tu correo y teléfono al JSON. Si los agregamos antes, tu cuenta se abrirá automáticamente; si vence el plazo sin aprobación, será negada.';
    } catch (error) {
      console.error('No se pudo consultar la aprobación del registro.', error);
      elements.approvalMessage.textContent =
        `No se pudo consultar la lista de verificación. Se volverá a intentar automáticamente: ${error.message}`;
    } finally {
      registrationApprovalCheckInProgress = false;
    }
  }

  function completeRegistrationApproval() {
    localStorage.removeItem(registrationApprovalStorageKey);
    clearRegistrationApprovalTimers();
    elements.approvalSection.hidden = true;
    elements.approvalExitButton.hidden = true;
    elements.approvalCountdown.parentElement.hidden = false;
    elements.detailsSection.hidden = false;
    elements.actions.hidden = false;
    profileView.classList.remove('is-registration');
    populateForm();
    try {
      recordProfileHistoryEvent('account_created');
    } catch (error) {
      console.error('No se pudo registrar la aprobación de la cuenta.', error);
    }
    startAuthenticatedSession();
    navigateProfile('close');
    void syncStoredBackupFromLocalData();
  }

  function rejectRegistrationApproval() {
    clearRegistrationApprovalTimers();
    localStorage.removeItem(registrationApprovalStorageKey);
    localStorage.removeItem(profileStorageKey);
    renderHeaderAvatar('');
    elements.detailsSection.hidden = true;
    elements.approvalSection.hidden = false;
    elements.approvalMessage.textContent = 'Tu cuenta LearnPNB ha sido negada.';
    elements.approvalCountdown.parentElement.hidden = true;
    elements.approvalExitButton.hidden = false;
    elements.progressSection.hidden = true;
    elements.preferencesSection.hidden = true;
    elements.actions.hidden = true;
    elements.title.textContent = 'Solicitud no aprobada';
    elements.accountSummary.textContent = '';
    profileView.classList.add('is-registration');
  }

  function returnToLoginAfterDenial() {
    elements.approvalSection.hidden = true;
    elements.approvalExitButton.hidden = true;
    elements.approvalCountdown.parentElement.hidden = false;
    elements.detailsSection.hidden = false;
    elements.actions.hidden = false;
    profileView.classList.remove('is-registration');
    navigateProfile('close');
    sessionLocked = true;
    showSessionLock('Tu cuenta LearnPNB ha sido negada.', true);
  }

  async function flushRegistrationEmailNotification() {
    const savedNotification = localStorage.getItem(registrationEmailPendingStorageKey);
    if (!savedNotification) return false;
    let templateParams;
    try {
      templateParams = JSON.parse(savedNotification);
    } catch (error) {
      throw new Error('El aviso de registro pendiente tiene un formato inválido.', { cause: error });
    }
    if (
      !templateParams ||
      typeof templateParams.article_title !== 'string' ||
      typeof templateParams.article_url !== 'string' ||
      typeof templateParams.comment_name !== 'string' ||
      typeof templateParams.comment_text !== 'string'
    ) {
      throw new Error('El aviso de registro pendiente tiene un formato inválido.');
    }
    if (!window.LearnCPNBEmailJS || typeof window.LearnCPNBEmailJS.send !== 'function') {
      throw new Error('El servicio de correo no está disponible.');
    }
    await window.LearnCPNBEmailJS.send(templateParams);
    localStorage.removeItem(registrationEmailPendingStorageKey);
    return true;
  }

  async function retryPendingRegistrationEmail() {
    try {
      const sent = await flushRegistrationEmailNotification();
      if (sent) setStatus('El aviso de registro se envió correctamente por correo.', 'success');
    } catch (error) {
      console.error('La cuenta está creada, pero el aviso de registro no se pudo enviar.', error);
      setStatus(`La cuenta está creada; el aviso de registro sigue pendiente: ${error.message}`, 'error');
    }
  }

  async function registerLocalAccount() {
    let accountSaved = false;
    let registrationEmailAttempted = false;
    let registrationEmailSent = false;
    elements.submitButton.disabled = true;
    try {
      if (readProfile()) throw new Error('Ya existe una cuenta local en este dispositivo.');
      const firstName = elements.firstName.value.trim();
      const lastName = elements.lastName.value.trim();
      const email = elements.email.value.trim().toLowerCase();
      const phone = elements.phone.value.trim();
      const password = elements.password.value;
      if (!firstName || firstName.length > 40 || !lastName || lastName.length > 40) {
        throw new Error('Escribe un nombre y un apellido de hasta 40 caracteres.');
      }
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Escribe un correo electrónico válido.');
      }
      if (!isValidPhone(phone)) {
        throw new Error('Escribe un teléfono de 11 dígitos que comience por 04 (ejemplo: 04261234567).');
      }
      const approvalStatus = await getRegistrationApprovalStatus(email, phone);
      if (approvalStatus === 'denied') {
        throw new Error('La cuenta fue negada por administración. Si crees que es un error, contacta con soporte.');
      }
      if (approvalStatus === 'conflict') {
        throw new Error('El correo o el teléfono ya aparece en la lista con otros datos. Contacta a administración para corregirlo.');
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

      const isAlreadyApproved = approvalStatus === 'approved';
      const directorySelection = isAlreadyApproved && supportsDirectoryPicker()
        ? startDirectorySelection()
        : null;

      const credential = await createPasswordCredential(password);
      const profile = validateProfile({
        firstName,
        lastName,
        email,
        phone,
        avatarDataUrl: pendingAvatarDataUrl,
        credential
      });
      const preferences = {
        fontSize: Number(elements.fontSize.value),
        invertColors: elements.invertColors.checked
      };
      const backup = collectBackupData(profile, preferences);
      if (!isAlreadyApproved) {
        registrationEmailAttempted = true;
        localStorage.setItem(
          registrationEmailPendingStorageKey,
          JSON.stringify(createRegistrationEmailParams(profile))
        );
        registrationEmailSent = await flushRegistrationEmailNotification();
      }

      const now = Date.now();
      const approval = isAlreadyApproved
        ? null
        : {
            email: profile.email,
            phone: profile.phone,
            submittedAt: now,
            expiresAt: now + registrationApprovalDuration
          };
      let profileSaved = false;
      try {
        if (approval) {
          localStorage.setItem(registrationApprovalStorageKey, JSON.stringify(approval));
        }
        localStorage.setItem(profileStorageKey, JSON.stringify(profile));
        profileSaved = true;
        applyPreferences(preferences.invertColors, preferences.fontSize);
        if (isAlreadyApproved) {
          localStorage.setItem(backupStorageKey, JSON.stringify(backup));
        }
        accountSaved = true;
      } catch (storageError) {
        if (profileSaved) localStorage.removeItem(profileStorageKey);
        if (approval) localStorage.removeItem(registrationApprovalStorageKey);
        throw storageError;
      }

      elements.password.value = '';
      elements.passwordConfirm.value = '';
      populateForm();
      if (approval) {
        showRegistrationApproval(approval);
      } else {
        completeRegistrationApproval();
      }

      syncNotice = approval
        ? 'Solicitud enviada por correo. Espera la verificación de administración.'
        : 'Cuenta aprobada y respaldo JSON guardado localmente.';
      let backupStatusKind = 'success';
      let backupFileWritten = false;
      if (isAlreadyApproved && directorySelection) {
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
            try {
              await syncProfileHistoryFile(false);
            } catch (historyError) {
              console.error('La cuenta se guardó, pero no se pudo crear LearnPNB/historial.json.', historyError);
              syncNotice += ' No se pudo actualizar LearnPNB/historial.json.';
              backupStatusKind = 'error';
            }
          } catch (backupError) {
            console.error(backupError);
            syncNotice = `Cuenta guardada localmente, pero no se pudo escribir LearnPNB/perfil.json: ${backupError.message}`;
            backupStatusKind = 'error';
          }
        }
      } else if (isAlreadyApproved && backupDirectoryHandle) {
        try {
          await writeBackupFile(backupDirectoryHandle, false, backup);
          backupFileWritten = true;
          syncNotice = 'Cuenta y copia guardadas automáticamente en LearnPNB/perfil.json.';
          try {
            await syncProfileHistoryFile(false);
          } catch (historyError) {
            console.error('La cuenta se guardó, pero no se pudo crear LearnPNB/historial.json.', historyError);
            syncNotice += ' No se pudo actualizar LearnPNB/historial.json.';
            backupStatusKind = 'error';
          }
        } catch (backupError) {
          console.error(backupError);
          syncNotice = `Cuenta guardada localmente, pero no se pudo escribir LearnPNB/perfil.json: ${backupError.message}`;
          backupStatusKind = 'error';
        }
      } else if (isAlreadyApproved) {
        syncNotice = 'Cuenta y respaldo local guardados. Este navegador no permite crear la carpeta LearnPNB; usa un navegador compatible en un contexto seguro (HTTPS o localhost).';
        backupStatusKind = 'error';
      }
      if (isAlreadyApproved && backupDirectoryPersistenceError && backupDirectoryHandle && backupFileWritten) {
        syncNotice += ' El navegador no pudo recordar la carpeta y volverá a pedir permiso después.';
        backupStatusKind = 'error';
      }
      setStatus(`${syncNotice}${registrationEmailSent ? ' EmailJS recibió los datos.' : ''}`, backupStatusKind);
    } catch (error) {
      if (error.name === 'AbortError') {
        setStatus('Registro cancelado; no se guardó la cuenta.');
      } else {
        setStatus(
          registrationEmailAttempted && !accountSaved
            ? `No se pudo enviar la solicitud por correo; no se inició el plazo de verificación: ${error.message}`
            : `${accountSaved ? 'La cuenta quedó guardada localmente, pero falló el respaldo' : 'No se pudo crear la cuenta'}: ${error.message}`,
          'error'
        );
      }
    } finally {
      elements.submitButton.disabled = false;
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
      try {
        await syncProfileHistoryFile(false);
      } catch (historyError) {
        console.error('No se pudo actualizar LearnPNB/historial.json.', historyError);
        setStatus(`${syncNotice} No se pudo actualizar LearnPNB/historial.json.`, 'error');
      }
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

  function readPendingProfileHistory() {
    const saved = localStorage.getItem(profileHistoryStorageKey);
    if (!saved) return [];
    let entries;
    try {
      entries = JSON.parse(saved);
    } catch (error) {
      throw new Error('El registro de cambios pendiente no es un JSON válido.', { cause: error });
    }
    if (!Array.isArray(entries) || entries.some(entry =>
      !entry ||
      typeof entry.id !== 'string' ||
      typeof entry.type !== 'string' ||
      !['account_created', 'password_changed', 'practice_completed'].includes(entry.type) ||
      typeof entry.at !== 'string' ||
      !Number.isFinite(Date.parse(entry.at)) ||
      (entry.type === 'practice_completed' &&
        (!Number.isSafeInteger(entry.promoId) || entry.promoId < 1 || entry.promoId > 999))
    )) {
      throw new Error('El registro de cambios pendiente tiene un formato inválido.');
    }
    return entries;
  }

  function recordProfileHistoryEvent(type, details = {}) {
    if (!['account_created', 'password_changed', 'practice_completed'].includes(type)) {
      throw new Error('El tipo de cambio del perfil no es válido.');
    }
    const entry = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
      type,
      at: new Date().toISOString()
    };
    if (type === 'practice_completed') {
      if (!Number.isSafeInteger(details.promoId) || details.promoId < 1 || details.promoId > 999) {
        throw new Error('El identificador de la práctica no es válido.');
      }
      entry.promoId = details.promoId;
    }
    const entries = readPendingProfileHistory();
    entries.push(entry);
    localStorage.setItem(profileHistoryStorageKey, JSON.stringify(entries));
    return entry;
  }

  async function readProfileHistoryFile(handle) {
    let fileHandle;
    try {
      fileHandle = await handle.getFileHandle(profileHistoryFileName);
    } catch (error) {
      if (error.name === 'NotFoundError') return [];
      throw error;
    }
    const file = await fileHandle.getFile();
    const contents = await file.text();
    if (!contents.trim()) return [];
    let history;
    try {
      history = JSON.parse(contents);
    } catch (error) {
      throw new Error('El archivo LearnPNB/historial.json no contiene JSON válido.', { cause: error });
    }
    if (
      !history ||
      history.version !== 1 ||
      !Array.isArray(history.events) ||
      history.events.some(entry =>
        !entry ||
        typeof entry.id !== 'string' ||
        typeof entry.type !== 'string' ||
        !['account_created', 'password_changed', 'practice_completed'].includes(entry.type) ||
        typeof entry.at !== 'string' ||
        !Number.isFinite(Date.parse(entry.at)) ||
        (entry.type === 'practice_completed' &&
          (!Number.isSafeInteger(entry.promoId) || entry.promoId < 1 || entry.promoId > 999))
      )
    ) {
      throw new Error('El archivo LearnPNB/historial.json tiene un formato inválido.');
    }
    return history.events;
  }

  async function writePendingProfileHistoryFile(requestPermission) {
    const pendingEntries = readPendingProfileHistory();
    if (!pendingEntries.length) return false;
    if (!backupDirectoryHandle && 'indexedDB' in window) {
      backupDirectoryHandle = await loadBackupDirectory();
    }
    if (!backupDirectoryHandle) return false;

    await ensureDirectoryWritePermission(backupDirectoryHandle, requestPermission);
    const savedEntries = await readProfileHistoryFile(backupDirectoryHandle);
    const entryIds = new Set(savedEntries.map(entry => entry.id));
    const events = [
      ...savedEntries,
      ...pendingEntries.filter(entry => !entryIds.has(entry.id))
    ];
    const fileHandle = await backupDirectoryHandle.getFileHandle(profileHistoryFileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify({
      version: 1,
      updatedAt: new Date().toISOString(),
      events
    }, null, 2));
    await writable.close();
    const syncedEntryIds = new Set(pendingEntries.map(entry => entry.id));
    const unsyncedEntries = readPendingProfileHistory()
      .filter(entry => !syncedEntryIds.has(entry.id));
    if (unsyncedEntries.length) {
      localStorage.setItem(profileHistoryStorageKey, JSON.stringify(unsyncedEntries));
    } else {
      localStorage.removeItem(profileHistoryStorageKey);
    }
    return true;
  }

  function syncProfileHistoryFile(requestPermission = false) {
    const nextSync = profileHistorySyncPromise.then(
      () => writePendingProfileHistoryFile(requestPermission)
    );
    profileHistorySyncPromise = nextSync.catch(() => {});
    return nextSync;
  }

  async function ensureBackupDirectoryAccess(requestPermission) {
    if (!backupDirectoryHandle && 'indexedDB' in window) {
      backupDirectoryHandle = await loadBackupDirectory();
    }
    if (!backupDirectoryHandle && requestPermission && supportsDirectoryPicker()) {
      const directoryResult = await startDirectorySelection();
      if (directoryResult.error) throw directoryResult.error;
    }
    if (!backupDirectoryHandle) return false;
    await ensureDirectoryWritePermission(backupDirectoryHandle, requestPermission);
    return true;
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
    await syncProfileHistoryFile(false);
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
      if (localStorage.getItem(registrationApprovalStorageKey)) return;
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
      await syncProfileHistoryFile(false);
      syncNotice = 'Copia actualizada automáticamente en LearnPNB/perfil.json.';
    } catch (error) {
      syncNotice = `No se pudo actualizar automáticamente la copia: ${error.message}`;
      setStatus(syncNotice, 'error');
      console.error(error);
    }
  }

  function updateLocalBackupFromStoredData() {
    try {
      if (localStorage.getItem(registrationApprovalStorageKey)) return;
      const profile = readProfile();
      if (!profile) return;
      const backup = collectBackupData(profile);
      localStorage.setItem(backupStorageKey, JSON.stringify(backup));
    } catch (error) {
      console.error('No se pudo actualizar la copia local con los puntos estrella.', error);
      if (hasProfileUi) setStatus(`No se pudo actualizar la copia local: ${error.message}`, 'error');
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
  window.addEventListener('learncpnb:star-points-updated', () => {
    updateLocalBackupFromStoredData();
    if (profileView && !profileView.hidden) updateProgress();
  });
  window.addEventListener('learncpnb:practice-completed', event => {
    try {
      if (!readProfile()) return;
      recordProfileHistoryEvent('practice_completed', { promoId: event.detail && event.detail.promoId });
      void syncProfileHistoryFile(false).catch(error => {
        console.error('La práctica quedó registrada localmente, pero no se pudo actualizar LearnPNB/historial.json.', error);
        if (hasProfileUi) {
          setStatus('La práctica quedó registrada en el dispositivo, pero no se pudo actualizar LearnPNB/historial.json.', 'error');
        }
      });
    } catch (error) {
      console.error('No se pudo registrar la práctica en el historial local.', error);
      if (hasProfileUi) setStatus(`No se pudo registrar la práctica: ${error.message}`, 'error');
    }
  });
  window.addEventListener('storage', event => {
    if (event.key === profileStorageKey) updateHeaderAvatarFromProfile();
    if (event.key === starPointsStorageKey) {
      updateLocalBackupFromStoredData();
      if (profileView && !profileView.hidden) updateProgress();
      return;
    }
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
  updateHeaderAvatarFromProfile();
  void showAppAnnouncements();
  initializeSessionLock();
  scheduleWeeklyFeedbackPrompt();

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
    if (hasSavedProfile) {
      void ensureBackupFileFromProfileOpen();
      void retryPendingRegistrationEmail();
    }
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    void handleFormSubmit();
  });

  elements.approvalExitButton.addEventListener('click', returnToLoginAfterDenial);

  elements.nextStepButton.addEventListener('click', () => {
    const personalInputs = elements.personalFields.querySelectorAll('input, select');
    for (const input of personalInputs) {
      if (!input.reportValidity()) return;
    }
    elements.registrationSummary.textContent =
      `${elements.firstName.value.trim()} ${elements.lastName.value.trim()} · ${elements.email.value.trim()} · ${elements.phone.value.trim()}`;
    setRegistrationStep(2);
    elements.password.focus();
  });

  [
    { input: elements.password, button: elements.passwordToggle },
    { input: elements.passwordConfirm, button: elements.passwordConfirmToggle }
  ].forEach(({ input, button }) => {
    button.addEventListener('click', () => {
      const isVisible = input.type === 'password';
      input.type = isVisible ? 'text' : 'password';
      button.setAttribute('aria-pressed', String(isVisible));
      button.setAttribute('aria-label', isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña');
    });
  });

  elements.previousStepButton.addEventListener('click', () => {
    setRegistrationStep(1);
    elements.firstName.focus();
  });

  const closeProfileButton = () => {
    elements.password.value = '';
    elements.passwordConfirm.value = '';
    elements.imageInput.value = '';
    updateHeaderAvatarFromProfile();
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
    void retryPendingRegistrationEmail();
  }
})();
