
'use strict';

(() => {

  // =====================================
  // SAIFNEX SUPABASE CONFIGURATION
  // =====================================

  const SUPABASE_URL = 'https://gfzprrxixfmgqrcogbbv.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_yi1kfV-hhuQIRJd8YgLTHw_8x44Osse';

  // =====================================
  // EXISTING MOBILE NAVIGATION
  // =====================================

  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  const yearElement = document.getElementById('year');

  if (yearElement) {
    yearElement.textContent = String(new Date().getFullYear());
  }

  if (menuToggle && mainNav) {

    const closeMenu = () => {
      mainNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open navigation menu');
    };

    const toggleMenu = () => {
      const isOpen = mainNav.classList.toggle('open');

      menuToggle.setAttribute('aria-expanded', String(isOpen));
      menuToggle.setAttribute(
        'aria-label',
        isOpen ? 'Close navigation menu' : 'Open navigation menu'
      );
    };

    menuToggle.addEventListener('click', toggleMenu);

    mainNav.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeMenu();
        menuToggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (
        mainNav.classList.contains('open') &&
        !mainNav.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        closeMenu();
      }
    });
  }

  // =====================================
  // SAIFNEX CONTACT FORM
  // =====================================

  const contactForm = document.getElementById('contactForm');

  if (!contactForm) return;

  const submitButton = document.getElementById('contactSubmit');
  const statusElement = document.getElementById('contactStatus');

  const showStatus = (message, type) => {
    if (!statusElement) return;

    statusElement.textContent = message;
    statusElement.dataset.type = type;
  };

  const configIsReady =
    SUPABASE_URL.startsWith('https://') &&
    SUPABASE_URL !== 'PASTE_YOUR_PROJECT_URL_HERE' &&
    SUPABASE_PUBLISHABLE_KEY.trim() !== '' &&
    SUPABASE_PUBLISHABLE_KEY !== 'PASTE_YOUR_PUBLISHABLE_KEY_HERE';

  if (!configIsReady) {
    showStatus(
      'Contact form setup is not complete yet.',
      'error'
    );
    return;
  }

  if (!window.supabase) {
    showStatus(
      'Supabase library could not load. Check your internet connection.',
      'error'
    );
    return;
  }

  const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );

  contactForm.addEventListener('submit', async (event) => {

    event.preventDefault();

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Sending...';
    }

    showStatus('Sending your message...', 'info');

    const formData = new FormData(contactForm);

    const messageData = {
      full_name: String(formData.get('full_name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      subject: String(formData.get('subject') || '').trim(),
      message: String(formData.get('message') || '').trim()
    };

    if (
      !messageData.full_name ||
      !messageData.email ||
      !messageData.subject ||
      !messageData.message
    ) {
      showStatus('Please complete all fields.', 'error');

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = 'Send Message';
      }

      return;
    }

    try {

      const { error } = await supabaseClient
        .from('contacts')
        .insert([messageData]);

      if (error) {
        throw error;
      }

      contactForm.reset();

      showStatus(
        'Your message has been sent successfully!',
        'success'
      );

    } catch (error) {

      console.error('SAIFNEX Contact Form Error:', error);

      showStatus(
        'Message could not be sent. Please try again later.',
        'error'
      );

    } finally {

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = 'Send Message';
      }

    }

  });

})();
