/**
 * StudyHub Shared UI Controller (Vanilla JS)
 * Handles Modals, Dropdowns/Mega Menu, Mobile Drawer, Toasts, Tabs,
 * Accordions, Portal Sidebar Collapse, and Upload Preview/Validation.
 */
(function () {
  const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.ppt', '.pptx'];
  const MAX_FILE_BYTES = 10 * 1024 * 1024;
  let lastFocusedBeforeModal = null;

  function ensureToastRegion() {
    let region = document.getElementById('sh-toast-region');
    if (!region) {
      region = document.createElement('div');
      region.id = 'sh-toast-region';
      region.className = 'sh-toast-region';
      region.setAttribute('aria-live', 'polite');
      region.setAttribute('aria-atomic', 'false');
      document.body.appendChild(region);
    }
    return region;
  }

  function showToast(options) {
    const opts = typeof options === 'string' ? { message: options } : options || {};
    const type = opts.type || 'info';
    const localize = (value) => window.studyHubI18n?.static(value) || value;
    const title = localize(opts.title || '');
    const message = localize(opts.message || '');
    const duration = typeof opts.duration === 'number' ? opts.duration : 4500;

    const region = ensureToastRegion();
    const toast = document.createElement('div');
    toast.className = `sh-toast sh-toast--${type}`;
    toast.setAttribute('role', type === 'danger' ? 'alert' : 'status');

    const content = document.createElement('div');
    if (title) {
      const strong = document.createElement('strong');
      strong.style.display = 'block';
      strong.textContent = title;
      content.appendChild(strong);
    }
    const text = document.createElement('span');
    text.textContent = message;
    content.appendChild(text);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sh-btn sh-btn--ghost sh-btn--sm';
    closeBtn.setAttribute('data-sh-i18n-aria', 'Đóng thông báo');
    closeBtn.setAttribute('aria-label', localize('Đóng thông báo'));
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => toast.remove());

    toast.appendChild(content);
    toast.appendChild(closeBtn);
    region.appendChild(toast);

    if (duration > 0) {
      window.setTimeout(() => {
        if (toast.isConnected) {
          toast.remove();
        }
      }, duration);
    }

    return toast;
  }

  function openModal(id) {
    const backdrop = document.getElementById(id);
    if (!backdrop) return;
    lastFocusedBeforeModal = document.activeElement;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    const focusTarget = backdrop.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusTarget) {
      focusTarget.focus();
    }
  }

  function closeModal(id) {
    const backdrop = typeof id === 'string' ? document.getElementById(id) : id;
    if (!backdrop) return;
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
      lastFocusedBeforeModal = null;
    }
  }

  function closeAllDropdowns(except) {
    document.querySelectorAll('[data-sh-dropdown].is-open').forEach((dropdown) => {
      if (dropdown !== except) {
        dropdown.classList.remove('is-open');
        const trigger = dropdown.querySelector('[data-sh-dropdown-trigger]');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function openDrawer(id) {
    const drawer = document.getElementById(id);
    if (!drawer) return;
    drawer._returnFocusElement = document.activeElement;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    const closeBtn = drawer.querySelector('[data-sh-drawer-close]');
    if (closeBtn) closeBtn.focus();
  }

  function closeDrawer(id) {
    const drawer = typeof id === 'string' ? document.getElementById(id) : id;
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    const returnFocusElement = drawer._returnFocusElement;
    drawer._returnFocusElement = null;
    if (returnFocusElement && returnFocusElement.isConnected) returnFocusElement.focus();
  }

  function initDropdowns() {
    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-sh-dropdown-trigger]');
      if (trigger) {
        const wrapper = trigger.closest('[data-sh-dropdown]');
        if (!wrapper) return;
        const willOpen = !wrapper.classList.contains('is-open');
        closeAllDropdowns(wrapper);
        wrapper.classList.toggle('is-open', willOpen);
        trigger.setAttribute('aria-expanded', String(willOpen));
        return;
      }

      if (!event.target.closest('[data-sh-dropdown]')) {
        closeAllDropdowns(null);
      }
    });
  }

  function initModalsAndDrawers() {
    document.addEventListener('click', (event) => {
      const openBtn = event.target.closest('[data-sh-modal-open]');
      if (openBtn) {
        openModal(openBtn.getAttribute('data-sh-modal-open'));
        return;
      }

      const closeBtn = event.target.closest('[data-sh-modal-close]');
      if (closeBtn) {
        const targetId = closeBtn.getAttribute('data-sh-modal-close');
        closeModal(targetId || closeBtn.closest('.sh-modal-backdrop'));
        return;
      }

      if (event.target.classList.contains('sh-modal-backdrop')) {
        closeModal(event.target);
        return;
      }

      const drawerOpenBtn = event.target.closest('[data-sh-drawer-open]');
      if (drawerOpenBtn) {
        openDrawer(drawerOpenBtn.getAttribute('data-sh-drawer-open'));
        return;
      }

      const drawerCloseBtn = event.target.closest('[data-sh-drawer-close]');
      if (drawerCloseBtn) {
        closeDrawer(drawerCloseBtn.closest('.sh-drawer-backdrop'));
        return;
      }

      if (event.target.classList.contains('sh-drawer-backdrop')) {
        closeDrawer(event.target);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') {
        const overlay = document.querySelector('.sh-drawer-backdrop.is-open,.sh-modal-backdrop.is-open');
        if (overlay) {
          const focusable = [...overlay.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
            .filter((element) => element.getClientRects().length > 0);
          if (focusable.length) {
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && (document.activeElement === last || !overlay.contains(document.activeElement))) {
              event.preventDefault();
              first.focus();
            }
          } else {
            event.preventDefault();
          }
          return;
        }
      }
      if (event.key !== 'Escape') return;
      closeAllDropdowns(null);
      document.querySelectorAll('.sh-modal-backdrop.is-open').forEach((m) => closeModal(m));
      document.querySelectorAll('.sh-drawer-backdrop.is-open').forEach((d) => closeDrawer(d));
    });
  }

  function initTabs() {
    document.querySelectorAll('[data-sh-tabs]').forEach((tabGroup) => {
      const tabs = tabGroup.querySelectorAll('[role="tab"]');
      tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          const panelId = tab.getAttribute('aria-controls');
          tabs.forEach((t) => {
            const selected = t === tab;
            t.setAttribute('aria-selected', String(selected));
            const target = document.getElementById(t.getAttribute('aria-controls'));
            if (target) {
              target.hidden = !selected;
            }
          });
          const activePanel = document.getElementById(panelId);
          if (activePanel) activePanel.hidden = false;
        });
      });
    });
  }

  function initAccordions() {
    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-sh-accordion-trigger]');
      if (!trigger) return;
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      const panelId = trigger.getAttribute('aria-controls');
      const panel = document.getElementById(panelId);
      trigger.setAttribute('aria-expanded', String(!expanded));
      if (panel) {
        panel.hidden = expanded;
      }
    });
  }

  function initSidebarToggle() {
    document.addEventListener('click', (event) => {
      const toggle = event.target.closest('[data-sh-sidebar-toggle]');
      if (!toggle) return;
      const shell = toggle.closest('.sh-portal-shell');
      if (!shell) return;
      const collapsed = shell.classList.toggle('is-collapsed');
      toggle.setAttribute('aria-expanded', String(!collapsed));
    });
  }

  function initUploadDemo() {
    document.querySelectorAll('[data-sh-upload]').forEach((widget) => {
      const dropzone = widget.querySelector('[data-sh-upload-dropzone]');
      const input = widget.querySelector('input[type="file"]');
      const preview = widget.querySelector('[data-sh-upload-preview]');
      const errorBox = widget.querySelector('[data-sh-upload-error]');
      if (!dropzone || !input || !preview || !errorBox) return;

      function renderFileState(file) {
        errorBox.hidden = true;
        errorBox.textContent = '';
        dropzone.classList.remove('is-error');
        preview.innerHTML = '';

        if (!file) return;

        const lowerName = file.name.toLowerCase();
        const validExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
        if (!validExt) {
          dropzone.classList.add('is-error');
          errorBox.hidden = false;
          errorBox.textContent = window.studyHubI18n?.static('Định dạng không hỗ trợ. Chỉ chấp nhận PDF, DOC, DOCX, PPT, PPTX.') || 'Định dạng không hỗ trợ. Chỉ chấp nhận PDF, DOC, DOCX, PPT, PPTX.';
          return;
        }

        if (file.size > MAX_FILE_BYTES) {
          dropzone.classList.add('is-error');
          errorBox.hidden = false;
          errorBox.textContent = window.studyHubI18n?.static('Dung lượng tệp vượt quá giới hạn 10MB.') || 'Dung lượng tệp vượt quá giới hạn 10MB.';
          return;
        }

        const item = document.createElement('div');
        item.className = 'sh-upload-file';

        const meta = document.createElement('div');
        const nameEl = document.createElement('strong');
        nameEl.textContent = file.name;
        const sizeEl = document.createElement('div');
        sizeEl.className = 'sh-caption';
        const readyLabel = window.studyHubI18n?.static('Sẵn sàng tải lên') || 'Sẵn sàng tải lên';
        sizeEl.textContent = `${Math.max(1, Math.round(file.size / 1024))} KB • ${readyLabel}`;
        meta.appendChild(nameEl);
        meta.appendChild(sizeEl);

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'sh-btn sh-btn--ghost sh-btn--sm';
        removeBtn.setAttribute('data-sh-i18n-static', '');
        removeBtn.textContent = window.studyHubI18n?.static('Xóa') || 'Xóa';
        removeBtn.addEventListener('click', () => {
          input.value = '';
          preview.innerHTML = '';
        });

        item.appendChild(meta);
        item.appendChild(removeBtn);
        preview.appendChild(item);
      }

      dropzone.addEventListener('click', () => input.click());
      dropzone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          input.click();
        }
      });

      input.addEventListener('change', () => {
        renderFileState(input.files && input.files[0]);
      });

      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
      });

      dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('is-dragover');
      });

      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) renderFileState(file);
      });
    });
  }

  function initToastTriggers() {
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-sh-toast-trigger]');
      if (!btn) return;
      showToast({
        type: btn.getAttribute('data-sh-toast-type') || 'info',
        title: btn.getAttribute('data-sh-toast-title') || 'Thông báo',
        message: btn.getAttribute('data-sh-toast-message') || ''
      });
    });
  }

  function initSectionReveals() {
    if (typeof window.IntersectionObserver !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const sections = Array.from(document.querySelectorAll('.sh-public-section:not(.sh-public-proof), .sh-portal-section'));
    if (!sections.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });

    sections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        section.classList.add('is-revealed');
      } else {
        section.classList.add('sh-reveal-pending');
        observer.observe(section);
      }
    });
  }

  function initDynamicStyles() {
    document.querySelectorAll('[data-sh-progress-width]').forEach((element) => {
      const value = Number(element.getAttribute('data-sh-progress-width'));
      if (Number.isFinite(value)) {
        element.style.width = `${Math.max(0, Math.min(100, value))}%`;
      }
    });
    document.querySelectorAll('[data-sh-swatch-color]').forEach((element) => {
      const color = element.getAttribute('data-sh-swatch-color');
      if (color) {
        element.style.backgroundColor = color;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initDynamicStyles();
    initDropdowns();
    initModalsAndDrawers();
    initTabs();
    initAccordions();
    initSidebarToggle();
    initUploadDemo();
    initToastTriggers();
    initSectionReveals();
  });

  window.StudyHubUI = {
    toast: showToast,
    openModal,
    closeModal,
    openDrawer,
    closeDrawer
  };
})();
