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
    registrationFirstName: document.getElementById('userProfileRegistrationFirstName'),
    registrationLastName: document.getElementById('userProfileRegistrationLastName'),
    email: document.getElementById('userProfileEmail'),
    username: document.getElementById('userProfileUsername'),
    password: document.getElementById('userProfilePassword'),
    passwordConfirm: document.getElementById('userProfilePasswordConfirm'),
    passwordToggle: document.getElementById('userProfilePasswordToggle'),
    passwordConfirmToggle: document.getElementById('userProfilePasswordConfirmToggle'),
    personalFields: document.getElementById('userProfilePersonalFields'),
    securityDialog: document.getElementById('userProfileSecurityDialog'),
    securityButton: document.getElementById('userProfileSecurityButton'),
    cancelSecurityButton: document.getElementById('userProfileCancelSecurityButton'),
    saveSecurityButton: document.getElementById('userProfileSaveSecurityButton'),
    securityStatus: document.getElementById('userProfileSecurityStatus'),
    detailsSection: document.getElementById('userProfileDetailsSection'),
    approvalSection: document.getElementById('userProfileApproval'),
    passkeyButton: document.getElementById('userProfilePasskeyButton'),
    approvalMessage: document.getElementById('userProfileApprovalMessage'),
    approvalCountdown: document.getElementById('userProfileApprovalCountdown'),
    approvalContinueButton: document.getElementById('userProfileApprovalContinueButton'),
    actions: document.getElementById('userProfileActions'),
    readonlyDetails: document.getElementById('userProfileReadonlyDetails'),
    readonlyEmail: document.getElementById('userProfileReadonlyEmail'),
    registrationNote: document.getElementById('userProfileRegistrationNote'),
    detailsTitle: document.getElementById('userProfileDetailsTitle'),
    title: document.getElementById('userProfileTitle'),
    accountSummary: document.getElementById('userProfileAccountSummary'),
    submitButton: document.getElementById('userProfileSubmitButton'),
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
    theme: document.getElementById('userProfileTheme'),
    fontFamily: document.getElementById('userProfileFontFamily'),
    fontSize: document.getElementById('userProfileFontSize'),
    fontSizeValue: document.getElementById('userProfileFontSizeValue'),
    status: document.getElementById('userProfileStatus'),
    officialNotice: document.getElementById('userProfileOfficialNotice')
  };
  const profileStorageKey = 'learncpnb-user-profile-v1';
  const backupStorageKey = 'learncpnb-profile-backup-json-v1';
  const registrationEmailPendingStorageKey = 'learncpnb-registration-email-pending-v1';
  const registrationDraftStorageKey = 'learncpnb-registration-draft-v1';
  const registrationApprovalStorageKey = 'learncpnb-registration-approval-v1';
  const registrationApprovalDuration = 24 * 60 * 60 * 1000;
  const registrationApprovalPollInterval = 10 * 1000;
  const profileHistoryStorageKey = 'learncpnb-profile-history-pending-v1';
  const profileHistoryFileName = 'historial.json';
  const sessionUnlockedStorageKey = 'learncpnb-session-unlocked-v1';
  const sessionLastActivityStorageKey = 'learncpnb-session-last-activity-v1';
  const optionalPasswordMigrationStorageKey = 'learncpnb-optional-password-migrated-v2';
  const starPointsStorageKey = window.LearnCPNBPracticeLives.starPointsStorageKey;
  const weeklyFeedbackNextAtStorageKey = 'learncpnb-weekly-feedback-next-at-v1';
  const weeklyFeedbackShownSessionKey = 'learncpnb-weekly-feedback-shown-session-v1';
  const passwordRecoveryStorageKey = 'learncpnb-password-recovery-request-v1';
  const passkeyStorageKey = 'learncpnb-passkey-v1';
  const appMessageDismissalStorageKey = 'learncpnb-dismissed-app-messages-v1';
  const completedPromosStorageKey = 'learncpnb-completed-promos-v2';
  const fontSizeStorageKey = 'learncpnb-font-size';
  const invertColorsStorageKey = 'learncpnb-invert-colors';
  const themeStorageKey = 'learncpnb-app-theme';
  const fontFamilyStorageKey = 'learncpnb-font-family';
  const themes = new Set(['blue', 'green', 'violet']);
  const fontFamilies = new Set(['arial', 'verdana', 'tahoma', 'trebuchet', 'georgia', 'times', 'courier', 'system']);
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
    { id: 'oficial', name: 'Oficial', requirement: 40 },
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
  let sessionRecoveryTokenButton = null;
  let sessionRecoveryTokenLabel = null;
  let sessionRecoveryTokenInput = null;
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
  let sessionLockMessage = '';
  let openProfileAfterLogin = false;
  let registrationApprovalCountdownTimer = null;
  let registrationApprovalPollTimer = null;
  let registrationApprovalCheckInProgress = false;
  let registrationDeniedActive = false;
  let registrationStateWarning = '';
  let registrationDetailsActive = false;
  let securitySetupActive = false;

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
    const hasCredential = credential !== undefined && credential !== null;
    const recoveryTokenCredential = profile && profile.recoveryTokenCredential;
    const hasRecoveryTokenCredential = recoveryTokenCredential !== undefined && recoveryTokenCredential !== null;
    if (
      !profile ||
      typeof profile !== 'object' ||
      Array.isArray(profile) ||
      typeof profile.firstName !== 'string' ||
      profile.firstName.trim().length > 40 ||
      typeof profile.lastName !== 'string' ||
      profile.lastName.trim().length > 40 ||
      (profile.username !== undefined && typeof profile.username !== 'string') ||
      (typeof profile.username === 'string' && profile.username.trim().length > 30) ||
      typeof profile.email !== 'string' ||
      profile.email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email) ||
      !isAvatarDataUrl(profile.avatarDataUrl) ||
      (hasCredential && (
        credential.algorithm !== passwordAlgorithm ||
        credential.iterations !== passwordIterations ||
        typeof credential.salt !== 'string' ||
        credential.salt.length !== 24 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(credential.salt) ||
        typeof credential.hash !== 'string' ||
        credential.hash.length !== 44 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(credential.hash)
      )) ||
      (hasRecoveryTokenCredential && (
        !hasCredential ||
        recoveryTokenCredential.algorithm !== passwordAlgorithm ||
        recoveryTokenCredential.iterations !== passwordIterations ||
        typeof recoveryTokenCredential.salt !== 'string' ||
        recoveryTokenCredential.salt.length !== 24 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(recoveryTokenCredential.salt) ||
        typeof recoveryTokenCredential.hash !== 'string' ||
        recoveryTokenCredential.hash.length !== 44 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(recoveryTokenCredential.hash) ||
        !Number.isInteger(recoveryTokenCredential.tokenLength) ||
        recoveryTokenCredential.tokenLength < 8 ||
        recoveryTokenCredential.tokenLength > 128
      ))
    ) {
      throw new Error('El perfil guardado no tiene un formato válido.');
    }
    const normalizedProfile = {
      firstName: profile.firstName.trim(),
      lastName: profile.lastName.trim(),
      username: typeof profile.username === 'string' ? profile.username.trim() : '',
      email: profile.email.trim().toLowerCase(),
      avatarDataUrl: profile.avatarDataUrl
    };
    if (hasCredential) {
      normalizedProfile.credential = {
        algorithm: credential.algorithm,
        iterations: credential.iterations,
        salt: credential.salt,
        hash: credential.hash
      };
    }
    if (hasRecoveryTokenCredential) {
      normalizedProfile.recoveryTokenCredential = {
        algorithm: recoveryTokenCredential.algorithm,
        iterations: recoveryTokenCredential.iterations,
        salt: recoveryTokenCredential.salt,
        hash: recoveryTokenCredential.hash,
        tokenLength: recoveryTokenCredential.tokenLength
      };
    }
    if (hasCredential && (
      !normalizedProfile.firstName ||
      !normalizedProfile.lastName
    )) {
      throw new Error('Un perfil con contraseña debe incluir nombre y apellidos válidos.');
    }
    return normalizedProfile;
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

  window.LearnCPNBProfile = Object.freeze({
    hasLocalProfile: () => Boolean(localStorage.getItem(profileStorageKey)),
    redirectToOfficialRegistration: () => {
      const registrationUrl = new URL('index.html', document.baseURI);
      registrationUrl.searchParams.set('view', 'profile');
      registrationUrl.searchParams.set('official', '1');
      window.location.assign(registrationUrl.href);
    }
  });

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
    return verifySecretAgainstCredential(password, profile.credential);
  }

  async function verifySecretAgainstCredential(secret, credential) {
    const actualHash = await derivePasswordHash(secret, decodeBase64(credential.salt));
    const expectedHash = decodeBase64(credential.hash);
    if (actualHash.length !== expectedHash.length) return false;
    let difference = 0;
    for (let index = 0; index < actualHash.length; index += 1) {
      difference |= actualHash[index] ^ expectedHash[index];
    }
    return difference === 0;
  }

  function createRecoveryToken(length) {
    if (!window.crypto || typeof window.crypto.getRandomValues !== 'function') {
      throw new Error('Este navegador no permite generar un token de recuperación seguro.');
    }
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const randomBytes = window.crypto.getRandomValues(new Uint8Array(length));
    return Array.from(randomBytes, byte => alphabet[byte & 63]).join('');
  }

  async function createRecoveryTokenCredential(token) {
    return {
      ...await createPasswordCredential(token),
      tokenLength: token.length
    };
  }

  async function verifyRecoveryToken(token, profile) {
    const recoveryCredential = profile.recoveryTokenCredential;
    if (!recoveryCredential || token.length !== recoveryCredential.tokenLength) return false;
    return verifySecretAgainstCredential(token, recoveryCredential);
  }

  function showRecoveryToken(token, onContinue) {
    const dialog = document.createElement('dialog');
    dialog.className = 'session-lock-dialog recovery-token-dialog';
    dialog.setAttribute('aria-labelledby', 'recoveryTokenTitle');
    const card = document.createElement('section');
    card.className = 'session-lock-card recovery-token-card';
    const icon = document.createElement('div');
    icon.className = 'recovery-token-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '✓';
    const eyebrow = document.createElement('p');
    eyebrow.className = 'recovery-token-eyebrow';
    eyebrow.textContent = 'Respaldo de seguridad';
    const heading = document.createElement('h1');
    heading.id = 'recoveryTokenTitle';
    heading.textContent = 'Tu token está listo';
    const description = document.createElement('p');
    description.className = 'recovery-token-description';
    description.textContent = 'Guárdalo ahora en un lugar seguro. Solo se muestra esta vez; si lo pierdes, podrás recuperar el acceso desde «Olvidé mi contraseña».';
    const tokenLabel = document.createElement('div');
    tokenLabel.className = 'recovery-token-label';
    const labelText = document.createElement('span');
    labelText.textContent = 'TOKEN DE RECUPERACIÓN';
    const tokenLength = document.createElement('span');
    tokenLength.className = 'recovery-token-length';
    tokenLength.textContent = `${token.length} caracteres`;
    tokenLabel.append(labelText, tokenLength);
    const tokenField = document.createElement('textarea');
    tokenField.className = 'session-lock-input recovery-token-value';
    tokenField.rows = 2;
    tokenField.readOnly = true;
    tokenField.value = token;
    tokenField.setAttribute('aria-label', 'Token de recuperación');
    const status = document.createElement('p');
    status.className = 'session-lock-status recovery-token-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const copyButton = document.createElement('button');
    copyButton.className = 'session-lock-submit recovery-token-copy';
    copyButton.type = 'button';
    copyButton.textContent = 'Copiar token';
    copyButton.addEventListener('click', async () => {
      try {
        if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
          throw new Error('Este navegador no permite copiar automáticamente. Selecciona y copia el texto.');
        }
        await navigator.clipboard.writeText(token);
        status.classList.add('is-success');
        status.classList.remove('is-error');
        status.textContent = 'Token copiado al portapapeles.';
      } catch (error) {
        status.classList.remove('is-success');
        status.classList.add('is-error');
        status.textContent = `No se pudo copiar el token: ${error.message}`;
        tokenField.focus();
        tokenField.select();
      }
    });
    const downloadButton = document.createElement('button');
    downloadButton.className = 'recovery-token-download';
    downloadButton.type = 'button';
    downloadButton.textContent = 'Descargar .txt';
    downloadButton.addEventListener('click', () => {
      let url = '';
      try {
        url = URL.createObjectURL(new Blob([`${token}\n`], { type: 'text/plain;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'LearnCPNB-token-recuperacion.txt';
        link.hidden = true;
        document.body.append(link);
        link.click();
        link.remove();
        status.classList.add('is-success');
        status.classList.remove('is-error');
        status.textContent = 'Token descargado.';
      } catch (error) {
        status.classList.remove('is-success');
        status.classList.add('is-error');
        status.textContent = `No se pudo descargar el token: ${error.message}`;
      } finally {
        if (url) window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    });
    const continueButton = document.createElement('button');
    continueButton.className = 'recovery-token-continue';
    continueButton.type = 'button';
    continueButton.textContent = 'Listo, continuar';
    continueButton.addEventListener('click', () => dialog.close());
    dialog.addEventListener('cancel', event => event.preventDefault());
    dialog.addEventListener('close', () => {
      dialog.remove();
      onContinue();
    }, { once: true });
    const actions = document.createElement('div');
    actions.className = 'recovery-token-actions';
    actions.append(copyButton, downloadButton);
    card.append(icon, eyebrow, heading, description, tokenLabel, tokenField, actions, status, continueButton);
    dialog.append(card);
    document.body.append(dialog);
    dialog.showModal();
  }

  function createSessionLockDialog() {
    const dialog = document.createElement('dialog');
    dialog.className = 'session-lock-dialog';
    dialog.setAttribute('aria-labelledby', 'sessionLockTitle');

    const card = document.createElement('section');
    card.className = 'session-lock-card loading-content';
    const backButton = document.createElement('button');
    backButton.className = 'session-lock-back';
    backButton.type = 'button';
    backButton.hidden = true;
    backButton.setAttribute('aria-label', 'Regresar al inicio');
    backButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M19 12H5m7 7-7-7 7-7"></path></svg>';
    backButton.addEventListener('click', () => {
      openProfileAfterLogin = false;
      if (sessionLockDialog?.open) sessionLockDialog.close();
    });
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
    const passkeyButton = document.createElement('button');
    passkeyButton.className = 'session-lock-submit session-lock-passkey-button';
    passkeyButton.type = 'button';
    passkeyButton.textContent = 'Ingresar con huella';
    passkeyButton.hidden = true;
    passkeyButton.addEventListener('click', () => {
      void handleSessionUnlockWithPasskey(passkeyButton);
    });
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
      passkeyButton,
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
    sessionRecoveryTokenButton = document.createElement('button');
    sessionRecoveryTokenButton.className = 'session-lock-link';
    sessionRecoveryTokenButton.type = 'button';
    sessionRecoveryTokenButton.textContent = 'Usar mi token de recuperación';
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
    sessionRecoveryTokenLabel = document.createElement('label');
    sessionRecoveryTokenLabel.className = 'session-lock-label';
    sessionRecoveryTokenLabel.htmlFor = 'sessionRecoveryToken';
    sessionRecoveryTokenLabel.textContent = 'Token de recuperación';
    sessionRecoveryTokenInput = document.createElement('input');
    sessionRecoveryTokenInput.id = 'sessionRecoveryToken';
    sessionRecoveryTokenInput.className = 'session-lock-input';
    sessionRecoveryTokenInput.type = 'text';
    sessionRecoveryTokenInput.name = 'recoveryToken';
    sessionRecoveryTokenInput.autocomplete = 'off';
    sessionRecoveryTokenInput.maxLength = 128;
    sessionRecoveryTokenInput.spellcheck = false;
    sessionRecoveryTokenInput.autocapitalize = 'off';
    sessionRecoveryTokenInput.required = false;
    sessionRecoveryTokenLabel.hidden = true;
    sessionRecoveryTokenInput.hidden = true;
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
      sessionRecoveryTokenButton,
      sessionRecoveryEmailLabel,
      sessionRecoveryEmailInput,
      sessionRecoveryTokenLabel,
      sessionRecoveryTokenInput,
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
    sessionRecoveryTokenButton.addEventListener('click', () => {
      if (sessionRecoveryStage === 'token') {
        sessionRecoveryTokenInput.value = '';
        sessionRecoveryStatus.textContent = '';
        const nextStage = sessionRecoveryRequest ? 'code' : 'request';
        setPasswordRecoveryStage(nextStage);
        sessionRecoveryNote.textContent = nextStage === 'code'
          ? 'Ingresa el código que recibiste del administrador para cambiar la contraseña.'
          : 'Escribe tu correo y solicita al administrador un código para cambiar la contraseña.';
        (nextStage === 'code' ? sessionRecoveryCodeInput : sessionRecoveryEmailInput).focus();
        return;
      }
      sessionRecoveryTokenInput.value = '';
      sessionRecoveryStatus.textContent = '';
      setPasswordRecoveryStage('token');
      sessionRecoveryNote.textContent = 'Escribe el correo de tu cuenta y el token que guardaste al crear tu contraseña.';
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
    card.append(backButton, brand, sessionLockHeading, sessionLockDescription, sessionLockLoginForm, sessionRecoveryForm);
    dialog.appendChild(card);
    document.body.appendChild(dialog);
    updateSessionPasskeyButton(passkeyButton);
    return dialog;
  }

  function base64UrlEncode(value) {
    const bytes = value instanceof ArrayBuffer ? new Uint8Array(value) : new Uint8Array(value);
    let binary = '';
    bytes.forEach(byte => {
      binary += String.fromCharCode(byte);
    });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function base64UrlDecode(value) {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes.buffer;
  }

  function readPasskey() {
    try {
      const value = JSON.parse(localStorage.getItem(passkeyStorageKey));
      return value && typeof value.credentialId === 'string' && typeof value.email === 'string'
        ? value
        : null;
    } catch (error) {
      console.error('No se pudo leer la configuración biométrica.', error);
      return null;
    }
  }

  function hasSessionPasskey(profile) {
    const passkey = readPasskey();
    return Boolean(profile && passkey && passkey.email === profile.email);
  }

  function hasSessionUnlockMethod(profile) {
    return Boolean(profile && (profile.credential || hasSessionPasskey(profile)));
  }

  function isPasskeyAvailable() {
    return window.isSecureContext &&
      window.PublicKeyCredential &&
      typeof navigator.credentials?.create === 'function' &&
      typeof navigator.credentials?.get === 'function';
  }

  function updateSessionPasskeyButton(button) {
    if (!button) return;
    const profile = readProfile();
    const passkey = readPasskey();
    button.hidden = !isPasskeyAvailable() ||
      !profile ||
      !passkey ||
      passkey.email !== profile.email;
  }

  async function configurePasskey() {
    if (!isPasskeyAvailable()) {
      throw new Error('La huella no está disponible en este navegador. Usa HTTPS y un navegador compatible.');
    }
    const profile = readProfile();
    if (!profile) throw new Error('Primero crea tu cuenta para configurar la huella.');

    const userId = new TextEncoder().encode(profile.email);
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const credential = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'LearnPNB', id: window.location.hostname },
        user: {
          id: userId,
          name: profile.email,
          displayName: profile.username || `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || profile.email
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 }
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          residentKey: 'preferred',
          requireResidentKey: false,
          userVerification: 'required'
        },
        timeout: 60000,
        attestation: 'none'
      }
    });
    if (!credential) throw new Error('No se pudo configurar la huella.');

    localStorage.setItem(passkeyStorageKey, JSON.stringify({
      email: profile.email,
      credentialId: base64UrlEncode(credential.rawId),
      createdAt: Date.now()
    }));
  }

  function showMandatorySecuritySetup() {
    if (sessionLockDialog?.open) sessionLockDialog.close();
    const dialog = document.createElement('dialog');
    dialog.className = 'session-lock-dialog';
    dialog.setAttribute('aria-labelledby', 'securitySetupHeading');
    dialog.addEventListener('cancel', event => event.preventDefault());

    const card = document.createElement('section');
    card.className = 'session-lock-card loading-content';
    const heading = document.createElement('h1');
    heading.className = 'session-lock-heading';
    heading.id = 'securitySetupHeading';
    heading.textContent = 'Protege tu cuenta';
    const description = document.createElement('p');
    description.className = 'session-lock-copy loading-message';
    description.textContent = 'Antes de entrar a LearnPNB, configura una contraseña o la huella de este dispositivo.';
    const form = document.createElement('form');
    form.className = 'session-lock-form';
    const passwordLabel = document.createElement('label');
    passwordLabel.className = 'session-lock-label';
    passwordLabel.textContent = 'Contraseña (mínimo 8 caracteres)';
    const passwordInput = document.createElement('input');
    passwordInput.className = 'session-lock-input';
    passwordInput.type = 'password';
    passwordInput.autocomplete = 'new-password';
    passwordInput.minLength = 8;
    passwordInput.maxLength = 128;
    passwordInput.required = true;
    passwordLabel.appendChild(passwordInput);
    const confirmLabel = document.createElement('label');
    confirmLabel.className = 'session-lock-label';
    confirmLabel.textContent = 'Confirma la contraseña';
    const confirmInput = document.createElement('input');
    confirmInput.className = 'session-lock-input';
    confirmInput.type = 'password';
    confirmInput.autocomplete = 'new-password';
    confirmInput.minLength = 8;
    confirmInput.maxLength = 128;
    confirmInput.required = true;
    confirmLabel.appendChild(confirmInput);
    const status = document.createElement('p');
    status.className = 'session-lock-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const passwordButton = document.createElement('button');
    passwordButton.className = 'session-lock-submit';
    passwordButton.type = 'submit';
    passwordButton.textContent = 'Guardar contraseña';
    form.append(passwordLabel, confirmLabel, status, passwordButton);
    form.addEventListener('submit', event => {
      event.preventDefault();
      void (async () => {
        passwordButton.disabled = true;
        try {
          const profile = readProfile();
          if (!profile) throw new Error('No se encontró el perfil de esta cuenta.');
          if (passwordInput.value.length < 8 || passwordInput.value.length > 128) {
            throw new Error('La contraseña debe tener entre 8 y 128 caracteres.');
          }
          if (passwordInput.value !== confirmInput.value) {
            throw new Error('Las contraseñas no coinciden.');
          }
          const token = createRecoveryToken(passwordInput.value.length);
          const protectedProfile = validateProfile({
            ...profile,
            credential: await createPasswordCredential(passwordInput.value),
            recoveryTokenCredential: await createRecoveryTokenCredential(token)
          });
          localStorage.setItem(profileStorageKey, JSON.stringify(protectedProfile));
          try {
            recordProfileHistoryEvent('password_changed');
          } catch (error) {
            console.error('La contraseña quedó guardada, pero no se pudo registrar el cambio en el historial.', error);
          }
          void syncStoredBackupFromLocalData();
          dialog.close();
          showRecoveryToken(token, () => {
            lockSession();
            showSessionLock(sessionLockMessage);
          });
        } catch (error) {
          status.textContent = `No se pudo proteger la cuenta: ${error.message}`;
        } finally {
          passwordButton.disabled = false;
        }
      })();
    });

    if (isPasskeyAvailable()) {
      const passkeyButton = document.createElement('button');
      passkeyButton.className = 'session-lock-submit session-lock-passkey-button';
      passkeyButton.type = 'button';
      passkeyButton.textContent = 'Configurar huella';
      passkeyButton.addEventListener('click', () => {
        passkeyButton.disabled = true;
        void configurePasskey()
          .then(() => {
            dialog.close();
            lockSession();
            showSessionLock(sessionLockMessage);
          })
          .catch(error => {
            status.textContent = error.name === 'NotAllowedError'
              ? 'La configuración biométrica fue cancelada.'
              : `No se pudo configurar la huella: ${error.message}`;
          })
          .finally(() => {
            passkeyButton.disabled = false;
          });
      });
      form.appendChild(passkeyButton);
    }

    card.append(heading, description, form);
    dialog.appendChild(card);
    document.body.appendChild(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.showModal();
    passwordInput.focus();
  }

  async function handleSessionUnlockWithPasskey(submit) {
    if (!sessionLocked) return;
    submit.disabled = true;
    sessionLockStatus.classList.remove('is-success');
    sessionLockStatus.textContent = 'Esperando verificación biométrica...';
    try {
      if (!isPasskeyAvailable()) throw new Error('La huella no está disponible en este navegador.');
      const profile = readProfile();
      const passkey = readPasskey();
      if (!profile || !passkey) throw new Error('Primero configura el acceso con huella desde tu perfil.');
      if (passkey.email !== profile.email) throw new Error('La huella configurada pertenece a otra cuenta.');

      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          rpId: window.location.hostname,
          allowCredentials: [{
            type: 'public-key',
            id: base64UrlDecode(passkey.credentialId),
            transports: ['internal']
          }],
          timeout: 60000,
          userVerification: 'required'
        }
      });
      if (!assertion) throw new Error('No se pudo verificar la huella.');

      sessionLockStatus.textContent = 'Huella verificada.';
      sessionLockStatus.classList.add('is-success');
      sessionRecoveryRequest = null;
      try {
        localStorage.removeItem(passwordRecoveryStorageKey);
      } catch (error) {
        console.error('No se pudo limpiar el estado de recuperación.', error);
      }
      startAuthenticatedSession();
      void retryPendingRegistrationEmail();
      if (openProfileAfterLogin) {
        openProfileAfterLogin = false;
        populateForm();
        navigateProfile('open');
      }
    } catch (error) {
      console.error(error);
      sessionLockStatus.textContent = error.name === 'NotAllowedError'
        ? 'La verificación biométrica fue cancelada.'
        : `No se pudo verificar la huella: ${error.message}`;
    } finally {
      submit.disabled = false;
    }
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
        if (openProfileAfterLogin) {
          openProfileAfterLogin = false;
          populateForm();
          navigateProfile('open');
        }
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
          comment_name: [profile.firstName, profile.lastName].filter(Boolean).join(' ') || profile.email,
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

      if (sessionRecoveryStage === 'token') {
        const email = sessionRecoveryEmailInput.value.trim().toLowerCase();
        const token = sessionRecoveryTokenInput.value.trim();
        const profile = readProfile();
        if (!profile || email !== profile.email) {
          sessionRecoveryStatus.textContent = 'El correo no coincide con el que usaste al registrarte.';
          sessionRecoveryEmailInput.focus();
          return;
        }
        if (!profile.recoveryTokenCredential) {
          sessionRecoveryStatus.textContent = 'Esta cuenta no tiene un token guardado. Vuelve y solicita ayuda al administrador.';
          return;
        }
        sessionRecoveryStatus.textContent = 'Validando el token...';
        if (!await verifyRecoveryToken(token, profile)) {
          sessionRecoveryStatus.textContent = 'El token no es válido. Revísalo o solicita ayuda al administrador.';
          sessionRecoveryTokenInput.value = '';
          sessionRecoveryTokenInput.focus();
          return;
        }
        sessionRecoveryRequest = { email, requestedAt: Date.now() };
        setPasswordRecoveryStage('password');
        sessionRecoveryStatus.classList.add('is-success');
        sessionRecoveryStatus.textContent = 'Token aceptado. Elige una contraseña nueva.';
        sessionRecoveryPasswordInput.focus();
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
    const enteringToken = stage === 'token';
    const enteringPassword = stage === 'password';
    sessionRecoveryEmailLabel.hidden = !(requesting || enteringToken);
    sessionRecoveryEmailInput.hidden = !(requesting || enteringToken);
    sessionRecoveryTokenButton.hidden = !(requesting || enteringToken || enteringCode);
    sessionRecoveryTokenButton.textContent = enteringToken
      ? 'Solicitar ayuda al administrador'
      : 'Usar mi token de recuperación';
    sessionRecoveryTokenLabel.hidden = !enteringToken;
    sessionRecoveryTokenInput.hidden = !enteringToken;
    sessionRecoveryTokenInput.required = enteringToken;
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
      : enteringToken
        ? 'Validar token'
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
    const newRecoveryToken = createRecoveryToken(password.length);
    const updatedProfile = validateProfile({
      ...profile,
      credential: await createPasswordCredential(password),
      recoveryTokenCredential: await createRecoveryTokenCredential(newRecoveryToken)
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
    sessionRecoveryTokenInput.value = '';
    sessionRecoveryPasswordInput.value = '';
    sessionRecoveryPasswordConfirmInput.value = '';
    sessionRecoveryNote.textContent = 'La solicitud se enviará al administrador. Cuando recibas el código por correo, ingrésalo en este campo.';
    showRecoveryToken(newRecoveryToken, () => sessionLockPasswordInput.focus());
  }

  function showSessionLock(message = '', allowRegistration = false) {
    if (!sessionLockDialog) sessionLockDialog = createSessionLockDialog();
    sessionLockLoginForm.hidden = false;
    sessionRecoveryForm.hidden = true;
    const hasPasskey = hasSessionPasskey(readProfile());
    sessionLockDescription.textContent = allowRegistration
      ? 'Inicia sesión con tu correo y contraseña. Si aún no tienes una cuenta, puedes registrarte.'
      : hasPasskey
        ? 'Tu sesión está bloqueada. Ingresa con tu contraseña o con la huella configurada.'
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
    let profile;
    try {
      profile = readProfile();
    } catch (error) {
      console.error('No se pudo comprobar la protección de la sesión.', error);
    }
    if (profile && !hasSessionUnlockMethod(profile)) {
      sessionLocked = true;
      sessionLockMessage = 'Configura una contraseña o huella para proteger tu cuenta.';
      sessionStorage.removeItem(sessionUnlockedStorageKey);
      sessionStorage.removeItem(sessionLastActivityStorageKey);
      showMandatorySecuritySetup();
      return;
    }
    sessionLocked = true;
    sessionLockMessage = 'Tu sesión está bloqueada. Ingresa tu correo y contraseña o usa la huella configurada.';
    sessionStorage.removeItem(sessionUnlockedStorageKey);
    sessionStorage.removeItem(sessionLastActivityStorageKey);
    showSessionLock(sessionLockMessage);
  }

  function scheduleSessionLock() {
    if (sessionIdleTimer !== null) window.clearTimeout(sessionIdleTimer);
    if (sessionLocked) return;
    let profile;
    try {
      profile = readProfile();
    } catch (error) {
      console.error('No se pudo comprobar la protección de la sesión.', error);
      return;
    }
    if (!profile || !hasSessionUnlockMethod(profile)) return;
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
    sessionLockMessage = '';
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
    let registrationDraft = false;
    try {
      migrateLegacyPasswordProfile();
      profile = readProfile();
      try {
        approval = readRegistrationApproval();
        registrationDraft = readRegistrationDraft();
      } catch (error) {
        if (profile) throw error;
        console.error('Se descartó un estado de registro incompleto sin perfil local.', error);
        localStorage.removeItem(registrationApprovalStorageKey);
        localStorage.removeItem(registrationDraftStorageKey);
        localStorage.removeItem(registrationEmailPendingStorageKey);
        registrationStateWarning = 'Había una solicitud anterior incompleta y se reinició el registro. Vuelve a ingresar tu correo.';
      }
      if ((approval || registrationDraft) && !profile) {
        localStorage.removeItem(registrationApprovalStorageKey);
        localStorage.removeItem(registrationDraftStorageKey);
        localStorage.removeItem(registrationEmailPendingStorageKey);
        approval = null;
        registrationDraft = false;
        registrationStateWarning = 'No se encontró el perfil de una solicitud anterior. Puedes iniciar un registro nuevo.';
      }
    } catch (error) {
      console.error(error);
      installSessionActivityTracking();
      sessionLocked = true;
      sessionLockMessage = `No se pudo cargar el estado de la cuenta: ${error.message}`;
      return;
    }
    if (approval || registrationDraft) {
      installSessionActivityTracking();
      sessionStorage.removeItem(sessionUnlockedStorageKey);
      sessionStorage.removeItem(sessionLastActivityStorageKey);
      sessionLocked = hasProfileUi;
      if (!hasProfileUi) {
        if (approval) {
          if (approval.denied) {
            const appUrl = new URL('index.html', document.baseURI);
            window.location.replace(appUrl.href);
            return;
          }
          registrationApprovalPollTimer = window.setInterval(
            () => void pollRegistrationApproval(approval),
            registrationApprovalPollInterval
          );
          void pollRegistrationApproval(approval);
        }
        return;
      }
      if (approval) {
        showRegistrationApproval(approval);
      } else {
        populateForm();
        showRegistrationDetailsStep();
      }
      return;
    }
    if (!profile) {
      sessionLocked = false;
      installSessionActivityTracking();
      return;
    }
    installSessionActivityTracking();
    if (!hasSessionUnlockMethod(profile)) {
      sessionLocked = false;
      return;
    }
    const isUnlocked = sessionStorage.getItem(sessionUnlockedStorageKey) === 'true';
    const lastActivityAt = Number(sessionStorage.getItem(sessionLastActivityStorageKey));
    const elapsed = Date.now() - lastActivityAt;
    if (!isUnlocked || !Number.isFinite(lastActivityAt) || elapsed < 0 || elapsed >= sessionIdleTimeout) {
      sessionLocked = true;
      sessionLockMessage = 'Tu sesión está bloqueada. Ingresa tu correo y contraseña para continuar.';
      sessionStorage.removeItem(sessionUnlockedStorageKey);
      sessionStorage.removeItem(sessionLastActivityStorageKey);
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

  function getAppTheme() {
    const stored = localStorage.getItem(themeStorageKey);
    return themes.has(stored) ? stored : 'blue';
  }

  function getFontFamily() {
    const stored = localStorage.getItem(fontFamilyStorageKey);
    return fontFamilies.has(stored) ? stored : 'arial';
  }

  function setRegistrationStep(step, hasProfile = false) {
    const isRegistration = !hasProfile;
    profileView.classList.toggle('is-registration', isRegistration);
    elements.personalFields.hidden = hasProfile;
    elements.personalFields.querySelectorAll('input, select').forEach(field => {
      field.disabled = hasProfile;
    });
    elements.securityDialog.querySelectorAll('input, button').forEach(field => {
      field.disabled = true;
      if (field.matches('input')) field.required = false;
    });
    elements.submitButton.hidden = false;
    elements.cancelButton.hidden = isRegistration;
    elements.securityButton.hidden = !hasProfile;
    elements.passkeyButton.hidden = !hasProfile;
    elements.detailsTitle.textContent = isRegistration ? 'Correo electrónico' : 'Datos de la cuenta';
    elements.readonlyDetails.hidden = !hasProfile;
    elements.currentRank.hidden = !hasProfile;
    elements.progressSection.hidden = isRegistration;
    elements.preferencesSection.hidden = isRegistration;
  }

  function showRegistrationDetailsStep() {
    registrationDetailsActive = true;
    profileView.classList.add('is-registration', 'is-registration-details');
    elements.detailsSection.hidden = false;
    elements.approvalSection.hidden = true;
    elements.personalFields.hidden = true;
    elements.readonlyDetails.hidden = false;
    [elements.registrationFirstName, elements.registrationLastName].forEach(field => {
      field.disabled = false;
      field.readOnly = false;
      field.required = true;
    });
    elements.username.disabled = false;
    elements.username.readOnly = false;
    elements.username.required = true;
    elements.registrationNote.textContent = 'Escribe tu nombre y apellidos, sube una foto y elige un nombre de usuario para enviar la solicitud.';
    elements.securityButton.hidden = true;
    elements.passkeyButton.hidden = true;
    elements.currentRank.hidden = true;
    elements.progressSection.hidden = true;
    elements.preferencesSection.hidden = true;
    elements.actions.hidden = false;
    elements.cancelButton.hidden = false;
    elements.cancelButton.textContent = 'Atrás';
    elements.submitButton.hidden = false;
    elements.submitButton.disabled = false;
    elements.submitButton.textContent = 'Enviar para verificación';
    elements.detailsTitle.textContent = 'Completa tu perfil';
    elements.title.textContent = 'Completa tu perfil';
    elements.accountSummary.textContent = 'Añade tu nombre, apellidos, nombre de usuario y foto para enviar la solicitud.';
    elements.status.textContent = '';
    navigateProfile('open');
  }

  function setSecuritySetupMode(isActive, hasProfile = true, passwordProtected = false) {
    securitySetupActive = isActive;
    if (isActive && !elements.securityDialog.open) elements.securityDialog.showModal();
    if (!isActive && elements.securityDialog.open) elements.securityDialog.close();
    if (isActive) elements.securityStatus.textContent = '';
    elements.readonlyDetails.hidden = !hasProfile;
    elements.securityButton.hidden = !hasProfile || isActive || passwordProtected;
    elements.passkeyButton.hidden = !hasProfile || isActive;
    elements.securityDialog.querySelectorAll('input, button').forEach(field => {
      field.disabled = !isActive;
    });
    const requiredFields = [
      elements.firstName,
      elements.lastName,
      elements.password,
      elements.passwordConfirm
    ];
    requiredFields.forEach(field => {
      field.disabled = !isActive;
      field.required = isActive;
    });
    [elements.registrationFirstName, elements.registrationLastName].forEach(field => {
      field.disabled = !registrationDetailsActive;
      field.readOnly = !registrationDetailsActive;
      field.required = registrationDetailsActive;
    });
    if (!isActive) {
      elements.password.value = '';
      elements.passwordConfirm.value = '';
    }
  }

  function applyPreferences(invertColors, fontSize, theme = getAppTheme(), fontFamily = getFontFamily(), persist = true) {
    if (!themes.has(theme)) throw new Error('El tema seleccionado no es válido.');
    if (!fontFamilies.has(fontFamily)) throw new Error('El tipo de letra seleccionado no es válido.');
    if (persist) {
      localStorage.setItem(invertColorsStorageKey, String(invertColors));
      localStorage.setItem(fontSizeStorageKey, String(fontSize));
      localStorage.setItem(themeStorageKey, theme);
      localStorage.setItem(fontFamilyStorageKey, fontFamily);
    }
    document.documentElement.classList.toggle('color-inverted', invertColors);
    document.documentElement.style.setProperty('--app-font-size', `${fontSize}px`);
    document.documentElement.dataset.appTheme = theme;
    document.documentElement.dataset.appFont = fontFamily;

    const settingsInvertColors = document.getElementById('invertColorsSetting');
    const settingsFontSize = document.getElementById('fontSizeSetting');
    const settingsFontSizeValue = document.getElementById('fontSizeValue');
    const settingsTheme = document.getElementById('appThemeSetting');
    const settingsFontFamily = document.getElementById('fontFamilySetting');
    if (settingsInvertColors) settingsInvertColors.checked = invertColors;
    if (settingsFontSize) settingsFontSize.value = String(fontSize);
    if (settingsFontSizeValue) settingsFontSizeValue.value = `${fontSize} px`;
    if (settingsTheme) settingsTheme.value = theme;
    if (settingsFontFamily) settingsFontFamily.value = fontFamily;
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
        `Nombre: ${[profile.firstName, profile.lastName].filter(Boolean).join(' ') || 'No indicado'}`,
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
          comment_name: [profile.firstName, profile.lastName].filter(Boolean).join(' ') || profile.email,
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
    registrationDetailsActive = false;
    profileView.classList.remove('is-registration');
    profileView.classList.remove('is-registration-details');
    elements.detailsSection.hidden = false;
    elements.approvalSection.hidden = true;
    elements.approvalCountdown.parentElement.hidden = false;
    elements.approvalContinueButton.hidden = true;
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
    elements.registrationFirstName.value = profile ? profile.firstName : '';
    elements.registrationLastName.value = profile ? profile.lastName : '';
    elements.email.value = profile ? profile.email : '';
    elements.username.value = profile ? profile.username : '';
    elements.username.readOnly = Boolean(profile && profile.username);
    elements.username.required = false;
    elements.readonlyEmail.textContent = profile ? profile.email : '';
    elements.title.textContent = profile
      ? profile.username || [profile.firstName, profile.lastName].filter(Boolean).join(' ') || profile.email
      : 'Crear cuenta';
    elements.accountSummary.textContent = profile
      ? [profile.username, profile.email].filter(Boolean).join(' · ')
      : 'Registra tu correo para recibir novedades.';
    elements.registrationNote.textContent = profile && profile.username
      ? 'El nombre de usuario queda fijo después de guardarlo y ya no se puede editar.'
      : 'Puedes añadir una foto y un nombre de usuario. El nombre de usuario también se compartirá con administración por correo.';
    setRegistrationStep(profile ? 0 : 1, Boolean(profile));
    setSecuritySetupMode(false, Boolean(profile), Boolean(profile && profile.credential));
    elements.submitButton.textContent = profile ? 'Guardar perfil' : 'Crear cuenta';
    elements.cancelButton.textContent = 'Volver';
    pendingAvatarDataUrl = profile ? profile.avatarDataUrl : '';
    showAvatar(pendingAvatarDataUrl);
    elements.invertColors.checked = localStorage.getItem(invertColorsStorageKey) === 'true';
    elements.theme.value = getAppTheme();
    elements.fontFamily.value = getFontFamily();
    elements.fontSize.value = String(getFontSize());
    elements.fontSizeValue.value = `${elements.fontSize.value} px`;
    updateProgress();
    if (registrationStateWarning) {
      const warning = registrationStateWarning;
      registrationStateWarning = '';
      setStatus(warning, 'error');
    }
  }

  function collectBackupData(profile = readProfile(), preferences = null) {
    if (!profile) throw new Error('Primero debes crear una cuenta local.');
    profile = validateProfile(profile);
    const fontSize = preferences ? preferences.fontSize : getFontSize();
    const theme = preferences ? preferences.theme : getAppTheme();
    const fontFamily = preferences ? preferences.fontFamily : getFontFamily();
    if (!Number.isInteger(fontSize) || fontSize < 14 || fontSize > 22) {
      throw new Error('El tamaño de texto seleccionado no es válido.');
    }
    if (!themes.has(theme) || !fontFamilies.has(fontFamily)) {
      throw new Error('Las preferencias de tema o tipografía no son válidas.');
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
        theme,
        fontFamily,
        invertColors: preferences
          ? preferences.invertColors
          : localStorage.getItem(invertColorsStorageKey) === 'true'
      }
    };
  }

  function saveLocally() {
    const existingProfile = readProfile();
    if (!existingProfile) throw new Error('Primero debes crear una cuenta local.');
    const username = elements.username.value.trim();
    if (existingProfile.username && username !== existingProfile.username) {
      throw new Error('El nombre de usuario ya no se puede cambiar después de guardarlo.');
    }
    const profile = validateProfile({
      ...existingProfile,
      username,
      avatarDataUrl: pendingAvatarDataUrl
    });
    const preferences = {
      fontSize: Number(elements.fontSize.value),
      theme: elements.theme.value,
      fontFamily: elements.fontFamily.value,
      invertColors: elements.invertColors.checked
    };
    const backup = collectBackupData(profile, preferences);
    localStorage.setItem(profileStorageKey, JSON.stringify(profile));
    elements.username.readOnly = Boolean(profile.username);
    applyPreferences(preferences.invertColors, preferences.fontSize, preferences.theme, preferences.fontFamily);
    localStorage.setItem(backupStorageKey, JSON.stringify(backup));
    return backup;
  }

  function createRegistrationEmailParams(profile, isNewRegistration = false) {
    const displayName = profile.username || [profile.firstName, profile.lastName].filter(Boolean).join(' ') || profile.email;
    const isProfileUpdate = !isNewRegistration && Boolean(profile.username);
    return {
      article_title: isProfileUpdate ? 'Actualización de perfil LearnPNB' : 'Nuevo registro de usuario LearnPNB',
      article_url: new URL('index.html', document.baseURI).href,
      comment_name: displayName,
      comment_text: [
        isProfileUpdate ? 'Actualización de perfil de usuario en LearnPNB' : 'Nuevo registro de usuario en LearnPNB',
        `Nombre: ${profile.firstName || 'No indicado'}`,
        `Apellidos: ${profile.lastName || 'No indicados'}`,
        `Nombre de usuario: ${profile.username || 'No indicado'}`,
        `Correo: ${profile.email}`,
        `Fecha de registro: ${new Date().toLocaleString('es-VE')}`,
        'La foto de perfil permanece guardada únicamente en el dispositivo.'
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
      !Number.isFinite(approval.submittedAt) ||
      !Number.isFinite(approval.expiresAt) ||
      approval.expiresAt <= approval.submittedAt ||
      (approval.denied !== undefined && typeof approval.denied !== 'boolean') ||
      (approval.denialReason !== undefined && !['admin', 'expired'].includes(approval.denialReason))
    ) {
      throw new Error('El estado de verificación de la cuenta no tiene un formato válido.');
    }

    return {
      email: approval.email.trim().toLowerCase(),
      submittedAt: approval.submittedAt,
      expiresAt: approval.expiresAt,
      denied: approval.denied === true,
      denialReason: approval.denialReason || ''
    };
  }

  function readRegistrationDraft() {
    const saved = localStorage.getItem(registrationDraftStorageKey);
    if (saved === null) return false;
    if (saved === 'details') return true;
    throw new Error('El estado del registro pendiente no es válido.');
  }

  function resumeRegistrationFlow() {
    const approval = readRegistrationApproval();
    if (approval) {
      if (!readProfile()) throw new Error('No se encontró el perfil asociado a la solicitud de registro.');
      showRegistrationApproval(approval);
      return true;
    }
    if (readRegistrationDraft()) {
      if (!readProfile()) throw new Error('No se encontró el perfil que falta completar.');
      populateForm();
      showRegistrationDetailsStep();
      return true;
    }
    return false;
  }

  function migrateLegacyPasswordProfile() {
    if (localStorage.getItem(optionalPasswordMigrationStorageKey) === 'true') return;
    const savedProfile = localStorage.getItem(profileStorageKey);
    if (!savedProfile) return;

    let profile;
    try {
      profile = JSON.parse(savedProfile);
    } catch (error) {
      throw new Error('No se pudo migrar el perfil guardado.', { cause: error });
    }
    if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
      throw new Error('El perfil guardado no tiene un formato válido.');
    }
    if (profile.credential) {
      delete profile.credential;
      const migratedProfile = validateProfile(profile);
      localStorage.setItem(profileStorageKey, JSON.stringify(migratedProfile));

      const savedBackup = localStorage.getItem(backupStorageKey);
      if (savedBackup) {
        try {
          const backup = JSON.parse(savedBackup);
          if (backup && backup.profile && typeof backup.profile === 'object') {
            delete backup.profile.credential;
            backup.profile = validateProfile(backup.profile);
            localStorage.setItem(backupStorageKey, JSON.stringify(backup));
          }
        } catch (error) {
          console.error('No se pudo quitar la contraseña heredada de la copia local.', error);
        }
      }
    }
    localStorage.setItem(optionalPasswordMigrationStorageKey, 'true');
  }

  async function showAppAnnouncements() {
    const dialog = document.getElementById('appAnnouncementDialog');
    const title = document.getElementById('appAnnouncementTitle');
    const body = document.getElementById('appAnnouncementBody');
    if (!dialog || !title || !body || typeof dialog.showModal !== 'function') return;

    try {
      if (readRegistrationDraft() || localStorage.getItem(registrationApprovalStorageKey)) return;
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

  async function getRegistrationApprovalStatus(email) {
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
    const findMatch = records => {
      for (const user of records) {
        if (!user || typeof user.email !== 'string') {
          throw new Error('La lista de registros contiene una entrada con formato inválido.');
        }

        const registeredEmail = user.email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registeredEmail)) {
          throw new Error('La lista de registros contiene un correo inválido.');
        }
        if (registeredEmail === normalizedEmail) return true;
      }

      return false;
    };

    if (findMatch(registry.denied || [])) return 'denied';
    return findMatch(registry.users) ? 'approved' : 'pending';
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

  function showRegistrationApproval(approval, retryNotification = true) {
    registrationDeniedActive = approval.denied;
    populateForm();
    profileView.classList.add('is-registration');
    profileView.classList.remove('is-registration-details');
    elements.detailsSection.hidden = true;
    elements.approvalSection.hidden = false;
    elements.approvalMessage.textContent = approval.denied
      ? approval.denialReason === 'expired'
        ? 'El plazo de verificación venció sin aprobación. El acceso está bloqueado; administración aún puede aprobar tu solicitud.'
        : 'Tu solicitud fue rechazada por administración. El acceso está bloqueado.'
      : 'Tu registro está pendiente de verificación. Espera hasta 24 horas; al aprobarse, podrás entrar automáticamente.';
    elements.approvalCountdown.parentElement.hidden = approval.denied;
    elements.approvalContinueButton.hidden = approval.denied;
    elements.progressSection.hidden = true;
    elements.preferencesSection.hidden = true;
    elements.actions.hidden = true;
    elements.title.textContent = approval.denied ? 'Solicitud no aprobada' : 'Verificación de cuenta';
    elements.accountSummary.textContent = approval.denied
      ? approval.email
      : 'Solicitud pendiente de revisión.';
    navigateProfile('open');

    clearRegistrationApprovalTimers();
    if (!approval.denied) {
      updateRegistrationApprovalCountdown(approval);
      registrationApprovalCountdownTimer = window.setInterval(
        () => updateRegistrationApprovalCountdown(approval),
        1000
      );
    }
    registrationApprovalPollTimer = window.setInterval(
      () => void pollRegistrationApproval(approval),
      registrationApprovalPollInterval
    );
    void pollRegistrationApproval(approval);
    if (retryNotification) void retryPendingRegistrationEmail();
  }

  async function pollRegistrationApproval(approval) {
    if (registrationApprovalCheckInProgress) return;
    registrationApprovalCheckInProgress = true;
    try {
      const status = await getRegistrationApprovalStatus(approval.email);
      if (status === 'approved') {
        completeRegistrationApproval();
        return;
      }
      if (status === 'denied') {
        rejectRegistrationApproval(approval, false);
        return;
      }
      if (registrationDeniedActive || approval.denied) return;
      if (Date.now() >= approval.expiresAt) {
        rejectRegistrationApproval(approval, true);
        return;
      }
      if (hasProfileUi) {
        elements.approvalMessage.textContent =
          'Tu registro está pendiente de verificación. Espera hasta 24 horas; al aprobarse, podrás entrar automáticamente.';
      }
    } catch (error) {
      console.error('No se pudo consultar la aprobación del registro.', error);
      if (Date.now() >= approval.expiresAt) {
        rejectRegistrationApproval(approval, true);
        return;
      }
      if (hasProfileUi && !registrationDeniedActive) {
        elements.approvalMessage.textContent =
          `No se pudo consultar la lista de verificación. Se volverá a intentar automáticamente: ${error.message}`;
      }
    } finally {
      registrationApprovalCheckInProgress = false;
    }
  }

  function completeRegistrationApproval() {
    localStorage.removeItem(registrationApprovalStorageKey);
    localStorage.removeItem(registrationDraftStorageKey);
    clearRegistrationApprovalTimers();
    registrationDeniedActive = false;
    try {
      recordProfileHistoryEvent('account_created');
    } catch (error) {
      console.error('No se pudo registrar la aprobación de la cuenta.', error);
    }
    sessionLocked = true;
    sessionLockMessage = 'Configura una contraseña o huella para proteger tu cuenta.';
    sessionStorage.removeItem(sessionUnlockedStorageKey);
    sessionStorage.removeItem(sessionLastActivityStorageKey);
    if (hasProfileUi) {
      elements.approvalSection.hidden = true;
      elements.approvalContinueButton.hidden = true;
      elements.approvalCountdown.parentElement.hidden = false;
      elements.detailsSection.hidden = false;
      elements.actions.hidden = false;
      profileView.classList.remove('is-registration');
      populateForm();
      navigateProfile('close');
    } else {
      updateHeaderAvatarFromProfile();
    }
    showMandatorySecuritySetup();
    void syncStoredBackupFromLocalData();
  }

  function rejectRegistrationApproval(approval, expired) {
    if (registrationDeniedActive) return;
    approval = {
      ...approval,
      denied: true,
      denialReason: expired ? 'expired' : 'admin'
    };
    try {
      localStorage.setItem(registrationApprovalStorageKey, JSON.stringify(approval));
    } catch (error) {
      console.error('No se pudo guardar el bloqueo de la solicitud denegada.', error);
    }
    registrationDeniedActive = true;
    if (registrationApprovalCountdownTimer !== null) {
      window.clearInterval(registrationApprovalCountdownTimer);
      registrationApprovalCountdownTimer = null;
    }
    sessionLocked = true;
    sessionStorage.removeItem(sessionUnlockedStorageKey);
    sessionStorage.removeItem(sessionLastActivityStorageKey);
    if (!hasProfileUi) {
      const appUrl = new URL('index.html', document.baseURI);
      window.location.replace(appUrl.href);
      return;
    }
    populateForm();
    profileView.classList.add('is-registration');
    profileView.classList.remove('is-registration-details');
    elements.detailsSection.hidden = true;
    elements.approvalSection.hidden = false;
    elements.approvalMessage.textContent = expired
      ? 'El plazo de verificación venció sin aprobación. El acceso está bloqueado; administración aún puede aprobar tu solicitud.'
      : 'Tu solicitud fue rechazada por administración. El acceso está bloqueado.';
    elements.approvalCountdown.parentElement.hidden = true;
    elements.approvalContinueButton.hidden = true;
    elements.progressSection.hidden = true;
    elements.preferencesSection.hidden = true;
    elements.actions.hidden = true;
    elements.title.textContent = 'Solicitud no aprobada';
    elements.accountSummary.textContent = approval.email;
    navigateProfile('open');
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
      if (sent) setStatus('El aviso de verificación se envió correctamente por correo.', 'success');
    } catch (error) {
      console.error('La solicitud está guardada, pero el aviso de verificación no se pudo enviar.', error);
      setStatus(`La solicitud está guardada; el aviso de verificación sigue pendiente: ${error.message}`, 'error');
    }
  }

  async function registerLocalAccount() {
    elements.submitButton.disabled = true;
    try {
      if (readProfile()) throw new Error('Ya existe una cuenta local en este dispositivo.');
      const email = elements.email.value.trim().toLowerCase();
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Escribe un correo electrónico válido.');
      }
      const profile = validateProfile({
        firstName: '',
        lastName: '',
        email,
        avatarDataUrl: ''
      });
      try {
        localStorage.setItem(optionalPasswordMigrationStorageKey, 'true');
        localStorage.setItem(profileStorageKey, JSON.stringify(profile));
        localStorage.setItem(registrationDraftStorageKey, 'details');
      } catch (error) {
        localStorage.removeItem(profileStorageKey);
        localStorage.removeItem(registrationDraftStorageKey);
        throw error;
      }

      sessionLocked = true;
      sessionStorage.removeItem(sessionUnlockedStorageKey);
      sessionStorage.removeItem(sessionLastActivityStorageKey);
      populateForm();
      showRegistrationDetailsStep();
      setStatus('Correo guardado. Añade tu nombre, apellidos, nombre de usuario y foto para enviar la solicitud.', 'success');
    } catch (error) {
      setStatus(`No se pudo guardar el correo: ${error.message}`, 'error');
    } finally {
      elements.submitButton.disabled = false;
    }
  }

  async function submitRegistrationDetails() {
    elements.submitButton.disabled = true;
    try {
      if (!readRegistrationDraft()) {
        throw new Error('No hay un registro pendiente para completar.');
      }
      const profile = readProfile();
      if (!profile) throw new Error('No se encontró el correo del registro.');
      const firstName = elements.registrationFirstName.value.trim();
      const lastName = elements.registrationLastName.value.trim();
      const username = elements.username.value.trim();
      if (!firstName || firstName.length > 40 || !lastName || lastName.length > 40) {
        throw new Error('Escribe tu nombre y apellidos (hasta 40 caracteres cada uno).');
      }
      if (!username || username.length > 30) {
        throw new Error('Escribe un nombre de usuario de hasta 30 caracteres.');
      }
      if (!pendingAvatarDataUrl) {
        throw new Error('Sube una foto de perfil antes de continuar.');
      }

      const completedProfile = validateProfile({
        ...profile,
        firstName,
        lastName,
        username,
        avatarDataUrl: pendingAvatarDataUrl
      });
      const submittedAt = Date.now();
      const approval = {
        email: completedProfile.email,
        submittedAt,
        expiresAt: submittedAt + registrationApprovalDuration
      };
      localStorage.setItem(profileStorageKey, JSON.stringify(completedProfile));
      localStorage.setItem(
        registrationEmailPendingStorageKey,
        JSON.stringify(createRegistrationEmailParams(completedProfile, true))
      );
      localStorage.setItem(registrationApprovalStorageKey, JSON.stringify(approval));
      localStorage.removeItem(registrationDraftStorageKey);
      updateHeaderAvatarFromProfile();
      showRegistrationApproval(approval, false);

      try {
        await flushRegistrationEmailNotification();
        setStatus('Solicitud enviada. Espera la verificación de administración, que puede tardar hasta 24 horas.', 'success');
      } catch (error) {
        console.error('La solicitud quedó pendiente, pero el aviso por correo no se pudo enviar.', error);
        setStatus(`Solicitud guardada, pero no se pudo notificar a administración: ${error.message}`, 'error');
      }
    } catch (error) {
      setStatus(`No se pudo enviar la solicitud: ${error.message}`, 'error');
    } finally {
      elements.submitButton.disabled = false;
    }
  }

  async function enablePasswordProtection() {
    elements.saveSecurityButton.disabled = true;
    try {
      const profile = readProfile();
      if (!profile) throw new Error('Primero registra tu correo desde el perfil.');
      if (profile.credential) throw new Error('Este perfil ya tiene una contraseña configurada.');

      const firstName = elements.firstName.value.trim();
      const lastName = elements.lastName.value.trim();
      const password = elements.password.value;
      if (!firstName || firstName.length > 40 || !lastName || lastName.length > 40) {
        throw new Error('Escribe tu nombre y apellido (hasta 40 caracteres cada uno).');
      }
      if (password.length < 8 || password.length > 128) {
        throw new Error('La contraseña debe tener entre 8 y 128 caracteres.');
      }
      if (password !== elements.passwordConfirm.value) {
        throw new Error('Las contraseñas no coinciden.');
      }

      const recoveryToken = createRecoveryToken(password.length);
      const updatedProfile = validateProfile({
        ...profile,
        firstName,
        lastName,
        credential: await createPasswordCredential(password),
        recoveryTokenCredential: await createRecoveryTokenCredential(recoveryToken)
      });
      localStorage.setItem(optionalPasswordMigrationStorageKey, 'true');
      localStorage.setItem(profileStorageKey, JSON.stringify(updatedProfile));
      syncNotice = 'Contraseña configurada. La sesión se bloqueará ahora.';
      setSecuritySetupMode(false, true, true);
      navigateProfile('close');
      try {
        recordProfileHistoryEvent('password_changed');
      } catch (error) {
        console.error('La contraseña se activó, pero no se pudo registrar el cambio en el historial.', error);
      }
      void syncStoredBackupFromLocalData();
      showRecoveryToken(recoveryToken, () => lockSession());
    } catch (error) {
      elements.securityStatus.textContent = `No se pudo activar la contraseña: ${error.message}`;
    } finally {
      elements.saveSecurityButton.disabled = false;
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
    let notificationWarning = '';
    try {
      const previousUsername = readProfile().username;
      const backup = saveLocally();
      profileSaved = true;
      elements.title.textContent =
        backup.profile.username || [backup.profile.firstName, backup.profile.lastName].filter(Boolean).join(' ') || backup.profile.email;
      elements.accountSummary.textContent =
        [backup.profile.username, backup.profile.email].filter(Boolean).join(' · ');
      if (backup.profile.username !== previousUsername) {
        try {
          localStorage.setItem(
            registrationEmailPendingStorageKey,
            JSON.stringify(createRegistrationEmailParams(backup.profile))
          );
          await flushRegistrationEmailNotification();
        } catch (error) {
          console.error('El perfil se guardó, pero no se pudo enviar el nombre de usuario por correo.', error);
          notificationWarning = ` El aviso del nombre de usuario quedó pendiente: ${error.message}`;
        }
      }
      await syncBackup(true, backup);
      setStatus(`Perfil y preferencias guardados en este dispositivo.${notificationWarning}`, notificationWarning ? 'error' : 'success');
    } catch (error) {
      setStatus(
        `${profileSaved ? 'Perfil guardado localmente, pero falló la copia' : 'No se pudo completar el guardado local'}: ${error.message}${notificationWarning}`,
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
        theme: elements.theme.value,
        fontFamily: elements.fontFamily.value,
        invertColors: elements.invertColors.checked
      };
      applyPreferences(preferences.invertColors, preferences.fontSize, preferences.theme, preferences.fontFamily);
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
      if (readRegistrationDraft() || localStorage.getItem(registrationApprovalStorageKey)) return;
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
      if (readRegistrationDraft() || localStorage.getItem(registrationApprovalStorageKey)) return;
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
      if (securitySetupActive) {
        await enablePasswordProtection();
        return;
      }
      if (registrationDetailsActive) {
        await submitRegistrationDetails();
        return;
      }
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
      event.key === invertColorsStorageKey ||
      event.key === themeStorageKey ||
      event.key === fontFamilyStorageKey
    ) {
      void syncStoredBackupFromLocalData();
      if (profileView && !profileView.hidden) updateProgress();
    }
  });
  applyPreferences(
    localStorage.getItem(invertColorsStorageKey) === 'true',
    getFontSize(),
    getAppTheme(),
    getFontFamily(),
    false
  );
  initializeSessionLock();
  void syncStoredBackupFromLocalData();
  updateHeaderAvatarFromProfile();
  void showAppAnnouncements();
  scheduleWeeklyFeedbackPrompt();

  if (!hasProfileUi) return;

  openButton.addEventListener('click', () => {
    try {
      if (resumeRegistrationFlow()) return;
      if (sessionLocked) {
        openProfileAfterLogin = true;
        showSessionLock(
          sessionLockMessage,
          !localStorage.getItem(profileStorageKey)
        );
        return;
      }
      populateForm();
      navigateProfile('open');
      const hasSavedProfile = Boolean(readProfile());
      if (hasSavedProfile) {
        void ensureBackupFileFromProfileOpen();
        void retryPendingRegistrationEmail();
      }
    } catch (error) {
      setStatus(error.message, 'error');
    }
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    void handleFormSubmit();
  });

  elements.approvalContinueButton.addEventListener('click', () => {
    if (registrationDeniedActive) return;
    try {
      const approval = readRegistrationApproval();
      if (!approval || approval.denied) {
        throw new Error('No se encontró una solicitud pendiente para continuar.');
      }
      sessionLocked = false;
      elements.approvalSection.hidden = true;
      profileView.classList.remove('is-registration');
      navigateProfile('close');
      scheduleSessionLock();
    } catch (error) {
      setStatus(error.message, 'error');
    }
  });

  elements.securityButton.addEventListener('click', () => {
    try {
      if (readProfile()?.credential) {
        setStatus('Este perfil ya está protegido con contraseña.', 'error');
        return;
      }
      setSecuritySetupMode(true);
      setStatus('');
      elements.firstName.focus();
    } catch (error) {
      setStatus(error.message, 'error');
    }
  });

  elements.passkeyButton.addEventListener('click', () => {
    void configurePasskey()
      .then(() => {
        setStatus('Huella configurada. La app se bloqueará ahora.', 'success');
        lockSession();
      })
      .catch(error => setStatus(error.name === 'NotAllowedError'
        ? 'La configuración biométrica fue cancelada.'
        : `No se pudo configurar la huella: ${error.message}`, 'error'));
  });

  elements.cancelSecurityButton.addEventListener('click', () => {
    setSecuritySetupMode(false);
    populateForm();
  });

  elements.securityDialog.addEventListener('cancel', event => {
    event.preventDefault();
    setSecuritySetupMode(false);
    populateForm();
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

  const closeProfileButton = () => {
    if (securitySetupActive) setSecuritySetupMode(false);
    elements.password.value = '';
    elements.passwordConfirm.value = '';
    elements.imageInput.value = '';
    updateHeaderAvatarFromProfile();
    navigateProfile('close');
  };
  document.getElementById('closeUserProfileButton').addEventListener('click', closeProfileButton);
  elements.cancelButton.addEventListener('click', () => {
    if (!registrationDetailsActive) {
      closeProfileButton();
      return;
    }
    try {
      const profile = readProfile();
      const email = profile ? profile.email : '';
      localStorage.removeItem(profileStorageKey);
      localStorage.removeItem(registrationDraftStorageKey);
      localStorage.removeItem(registrationEmailPendingStorageKey);
      pendingAvatarDataUrl = '';
      updateHeaderAvatarFromProfile();
      sessionLocked = false;
      populateForm();
      elements.email.value = email;
      elements.email.focus();
    } catch (error) {
      setStatus(`No se pudo volver al registro del correo: ${error.message}`, 'error');
    }
  });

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

  elements.theme.addEventListener('change', () => {
    void savePreferencesAndSync();
  });

  elements.fontFamily.addEventListener('change', () => {
    void savePreferencesAndSync();
  });

  elements.imageInput.addEventListener('change', async () => {
    const file = elements.imageInput.files[0];
    if (!file) return;
    try {
      pendingAvatarDataUrl = await readAvatarFile(file);
      showAvatar(pendingAvatarDataUrl);
      const profile = readProfile();
      if (registrationDetailsActive && profile) {
        localStorage.setItem(
          profileStorageKey,
          JSON.stringify(validateProfile({ ...profile, avatarDataUrl: pendingAvatarDataUrl }))
        );
        setStatus('Foto seleccionada. Puedes cambiarla antes de enviar la solicitud.', 'success');
      } else if (profile) {
        await saveProfileAndSync();
      } else {
        setStatus('Primero registra tu correo para añadir la foto.');
      }
    } catch (error) {
      setStatus(error.message, 'error');
    } finally {
      elements.imageInput.value = '';
    }
  });

  const profileParams = new URLSearchParams(window.location.search);
  if (profileParams.get('view') === 'profile') {
    try {
      if (!readRegistrationApproval() && !readRegistrationDraft()) {
        populateForm();
        if (profileParams.get('official') === '1' && elements.officialNotice) {
          elements.officialNotice.textContent =
            '¡Felicitaciones! Has alcanzado el nivel de Oficial al completar los 40 niveles de la primera fase. Para seguir ascendiendo, regístrate en LearnPNB y amplía tus conocimientos. Recuerda: el conocimiento es poder.';
          elements.officialNotice.hidden = false;
        }
        navigateProfile('open');
        void retryPendingRegistrationEmail();
      }
    } catch (error) {
      setStatus(error.message, 'error');
    }
  }
})();
