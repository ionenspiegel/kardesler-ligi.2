'use strict';

document.addEventListener('click', event => {
  const button = event.target.closest('[data-public-target]');
  if (!button) return;

  const target = document.getElementById(button.dataset.publicTarget);
  if (!target) return;

  event.preventDefault();
  target.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: 'start'
  });
});
