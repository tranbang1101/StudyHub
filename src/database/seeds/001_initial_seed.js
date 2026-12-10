/**
 * Idempotent reference seed data for StudyHub.
 * Inserts baseline roles, subscription tiers, and system metadata
 * without overwriting existing user-modified records.
 */
module.exports = {
  version: '001',
  name: 'initial_seed',

  /**
   * @param {import('better-sqlite3').Database} db
   */
  run(db) {
    const insertRole = db.prepare(`
      INSERT OR IGNORE INTO roles (code, name, description)
      VALUES (@code, @name, @description)
    `);

    const roles = [
      {
        code: 'learner',
        name: 'Learner',
        description: 'Người học sử dụng khóa học, thư viện tri thức, nhóm học tập và StudyHub AI.'
      },
      {
        code: 'lecturer',
        name: 'Lecturer',
        description: 'Giảng viên quản lý khóa học, bài giảng và học liệu.'
      },
      {
        code: 'admin',
        name: 'Admin',
        description: 'Quản trị viên hệ thống quản lý người dùng, phân quyền và cấu hình.'
      }
    ];

    for (const role of roles) {
      insertRole.run(role);
    }

    const insertTier = db.prepare(`
      INSERT OR IGNORE INTO subscription_tiers (code, name, description, is_active)
      VALUES (@code, @name, @description, @is_active)
    `);

    const tiers = [
      {
        code: 'free',
        name: 'Free',
        description: 'Gói tài khoản miễn phí với các khóa học miễn phí và quyền truy cập cơ bản.',
        is_active: 1
      },
      {
        code: 'premium',
        name: 'Premium',
        description: 'Gói tài khoản nâng cao với hạn mức AI và tiện ích mở rộng theo cấu hình hệ thống.',
        is_active: 1
      }
    ];

    for (const tier of tiers) {
      insertTier.run(tier);
    }

    const insertSetting = db.prepare(`
      INSERT OR IGNORE INTO system_settings (key, value, description)
      VALUES (@key, @value, @description)
    `);

    const settings = [
      {
        key: 'platform_name',
        value: 'StudyHub',
        description: 'Tên nền tảng hiển thị công khai.'
      },
      {
        key: 'platform_tagline',
        value: 'Kết nối tri thức, kiến tạo hành trình học tập.',
        description: 'Thông điệp thương hiệu chính thức.'
      },
      {
        key: 'default_language',
        value: 'vi',
        description: 'Ngôn ngữ mặc định của hệ thống.'
      }
    ];

    for (const setting of settings) {
      insertSetting.run(setting);
    }
  }
};
