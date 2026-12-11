(() => {
  const form = document.querySelector('[data-lecturer-search]');
  let timer;
  if (form) {
    const input = form.querySelector('input[name="q"]');
    input?.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => form.requestSubmit(), 350);
    });
  }
  const sort = document.querySelector('[data-lecturer-sort]');
  sort?.addEventListener('change', () => {
    const params = new URLSearchParams(window.location.search);
    params.set('sort', sort.value);
    params.set('page', '1');
    window.location.assign(`/lecturers?${params.toString()}`);
  });
  const sheet = document.querySelector('[data-lecturer-filter-sheet]');
  document.querySelector('[data-open-lecturer-filters]')?.addEventListener('click', () => sheet?.showModal());
  document.querySelector('[data-close-lecturer-filters]')?.addEventListener('click', () => sheet?.close());
  sheet?.addEventListener('click', event => { if (event.target === sheet) sheet.close(); });
})();
