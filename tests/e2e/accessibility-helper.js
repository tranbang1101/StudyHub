async function getAccessibilityIssues(page) {
  return page.evaluate(() => {
    const isVisible = (element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    };
    const normalize = (value) => value.trim().replace(/\s+/g, ' ');
    const controlSelector = 'a[href],button,input:not([type="hidden"]),select,textarea,[role="button"]';
    const main = document.querySelector('main');
    const mainContentRoots = [...(main?.children || [])].filter((element) => !element.matches('.sh-admin-table-wrap'));
    const sampledTableRows = [...document.querySelectorAll('main tbody > tr:nth-child(-n+3)')];
    const controls = [
      ...document.querySelectorAll(`header ${controlSelector}`),
      ...mainContentRoots.flatMap((root) => [...root.querySelectorAll(controlSelector)]),
      ...sampledTableRows.flatMap((row) => [...row.querySelectorAll(controlSelector)])
    ].filter(isVisible);
    const unnamedControls = controls
      .filter((element) => {
        const labelledBy = element.getAttribute('aria-labelledby')
          ?.split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent || '')
          .join(' ') || '';
        const labelText = [...(element.labels || [])].map((label) => label.textContent || '').join(' ');
        const name = element.getAttribute('aria-label') || labelledBy || labelText || element.getAttribute('title') || element.innerText || element.textContent || element.getAttribute('alt') || '';
        return !normalize(name);
      })
      .map((element) => `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}`);
    const imagesWithoutAlt = [
      ...document.querySelectorAll('header img:not([alt])'),
      ...mainContentRoots.flatMap((root) => [...root.querySelectorAll('img:not([alt])')]),
      ...sampledTableRows.flatMap((row) => [...row.querySelectorAll('img:not([alt])')])
    ]
      .filter(isVisible)
      .map((image) => image.currentSrc || image.src);
    return { unnamedControls, imagesWithoutAlt };
  });
}

module.exports = { getAccessibilityIssues };
