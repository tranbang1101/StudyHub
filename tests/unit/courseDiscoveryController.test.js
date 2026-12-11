import { describe, expect, it } from 'vitest';
import controller from '../../src/controllers/courseDiscoveryController';

function createResponse() {
  return {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    render(view, data) { this.view = view; this.data = data; return this; }
  };
}

describe('Course discovery controller states', () => {
  it('renders a retryable error state if the catalog query fails', () => {
    const req = {
      app: { locals: { db: { prepare() { throw new Error('database unavailable'); } } } },
      query: {},
      originalUrl: '/courses?q=javascript&view=list'
    };
    const res = createResponse();

    controller.renderDiscovery(req, res);

    expect(res.statusCode).toBe(503);
    expect(res.view).toBe('public/courses');
    expect(res.data.errorMessage).toMatch(/Vui lòng thử lại/);
    expect(res.data.retryUrl).toBe(req.originalUrl);
  });

  it('returns a controlled error state for invalid backend query parameters', () => {
    const req = {
      app: { locals: { db: { prepare() { throw new Error('should not query'); } } } },
      query: { sort: 'rating' },
      originalUrl: '/courses?sort=rating'
    };
    const res = createResponse();

    controller.renderDiscovery(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.data.errorMessage).toContain('Kiểu sắp xếp không hợp lệ');
    expect(res.data.retryUrl).toBe('/courses');
  });
});
