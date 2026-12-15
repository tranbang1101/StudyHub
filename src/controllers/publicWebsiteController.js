const tagline = 'Kết nối tri thức, kiến tạo hành trình học tập.';
const courseDiscovery = require('../services/courseDiscoveryService');

const plans = [
  {
    name: 'Free',
    label: 'Bắt đầu học tập',
    description: 'Truy cập miễn phí các khóa học và công cụ học tập cốt lõi.',
    features: ['Tài khoản miễn phí', 'Tham gia các khóa học', 'Sử dụng StudyHub AI theo hạn mức gói'],
    featured: false
  },
  {
    name: 'Premium',
    label: 'Mở rộng trải nghiệm',
    description: 'Thêm hạn mức AI và tiện ích mở rộng cho hành trình học tập.',
    features: ['Mọi quyền lợi của gói Free', 'Hạn mức StudyHub AI cao hơn', 'Một số tiện ích mở rộng'],
    featured: true
  }
];

function renderHome(req, res) {
  const publishedCourses = courseDiscovery.getCourses(req.app.locals.db, { sort: 'newest', page: '1' }).courses;
  res.render('public/index', {
    title: 'StudyHub — Nền tảng học tập kết nối tri thức',
    tagline,
    featuredCourses: publishedCourses.slice(0, 3),
    plans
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

module.exports = { renderHome, renderAbout, renderAi };
