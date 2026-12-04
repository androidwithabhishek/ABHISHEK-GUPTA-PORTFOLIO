/**
 * theme-toggle.js — switches between dark (default) and light mode,
 * saves the preference in localStorage, with a smooth icon spin.
 */
const ThemeToggle = {
  init() {
    const btn = document.getElementById('themeToggle');
    if (!btn) return;

    // Load saved preference (strictly default to dark mode on first visit)
    let isLight = false;
    try {
      isLight = localStorage.getItem('portfolio_theme_v3') === 'light';
    } catch (e) {}

    if (isLight) {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }

    const updateTitle = () => {
      const currentLight = document.documentElement.classList.contains('light');
      btn.setAttribute('title', currentLight ? 'Switch to Dark mode' : 'Switch to Bright mode');
      btn.setAttribute('aria-label', currentLight ? 'Switch to Dark mode' : 'Switch to Bright mode');
    };
    updateTitle();

    btn.addEventListener('click', () => {
      // Spin the active icon
      const activeSvg = document.documentElement.classList.contains('light')
        ? btn.querySelector('.icon-sun')
        : btn.querySelector('.icon-moon');
      if (activeSvg) {
        activeSvg.style.transform = 'rotate(360deg)';
        setTimeout(() => { activeSvg.style.transform = ''; }, 350);
      }

      document.documentElement.classList.toggle('light');
      const nowLight = document.documentElement.classList.contains('light');
      try {
        localStorage.setItem('portfolio_theme_v3', nowLight ? 'light' : 'dark');
      } catch (e) {}
      updateTitle();
    });
  }
};
