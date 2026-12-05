/**
 * main.js — starts the site: draws the sections, then turns on the UI.
 */
document.addEventListener('DOMContentLoaded', () => {
  // Content (from the files in /data)
  if (typeof VideoManager !== 'undefined') VideoManager.init();
  ProjectCards.render('projectsContainer');
  if (typeof VideoManager !== 'undefined') VideoManager.registerContainer(document);
  Sections.renderEducation('educationContainer');
  Sections.renderContact('contactContainer');
  Sections.renderResume('resumePreview');

  // Behaviour
  Nav.init();
  ThemeToggle.init();
  TypingEffect.init();

  // Ensure all external links open in a new tab
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    const href = a.getAttribute('href');
    if (href && !href.startsWith('#')) {
      a.target = '_blank';
      if (!a.rel) a.rel = 'noopener';
    }
  });
});
