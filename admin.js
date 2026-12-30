'use strict';

(() => {
  // ==========================================
  // SAIFNEX WEBSITE
  // MAIN JAVASCRIPT
  // ==========================================

  const SUPABASE_URL =
    'https://gfzprrxixfmgqrcogbbv.supabase.co';

  const SUPABASE_PUBLISHABLE_KEY =
    'sb_publishable_yi1kfV-hhuQIRJd8YgLTHw_8x44Osse';

  // ==========================================
  // SUPABASE INITIALIZATION
  // ==========================================

  let supabaseClient = null;

  if (
    window.supabase &&
    SUPABASE_URL.startsWith('https://') &&
    SUPABASE_PUBLISHABLE_KEY.length > 20
  ) {
    supabaseClient = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY
    );
  }

  // ==========================================
  // ELEMENTS
  // ==========================================

  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  const yearElement = document.getElementById('year');

  const learningSearch =
    document.getElementById('learningSearch');

  const learningStatus =
    document.getElementById('learningStatus');

  const contactForm =
    document.getElementById('contactForm');

  const contactName =
    document.getElementById('contactName');

  const contactEmail =
    document.getElementById('contactEmail');

  const contactSubject =
    document.getElementById('contactSubject');

  const contactMessage =
    document.getElementById('contactMessage');

  const contactSubmit =
    document.getElementById('contactSubmit');

  const contactStatus =
    document.getElementById('contactStatus');

  // ==========================================
  // CATEGORY CONFIGURATION
  // ==========================================

  const CATEGORIES = [
    'Notes & PDFs',
    'Learning',
    'Video Editing',
    'Movies',
    'Technology & Tools',
    'Tips & Resources'
  ];

  // ==========================================
  // GENERAL HELPERS
  // ==========================================

  function setStatus(element, message, type = 'info') {
    if (!element) return;

    element.textContent = message;
    element.dataset.type = type;
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined && text !== null) {
      element.textContent = String(text);
    }

    return element;
  }

  function normalizeText(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function normalizeCategory(value) {
    const normalized = normalizeText(value);

    const aliases = {
      'notes pdfs': 'Notes & PDFs',
      'notes and pdfs': 'Notes & PDFs',
      'notes pdf': 'Notes & PDFs',
      'learning': 'Learning',
      'video editing': 'Video Editing',
      'movies': 'Movies',
      'movie': 'Movies',
      'technology tools': 'Technology & Tools',
      'technology and tools': 'Technology & Tools',
      'tips resources': 'Tips & Resources',
      'tips and resources': 'Tips & Resources'
    };

    return aliases[normalized] || value || '';
  }

  function getSafeUrl(value) {
    try {
      const url = new URL(String(value).trim());

      if (
        !['http:', 'https:'].includes(url.protocol) ||
        url.username ||
        url.password
      ) {
        return null;
      }

      return url.href;
    } catch {
      return null;
    }
  }

  function setButtonLoading(button, loading, normalText) {
    if (!button) return;

    button.disabled = loading;
    button.textContent = loading
      ? 'Please wait...'
      : normalText;
  }

  // ==========================================
  // MOBILE NAVIGATION
  // ==========================================

  if (yearElement) {
    yearElement.textContent =
      String(new Date().getFullYear());
  }

  if (menuToggle && mainNav) {
    const closeMenu = () => {
      mainNav.classList.remove('open');

      menuToggle.setAttribute(
        'aria-expanded',
        'false'
      );

      menuToggle.setAttribute(
        'aria-label',
        'Open navigation menu'
      );
    };

    const toggleMenu = () => {
      const isOpen =
        mainNav.classList.toggle('open');

      menuToggle.setAttribute(
        'aria-expanded',
        String(isOpen)
      );

      menuToggle.setAttribute(
        'aria-label',
        isOpen
          ? 'Close navigation menu'
          : 'Open navigation menu'
      );
    };

    menuToggle.addEventListener(
      'click',
      toggleMenu
    );

    mainNav.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeMenu();
      }
    });

    document.addEventListener('click', event => {
      if (
        mainNav.classList.contains('open') &&
        !mainNav.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        closeMenu();
      }
    });
  }

  // ==========================================
  // RESOURCE TYPE DETECTION
  // ==========================================

  function normalizeResourceType(value) {
    const type = String(value || '')
      .trim()
      .toLowerCase();

    if (type === 'link') return 'website';
    if (type === 'movie') return 'video';

    return type || 'website';
  }

  function getResourceType(resource, url) {
    const declaredType =
      normalizeResourceType(resource.resource_type);

    const pathname = (() => {
      try {
        return new URL(url).pathname.toLowerCase();
      } catch {
        return '';
      }
    })();

    if (declaredType === 'pdf') return 'pdf';
    if (declaredType === 'video') return 'video';
    if (declaredType === 'image') return 'image';
    if (declaredType === 'document') return 'document';

    if (/\.pdf$/i.test(pathname)) return 'pdf';

    if (/\.(mp4|webm|ogg)$/i.test(pathname)) {
      return 'video';
    }

    if (/\.(jpg|jpeg|png|webp|gif)$/i.test(pathname)) {
      return 'image';
    }

    if (/\.(doc|docx)$/i.test(pathname)) {
      return 'document';
    }

    return declaredType;
  }

  // ==========================================
  // YOUTUBE URL HANDLING
  // ==========================================

  function getYouTubeEmbedUrl(value) {
    try {
      const url = new URL(value);

      let videoId = '';

      if (
        url.hostname.includes('youtube.com') ||
        url.hostname.includes('www.youtube.com')
      ) {
        if (url.pathname === '/watch') {
          videoId = url.searchParams.get('v') || '';
        } else if (
          url.pathname.startsWith('/embed/')
        ) {
          videoId = url.pathname.split('/')[2] || '';
        } else if (
          url.pathname.startsWith('/shorts/')
        ) {
          videoId = url.pathname.split('/')[2] || '';
        }
      }

      if (
        url.hostname === 'youtu.be' ||
        url.hostname === 'www.youtu.be'
      ) {
        videoId = url.pathname.replace('/', '');
      }

      if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        return null;
      }

      return `https://www.youtube-nocookie.com/embed/${videoId}`;
    } catch {
      return null;
    }
  }

  // ==========================================
  // GOOGLE DRIVE URL HANDLING
  // ==========================================

  function getGoogleDrivePreviewUrl(value) {
    try {
      const url = new URL(value);

      if (!url.hostname.includes('drive.google.com')) {
        return null;
      }

      const match = url.pathname.match(
        /\/file\/d\/([^/]+)/
      );

      const fileId =
        match?.[1] ||
        url.searchParams.get('id');

      if (!fileId) return null;

      return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`;
    } catch {
      return null;
    }
  }

  // ==========================================
  // RESOURCE ACTION LINK
  // ==========================================

  function createResourceLink(url, label) {
    const link = createElement(
      'a',
      'resource-link',
      label
    );

    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    return link;
  }

  // ==========================================
  // RESOURCE MEDIA RENDERING
  // ==========================================

  function createResourceMedia(resource, url) {
    const type = getResourceType(resource, url);

    const mediaContainer = createElement(
      'div',
      'resource-media'
    );

    // PDF
    if (type === 'pdf') {
      const preview = createElement(
        'div',
        'resource-pdf-preview'
      );

      const drivePreview =
        getGoogleDrivePreviewUrl(url);

      const frame = document.createElement('iframe');

      frame.src = drivePreview || url;
      frame.title =
        resource.title || 'PDF Preview';

      frame.loading = 'lazy';
      frame.setAttribute(
        'allow',
        'fullscreen'
      );

      frame.setAttribute(
        'referrerpolicy',
        'no-referrer'
      );

      preview.appendChild(frame);
      mediaContainer.appendChild(preview);

      return mediaContainer;
    }

    // VIDEO
    if (type === 'video') {
      const youtubeUrl =
        getYouTubeEmbedUrl(url);

      const driveUrl =
        getGoogleDrivePreviewUrl(url);

      if (youtubeUrl || driveUrl) {
        const frame = document.createElement('iframe');

        frame.src = youtubeUrl || driveUrl;
        frame.title =
          resource.title || 'Video Player';

        frame.loading = 'lazy';

        frame.allow =
          'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';

        frame.allowFullscreen = true;

        frame.setAttribute(
          'referrerpolicy',
          'strict-origin-when-cross-origin'
        );

        mediaContainer.appendChild(frame);

        return mediaContainer;
      }

      const video = document.createElement('video');

      video.controls = true;
      video.preload = 'metadata';
      video.playsInline = true;

      const source = document.createElement('source');

      source.src = url;

      if (/\.webm($|\?)/i.test(url)) {
        source.type = 'video/webm';
      } else if (/\.ogg($|\?)/i.test(url)) {
        source.type = 'video/ogg';
      } else {
        source.type = 'video/mp4';
      }

      video.appendChild(source);

      mediaContainer.appendChild(video);

      return mediaContainer;
    }

    // IMAGE
    if (type === 'image') {
      const image = document.createElement('img');

      image.src = url;
      image.alt = resource.title || 'Resource image';
      image.loading = 'lazy';

      mediaContainer.appendChild(image);

      return mediaContainer;
    }

    return null;
  }

  // ==========================================
  // RESOURCE CARD
  // ==========================================

  function createResourceCard(resource) {
    const card = createElement(
      'article',
      'learning-resource'
    );

    const title = createElement(
      'h4',
      '',
      resource.title || 'Untitled Resource'
    );

    const type = normalizeResourceType(
      resource.resource_type
    );

    const typeLabel = createElement(
      'span',
      'resource-type',
      type.toUpperCase()
    );

    const description = createElement(
      'p',
      'resource-description',
      resource.description || ''
    );

    card.append(title, typeLabel);

    if (resource.description) {
      card.appendChild(description);
    }

    const safeUrl = getSafeUrl(resource.resource_url);

    if (!safeUrl) {
      card.appendChild(
        createElement(
          'p',
          'resource-warning',
          'This resource has an invalid or unavailable URL.'
        )
      );

      return card;
    }

    const media = createResourceMedia(
      resource,
      safeUrl
    );

    if (media) {
      card.appendChild(media);
    }

    const actions = createElement(
      'div',
      'resource-actions'
    );

    const openLink = createResourceLink(
      safeUrl,
      type === 'pdf'
        ? 'Open PDF'
        : type === 'video'
          ? 'Open Video'
          : type === 'image'
            ? 'Open Image'
            : 'Open Resource'
    );

    actions.appendChild(openLink);

    if (type === 'pdf') {
      const downloadLink = createResourceLink(
        safeUrl,
        'Open / Download PDF'
      );

      downloadLink.setAttribute(
        'download',
        ''
      );

      actions.appendChild(downloadLink);
    }

    card.appendChild(actions);

    return card;
  }

  // ==========================================
  // CATEGORY ELEMENTS
  // ==========================================

  const categoryCards = Array.from(
    document.querySelectorAll('[data-category]')
  ).filter(element =>
    element.querySelector('.learning-resource-list')
  );

  const categoryLists = new Map();

  categoryCards.forEach(card => {
    const category = normalizeCategory(
      card.dataset.category
    );

    const list = card.querySelector(
      '.learning-resource-list'
    );

    if (category && list) {
      categoryLists.set(category, list);
    }
  });

  // ==========================================
  // EMPTY CATEGORY MESSAGE
  // ==========================================

  function getEmptyMessage(category) {
    const messages = {
      'Notes & PDFs': 'No PDFs or Notes Available Yet.',
      'Learning': 'No Learning Resources Available Yet.',
      'Video Editing': 'No Videos Available Yet.',
      'Movies': 'No Media Available Yet.',
      'Technology & Tools': 'No Tools Available Yet.',
      'Tips & Resources': 'No Tips or Resources Available Yet.'
    };

    return messages[category] ||
      'No Resources Available Yet.';
  }

  function renderEmptyState(list, category) {
    list.replaceChildren();

    list.appendChild(
      createElement(
        'p',
        'empty-state',
        getEmptyMessage(category)
      )
    );
  }

  // ==========================================
  // RENDER CATEGORY RESOURCES
  // ==========================================

  let allResources = [];

  function renderCategoryResources() {
    categoryLists.forEach((list, category) => {
      const matchingResources = allResources.filter(
        resource =>
          normalizeCategory(resource.category) === category
      );

      list.replaceChildren();

      if (!matchingResources.length) {
        renderEmptyState(list, category);
        return;
      }

      matchingResources.forEach(resource => {
        list.appendChild(
          createResourceCard(resource)
        );
      });
    });
  }

  // ==========================================
  // CATEGORY CARD INTERACTION
  // ==========================================

  function initializeCategoryCards() {
    categoryCards.forEach(card => {
      const category = normalizeCategory(
        card.dataset.category
      );

      if (!category) return;

      card.classList.add('learning-category');

      const list = card.querySelector(
        '.learning-resource-list'
      );

      if (list) {
        list.setAttribute(
          'aria-live',
          'polite'
        );
      }

      card.addEventListener('click', event => {
        if (
          event.target.closest(
            'a, button, input, iframe, video'
          )
        ) {
          return;
        }

        card.classList.toggle('active');
      });

      card.addEventListener('keydown', event => {
        if (
          event.key === 'Enter' ||
          event.key === ' '
        ) {
          if (
            event.target === card ||
            event.target.closest('.learning-category-title')
          ) {
            event.preventDefault();
            card.classList.toggle('active');
          }
        }
      });
    });
  }

  // ==========================================
  // SEARCH AND CATEGORY FILTER
  // ==========================================

  let activeCategory = 'all';

  function getSearchableResourceText(resource) {
    return [
      resource.title,
      resource.description,
      resource.category,
      resource.resource_type
    ]
      .join(' ')
      .toLowerCase();
  }

  function applyResourceFilters() {
    const searchTerm = learningSearch
      ? learningSearch.value.trim().toLowerCase()
      : '';

    categoryLists.forEach((list, category) => {
      const card = list.closest('[data-category]');

      const categoryMatches =
        activeCategory === 'all' ||
        normalizeCategory(activeCategory) === category;

      const matchingResources = allResources.filter(resource => {
        const sameCategory =
          normalizeCategory(resource.category) === category;

        const matchesSearch =
          getSearchableResourceText(resource)
            .includes(searchTerm);

        return sameCategory && matchesSearch;
      });

      list.replaceChildren();

      if (!categoryMatches) {
        if (card) card.hidden = true;
        return;
      }

      if (card) card.hidden = false;

      if (!matchingResources.length) {
        list.appendChild(
          createElement(
            'p',
            'empty-state',
            searchTerm
              ? 'No matching resources found.'
              : getEmptyMessage(category)
          )
        );

        return;
      }

      matchingResources.forEach(resource => {
        list.appendChild(
          createResourceCard(resource)
        );
      });
    });
  }

  function initializeCategoryFilters() {
    const filterButtons = document.querySelectorAll(
      '[data-filter], .learning-filter-btn, .category-filter'
    );

    filterButtons.forEach(button => {
      button.addEventListener('click', () => {
        const value =
          button.dataset.filter ||
          button.dataset.category ||
          button.value ||
          'all';

        activeCategory =
          normalizeText(value) === 'all'
            ? 'all'
            : normalizeCategory(value);

        filterButtons.forEach(item => {
          item.classList.remove('active');
          item.setAttribute(
            'aria-pressed',
            'false'
          );
        });

        button.classList.add('active');

        button.setAttribute(
          'aria-pressed',
          'true'
        );

        applyResourceFilters();
      });
    });
  }

  if (learningSearch) {
    learningSearch.addEventListener(
      'input',
      applyResourceFilters
    );
  }

  // ==========================================
  // LOAD LEARNING RESOURCES
  // ==========================================

  async function loadLearningResources() {
    if (!supabaseClient) {
      categoryLists.forEach((list, category) => {
        renderEmptyState(list, category);
      });

      setStatus(
        learningStatus,
        'Learning Hub is temporarily unavailable. Please try again later.',
        'error'
      );

      return;
    }

    setStatus(
      learningStatus,
      'Loading learning resources...',
      'info'
    );

    try {
      const { data, error } = await supabaseClient
        .from('learning_resources')
        .select(
          'id, title, category, description, resource_url, resource_type'
        );

      if (error) throw error;

      allResources = data || [];

      renderCategoryResources();
      applyResourceFilters();

      setStatus(
        learningStatus,
        allResources.length
          ? 'Learning resources loaded successfully.'
          : 'No resources have been added yet.',
        'success'
      );

    } catch (error) {
      console.error(
        'Learning resources error:',
        error
      );

      categoryLists.forEach((list, category) => {
        list.replaceChildren(
          createElement(
            'p',
            'empty-state',
            'Unable to load resources. Please try again later.'
          )
        );
      });

      setStatus(
        learningStatus,
        'Unable to load learning resources. Please try again later.',
        'error'
      );
    }
  }

  // ==========================================
  // CONTACT FORM
  // ==========================================

  if (contactForm) {
    contactForm.addEventListener('submit', async event => {
      event.preventDefault();

      if (!supabaseClient) {
        setStatus(
          contactStatus,
          'Contact service is temporarily unavailable.',
          'error'
        );

        return;
      }

      const fullName =
        contactName?.value.trim() || '';

      const email =
        contactEmail?.value.trim() || '';

      const subject =
        contactSubject?.value.trim() || '';

      const message =
        contactMessage?.value.trim() || '';

      if (
        !fullName ||
        !email ||
        !subject ||
        !message
      ) {
        setStatus(
          contactStatus,
          'Please complete all required fields.',
          'error'
        );

        return;
      }

      setButtonLoading(
        contactSubmit,
        true,
        'Send Message'
      );

      setStatus(
        contactStatus,
        'Sending your message...',
        'info'
      );

      try {
        const { error } = await supabaseClient
          .from('contacts')
          .insert([{
            full_name: fullName,
            email,
            subject,
            message
          }]);

        if (error) throw error;

        contactForm.reset();

        setStatus(
          contactStatus,
          'Your message has been sent successfully!',
          'success'
        );

      } catch (error) {
        console.error(
          'Contact form error:',
          error
        );

        setStatus(
          contactStatus,
          'Unable to send your message. Please try again.',
          'error'
        );

      } finally {
        setButtonLoading(
          contactSubmit,
          false,
          'Send Message'
        );
      }
    });
  }

  // ==========================================
  // INITIALIZE LEARNING HUB
  // ==========================================

  initializeCategoryCards();
  initializeCategoryFilters();

  categoryLists.forEach((list, category) => {
    renderEmptyState(list, category);
  });

  loadLearningResources();

})();
