
'use strict';

(() => {
  // =====================================================
  // SAIFNEX — CREATE BEYOND LIMITS
  // MAIN WEBSITE SCRIPT
  // Existing Features + Movies + AI Learning + Details
  // =====================================================

  // 1. SUPABASE CONFIGURATION
  // -----------------------------------------------------

  const SUPABASE_URL =
    'https://gfzprrxixfmgqrcogbbv.supabase.co';

  const SUPABASE_PUBLISHABLE_KEY =
    'sb_publishable_yi1kfV-hhuQIRJd8YgLTHw_8x44Osse';

  const RESOURCE_TABLE = 'learning_resources';

  const RESOURCE_COLUMNS =
    'id, created_at, title, category, subcategory, description, resource_url, resource_type, image_url';

  const MOVIE_SUBCATEGORIES = [
    { name: 'Hollywood Movies', aliases: ['Hollywood', 'Hollywood Movies'], icon: '🇺🇸' },
    { name: 'Bollywood Movies', aliases: ['Bollywood', 'Bollywood Movies'], icon: '🇮🇳' },
    { name: 'Lollywood Movies', aliases: ['Lollywood', 'Lollywood Movies'], icon: '🇵🇰' },
    { name: 'Punjabi Movies', aliases: ['Punjabi', 'Punjabi Movies'], icon: '🥁' },
    { name: 'Funny Movies', aliases: ['Funny Movies', 'Comedy Movies'], icon: '🎭' },
    { name: 'Web Series', aliases: ['Web Series', 'Webseries'], icon: '🎬' },
    { name: 'Asian Movies', aliases: ['Asian Movies', 'Asian'], icon: '🌏' },
    { name: 'Animated Movies', aliases: ['Animated Movies', 'Animation'], icon: '🎨' }
  ];

  const AI_SUBCATEGORIES = [
    { name: 'AI Free Courses', icon: '🤖' },
    { name: 'AI Tools & Tutorials', icon: '🛠️' }
  ];

  const LEGACY_CATEGORIES = [
    'Notes & PDFs',
    'Learning',
    'Video Editing',
    'Movies',
    'Technology & Tools',
    'Tips & Resources'
  ];

  const ALL_CATEGORIES = [
    ...LEGACY_CATEGORIES,
    'AI Learning'
  ];

  let supabaseClient = null;

  try {
    if (
      window.supabase &&
      typeof window.supabase.createClient === 'function'
    ) {
      supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
      );
    }
  } catch (error) {
    console.error('SAIFNEX Supabase Error:', error);
  }

  // 2. GENERAL HELPERS
  // -----------------------------------------------------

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

  const isMoviesCategory = (value) =>
    normalizeCategory(value) === 'movies';

  const isAILearningCategory = (value) =>
    normalizeCategory(value) === 'ai learning';

  const getMovieSubcategory = (value) => {
    const normalized = normalizeCategory(value);

    return MOVIE_SUBCATEGORIES.find((item) =>
      item.aliases.some(
        (alias) => normalizeCategory(alias) === normalized
      )
    ) || null;
  };

  const getSubcategoryDisplayName = (value, category) => {
    if (isMoviesCategory(category)) {
      const movie = getMovieSubcategory(value);

      if (movie) return `${movie.icon} ${movie.name}`;
    }

    if (isAILearningCategory(category)) {
      const ai = AI_SUBCATEGORIES.find(
        (item) => normalizeCategory(item.name) === normalizeCategory(value)
      );

      if (ai) return `${ai.icon} ${ai.name}`;
    }

    return value || '';
  };

  // 3. GOOGLE DRIVE HELPERS
  // -----------------------------------------------------

  const getGoogleDriveId = (url) => {
    try {
      const parsed = new URL(url);

      if (
        !['drive.google.com', 'docs.google.com']
          .includes(parsed.hostname.toLowerCase())
      ) {
        return null;
      }

      const filePath = parsed.pathname.match(
        /\/file\/d\/([^/]+)/
      );

      const id =
        (filePath && filePath[1]) ||
        parsed.searchParams.get('id') ||
        null;

      return id && /^[a-zA-Z0-9_-]+$/.test(id)
        ? id
        : null;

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

  // 4. YOUTUBE HELPERS
  // -----------------------------------------------------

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

  const getYouTubeVideoId = (url) => {
    try {
      const parsed = new URL(url);
      const hostname = parsed.hostname.toLowerCase();

      let id = '';

      if (
        hostname === 'youtu.be' ||
        hostname === 'www.youtu.be'
      ) {
        id = parsed.pathname.split('/').filter(Boolean)[0] || '';

      } else if (parsed.pathname === '/watch') {
        id = parsed.searchParams.get('v') || '';

      } else {
        const match = parsed.pathname.match(
          /^\/(?:embed|shorts)\/([^/]+)/
        );

        id = match ? match[1] : '';
      }

      return /^[a-zA-Z0-9_-]{11}$/.test(id)
        ? id
        : null;

    } catch {
      return null;
    }
  };

  const getYouTubeEmbedUrl = (url) => {
    const id = getYouTubeVideoId(url);

    return id
      ? `https://www.youtube.com/embed/${encodeURIComponent(id)}`
      : null;
  };

  const getYouTubeThumbnail = (url) => {
    const id = getYouTubeVideoId(url);

    return id
      ? `https://img.youtube.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`
      : null;
  };

  // 5. RESOURCE TYPE HELPERS
  // -----------------------------------------------------

  const getResourceType = (resource) => {
    const type = normalizeText(resource.resource_type);
    const url = String(resource.resource_url || '');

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

  const getTypeLabel = (type, category) => {
    if (isMoviesCategory(category)) return 'Movie';

    if (isAILearningCategory(category) && type === 'video') {
      return 'AI Video Course';
    }

    const labels = {
      pdf: 'PDF Document',
      video: 'Video',
      website: 'Website Link',
      link: 'Website Link'
    };

    return labels[type] || 'Website Link';
  };

  const getActionLabel = (type, category) => {
    if (isMoviesCategory(category)) return 'Watch Movie';

    if (isAILearningCategory(category) && type === 'video') {
      return 'Play Course';
    }

    if (type === 'pdf') return 'Open PDF';
    if (type === 'video') return 'Watch Video';

    return 'Open Resource';
  };

  // Only genuine direct file URLs are downloadable.
  // External streaming and third-party pages are not downloads.
  const isDirectDownload = (url, type) => {
    if (!url) return false;

    if (isYouTubeUrl(url) || isGoogleDriveUrl(url)) {
      return false;
    }

    return /\.(zip|rar|7z|pdf|mp4|webm|ogg|doc|docx|ppt|pptx|xls|xlsx)(\?|#|$)/i
      .test(url);
  };

  // 6. FOOTER YEAR
  // -----------------------------------------------------

  const yearElement = document.getElementById('year');

  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  // 7. MOBILE NAVIGATION
  // -----------------------------------------------------

  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');

  if (menuToggle && mainNav) {
    const closeMenu = () => {
      mainNav.classList.remove('open');

      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open navigation menu');
    };

    menuToggle.addEventListener('click', () => {
      const open = !mainNav.classList.contains('open');

      mainNav.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', String(open));

      menuToggle.setAttribute(
        'aria-label',
        open ? 'Close navigation menu' : 'Open navigation menu'
      );
    });

    mainNav.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 760) closeMenu();
    });
  }

  // 8. LEARNING HUB ELEMENTS
  // -----------------------------------------------------

  const learningSection = document.getElementById('learning');
  const learningSearch = document.getElementById('learningSearch');
  const learningStatus = document.getElementById('learningStatus');
  const learningCategories = document.getElementById('learningCategories');

  const learningCategoryViews =
    document.getElementById('learningCategoryViews');

  const learningBackButton =
    document.getElementById('learningBackButton');

  const backWrap = learningBackButton
    ? learningBackButton.closest('.learning-back-wrap')
    : null;

  const categoryLists = new Map();

  let categoryCards = [];
  let categoryViews = [];
  let filterButtons = [];

  let selectedCategory = 'all';
  let selectedMovieSubcategory = 'all';
  let selectedAISubcategory = 'all';

  // 9. CATEGORY PAGE MODE
  // -----------------------------------------------------

  const enterCategoryMode = () => {
    document.body.classList.add('category-view-mode');

    if (mainNav && menuToggle) {
      mainNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open navigation menu');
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

  // 10. AI LEARNING CATEGORY AND FILTER
  // -----------------------------------------------------

  const createAILearningCategory = () => {
    if (!learningCategories || !learningCategoryViews) return;

    const existingCard = learningCategories.querySelector(
      '[data-category="ai learning"], [data-category-open="AI Learning"]'
    );

    const existingView = learningCategoryViews.querySelector(
      '[data-category-view="AI Learning"], [data-category="AI Learning"]'
    );

    // Add AI Learning overview card if missing.
    if (!existingCard) {
      const card = document.createElement('article');

      card.className = 'learning-card ai-learning-card';
      card.dataset.category = 'AI Learning';

      card.innerHTML = `
        <div class="learning-card-icon ai-learning-icon" aria-hidden="true">
          <span>🤖</span>
        </div>

        <div class="learning-card-content">
          <h3>AI Learning</h3>
          <p>Explore AI courses, tools and practical tutorials.</p>
        </div>

        <button
          type="button"
          class="learning-card-button"
          data-category-open="AI Learning"
          aria-label="Explore AI Learning">
          Explore AI Learning
        </button>
      `;

      learningCategories.appendChild(card);
    }

    // Add AI Learning view if missing.
    let view = existingView;

    if (!view) {
      view = document.createElement('section');

      view.className = 'learning-category-view ai-learning-view';
      view.dataset.categoryView = 'AI Learning';
      view.hidden = true;

      learningCategoryViews.appendChild(view);
    }

    // Add heading if missing.
    if (!view.querySelector('.learning-category-heading')) {
      const heading = document.createElement('div');

      heading.className = 'learning-category-heading';

      heading.innerHTML = `
        <span aria-hidden="true">🤖</span>
        <h3>AI Learning</h3>
        <p>Free AI courses, useful tools and tutorials.</p>
      `;

      view.prepend(heading);
    }

    // Add AI subcategory filter if missing.
    if (!view.querySelector('.ai-subcategory-filter')) {
      const filter = document.createElement('div');

      filter.className = 'ai-subcategory-filter';

      filter.innerHTML = `
        <button
          type="button"
          class="ai-subcategory-btn active"
          data-ai-subcategory="all"
          aria-pressed="true">
          All AI Resources
        </button>

        <button
          type="button"
          class="ai-subcategory-btn"
          data-ai-subcategory="ai free courses"
          aria-pressed="false">
          🤖 AI Free Courses
        </button>

        <button
          type="button"
          class="ai-subcategory-btn"
          data-ai-subcategory="ai tools & tutorials"
          aria-pressed="false">
          🛠️ AI Tools & Tutorials
        </button>
      `;

      view.appendChild(filter);
    }

    // Ensure resource list exists.
    if (!view.querySelector('.learning-resource-list')) {
      const list = document.createElement('div');

      list.className =
        'learning-resource-list ai-learning-resource-list';

      list.dataset.resourceCategory = 'AI Learning';

      view.appendChild(list);
    }

    // Add AI Learning to the main category filter row.
    const existingFilter = learningSection.querySelector(
      '[data-category-filter="AI Learning"], [data-category-filter="ai learning"]'
    );

    if (!existingFilter) {
      const allFilter = learningSection.querySelector(
        '[data-category-filter="all"]'
      );

      const filterContainer = allFilter
        ? allFilter.parentElement
        : learningSection.querySelector(
            '.learning-filters, .learning-filter-buttons, .filter-buttons'
          );

      if (filterContainer) {
        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'filter-btn';
        button.dataset.categoryFilter = 'AI Learning';
        button.setAttribute('aria-pressed', 'false');
        button.textContent = '🤖 AI Learning';

        filterContainer.appendChild(button);
      }
    }
  };

  // 11. CATEGORY NAME HELPERS
  // -----------------------------------------------------

  const getViewCategoryName = (view) => {
    if (!view) return '';

    const list = view.querySelector('.learning-resource-list');

    return normalizeCategory(
      view.dataset.categoryView ||
      view.dataset.category ||
      (list && list.dataset.resourceCategory) ||
      ''
    );
  };

  const getCardCategoryName = (card) => {
    if (!card) return '';

    const openButton = card.querySelector('[data-category-open]');
    const heading = card.querySelector('h3');

    return normalizeCategory(
      (openButton && openButton.dataset.categoryOpen) ||
      card.dataset.category ||
      (heading && heading.textContent) ||
      ''
    );
  };

  // 12. CATEGORY INITIALIZATION
  // -----------------------------------------------------

  const initializeCategories = () => {
    if (!learningSection) return;

    createAILearningCategory();

    categoryLists.clear();

    categoryCards = learningCategories
      ? Array.from(
          learningCategories.querySelectorAll('.learning-card')
        )
      : [];

    categoryViews = learningCategoryViews
      ? Array.from(
          learningCategoryViews.querySelectorAll('.learning-category-view')
        )
      : [];

    // Capture filters after dynamically adding AI Learning.
    filterButtons = Array.from(
      learningSection.querySelectorAll('.filter-btn')
    );

    categoryViews.forEach((view) => {
      const list = view.querySelector('.learning-resource-list');

      if (!list) {
        console.warn('SAIFNEX: Resource list missing.', view);
        return;
      }

      const categoryName = getViewCategoryName(view);

      if (!categoryName) return;

      let emptyMessage = view.querySelector('.learning-empty');

      if (!emptyMessage) {
        emptyMessage = document.createElement('div');
        emptyMessage.className = 'learning-empty';
        emptyMessage.textContent = 'No resources available yet.';
      }

      if (emptyMessage.parentElement !== list) {
        list.appendChild(emptyMessage);
      }

      setHidden(emptyMessage, true);

      list.querySelectorAll('.learning-resource').forEach((resource) => {
        resource.remove();
      });

      categoryLists.set(categoryName, {
        view,
        list,
        emptyMessage,
        movieFilter: null
      });
    });
  };

  // 13. MOVIE SUBCATEGORY FILTER
  // -----------------------------------------------------

  const createMovieSubcategoryFilter = (category) => {
    if (!category || category.movieFilter) return;

    const existing = category.view.querySelector(
      '.movie-subcategory-filter'
    );

    if (existing) {
      category.movieFilter = existing;
      return;
    }

    const filter = document.createElement('div');

    filter.className = 'movie-subcategory-filter';
    filter.setAttribute('aria-label', 'Movie categories');

    const heading = document.createElement('p');

    heading.className = 'movie-filter-heading';
    heading.textContent = 'Explore Movie Categories';

    const buttonsWrap = document.createElement('div');

    buttonsWrap.className = 'movie-subcategory-buttons';

    const options = [
      { name: 'All Movies', value: 'all', icon: '🎬' },
      ...MOVIE_SUBCATEGORIES.map((item) => ({
        name: item.name,
        value: normalizeCategory(item.name),
        icon: item.icon
      }))
    ];

    options.forEach((item, index) => {
      const button = document.createElement('button');

      button.type = 'button';
      button.className = 'movie-subcategory-btn';

      if (index === 0) button.classList.add('active');

      button.textContent = `${item.icon} ${item.name}`;
      button.dataset.movieSubcategory = item.value;

      button.setAttribute('aria-pressed', String(index === 0));

      buttonsWrap.appendChild(button);
    });

    filter.append(heading, buttonsWrap);

    category.list.parentElement.insertBefore(filter, category.list);

    filter.addEventListener('click', (event) => {
      const button = event.target.closest('[data-movie-subcategory]');

      if (!button) return;

      selectedMovieSubcategory =
        button.dataset.movieSubcategory || 'all';

      filter.querySelectorAll('[data-movie-subcategory]').forEach((item) => {
        const active =
          item.dataset.movieSubcategory === selectedMovieSubcategory;

        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });

      filterLearningResources();
    });

    category.movieFilter = filter;
  };

  // 14. AI SUBCATEGORY FILTER
  // -----------------------------------------------------

  const initializeAISubcategoryFilter = () => {
    const category = categoryLists.get('ai learning');

    if (!category) return;

    const filter = category.view.querySelector(
      '.ai-subcategory-filter'
    );

    if (!filter || filter.dataset.initialized === 'true') return;

    filter.dataset.initialized = 'true';

    filter.addEventListener('click', (event) => {
      const button = event.target.closest('[data-ai-subcategory]');

      if (!button) return;

      selectedAISubcategory =
        normalizeCategory(button.dataset.aiSubcategory || 'all');

      filter.querySelectorAll('[data-ai-subcategory]').forEach((item) => {
        const active =
          normalizeCategory(item.dataset.aiSubcategory) ===
          selectedAISubcategory;

        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });

      filterLearningResources();
    });
  };

  const resetAISubcategoryFilter = () => {
    const category = categoryLists.get('ai learning');

    if (!category) return;

    const filter = category.view.querySelector(
      '.ai-subcategory-filter'
    );

    if (!filter) return;

    filter.querySelectorAll('[data-ai-subcategory]').forEach((button) => {
      const active =
        normalizeCategory(button.dataset.aiSubcategory) === 'all';

      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  };

  // 15. RESOURCE POSTER
  // -----------------------------------------------------

  const createResourcePoster = (resource, type) => {
    const imageUrl =
      safeUrl(resource.image_url) ||
      (type === 'video'
        ? getYouTubeThumbnail(resource.resource_url)
        : null);

    const wrapper = document.createElement('div');

    wrapper.className = 'resource-poster-wrap';

    if (imageUrl) {
      const image = document.createElement('img');

      image.className = 'resource-poster';
      image.src = imageUrl;
      image.alt = `${resource.title || 'Resource'} poster`;
      image.loading = 'lazy';
      image.decoding = 'async';

      image.addEventListener('error', () => {
        wrapper.classList.add('resource-poster-unavailable');
        image.remove();
      }, { once: true });

      wrapper.appendChild(image);

    } else {
      const placeholder = document.createElement('div');

      placeholder.className = 'resource-poster-placeholder';

      const icon = document.createElement('span');
      icon.className = 'resource-poster-icon';

      icon.textContent =
        isMoviesCategory(resource.category)
          ? '▶'
          : type === 'pdf'
            ? 'PDF'
            : type === 'video'
              ? '▶'
              : 'SN';

      const label = document.createElement('span');

      label.className = 'resource-poster-placeholder-text';

      label.textContent =
        isMoviesCategory(resource.category)
          ? 'MOVIE'
          : type === 'pdf'
            ? 'DOCUMENT'
            : type === 'video'
              ? 'VIDEO RESOURCE'
              : 'LEARNING RESOURCE';

      placeholder.append(icon, label);
      wrapper.appendChild(placeholder);
    }

    return wrapper;
  };

  // 16. RESOURCE DETAIL VIEW
  // -----------------------------------------------------

  let detailOverlay = null;

  const closeResourceDetails = () => {
    if (!detailOverlay) return;

    detailOverlay.remove();
    detailOverlay = null;

    document.body.classList.remove('resource-detail-open');
  };

  const createResourcePreview = (resource, type, url) => {
    const wrapper = document.createElement('div');

    wrapper.className = 'resource-detail-preview';

    if (type === 'pdf') {
      const frame = document.createElement('iframe');

      frame.src = getDisplayUrl(url);
      frame.title = resource.title || 'PDF Preview';
      frame.loading = 'lazy';

      wrapper.appendChild(frame);

    } else if (type === 'video') {
      const youtube = getYouTubeEmbedUrl(url);

      if (youtube || isGoogleDriveUrl(url)) {
        const frame = document.createElement('iframe');

        frame.src = youtube || getDisplayUrl(url);
        frame.title = resource.title || 'Video Preview';
        frame.loading = 'lazy';

        frame.setAttribute(
          'allow',
          'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
        );

        frame.setAttribute('allowfullscreen', '');

        wrapper.appendChild(frame);

      } else {
        const video = document.createElement('video');

        video.src = url;
        video.controls = true;
        video.preload = 'metadata';
        video.playsInline = true;

        wrapper.appendChild(video);
      }

    } else if (isMoviesCategory(resource.category)) {
      const poster = safeUrl(resource.image_url);

      if (poster) {
        const image = document.createElement('img');

        image.src = poster;
        image.alt = `${resource.title || 'Movie'} poster`;

        wrapper.appendChild(image);
      }
    }

    return wrapper;
  };

  const showResourceDetails = (resource) => {
    closeResourceDetails();

    const type = getResourceType(resource);
    const url = safeUrl(resource.resource_url);

    detailOverlay = document.createElement('div');

    detailOverlay.className = 'resource-detail-overlay';
    detailOverlay.setAttribute('role', 'dialog');
    detailOverlay.setAttribute('aria-modal', 'true');
    detailOverlay.setAttribute(
      'aria-label',
      resource.title || 'Resource details'
    );

    const panel = document.createElement('div');

    panel.className = 'resource-detail-panel';

    const closeButton = document.createElement('button');

    closeButton.type = 'button';
    closeButton.className = 'resource-detail-close';
    closeButton.textContent = '✕';
    closeButton.setAttribute('aria-label', 'Close details');

    closeButton.addEventListener('click', closeResourceDetails);

    const content = document.createElement('div');

    content.className = 'resource-detail-content';

    if (url) {
      content.appendChild(
        createResourcePreview(resource, type, url)
      );
    }

    const heading = document.createElement('h2');

    heading.textContent = resource.title || 'Untitled Resource';

    const description = document.createElement('p');

    description.className = 'resource-detail-description';

    description.textContent =
      resource.description || 'Explore this useful SAIFNEX resource.';

    const category = document.createElement('p');

    category.className = 'resource-detail-category';

    category.textContent =
      `${resource.category || 'Learning Resource'}${
        resource.subcategory
          ? ' • ' + getSubcategoryDisplayName(
              resource.subcategory,
              resource.category
            )
          : ''
      }`;

    content.append(heading, category, description);

    const actions = document.createElement('div');

    actions.className = 'resource-detail-actions';

    if (url) {
      const openButton = document.createElement('a');

      openButton.className = 'resource-link';
      openButton.href = url;
      openButton.target = '_blank';
      openButton.rel = 'noopener noreferrer';
      openButton.textContent = getActionLabel(type, resource.category);

      actions.appendChild(openButton);

      if (isDirectDownload(url, type)) {
        const downloadButton = document.createElement('a');

        downloadButton.className = 'resource-download-link';
        downloadButton.href = url;
        downloadButton.download = '';
        downloadButton.textContent = '⬇ Download File';

        actions.appendChild(downloadButton);
      }
    }

    content.appendChild(actions);

    panel.append(closeButton, content);
    detailOverlay.appendChild(panel);

    detailOverlay.addEventListener('click', (event) => {
      if (event.target === detailOverlay) {
        closeResourceDetails();
      }
    });

    document.body.appendChild(detailOverlay);
    document.body.classList.add('resource-detail-open');

    closeButton.focus();
  };

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && detailOverlay) {
      closeResourceDetails();
    }
  });

  // 17. RESOURCE CARD
  // -----------------------------------------------------

  const createResourceCard = (resource) => {
    const article = document.createElement('article');

    article.className = 'learning-resource';

    const type = getResourceType(resource);
    const category = resource.category || '';

    article.dataset.resourceCategory = normalizeCategory(category);

    article.dataset.resourceSubcategory =
      normalizeCategory(resource.subcategory || '');

    article.appendChild(createResourcePoster(resource, type));

    const content = document.createElement('div');

    content.className = 'resource-card-content';

    const title = document.createElement('h4');

    title.className = 'resource-title';
    title.textContent = resource.title || 'Untitled Resource';

    const description = document.createElement('p');

    description.className = 'resource-description';

    description.textContent =
      resource.description || 'Explore this useful resource.';

    const meta = document.createElement('div');

    meta.className = 'resource-meta';

    const typeLabel = document.createElement('span');

    typeLabel.className = 'resource-type';
    typeLabel.textContent = getTypeLabel(type, category);

    meta.appendChild(typeLabel);

    if (resource.subcategory) {
      const subcategory = document.createElement('span');

      subcategory.className = 'resource-subcategory';

      subcategory.textContent =
        getSubcategoryDisplayName(resource.subcategory, category);

      meta.appendChild(subcategory);
    }

    content.append(title, description, meta);

    article.appendChild(content);

    const url = safeUrl(resource.resource_url);

    if (!url) {
      const error = document.createElement('p');

      error.className = 'resource-error';
      error.textContent = 'This resource does not have a valid URL.';

      article.appendChild(error);

      return article;
    }

    const actions = document.createElement('div');

    actions.className = 'resource-actions';

    const detailsButton = document.createElement('button');

    detailsButton.type = 'button';
    detailsButton.className = 'resource-details-button';
    detailsButton.textContent = 'View Details';

    detailsButton.addEventListener('click', () => {
      showResourceDetails(resource);
    });

    actions.appendChild(detailsButton);

    const openLink = document.createElement('a');

    openLink.className = 'resource-link';
    openLink.href = url;
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';
    openLink.textContent = getActionLabel(type, category);

    actions.appendChild(openLink);

    if (isDirectDownload(url, type)) {
      const downloadLink = document.createElement('a');

      downloadLink.className = 'resource-download-link';
      downloadLink.href = url;
      downloadLink.download = '';
      downloadLink.textContent = '⬇ Download';

      actions.appendChild(downloadLink);
    }

    article.appendChild(actions);

    return article;
  };

  // 18. FILTER BUTTON STATE
  // -----------------------------------------------------

  const updateFilterButtons = (activeCategory) => {
    filterButtons.forEach((button) => {
      const buttonCategory = normalizeCategory(
        button.dataset.categoryFilter || 'all'
      );

      const active = buttonCategory === activeCategory;

      button.classList.toggle('active', active);

      button.setAttribute('aria-pressed', String(active));
    });
  };

  // 19. SEARCH AND RESOURCE FILTERING
  // -----------------------------------------------------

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

        let matchesSubcategory = true;

        if (isMoviesCategory(categoryName)) {
          if (selectedMovieSubcategory !== 'all') {
            const selectedMovie = MOVIE_SUBCATEGORIES.find(
              (movie) =>
                normalizeCategory(movie.name) ===
                selectedMovieSubcategory
            );

            matchesSubcategory = Boolean(
              selectedMovie &&
              selectedMovie.aliases.some(
                (alias) =>
                  normalizeCategory(alias) ===
                  resource.dataset.resourceSubcategory
              )
            );
          }
        }

        if (
          isAILearningCategory(categoryName) &&
          selectedAISubcategory !== 'all'
        ) {
          matchesSubcategory =
            resource.dataset.resourceSubcategory ===
            selectedAISubcategory;
        }

        const visible = matchesSearch && matchesSubcategory;

        setHidden(resource, !visible);

        if (visible) matchingResources++;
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

    // CATEGORY CARD VISIBILITY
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
        (resource) => !resource.hidden
      );

      const heading = card.querySelector('h3');

      const headingMatches = Boolean(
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

    // SEARCH OVERVIEW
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
        ).some((resource) => !resource.hidden);

        setHidden(view, !hasMatches);
      });

    } else if (!searchText && selectedCategory === 'all') {
      setHidden(learningCategories, false);
      setHidden(learningCategoryViews, true);
      setHidden(backWrap, true);
    }

    if (searchText) {
      setStatus(
        learningStatus,
        visibleResources
          ? `${visibleResources} matching resource(s) found in ${matchingCategories} categor(ies).`
          : 'No matching resources found.',
        'info'
      );

    } else {
      setStatus(
        learningStatus,
        `${visibleResources} learning resource(s) available.`,
        'info'
      );
    }
  };

  // 20. SHOW CATEGORY VIEW
  // -----------------------------------------------------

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

    selectedMovieSubcategory = 'all';
    selectedAISubcategory = 'all';

    enterCategoryMode();

    setHidden(learningCategories, true);
    setHidden(learningCategoryViews, false);

    categoryViews.forEach((view) => {
      setHidden(view, getViewCategoryName(view) !== normalized);
    });

    setHidden(backWrap, false);

    updateFilterButtons(normalized);
    resetAISubcategoryFilter();

    if (isMoviesCategory(normalized) && category.movieFilter) {
      const allButton = category.movieFilter.querySelector(
        '[data-movie-subcategory="all"]'
      );

      if (allButton) {
        allButton.click();
      } else {
        filterLearningResources();
      }

    } else {
      filterLearningResources();
    }

    scrollToLearningSection();
  };

  // 21. SHOW CATEGORY OVERVIEW
  // -----------------------------------------------------

  const showCategoryOverview = () => {
    exitCategoryMode();

    selectedCategory = 'all';
    selectedMovieSubcategory = 'all';
    selectedAISubcategory = 'all';

    setHidden(learningCategories, false);
    setHidden(learningCategoryViews, true);
    setHidden(backWrap, true);

    categoryViews.forEach((view) => {
      setHidden(view, true);
    });

    updateFilterButtons('all');
    resetAISubcategoryFilter();

    filterLearningResources();
  };

  // 22. CATEGORY EVENTS
  // -----------------------------------------------------

  if (learningSection) {
    filterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const categoryName = normalizeCategory(
          button.dataset.categoryFilter || 'all'
        );

        if (categoryName === 'all') {
          if (learningSearch) learningSearch.value = '';

          showCategoryOverview();
          return;
        }

        if (learningSearch) {
          learningSearch.value = '';
        }

        showCategoryView(categoryName);
      });
    });

    learningSection
      .querySelectorAll('[data-category-open]')
      .forEach((button) => {
        button.addEventListener('click', () => {
          showCategoryView(button.dataset.categoryOpen);
        });
      });
  }

  // 23. BACK BUTTON
  // -----------------------------------------------------

  if (learningBackButton) {
    learningBackButton.addEventListener('click', () => {
      if (learningSearch) learningSearch.value = '';

      showCategoryOverview();
      scrollToLearningSection();
    });
  }

  // 24. SEARCH EVENTS
  // -----------------------------------------------------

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

  // 25. LOAD RESOURCES FROM SUPABASE
  // -----------------------------------------------------

  const loadLearningResources = async () => {
    if (!learningSection) return;

    if (!supabaseClient) {
      setStatus(
        learningStatus,
        'Supabase configuration is incomplete. Check the Publishable Key.',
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

      if (error) throw error;

      (data || []).forEach((resource) => {
        const categoryName = normalizeCategory(resource.category);

        const category = categoryLists.get(categoryName);

        if (!category) {
          console.warn(
            'SAIFNEX: Category view not found for resource:',
            resource.category
          );

          return;
        }

        category.list.appendChild(
          createResourceCard(resource)
        );
      });

      const moviesCategory = categoryLists.get('movies');

      if (moviesCategory) {
        createMovieSubcategoryFilter(moviesCategory);
      }

      initializeAISubcategoryFilter();

      filterLearningResources();

      if (!data || data.length === 0) {
        setStatus(
          learningStatus,
          'No learning resources available yet.',
          'info'
        );
      }

    } catch (error) {
      console.error('SAIFNEX Learning Hub Error:', error);

      setStatus(
        learningStatus,
        'Resources could not be loaded. Please check the resource table settings.',
        'error'
      );
    }
  };

  // 26. START LEARNING HUB
  // -----------------------------------------------------

  if (learningSection) {
    initializeCategories();
    initializeAISubcategoryFilter();
    showCategoryOverview();
    loadLearningResources();
  }

  // 27. CONTACT FORM
  // -----------------------------------------------------

  const contactForm = document.getElementById('contactForm');

  if (contactForm) {
    const submitButton =
      document.getElementById('contactSubmit');

    const contactStatus =
      document.getElementById('contactStatus');

    const originalButtonText = submitButton
      ? submitButton.textContent
      : 'Send Message';

    let isSubmitting = false;

    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (isSubmitting) return;

      if (!contactForm.reportValidity()) return;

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

        if (error) throw error;

        contactForm.reset();

        setStatus(
          contactStatus,
          'Your message has been sent successfully!',
          'success'
        );

      } catch (error) {
        console.error('SAIFNEX Contact Error:', error);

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
    });
  }

  // 28. INITIALIZATION COMPLETE
  // -----------------------------------------------------

  console.info(
    'SAIFNEX updated website script initialized successfully.'
  );

})();
