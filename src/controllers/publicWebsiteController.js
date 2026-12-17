const tagline = 'Kết nối tri thức, kiến tạo hành trình học tập.';
const courseDiscovery = require('../services/courseDiscoveryService');

const publicInformationPages = {
  contact: {
    title: 'Liên hệ — StudyHub',
    metaDescription: 'Thông tin liên hệ chính thức đang chờ chủ sở hữu xác nhận.',
    headingKey: 'public.info.contact.heading',
    heading: 'Liên hệ',
    introKey: 'public.info.contact.intro',
    intro: 'Trang thông tin liên hệ của StudyHub.',
    noticeHeadingKey: 'public.info.contact.noticeHeading',
    noticeHeading: 'Thông tin liên hệ chưa được công bố',
    noticeBodyKey: 'public.info.contact.noticeBody',
    noticeBody: 'Thông tin liên hệ chính thức chưa được cung cấp để hiển thị. Cần xác nhận địa chỉ email hoặc kênh hỗ trợ trước khi bổ sung.'
  },
  privacy: {
    title: 'Chính sách quyền riêng tư — StudyHub',
    metaDescription: 'Chính sách quyền riêng tư chưa được chủ sở hữu phê duyệt để công bố.',
    headingKey: 'public.info.privacy.heading',
    heading: 'Chính sách quyền riêng tư',
    introKey: 'public.info.privacy.intro',
    intro: 'Thông tin về quyền riêng tư của StudyHub.',
    noticeHeadingKey: 'public.info.privacy.noticeHeading',
    noticeHeading: 'Chính sách chưa được công bố',
    noticeBodyKey: 'public.info.privacy.noticeBody',
    noticeBody: 'Chưa có nội dung chính thức được phê duyệt để trình bày như chính sách quyền riêng tư. Cần chủ sở hữu xác nhận văn bản và ngày hiệu lực.'
  },
  terms: {
    title: 'Điều khoản dịch vụ — StudyHub',
    metaDescription: 'Điều khoản dịch vụ chưa được chủ sở hữu phê duyệt để công bố.',
    headingKey: 'public.info.terms.heading',
    heading: 'Điều khoản dịch vụ',
    introKey: 'public.info.terms.intro',
    intro: 'Thông tin về điều khoản sử dụng StudyHub.',
    noticeHeadingKey: 'public.info.terms.noticeHeading',
    noticeHeading: 'Điều khoản chưa được công bố',
    noticeBodyKey: 'public.info.terms.noticeBody',
    noticeBody: 'Chưa có nội dung điều khoản chính thức được phê duyệt để công bố. Cần chủ sở hữu xác nhận văn bản trước khi trình bày các điều kiện sử dụng.'
  }
};

function renderHome(req, res) {
  const publishedCourses = courseDiscovery.getCourses(req.app.locals.db, { sort: 'newest', page: '1' }).courses;
  res.render('public/index', {
    title: 'StudyHub — Nền tảng học tập kết nối tri thức',
    tagline,
    featuredCourses: publishedCourses.slice(0, 3)
  });
}

function renderAbout(req, res) {
  res.render('public/about', {
    title: 'Về StudyHub — Kết nối tri thức, kiến tạo hành trình học tập',
    tagline
  });
}

function renderAi(req, res) {
  res.render('public/ai', {
    title: 'StudyHub AI — Trợ lý học tập theo ngữ cảnh',
    tagline
  });
}

function renderInformationPage(req, res, pageId) {
  const page = publicInformationPages[pageId];
  res.render('public/info-page', {
    title: page.title,
    metaDescription: page.metaDescription,
    page
  });
}

module.exports = { renderHome, renderAbout, renderAi, renderInformationPage };
