/** Clearly labelled sample learning content for demonstrating the learner portal. */
module.exports = {
  version: '002',
  name: 'learner_demo_seed',

  run(db) {
    const seedContent = db.transaction(() => {
      const addCourse = db.prepare(`
        INSERT OR IGNORE INTO courses (slug, title, description, level, is_demo, is_published, category_id)
        VALUES (?, ?, ?, 'all', 1, 1, (SELECT id FROM course_categories WHERE slug = ?))
      `);
      addCourse.run(
        'hoc-tap-chu-dong',
        'Học tập chủ động',
        'Nội dung mẫu minh họa cách tổ chức khóa học, bài học và tài liệu trong StudyHub.',
        'ky-nang-hoc-tap'
      );
      addCourse.run(
        'ky-nang-doc-hieu',
        'Kỹ năng đọc hiểu tài liệu',
        'Khóa học mẫu về cách tiếp cận, ghi chú và ôn tập tài liệu học tập.',
        'doc-hieu-tai-lieu'
      );

      const courseId = (slug) => db.prepare('SELECT id FROM courses WHERE slug = ?').get(slug).id;
      const insertModule = db.prepare('INSERT OR IGNORE INTO course_modules (course_id, title, position) VALUES (?, ?, ?)');
      const insertLesson = db.prepare(`
        INSERT OR IGNORE INTO lessons (module_id, title, summary, content, position, is_demo)
        VALUES (?, ?, ?, ?, ?, 1)
      `);
      const insertMaterial = db.prepare(`
        INSERT INTO course_materials (course_id, lesson_id, title, file_label, content_type, description, is_demo)
        SELECT ?, ?, ?, ?, ?, ?, 1
        WHERE NOT EXISTS (
          SELECT 1 FROM course_materials WHERE course_id = ? AND file_label = ?
        )
      `);

      const courses = [
        {
          slug: 'hoc-tap-chu-dong',
          modules: [
            {
              title: 'Bắt đầu hành trình',
              lessons: [
                ['Đặt mục tiêu học tập', 'Chọn một mục tiêu cụ thể và phù hợp với thời gian hiện có.', 'Một mục tiêu hữu ích giúp bạn biết mình muốn đạt điều gì, vì sao điều đó quan trọng và bước tiếp theo là gì. Hãy bắt đầu bằng một mục tiêu vừa sức, sau đó điều chỉnh khi đã hiểu rõ nhịp học của bản thân.'],
                ['Tổ chức thời gian', 'Tạo nhịp học đều đặn thay vì dồn toàn bộ vào một buổi.', 'Chia mục tiêu thành các phiên học ngắn, dành khoảng nghỉ và kiểm tra lại mức độ tập trung. Lịch học nên linh hoạt để phù hợp với trách nhiệm hàng ngày.'],
                ['Ghi lại điều cần nhớ', 'Dùng ghi chú ngắn để kết nối ý chính và câu hỏi.', 'Ghi chú tốt tập trung vào mối liên hệ giữa các ý. Hãy diễn đạt lại bằng lời của mình, ghi nguồn tham khảo và đánh dấu câu hỏi cần tìm hiểu thêm.']
              ]
            },
            {
              title: 'Duy trì tiến độ',
              lessons: [
                ['Ôn tập chủ động', 'Tự nhắc lại kiến thức trước khi xem lại tài liệu.', 'Trước khi mở lại ghi chú, thử liệt kê những gì bạn còn nhớ. Sau đó so sánh với tài liệu để phát hiện phần cần ôn tập.'],
                ['Điều chỉnh phương pháp', 'Quan sát điều gì đang hữu ích và thay đổi khi cần.', 'Cuối mỗi phiên học, ghi lại một điều đã tiến bộ và một điều muốn thử khác đi. Cách này giúp bạn điều chỉnh phương pháp dựa trên trải nghiệm của chính mình.']
              ]
            }
          ],
          materials: [
            ['Phiếu đặt mục tiêu', 'phieu-dat-muc-tieu.pdf', 'PDF', 'Mẫu ghi chú mục tiêu học tập — nội dung minh họa.'],
            ['Khung ghi chú', 'khung-ghi-chu.docx', 'Word', 'Gợi ý cấu trúc ghi chú — nội dung minh họa.']
          ]
        },
        {
          slug: 'ky-nang-doc-hieu',
          modules: [
            {
              title: 'Đọc có định hướng',
              lessons: [
                ['Xác định câu hỏi đọc', 'Tìm mục đích trước khi bắt đầu một tài liệu dài.', 'Xem tiêu đề, mục lục và phần kết luận để hình thành câu hỏi. Câu hỏi cụ thể giúp bạn chọn thông tin cần tập trung và nhận ra khi nào đã tìm được câu trả lời.'],
                ['Nhận diện cấu trúc', 'Quan sát tiêu đề, ví dụ và phần tóm lược.', 'Cấu trúc của tài liệu thường thể hiện mối quan hệ giữa các phần. Ghi lại các mục chính trước, rồi đặt chi tiết vào đúng vị trí.']
              ]
            },
            {
              title: 'Tổng hợp kiến thức',
              lessons: [
                ['Tóm tắt bằng lời của mình', 'Chọn ý chính và giải thích chúng ngắn gọn.', 'Sau khi đọc, tạm đóng tài liệu và viết vài câu giải thích nội dung. Mở tài liệu lại để kiểm tra độ chính xác và bổ sung nguồn cho thông tin quan trọng.']
              ]
            }
          ],
          materials: [
            ['Bảng câu hỏi đọc hiểu', 'cau-hoi-doc-hieu.pdf', 'PDF', 'Danh sách câu hỏi gợi ý khi đọc — nội dung minh họa.']
          ]
        }
      ];

      for (const course of courses) {
        const id = courseId(course.slug);
        const lessonIds = [];
        for (let moduleIndex = 0; moduleIndex < course.modules.length; moduleIndex += 1) {
          const module = course.modules[moduleIndex];
          insertModule.run(id, module.title, moduleIndex + 1);
          const moduleId = db.prepare('SELECT id FROM course_modules WHERE course_id = ? AND position = ?').get(id, moduleIndex + 1).id;
          for (let lessonIndex = 0; lessonIndex < module.lessons.length; lessonIndex += 1) {
            const [title, summary, content] = module.lessons[lessonIndex];
            insertLesson.run(moduleId, title, summary, content, lessonIndex + 1);
            lessonIds.push(db.prepare('SELECT id FROM lessons WHERE module_id = ? AND position = ?').get(moduleId, lessonIndex + 1).id);
          }
        }
        for (let i = 0; i < course.materials.length; i += 1) {
          const [title, label, type, description] = course.materials[i];
          insertMaterial.run(id, lessonIds[0], title, label, type, description, id, label);
        }
      }

      const insertGroup = db.prepare(`
        INSERT OR IGNORE INTO study_groups (slug, title, description, is_demo, is_open)
        VALUES (?, ?, ?, 1, 1)
      `);
      insertGroup.run('doc-hieu-cung-nhau', 'Đọc hiểu cùng nhau', 'Nhóm mẫu để cùng chia sẻ câu hỏi và ghi chú đọc hiểu.');
      insertGroup.run('thoi-quen-hoc-tap', 'Thói quen học tập', 'Nhóm mẫu để trao đổi cách duy trì nhịp học đều đặn.');
    });

    seedContent();
  }
};
