(() => {
  const storageKey = 'learncpnb-practice-lives';
  const stateVersion = 2;
  const maxLives = 5;
  const recoveryIntervalMs = 2 * 60 * 60 * 1000;
  const legacyCooldownMs = 24 * 60 * 60 * 1000;

  function isValidDeadline(value) {
    return value === null || (Number.isSafeInteger(value) && value >= 0);
  }

  function saveState(state) {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }

  function getState() {
    const saved = localStorage.getItem(storageKey);
    if (!saved) {
      return { version: stateVersion, lives: maxLives, cooldownUntil: null };
    }

    const parsed = JSON.parse(saved);
    const now = Date.now();
    let state;

    if (parsed && parsed.version === undefined) {
      if (
        !Number.isInteger(parsed.lives) ||
        parsed.lives < 0 ||
        parsed.lives > maxLives ||
        !isValidDeadline(parsed.cooldownUntil) ||
        (parsed.lives === 0 && parsed.cooldownUntil === null) ||
        (parsed.lives > 0 && parsed.cooldownUntil !== null)
      ) {
        throw new Error('El registro de vidas de práctica no es válido.');
      }

      const cooldownUntil = parsed.lives === 0
        ? parsed.cooldownUntil - legacyCooldownMs + recoveryIntervalMs
        : parsed.lives < maxLives
          ? now + recoveryIntervalMs
          : null;
      state = { version: stateVersion, lives: parsed.lives, cooldownUntil };
    } else if (
      parsed &&
      parsed.version === stateVersion &&
      Number.isInteger(parsed.lives) &&
      parsed.lives >= 0 &&
      parsed.lives <= maxLives &&
      isValidDeadline(parsed.cooldownUntil) &&
      ((parsed.lives === maxLives && parsed.cooldownUntil === null) ||
        (parsed.lives < maxLives && parsed.cooldownUntil !== null))
    ) {
      state = {
        version: stateVersion,
        lives: parsed.lives,
        cooldownUntil: parsed.cooldownUntil
      };
    } else {
      throw new Error('El registro de vidas de práctica no es válido.');
    }

    if (state.cooldownUntil !== null && state.cooldownUntil <= now) {
      const recoveredLives = Math.floor((now - state.cooldownUntil) / recoveryIntervalMs) + 1;
      state.lives = Math.min(maxLives, state.lives + recoveredLives);
      state.cooldownUntil = state.lives === maxLives
        ? null
        : state.cooldownUntil + recoveredLives * recoveryIntervalMs;
    }

    if (JSON.stringify(state) !== saved) saveState(state);
    return state;
  }

  function loseLife() {
    const state = getState();
    if (state.lives === 0) return state;

    state.lives -= 1;
    if (state.cooldownUntil === null) {
      state.cooldownUntil = Date.now() + recoveryIntervalMs;
    }
    saveState(state);
    return state;
  }

  window.LearnCPNBPracticeLives = Object.freeze({
    storageKey,
    maxLives,
    getState,
    loseLife
  });
})();
