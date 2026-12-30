
'use strict';

(() => {

  // =====================================
  // SAIFNEX SUPABASE CONFIGURATION
  // =====================================

  const SUPABASE_URL =
    'https://gfzprrxixfmgqrcogbbv.supabase.co';

  // Add your existing Supabase Publishable Key locally.
  const SUPABASE_PUBLISHABLE_KEY =
    'PASTE_YOUR_EXISTING_PUBLISHABLE_KEY_HERE';

  // =====================================
  // SUPABASE INITIALIZATION
  // =====================================

  let supabaseClient = null;

  const configIsReady = (() => {
    try {
      const url = new URL(SUPABASE_URL);

      return (
        url.protocol === 'https:' &&
        url.hostname.endsWith('.supabase.co') &&
        SUPABASE_PUBLISHABLE_KEY.trim() !== '' &&
        !SUPABASE_PUBLISHABLE_KEY.includes('YOUR_') &&
        !SUPABASE_PUBLISHABLE_KEY.includes('PASTE_')
      );

    } catch {
      return false;
    }
  })();

  if (configIsReady && window.supabase) {
    try {
      supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
      );

    } catch (error) {
      console.error(
        'SAIFNEX Supabase Initialization Error:',
        error
      );
    }
  }

  // =====================================
  // COMMON HELPERS
  // =====================================

  const normalizeText = (value) => {
    return String(value || '')
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  };

  const setStatus = (
    element,
    message,
    type = 'info'
  ) => {

    if (!element) return;

    element.textContent = message;
    element.dataset.type = type;

  };

  // =====================================
  // SAFE RESOURCE URL
  // =====================================

  const getSafeResourceUrl = (value) => {

    if (!value) return null;

    try {

      const url = new URL(value);

      if (
        url.protocol !== 'https:' &&
        url.protocol !== 'http:'
      ) {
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

  // =====================================
  // RESOURCE TYPE LABELS
  // =====================================

  const getResourceTypeLabel = (type) => {

    const value = normalizeText(type);

    const labels = {
      website: 'Website Link',
      link: 'Website Link',
      pdf: 'PDF Document',
      video: 'Video',
      article: 'Article',
      document: 'Document',
      tool: 'Tool',
      image: 'Image'
    };

    return labels[value] || 'Resource';

  };

  // =====================================
  // RESOURCE TYPE DETECTION
  // =====================================

  const getResourceDisplayType = (resource) => {

    const type = normalizeText(
      resource.resource_type
    );

    const mime = normalizeText(
      resource.mime_type
    );

    const fileName = normalizeText(
      resource.file_name
    );

    if (
      type === 'video' ||
      mime.startsWith('video/') ||
      /\.(mp4|webm)$/i.test(fileName)
    ) {
      return 'video';
    }

    if (
      type === 'image' ||
      mime.startsWith('image/') ||
      /\.(jpg|jpeg|png|webp)$/i.test(fileName)
    ) {
      return 'image';
    }

    if (
      type === 'pdf' ||
      mime === 'application/pdf' ||
      /\.pdf$/i.test(fileName)
    ) {
      return 'pdf';
    }

    if (
      type === 'document' ||
      /\.(doc|docx)$/i.test(fileName)
    ) {
      return 'document';
    }

    return type || 'website';

  };

  // =====================================
  // FOOTER YEAR
  // =====================================

  const yearElement = document.getElementById('year');

  if (yearElement) {

    yearElement.textContent = String(
      new Date().getFullYear()
    );

  }

  // =====================================
  // MOBILE NAVIGATION
  // =====================================

  const menuToggle = document.getElementById(
    'menuToggle'
  );

  const mainNav = document.getElementById(
    'mainNav'
  );

  if (menuToggle && mainNav) {

    const closeMenu = (returnFocus = false) => {

      mainNav.classList.remove('open');

      menuToggle.setAttribute(
        'aria-expanded',
        'false'
      );

      menuToggle.setAttribute(
        'aria-label',
        'Open navigation menu'
      );

      if (returnFocus) {
        menuToggle.focus();
      }

    };

    const toggleMenu = () => {

      const isOpen = !mainNav.classList.contains(
        'open'
      );

      mainNav.classList.toggle(
        'open',
        isOpen
      );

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

    mainNav.querySelectorAll(
      'a[href^="#"]'
    ).forEach((link) => {

      link.addEventListener('click', () => {
        closeMenu();
      });

    });

    document.addEventListener(
      'keydown',
      (event) => {

        if (
          event.key === 'Escape' &&
          mainNav.classList.contains('open')
        ) {
          closeMenu(true);
        }

      }
    );

    document.addEventListener(
      'click',
      (event) => {

        if (
          mainNav.classList.contains('open') &&
          !mainNav.contains(event.target) &&
          !menuToggle.contains(event.target)
        ) {
          closeMenu();
        }

      }
    );

    window.addEventListener(
      'resize',
      () => {

        if (window.innerWidth > 760) {
          closeMenu();
        }

      }
    );

  }

  // =====================================
  // LEARNING HUB ELEMENTS
  // =====================================

  const learningSection = document.getElementById(
    'learning'
  );

  const learningSearch = document.getElementById(
    'learningSearch'
  );

  const learningStatus = document.getElementById(
    'learningStatus'
  );

  const categoryContainer = learningSection
    ? learningSection.querySelector(
        '.learning-category-cards'
      )
    : null;

  const categoryCards = categoryContainer
    ? Array.from(
        categoryContainer.querySelectorAll(
          ':scope > .card'
        )
      )
    : [];

  let selectedLearningCategory = 'all';

  let loadedResourceCount = 0;

  // =====================================
  // CATEGORY NORMALIZATION
  // =====================================

  const normalizeCategory = (category) => {
    return normalizeText(category);
  };

  // =====================================
  // COPY RESOURCE LINK
  // =====================================

  const copyResourceLink = async (
    url,
    button
  ) => {

    if (!url) return;

    const originalText = button.textContent;

    try {

      if (
        navigator.clipboard &&
        window.isSecureContext
      ) {

        await navigator.clipboard.writeText(url);

      } else {

        const temporaryInput =
          document.createElement('textarea');

        temporaryInput.value = url;

        temporaryInput.style.position = 'fixed';
        temporaryInput.style.opacity = '0';

        document.body.appendChild(
          temporaryInput
        );

        temporaryInput.select();

        const copied = document.execCommand(
          'copy'
        );

        temporaryInput.remove();

        if (!copied) {
          throw new Error('Copy failed.');
        }

      }

      button.textContent = 'Copied!';

      window.setTimeout(() => {
        button.textContent = originalText;
      }, 1800);

    } catch (error) {

      console.error(
        'SAIFNEX Copy Link Error:',
        error
      );

      button.textContent = 'Copy Failed';

      window.setTimeout(() => {
        button.textContent = originalText;
      }, 1800);

    }

  };

  // =====================================
  // RESOURCE ACTION BUTTONS
  // =====================================

  const createResourceActions = (
    url,
    fileName,
    displayType
  ) => {

    const actions = document.createElement('div');

    actions.className = 'resource-actions';

    // Open button.
    const openLink = document.createElement('a');

    openLink.href = url;
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';
    openLink.className = 'resource-link';

    openLink.textContent =
      displayType === 'video'
        ? 'Watch Video'
        : displayType === 'image'
          ? 'View Image'
          : displayType === 'pdf'
            ? 'Open PDF'
            : 'Open Resource';

    actions.appendChild(openLink);

    // Download button.
    if (
      displayType === 'video' ||
      displayType === 'image' ||
      displayType === 'pdf' ||
      displayType === 'document'
    ) {

      const downloadLink =
        document.createElement('a');

      downloadLink.href = url;

      downloadLink.className =
        'resource-download-link';

      downloadLink.textContent = 'Download';

      downloadLink.setAttribute(
        'download',
        fileName || ''
      );

      downloadLink.target = '_blank';

      downloadLink.rel =
        'noopener noreferrer';

      actions.appendChild(downloadLink);

    }

    // Copy link button.
    const copyButton =
      document.createElement('button');

    copyButton.type = 'button';

    copyButton.className =
      'resource-copy-link';

    copyButton.textContent = 'Copy Link';

    copyButton.addEventListener(
      'click',
      () => {
        copyResourceLink(
          url,
          copyButton
        );
      }
    );

    actions.appendChild(copyButton);

    return actions;

  };

  // =====================================
  // CREATE RESOURCE CARD
  // =====================================

  const createResourceCard = (resource) => {

    const article = document.createElement(
      'article'
    );

    article.className = 'learning-resource';

    const heading = document.createElement('h4');

    heading.textContent =
      resource.title || 'Untitled Resource';

    const description = document.createElement('p');

    description.textContent =
      resource.description ||
      'Explore this useful resource.';

    const type = document.createElement('p');

    type.className = 'resource-type';

    const displayType =
      getResourceDisplayType(resource);

    type.textContent =
      'Resource Type: ' +
      getResourceTypeLabel(displayType);

    article.appendChild(heading);
    article.appendChild(description);
    article.appendChild(type);

    // Validate URL.
    const safeUrl = getSafeResourceUrl(
      resource.resource_url
    );

    if (!safeUrl) {
      return article;
    }

    // =====================================
    // VIDEO PLAYER
    // =====================================

    if (displayType === 'video') {

      const video = document.createElement(
        'video'
      );

      video.className = 'learning-resource-video';

      video.controls = true;
      video.preload = 'metadata';
      video.playsInline = true;

      video.src = safeUrl;

      video.setAttribute(
        'aria-label',
        resource.title || 'Learning video'
      );

      article.appendChild(video);

    }

    // =====================================
    // IMAGE DISPLAY
    // =====================================

    else if (displayType === 'image') {

      const image = document.createElement('img');

      image.className = 'learning-resource-image';

      image.src = safeUrl;

      image.alt =
        resource.title || 'Learning resource image';

      image.loading = 'lazy';

      image.decoding = 'async';

      article.appendChild(image);

    }

    // =====================================
    // PDF PREVIEW
    // =====================================

    else if (displayType === 'pdf') {

      const preview = document.createElement(
        'iframe'
      );

      preview.className =
        'learning-resource-pdf';

      preview.src = safeUrl;

      preview.title =
        resource.title || 'PDF Preview';

      preview.loading = 'lazy';

      preview.setAttribute(
        'loading',
        'lazy'
      );

      article.appendChild(preview);

    }

    // =====================================
    // RESOURCE ACTIONS
    // =====================================

    article.appendChild(
      createResourceActions(
        safeUrl,
        resource.file_name,
        displayType
      )
    );

    return article;

  };

  // =====================================
  // LOAD LEARNING RESOURCES
  // =====================================

  const loadLearningResources = async () => {

    if (!learningSection) return;

    if (!supabaseClient) {

      setStatus(
        learningStatus,
        'Learning resources are unavailable. Please configure Supabase to load resources.',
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
          'id, title, category, description, resource_url, resource_type, created_at, storage_path, file_name, mime_type, file_size, is_published'
        )
        .eq('is_published', true)
        .order(
          'created_at',
          { ascending: false }
        );

      if (error) {
        throw error;
      }

      // Prepare category lists.
      const categoryLists = new Map();

      categoryCards.forEach((card) => {

        const heading = card.querySelector('h3');

        if (!heading) return;

        const categoryName = normalizeCategory(
          heading.textContent
        );

        let list = card.querySelector(
          '.learning-resource-list'
        );

        if (!list) {

          list = document.createElement('div');

          list.className =
            'learning-resource-list';

          card.appendChild(list);

        }

        list.replaceChildren();

        categoryLists.set(
          categoryName,
          list
        );

      });

      // Add resources to matching categories.
      let displayedCount = 0;

      (data || []).forEach((resource) => {

        const categoryName = normalizeCategory(
          resource.category
        );

        const list = categoryLists.get(
          categoryName
        );

        if (!list) {

          console.warn(
            'SAIFNEX: Unknown resource category:',
            resource.category
          );

          return;

        }

        list.appendChild(
          createResourceCard(resource)
        );

        displayedCount++;

      });

      loadedResourceCount = displayedCount;

      filterLearningResources();

      if (displayedCount === 0) {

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
        'Learning resources could not be loaded. Please check your Supabase table, permissions and internet connection.',
        'error'
      );

    }

  };

  // =====================================
  // LEARNING RESOURCE SEARCH & FILTER
  // =====================================

  const filterLearningResources = () => {

    if (!learningSection) return;

    const searchText = normalizeText(
      learningSearch
        ? learningSearch.value
        : ''
    );

    let visibleResources = 0;
    let visibleCategories = 0;

    categoryCards.forEach((categoryCard) => {

      const heading = categoryCard.querySelector(
        'h3'
      );

      const categoryName = normalizeCategory(
        heading ? heading.textContent : ''
      );

      const matchesCategory =
        selectedLearningCategory === 'all' ||
        categoryName === selectedLearningCategory;

      const resourceList = categoryCard.querySelector(
        '.learning-resource-list'
      );

      const categoryText = Array.from(
        categoryCard.children
      )
        .filter((child) => {
          return !child.classList.contains(
            'learning-resource-list'
          );
        })
        .map((child) => child.textContent)
        .join(' ');

      const matchesCategoryText =
        !searchText ||
        normalizeText(categoryText).includes(
          searchText
        );

      const resources = resourceList
        ? Array.from(
            resourceList.querySelectorAll(
              '.learning-resource'
            )
          )
        : [];

      let matchingResources = 0;

      resources.forEach((resource) => {

        const resourceText = normalizeText(
          resource.textContent
        );

        const matchesSearch =
          !searchText ||
          resourceText.includes(searchText);

        const shouldShowResource =
          matchesCategory &&
          matchesSearch;

        resource.hidden = !shouldShowResource;

        if (shouldShowResource) {

          matchingResources++;
          visibleResources++;

        }

      });

      const shouldShowCategory =
        matchesCategory &&
        (
          !searchText ||
          matchesCategoryText ||
          matchingResources > 0
        );

      categoryCard.hidden = !shouldShowCategory;

      if (shouldShowCategory) {
        visibleCategories++;
      }

    });

    if (learningStatus) {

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

    }

  };

  // =====================================
  // LEARNING SEARCH EVENTS
  // =====================================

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

  // =====================================
  // CATEGORY FILTER BUTTONS
  // =====================================

  if (learningSection) {

    const filterButtons =
      learningSection.querySelectorAll(
        '.learning-filter'
      );

    filterButtons.forEach((button) => {

      button.addEventListener(
        'click',
        () => {

          selectedLearningCategory =
            normalizeCategory(
              button.dataset.categoryFilter
            );

          filterButtons.forEach(
            (filterButton) => {

              const isActive =
                filterButton === button;

              filterButton.classList.toggle(
                'active',
                isActive
              );

              filterButton.setAttribute(
                'aria-pressed',
                String(isActive)
              );

            }
          );

          filterLearningResources();

        }
      );

    });

  }

  loadLearningResources();

  // =====================================
  // CONTACT FORM
  // =====================================

  const contactForm = document.getElementById(
    'contactForm'
  );

  if (contactForm) {

    const submitButton = document.getElementById(
      'contactSubmit'
    );

    const contactStatus = document.getElementById(
      'contactStatus'
    );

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
            'Contact form is not configured yet. Please try again later.',
            'error'
          );

          return;

        }

        const formData = new FormData(
          contactForm
        );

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
            'SAIFNEX Contact Form Error:',
            error
          );

          setStatus(
            contactStatus,
            'Message could not be sent. Please check your connection and try again.',
            'error'
          );

        } finally {

          isSubmitting = false;

          if (submitButton) {

            submitButton.disabled = false;

            submitButton.textContent =
              originalButtonText;

          }

        }

      }
    );

    if (!supabaseClient) {

      setStatus(
        contactStatus,
        'Contact form setup is incomplete. Supabase configuration is required.',
        'error'
      );

    }

  }

  // =====================================
  // SAIFNEX AI ASSISTANT
  // =====================================

  const aiChatForm = document.getElementById(
    'aiChatForm'
  );

  const aiChatInput = document.getElementById(
    'aiChatInput'
  );

  const aiChatMessages = document.getElementById(
    'aiChatMessages'
  );

  const aiSendButton = document.getElementById(
    'aiSendButton'
  );

  const aiChatStatus = document.getElementById(
    'aiChatStatus'
  );

  const AI_ASSISTANT_ENABLED = false;

  if (
    AI_ASSISTANT_ENABLED &&
    aiChatForm &&
    aiChatInput &&
    aiChatMessages &&
    aiSendButton
  ) {

    const aiConversation = [];

    const MAX_MESSAGE_LENGTH = 1200;

    const MAX_HISTORY_MESSAGES = 12;

    let aiIsSending = false;

    setStatus(
      aiChatStatus,
      'AI Assistant setup is pending.',
      'info'
    );

    const addAIMessage = (
      role,
      message
    ) => {

      const messageElement =
        document.createElement('div');

      messageElement.className =
        role === 'user'
          ? 'ai-message ai-message-user'
          : 'ai-message ai-message-assistant';

      const avatar =
        document.createElement('div');

      avatar.className =
        'ai-message-avatar';

      avatar.textContent =
        role === 'user'
          ? 'You'
          : 'SN';

      const content =
        document.createElement('div');

      content.className =
        'ai-message-content';

      content.textContent = message;

      messageElement.appendChild(avatar);
      messageElement.appendChild(content);

      aiChatMessages.appendChild(
        messageElement
      );

      aiChatMessages.scrollTop =
        aiChatMessages.scrollHeight;

    };

    const sendAIMessage = async (message) => {

      const cleanMessage = String(
        message || ''
      )
        .trim()
        .slice(0, MAX_MESSAGE_LENGTH);

      if (!cleanMessage || aiIsSending) {
        return;
      }

      if (!supabaseClient) {

        setStatus(
          aiChatStatus,
          'AI Assistant is unavailable. Supabase configuration is required.',
          'error'
        );

        return;

      }

      aiIsSending = true;

      aiSendButton.disabled = true;
      aiChatInput.disabled = true;

      addAIMessage(
        'user',
        cleanMessage
      );

      aiChatInput.value = '';

      setStatus(
        aiChatStatus,
        'SAIFNEX AI is thinking...',
        'info'
      );

      aiConversation.push({
        role: 'user',
        content: cleanMessage
      });

      try {

        const messages = aiConversation.slice(
          -MAX_HISTORY_MESSAGES
        );

        const { data, error } =
          await supabaseClient.functions.invoke(
            'saifnex-ai',
            {
              body: {
                messages
              }
            }
          );

        if (error) {
          throw error;
        }

        const reply =
          data &&
          typeof data.reply === 'string'
            ? data.reply.trim()
            : '';

        if (!reply) {
          throw new Error(
            'Empty AI response.'
          );
        }

        addAIMessage(
          'assistant',
          reply
        );

        aiConversation.push({
          role: 'assistant',
          content: reply
        });

        setStatus(
          aiChatStatus,
          'SAIFNEX AI is ready.',
          'success'
        );

      } catch (error) {

        console.error(
          'SAIFNEX AI Assistant Error:',
          error
        );

        aiConversation.pop();

        addAIMessage(
          'assistant',
          'Sorry, I could not process your message. Please try again later.'
        );

        setStatus(
          aiChatStatus,
          'AI connection failed. Please check the Edge Function setup.',
          'error'
        );

      } finally {

        aiIsSending = false;

        aiSendButton.disabled = false;
        aiChatInput.disabled = false;

        aiChatInput.focus();

      }

    };

    aiChatForm.addEventListener(
      'submit',
      async (event) => {

        event.preventDefault();

        await sendAIMessage(
          aiChatInput.value
        );

      }
    );

    document.querySelectorAll(
      '[data-ai-prompt]'
    ).forEach((button) => {

      button.addEventListener(
        'click',
        async () => {

          const prompt =
            button.dataset.aiPrompt || '';

          if (prompt.trim()) {
            await sendAIMessage(prompt);
          }

        }
      );

    });

    aiChatInput.addEventListener(
      'keydown',
      (event) => {

        if (
          event.key === 'Enter' &&
          !event.shiftKey &&
          !event.isComposing
        ) {

          event.preventDefault();

          if (
            typeof aiChatForm.requestSubmit ===
            'function'
          ) {
            aiChatForm.requestSubmit();
          }

        }

      }
    );

  }

  // =====================================
  // INITIAL LEARNING HUB FILTER STATE
  // =====================================

  filterLearningResources();

})();
