/**
 * Controller for the Phase 1 Design Foundation showcase page.
 */
function renderDesignSystem(req, res) {
  const colorTokens = [
    { name: 'Primary Blue', token: '--sh-primary', hex: '#336BCC', darkText: false },
    { name: 'Accent Indigo', token: '--sh-accent', hex: '#6558D3', darkText: false },
    { name: 'Dark Navy', token: '--sh-navy', hex: '#172B4D', darkText: false },
    { name: 'Background', token: '--sh-bg', hex: '#F5F7FB', darkText: true },
    { name: 'Success', token: '--sh-success', hex: '#16A34A', darkText: false },
    { name: 'Warning', token: '--sh-warning', hex: '#D97706', darkText: false },
    { name: 'Danger', token: '--sh-danger', hex: '#DC2626', darkText: false },
    { name: 'Info', token: '--sh-info', hex: '#2563EB', darkText: false }
  ];

  res.render('public/design-system', {
    title: 'StudyHub Design System — Giai đoạn 1',
    colorTokens
  });
}

module.exports = {
  renderDesignSystem
};
