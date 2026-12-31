
'use strict';

(() => {
  // =========================================
  // SAIFNEX CONFIGURATION
  // =========================================

  const SUPABASE_URL =
    'https://gfzprrxixfmgqrcogbbv.supabase.co';

  const SUPABASE_PUBLISHABLE_KEY =
    'sb_publishable_yi1kfV-hhuQIRJd8YgLTHw_8x44Osse';

  const RESOURCE_TABLE = 'learning_resources';

  const RESOURCE_COLUMNS =
    'id, created_at, title, category, description, resource_url, resource_type';

  let supabaseClient = null;

  try {
    if (
      window.supabase &&
      SUPABASE_PUBLISHABLE_KEY &&
      !SUPABASE_PUBLISHABLE_KEY.includes('PASTE_')
    ) {
      supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
      );
    }
  } catch (error) {
    console.error('SAIFNEX Supabase Error:', error);
  }

  // =========================================
  // HELPERS
  // =========================================

  const normalizeText = (value) =>
    String(value || '')
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');

  const normalizeCategory = (value) =>
    normalizeText(value);

  const setStatus = (element, message, type = 'info') => {
    if (!element) return;

    element.textContent = message;
    element.dataset.type = type;
  };

  const setHidden = (element, hidden) => {
    if (!element) return;

    element.hidden = hidden;

    if (hidden) {
      element.style.display = 'none';
    } else {
      element.style.removeProperty('display');
    }
  };

  const safeUrl = (value) => {
    try {
      const url = new URL(String(value || '').trim());

      if (!['https:', 'http:'].includes(url.protocol)) {
        return null;
      }

      if (url.username || url.password) {
        return null;
      }

      return url.href;
    } catch {
      return null;
    }
  };

  // =========================================
  // EXTERNAL LINK HANDLING
  // =========================================

  const getGoogleDriveId = (url) => {
    try {
      const parsed = new URL(url);

      const allowedHosts = [
        'drive.google.com',
        'docs.google.com'
      ];

      if (!allowedHosts.includes(parsed.hostname.toLowerCase())) {
        return null;
      }

      const filePath = parsed.pathname.match(
        /\/file\/d\/([^/]+)/
      );

      return (
        (filePath && filePath[1]) ||
        parsed.searchParams.get('id') ||
        null
      );
    } catch {
      return null;
    }
  };

  const getDisplayUrl = (url) => {
    const driveId = getGoogleDriveId(url);

    if (driveId) {
      return (
        'https://drive.google.com/file/d/' +
        encodeURIComponent(driveId) +
        '/preview'
      );
    }

    return url;
  };

  const isGoogleDriveUrl = (url) =>
    Boolean(getGoogleDriveId(url));

  const isYouTubeUrl = (url) => {
    try {
      const hostname = new URL(url).hostname.toLowerCase();

      return [
        'youtube.com',
        'www.youtube.com',
        'm.youtube.com',
        'youtu.be',
        'www.youtu.be'
      ].includes(hostname);
    } catch {
      return false;
    }
  };

  const getYouTubeEmbedUrl = (url) => {
    try {
      const parsed = new URL(url);
      const hostname = parsed.hostname.toLowerCase();

      let id = '';

      if (
        hostname === 'youtu.be' ||
        hostname === 'www.youtu.be'
      ) {
        id = parsed.pathname
          .split('/')
          .filter(Boolean)[0] || '';

      } else if (parsed.pathname === '/watch') {
        id = parsed.searchParams.get('v') || '';

      } else {
        const match = parsed.pathname.match(
          /^\/(?:embed|shorts)\/([^/]+)/
        );

        id = match ? match[1] : '';
      }

      if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) {
        return null;
      }

      return (
        'https://www.youtube.com/embed/' +
        encodeURIComponent(id)
      );

    } catch {
      return null;
    }
  };

  // =========================================
  // RESOURCE TYPE
  // =========================================

  const getResourceType = (resource) => {
    const type = normalizeText(resource.resource_type);
    const url = normalizeText(resource.resource_url);

    if (
      type === 'video' ||
      /\.(mp4|webm|ogg)(\?|#|$)/i.test(url)
    ) {
      return 'video';
    }

    if (
      type === 'pdf' ||
      /\.pdf(\?|#|$)/i.test(url)
    ) {
      return 'pdf';
    }

    return 'website';
  };

  const getTypeLabel = (type) => {
    const labels = {
      pdf: 'PDF Document',
      video: 'Video',
      website: 'Website Link',
      link: 'Website Link'
    };

    return labels[type] || 'Website Link';
  };

  // =========================================
  // FOOTER YEAR
  // =========================================

  const yearElement = document.getElementById('year');

  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  // =========================================
  // MOBILE NAVIGATION
  // =========================================

  const menuToggle =
    document.getElementById('menuToggle');

  const mainNav =
    document.getElementById('mainNav');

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

    menuToggle.addEventListener('click', () => {
      const open = !mainNav.classList.contains('open');

      mainNav.classList.toggle('open', open);

      menuToggle.setAttribute(
        'aria-expanded',
        String(open)
      );

      menuToggle.setAttribute(
        'aria-label',
        open
          ? 'Close navigation menu'
          : 'Open navigation menu'
      );
    });

    mainNav.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeMenu();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 760) {
        closeMenu();
      }
    });
  }

  // =========================================
  // LEARNING HUB ELEMENTS
  // =========================================

  const learningSection =
    document.getElementById('learning');

  const learningSearch =
    document.getElementById('learningSearch');

  const learningStatus =
    document.getElementById('learningStatus');

  const learningCategories =
    document.getElementById('learningCategories');

  const learningCategoryViews =
    document.getElementById('learningCategoryViews');

  const learningBackButton =
    document.getElementById('learningBackButton');

  const backWrap = learningBackButton
    ? learningBackButton.closest('.learning-back-wrap')
    : null;

  const categoryCards = learningCategories
    ? Array.from(
        learningCategories.querySelectorAll('.learning-card')
      )
    : [];

  const categoryViews = learningCategoryViews
    ? Array.from(
        learningCategoryViews.querySelectorAll(
          '.learning-category-view'
        )
      )
    : [];

  const filterButtons = learningSection
    ? Array.from(
        learningSection.querySelectorAll('.filter-btn')
      )
    : [];

  const categoryLists = new Map();

  let selectedCategory = 'all';

  // =========================================
  // CATEGORY PAGE MODE
  // =========================================

  const enterCategoryMode = () => {
    document.body.classList.add('category-view-mode');

    // Close mobile navigation if it is open.
    if (mainNav && menuToggle) {
      mainNav.classList.remove('open');

      menuToggle.setAttribute(
        'aria-expanded',
        'false'
      );

      menuToggle.setAttribute(
        'aria-label',
        'Open navigation menu'
      );
    }
  };

  const exitCategoryMode = () => {
    document.body.classList.remove('category-view-mode');
  };

  const scrollToLearningSection = () => {
    if (!learningSection) return;

    window.requestAnimationFrame(() => {
      learningSection.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    });
  };

  // =========================================
  // CATEGORY NAME HELPERS
  // =========================================

  const getViewCategoryName = (view) => {
    if (!view) return '';

    const list = view.querySelector(
      '.learning-resource-list'
    );

    return normalizeCategory(
      view.dataset.categoryView ||
      view.dataset.category ||
      (list && list.dataset.resourceCategory) ||
      ''
    );
  };

  const getCardCategoryName = (card) => {
    if (!card) return '';

    const openButton = card.querySelector(
      '[data-category-open]'
    );

    const heading = card.querySelector('h3');

    return normalizeCategory(
      (openButton && openButton.dataset.categoryOpen) ||
      card.dataset.category ||
      (heading && heading.textContent) ||
      ''
    );
  };

  // =========================================
  // CATEGORY INITIALIZATION
  // =========================================

  const initializeCategories = () => {
    categoryLists.clear();

    categoryViews.forEach((view) => {
      const list = view.querySelector(
        '.learning-resource-list'
      );

      if (!list) {
        console.warn(
          'SAIFNEX: Resource list missing in category view.',
          view
        );

        return;
      }

      const categoryName = getViewCategoryName(view);

      if (!categoryName) {
        console.warn(
          'SAIFNEX: Category name missing.',
          view
        );

        return;
      }

      let emptyMessage = view.querySelector(
        '.learning-empty'
      );

      if (!emptyMessage) {
        emptyMessage = document.createElement('div');

        emptyMessage.className = 'learning-empty';

        emptyMessage.textContent =
          'No resources available yet.';
      }

      if (emptyMessage.parentElement !== list) {
        list.appendChild(emptyMessage);
      }

      setHidden(emptyMessage, true);

      list.querySelectorAll('.learning-resource').forEach(
        (resource) => resource.remove()
      );

      categoryLists.set(categoryName, {
        view,
        list,
        emptyMessage
      });
    });
  };

  // =========================================
  // RESOURCE ACTIONS
  // =========================================

  const createResourceActions = (url, type) => {
    const actions = document.createElement('div');

    actions.className = 'resource-actions';

    const openLink = document.createElement('a');

    openLink.className = 'resource-link';
    openLink.href = getDisplayUrl(url);
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';

    openLink.textContent =
      type === 'pdf'
        ? 'Open PDF'
        : type === 'video'
          ? 'Watch Video'
          : 'Open Resource';

    actions.appendChild(openLink);

    const copyButton = document.createElement('button');

    copyButton.type = 'button';
    copyButton.className = 'resource-copy-link';
    copyButton.textContent = 'Copy Link';

    copyButton.addEventListener('click', async () => {
      try {
        if (!navigator.clipboard) {
          throw new Error('Clipboard unavailable');
        }

        await navigator.clipboard.writeText(url);

        copyButton.textContent = 'Copied!';

      } catch (error) {
        console.warn(
          'SAIFNEX: Could not copy resource URL.',
          error
        );

        copyButton.textContent = 'Copy failed';
      }

      window.setTimeout(() => {
        copyButton.textContent = 'Copy Link';
      }, 1800);
    });

    actions.appendChild(copyButton);

    return actions;
  };

  // =========================================
  // CREATE RESOURCE CARD
  // =========================================

  const createResourceCard = (resource) => {
    const article = document.createElement('article');

    article.className = 'learning-resource';

    const title = document.createElement('h4');

    title.textContent =
      resource.title || 'Untitled Resource';

    const description = document.createElement('p');

    description.textContent =
      resource.description ||
      'Explore this useful resource.';

    const type = getResourceType(resource);

    const typeLabel = document.createElement('p');

    typeLabel.className = 'resource-type';

    typeLabel.textContent =
      `Resource Type: ${getTypeLabel(type)}`;

    article.append(
      title,
      description,
      typeLabel
    );

    const url = safeUrl(resource.resource_url);

    if (!url) {
      const error = document.createElement('p');

      error.className = 'resource-error';

      error.textContent =
        'This resource does not have a valid URL.';

      article.appendChild(error);

      return article;
    }

    const driveUrl = isGoogleDriveUrl(url);
    const youtubeUrl = isYouTubeUrl(url);

    // =====================================
    // PDF PREVIEW
    // =====================================

    if (type === 'pdf') {
      const preview = document.createElement('iframe');

      preview.className = 'learning-resource-pdf';

      preview.src = getDisplayUrl(url);

      preview.title =
        resource.title || 'PDF Preview';

      preview.loading = 'lazy';

      preview.setAttribute(
        'referrerpolicy',
        'strict-origin-when-cross-origin'
      );

      preview.setAttribute('allow', 'autoplay');

      article.appendChild(preview);
    }

    // =====================================
    // VIDEO PREVIEW
    // =====================================

    else if (type === 'video') {
      const youtubeEmbed = youtubeUrl
        ? getYouTubeEmbedUrl(url)
        : null;

      if (youtubeEmbed || driveUrl) {
        const preview = document.createElement('iframe');

        preview.className =
          'learning-resource-video-frame';

        preview.src = youtubeEmbed || getDisplayUrl(url);

        preview.title =
          resource.title || 'Video Player';

        preview.loading = 'lazy';

        preview.setAttribute(
          'allow',
          'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
        );

        preview.setAttribute(
          'allowfullscreen',
          ''
        );

        preview.setAttribute(
          'referrerpolicy',
          'strict-origin-when-cross-origin'
        );

        article.appendChild(preview);

      } else {
        const video = document.createElement('video');

        video.className =
          'learning-resource-video';

        video.controls = true;
        video.preload = 'metadata';
        video.playsInline = true;
        video.src = url;

        article.appendChild(video);
      }
    }

    // =====================================
    // RESOURCE ACTIONS
    // =====================================

    article.appendChild(
      createResourceActions(url, type)
    );

    return article;
  };

  // =========================================
  // FILTER BUTTON STATE
  // =========================================

  const updateFilterButtons = (activeCategory) => {
    filterButtons.forEach((button) => {
      const buttonCategory = normalizeCategory(
        button.dataset.categoryFilter || 'all'
      );

      const active = buttonCategory === activeCategory;

      button.classList.toggle('active', active);

      button.setAttribute(
        'aria-pressed',
        String(active)
      );
    });
  };

  // =========================================
  // SEARCH AND RESOURCE FILTERING
  // =========================================

  const filterLearningResources = () => {
    if (!learningSection) return;

    const searchText = normalizeText(
      learningSearch ? learningSearch.value : ''
    );

    let visibleResources = 0;
    let matchingCategories = 0;

    categoryLists.forEach((item, categoryName) => {
      const resources = Array.from(
        item.list.querySelectorAll('.learning-resource')
      );

      let matchingResources = 0;

      resources.forEach((resource) => {
        const matchesSearch =
          !searchText ||
          normalizeText(resource.textContent).includes(searchText);

        setHidden(resource, !matchesSearch);

        if (matchesSearch) {
          matchingResources++;
        }
      });

      const isSelected =
        selectedCategory === 'all' ||
        categoryName === selectedCategory;

      const showEmpty =
        resources.length === 0 &&
        isSelected &&
        !searchText;

      setHidden(item.emptyMessage, !showEmpty);

      const hasMatches = matchingResources > 0;

      const showView =
        selectedCategory === 'all'
          ? hasMatches || showEmpty
          : categoryName === selectedCategory;

      setHidden(item.view, !showView);

      if (
        hasMatches &&
        (
          selectedCategory === 'all' ||
          categoryName === selectedCategory
        )
      ) {
        visibleResources += matchingResources;
        matchingCategories++;
      }
    });

    // =====================================
    // CATEGORY CARD VISIBILITY
    // =====================================

    categoryCards.forEach((card) => {
      const categoryName = getCardCategoryName(card);

      const category = categoryLists.get(categoryName);

      if (!category) {
        setHidden(card, true);
        return;
      }

      const resources = Array.from(
        category.list.querySelectorAll('.learning-resource')
      );

      const hasMatches = resources.some(
        (resource) =>
          !resource.hidden &&
          normalizeText(resource.textContent).includes(searchText)
      );

      const heading = card.querySelector('h3');

      const headingMatches =
        Boolean(
          searchText &&
          heading &&
          normalizeText(heading.textContent).includes(searchText)
        );

      const showCard =
        selectedCategory === 'all' &&
        (
          !searchText ||
          hasMatches ||
          headingMatches
        );

      setHidden(card, !showCard);
    });

    // =====================================
    // OVERVIEW SEARCH RESULTS
    // =====================================

    if (searchText && selectedCategory === 'all') {
      setHidden(learningCategories, true);
      setHidden(learningCategoryViews, false);
      setHidden(backWrap, false);

      categoryViews.forEach((view) => {
        const categoryName = getViewCategoryName(view);

        const category = categoryLists.get(categoryName);

        if (!category) {
          setHidden(view, true);
          return;
        }

        const hasMatches = Array.from(
          category.list.querySelectorAll('.learning-resource')
        ).some(
          (resource) =>
            !resource.hidden &&
            normalizeText(resource.textContent).includes(searchText)
        );

        setHidden(view, !hasMatches);
      });

    } else if (!searchText && selectedCategory === 'all') {
      setHidden(learningCategories, false);
      setHidden(learningCategoryViews, true);
      setHidden(backWrap, true);
    }

    // =====================================
    // STATUS MESSAGE
    // =====================================

    if (searchText) {
      if (visibleResources === 0) {
        setStatus(
          learningStatus,
          'No matching resources found.',
          'info'
        );
      } else {
        setStatus(
          learningStatus,
          `${visibleResources} matching resource(s) found in ${matchingCategories} categor(ies).`,
          'info'
        );
      }

    } else {
      setStatus(
        learningStatus,
        `${visibleResources} learning resource(s) available.`,
        'info'
      );
    }
  };

  // =========================================
  // SHOW INDEPENDENT CATEGORY VIEW
  // =========================================

  const showCategoryView = (categoryName) => {
    const normalized = normalizeCategory(categoryName);

    const category = categoryLists.get(normalized);

    if (!category) {
      setStatus(
        learningStatus,
        'This category could not be found.',
        'error'
      );

      return;
    }

    selectedCategory = normalized;

    // Activate independent category page mode.
    enterCategoryMode();

    // Hide category overview and show category views.
    setHidden(learningCategories, true);
    setHidden(learningCategoryViews, false);

    // Display only the selected category.
    categoryViews.forEach((view) => {
      const viewName = getViewCategoryName(view);

      setHidden(view, viewName !== normalized);
    });

    // Display the Back button.
    setHidden(backWrap, false);

    updateFilterButtons(normalized);

    // Apply resource filtering.
    filterLearningResources();

    // Bring the selected category into view.
    scrollToLearningSection();
  };

  // =========================================
  // SHOW CATEGORY OVERVIEW
  // =========================================

  const showCategoryOverview = () => {
    // Restore normal website mode.
    exitCategoryMode();

    selectedCategory = 'all';

    setHidden(learningCategories, false);
    setHidden(learningCategoryViews, true);
    setHidden(backWrap, true);

    categoryViews.forEach((view) => {
      setHidden(view, true);
    });

    updateFilterButtons('all');

    filterLearningResources();
  };

  // =========================================
  // CATEGORY FILTER BUTTON EVENTS
  // =========================================

  if (learningSection) {
    filterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const categoryName = normalizeCategory(
          button.dataset.categoryFilter || 'all'
        );

        if (categoryName === 'all') {
          if (learningSearch) {
            learningSearch.value = '';
          }

          showCategoryOverview();
          return;
        }

        showCategoryView(categoryName);
      });
    });

    // =====================================
    // CATEGORY CARD OPEN BUTTONS
    // =====================================

    learningSection
      .querySelectorAll('[data-category-open]')
      .forEach((button) => {
        button.addEventListener('click', () => {
          const categoryName = normalizeCategory(
            button.dataset.categoryOpen
          );

          showCategoryView(categoryName);
        });
      });
  }

  // =========================================
  // BACK TO ALL CATEGORIES
  // =========================================

  if (learningBackButton) {
    learningBackButton.addEventListener('click', () => {
      if (learningSearch) {
        learningSearch.value = '';
      }

      showCategoryOverview();

      scrollToLearningSection();
    });
  }

  // =========================================
  // SEARCH EVENTS
  // =========================================

  if (learningSearch) {
    learningSearch.addEventListener(
      'input',
      filterLearningResources
    );

    learningSearch.addEventListener(
      'search',
      filterLearningResources
    );
  }

  // =========================================
  // LOAD RESOURCES FROM SUPABASE
  // =========================================

  const loadLearningResources = async () => {
    if (!learningSection) return;

    if (!supabaseClient) {
      setStatus(
        learningStatus,
        'Supabase configuration is incomplete. Please check the Publishable Key.',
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
        .from(RESOURCE_TABLE)
        .select(RESOURCE_COLUMNS)
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      (data || []).forEach((resource) => {
        const categoryName = normalizeCategory(
          resource.category
        );

        const category = categoryLists.get(categoryName);

        if (!category) {
          console.warn(
            'SAIFNEX: Category not found:',
            resource.category
          );

          return;
        }

        const resourceCard = createResourceCard(resource);

        category.list.appendChild(resourceCard);
      });

      filterLearningResources();

      if (!data || data.length === 0) {
        setStatus(
          learningStatus,
          'No learning resources available yet.',
          'info'
        );
      }

    } catch (error) {
      console.error(
        'SAIFNEX Learning Hub Error:',
        error
      );

      setStatus(
        learningStatus,
        'Resources could not be loaded. Please check Supabase permissions and table settings.',
        'error'
      );
    }
  };

  // =========================================
  // START LEARNING HUB
  // =========================================

  if (learningSection) {
    initializeCategories();

    // Always start with the normal category overview.
    showCategoryOverview();

    loadLearningResources();
  }

  // =========================================
  // CONTACT FORM
  // =========================================

  const contactForm =
    document.getElementById('contactForm');

  if (contactForm) {
    const submitButton =
      document.getElementById('contactSubmit');

    const contactStatus =
      document.getElementById('contactStatus');

    const originalButtonText = submitButton
      ? submitButton.textContent
      : 'Send Message';

    let isSubmitting = false;

    contactForm.addEventListener(
      'submit',
      async (event) => {
        event.preventDefault();

        if (isSubmitting) return;

        if (!contactForm.reportValidity()) {
          return;
        }

        if (!supabaseClient) {
          setStatus(
            contactStatus,
            'Contact form is not configured yet.',
            'error'
          );

          return;
        }

        const formData = new FormData(contactForm);

        const messageData = {
          full_name: String(
            formData.get('full_name') || ''
          ).trim(),

          email: String(
            formData.get('email') || ''
          ).trim(),

          subject: String(
            formData.get('subject') || ''
          ).trim(),

          message: String(
            formData.get('message') || ''
          ).trim()
        };

        if (
          !messageData.full_name ||
          !messageData.email ||
          !messageData.subject ||
          !messageData.message
        ) {
          setStatus(
            contactStatus,
            'Please complete all required fields.',
            'error'
          );

          return;
        }

        isSubmitting = true;

        if (submitButton) {
          submitButton.disabled = true;
          submitButton.textContent = 'Sending...';
        }

        setStatus(
          contactStatus,
          'Sending your message...',
          'info'
        );

        try {
          const { error } = await supabaseClient
            .from('contacts')
            .insert([messageData]);

          if (error) {
            throw error;
          }

          contactForm.reset();

          setStatus(
            contactStatus,
            'Your message has been sent successfully!',
            'success'
          );

        } catch (error) {
          console.error(
            'SAIFNEX Contact Error:',
            error
          );

          setStatus(
            contactStatus,
            'Message could not be sent. Please try again.',
            'error'
          );

        } finally {
          isSubmitting = false;

          if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = originalButtonText;
          }
        }
      }
    );
  }

})();
