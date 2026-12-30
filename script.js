'use strict';

(() => {
  // =========================================
  // SAIFNEX CONFIGURATION
  // =========================================

  const SUPABASE_URL =
    'https://gfzprrxixfmgqrcogbbv.supabase.co';

  // یہاں admin.js والی اپنی موجودہ Publishable Key رکھیں۔
  const SUPABASE_PUBLISHABLE_KEY =
    'sb_publishable_yi1kfV-hhuQIRJd8YgLTHw_8x44Osse';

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

  const safeUrl = (value) => {
    try {
      const url = new URL(String(value || '').trim());

      if (!['https:', 'http:'].includes(url.protocol)) {
        return null;
      }

      if (url.username || url.password) return null;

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

      if (!parsed.hostname.includes('drive.google.com')) {
        return null;
      }

      const filePath = parsed.pathname.match(/\/file\/d\/([^/]+)/);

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
      return `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview`;
    }

    return url;
  };

  const isGoogleDriveUrl = (url) =>
    Boolean(getGoogleDriveId(url));

  const isYouTubeUrl = (url) =>
    /youtube\.com|youtu\.be/i.test(url);

  const getYouTubeEmbedUrl = (url) => {
    try {
      const parsed = new URL(url);
      let id = '';

      if (parsed.hostname.includes('youtu.be')) {
        id = parsed.pathname.slice(1);
      } else if (parsed.pathname.includes('/watch')) {
        id = parsed.searchParams.get('v') || '';
      } else {
        const match = parsed.pathname.match(/\/(?:embed|shorts)\/([^/]+)/);
        id = match ? match[1] : '';
      }

      return id
        ? `https://www.youtube.com/embed/${encodeURIComponent(id)}`
        : null;
    } catch {
      return null;
    }
  };

  // =========================================
  // RESOURCE TYPE
  // =========================================

  const getResourceType = (resource) => {
    const type = normalizeText(resource.resource_type);
    const mime = normalizeText(resource.mime_type);
    const name = normalizeText(resource.file_name);
    const url = normalizeText(resource.resource_url);

    if (
      type === 'video' ||
      mime.startsWith('video/') ||
      /\.(mp4|webm|ogg)(\?|$)/i.test(url) ||
      /\.(mp4|webm|ogg)$/i.test(name)
    ) return 'video';

    if (
      type === 'pdf' ||
      mime === 'application/pdf' ||
      /\.pdf(\?|$)/i.test(url) ||
      /\.pdf$/i.test(name)
    ) return 'pdf';

    if (
      type === 'image' ||
      mime.startsWith('image/') ||
      /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url)
    ) return 'image';

    if (
      type === 'document' ||
      /\.(doc|docx)$/i.test(name)
    ) return 'document';

    return type || 'website';
  };

  const getTypeLabel = (type) => {
    const labels = {
      pdf: 'PDF Document',
      video: 'Video',
      image: 'Image',
      document: 'Document',
      website: 'Website Link',
      link: 'Website Link',
      article: 'Article',
      tool: 'Tool'
    };

    return labels[type] || 'Resource';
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

  // =========================================
  // LEARNING HUB
  // =========================================

  const learningSection = document.getElementById('learning');
  const learningSearch = document.getElementById('learningSearch');
  const learningStatus = document.getElementById('learningStatus');

  const categoryContainer = learningSection
    ? learningSection.querySelector('.learning-category-cards')
    : null;

  // دونوں کلاسز سپورٹ ہوں گی تاکہ HTML selector کی غلطی نہ ہو۔
  const categoryCards = categoryContainer
    ? Array.from(
        categoryContainer.querySelectorAll(
          ':scope > .learning-card, :scope > .card'
        )
      )
    : [];

  let selectedCategory = 'all';

  const categoryLists = new Map();

  // =========================================
  // CREATE EMPTY CATEGORY MESSAGE
  // =========================================

  const createEmptyMessage = () => {
    const message = document.createElement('div');

    message.className = 'learning-empty-message';
    message.textContent = 'No media uploaded yet. New resources will appear here.';

    return message;
  };

  // =========================================
  // CREATE RESOURCE ACTIONS
  // =========================================

  const createResourceActions = (url, type, fileName) => {
    const actions = document.createElement('div');
    actions.className = 'resource-actions';

    const openLink = document.createElement('a');
    openLink.className = 'resource-link';
    openLink.href = getDisplayUrl(url);
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';

    openLink.textContent =
      type === 'pdf' ? 'Open PDF' :
      type === 'video' ? 'Watch Video' :
      type === 'image' ? 'View Image' :
      'Open Resource';

    actions.appendChild(openLink);

    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'resource-copy-link';
    copyButton.textContent = 'Copy Link';

    copyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url);
        copyButton.textContent = 'Copied!';

        setTimeout(() => {
          copyButton.textContent = 'Copy Link';
        }, 1800);
      } catch {
        copyButton.textContent = 'Copy failed';

        setTimeout(() => {
          copyButton.textContent = 'Copy Link';
        }, 1800);
      }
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
    title.textContent = resource.title || 'Untitled Resource';

    const description = document.createElement('p');
    description.textContent =
      resource.description || 'Explore this useful resource.';

    const type = getResourceType(resource);

    const typeLabel = document.createElement('p');
    typeLabel.className = 'resource-type';
    typeLabel.textContent = `Resource Type: ${getTypeLabel(type)}`;

    article.append(title, description, typeLabel);

    const url = safeUrl(resource.resource_url);

    if (!url) {
      const error = document.createElement('p');
      error.textContent = 'This resource does not have a valid URL.';
      article.appendChild(error);
      return article;
    }

    const driveUrl = isGoogleDriveUrl(url);
    const youtubeUrl = isYouTubeUrl(url);

    // PDF PREVIEW
    if (type === 'pdf') {
      const preview = document.createElement('iframe');

      preview.className = 'learning-resource-pdf';
      preview.src = getDisplayUrl(url);
      preview.title = resource.title || 'PDF Preview';
      preview.loading = 'lazy';

      preview.setAttribute('allow', 'autoplay');

      article.appendChild(preview);
    }

    // VIDEO
    else if (type === 'video') {
      if (driveUrl || youtubeUrl) {
        const preview = document.createElement('iframe');

        preview.className = 'learning-resource-video-frame';
        preview.src = driveUrl
          ? getDisplayUrl(url)
          : getYouTubeEmbedUrl(url);

        preview.title = resource.title || 'Video Player';
        preview.loading = 'lazy';

        preview.setAttribute(
          'allow',
          'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
        );

        preview.setAttribute('allowfullscreen', '');

        article.appendChild(preview);
      } else {
        const video = document.createElement('video');

        video.className = 'learning-resource-video';
        video.controls = true;
        video.preload = 'metadata';
        video.playsInline = true;
        video.src = url;

        article.appendChild(video);
      }
    }

    // IMAGE
    else if (type === 'image') {
      const image = document.createElement('img');

      image.className = 'learning-resource-image';
      image.src = url;
      image.alt = resource.title || 'Resource image';
      image.loading = 'lazy';

      article.appendChild(image);
    }

    article.appendChild(
      createResourceActions(url, type, resource.file_name)
    );

    return article;
  };

  // =========================================
  // CATEGORY INITIALIZATION
  // =========================================

  const initializeCategories = () => {
    categoryLists.clear();

    categoryCards.forEach((card) => {
      const heading = card.querySelector('h3');

      if (!heading) return;

      const categoryName = normalizeCategory(
        card.dataset.category || heading.textContent
      );

      let list = card.querySelector('.learning-resource-list');

      if (!list) {
        list = document.createElement('div');
        list.className = 'learning-resource-list';
        card.appendChild(list);
      }

      list.replaceChildren();

      const emptyMessage = createEmptyMessage();
      list.appendChild(emptyMessage);

      categoryLists.set(categoryName, {
        card,
        list,
        emptyMessage
      });
    });
  };

  // =========================================
  // SEARCH AND CATEGORY FILTER
  // =========================================

  const filterLearningResources = () => {
    if (!learningSection) return;

    const searchText = normalizeText(
      learningSearch ? learningSearch.value : ''
    );

    let visibleResources = 0;
    let visibleCategories = 0;

    categoryLists.forEach((item, categoryName) => {
      const matchesCategory =
        selectedCategory === 'all' ||
        categoryName === selectedCategory;

      const resources = Array.from(
        item.list.querySelectorAll('.learning-resource')
      );

      let matchingResources = 0;

      resources.forEach((resource) => {
        const matchesSearch =
          !searchText ||
          normalizeText(resource.textContent).includes(searchText);

        const show = matchesCategory && matchesSearch;

        resource.hidden = !show;

        if (show) {
          matchingResources++;
          visibleResources++;
        }
      });

      const empty = resources.length === 0;

      item.emptyMessage.hidden = !(
        empty &&
        matchesCategory &&
        !searchText
      );

      const heading = item.card.querySelector('h3');

      const cardText = normalizeText(
        heading ? heading.textContent : ''
      );

      const categoryMatchesSearch =
        !searchText ||
        cardText.includes(searchText) ||
        matchingResources > 0;

      const showCategory =
        matchesCategory &&
        categoryMatchesSearch;

      item.card.hidden = !showCategory;

      if (showCategory) visibleCategories++;
    });

    if (searchText) {
      setStatus(
        learningStatus,
        `${visibleResources} matching resource(s) found in ${visibleCategories} categor(ies).`,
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

  // =========================================
  // LOAD RESOURCES FROM SUPABASE
  // =========================================

  const loadLearningResources = async () => {
    if (!learningSection) return;

    initializeCategories();

    if (!supabaseClient) {
      setStatus(
        learningStatus,
        'Supabase configuration is incomplete. Please check the Publishable Key.',
        'error'
      );

      filterLearningResources();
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
          'id, title, category, description, resource_url, resource_type, created_at, file_name, mime_type, is_published'
        )
        .eq('is_published', true)
        .order('created_at', { ascending: false });

      if (error) throw error;

      (data || []).forEach((resource) => {
        const categoryName = normalizeCategory(resource.category);
        const category = categoryLists.get(categoryName);

        if (!category) {
          console.warn(
            'SAIFNEX: Category not found:',
            resource.category
          );
          return;
        }

        category.list.appendChild(
          createResourceCard(resource)
        );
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
      console.error('SAIFNEX Learning Hub Error:', error);

      setStatus(
        learningStatus,
        'Resources could not be loaded. Please check Supabase permissions and table settings.',
        'error'
      );
    }
  };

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
  // CATEGORY FILTER BUTTONS
  // =========================================

  if (learningSection) {
    const filterButtons = learningSection.querySelectorAll(
      '.learning-filter'
    );

    filterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        selectedCategory = normalizeCategory(
          button.dataset.categoryFilter || 'all'
        );

        filterButtons.forEach((item) => {
          const active = item === button;

          item.classList.toggle('active', active);
          item.setAttribute('aria-pressed', String(active));
        });

        filterLearningResources();
      });
    });
  }

  loadLearningResources();

  // =========================================
  // CONTACT FORM
  // =========================================

  const contactForm = document.getElementById('contactForm');

  if (contactForm) {
    const submitButton = document.getElementById('contactSubmit');
    const contactStatus = document.getElementById('contactStatus');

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

      setStatus(contactStatus, 'Sending your message...', 'info');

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

})();
