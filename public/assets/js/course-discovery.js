(function () {
  const sheet = document.getElementById('course-filter-sheet');
  const loading = document.querySelector('.sh-course-loading');
  const results = document.getElementById('course-discovery-results');

  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-course-filter-open]') && sheet) {
      sheet.showModal();
    }
    if (event.target.closest('[data-course-filter-close]') && sheet) {
      sheet.close();
    }
  });

  if (sheet) {
    sheet.addEventListener('click', (event) => {
      if (event.target === sheet) sheet.close();
    });
  }

  document.querySelectorAll('[data-course-query]').forEach((form) => {
    form.addEventListener('submit', () => {
      if (results) results.setAttribute('aria-busy', 'true');
      if (loading) loading.hidden = false;
    });

    const sort = form.querySelector('select[name="sort"]');
    if (sort) sort.addEventListener('change', () => form.requestSubmit());
  });
})();
