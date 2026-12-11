(() => {
  const share = document.querySelector('[data-share-profile]');
  const feedback = document.querySelector('[data-share-feedback]');
  share?.addEventListener('click', async () => {
    const url = new URL(share.dataset.url, window.location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title: document.title, url });
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); if (feedback) feedback.textContent = 'Đã sao chép liên kết hồ sơ.'; }
      else {
        const field = document.createElement('textarea');
        field.value = url; field.setAttribute('readonly', '');
        field.style.position = 'fixed'; field.style.opacity = '0';
        document.body.append(field); field.select();
        const copied = document.execCommand('copy'); field.remove();
        if (feedback) feedback.textContent = copied ? 'Đã sao chép liên kết hồ sơ.' : `Liên kết hồ sơ: ${url}`;
      }
    } catch (error) {
      if (error.name !== 'AbortError' && feedback) feedback.textContent = 'Không thể chia sẻ lúc này. Hãy sao chép địa chỉ trang.';
    }
  });
  const bio = document.querySelector('[data-profile-bio]');
  const toggle = document.querySelector('[data-expand-bio]');
  if (bio && toggle) {
    const text = bio.textContent.trim();
    if (text.length > 520) {
      bio.classList.add('is-collapsed'); toggle.hidden = false;
      toggle.textContent = 'Xem thêm';
      toggle.addEventListener('click', () => {
        const expanded = bio.classList.toggle('is-expanded');
        bio.classList.toggle('is-collapsed', !expanded);
        toggle.textContent = expanded ? 'Thu gọn' : 'Xem thêm';
      });
    }
  }
})();
