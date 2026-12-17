function hostRouting(req, res, next) {
  const config = req.app.locals.config;
  const hostname = (req.hostname || '').toLowerCase();
  const publicHost = new URL(config.publicAppUrl).hostname.toLowerCase();
  const portalHost = new URL(config.portalAppUrl).hostname.toLowerCase();
  const surface = hostname === publicHost ? 'public' : hostname === portalHost ? 'portal' : null;

  const localFallback = surface === null && !config.isProduction;
  res.locals.publicUrl = localFallback ? '' : config.publicAppUrl;
  res.locals.portalUrl = localFallback ? '' : config.portalAppUrl;
  res.locals.appSurface = surface || 'combined';

  if (!surface) {
    if (config.hostRoutingStrict) return res.status(421).render('error', {
      title: '421 — Địa chỉ không được hỗ trợ', statusCode: 421,
      heading: 'Địa chỉ không được hỗ trợ', message: 'Vui lòng truy cập StudyHub bằng tên miền chính thức.'
    });
    return next();
  }

  const pathname = req.path;
  const originalUrl = req.originalUrl || pathname;

  if (surface === 'public') {
    if (pathname === '/auth/consume') return res.status(404).render('error', {
      title: '404 — Không tìm thấy trang', statusCode: 404,
      heading: 'Không tìm thấy trang', message: 'Trang này không có trên Website công khai.'
    });
    const enrollmentMatch = pathname.match(/^\/courses\/([^/]+)\/enroll$/);
    if (req.method === 'POST' && enrollmentMatch) {
      return res.redirect(303, `${config.publicAppUrl}/auth/portal?next=${encodeURIComponent(`/portal/courses/${encodeURIComponent(enrollmentMatch[1])}`)}`);
    }

    const protectedPrefixes = ['/portal', '/lecturer', '/admin', '/ai/workspace', '/profile'];
    if (protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
      return res.redirect(`${config.publicAppUrl}/auth/portal?next=${encodeURIComponent(originalUrl)}`);
    }
    return next();
  }

  if (pathname === '/auth/consume' || pathname === '/health' || pathname === '/api/health' || pathname === '/logout' || pathname === '/profile' || pathname.startsWith('/profile/') || pathname === '/ai/workspace' || pathname.startsWith('/ai/workspace/')) return next();
  const portalEnrollmentMatch = pathname.match(/^\/courses\/([^/]+)\/enroll$/);
  if (req.method === 'POST' && portalEnrollmentMatch) {
    return res.redirect(303, `${config.portalAppUrl}/portal/courses/${encodeURIComponent(portalEnrollmentMatch[1])}`);
  }
  if (pathname === '/auth/portal') return res.redirect(portalPathForRole(req.currentUser?.role_code) || `${config.publicAppUrl}/login`);

  if (pathname === '/') {
    const target = portalPathForRole(req.currentUser?.role_code);
    if (!target) return res.redirect(`${config.publicAppUrl}/login?next=${encodeURIComponent(new URL('/portal', config.portalAppUrl).toString())}`);
    return res.redirect(target);
  }

  const authPagePrefixes = ['/login', '/register', '/forgot-password', '/reset-password', '/verify-email', '/auth/google'];
  if (authPagePrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    if (pathname !== '/login' && pathname !== '/register') {
      return res.redirect(`${config.publicAppUrl}${originalUrl}`);
    }
    if (req.currentUser) return res.redirect(portalPathForRole(req.currentUser.role_code) || '/');
    const nextPath = typeof req.query.next === 'string' && /^\/(?:portal|lecturer|admin)(?:\/|$)/.test(req.query.next) ? req.query.next : '/portal';
    const target = new URL(nextPath, config.portalAppUrl).toString();
    const publicPath = pathname === '/register' ? '/register' : '/login';
    return res.redirect(`${config.publicAppUrl}${publicPath}?next=${encodeURIComponent(target)}`);
  }

  const publicPrefixes = ['/about', '/courses', '/lecturers', '/ai', '/design-system'];
  if (publicPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return res.redirect(`${config.publicAppUrl}${originalUrl}`);
  }
  return next();
}

function portalPathForRole(roleCode) {
  if (roleCode === 'learner') return '/portal';
  if (roleCode === 'lecturer') return '/lecturer';
  if (roleCode === 'admin') return '/admin';
  return null;
}

module.exports = { hostRouting, portalPathForRole };
