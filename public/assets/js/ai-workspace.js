(() => {
  const root = document.querySelector('[data-ai-workspace]');
  if (!root) return;

  const feedback = root.querySelector('[data-ai-feedback]');
  const pending = root.querySelector('[data-ai-pending]');
  const messageList = root.querySelector('[data-ai-message-list]');
  const emptyState = root.querySelector('[data-ai-empty]');
  let isBusy = false;

  function showFeedback(message, kind = 'info') {
    if (!feedback) return;
    feedback.className = `sh-alert sh-alert--${kind}`;
    delete feedback.dataset.shI18nOriginal;
    feedback.setAttribute('data-sh-i18n-static', '');
    feedback.textContent = window.studyHubI18n?.static(message) || message;
    feedback.hidden = false;
  }

  function clearFeedback() {
    if (!feedback) return;
    feedback.hidden = true;
    delete feedback.dataset.shI18nOriginal;
    feedback.textContent = '';
  }

  function addMessage(message) {
    if (!messageList || !message || messageList.querySelector(`[data-message-id="${Number(message.id)}"]`)) return null;
    const article = document.createElement('article');
    article.className = `sh-ai-message sh-ai-message--${message.role === 'assistant' ? 'assistant' : 'user'}`;
    article.dataset.messageId = String(message.id);

    const badge = document.createElement('span');
    badge.className = 'sh-badge sh-badge--neutral';
    if (message.role === 'assistant') {
      badge.textContent = 'StudyHub AI';
    } else {
      badge.setAttribute('data-sh-i18n-static', '');
      badge.textContent = window.studyHubI18n?.static('Bạn') || 'Bạn';
    }
    const body = document.createElement('p');
    body.setAttribute('translate', 'no');
    body.setAttribute('data-ai-message', '');
    body.textContent = message.content;
    const time = document.createElement('time');
    time.textContent = message.created_at || '';
    article.append(badge, body, time);
    messageList.append(article);
    if (emptyState) emptyState.hidden = true;
    return article;
  }

  function appendRetryButton(article, messageId, conversationId, csrfToken) {
    if (!article || article.querySelector('[data-ai-retry-form]')) return;
    const form = document.createElement('form');
    form.action = `/ai/workspace/conversations/${conversationId}/retry`;
    form.method = 'post';
    form.dataset.aiRetryForm = '';
    form.dataset.conversationId = String(conversationId);
    const csrf = document.createElement('input');
    csrf.type = 'hidden';
    csrf.name = '_csrf';
    csrf.value = csrfToken;
    const id = document.createElement('input');
    id.type = 'hidden';
    id.name = 'messageId';
    id.value = String(messageId);
    const button = document.createElement('button');
    button.className = 'sh-btn sh-btn--outline sh-btn--sm';
    button.type = 'submit';
    button.setAttribute('data-sh-i18n-static', '');
    button.textContent = window.studyHubI18n?.static('Thử lại câu hỏi này') || 'Thử lại câu hỏi này';
    form.append(csrf, id, button);
    article.append(form);
  }

  async function postForm(form, serializedBody = new URLSearchParams(new FormData(form))) {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
      },
      body: serializedBody
    });
    let payload;
    try { payload = await response.json(); }
    catch { throw new Error('Máy chủ trả về phản hồi không hợp lệ. Tải lại trang rồi thử lại.'); }
    if (!response.ok || !payload.ok) {
      if (payload.userMessage) {
        const article = addMessage(payload.userMessage);
        appendRetryButton(article, payload.userMessage.id, form.dataset.conversationId, form.querySelector('[name="_csrf"]')?.value || '');
      }
      if (payload.retryMessageId && !payload.userMessage && messageList) {
        const article = messageList.querySelector(`[data-message-id="${Number(payload.retryMessageId)}"]`);
        appendRetryButton(article, payload.retryMessageId, form.dataset.conversationId, form.querySelector('[name="_csrf"]')?.value || '');
      }
      const retryAfter = response.headers.get('Retry-After');
      const message = payload.error?.message || payload.message || 'Không thể kết nối StudyHub AI.';
      throw new Error(response.status === 429 && retryAfter ? `${message} Có thể thử lại sau ${retryAfter} giây.` : message);
    }
    if (payload.userMessage) addMessage(payload.userMessage);
    if (payload.assistantMessage) addMessage(payload.assistantMessage);
    return payload;
  }

  function setBusy(value) {
    isBusy = value;
    if (pending) pending.hidden = !value;
    root.querySelectorAll('[data-ai-composer] button[type="submit"], [data-ai-retry-form] button[type="submit"], [data-ai-connection-test] button[type="submit"]')
      .forEach((button) => { button.disabled = value; });
    root.querySelectorAll('[data-ai-composer] textarea').forEach((textarea) => { textarea.disabled = value; });
  }

  root.querySelector('[data-ai-composer]')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const textarea = form.querySelector('textarea[name="content"]');
    if (isBusy || !textarea?.value.trim()) return;
    clearFeedback();
    const originalText = textarea.value;
    const formBody = new URLSearchParams(new FormData(form));
    setBusy(true);
    try {
      await postForm(form, formBody);
      textarea.value = '';
      messageList?.scrollTo({ top: messageList.scrollHeight, behavior: 'smooth' });
    } catch (error) {
      textarea.value = originalText;
      showFeedback(error.message, 'danger');
    } finally {
      setBusy(false);
      textarea?.focus();
    }
  });

  root.querySelectorAll('[data-ai-retry-form]').forEach((form) => {
    form.dataset.conversationId = form.action.match(/conversations\/(\d+)/)?.[1] || '';
  });
  root.addEventListener('submit', async (event) => {
    const form = event.target.closest('[data-ai-retry-form]');
    if (!form) return;
    event.preventDefault();
    if (isBusy) return;
    clearFeedback();
    setBusy(true);
    try {
      await postForm(form);
      form.remove();
      messageList?.scrollTo({ top: messageList.scrollHeight, behavior: 'smooth' });
    } catch (error) {
      showFeedback(error.message, 'danger');
    } finally { setBusy(false); }
  });

  const composer = root.querySelector('[data-ai-composer]');
  if (composer) composer.dataset.conversationId = composer.action.match(/conversations\/(\d+)/)?.[1] || '';

  root.querySelector('[data-ai-connection-test]')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isBusy) return;
    clearFeedback();
    setBusy(true);
    try {
      const payload = await postForm(event.currentTarget);
      showFeedback(`Kết nối thành công với ${payload.provider} · ${payload.model}.`, 'success');
    } catch (error) {
      showFeedback(error.message, 'danger');
    } finally { setBusy(false); }
  });
})();
