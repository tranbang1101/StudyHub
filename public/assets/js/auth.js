(function () {
  document.querySelectorAll('[data-auth-password-toggle]').forEach((button) => {
    const input = button.parentElement.querySelector('input[type="password"], input[type="text"]');
    const label = button.querySelector('span');
    if (!input || !label) return;
    button.addEventListener('click', () => {
      const visible = input.type === 'password';
      input.type = visible ? 'text' : 'password';
      const nextLabel = visible ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu';
      label.dataset.shI18nOriginal = visible ? 'Ẩn' : 'Hiển thị';
      label.textContent = visible ? 'Ẩn' : 'Hiển thị';
      button.dataset.shI18nAria = nextLabel;
      button.dataset.shI18nAriaOriginal = nextLabel;
      button.setAttribute('aria-label', nextLabel);
    });
  });

  document.querySelectorAll('[data-auth-form]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      if (!form.reportValidity()) {
        event.preventDefault();
        return;
      }
      const button = form.querySelector('[data-auth-submit]');
      if (!button || button.disabled) {
        event.preventDefault();
        return;
      }
      button.disabled = true;
      button.classList.add('is-loading');
      button.setAttribute('aria-busy', 'true');
    });
  });
})();
