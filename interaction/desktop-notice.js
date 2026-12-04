const desktopNoticeScript = document.currentScript;
const desktopAppRoot = new URL('../', desktopNoticeScript.src);
const desktopPresentationUrl = new URL('page/ilust.html', desktopAppRoot);
const desktopViewport = window.matchMedia('(min-width: 768px)');

function openDesktopPresentation() {
  if (!desktopViewport.matches || window.location.pathname === desktopPresentationUrl.pathname) return;
  window.location.replace(desktopPresentationUrl.href);
}

desktopViewport.addEventListener('change', openDesktopPresentation);
openDesktopPresentation();
