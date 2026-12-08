const header = document.querySelector('.site-header');
const navigation = document.querySelector('.site-nav');
const menuToggle = document.querySelector('.menu-toggle');
const mobileNavigation = window.matchMedia('(max-width: 900px)');

document.documentElement.classList.add('js');

function setMobileMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.textContent = open ? 'Close' : 'Menu';
  navigation.hidden = mobileNavigation.matches && !open;
}

function syncNavigation() {
  const restoreFocus = mobileNavigation.matches && navigation.contains(document.activeElement);
  menuToggle.hidden = !mobileNavigation.matches;
  setMobileMenu(false);
  if (restoreFocus) menuToggle.focus();
}

syncNavigation();
mobileNavigation.addEventListener('change', syncNavigation);
menuToggle.addEventListener('click', () => {
  const open = navigation.hidden;
  setMobileMenu(open);
  if (open) navigation.querySelector('a').focus({ preventScroll: true });
});

header.addEventListener('focusout', (event) => {
  if (menuToggle.getAttribute('aria-expanded') === 'true' && !header.contains(event.relatedTarget)) {
    setMobileMenu(false);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    event.preventDefault();
    menuToggle.focus();
    setMobileMenu(false);
  }
});

document.addEventListener('click', (event) => {
  if (menuToggle.getAttribute('aria-expanded') === 'true' &&
      !menuToggle.contains(event.target) &&
      (!navigation.contains(event.target) || event.target.closest('a'))) {
    setMobileMenu(false);
  }
});

let progressFrame = 0;

function paintPageProgress() {
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
  header.style.setProperty('--page-progress', Math.min(1, Math.max(0, progress)));
  progressFrame = 0;
}

function queuePageProgress() {
  if (!progressFrame) progressFrame = window.requestAnimationFrame(paintPageProgress);
}

window.addEventListener('scroll', queuePageProgress, { passive: true });
window.addEventListener('resize', queuePageProgress);
if ('ResizeObserver' in window) {
  new ResizeObserver(queuePageProgress).observe(document.body);
  new ResizeObserver(() => {
    const height = header.getBoundingClientRect().height;
    document.documentElement.style.setProperty('--sticky-header-size', `${height}px`);
  }).observe(header);
}
queuePageProgress();
