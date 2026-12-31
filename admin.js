
'use strict';

(() => {
  // =====================================================
  // SAIFNEX — PROFESSIONAL ADMIN PANEL
  // Secure Authentication | Resources | Posters | Messages
  // =====================================================

  const SUPABASE_URL =
    'https://gfzprrxixfmgqrcogbbv.supabase.co';

  const SUPABASE_PUBLISHABLE_KEY =
    'sb_publishable_yi1kfV-hhuQIRJd8YgLTHw_8x44Osse';

  const TABLE_RESOURCES = 'learning_resources';
  const TABLE_CONTACTS = 'contacts';
  const STORAGE_BUCKET = 'saifnex-media';

  const MAX_POSTER_SIZE = 100 * 1024;
  const MAX_ORIGINAL_IMAGE_SIZE = 15 * 1024 * 1024;

  const CATEGORIES = [
    'Notes & PDFs',
    'Learning',
    'Video Editing',
    'Movies',
    'Technology & Tools',
    'Tips & Resources'
  ];

  const MOVIE_SUBCATEGORIES = [
    'Funny Movies',
    'Bollywood',
    'Hollywood',
    'Web Series'
  ];

  const RESOURCE_TYPES = [
    'link',
    'pdf',
    'video'
  ];

  const RESOURCE_COLUMNS =
    'id, created_at, title, category, subcategory, description, resource_url, resource_type, image_url';

  // =====================================================
  // INITIALIZATION
  // =====================================================

  if (!window.supabase) {
    console.error(
      'SAIFNEX: Supabase library is not loaded.'
    );
    return;
  }

  const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );

  const $ = id => document.getElementById(id);

  const el = {
    loginForm: $('adminLoginForm'),
    email: $('adminEmail'),
    password: $('adminPassword'),
    loginButton: $('adminLoginButton'),
    loginStatus: $('loginStatus'),

    loginSection: $('adminLoginSection'),
    dashboard: $('adminDashboard'),

    totalMessages: $('totalMessages'),
    unreadMessages: $('unreadMessages'),
    messagesList: $('messagesList'),
    dashboardStatus: $('dashboardStatus'),
    refreshMessages: $('refreshMessages'),
    logout: $('adminLogout'),
    messageSearch: $('messageSearch'),

    resourceForm: $('resourceForm'),
    resourceTitle: $('resourceTitle'),
    resourceCategory: $('resourceCategory'),
    resourceSubcategory: $('resourceSubcategory'),
    resourceDescription: $('resourceDescription'),
    resourceUrl: $('resourceUrl'),
    resourceType: $('resourceType'),
    resourceStatus: $('resourceStatus'),
    resourcesList: $('resourcesList'),

    posterFile: $('resourcePosterFile'),
    posterPreview: $('posterPreview'),
    posterPreviewContainer: $('posterPreviewContainer'),
    imageUrl: $('resourceImageUrl'),
    posterUploadProgress: $('posterUploadProgress'),
    posterUploadStatus: $('posterUploadStatus'),

    legacyFile: $('resourceFile'),
    legacyProgress: $('uploadProgress')
  };

  let currentMessages = [];

  let supportsReadStatus = true;
  let loadingMessages = false;
  let loadingResources = false;

  let editingResourceId = null;
  let editingResourceImage = '';

  let selectedPosterFile = null;
  let posterPreviewObjectUrl = null;

  // =====================================================
  // GENERAL HELPERS
  // =====================================================

  function setStatus(element, message, type = 'info') {
    if (!element) return;

    element.textContent = message || '';
    element.dataset.type = type;
  }

  function setLoading(button, loading, normalText) {
    if (!button) return;

    button.disabled = loading;
    button.textContent = loading
      ? 'Please wait...'
      : normalText;
  }

  function createElement(tag, className, text) {
    const node = document.createElement(tag);

    if (className) {
      node.className = className;
    }

    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }

    return node;
  }

  function normalizeText(value) {
    return String(value || '').trim();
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

  function makeExternalLink(url, text) {
    const link = createElement('a', '', text);

    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    return link;
  }

  function createActionButton(text, className, callback) {
    const button = createElement(
      'button',
      className || '',
      text
    );

    button.type = 'button';

    button.addEventListener('click', callback);

    return button;
  }

  function errorMessage(error, fallback) {
    return error?.message || fallback;
  }

  // =====================================================
  // LEGACY MEDIA UPLOAD
  // =====================================================

  function configureLegacyUpload() {
    if (el.legacyFile) {
      const group = el.legacyFile.closest('.form-group');

      if (group) group.hidden = true;

      el.legacyFile.disabled = true;
    }

    if (el.legacyProgress) {
      el.legacyProgress.hidden = true;
    }
  }

  // =====================================================
  // MOVIE SUBCATEGORY
  // =====================================================

  function updateMovieSubcategoryVisibility() {
    const group = $('movieSubcategoryGroup');

    if (!group || !el.resourceCategory) return;

    const isMovie =
      el.resourceCategory.value === 'Movies';

    group.hidden = !isMovie;

    if (!isMovie && el.resourceSubcategory) {
      el.resourceSubcategory.value = '';
    }
  }

  // =====================================================
  // POSTER PREVIEW
  // =====================================================

  function clearPosterPreview() {
    if (posterPreviewObjectUrl) {
      URL.revokeObjectURL(posterPreviewObjectUrl);
      posterPreviewObjectUrl = null;
    }

    if (el.posterPreview) {
      el.posterPreview.removeAttribute('src');
    }

    if (el.posterPreviewContainer) {
      el.posterPreviewContainer.hidden = true;
    }
  }

  function showPosterPreview(source) {
    if (!el.posterPreview || !el.posterPreviewContainer) {
      return;
    }

    // Revoke only the previous temporary image URL.
    // Never revoke the URL currently being displayed.
    if (
      posterPreviewObjectUrl &&
      posterPreviewObjectUrl !== source
    ) {
      URL.revokeObjectURL(posterPreviewObjectUrl);
      posterPreviewObjectUrl = null;
    }

    if (typeof source === 'string' && source.startsWith('blob:')) {
      posterPreviewObjectUrl = source;
    } else {
      posterPreviewObjectUrl = null;
    }

    el.posterPreview.onload = null;

    el.posterPreview.onerror = () => {
      el.posterPreviewContainer.hidden = true;
    };

    el.posterPreview.src = source;
    el.posterPreviewContainer.hidden = false;
  }

  function resetPosterSelection(options = {}) {
    const preserveImageUrl =
      options.preserveImageUrl === true;

    selectedPosterFile = null;

    if (el.posterFile) {
      el.posterFile.value = '';
    }

    clearPosterPreview();

    if (el.imageUrl && !preserveImageUrl) {
      el.imageUrl.value = '';
    }

    setStatus(el.posterUploadStatus, '');
    setStatus(el.posterUploadProgress, '');
  }

  // =====================================================
  // IMAGE LOADING
  // =====================================================

  async function loadImageBitmap(file) {
    if ('createImageBitmap' in window) {
      return createImageBitmap(file);
    }

    // Fallback for browsers without createImageBitmap.
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();

      image.onload = () => {
        URL.revokeObjectURL(objectUrl);

        resolve({
          width: image.naturalWidth,
          height: image.naturalHeight,
          image,
          close() {}
        });
      };

      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);

        reject(
          new Error('Could not read the selected image.')
        );
      };

      image.src = objectUrl;
    });
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise(resolve => {
      canvas.toBlob(
        resolve,
        type,
        quality
      );
    });
  }

  // =====================================================
  // IMAGE COMPRESSION
  // =====================================================

  async function compressPoster(file) {
    if (!file || !file.type.startsWith('image/')) {
      throw new Error('Please select a valid image.');
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.type)) {
      throw new Error(
        'Please use JPG, PNG or WebP images.'
      );
    }

    if (file.size > MAX_ORIGINAL_IMAGE_SIZE) {
      throw new Error(
        'Image is too large. Maximum original size is 15 MB.'
      );
    }

    const bitmap = await loadImageBitmap(file);

    try {
      const attempts = [
        { width: 900, quality: 0.78 },
        { width: 800, quality: 0.68 },
        { width: 700, quality: 0.58 },
        { width: 600, quality: 0.48 },
        { width: 500, quality: 0.38 },
        { width: 400, quality: 0.30 },
        { width: 320, quality: 0.25 }
      ];

      let bestBlob = null;
      let outputType = 'image/webp';

      for (const attempt of attempts) {
        const scale = Math.min(
          1,
          attempt.width / bitmap.width
        );

        const width = Math.max(
          1,
          Math.round(bitmap.width * scale)
        );

        const height = Math.max(
          1,
          Math.round(bitmap.height * scale)
        );

        const canvas = document.createElement('canvas');

        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext('2d');

        if (!context) {
          throw new Error(
            'Image compression is unavailable.'
          );
        }

        context.drawImage(
          bitmap.image || bitmap,
          0,
          0,
          width,
          height
        );

        let blob = await canvasToBlob(
          canvas,
          'image/webp',
          attempt.quality
        );

        // WebP fallback for older browsers.
        if (!blob || blob.type !== 'image/webp') {
          blob = await canvasToBlob(
            canvas,
            'image/jpeg',
            attempt.quality
          );

          if (!blob || blob.type !== 'image/jpeg') {
            throw new Error(
              'This browser does not support image compression.'
            );
          }

          outputType = 'image/jpeg';
        } else {
          outputType = 'image/webp';
        }

        bestBlob = blob;

        if (blob.size <= MAX_POSTER_SIZE) {
          break;
        }
      }

      if (!bestBlob) {
        throw new Error(
          'Could not compress this image.'
        );
      }

      if (bestBlob.size > MAX_POSTER_SIZE) {
        throw new Error(
          'This image could not be compressed below 100 KB. Please choose a simpler or smaller image.'
        );
      }

      return {
        blob: bestBlob,
        contentType: outputType,
        extension: outputType === 'image/webp'
          ? 'webp'
          : 'jpg'
      };

    } finally {
      if (typeof bitmap.close === 'function') {
        bitmap.close();
      }
    }
  }

  // =====================================================
  // POSTER UPLOAD TO SUPABASE
  // =====================================================

  async function uploadPoster() {
    if (!selectedPosterFile) {
      return (
        normalizeText(el.imageUrl?.value) ||
        editingResourceImage ||
        null
      );
    }

    setStatus(
      el.posterUploadStatus,
      'Compressing poster...',
      'info'
    );

    setStatus(
      el.posterUploadProgress,
      'Preparing image...',
      'info'
    );

    const compressed = await compressPoster(
      selectedPosterFile
    );

    const fileName =
      'poster-' +
      Date.now() +
      '-' +
      Math.random().toString(36).slice(2, 9) +
      '.' +
      compressed.extension;

    const storagePath = `posters/${fileName}`;

    setStatus(
      el.posterUploadProgress,
      'Uploading poster...',
      'info'
    );

    const { error: uploadError } = await db.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, compressed.blob, {
        contentType: compressed.contentType,
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) {
      throw new Error(
        'Poster upload failed: ' + uploadError.message
      );
    }

    const { data } = db.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    if (!data?.publicUrl || !isValidUrl(data.publicUrl)) {
      throw new Error(
        'Poster uploaded, but its public URL could not be generated.'
      );
    }

    if (el.imageUrl) {
      el.imageUrl.value = data.publicUrl;
    }

    // The new remote image replaces the temporary preview.
    clearPosterPreview();
    showPosterPreview(data.publicUrl);

    editingResourceImage = data.publicUrl;

    setStatus(
      el.posterUploadStatus,
      `Poster uploaded successfully (${Math.round(
        compressed.blob.size / 1024
      )} KB).`,
      'success'
    );

    setStatus(
      el.posterUploadProgress,
      'Upload complete.',
      'success'
    );

    return data.publicUrl;
  }

  // =====================================================
  // POSTER INPUT EVENTS
  // =====================================================

  if (el.posterFile) {
    el.posterFile.addEventListener('change', () => {
      const file = el.posterFile.files?.[0];

      if (!file) {
        selectedPosterFile = null;
        return;
      }

      if (!file.type.startsWith('image/')) {
        resetPosterSelection({
          preserveImageUrl: true
        });

        setStatus(
          el.posterUploadStatus,
          'Please select an image file.',
          'error'
        );

        return;
      }

      selectedPosterFile = file;

      // showPosterPreview now preserves the newly created URL.
      const previewUrl = URL.createObjectURL(file);

      showPosterPreview(previewUrl);

      setStatus(
        el.posterUploadStatus,
        'Poster selected. It will be compressed during saving.',
        'info'
      );

      setStatus(
        el.posterUploadProgress,
        '',
        'info'
      );
    });
  }

  // =====================================================
  // AUTHENTICATION
  // =====================================================

  async function requireAdmin() {
    const {
      data: { user },
      error
    } = await db.auth.getUser();

    if (error || !user) {
      await db.auth.signOut();
      showLogin();
      return false;
    }

    if (user.app_metadata?.role !== 'admin') {
      await db.auth.signOut();

      setStatus(
        el.loginStatus,
        'Access denied. Admin permissions are required.',
        'error'
      );

      showLogin();

      return false;
    }

    return true;
  }

  function showLogin() {
    if (el.loginSection) {
      el.loginSection.hidden = false;
    }

    if (el.dashboard) {
      el.dashboard.hidden = true;
    }
  }

  async function showDashboard() {
    if (el.loginSection) {
      el.loginSection.hidden = true;
    }

    if (el.dashboard) {
      el.dashboard.hidden = false;
    }

    await Promise.allSettled([
      loadResources(),
      loadMessages()
    ]);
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
      'Login'
    );

    setStatus(
      el.loginStatus,
      'Signing in...',
      'info'
    );

    try {
      const { data, error } =
        await db.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      if (data.user?.app_metadata?.role !== 'admin') {
        await db.auth.signOut();

        throw new Error(
          'This account does not have admin permissions.'
        );
      }

      setStatus(
        el.loginStatus,
        'Login successful.',
        'success'
      );

      if (el.loginForm) {
        el.loginForm.reset();
      }

      await showDashboard();

    } catch (error) {
      setStatus(
        el.loginStatus,
        errorMessage(error, 'Login failed.'),
        'error'
      );

    } finally {
      setLoading(
        el.loginButton,
        false,
        'Login'
      );
    }
  }

  async function restoreSession() {
    try {
      const {
        data: { session },
        error
      } = await db.auth.getSession();

      if (error) throw error;

      if (!session) {
        showLogin();
        return;
      }

      const allowed = await requireAdmin();

      if (allowed) {
        await showDashboard();
      }

    } catch (error) {
      console.error(
        'Session restore error:',
        error
      );

      showLogin();
    }
  }

  async function handleLogout() {
    try {
      const { error } = await db.auth.signOut();

      if (error) throw error;

      resetResourceForm();
      showLogin();

      setStatus(
        el.loginStatus,
        'You have been logged out.',
        'success'
      );

    } catch (error) {
      setStatus(
        el.loginStatus,
        errorMessage(error, 'Logout failed.'),
        'error'
      );
    }
  }

  // =====================================================
  // RESOURCE VALIDATION
  // =====================================================

  function validateResource() {
    const title = normalizeText(
      el.resourceTitle?.value
    );

    const category = normalizeText(
      el.resourceCategory?.value
    );

    const description = normalizeText(
      el.resourceDescription?.value
    );

    const url = normalizeText(
      el.resourceUrl?.value
    );

    const type = normalizeText(
      el.resourceType?.value
    );

    const subcategory = normalizeText(
      el.resourceSubcategory?.value
    );

    if (!title || title.length > 150) {
      throw new Error(
        'Title is required and must be under 150 characters.'
      );
    }

    if (!CATEGORIES.includes(category)) {
      throw new Error(
        'Please select a valid category.'
      );
    }

    if (description.length > 1000) {
      throw new Error(
        'Description must be under 1000 characters.'
      );
    }

    if (!url || !isValidUrl(url)) {
      throw new Error(
        'Please enter a valid resource URL starting with http or https.'
      );
    }

    if (!RESOURCE_TYPES.includes(type)) {
      throw new Error(
        'Please select a valid resource type.'
      );
    }

    if (
      category === 'Movies' &&
      !MOVIE_SUBCATEGORIES.includes(subcategory)
    ) {
      throw new Error(
        'Please select a movie subcategory.'
      );
    }

    return {
      title,
      category,
      subcategory:
        category === 'Movies'
          ? subcategory
          : null,
      description,
      resource_url: url,
      resource_type: type
    };
  }

  // =====================================================
  // ADD / UPDATE RESOURCE
  // =====================================================

  async function handleResourceSubmit(event) {
    event.preventDefault();

    if (!(await requireAdmin())) return;

    const submitButton = $('resourceSubmit');

    const wasEditing = Boolean(editingResourceId);

    setLoading(
      submitButton,
      true,
      wasEditing
        ? 'Update Resource'
        : 'Add Resource'
    );

    try {
      const resourceData = validateResource();

      setStatus(
        el.resourceStatus,
        'Saving resource...',
        'info'
      );

      const imageUrl = await uploadPoster();

      resourceData.image_url = imageUrl || null;

      let result;

      if (editingResourceId) {
        result = await db
          .from(TABLE_RESOURCES)
          .update(resourceData)
          .eq('id', editingResourceId);

      } else {
        result = await db
          .from(TABLE_RESOURCES)
          .insert([resourceData]);
      }

      if (result.error) {
        throw result.error;
      }

      setStatus(
        el.resourceStatus,
        wasEditing
          ? 'Resource updated successfully.'
          : 'Resource added successfully.',
        'success'
      );

      resetResourceForm();

      await loadResources();

    } catch (error) {
      console.error(
        'Resource save error:',
        error
      );

      setStatus(
        el.resourceStatus,
        errorMessage(
          error,
          'Could not save resource.'
        ),
        'error'
      );

    } finally {
      setLoading(
        submitButton,
        false,
        editingResourceId
          ? 'Update Resource'
          : 'Add Resource'
      );
    }
  }

  function resetResourceForm() {
    if (el.resourceForm) {
      el.resourceForm.reset();
    }

    editingResourceId = null;
    editingResourceImage = '';

    resetPosterSelection();

    if (el.imageUrl) {
      el.imageUrl.value = '';
    }

    updateMovieSubcategoryVisibility();

    const submitButton = $('resourceSubmit');

    if (submitButton) {
      submitButton.textContent = 'Add Resource';
      submitButton.disabled = false;
    }

    const cancelButton = $('cancelResourceEdit');

    if (cancelButton) {
      cancelButton.remove();
    }

    setStatus(el.resourceStatus, '');
  }

  // =====================================================
  // RESOURCE EDITOR
  // =====================================================

  function showResourceEditor(resource) {
    if (!resource || !resource.id) return;

    editingResourceId = resource.id;
    editingResourceImage = resource.image_url || '';

    if (el.resourceTitle) {
      el.resourceTitle.value = resource.title || '';
    }

    if (el.resourceCategory) {
      el.resourceCategory.value = resource.category || '';
    }

    if (el.resourceSubcategory) {
      el.resourceSubcategory.value =
        resource.subcategory || '';
    }

    if (el.resourceDescription) {
      el.resourceDescription.value =
        resource.description || '';
    }

    if (el.resourceUrl) {
      el.resourceUrl.value =
        resource.resource_url || '';
    }

    if (el.resourceType) {
      el.resourceType.value =
        resource.resource_type || 'link';
    }

    // Clear only the temporary poster selection.
    // Preserve the existing image URL during editing.
    resetPosterSelection({
      preserveImageUrl: true
    });

    if (el.imageUrl) {
      el.imageUrl.value = editingResourceImage;
    }

    if (editingResourceImage && isValidUrl(editingResourceImage)) {
      showPosterPreview(editingResourceImage);
    }

    updateMovieSubcategoryVisibility();

    const submitButton = $('resourceSubmit');

    if (submitButton) {
      submitButton.textContent = 'Update Resource';
    }

    let cancelButton = $('cancelResourceEdit');

    if (!cancelButton && el.resourceForm) {
      cancelButton = createActionButton(
        'Cancel Editing',
        'cancel-edit-btn',
        resetResourceForm
      );

      cancelButton.id = 'cancelResourceEdit';

      submitButton?.insertAdjacentElement(
        'afterend',
        cancelButton
      );
    }

    setStatus(
      el.resourceStatus,
      'Editing selected resource. Add a new poster only if you want to replace the current one.',
      'info'
    );

    el.resourceForm?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  // =====================================================
  // DELETE RESOURCE
  // =====================================================

  async function deleteResource(resource) {
    if (!(await requireAdmin())) return;

    const confirmed = window.confirm(
      `Delete "${resource.title}"?\n\nThis will delete the resource record. Its poster file will remain in storage to avoid accidentally deleting a shared image.`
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
      console.error(
        'Resource delete error:',
        error
      );

      setStatus(
        el.resourceStatus,
        errorMessage(
          error,
          'Could not delete resource.'
        ),
        'error'
      );
    }
  }

  // =====================================================
  // LOAD RESOURCES
  // =====================================================

  async function loadResources() {
    if (loadingResources) return;

    loadingResources = true;

    if (el.resourcesList) {
      el.resourcesList.innerHTML = '';

      el.resourcesList.appendChild(
        createElement(
          'p',
          'loading-message',
          'Loading resources...'
        )
      );
    }

    try {
      const { data, error } = await db
        .from(TABLE_RESOURCES)
        .select(RESOURCE_COLUMNS)
        .order('created_at', {
          ascending: false
        });

      if (error) throw error;

      renderResources(data || []);

    } catch (error) {
      console.error(
        'Load resources error:',
        error
      );

      if (el.resourcesList) {
        el.resourcesList.innerHTML = '';

        el.resourcesList.appendChild(
          createElement(
            'p',
            'error-message',
            errorMessage(
              error,
              'Could not load resources.'
            )
          )
        );
      }

    } finally {
      loadingResources = false;
    }
  }

  // =====================================================
  // RENDER RESOURCES
  // =====================================================

  function renderResources(resources) {
    if (!el.resourcesList) return;

    el.resourcesList.innerHTML = '';

    if (!resources.length) {
      el.resourcesList.appendChild(
        createElement(
          'p',
          'empty-message',
          'No resources have been added yet.'
        )
      );

      return;
    }

    resources.forEach(resource => {
      const card = createElement(
        'article',
        'admin-resource-card'
      );

      if (
        resource.image_url &&
        isValidUrl(resource.image_url)
      ) {
        const image = createElement(
          'img',
          'admin-resource-poster'
        );

        image.src = resource.image_url;
        image.alt =
          resource.title || 'Resource poster';

        image.loading = 'lazy';

        image.onerror = () => {
          image.hidden = true;
        };

        card.appendChild(image);
      }

      card.appendChild(
        createElement(
          'h3',
          'admin-resource-title',
          resource.title
        )
      );

      card.appendChild(
        createElement(
          'p',
          'admin-resource-category',
          resource.category +
          (
            resource.subcategory
              ? ' / ' + resource.subcategory
              : ''
          )
        )
      );

      if (resource.description) {
        card.appendChild(
          createElement(
            'p',
            'admin-resource-description',
            resource.description
          )
        );
      }

      card.appendChild(
        createElement(
          'p',
          'admin-resource-type',
          'Type: ' + (
            resource.resource_type || 'link'
          )
        )
      );

      if (
        resource.resource_url &&
        isValidUrl(resource.resource_url)
      ) {
        card.appendChild(
          makeExternalLink(
            resource.resource_url,
            'Open Resource'
          )
        );
      }

      const actions = createElement(
        'div',
        'admin-resource-actions'
      );

      actions.appendChild(
        createActionButton(
          'Edit',
          'edit-resource-btn',
          () => showResourceEditor(resource)
        )
      );

      actions.appendChild(
        createActionButton(
          'Delete',
          'delete-resource-btn',
          () => deleteResource(resource)
        )
      );

      card.appendChild(actions);

      el.resourcesList.appendChild(card);
    });
  }

  // =====================================================
  // CONTACT MESSAGES
  // =====================================================

  async function loadMessages() {
    if (loadingMessages) return;

    loadingMessages = true;

    if (el.messagesList) {
      el.messagesList.innerHTML = '';

      el.messagesList.appendChild(
        createElement(
          'p',
          'loading-message',
          'Loading messages...'
        )
      );
    }

    try {
      const { data, error } = await db
        .from(TABLE_CONTACTS)
        .select('*')
        .order('created_at', {
          ascending: false
        });

      if (error) throw error;

      currentMessages = data || [];

      // Detect whether the existing table returns is_read.
      // No database column is created or assumed here.
      if (
        currentMessages.length > 0 &&
        !Object.prototype.hasOwnProperty.call(
          currentMessages[0],
          'is_read'
        )
      ) {
        supportsReadStatus = false;
      }

      updateMessageStats();
      renderMessages();

      setStatus(
        el.dashboardStatus,
        'Messages refreshed.',
        'success'
      );

    } catch (error) {
      console.error(
        'Load messages error:',
        error
      );

      setStatus(
        el.dashboardStatus,
        errorMessage(
          error,
          'Could not load messages.'
        ),
        'error'
      );

      if (el.messagesList) {
        el.messagesList.innerHTML = '';

        el.messagesList.appendChild(
          createElement(
            'p',
            'error-message',
            errorMessage(
              error,
              'Could not load messages.'
            )
          )
        );
      }

    } finally {
      loadingMessages = false;
    }
  }

  function updateMessageStats() {
    if (el.totalMessages) {
      el.totalMessages.textContent =
        String(currentMessages.length);
    }

    if (el.unreadMessages) {
      const unread = supportsReadStatus
        ? currentMessages.filter(
            message => !message.is_read
          ).length
        : 0;

      el.unreadMessages.textContent =
        String(unread);
    }
  }

  function renderMessages() {
    if (!el.messagesList) return;

    el.messagesList.innerHTML = '';

    const search = normalizeText(
      el.messageSearch?.value
    ).toLowerCase();

    const filtered = currentMessages.filter(message => {
      const searchable = [
        message.full_name,
        message.name,
        message.email,
        message.subject,
        message.message
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchable.includes(search);
    });

    if (!filtered.length) {
      el.messagesList.appendChild(
        createElement(
          'p',
          'empty-message',
          'No messages found.'
        )
      );

      return;
    }

    filtered.forEach(message => {
      const card = createElement(
        'article',
        'admin-message-card'
      );

      card.appendChild(
        createElement(
          'h3',
          '',
          message.full_name ||
          message.name ||
          'Unknown Sender'
        )
      );

      if (message.email) {
        const email = createElement(
          'p',
          'message-email'
        );

        email.appendChild(
          makeExternalLink(
            'mailto:' + message.email,
            message.email
          )
        );

        card.appendChild(email);
      }

      if (message.subject) {
        card.appendChild(
          createElement(
            'p',
            'message-subject',
            'Subject: ' + message.subject
          )
        );
      }

      if (message.message) {
        card.appendChild(
          createElement(
            'p',
            'message-body',
            message.message
          )
        );
      }

      card.appendChild(
        createElement(
          'small',
          'message-date',
          formatDate(message.created_at)
        )
      );

      if (supportsReadStatus) {
        card.appendChild(
          createElement(
            'span',
            'message-status',
            message.is_read ? 'Read' : 'Unread'
          )
        );
      }

      const actions = createElement(
        'div',
        'admin-message-actions'
      );

      if (supportsReadStatus) {
        actions.appendChild(
          createActionButton(
            message.is_read
              ? 'Mark Unread'
              : 'Mark Read',
            'message-read-btn',
            () => toggleMessageRead(message)
          )
        );
      }

      actions.appendChild(
        createActionButton(
          'Delete',
          'delete-message-btn',
          () => deleteMessage(message)
        )
      );

      card.appendChild(actions);

      el.messagesList.appendChild(card);
    });
  }

  // =====================================================
  // TOGGLE MESSAGE READ STATUS
  // =====================================================

  async function toggleMessageRead(message) {
    if (!supportsReadStatus) return;

    if (!(await requireAdmin())) return;

    try {
      const { error } = await db
        .from(TABLE_CONTACTS)
        .update({
          is_read: !message.is_read
        })
        .eq('id', message.id);

      if (error) {
        // If the database does not have this column,
        // disable this optional feature gracefully.
        if (/is_read|column/i.test(error.message || '')) {
          supportsReadStatus = false;
          updateMessageStats();
          renderMessages();
        }

        throw error;
      }

      await loadMessages();

    } catch (error) {
      setStatus(
        el.dashboardStatus,
        errorMessage(
          error,
          'Could not update message.'
        ),
        'error'
      );
    }
  }

  // =====================================================
  // DELETE MESSAGE
  // =====================================================

  async function deleteMessage(message) {
    if (!(await requireAdmin())) return;

    const confirmed = window.confirm(
      'Are you sure you want to delete this message?'
    );

    if (!confirmed) return;

    try {
      const { error } = await db
        .from(TABLE_CONTACTS)
        .delete()
        .eq('id', message.id);

      if (error) throw error;

      await loadMessages();

      setStatus(
        el.dashboardStatus,
        'Message deleted successfully.',
        'success'
      );

    } catch (error) {
      setStatus(
        el.dashboardStatus,
        errorMessage(
          error,
          'Could not delete message.'
        ),
        'error'
      );
    }
  }

  // =====================================================
  // EVENT LISTENERS
  // =====================================================

  if (el.loginForm) {
    el.loginForm.addEventListener(
      'submit',
      handleLogin
    );
  }

  if (el.resourceForm) {
    el.resourceForm.addEventListener(
      'submit',
      handleResourceSubmit
    );
  }

  if (el.resourceCategory) {
    el.resourceCategory.addEventListener(
      'change',
      updateMovieSubcategoryVisibility
    );
  }

  if (el.refreshMessages) {
    el.refreshMessages.addEventListener(
      'click',
      loadMessages
    );
  }

  if (el.messageSearch) {
    el.messageSearch.addEventListener(
      'input',
      renderMessages
    );
  }

  if (el.logout) {
    el.logout.addEventListener(
      'click',
      handleLogout
    );
  }

  // =====================================================
  // CLEANUP
  // =====================================================

  window.addEventListener('beforeunload', () => {
    if (posterPreviewObjectUrl) {
      URL.revokeObjectURL(posterPreviewObjectUrl);
      posterPreviewObjectUrl = null;
    }
  });

  // =====================================================
  // INITIALIZE
  // =====================================================

  function initialize() {
    configureLegacyUpload();
    updateMovieSubcategoryVisibility();
    restoreSession();
  }

  initialize();

})();
