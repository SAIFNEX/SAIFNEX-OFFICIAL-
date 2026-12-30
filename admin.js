
'use strict';

(() => {
  // =========================================
  // SAIFNEX ADMIN DASHBOARD
  // =========================================

  const SUPABASE_URL =
    'https://gfzprrxixfmgqrcogbbv.supabase.co';

  const SUPABASE_PUBLISHABLE_KEY =
    'sb_publishable_yi1kfV-hhuQIRJd8YgLTHw_8x44Osse';

  const TABLE_RESOURCES = 'learning_resources';
  const TABLE_CONTACTS = 'contacts';

  const CATEGORIES = [
    'Notes & PDFs',
    'Learning',
    'Video Editing',
    'Movies',
    'Technology & Tools',
    'Tips & Resources'
  ];

  const RESOURCE_TYPES = ['link', 'pdf', 'video'];

  const RESOURCE_COLUMNS =
    'id, created_at, title, category, description, resource_url, resource_type';

  // =========================================
  // INITIALIZATION
  // =========================================

  if (!window.supabase) {
    console.error('SAIFNEX: Supabase library not loaded.');
    return;
  }

  const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );

  const $ = (id) => document.getElementById(id);

  const el = {
    loginSection: $('adminLoginSection'),
    loginForm: $('adminLoginForm'),
    email: $('adminEmail'),
    password: $('adminPassword'),
    loginButton: $('adminLoginButton'),
    loginStatus: $('loginStatus'),

    dashboard: $('adminDashboard'),
    totalMessages: $('totalMessages'),
    unreadMessages: $('unreadMessages'),

    resourceForm: $('resourceForm'),
    resourceTitle: $('resourceTitle'),
    resourceCategory: $('resourceCategory'),
    resourceDescription: $('resourceDescription'),
    resourceUrl: $('resourceUrl'),
    resourceType: $('resourceType'),
    resourceFile: $('resourceFile'),
    uploadProgress: $('uploadProgress'),
    resourceSubmit: $('resourceSubmit'),
    resourceStatus: $('resourceStatus'),
    resourcesList: $('resourcesList'),

    refreshMessages: $('refreshMessages'),
    dashboardStatus: $('dashboardStatus'),
    messageSearch: $('messageSearch'),
    messagesList: $('messagesList'),

    logout: $('adminLogout')
  };

  let currentMessages = [];
  let supportsReadStatus = true;
  let loadingMessages = false;
  let loadingResources = false;

  // =========================================
  // GENERAL HELPERS
  // =========================================

  function setStatus(element, message, type = 'info') {
    if (!element) return;

    element.textContent = message;
    element.dataset.status = type;
  }

  function setLoading(button, loading, loadingText, originalText) {
    if (!button) return;

    button.disabled = loading;
    button.textContent = loading ? loadingText : originalText;
  }

  function createElement(tag, className, text) {
    const node = document.createElement(tag);

    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;

    return node;
  }

  function formatDate(value) {
    if (!value) return 'Date unavailable';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Date unavailable';
    }

    return date.toLocaleString();
  }

  function isValidUrl(value) {
    try {
      const url = new URL(value);

      return (
        url.protocol === 'https:' ||
        url.protocol === 'http:'
      );
    } catch {
      return false;
    }
  }

  function normalizeText(value) {
    return String(value || '').trim();
  }

  function makeExternalLink(url, label) {
    const link = createElement('a', '', label);

    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    return link;
  }

  function createActionButton(text, className, callback) {
    const button = createElement(
      'button',
      className,
      text
    );

    button.type = 'button';
    button.addEventListener('click', callback);

    return button;
  }

  // =========================================
  // EXTERNAL URL ONLY MODE
  // =========================================

  function configureExternalLinksOnly() {
    if (el.resourceFile) {
      const fileGroup = el.resourceFile.closest('.form-group');

      if (fileGroup) {
        fileGroup.hidden = true;
      }

      el.resourceFile.disabled = true;
      el.resourceFile.required = false;
      el.resourceFile.value = '';
    }

    if (el.uploadProgress) {
      el.uploadProgress.hidden = true;
    }

    const note = createElement(
      'p',
      'contact-status',
      'Direct file uploads are disabled. Add a public Google Drive, YouTube, or other resource URL above.'
    );

    if (el.resourceForm) {
      const existingNote = el.resourceForm.querySelector(
        '[data-external-link-note]'
      );

      if (!existingNote && el.resourceType) {
        note.dataset.externalLinkNote = 'true';
        el.resourceType.closest('.form-group')?.after(note);
      }
    }
  }

  // =========================================
  // AUTHENTICATION
  // =========================================

  function showLogin(message = '') {
    if (el.loginSection) {
      el.loginSection.hidden = false;
    }

    if (el.dashboard) {
      el.dashboard.hidden = true;
    }

    setStatus(el.loginStatus, message);
  }

  function showDashboard() {
    if (el.loginSection) {
      el.loginSection.hidden = true;
    }

    if (el.dashboard) {
      el.dashboard.hidden = false;
    }
  }

  async function verifyAdmin(user) {
    return Boolean(
      user &&
      user.app_metadata &&
      user.app_metadata.role === 'admin'
    );
  }

  async function rejectUnauthorizedUser() {
    await db.auth.signOut();
    showLogin('Access denied. Admin permissions are required.');
  }

  async function handleLogin(event) {
    event.preventDefault();

    const email = normalizeText(el.email?.value);
    const password = el.password?.value || '';

    if (!email || !password) {
      setStatus(
        el.loginStatus,
        'Please enter your email and password.',
        'error'
      );
      return;
    }

    setLoading(
      el.loginButton,
      true,
      'Signing in...',
      'Login to Dashboard'
    );

    setStatus(el.loginStatus, 'Verifying admin access...');

    try {
      const { data, error } = await db.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      const user = data.user;

      if (!(await verifyAdmin(user))) {
        await rejectUnauthorizedUser();
        return;
      }

      el.loginForm?.reset();
      showDashboard();

      setStatus(el.dashboardStatus, 'Admin login successful.');

      await loadDashboardData();

    } catch (error) {
      console.error('SAIFNEX login error:', error);

      setStatus(
        el.loginStatus,
        error.message || 'Login failed. Please try again.',
        'error'
      );

    } finally {
      setLoading(
        el.loginButton,
        false,
        'Signing in...',
        'Login to Dashboard'
      );
    }
  }

  async function restoreSession() {
    try {
      const { data, error } = await db.auth.getSession();

      if (error) throw error;

      const session = data.session;

      if (!session) {
        showLogin();
        return;
      }

      if (!(await verifyAdmin(session.user))) {
        await rejectUnauthorizedUser();
        return;
      }

      showDashboard();
      await loadDashboardData();

    } catch (error) {
      console.error('SAIFNEX session error:', error);
      showLogin('Unable to restore your session. Please log in again.');
    }
  }

  async function logout() {
    setLoading(el.logout, true, 'Logging out...', 'Logout');

    try {
      const { error } = await db.auth.signOut();

      if (error) throw error;

      currentMessages = [];
      showLogin('You have been logged out successfully.');

    } catch (error) {
      console.error('SAIFNEX logout error:', error);

      setStatus(
        el.dashboardStatus,
        error.message || 'Logout failed.',
        'error'
      );

    } finally {
      setLoading(el.logout, false, 'Logging out...', 'Logout');
    }
  }

  // =========================================
  // AUTHORIZATION CHECK
  // =========================================

  async function requireAdmin() {
    const { data, error } = await db.auth.getUser();

    if (error || !(await verifyAdmin(data?.user))) {
      await rejectUnauthorizedUser();
      return false;
    }

    return true;
  }

  // =========================================
  // DASHBOARD DATA
  // =========================================

  async function loadDashboardData() {
    if (!(await requireAdmin())) return;

    await Promise.allSettled([
      loadResources(),
      loadMessages()
    ]);
  }

  // =========================================
  // RESOURCE MANAGEMENT
  // =========================================

  function validateResource(data) {
    if (!data.title || data.title.length > 150) {
      return 'Enter a valid resource title (maximum 150 characters).';
    }

    if (!CATEGORIES.includes(data.category)) {
      return 'Please select a valid category.';
    }

    if (!RESOURCE_TYPES.includes(data.type)) {
      return 'Please select a valid resource type.';
    }

    if (!data.url || !isValidUrl(data.url)) {
      return 'Enter a valid public HTTP or HTTPS resource URL.';
    }

    if (data.description.length > 1000) {
      return 'Description cannot exceed 1000 characters.';
    }

    return '';
  }

  async function addResource(event) {
    event.preventDefault();

    if (!(await requireAdmin())) return;

    const resource = {
      title: normalizeText(el.resourceTitle?.value),
      category: normalizeText(el.resourceCategory?.value),
      description: normalizeText(el.resourceDescription?.value),
      url: normalizeText(el.resourceUrl?.value),
      type: normalizeText(el.resourceType?.value)
    };

    const validationError = validateResource(resource);

    if (validationError) {
      setStatus(el.resourceStatus, validationError, 'error');
      return;
    }

    setLoading(
      el.resourceSubmit,
      true,
      'Adding Resource...',
      'Add Resource'
    );

    setStatus(el.resourceStatus, 'Saving resource...');

    try {
      const { error } = await db
        .from(TABLE_RESOURCES)
        .insert({
          title: resource.title,
          category: resource.category,
          description: resource.description,
          resource_url: resource.url,
          resource_type: resource.type
        });

      if (error) throw error;

      el.resourceForm.reset();

      setStatus(
        el.resourceStatus,
        'Resource added successfully.',
        'success'
      );

      await loadResources();

    } catch (error) {
      console.error('SAIFNEX resource insert error:', error);

      setStatus(
        el.resourceStatus,
        error.message || 'Unable to add resource.',
        'error'
      );

    } finally {
      setLoading(
        el.resourceSubmit,
        false,
        'Adding Resource...',
        'Add Resource'
      );
    }
  }

  async function loadResources() {
    if (loadingResources) return;

    loadingResources = true;

    try {
      const { data, error } = await db
        .from(TABLE_RESOURCES)
        .select(RESOURCE_COLUMNS)
        .order('created_at', { ascending: false });

      if (error) throw error;

      renderResources(data || []);

    } catch (error) {
      console.error('SAIFNEX resource loading error:', error);

      if (el.resourcesList) {
        el.resourcesList.replaceChildren(
          createElement(
            'p',
            'contact-status',
            'Unable to load resources. Check database permissions and connection.'
          )
        );
      }

    } finally {
      loadingResources = false;
    }
  }

  function renderResources(resources) {
    if (!el.resourcesList) return;

    el.resourcesList.replaceChildren();

    if (!resources.length) {
      el.resourcesList.append(
        createElement(
          'p',
          'contact-status',
          'No resources available yet.'
        )
      );
      return;
    }

    resources.forEach((resource) => {
      const card = createElement('article', 'card');

      const title = createElement(
        'h3',
        '',
        resource.title || 'Untitled Resource'
      );

      const category = createElement(
        'p',
        '',
        `Category: ${resource.category || 'Not specified'}`
      );

      const type = createElement(
        'p',
        '',
        `Type: ${(resource.resource_type || 'link').toUpperCase()}`
      );

      const description = createElement(
        'p',
        '',
        resource.description || 'No description provided.'
      );

      const date = createElement(
        'small',
        '',
        `Added: ${formatDate(resource.created_at)}`
      );

      card.append(title, category, type, description, date);

      if (
        resource.resource_url &&
        isValidUrl(resource.resource_url)
      ) {
        card.append(
          makeExternalLink(
            resource.resource_url,
            'Open Resource'
          )
        );
      }

      const actions = createElement('div', '');

      const editButton = createActionButton(
        'Edit',
        'primary-btn',
        () => showResourceEditor(resource, card)
      );

      const deleteButton = createActionButton(
        'Delete',
        'delete-btn',
        () => deleteResource(resource)
      );

      actions.append(editButton, deleteButton);
      card.append(actions);

      el.resourcesList.append(card);
    });
  }

  function showResourceEditor(resource, card) {
    if (card.querySelector('.resource-edit-form')) return;

    const form = createElement('form', 'resource-edit-form');

    const titleInput = createElement('input');
    titleInput.type = 'text';
    titleInput.maxLength = 150;
    titleInput.required = true;
    titleInput.value = resource.title || '';
    titleInput.setAttribute('aria-label', 'Resource title');

    const categorySelect = createElement('select');
    categorySelect.required = true;
    categorySelect.setAttribute('aria-label', 'Resource category');

    CATEGORIES.forEach((category) => {
      const option = createElement('option', '', category);
      option.value = category;
      categorySelect.append(option);
    });

    categorySelect.value = resource.category;

    const descriptionInput = createElement('textarea');
    descriptionInput.maxLength = 1000;
    descriptionInput.rows = 3;
    descriptionInput.value = resource.description || '';
    descriptionInput.setAttribute('aria-label', 'Resource description');

    const urlInput = createElement('input');
    urlInput.type = 'url';
    urlInput.required = true;
    urlInput.value = resource.resource_url || '';
    urlInput.setAttribute('aria-label', 'Resource URL');

    const typeSelect = createElement('select');
    typeSelect.required = true;
    typeSelect.setAttribute('aria-label', 'Resource type');

    [
      ['link', 'Website Link'],
      ['pdf', 'PDF'],
      ['video', 'Video']
    ].forEach(([value, label]) => {
      const option = createElement('option', '', label);
      option.value = value;
      typeSelect.append(option);
    });

    typeSelect.value = resource.resource_type || 'link';

    const saveButton = createElement(
      'button',
      'primary-btn',
      'Save Changes'
    );
    saveButton.type = 'submit';

    const cancelButton = createElement(
      'button',
      'delete-btn',
      'Cancel'
    );
    cancelButton.type = 'button';

    cancelButton.addEventListener('click', () => {
      form.remove();
    });

    form.append(
      titleInput,
      categorySelect,
      descriptionInput,
      urlInput,
      typeSelect,
      saveButton,
      cancelButton
    );

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (!(await requireAdmin())) return;

      const updated = {
        title: normalizeText(titleInput.value),
        category: categorySelect.value,
        description: normalizeText(descriptionInput.value),
        url: normalizeText(urlInput.value),
        type: typeSelect.value
      };

      const validationError = validateResource(updated);

      if (validationError) {
        setStatus(el.resourceStatus, validationError, 'error');
        return;
      }

      saveButton.disabled = true;
      saveButton.textContent = 'Saving...';

      try {
        const { error } = await db
          .from(TABLE_RESOURCES)
          .update({
            title: updated.title,
            category: updated.category,
            description: updated.description,
            resource_url: updated.url,
            resource_type: updated.type
          })
          .eq('id', resource.id);

        if (error) throw error;

        setStatus(
          el.resourceStatus,
          'Resource updated successfully.',
          'success'
        );

        await loadResources();

      } catch (error) {
        console.error('SAIFNEX resource update error:', error);

        setStatus(
          el.resourceStatus,
          error.message || 'Unable to update resource.',
          'error'
        );

        saveButton.disabled = false;
        saveButton.textContent = 'Save Changes';
      }
    });

    card.append(form);
  }

  async function deleteResource(resource) {
    if (!(await requireAdmin())) return;

    const confirmed = window.confirm(
      `Delete "${resource.title}" from Learning Hub?`
    );

    if (!confirmed) return;

    try {
      const { error } = await db
        .from(TABLE_RESOURCES)
        .delete()
        .eq('id', resource.id);

      if (error) throw error;

      setStatus(
        el.resourceStatus,
        'Resource deleted successfully.',
        'success'
      );

      await loadResources();

    } catch (error) {
      console.error('SAIFNEX resource delete error:', error);

      setStatus(
        el.resourceStatus,
        error.message || 'Unable to delete resource.',
        'error'
      );
    }
  }

  // =========================================
  // CONTACT MESSAGES
  // =========================================

  async function loadMessages() {
    if (loadingMessages) return;

    loadingMessages = true;

    try {
      let query = db
        .from(TABLE_CONTACTS)
        .select(
          supportsReadStatus
            ? 'id, created_at, full_name, email, subject, message, is_read'
            : 'id, created_at, full_name, email, subject, message'
        )
        .order('created_at', { ascending: false });

      let { data, error } = await query;

      if (
        error &&
        supportsReadStatus &&
        /is_read|column/i.test(error.message || '')
      ) {
        supportsReadStatus = false;

        const fallback = await db
          .from(TABLE_CONTACTS)
          .select(
            'id, created_at, full_name, email, subject, message'
          )
          .order('created_at', { ascending: false });

        data = fallback.data;
        error = fallback.error;
      }

      if (error) throw error;

      currentMessages = data || [];

      renderMessages();

      updateMessageStatistics();

    } catch (error) {
      console.error('SAIFNEX messages loading error:', error);

      setStatus(
        el.dashboardStatus,
        error.message || 'Unable to load contact messages.',
        'error'
      );

      if (el.messagesList) {
        el.messagesList.replaceChildren(
          createElement(
            'p',
            'contact-status',
            'Unable to load messages. Check database permissions.'
          )
        );
      }

    } finally {
      loadingMessages = false;
    }
  }

  function updateMessageStatistics() {
    if (el.totalMessages) {
      el.totalMessages.textContent = String(currentMessages.length);
    }

    const unread = supportsReadStatus
      ? currentMessages.filter((message) => !message.is_read).length
      : 0;

    if (el.unreadMessages) {
      el.unreadMessages.textContent = String(unread);
    }
  }

  function renderMessages() {
    if (!el.messagesList) return;

    const search = normalizeText(el.messageSearch?.value).toLowerCase();

    const filtered = currentMessages.filter((message) => {
      const searchable = [
        message.full_name,
        message.email,
        message.subject,
        message.message
      ].join(' ').toLowerCase();

      return searchable.includes(search);
    });

    el.messagesList.replaceChildren();

    if (!filtered.length) {
      el.messagesList.append(
        createElement(
          'p',
          'contact-status',
          search
            ? 'No messages match your search.'
            : 'No contact messages available.'
        )
      );
      return;
    }

    filtered.forEach((message) => {
      const card = createElement(
        'article',
        `card ${supportsReadStatus
          ? (message.is_read ? 'message-read' : 'message-unread')
          : ''}`
      );

      const name = createElement(
        'h3',
        '',
        message.full_name || 'Unknown Sender'
      );

      const email = createElement(
        'p',
        '',
        `Email: ${message.email || 'Not provided'}`
      );

      const subject = createElement(
        'p',
        '',
        `Subject: ${message.subject || 'No subject'}`
      );

      const body = createElement(
        'p',
        '',
        message.message || 'No message content.'
      );

      const date = createElement(
        'small',
        '',
        `Received: ${formatDate(message.created_at)}`
      );

      card.append(name, email, subject, body, date);

      if (supportsReadStatus) {
        const status = createElement(
          'small',
          '',
          message.is_read ? 'Status: Read' : 'Status: Unread'
        );

        card.append(status);

        const readButton = createActionButton(
          message.is_read ? 'Mark Unread' : 'Mark Read',
          'primary-btn',
          () => toggleMessageRead(message)
        );

        card.append(readButton);
      }

      const deleteButton = createActionButton(
        'Delete Message',
        'delete-btn',
        () => deleteMessage(message)
      );

      card.append(deleteButton);

      el.messagesList.append(card);
    });
  }

  async function toggleMessageRead(message) {
    if (!supportsReadStatus) return;

    if (!(await requireAdmin())) return;

    const newStatus = !message.is_read;

    try {
      const { error } = await db
        .from(TABLE_CONTACTS)
        .update({ is_read: newStatus })
        .eq('id', message.id);

      if (error) throw error;

      await loadMessages();

    } catch (error) {
      console.error('SAIFNEX message status error:', error);

      setStatus(
        el.dashboardStatus,
        error.message || 'Unable to update message status.',
        'error'
      );
    }
  }

  async function deleteMessage(message) {
    if (!(await requireAdmin())) return;

    const confirmed = window.confirm(
      `Delete the message from "${message.full_name || 'Unknown Sender'}"?`
    );

    if (!confirmed) return;

    try {
      const { error } = await db
        .from(TABLE_CONTACTS)
        .delete()
        .eq('id', message.id);

      if (error) throw error;

      setStatus(
        el.dashboardStatus,
        'Message deleted successfully.',
        'success'
      );

      await loadMessages();

    } catch (error) {
      console.error('SAIFNEX message delete error:', error);

      setStatus(
        el.dashboardStatus,
        error.message || 'Unable to delete message.',
        'error'
      );
    }
  }

  // =========================================
  // EVENT LISTENERS
  // =========================================

  el.loginForm?.addEventListener('submit', handleLogin);

  el.resourceForm?.addEventListener('submit', addResource);

  el.refreshMessages?.addEventListener('click', async () => {
    if (!(await requireAdmin())) return;

    setLoading(
      el.refreshMessages,
      true,
      'Refreshing...',
      'Refresh'
    );

    try {
      await loadDashboardData();
      setStatus(
        el.dashboardStatus,
        'Dashboard data refreshed.',
        'success'
      );
    } finally {
      setLoading(
        el.refreshMessages,
        false,
        'Refreshing...',
        'Refresh'
      );
    }
  });

  el.messageSearch?.addEventListener('input', renderMessages);

  el.logout?.addEventListener('click', logout);

  // =========================================
  // START APPLICATION
  // =========================================

  function initialize() {
    configureExternalLinksOnly();
    restoreSession();
  }

  initialize();

})();
