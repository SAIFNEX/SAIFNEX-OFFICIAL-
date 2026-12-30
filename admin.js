
'use strict';

(() => {
  // ==========================================
  // SAIFNEX ADMIN PANEL
  // ==========================================

  const SUPABASE_URL = 'https://gfzprrxixfmgqrcogbbv.supabase.co';

  // اپنی موجودہ Supabase Publishable Key یہاں رکھیں۔
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_yi1kfV-hhuQIRJd8YgLTHw_8x44Osse';

  // ==========================================
  // SUPABASE INITIALIZATION
  // ==========================================

  let supabaseClient = null;

  const isConfigured =
    SUPABASE_URL.startsWith('https://') &&
    SUPABASE_URL.endsWith('.supabase.co') &&
    SUPABASE_PUBLISHABLE_KEY.length > 20 &&
    !SUPABASE_PUBLISHABLE_KEY.includes('YOUR_') &&
    !SUPABASE_PUBLISHABLE_KEY.includes('PASTE_');

  if (window.supabase && isConfigured) {
    supabaseClient = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY
    );
  }

  // ==========================================
  // ELEMENTS
  // ==========================================

  const loginForm = document.getElementById('adminLoginForm');
  const loginSection = document.getElementById('adminLoginSection');
  const dashboard = document.getElementById('adminDashboard');

  const loginStatus = document.getElementById('loginStatus');
  const dashboardStatus = document.getElementById('dashboardStatus');

  const adminEmail = document.getElementById('adminEmail');
  const adminPassword = document.getElementById('adminPassword');
  const loginButton = document.getElementById('adminLoginButton');

  const totalMessages = document.getElementById('totalMessages');
  const unreadMessages = document.getElementById('unreadMessages');

  const messagesList = document.getElementById('messagesList');
  const messageSearch = document.getElementById('messageSearch');

  const refreshButton = document.getElementById('refreshMessages');
  const logoutButton = document.getElementById('adminLogout');

  const resourceForm = document.getElementById('resourceForm');
  const resourceTitle = document.getElementById('resourceTitle');
  const resourceCategory = document.getElementById('resourceCategory');
  const resourceDescription = document.getElementById('resourceDescription');
  const resourceUrl = document.getElementById('resourceUrl');
  const resourceType = document.getElementById('resourceType');
  const resourceSubmit = document.getElementById('resourceSubmit');

  const resourceStatus = document.getElementById('resourceStatus');
  const resourcesList = document.getElementById('resourcesList');

  // NEW DIRECT UPLOAD ELEMENTS

  const resourceFile = document.getElementById('resourceFile');
  const uploadProgress = document.getElementById('uploadProgress');

  // ==========================================
  // DATA
  // ==========================================

  let allMessages = [];
  let allResources = [];

  // ==========================================
  // GENERAL HELPERS
  // ==========================================

  function setStatus(element, message, type = 'info') {
    if (!element) return;

    element.textContent = message;
    element.dataset.type = type;
  }

  function setButtonLoading(button, loading, normalText) {
    if (!button) return;

    button.disabled = loading;
    button.textContent = loading ? 'Please wait...' : normalText;
  }

  function formatDate(dateValue) {
    if (!dateValue) return 'Date unavailable';

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return 'Date unavailable';
    }

    return date.toLocaleString();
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

  // RESOURCE TYPE NORMALIZATION

  function normalizeResourceType(value) {
    const type = String(value || '').trim().toLowerCase();

    if (type === 'link' || type === 'website') {
      return 'website';
    }

    return type || 'website';
  }

  function setResourceTypeValue(selectElement, value) {
    if (!selectElement) return;

    const normalizedValue = normalizeResourceType(value);

    let matchingOption = Array.from(selectElement.options).find(
      option =>
        option.value.toLowerCase() === normalizedValue ||
        (
          normalizedValue === 'website' &&
          option.value.toLowerCase() === 'link'
        ) ||
        (
          normalizedValue === 'website' &&
          option.textContent.trim().toLowerCase() === 'website'
        )
    );

    // Support uploaded resource types without changing admin.html.

    if (!matchingOption) {
      const labels = {
        image: 'Image',
        document: 'Word Document'
      };

      if (labels[normalizedValue]) {
        matchingOption = document.createElement('option');
        matchingOption.value = normalizedValue;
        matchingOption.textContent = labels[normalizedValue];
        selectElement.appendChild(matchingOption);
      }
    }

    if (matchingOption) {
      selectElement.value = matchingOption.value;
    }
  }

  function showLogin() {
    if (loginSection) loginSection.hidden = false;
    if (dashboard) dashboard.hidden = true;
  }

  function showDashboard() {
    if (loginSection) loginSection.hidden = true;
    if (dashboard) dashboard.hidden = false;
  }

  function getFriendlyError(error) {
    const message = String(error?.message || '').toLowerCase();

    if (
      message.includes('invalid login credentials') ||
      message.includes('invalid email or password')
    ) {
      return 'Email or password is incorrect.';
    }

    if (message.includes('admin access not authorized')) {
      return 'This account does not have admin access.';
    }

    if (message.includes('permission denied')) {
      return 'You do not have permission to perform this action.';
    }

    if (
      message.includes('row-level security') ||
      message.includes('violates row-level security')
    ) {
      return 'Database or Storage security policy blocked this action.';
    }

    if (message.includes('unsupported file format')) {
      return 'This file format is not supported.';
    }

    if (message.includes('file type does not match')) {
      return 'The selected file type could not be verified.';
    }

    if (
      message.includes('network') ||
      message.includes('fetch')
    ) {
      return 'Network error. Please check your internet connection.';
    }

    if (
      message.includes('payload too large') ||
      message.includes('file size')
    ) {
      return 'The file is too large or exceeds the Storage upload limit.';
    }

    return error?.message || 'Something went wrong. Please try again.';
  }

  // ==========================================
  // MEDIA FILE VALIDATION
  // ==========================================

  function getMediaInfo(file) {
    const extension = file.name.split('.').pop().toLowerCase();

    const allowedTypes = {
      pdf: {
        mime: 'application/pdf',
        type: 'pdf'
      },

      doc: {
        mime: 'application/msword',
        type: 'document'
      },

      docx: {
        mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        type: 'document'
      },

      jpg: {
        mime: 'image/jpeg',
        type: 'image'
      },

      jpeg: {
        mime: 'image/jpeg',
        type: 'image'
      },

      png: {
        mime: 'image/png',
        type: 'image'
      },

      webp: {
        mime: 'image/webp',
        type: 'image'
      },

      mp4: {
        mime: 'video/mp4',
        type: 'video'
      },

      webm: {
        mime: 'video/webm',
        type: 'video'
      }
    };

    const info = allowedTypes[extension];

    if (!info) {
      throw new Error('Unsupported file format.');
    }

    if (file.type && file.type !== info.mime) {
      throw new Error('File type does not match its extension.');
    }

    return info;
  }

  function createStorageFileName(file) {
    const cleanName = file.name
      .normalize('NFKD')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/_+/g, '_');

    return `${Date.now()}-${cleanName}`;
  }

  // ==========================================
  // CONFIGURATION CHECK
  // ==========================================

  function checkConfiguration() {
    if (!window.supabase) {
      setStatus(
        loginStatus,
        'Supabase library could not be loaded.',
        'error'
      );

      return false;
    }

    if (!supabaseClient) {
      setStatus(
        loginStatus,
        'Please configure your Supabase Project URL and Publishable Key in admin.js.',
        'error'
      );

      return false;
    }

    return true;
  }

  // ==========================================
  // ADMIN AUTHORIZATION
  // ==========================================

  async function verifyAdmin() {
    if (!supabaseClient) return false;

    const {
      data: { user },
      error
    } = await supabaseClient.auth.getUser();

    if (error || !user) {
      return false;
    }

    return user.app_metadata?.role === 'admin';
  }

  // ==========================================
  // LOGIN
  // ==========================================

  if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (!checkConfiguration()) return;

      const email = adminEmail?.value.trim();
      const password = adminPassword?.value;

      if (!email || !password) {
        setStatus(
          loginStatus,
          'Please enter your email and password.',
          'error'
        );

        return;
      }

      setButtonLoading(loginButton, true, 'Login to Dashboard');

      setStatus(loginStatus, 'Signing in...', 'info');

      try {
        const { error } = await supabaseClient.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        const isAdmin = await verifyAdmin();

        if (!isAdmin) {
          await supabaseClient.auth.signOut();

          throw new Error('Admin access not authorized.');
        }

        setStatus(
          loginStatus,
          'Login successful.',
          'success'
        );

        showDashboard();

        await Promise.all([
          loadMessages(),
          loadResources()
        ]);

      } catch (error) {
        console.error('Admin login error:', error);

        setStatus(
          loginStatus,
          getFriendlyError(error),
          'error'
        );

      } finally {
        setButtonLoading(loginButton, false, 'Login to Dashboard');
      }
    });
  }

  // ==========================================
  // LOAD CONTACT MESSAGES
  // ==========================================

  async function loadMessages() {
    if (!supabaseClient || !messagesList) return;

    setStatus(
      dashboardStatus,
      'Loading messages...',
      'info'
    );

    try {
      const { data, error } = await supabaseClient
        .from('contacts')
        .select(
          'id, created_at, full_name, email, subject, message, is_read'
        )
        .order('created_at', { ascending: false });

      if (error) throw error;

      allMessages = data || [];

      if (totalMessages) {
        totalMessages.textContent = allMessages.length;
      }

      if (unreadMessages) {
        unreadMessages.textContent =
          allMessages.filter(item => !item.is_read).length;
      }

      renderMessages();

      setStatus(
        dashboardStatus,
        'Messages loaded successfully.',
        'success'
      );

    } catch (error) {
      console.error('Load messages error:', error);

      setStatus(
        dashboardStatus,
        getFriendlyError(error),
        'error'
      );

      messagesList.replaceChildren(
        createElement(
          'p',
          'empty-state',
          'Unable to load messages.'
        )
      );
    }
  }

  // ==========================================
  // RENDER CONTACT MESSAGES
  // ==========================================

  function renderMessages() {
    if (!messagesList) return;

    messagesList.replaceChildren();

    const searchTerm = messageSearch
      ? messageSearch.value.trim().toLowerCase()
      : '';

    const filteredMessages = allMessages.filter(message => {
      const searchableText = [
        message.full_name,
        message.email,
        message.subject,
        message.message
      ].join(' ').toLowerCase();

      return searchableText.includes(searchTerm);
    });

    if (!filteredMessages.length) {
      messagesList.appendChild(
        createElement(
          'p',
          'empty-state',
          'No messages found.'
        )
      );

      return;
    }

    filteredMessages.forEach(message => {
      const card = createElement('article', 'card admin-message-card');

      const heading = createElement('div', 'admin-message-heading');

      const name = createElement(
        'h3',
        'admin-message-name',
        message.full_name || 'Unknown'
      );

      const status = createElement(
        'span',
        message.is_read ? 'message-read' : 'message-unread',
        message.is_read ? 'Read' : 'Unread'
      );

      heading.append(name, status);

      const email = createElement(
        'p',
        'admin-message-email',
        message.email || 'No email'
      );

      const subject = createElement(
        'h4',
        'admin-message-subject',
        message.subject || 'No subject'
      );

      const content = createElement(
        'p',
        'admin-message-content',
        message.message || 'No message content'
      );

      const date = createElement(
        'small',
        'admin-message-date',
        formatDate(message.created_at)
      );

      const actions = createElement(
        'div',
        'admin-message-actions'
      );

      const readButton = createElement(
        'button',
        'primary-btn',
        message.is_read ? 'Mark Unread' : 'Mark Read'
      );

      readButton.type = 'button';

      readButton.addEventListener('click', () => {
        toggleMessageStatus(message);
      });

      const deleteButton = createElement(
        'button',
        'primary-btn delete-btn',
        'Delete'
      );

      deleteButton.type = 'button';

      deleteButton.addEventListener('click', () => {
        deleteMessage(message);
      });

      actions.append(readButton, deleteButton);

      card.append(
        heading,
        email,
        subject,
        content,
        date,
        actions
      );

      messagesList.appendChild(card);
    });
  }

  // ==========================================
  // READ / UNREAD
  // ==========================================

  async function toggleMessageStatus(message) {
    if (!supabaseClient) return;

    try {
      const { error } = await supabaseClient
        .from('contacts')
        .update({
          is_read: !message.is_read
        })
        .eq('id', message.id);

      if (error) throw error;

      await loadMessages();

    } catch (error) {
      console.error('Message status error:', error);

      setStatus(
        dashboardStatus,
        getFriendlyError(error),
        'error'
      );
    }
  }

  // ==========================================
  // DELETE MESSAGE
  // ==========================================

  async function deleteMessage(message) {
    if (!supabaseClient) return;

    if (!confirm('Are you sure you want to delete this message?')) {
      return;
    }

    try {
      const { error } = await supabaseClient
        .from('contacts')
        .delete()
        .eq('id', message.id);

      if (error) throw error;

      await loadMessages();

      setStatus(
        dashboardStatus,
        'Message deleted successfully.',
        'success'
      );

    } catch (error) {
      console.error('Delete message error:', error);

      setStatus(
        dashboardStatus,
        getFriendlyError(error),
        'error'
      );
    }
  }

  // ==========================================
  // LOAD LEARNING RESOURCES
  // ==========================================

  async function loadResources() {
    if (!supabaseClient || !resourcesList) return;

    setStatus(
      resourceStatus,
      'Loading resources...',
      'info'
    );

    try {
      const { data, error } = await supabaseClient
        .from('learning_resources')
        .select(
          'id, created_at, title, category, description, resource_url, resource_type, storage_path, file_name, mime_type, file_size, is_published'
        )
        .order('created_at', { ascending: false });

      if (error) throw error;

      allResources = data || [];

      renderResources();

      setStatus(
        resourceStatus,
        'Resources loaded successfully.',
        'success'
      );

    } catch (error) {
      console.error('Load resources error:', error);

      setStatus(
        resourceStatus,
        getFriendlyError(error),
        'error'
      );

      resourcesList.replaceChildren(
        createElement(
          'p',
          'empty-state',
          'Unable to load resources.'
        )
      );
    }
  }

  // ==========================================
  // RENDER LEARNING RESOURCES
  // ==========================================

  function renderResources() {
    if (!resourcesList) return;

    resourcesList.replaceChildren();

    if (!allResources.length) {
      resourcesList.appendChild(
        createElement(
          'p',
          'empty-state',
          'No learning resources available.'
        )
      );

      return;
    }

    allResources.forEach(resource => {
      const card = createElement(
        'article',
        'card admin-resource-card'
      );

      const title = createElement(
        'h3',
        '',
        resource.title || 'Untitled Resource'
      );

      const category = createElement(
        'p',
        '',
        `Category: ${resource.category || 'General'}`
      );

      const description = createElement(
        'p',
        '',
        resource.description || 'No description'
      );

      const type = createElement(
        'small',
        '',
        `Type: ${resource.resource_type || 'link'}`
      );

      const safeUrl = getSafeUrl(resource.resource_url);

      if (safeUrl) {
        const link = createElement(
          'a',
          'resource-link',
          resource.file_name ? 'Open Uploaded File' : 'Open Resource'
        );

        link.href = safeUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';

        card.append(title, category, description, type, link);

      } else {
        const warning = createElement(
          'p',
          'resource-warning',
          'Invalid or unavailable resource URL.'
        );

        card.append(title, category, description, type, warning);
      }

      if (resource.file_name) {
        card.appendChild(
          createElement(
            'small',
            'resource-file-name',
            `File: ${resource.file_name}`
          )
        );
      }

      const actions = createElement(
        'div',
        'admin-resource-actions'
      );

      const editButton = createElement(
        'button',
        'primary-btn',
        'Edit'
      );

      editButton.type = 'button';

      editButton.addEventListener('click', () => {
        openResourceEditor(resource, card);
      });

      const deleteButton = createElement(
        'button',
        'primary-btn delete-btn',
        'Delete'
      );

      deleteButton.type = 'button';

      deleteButton.addEventListener('click', () => {
        deleteResource(resource);
      });

      actions.append(editButton, deleteButton);

      card.appendChild(actions);

      resourcesList.appendChild(card);
    });
  }

  // ==========================================
  // EDIT RESOURCE
  // ==========================================

  function openResourceEditor(resource, card) {
    if (card.querySelector('.resource-edit-form')) return;

    const editForm = createElement(
      'form',
      'resource-edit-form'
    );

    const titleLabel = createElement('label', '', 'Title');

    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.required = true;
    titleInput.maxLength = 150;
    titleInput.value = resource.title || '';

    titleLabel.appendChild(titleInput);

    const categoryLabel = createElement(
      'label',
      '',
      'Category'
    );

    const categoryInput = resourceCategory.cloneNode(true);
    categoryInput.removeAttribute('id');
    categoryInput.removeAttribute('name');
    categoryInput.value = resource.category || '';

    categoryLabel.appendChild(categoryInput);

    const descriptionLabel = createElement(
      'label',
      '',
      'Description'
    );

    const descriptionInput = document.createElement('textarea');
    descriptionInput.value = resource.description || '';
    descriptionInput.maxLength = 2000;

    descriptionLabel.appendChild(descriptionInput);

    const urlLabel = createElement('label', '', 'Resource URL');

    const urlInput = document.createElement('input');
    urlInput.type = 'url';
    urlInput.required = true;
    urlInput.value = resource.resource_url || '';

    urlLabel.appendChild(urlInput);

    const typeLabel = createElement(
      'label',
      '',
      'Resource Type'
    );

    const typeInput = resourceType.cloneNode(true);
    typeInput.removeAttribute('id');
    typeInput.removeAttribute('name');

    setResourceTypeValue(
      typeInput,
      resource.resource_type || 'website'
    );

    typeLabel.appendChild(typeInput);

    const saveButton = createElement(
      'button',
      'primary-btn',
      'Save Changes'
    );

    saveButton.type = 'submit';

    const cancelButton = createElement(
      'button',
      'primary-btn cancel-btn',
      'Cancel'
    );

    cancelButton.type = 'button';

    cancelButton.addEventListener('click', () => {
      editForm.remove();
    });

    editForm.append(
      titleLabel,
      categoryLabel,
      descriptionLabel,
      urlLabel,
      typeLabel,
      saveButton,
      cancelButton
    );

    card.appendChild(editForm);

    editForm.addEventListener('submit', async event => {
      event.preventDefault();

      const safeUrl = getSafeUrl(urlInput.value);

      if (!safeUrl) {
        setStatus(
          resourceStatus,
          'Please enter a valid HTTP or HTTPS URL.',
          'error'
        );

        return;
      }

      const updatedResource = {
        title: titleInput.value.trim(),
        category: categoryInput.value,
        description: descriptionInput.value.trim(),
        resource_url: safeUrl,
        resource_type: normalizeResourceType(typeInput.value)
      };

      if (!updatedResource.title || !updatedResource.category) {
        setStatus(
          resourceStatus,
          'Title and category are required.',
          'error'
        );

        return;
      }

      saveButton.disabled = true;
      saveButton.textContent = 'Saving...';

      try {
        const { error } = await supabaseClient
          .from('learning_resources')
          .update(updatedResource)
          .eq('id', resource.id);

        if (error) throw error;

        await loadResources();

        setStatus(
          resourceStatus,
          'Resource updated successfully.',
          'success'
        );

      } catch (error) {
        console.error('Update resource error:', error);

        setStatus(
          resourceStatus,
          getFriendlyError(error),
          'error'
        );

        saveButton.disabled = false;
        saveButton.textContent = 'Save Changes';
      }
    });
  }

  // ==========================================
  // DELETE RESOURCE
  // ==========================================

  async function deleteResource(resource) {
    if (!supabaseClient) return;

    const confirmed = confirm(
      `Are you sure you want to delete "${resource.title}"?`
    );

    if (!confirmed) return;

    try {
      // Remove uploaded file first, if one exists.

      if (resource.storage_path) {
        const { error: storageError } = await supabaseClient.storage
          .from('saifnex-media')
          .remove([resource.storage_path]);

        if (storageError) throw storageError;
      }

      const { error } = await supabaseClient
        .from('learning_resources')
        .delete()
        .eq('id', resource.id);

      if (error) throw error;

      await loadResources();

      setStatus(
        resourceStatus,
        'Resource deleted successfully.',
        'success'
      );

    } catch (error) {
      console.error('Delete resource error:', error);

      setStatus(
        resourceStatus,
        getFriendlyError(error),
        'error'
      );
    }
  }

  // ==========================================
  // ADD RESOURCE - URL OR DIRECT FILE UPLOAD
  // ==========================================

  if (resourceForm) {
    resourceForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (!supabaseClient) {
        setStatus(
          resourceStatus,
          'Supabase is not configured.',
          'error'
        );

        return;
      }

      if (!resourceForm.reportValidity()) return;

      const title = resourceTitle.value.trim();
      const category = resourceCategory.value;
      const description = resourceDescription.value.trim();
      const selectedType = resourceType.value;

      const file = resourceFile?.files?.[0] || null;

      const enteredUrl = resourceUrl.value.trim();
      const safeUrl = enteredUrl ? getSafeUrl(enteredUrl) : null;

      if (!title || !category) {
        setStatus(
          resourceStatus,
          'Title and category are required.',
          'error'
        );

        return;
      }

      if (!file && !safeUrl) {
        setStatus(
          resourceStatus,
          'Please select a file or enter a valid Resource URL.',
          'error'
        );

        return;
      }

      if (enteredUrl && !safeUrl) {
        setStatus(
          resourceStatus,
          'Please enter a valid HTTP or HTTPS URL.',
          'error'
        );

        return;
      }

      let uploadedPath = null;

      setButtonLoading(
        resourceSubmit,
        true,
        'Add Resource'
      );

      if (uploadProgress) {
        uploadProgress.hidden = !file;
        uploadProgress.textContent = 'Uploading your file...';
      }

      try {
        const resourceData = {
          title,
          category,
          description,
          resource_url: safeUrl,
          resource_type: normalizeResourceType(selectedType),
          storage_path: null,
          file_name: null,
          mime_type: null,
          file_size: null,
          is_published: true
        };

        // DIRECT FILE UPLOAD

        if (file) {
          const mediaInfo = getMediaInfo(file);

          const fileName = createStorageFileName(file);

          const storagePath = `resources/${fileName}`;

          if (uploadProgress) {
            uploadProgress.hidden = false;
            uploadProgress.textContent =
              'Uploading file to SAIFNEX Storage...';
          }

          const { data: uploadData, error: uploadError } =
            await supabaseClient.storage
              .from('saifnex-media')
              .upload(storagePath, file, {
                cacheControl: '3600',
                upsert: false,
                contentType: mediaInfo.mime
              });

          if (uploadError) throw uploadError;

          uploadedPath = uploadData.path;

          const { data: publicData } = supabaseClient.storage
            .from('saifnex-media')
            .getPublicUrl(uploadedPath);

          const publicUrl = getSafeUrl(publicData?.publicUrl);

          if (!publicUrl) {
            throw new Error('Unable to generate public file URL.');
          }

          resourceData.resource_url = publicUrl;
          resourceData.resource_type = mediaInfo.type;
          resourceData.storage_path = uploadedPath;
          resourceData.file_name = file.name;
          resourceData.mime_type = mediaInfo.mime;
          resourceData.file_size = file.size;
        }

        if (uploadProgress && file) {
          uploadProgress.textContent =
            'Saving resource information...';
        }

        // INSERT DATABASE RECORD

        const { error: insertError } = await supabaseClient
          .from('learning_resources')
          .insert([resourceData]);

        if (insertError) throw insertError;

        resourceForm.reset();

        if (uploadProgress) {
          uploadProgress.hidden = true;
        }

        await loadResources();

        setStatus(
          resourceStatus,
          'Resource added successfully!',
          'success'
        );

      } catch (error) {
        console.error('Add resource error:', error);

        // CLEAN UP FILE IF DATABASE INSERT FAILS

        if (uploadedPath) {
          const { error: cleanupError } = await supabaseClient.storage
            .from('saifnex-media')
            .remove([uploadedPath]);

          if (cleanupError) {
            console.error(
              'Storage cleanup error:',
              cleanupError
            );
          }
        }

        if (uploadProgress) {
          uploadProgress.hidden = true;
        }

        setStatus(
          resourceStatus,
          getFriendlyError(error),
          'error'
        );

      } finally {
        setButtonLoading(
          resourceSubmit,
          false,
          'Add Resource'
        );
      }
    });
  }

  // ==========================================
  // MESSAGE SEARCH
  // ==========================================

  if (messageSearch) {
    messageSearch.addEventListener(
      'input',
      renderMessages
    );
  }

  // ==========================================
  // REFRESH DASHBOARD
  // ==========================================

  if (refreshButton) {
    refreshButton.addEventListener('click', async () => {
      setButtonLoading(
        refreshButton,
        true,
        'Refresh'
      );

      try {
        await Promise.all([
          loadMessages(),
          loadResources()
        ]);

        setStatus(
          dashboardStatus,
          'Dashboard refreshed successfully.',
          'success'
        );

      } catch (error) {
        console.error('Dashboard refresh error:', error);

        setStatus(
          dashboardStatus,
          getFriendlyError(error),
          'error'
        );

      } finally {
        setButtonLoading(
          refreshButton,
          false,
          'Refresh'
        );
      }
    });
  }

  // ==========================================
  // ADMIN LOGOUT
  // ==========================================

  if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
      if (!supabaseClient) return;

      setButtonLoading(
        logoutButton,
        true,
        'Logout'
      );

      try {
        const { error } = await supabaseClient.auth.signOut();

        if (error) throw error;

        showLogin();

        setStatus(
          loginStatus,
          'You have logged out successfully.',
          'success'
        );

      } catch (error) {
        console.error('Admin logout error:', error);

        setStatus(
          dashboardStatus,
          getFriendlyError(error),
          'error'
        );

      } finally {
        setButtonLoading(
          logoutButton,
          false,
          'Logout'
        );
      }
    });
  }

  // ==========================================
  // RESTORE ADMIN SESSION
  // ==========================================

  async function restoreAdminSession() {
    if (!supabaseClient) {
      showLogin();
      return;
    }

    try {
      const {
        data: { session },
        error
      } = await supabaseClient.auth.getSession();

      if (error) throw error;

      if (!session) {
        showLogin();
        return;
      }

      const isAdmin = await verifyAdmin();

      if (!isAdmin) {
        await supabaseClient.auth.signOut();

        showLogin();

        setStatus(
          loginStatus,
          'Admin authorization is required.',
          'error'
        );

        return;
      }

      showDashboard();

      await Promise.all([
        loadMessages(),
        loadResources()
      ]);

    } catch (error) {
      console.error(
        'Restore admin session error:',
        error
      );

      showLogin();

      setStatus(
        loginStatus,
        getFriendlyError(error),
        'error'
      );
    }
  }

  // ==========================================
  // INITIALIZE ADMIN PANEL
  // ==========================================

  if (!supabaseClient) {
    showLogin();
    checkConfiguration();
  } else {
    restoreAdminSession();
  }

})();
