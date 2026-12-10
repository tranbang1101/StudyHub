import { describe, it, expect } from 'vitest';
import { renderIcon, ICON_PATHS } from '../../src/utils/icons';

describe('Lucide SVG Icon Helper', () => {
  it('renders known icons with aria-hidden="true" by default', () => {
    const svg = renderIcon('book-open', { size: 20, className: 'custom-cls' });

    expect(svg).toContain('<svg');
    expect(svg).toContain('width="20"');
    expect(svg).toContain('height="20"');
    expect(svg).toContain('class="sh-icon custom-cls"');
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).toContain(ICON_PATHS['book-open']);
  });

  it('escapes accessible label attributes and handles unknown icons safely', () => {
    const svg = renderIcon('non-existent-icon', { label: 'Alert "Test" <1>' });

    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="Alert &quot;Test&quot; &lt;1&gt;"');
    expect(svg).toContain('<circle cx="12" cy="12" r="9"/>');
  });
});
