
'use strict';

(() => {
  // =====================================================
  // SAIFNEX ADMIN DASHBOARD
  // External Links Resource Management System
  // =====================================================

  const SUPABASE_URL =
    'https://gfzprrxixfmgqrcogbbv.supabase.co';

  const SUPABASE_PUBLISHABLE_KEY =
    'sb_publishable_yi1kfV-hhuQIRJd8YgLTHw_8x44Osse';

  const BUCKET_NAME = 'saifnex-media';

  const CATEGORIES = [
    'Notes & PDFs',
    'Learning',
    'Video Editing',
    'Movies',
    'Technology & Tools',
    'Tips & Resources'
  ];

  const RESOURCE_TYPES = [
    'link',
    'pdf',
    'video'
  ];

  // =====================================================
  // SUPABASE INITIALIZATION
  // =====================================================

  let supabaseClient = null;

  try {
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
  } catch (error) {
    console.error('SAIFNEX Supabase Initialization:', error);
  }

  // =====================================================
  // ELEMENT REFERENCES
  // =====================================================

  const el = {
    loginSection: document.getElementById('adminLoginSection'),
    loginForm: document.getElementById('adminLoginForm'),
    email: document.getElementById('adminEmail'),
    password: document.getElementById('adminPassword'),
    loginButton: document.getElementById('adminLoginButton'),
    loginStatus: document.getElementById('loginStatus'),

    dashboard: document.getElementById('adminDashboard'),
    totalMessages: document.getElementById('totalMessages'),
    unreadMessages: document.getElementById('unreadMessages'),

    resourceForm: document.getElementById('resourceForm'),
    resourceTitle: document.getElementById('resourceTitle'),
    resourceCategory: document.getElementById('resourceCategory'),
    resourceDescription: document.getElementById('resourceDescription'),
    resourceUrl: document.getElementById('resourceUrl'),
    resourceType: document.getElementById('resourceType'),
    resourceFile: document.getElementById('resourceFile'),
    uploadProgress: document.getElementById('uploadProgress'),
    resourceSubmit: document.getElementById('resourceSubmit'),
    resourceStatus: document.getElementById('resourceStatus'),
    resourcesList: document.getElementById('resourcesList'),

    refreshMessages: document.getElementById('refreshMessages'),
    dashboardStatus: document.getElementById('dashboardStatus'),
    messageSearch: document.getElementById('messageSearch'),
    messagesList: document.getElementById('messagesList'),

    logout: document.getElementById('adminLogout')
  };

  // =====================================================
  // APPLICATION STATE
  // =====================================================

  let currentUser = null;
  let resources = [];
  let messages = [];

  // Will be set to false if contacts.is_read is unavailable.
  let supportsReadStatus = true;

  let isSavingResource = false;
  let isLoadingDashboard = false;

  // =====================================================
  // GENERAL HELPERS
  // =====================================================

  function setStatus(element, message, type = 'info') {
    if (!element) return;

    element.textContent = message;
    element.dataset.type = type;
  }

  function setButtonLoading(button, loading, normalText) {
    if (!button) return;

    button.disabled = loading;
    button.textContent = loading
      ? 'Please wait...'
      : normalText;
  }

  function normalizeText(value) {
    return String(value || '')
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  function safeUrl(value) {
    try {
      const url = new URL(String(value || '').trim());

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

  function createElement(tag, className, text) {
    const node = document.createElement(tag);

    if (className) node.className = className;

    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }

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

  function showLogin() {
    if (el.loginSection) el.loginSection.hidden = false;
    if (el.dashboard) el.dashboard.hidden = true;
  }

  function showDashboard() {
    if (el.loginSection) el.loginSection.hidden = true;
    if (el.dashboard) el.dashboard.hidden = false;
  }

  function clearLoginForm() {
    if (el.loginForm) el.loginForm.reset();
  }

  // =====================================================
  // EXTERNAL LINK ONLY MODE
  // =====================================================

  function configureExternalLinkMode() {
    if (el.resourceFile) {
      el.resourceFile.value = '';
      el.resourceFile.disabled = true;
      el.resourceFile.required = false;
      el.resourceFile.hidden = true;
    }

    if (el.uploadProgress) {
      el.uploadProgress.hidden = true;
    }

    if (el.resourceUrl) {
      el.resourceUrl.required = true;
      el.resourceUrl.placeholder =
        'Paste a public Google Drive, YouTube, or website URL';
    }
  }

  // =====================================================
  // ADMIN AUTHORIZATION
  // =====================================================

  function isAuthorizedAdmin(user) {
    return Boolean(
      user &&
      user.app_metadata &&
      user.app_metadata.role === 'admin'
    );
  }

  async function handleUnauthorizedUser() {
    currentUser = null;
    showLogin();

    setStatus(
      el.loginStatus,
      'This account does not have administrator access.',
      'error'
    );

    if (supabaseClient) {
      await supabaseClient.auth.signOut();
    }
  }

  async function establishAdminSession(user) {
    if (!isAuthorizedAdmin(user)) {
      await handleUnauthorizedUser();
      return false;
    }

    currentUser = user;
    showDashboard();

    setStatus(
      el.loginStatus,
      '',
      'info'
    );

    await loadDashboardData();

    return true;
  }

  // =====================================================
  // LOGIN
  // =====================================================

  if (el.loginForm) {
    el.loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (!supabaseClient) {
        setStatus(
          el.loginStatus,
          'Supabase is not configured correctly.',
          'error'
        );
        return;
      }

      const email = String(el.email?.value || '').trim();
      const password = String(el.password?.value || '');

      if (!email || !password) {
        setStatus(
          el.loginStatus,
          'Please enter your email and password.',
          'error'
        );
        return;
      }

      setButtonLoading(
        el.loginButton,
        true,
        'Login'
      );

      setStatus(
        el.loginStatus,
        'Verifying administrator account...',
        'info'
      );

      try {
        const { data, error } =
          await supabaseClient.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;

        if (!isAuthorizedAdmin(data.user)) {
          await handleUnauthorizedUser();
          return;
        }

        await establishAdminSession(data.user);
        clearLoginForm();

      } catch (error) {
        console.error('SAIFNEX Admin Login:', error);

        setStatus(
          el.loginStatus,
          'Login failed. Please check your credentials and try again.',
          'error'
        );
      } finally {
        setButtonLoading(
          el.loginButton,
          false,
          'Login'
        );
      }
    });
  }

  // =====================================================
  // SESSION RESTORATION
  // =====================================================

  async function restoreSession() {
    if (!supabaseClient) {
      showLogin();

      setStatus(
        el.loginStatus,
        'Unable to connect to Supabase.',
        'error'
      );

      return;
    }

    try {
      const { data, error } =
        await supabaseClient.auth.getSession();

      if (error) throw error;

      const user = data.session?.user;

      if (!user) {
        showLogin();
        return;
      }

      await establishAdminSession(user);

    } catch (error) {
      console.error('SAIFNEX Session Error:', error);

      showLogin();

      setStatus(
        el.loginStatus,
        'Could not restore your admin session. Please log in again.',
        'error'
      );
    }
  }

  // =====================================================
  // DASHBOARD DATA
  // =====================================================

  async function loadDashboardData() {
    if (!supabaseClient || !currentUser || isLoadingDashboard) {
      return;
    }

    isLoadingDashboard = true;

    setStatus(
      el.dashboardStatus,
      'Loading dashboard...',
      'info'
    );

    try {
      await Promise.all([
        loadResources(),
        loadMessages()
      ]);

      updateDashboardStats();

      setStatus(
        el.dashboardStatus,
        'Dashboard data loaded.',
        'success'
      );

    } catch (error) {
      console.error('SAIFNEX Dashboard Error:', error);

      setStatus(
        el.dashboardStatus,
        'Some dashboard information could not be loaded.',
        'error'
      );
    } finally {
      isLoadingDashboard = false;
    }
  }

  // =====================================================
  // RESOURCE VALIDATION
  // =====================================================

  function validateResource(data) {
    if (!data.title) {
      return 'Please enter a resource title.';
    }

    if (!CATEGORIES.includes(data.category)) {
      return 'Please select a valid category.';
    }

    if (!RESOURCE_TYPES.includes(data.resource_type)) {
      return 'Please select a valid resource type.';
    }

    if (!data.resource_url) {
      return 'Please enter a resource URL.';
    }

    if (!safeUrl(data.resource_url)) {
      return 'Please enter a valid HTTP or HTTPS URL.';
    }

    return null;
  }

  // =====================================================
  // ADD RESOURCE
  // =====================================================

  if (el.resourceForm) {
    el.resourceForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (!supabaseClient || !currentUser) {
        setStatus(
          el.resourceStatus,
          'Please log in as an administrator first.',
          'error'
        );
        return;
      }

      if (isSavingResource) return;

      const resourceData = {
        title: String(el.resourceTitle?.value || '').trim(),
        category: String(el.resourceCategory?.value || '').trim(),
        description: String(el.resourceDescription?.value || '').trim(),
        resource_url: String(el.resourceUrl?.value || '').trim(),
        resource_type: String(el.resourceType?.value || '').trim()
      };

      const validationError = validateResource(resourceData);

      if (validationError) {
        setStatus(
          el.resourceStatus,
          validationError,
          'error'
        );
        return;
      }

      isSavingResource = true;

      setButtonLoading(
        el.resourceSubmit,
        true,
        'Add Resource'
      );

      setStatus(
        el.resourceStatus,
        'Adding resource...',
        'info'
      );

      try {
        // Only confirmed learning_resources columns are inserted.
        const { data, error } = await supabaseClient
          .from('learning_resources')
          .insert([resourceData])
          .select(
            'id, created_at, title, category, description, resource_url, resource_type'
          );

        if (error) throw error;

        if (data?.length) {
          resources.unshift(data[0]);
          renderResources();
        } else {
          await loadResources();
        }

        el.resourceForm.reset();

        setStatus(
          el.resourceStatus,
          'Resource added successfully.',
          'success'
        );

      } catch (error) {
        console.error('SAIFNEX Add Resource:', error);

        setStatus(
          el.resourceStatus,
          'Could not add resource. Check the database permissions and try again.',
          'error'
        );
      } finally {
        isSavingResource = false;

        setButtonLoading(
          el.resourceSubmit,
          false,
          'Add Resource'
        );
      }
    });
  }

  // =====================================================
  // LOAD RESOURCES
  // =====================================================

  async function loadResources() {
    if (!supabaseClient || !el.resourcesList) return;

    const { data, error } = await supabaseClient
      .from('learning_resources')
      .select(
        'id, created_at, title, category, description, resource_url, resource_type'
      )
      .order('created_at', { ascending: false });

    if (error) throw error;

    resources = data || [];

    renderResources();
  }

  // =====================================================
  // RESOURCE CARD
  // =====================================================

  function createActionButton(label, className, callback) {
    const button = createElement(
      'button',
      className,
      label
    );

    button.type = 'button';
    button.addEventListener('click', callback);

    return button;
  }

  function renderResourceCard(resource) {
    const card = createElement(
      'article',
      'admin-resource-card'
    );

    const heading = createElement(
      'h3',
      'admin-resource-title',
      resource.title || 'Untitled Resource'
    );

    const category = createElement(
      'p',
      'admin-resource-category',
      `Category: ${resource.category || 'Not specified'}`
    );

    const type = createElement(
      'p',
      'admin-resource-type',
      `Type: ${resource.resource_type || 'link'}`
    );

    const description = createElement(
      'p',
      'admin-resource-description',
      resource.description || 'No description provided.'
    );

    const date = createElement(
      'small',
      'admin-resource-date',
      formatDate(resource.created_at)
    );

    card.append(
      heading,
      category,
      type,
      description,
      date
    );

    const url = safeUrl(resource.resource_url);

    if (url) {
      const openLink = createElement(
        'a',
        'admin-resource-open',
        'Open Resource'
      );

      openLink.href = url;
      openLink.target = '_blank';
      openLink.rel = 'noopener noreferrer';

      card.appendChild(openLink);
    }

    const actions = createElement(
      'div',
      'admin-resource-actions'
    );

    actions.appendChild(
      createActionButton(
        'Edit',
        'admin-edit-button',
        () => editResource(resource)
      )
    );

    actions.appendChild(
      createActionButton(
        'Delete',
        'admin-delete-button',
        () => deleteResource(resource)
      )
    );

    card.appendChild(actions);

    return card;
  }

  function renderResources() {
    if (!el.resourcesList) return;

    el.resourcesList.replaceChildren();

    if (!resources.length) {
      el.resourcesList.appendChild(
        createElement(
          'p',
          'admin-empty-state',
          'No resources have been added yet.'
        )
      );

      return;
    }

    resources.forEach(resource => {
      el.resourcesList.appendChild(
        renderResourceCard(resource)
      );
    });
  }

  // =====================================================
  // EDIT RESOURCE
  // =====================================================

  async function editResource(resource) {
    if (!supabaseClient || !currentUser) return;

    const title = window.prompt(
      'Enter resource title:',
      resource.title || ''
    );

    if (title === null) return;

    const category = window.prompt(
      `Enter category exactly as shown:\n${CATEGORIES.join('\n')}`,
      resource.category || ''
    );

    if (category === null) return;

    const description = window.prompt(
      'Enter resource description:',
      resource.description || ''
    );

    if (description === null) return;

    const url = window.prompt(
      'Enter public resource URL:',
      resource.resource_url || ''
    );

    if (url === null) return;

    const type = window.prompt(
      'Enter resource type: link, pdf, or video',
      resource.resource_type || 'link'
    );

    if (type === null) return;

    const updated = {
      title: title.trim(),
      category: category.trim(),
      description: description.trim(),
      resource_url: url.trim(),
      resource_type: type.trim().toLowerCase()
    };

    const validationError = validateResource(updated);

    if (validationError) {
      window.alert(validationError);
      return;
    }

    if (!window.confirm('Save these resource changes?')) {
      return;
    }

    setStatus(
      el.resourceStatus,
      'Updating resource...',
      'info'
    );

    try {
      const { data, error } = await supabaseClient
        .from('learning_resources')
        .update(updated)
        .eq('id', resource.id)
        .select(
          'id, created_at, title, category, description, resource_url, resource_type'
        );

      if (error) throw error;

      if (!data?.length) {
        throw new Error('No resource was updated. Check admin permissions.');
      }

      await loadResources();

      setStatus(
        el.resourceStatus,
        'Resource updated successfully.',
        'success'
      );

    } catch (error) {
      console.error('SAIFNEX Edit Resource:', error);

      setStatus(
        el.resourceStatus,
        'Could not update resource.',
        'error'
      );
    }
  }

  // =====================================================
  // DELETE RESOURCE
  // =====================================================

  async function deleteResource(resource) {
    if (!supabaseClient || !currentUser) return;

    const confirmed = window.confirm(
      `Delete "${resource.title}" permanently?`
    );

    if (!confirmed) return;

    setStatus(
      el.resourceStatus,
      'Deleting resource...',
      'info'
    );

    try {
      // External URLs are not deleted from their original services.
      // Only the database record is deleted.
      const { error } = await supabaseClient
        .from('learning_resources')
        .delete()
        .eq('id', resource.id);

      if (error) throw error;

      resources = resources.filter(
        item => item.id !== resource.id
      );

      renderResources();

      setStatus(
        el.resourceStatus,
        'Resource deleted successfully.',
        'success'
      );

    } catch (error) {
      console.error('SAIFNEX Delete Resource:', error);

      setStatus(
        el.resourceStatus,
        'Could not delete resource. Check admin permissions.',
        'error'
      );
    }
  }

  // =====================================================
  // LOAD CONTACT MESSAGES
  // =====================================================

  async function loadMessages() {
    if (!supabaseClient || !el.messagesList) return;

    let result = await supabaseClient
      .from('contacts')
      .select(
        'id, created_at, full_name, email, subject, message, is_read'
      )
      .order('created_at', { ascending: false });

    if (result.error) {
      const errorText = String(
        result.error.message || ''
      ).toLowerCase();

      // Graceful fallback if contacts.is_read does not exist.
      if (
        errorText.includes('is_read') ||
        errorText.includes('column')
      ) {
        supportsReadStatus = false;

        result = await supabaseClient
          .from('contacts')
          .select(
            'id, created_at, full_name, email, subject, message'
          )
          .order('created_at', { ascending: false });
      }
    }

    if (result.error) throw result.error;

    messages = result.data || [];

    renderMessages();
    updateDashboardStats();
  }

  // =====================================================
  // MESSAGE CARD
  // =====================================================

  function renderMessageCard(message) {
    const isRead = Boolean(message.is_read);

    const card = createElement(
      'article',
      `admin-message-card ${isRead ? 'is-read' : 'is-unread'}`
    );

    const heading = createElement(
      'h3',
      'admin-message-name',
      message.full_name || 'Unknown Sender'
    );

    const email = createElement(
      'p',
      'admin-message-email',
      message.email || 'No email'
    );

    const subject = createElement(
      'p',
      'admin-message-subject',
      `Subject: ${message.subject || 'No subject'}`
    );

    const body = createElement(
      'p',
      'admin-message-body',
      message.message || ''
    );

    const date = createElement(
      'small',
      'admin-message-date',
      formatDate(message.created_at)
    );

    const status = createElement(
      'span',
      'admin-message-status',
      supportsReadStatus
        ? (isRead ? 'Read' : 'Unread')
        : 'Status unavailable'
    );

    card.append(
      heading,
      email,
      subject,
      body,
      date,
      status
    );

    const actions = createElement(
      'div',
      'admin-message-actions'
    );

    if (supportsReadStatus) {
      actions.appendChild(
        createActionButton(
          isRead ? 'Mark Unread' : 'Mark Read',
          'admin-read-button',
          () => toggleMessageRead(message)
        )
      );
    }

    actions.appendChild(
      createActionButton(
        'Delete',
        'admin-delete-button',
        () => deleteMessage(message)
      )
    );

    card.appendChild(actions);

    return card;
  }

  // =====================================================
  // RENDER MESSAGES
  // =====================================================

  function renderMessages() {
    if (!el.messagesList) return;

    el.messagesList.replaceChildren();

    const search = normalizeText(
      el.messageSearch?.value || ''
    );

    const filtered = messages.filter(message => {
      const searchable = normalizeText([
        message.full_name,
        message.email,
        message.subject,
        message.message
      ].join(' '));

      return searchable.includes(search);
    });

    if (!filtered.length) {
      el.messagesList.appendChild(
        createElement(
          'p',
          'admin-empty-state',
          search
            ? 'No matching messages found.'
            : 'No messages available yet.'
        )
      );

      return;
    }

    filtered.forEach(message => {
      el.messagesList.appendChild(
        renderMessageCard(message)
      );
    });
  }

  // =====================================================
  // MARK MESSAGE READ / UNREAD
  // =====================================================

  async function toggleMessageRead(message) {
    if (!supabaseClient || !supportsReadStatus) return;

    const nextValue = !Boolean(message.is_read);

    try {
      const { error } = await supabaseClient
        .from('contacts')
        .update({ is_read: nextValue })
        .eq('id', message.id);

      if (error) throw error;

      message.is_read = nextValue;

      renderMessages();
      updateDashboardStats();

      setStatus(
        el.dashboardStatus,
        nextValue
          ? 'Message marked as read.'
          : 'Message marked as unread.',
        'success'
      );

    } catch (error) {
      console.error('SAIFNEX Message Status:', error);

      setStatus(
        el.dashboardStatus,
        'Could not update message status. Check the contacts table and permissions.',
        'error'
      );
    }
  }

  // =====================================================
  // DELETE MESSAGE
  // =====================================================

  async function deleteMessage(message) {
    if (!supabaseClient || !currentUser) return;

    const confirmed = window.confirm(
      'Are you sure you want to delete this message?'
    );

    if (!confirmed) return;

    try {
      const { error } = await supabaseClient
        .from('contacts')
        .delete()
        .eq('id', message.id);

      if (error) throw error;

      messages = messages.filter(
        item => item.id !== message.id
      );

      renderMessages();
      updateDashboardStats();

      setStatus(
        el.dashboardStatus,
        'Message deleted successfully.',
        'success'
      );

    } catch (error) {
      console.error('SAIFNEX Delete Message:', error);

      setStatus(
        el.dashboardStatus,
        'Could not delete message. Check admin permissions.',
        'error'
      );
    }
  }

  // =====================================================
  // DASHBOARD STATISTICS
  // =====================================================

  function updateDashboardStats() {
    if (el.totalMessages) {
      el.totalMessages.textContent = String(messages.length);
    }

    if (el.unreadMessages) {
      const unread = supportsReadStatus
        ? messages.filter(message => !message.is_read).length
        : '—';

      el.unreadMessages.textContent = String(unread);
    }
  }

  // =====================================================
  // SEARCH MESSAGES
  // =====================================================

  if (el.messageSearch) {
    el.messageSearch.addEventListener(
      'input',
      renderMessages
    );
  }

  // =====================================================
  // REFRESH DASHBOARD
  // =====================================================

  if (el.refreshMessages) {
    el.refreshMessages.addEventListener('click', async () => {
      if (!currentUser) return;

      setButtonLoading(
        el.refreshMessages,
        true,
        'Refresh Messages'
      );

      try {
        await loadMessages();

        setStatus(
          el.dashboardStatus,
          'Messages refreshed.',
          'success'
        );
      } catch (error) {
        console.error('SAIFNEX Refresh Messages:', error);

        setStatus(
          el.dashboardStatus,
          'Could not refresh messages.',
          'error'
        );
      } finally {
        setButtonLoading(
          el.refreshMessages,
          false,
          'Refresh Messages'
        );
      }
    });
  }

  // =====================================================
  // LOGOUT
  // =====================================================

  if (el.logout) {
    el.logout.addEventListener('click', async () => {
      if (!supabaseClient) return;

      const confirmed = window.confirm(
        'Are you sure you want to log out?'
      );

      if (!confirmed) return;

      setButtonLoading(
        el.logout,
        true,
        'Logout'
      );

      try {
        const { error } = await supabaseClient.auth.signOut();

        if (error) throw error;

        currentUser = null;
        resources = [];
        messages = [];

        if (el.resourcesList) {
          el.resourcesList.replaceChildren();
        }

        if (el.messagesList) {
          el.messagesList.replaceChildren();
        }

        updateDashboardStats();
        showLogin();

        setStatus(
          el.loginStatus,
          'You have been logged out successfully.',
          'success'
        );

      } catch (error) {
        console.error('SAIFNEX Logout:', error);

        setStatus(
          el.dashboardStatus,
          'Logout failed. Please try again.',
          'error'
        );
      } finally {
        setButtonLoading(
          el.logout,
          false,
          'Logout'
        );
      }
    });
  }

  // =====================================================
  // INITIALIZATION
  // =====================================================

  function initialize() {
    configureExternalLinkMode();
    showLogin();

    if (!supabaseClient) {
      setStatus(
        el.loginStatus,
        'Supabase could not be initialized. Check the configuration.',
        'error'
      );

      return;
    }

    restoreSession();
  }

  initialize();

})();
