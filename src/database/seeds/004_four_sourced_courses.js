/** Four StudyHub-authored courses with cited learning materials and course-specific assessments. */
const COURSES = [
  {
    slug: 'lap-ke-hoach-quan-ly-thoi-gian-hoc',
    title: 'Lập kế hoạch và quản lý thời gian học',
    category: 'ky-nang-hoc-tap',
    description: 'Khóa học miễn phí do StudyHub biên soạn về khảo sát quỹ thời gian, lập lịch tuần và điều chỉnh kế hoạch học. Có dẫn nguồn Cornell Learning Strategies Center; không phải khóa học được Cornell chứng nhận.',
    modules: [
      { title: 'Hiểu quỹ thời gian và ưu tiên', lessons: [
        ['Lập bản đồ tuần hiện tại', 'Ghi lại giờ học, việc cố định, thời gian nghỉ và các khoảng trống có thể dùng.', 'Bắt đầu bằng việc ghi các mốc cố định như giờ lên lớp, đi làm, ăn và ngủ. Sau đó đánh dấu các khoảng linh hoạt. Đừng lập lịch lý tưởng trước khi biết tuần thực tế của mình đang diễn ra thế nào. Hãy theo dõi vài ngày, so sánh kế hoạch với thời gian thật và ghi nhận chỗ thường bị đánh giá thiếu.'],
        ['Chuyển hạn nộp thành việc nhỏ', 'Chia bài lớn thành bước có thể bắt đầu và kiểm tra tiến độ.', 'Thay “học môn X” bằng một hành động quan sát được như đọc một mục, giải ba bài hoặc tạo câu hỏi ôn. Với hạn nộp, làm ngược từ ngày cuối để xác định bước chuẩn bị, bản nháp và thời gian rà soát. Chừa khoảng đệm cho việc phát sinh thay vì đặt mọi đầu việc sát nhau.'],
        ['Chọn ưu tiên theo hạn và tác động', 'So sánh mức khẩn cấp, thời lượng và ảnh hưởng của từng việc.', 'Liệt kê việc cần làm, hạn chót và bước tiếp theo. Ưu tiên việc có hạn gần hoặc cần nhiều bước chuẩn bị; tránh chọn việc chỉ vì nó dễ hoàn tất. Nếu có nhiều môn, dành chỗ cho tất cả môn thay vì để một môn chiếm hết lịch. Trao đổi với giảng viên khi khối lượng hoặc hạn nộp xung đột.']
      ]},
      { title: 'Thiết kế lịch tuần có thể duy trì', lessons: [
        ['Dựng lịch tuần cân bằng', 'Đặt giờ học cạnh các nhu cầu nghỉ ngơi và trách nhiệm cố định.', 'Đưa giờ học, công việc, ăn, ngủ, đi lại và nghỉ vào cùng một lịch để nhìn thấy tải thực tế. Chọn thời điểm học phù hợp với thói quen và địa điểm có thể duy trì. Lịch là công cụ điều phối, không phải cam kết phải lấp đầy mọi phút rảnh.'],
        ['Chia phiên tập trung và nghỉ', 'Lên phiên học rõ nhiệm vụ, thời lượng vừa sức và khoảng nghỉ.', 'Trước mỗi phiên, xác định một nhiệm vụ nhỏ và tài liệu cần dùng. Chọn khoảng tập trung phù hợp với bản thân, sau đó nghỉ ngắn và xem lại mức tập trung. Không có một chu kỳ phút cố định phù hợp cho mọi người; điều chỉnh dựa trên độ khó nhiệm vụ và khả năng duy trì.'],
        ['Rà soát và điều chỉnh kế hoạch', 'So sánh kế hoạch với thực tế rồi thay đổi lịch cho tuần kế tiếp.', 'Cuối tuần, xem việc nào hoàn tất, việc nào bị dời và nguyên nhân. Nếu nhiều lần đánh giá thiếu thời gian, tăng ước lượng hoặc chia nhỏ bước. Nếu lịch quá tải, giảm việc không thiết yếu và hỏi hỗ trợ sớm. Giữ lại giờ nghỉ để kế hoạch không dựa trên tình trạng làm việc liên tục.']
      ]}
    ],
    materials: [
      ['Cẩm nang lập kế hoạch học tập', 'studyhub-study-planning.html', 'Học liệu tiếng Việt do StudyHub biên soạn: mẫu lịch tuần, phân rã nhiệm vụ và phiếu rà soát.', '/materials/studyhub-study-planning.html'],
      ['Cornell LSC: Managing Time', 'cornell-managing-time', 'Hướng dẫn chính thức của Cornell về lịch học kỳ, lịch tuần và quản lý thời gian.', 'https://lsc.cornell.edu/managing-time/'],
      ['Cornell LSC: Creating a Study Schedule', 'cornell-study-schedule', 'Hướng dẫn xây dựng lịch ôn tập có thời gian nghỉ và rà soát định kỳ.', 'https://lsc.cornell.edu/how-to-study/studying-for-and-taking-exams/guidelines-for-creating-a-study-schedule/']
    ],
    questions: [
      ['Bước đầu tiên hợp lý để lập lịch sát với thực tế là gì?', 'Ghi lại các mốc cố định và theo dõi quỹ thời gian hiện tại', 'Lấp kín mọi khoảng trống bằng giờ học', 'Bỏ qua giờ ngủ và đi lại', 'Chọn một ứng dụng rồi để ứng dụng tự quyết định', 'Khảo sát thời gian', 'beginner', 'Bản đồ tuần giúp thấy trách nhiệm cố định và khoảng linh hoạt trước khi đặt kế hoạch mới.'],
      ['Một nhiệm vụ “học môn X” nên được cải thiện thế nào để dễ bắt đầu?', 'Chuyển thành hành động cụ thể có thể hoàn thành và kiểm tra', 'Viết bằng chữ lớn hơn', 'Đặt hạn sau kỳ thi', 'Chỉ ghi tên môn học vào mọi ngày', 'Phân rã nhiệm vụ', 'beginner', 'Nhiệm vụ cụ thể như đọc một mục hoặc giải một số bài giúp người học biết bắt đầu và nhận ra khi hoàn tất.'],
      ['Khi bài lớn có hạn nộp, cách lập kế hoạch nào hữu ích?', 'Làm ngược từ hạn nộp và dành thời gian cho các bước trung gian', 'Chỉ bắt đầu vào ngày cuối', 'Chia đều mọi bài nhưng không xem ngày hạn', 'Đợi có động lực rồi mới chọn bước', 'Hạn chót', 'beginner', 'Làm ngược từ hạn cuối làm lộ các bước chuẩn bị, bản nháp và rà soát cần có.'],
      ['Vì sao lịch tuần nên gồm cả ngủ, ăn và nghỉ?', 'Để kế hoạch phản ánh tải thực tế và có thể duy trì', 'Để biến mọi hoạt động thành nhiệm vụ tính điểm', 'Để xóa toàn bộ thời gian linh hoạt', 'Để học liên tục không bị ngắt', 'Lịch cân bằng', 'beginner', 'Cornell khuyến nghị lập lịch cân bằng các hoạt động và nhu cầu cơ bản thay vì chỉ xếp giờ học.'],
      ['Một phiên học bắt đầu tốt nhất với thông tin nào?', 'Nhiệm vụ nhỏ và tài liệu sẽ dùng trong phiên đó', 'Một danh sách việc vô hạn', 'Mục tiêu chung là học chăm hơn', 'Thông báo bật để không bỏ lỡ tin nhắn', 'Phiên tập trung', 'beginner', 'Nhiệm vụ cụ thể giúp tập trung và đánh giá được phiên học.'],
      ['Nếu một nhiệm vụ thường xuyên mất lâu hơn dự kiến, nên làm gì?', 'Điều chỉnh ước lượng và chia bước nhỏ hơn ở lịch sau', 'Tiếp tục giữ nguyên ước lượng', 'Xóa nhiệm vụ khỏi lịch', 'Bù bằng cách bỏ ngủ', 'Rà soát kế hoạch', 'intermediate', 'Kế hoạch cần được điều chỉnh theo bằng chứng về thời lượng thực tế.'],
      ['Khi lịch có nhiều môn học, điều nào cần lưu ý?', 'Phân bổ thời gian cho mọi môn theo nhu cầu thay vì để môn dễ chiếm hết lịch', 'Chỉ học môn mình thích', 'Dành toàn bộ thời gian cho môn có bài gần nhất', 'Không cần kiểm tra hạn', 'Ưu tiên', 'intermediate', 'Cornell nhấn mạnh phải tính thời gian cho tất cả lớp học, kể cả khi một môn cần nhiều thời gian hơn.'],
      ['Khoảng đệm trong lịch dùng để làm gì?', 'Hấp thụ việc phát sinh và sai số ước lượng', 'Làm lịch trông bận hơn', 'Thay thế mọi giờ nghỉ', 'Tạo thêm hạn nộp', 'Tính khả thi', 'beginner', 'Khoảng đệm giúp lịch không đổ vỡ khi thời lượng hoặc việc phát sinh khác dự tính.'],
      ['Rà soát tuần nên dựa trên điều gì?', 'Việc đã làm, việc bị dời và nguyên nhân cụ thể', 'Màu sắc của lịch', 'Số ứng dụng đã cài', 'Cảm giác lịch trông đầy', 'Theo dõi tiến độ', 'intermediate', 'So sánh dự định với thực tế giúp nhận ra vấn đề và chọn thay đổi phù hợp.'],
      ['Lịch học lành mạnh nên được hiểu thế nào?', 'Công cụ linh hoạt để điều phối việc học và sinh hoạt', 'Cam kết phải học ở mọi phút rảnh', 'Bằng chứng rằng người học luôn làm đúng kế hoạch', 'Thay thế trao đổi với giảng viên', 'Tự điều chỉnh', 'beginner', 'Lịch giúp tổ chức thời gian nhưng cần được điều chỉnh và không thay thế hỗ trợ khi có xung đột.']
    ]
  },
  {
    slug: 'ghi-chu-hieu-qua-he-thong-cornell',
    title: 'Ghi chú hiệu quả bằng hệ thống Cornell',
    category: 'doc-hieu-tai-lieu',
    description: 'Khóa học miễn phí do StudyHub biên soạn về ghi chép có chọn lọc, câu hỏi gợi nhớ, nhắc lại và rà soát ghi chú Cornell. Có dẫn tài liệu Cornell LSC; không phải khóa học do Cornell chứng nhận.',
    modules: [
      { title: 'Tạo ghi chú dùng được', lessons: [
        ['Bố trí trang Cornell', 'Chia vùng ghi chép, cột từ khóa/câu hỏi và phần tóm tắt.', 'Dành vùng rộng để ghi ý chính, ví dụ và bằng chứng; chừa một cột hẹp cho từ khóa hoặc câu hỏi; cuối trang để một khoảng tóm tắt. Có thể dùng vở hoặc tài liệu số, miễn là các vùng giúp bạn truy hồi và rà soát. Hệ thống Cornell là một lựa chọn, không phải bố cục duy nhất đúng cho mọi môn.'],
        ['Ghi ý thay vì chép nguyên văn', 'Chọn khái niệm, mối liên hệ và ví dụ cần kiểm tra lại.', 'Trong khi nghe hoặc đọc, lọc ý theo mục tiêu học. Dùng cụm từ ngắn, mũi tên hoặc sơ đồ để thể hiện quan hệ; ghi lại thuật ngữ và ví dụ quan trọng. Nếu chép nguyên câu, đánh dấu chỗ cần diễn đạt lại sau buổi học để ghi chú trở thành công cụ tư duy thay vì bản sao.'],
        ['Ghi rõ nguồn và câu hỏi', 'Đính kèm vị trí nguồn và đánh dấu phần chưa hiểu.', 'Ghi tên bài, ngày, chương hoặc số trang cạnh ghi chú quan trọng. Đánh dấu câu chưa rõ bằng câu hỏi cụ thể như “bằng chứng nào hỗ trợ ý này?” hoặc “khái niệm này khác gì ví dụ trước?”. Nhờ vậy, lúc ôn bạn biết phải truy lại đâu và cần hỏi điều gì.']
      ]},
      { title: 'Ôn tập qua câu hỏi và tổng kết', lessons: [
        ['Tạo câu hỏi gợi nhớ', 'Chuyển các ý ghi chép thành câu hỏi ở cột từ khóa.', 'Sau buổi học, viết câu hỏi ngắn dựa trên ý chính, quan hệ nguyên nhân-kết quả và ví dụ. Câu hỏi nên yêu cầu giải thích hoặc áp dụng, không chỉ nhận ra từ khóa. Che phần ghi chép và thử trả lời để phát hiện chỗ nhớ chưa chắc.'],
        ['Nhắc lại và phản tư', 'Che ghi chú, trả lời bằng lời mình rồi liên hệ với kiến thức đã học.', 'Che cột ghi chép và dùng câu hỏi hoặc từ khóa làm gợi ý để nhắc lại. Sau đó phản tư: ý này quan trọng vì sao, dùng trong trường hợp nào, liên hệ với kiến thức cũ ra sao? Mở ghi chú để sửa phần sai và ghi dấu nội dung cần hỏi thêm.'],
        ['Rà soát và cải tiến ghi chú', 'Tóm tắt ngắn, ôn định kỳ và bổ sung phần còn thiếu.', 'Viết tóm tắt cuối trang bằng vài câu diễn đạt của mình. Mỗi tuần, dành một lượt rà soát ghi chú cũ, kiểm tra câu hỏi và mối liên hệ giữa các ý. Nếu ghi chú quá dài, rút gọn phần lặp; nếu thiếu bằng chứng hoặc nguồn, quay lại tài liệu gốc để bổ sung.']
      ]}
    ],
    materials: [
      ['Cẩm nang ghi chú Cornell', 'studyhub-cornell-notes.html', 'Học liệu tiếng Việt do StudyHub biên soạn, có khung trang, ví dụ và phiếu tự kiểm tra.', '/materials/studyhub-cornell-notes.html'],
      ['Cornell LSC: The Cornell Note-taking System', 'cornell-note-taking-system', 'Hướng dẫn gốc của Cornell Learning Strategies Center về Record, Questions, Recite, Reflect và Review.', 'https://lsc.cornell.edu/notes.html'],
      ['Cornell LSC: Cornell Note Taking PDF', 'cornell-note-taking-system.pdf', 'Tài liệu PDF gốc do Cornell Learning Strategies Center cung cấp.', 'https://lsc.cornell.edu/wp-content/uploads/2016/10/Cornell-NoteTaking-System.pdf']
    ],
    questions: [
      ['Ba vùng thường dùng trong bố cục Cornell là gì?', 'Vùng ghi chép, cột câu hỏi/từ khóa và phần tóm tắt', 'Mục lục, thư mục và bảng điểm', 'Tiêu đề, ảnh bìa và quảng cáo', 'Lịch tuần, ngân sách và hạn nộp', 'Bố cục Cornell', 'beginner', 'Bố cục Cornell dành vùng ghi chép, cột cue/câu hỏi và phần tóm tắt cuối trang.'],
      ['Cột câu hỏi hoặc từ khóa được dùng chủ yếu để làm gì?', 'Gợi nhớ và tự kiểm tra nội dung đã ghi', 'Chép lại toàn bộ bài giảng lần hai', 'Thay thế vùng ghi chép', 'Ghi các thông báo không liên quan', 'Câu hỏi gợi nhớ', 'beginner', 'Cornell dùng câu hỏi và từ khóa ở cột cue để người học nhắc lại phần ghi chép.'],
      ['Khi ghi bài, lựa chọn nào tốt hơn việc chép nguyên văn tất cả?', 'Chọn ý chính và ghi mối liên hệ, ví dụ cần nhớ', 'Ghi mọi từ người nói thốt ra', 'Chỉ ghi tiêu đề', 'Bỏ hết thuật ngữ chuyên môn', 'Ghi chọn lọc', 'beginner', 'Ghi chú hữu ích được điều chỉnh theo nhu cầu và hỗ trợ việc học; chép nguyên văn không tự tạo ra sự hiểu biết.'],
      ['Sau buổi học, nên làm gì với ghi chú Cornell?', 'Tạo câu hỏi dựa trên ý ghi chép và đặt vào cột cue', 'Xóa câu hỏi để trang gọn hơn', 'Chỉ tô màu mọi dòng', 'Chuyển hết sang bản sao nguyên văn', 'Hoàn thiện ghi chú', 'beginner', 'Cornell khuyến nghị sớm tạo câu hỏi dựa trên ghi chú để làm rõ ý và chuẩn bị cho ôn thi.'],
      ['Khi thực hành Recite, người học nên làm gì?', 'Che vùng ghi chép rồi trả lời bằng lời mình từ câu hỏi/cue', 'Đọc nguyên văn khi nhìn cả trang', 'Chỉ nhìn phần tóm tắt', 'Bỏ qua câu trả lời chưa nhớ', 'Recite', 'beginner', 'Trong hệ thống Cornell, người học che vùng ghi chép và nhắc lại câu trả lời dựa trên cue.'],
      ['Phần Reflect giúp người học suy nghĩ về điều gì?', 'Ý nghĩa, nguyên tắc và cách liên hệ hoặc áp dụng kiến thức', 'Màu giấy và kiểu chữ', 'Số trang đã viết', 'Cách chép bài nhanh hơn', 'Reflect', 'intermediate', 'Cornell gợi ý tự hỏi ý nghĩa của thông tin, nguyên tắc nền và cách áp dụng.'],
      ['Vì sao ghi tên tài liệu và số trang cạnh ghi chú quan trọng?', 'Để truy lại ngữ cảnh và kiểm tra nguồn', 'Để ghi nhớ màu bút', 'Để thay thế việc đọc tài liệu', 'Để làm ghi chú dài hơn', 'Truy xuất nguồn', 'beginner', 'Vị trí nguồn hỗ trợ kiểm tra lại thông tin và dùng bằng chứng đúng ngữ cảnh.'],
      ['Nếu câu trả lời khi tự nhắc lại còn sai, nên làm gì?', 'Mở đúng phần liên quan, sửa ghi chú rồi thử lại', 'Giả định câu trả lời đúng', 'Xóa toàn bộ ghi chú', 'Bỏ câu hỏi đó khỏi mọi lần ôn', 'Phản hồi', 'beginner', 'Đối chiếu với nguồn gốc giúp sửa lỗi và xác định phần cần ôn.'],
      ['Phần tóm tắt cuối trang nên được viết thế nào?', 'Ngắn gọn bằng lời mình và nêu ý/mối liên hệ chính', 'Chép lại từng dòng trên trang', 'Chỉ liệt kê màu bút', 'Để trống cho đẹp', 'Tóm tắt', 'beginner', 'Tóm tắt bằng lời mình giúp làm rõ trọng tâm thay vì tạo thêm một bản sao dài.'],
      ['Cách nào phù hợp để duy trì ghi chú qua nhiều tuần?', 'Rà soát câu hỏi, mối liên hệ và bổ sung chỗ thiếu định kỳ', 'Chỉ mở ghi chú một lần vào ngày thi', 'Lưu nhưng không xem lại', 'Viết lại toàn bộ mỗi ngày', 'Review', 'intermediate', 'Cornell khuyến nghị dành thời gian hàng tuần để rà soát ghi chú trước đó.']
    ]
  },
  {
    slug: 'tim-kiem-danh-gia-nguon-hoc-thuat',
    title: 'Tìm kiếm và đánh giá nguồn học thuật',
    category: 'doc-hieu-tai-lieu',
    description: 'Khóa học miễn phí do StudyHub biên soạn về xác định nhu cầu thông tin, tìm kiếm có chiến lược và đánh giá tác giả, bằng chứng, thời điểm cùng trích dẫn. Có dẫn Purdue OWL; không phải chứng chỉ học thuật.',
    modules: [
      { title: 'Tìm thông tin đúng mục tiêu', lessons: [
        ['Chuyển đề tài thành câu hỏi tìm kiếm', 'Xác định phạm vi, khái niệm chính và loại bằng chứng cần tìm.', 'Viết câu hỏi cụ thể trước khi mở công cụ tìm kiếm. Khoanh các khái niệm chính, từ đồng nghĩa và giới hạn như thời gian, nhóm đối tượng hoặc loại tài liệu. Câu hỏi rõ giúp giảm kết quả ngoài chủ đề và định hướng loại nguồn cần dùng.'],
        ['Chọn nơi tìm và từ khóa', 'Dùng danh mục thư viện, cơ sở dữ liệu hoặc trang cơ quan phù hợp.', 'Bắt đầu từ danh mục thư viện hoặc cơ sở dữ liệu phù hợp với ngành. Kết hợp cụm từ khóa và từ đồng nghĩa; dùng ngoặc kép cho cụm chính xác nếu công cụ hỗ trợ. Xem thông tin tác giả, tiêu đề và nơi xuất bản trước khi quyết định mở hoặc trích dẫn.'],
        ['Theo dấu tài liệu và trích dẫn', 'Ghi thông tin thư mục và lần theo tài liệu tham khảo liên quan.', 'Lưu tác giả, tiêu đề, năm, nơi xuất bản và đường dẫn cùng thời điểm truy cập khi cần. Đọc phần tài liệu tham khảo của nguồn phù hợp để tìm công trình liên quan, rồi kiểm tra nguồn gốc độc lập. Không dựa vào đoạn trích tìm kiếm thay cho việc đọc chính tài liệu.']
      ]},
      { title: 'Đánh giá và tổng hợp nguồn', lessons: [
        ['Tìm hiểu tác giả và mục đích', 'Kiểm tra chuyên môn, tổ chức, đối tượng đọc và mục tiêu của văn bản.', 'Tìm tên tác giả và kinh nghiệm liên quan tới chủ đề. Kiểm tra nơi xuất bản, tổ chức chịu trách nhiệm và đối tượng mà tài liệu hướng tới. Xem văn bản nhằm báo cáo nghiên cứu, giải thích, bán sản phẩm hay thuyết phục; mục đích không tự quyết định đúng sai nhưng là dữ kiện cần cân nhắc.'],
        ['Kiểm tra bằng chứng và thời điểm', 'Đọc phương pháp, dẫn chứng, giới hạn và ngày xuất bản.', 'Xem kết luận có được hỗ trợ bằng dữ liệu hoặc nguồn dẫn hay không. Với thông tin thay đổi nhanh, kiểm tra thời điểm xuất bản và cập nhật; với lịch sử, nguồn gốc có thể quan trọng hơn độ mới. Ghi lại giới hạn nghiên cứu và không khái quát vượt quá đối tượng hoặc phương pháp.'],
        ['Đối chiếu và tổng hợp', 'So sánh các nguồn độc lập và phân biệt dữ kiện với diễn giải.', 'Đối chiếu một nhận định quan trọng với nguồn độc lập khác. Ghi điểm đồng thuận, khác biệt và loại bằng chứng mà mỗi nguồn sử dụng. Khi viết, diễn giải bằng lời mình, trích dẫn nơi phát sinh ý tưởng và nêu sự bất định thay vì biến một nguồn đơn lẻ thành kết luận tuyệt đối.']
      ]}
    ],
    materials: [
      ['Cẩm nang tìm và đánh giá nguồn', 'studyhub-source-evaluation.html', 'Học liệu tiếng Việt do StudyHub biên soạn với bảng kiểm tác giả, bằng chứng, mục đích và độ mới.', '/materials/studyhub-source-evaluation.html'],
      ['Purdue OWL: Evaluating Sources — General Guidelines', 'purdue-evaluating-sources', 'Hướng dẫn Purdue OWL về tác giả, bằng chứng, đối chiếu thông tin và thời điểm nguồn.', 'https://owl.purdue.edu/owl/research_and_citation/conducting_research/evaluating_sources_of_information/general_guidelines.html'],
      ['Purdue OWL: Where to Begin', 'purdue-where-to-begin', 'Hướng dẫn phân biệt nguồn học thuật/phổ thông và nguồn sơ cấp/thứ cấp.', 'https://owl.purdue.edu/owl/research_and_citation/conducting_research/evaluating_sources_of_information/where_to_begin.html']
    ],
    questions: [
      ['Trước khi tìm tài liệu cho một đề tài, nên làm gì?', 'Viết câu hỏi và xác định khái niệm/phạm vi cần tìm', 'Mở trang đầu tiên xuất hiện rồi chép', 'Chọn kết luận trước khi xem bằng chứng', 'Tìm càng nhiều từ khóa không liên quan càng tốt', 'Câu hỏi tìm kiếm', 'beginner', 'Câu hỏi và phạm vi rõ giúp xác định từ khóa, loại nguồn và giới hạn phù hợp.'],
      ['Thông tin nào giúp đánh giá tác giả?', 'Kinh nghiệm liên quan và các công trình hoặc tổ chức gắn với tác giả', 'Màu nền của trang', 'Số lượt chia sẻ trên mạng xã hội', 'Tên tệp tải về', 'Tác giả', 'beginner', 'Purdue OWL khuyến nghị tìm hiểu tác giả và lĩnh vực chuyên môn khi đánh giá nguồn.'],
      ['Khi kết luận trong nguồn có ít bằng chứng hỗ trợ, người đọc nên làm gì?', 'Thận trọng và tìm thêm nguồn hoặc bằng chứng độc lập', 'Mặc định kết luận đúng vì câu chữ tự tin', 'Trích dẫn mà không đọc nội dung', 'Bỏ qua phương pháp và giới hạn', 'Đánh giá bằng chứng', 'beginner', 'Cần kiểm tra mức độ bằng chứng hỗ trợ nhận định và đối chiếu nguồn khác.'],
      ['Khi nào độ mới của nguồn đặc biệt quan trọng?', 'Khi chủ đề thay đổi nhanh và có thông tin cập nhật', 'Trong mọi trường hợp, không cần xét chủ đề', 'Khi trang có ảnh đẹp', 'Chỉ khi tác giả dùng tiếng Anh', 'Độ cập nhật', 'beginner', 'Purdue lưu ý tính thời điểm phụ thuộc chủ đề; khoa học cập nhật nhanh cần xem nguồn mới hơn.'],
      ['Đối chiếu một nhận định với nguồn khác được gọi là gì?', 'Cross-checking hoặc cross-referencing', 'Recite', 'Formatting', 'Indexing', 'Đối chiếu nguồn', 'beginner', 'Purdue OWL mô tả việc xác minh thông tin ở nguồn khác là cross-referencing hoặc cross-checking.'],
      ['Nguồn học thuật thường có dấu hiệu nào?', 'Tác giả chuyên môn, quy trình xuất bản và danh mục tài liệu tham khảo', 'Không có tác giả và không trích dẫn', 'Chỉ có tiêu đề và quảng cáo', 'Luôn ngắn hơn một trang', 'Nguồn học thuật', 'intermediate', 'Purdue OWL nêu chuyên môn, quy trình xuất bản và tài liệu tham khảo là dấu hiệu cần xem xét.'],
      ['Vì sao cần xem mục đích văn bản?', 'Để hiểu bối cảnh, đối tượng và khả năng thiên lệch của nội dung', 'Để thay thế kiểm tra bằng chứng', 'Để quyết định theo thiết kế đồ họa', 'Để bỏ qua tác giả', 'Mục đích nguồn', 'intermediate', 'Mục đích cho biết văn bản đang báo cáo, giải thích hay thuyết phục; vẫn phải xem bằng chứng.'],
      ['Khi dùng một kết quả nghiên cứu, điều gì giúp tránh khái quát quá mức?', 'Đọc phương pháp, đối tượng và giới hạn nghiên cứu', 'Chỉ đọc tiêu đề', 'Chỉ xem phần kết luận', 'Bỏ qua ngày xuất bản', 'Giới hạn nghiên cứu', 'intermediate', 'Kết luận cần được hiểu trong phạm vi phương pháp và đối tượng mà nghiên cứu thực sự khảo sát.'],
      ['Tại sao đoạn trích trên trang tìm kiếm không đủ để trích dẫn?', 'Nó không thay thế việc kiểm tra toàn văn và ngữ cảnh của nguồn', 'Đoạn trích luôn dài hơn tài liệu', 'Trang tìm kiếm là tác giả của mọi nội dung', 'Nó tự xác nhận nguồn đã qua phản biện', 'Đọc nguồn gốc', 'beginner', 'Cần đọc nguồn gốc để kiểm tra bối cảnh, bằng chứng và thông tin thư mục chính xác.'],
      ['Khi hai nguồn đáng tin cậy bất đồng, cách xử lý phù hợp là gì?', 'So sánh bằng chứng, phương pháp và giới hạn rồi trình bày sự khác biệt', 'Chọn nguồn có kết luận hợp ý mình', 'Gộp hai kết luận thành một', 'Ẩn nguồn bất đồng', 'Tổng hợp nguồn', 'intermediate', 'Tổng hợp cần giữ lại khác biệt về dữ liệu và phương pháp thay vì che giấu sự bất đồng.']
    ]
  },
  {
    slug: 'on-thi-chu-dong-tu-danh-gia',
    title: 'Ôn thi chủ động và tự đánh giá',
    category: 'ky-nang-hoc-tap',
    description: 'Khóa học miễn phí do StudyHub biên soạn về đọc yêu cầu bài thi, luyện truy hồi có phản hồi và dùng lỗi sai để điều chỉnh lịch ôn. Có dẫn nghiên cứu và Cornell LSC; không cam kết kết quả thi.',
    modules: [
      { title: 'Chuyển nội dung môn học thành kế hoạch ôn', lessons: [
        ['Phân tích định dạng bài thi', 'Xác định nội dung, dạng câu hỏi, thời lượng và quy tắc được công bố.', 'Đọc hướng dẫn chính thức của môn học để biết phạm vi, dạng câu hỏi, thời lượng và tài liệu được phép. Nếu thông tin chưa rõ, hỏi giảng viên thay vì đoán. Chuyển từng chủ đề thành mục tiêu có thể kiểm tra, như giải thích khái niệm, phân tích văn bản hoặc giải bài tập.'],
        ['Lập lịch ôn tích lũy', 'Chia chủ đề thành nhiều phiên, dành chỗ cho ôn cũ và nghỉ.', 'Bắt đầu sớm bằng lịch khả thi, phân bổ các chủ đề qua nhiều phiên và quay lại kiến thức cũ. Xếp việc khó vào thời điểm bạn tập trung hơn nếu phù hợp. Lịch cần gồm giờ nghỉ, ngủ và nghĩa vụ khác; một đêm học dồn không thay thế được các lượt luyện tập trước đó.'],
        ['Tạo bộ câu hỏi tự kiểm tra', 'Viết câu hỏi yêu cầu nhớ, giải thích và áp dụng kiến thức.', 'Dựa vào mục tiêu môn học, ghi câu hỏi cho từng chủ đề. Trộn câu hỏi định nghĩa, giải thích lý do, so sánh và áp dụng vào tình huống. Thử trả lời trước khi xem ghi chú, rồi đánh dấu mức chắc chắn và nguồn cần kiểm tra. Không dùng câu hỏi ngoài phạm vi để tạo cảm giác bài ôn khó hơn.']
      ]},
      { title: 'Luyện tập và học từ lỗi sai', lessons: [
        ['Làm bài nhớ lại không nhìn tài liệu', 'Dùng trang giấy trắng, sơ đồ hoặc câu hỏi để truy hồi thông tin.', 'Đóng tài liệu và viết hoặc nói những gì nhớ được về một chủ đề. Sau đó so sánh với nguồn, sửa nhầm lẫn và ghi điểm bị bỏ sót. Truy hồi khó có thể cho thấy phần cần học lại; điểm số của một lượt ngắn không phải lời tiên đoán chắc chắn về kết quả kỳ thi.'],
        ['Phân tích lỗi và phản hồi', 'Phân loại lỗi do thiếu kiến thức, đọc nhầm yêu cầu hay chọn sai phương pháp.', 'Với mỗi câu sai, ghi điều mình nghĩ, đáp án đúng và lý do sai. Phân biệt lỗi kiến thức với lỗi đọc đề, tính toán hoặc chọn chiến lược. Quay lại đúng phần nguồn, tự giải thích cách sửa và làm một câu tương tự để kiểm tra việc học lại.'],
        ['Rà soát cuối kỳ và bảo vệ sức khỏe', 'Ôn các điểm yếu, chuẩn bị dụng cụ và tránh đánh đổi giấc ngủ.', 'Trước ngày thi, ưu tiên câu hỏi còn yếu và rà lại mục tiêu, không cố học mọi thứ mới vào phút cuối. Kiểm tra giờ thi, địa điểm và vật dụng được phép. Cornell LSC khuyên bố trí thời gian nghỉ và nhu cầu cơ bản trong lịch; nếu căng thẳng hoặc quá tải, hãy tìm hỗ trợ phù hợp.']
      ]}
    ],
    materials: [
      ['Cẩm nang ôn thi chủ động', 'studyhub-exam-preparation.html', 'Học liệu tiếng Việt do StudyHub biên soạn, gồm lịch ôn, phiếu phân tích lỗi và danh sách rà soát.', '/materials/studyhub-exam-preparation.html'],
      ['Cornell LSC: Effective Study Strategies', 'cornell-effective-study-strategies', 'Hướng dẫn về retrieval practice, interleaving và cách nhận diện phần chưa hiểu.', 'https://lsc.cornell.edu/how-to-study/studying-for-and-taking-exams/effective-study-strategies/'],
      ['Dunlosky et al. (2013): PubMed', 'dunlosky-effective-learning-techniques', 'Bản ghi bài tổng quan về các kỹ thuật học tập, DOI 10.1177/1529100612453266.', 'https://pubmed.ncbi.nlm.nih.gov/26173288/']
    ],
    questions: [
      ['Trước khi lập lịch ôn thi, nên xác định điều gì?', 'Phạm vi, dạng câu hỏi, thời lượng và quy tắc chính thức', 'Kết quả mình muốn mà không xem yêu cầu', 'Một lịch dày nhất có thể', 'Các câu hỏi ngoài môn học', 'Phân tích kỳ thi', 'beginner', 'Hướng dẫn bài thi xác định mục tiêu ôn và tránh dựa vào suy đoán.'],
      ['Một kế hoạch ôn tích lũy thường làm gì?', 'Chia nội dung qua nhiều phiên và quay lại chủ đề cũ', 'Dồn mọi nội dung vào một đêm', 'Chỉ đọc đề cương một lần', 'Bỏ toàn bộ thời gian nghỉ', 'Ôn phân bố', 'beginner', 'Lịch ôn qua nhiều phiên giúp phân bố thực hành và rà soát nội dung đã học.'],
      ['Khi tự kiểm tra, vì sao nên thử trả lời trước khi mở ghi chú?', 'Để kiểm tra khả năng truy hồi và phát hiện phần chưa chắc', 'Để tránh phải xem đáp án', 'Để không cần học nội dung', 'Để bảo đảm mọi câu đều đúng', 'Truy hồi chủ động', 'beginner', 'Retrieval practice giúp bộc lộ điều đã hiểu và phần cần ôn; sau đó cần phản hồi.'],
      ['Sau khi làm sai một câu, bước học tiếp theo phù hợp là gì?', 'Xác định nguyên nhân, xem nguồn liên quan và làm câu tương tự', 'Ghi đáp án rồi chuyển ngay chủ đề', 'Chỉ làm lại đúng câu đó bằng trí nhớ đáp án', 'Xóa câu sai khỏi ghi chú', 'Phân tích lỗi', 'beginner', 'Phân loại nguyên nhân và thực hành câu tương tự kiểm tra xem người học đã sửa được lỗi chưa.'],
      ['Một lượt tự kiểm tra ngắn cho điểm thấp chứng minh điều gì?', 'Nó cho biết cần xem lại nội dung, không dự đoán chắc chắn kết quả kỳ thi', 'Người học chắc chắn trượt', 'Bài thi thật sẽ có đúng câu ấy', 'Không cần ôn thêm', 'Diễn giải kết quả', 'intermediate', 'Lượt tự kiểm tra là thông tin phản hồi cho kế hoạch, không phải dự báo chắc chắn điểm thi.'],
      ['Khi tạo câu hỏi tự ôn, nên bao gồm dạng nào?', 'Nhớ lại, giải thích, so sánh và áp dụng theo mục tiêu môn học', 'Chỉ hỏi chính tả tên chương', 'Chỉ dùng câu hỏi ngoài phạm vi', 'Câu có đáp án không liên quan', 'Thiết kế câu hỏi', 'beginner', 'Các dạng câu hỏi đa dạng kiểm tra nhiều mục tiêu học tập thay vì chỉ nhận diện thuật ngữ.'],
      ['Nếu lỗi sai do đọc nhầm yêu cầu thay vì thiếu kiến thức, người học nên làm gì?', 'Tách lỗi đó và luyện đọc yêu cầu trước khi chọn cách giải', 'Học lại toàn bộ môn từ đầu', 'Bỏ qua vì đáp án cuối sai', 'Tăng tốc độ mà không xem đề', 'Chẩn đoán lỗi', 'intermediate', 'Phân loại lỗi chỉ ra đúng kỹ năng cần điều chỉnh.'],
      ['Cách nào phù hợp khi hai chủ đề dễ bị nhầm lẫn?', 'Sau khi nắm nền tảng, luyện xen kẽ để nhận ra khác biệt', 'Trộn chủ đề trước khi biết thuật ngữ', 'Không bao giờ làm câu hỏi so sánh', 'Chỉ học tiêu đề chương', 'Phân biệt nội dung', 'intermediate', 'Luyện xen kẽ có thể giúp phân biệt dạng gần nhau sau khi đã hiểu khái niệm cơ bản.'],
      ['Nên ưu tiên gì trong ngày cuối trước kỳ thi?', 'Rà soát mục tiêu và điểm yếu, chuẩn bị logistics và giữ thời gian nghỉ', 'Học toàn bộ môn mới xuyên đêm', 'Bỏ bữa và ngủ', 'Tìm tin đồn đề thi', 'Chuẩn bị kỳ thi', 'beginner', 'Hướng dẫn Cornell đề xuất kế hoạch cân bằng và nhu cầu cơ bản thay vì học dồn xuyên đêm.'],
      ['Khi nào nên tìm hỗ trợ từ giảng viên?', 'Khi yêu cầu, phạm vi hoặc cách sửa lỗi còn chưa rõ', 'Chỉ sau khi kỳ thi kết thúc', 'Không bao giờ vì tự ôn đủ rồi', 'Khi muốn có đề thi thật', 'Tìm hỗ trợ', 'beginner', 'Hỏi sớm giúp làm rõ phạm vi học và xử lý những điểm chưa hiểu.']
    ]
  }
];

function upsertCourse(db, courseData) {
  const category = db.prepare('SELECT id FROM course_categories WHERE slug=?').get(courseData.category);
  if (!category) throw new Error(`Missing category for course ${courseData.slug}`);
  db.prepare(`INSERT OR IGNORE INTO courses (slug,title,description,level,is_demo,is_published,category_id)
    VALUES (?,?,?,'all',0,1,?)`).run(courseData.slug, courseData.title, courseData.description, category.id);
  const course = db.prepare('SELECT id FROM courses WHERE slug=?').get(courseData.slug);
  db.prepare(`UPDATE courses SET title=?,description=?,level='all',is_demo=0,is_published=1,category_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
    .run(courseData.title, courseData.description, category.id, course.id);
  return course.id;
}

function upsertLesson(db, moduleId, position, lesson) {
  const current = db.prepare('SELECT id FROM lessons WHERE module_id=? AND position=?').get(moduleId, position);
  if (current) {
    db.prepare('UPDATE lessons SET title=?,summary=?,content=?,is_demo=0,is_preview=?,video_url=NULL WHERE id=?')
      .run(lesson[0], lesson[1], lesson[2], position === 1 ? 1 : 0, current.id);
    return current.id;
  }
  return Number(db.prepare(`INSERT INTO lessons (module_id,title,summary,content,position,is_demo,is_preview)
    VALUES (?,?,?,?,?,0,?)`).run(moduleId, lesson[0], lesson[1], lesson[2], position, position === 1 ? 1 : 0).lastInsertRowid);
}

function addMaterial(db, courseId, lessonId, material) {
  const [title, label, description, url] = material;
  const contentType = label.toLowerCase().endsWith('.pdf') ? 'PDF' : 'Link';
  const found = db.prepare('SELECT id FROM course_materials WHERE course_id=? AND file_label=?').get(courseId, label);
  if (found) {
    db.prepare(`UPDATE course_materials SET lesson_id=?,title=?,content_type=?,description=?,is_demo=0,resource_url=? WHERE id=?`)
      .run(lessonId, title, contentType, description, url, found.id);
  } else {
    db.prepare(`INSERT INTO course_materials (course_id,lesson_id,title,file_label,content_type,description,is_demo,resource_url)
      VALUES (?,?,?,?,?,?,0,?)`).run(courseId, lessonId, title, label, contentType, description, url);
  }
}

function addQuestion(db, courseId, question) {
  const [prompt, correct, wrong1, wrong2, wrong3, topic, difficulty, explanation] = question;
  if (db.prepare('SELECT 1 FROM course_assessment_questions WHERE course_id=? AND prompt=?').get(courseId, prompt)) return;
  const count = db.prepare('SELECT COUNT(*) AS count FROM course_assessment_questions WHERE course_id=?').get(courseId).count;
  const options = [correct, wrong1, wrong2, wrong3];
  const rotation = count % options.length;
  const ordered = options.slice(rotation).concat(options.slice(0, rotation));
  const keys = ['a', 'b', 'c', 'd'];
  const optionMap = Object.fromEntries(keys.map((key, index) => [key, ordered[index]]));
  const correctOption = keys[ordered.indexOf(correct)];
  db.prepare(`INSERT INTO course_assessment_questions (course_id,prompt,options_json,correct_option,explanation,topic,difficulty,is_published)
    VALUES (?,?,?,?,?,?,?,1)`).run(courseId, prompt, JSON.stringify(optionMap), correctOption, explanation, topic, difficulty);
}

module.exports = {
  version: '004',
  name: 'four_sourced_courses',
  run(db) {
    for (const data of COURSES) {
      const courseId = upsertCourse(db, data);
      let firstLessonId;
      for (let moduleIndex = 0; moduleIndex < data.modules.length; moduleIndex += 1) {
        const position = moduleIndex + 1;
        const moduleData = data.modules[moduleIndex];
        let module = db.prepare('SELECT id FROM course_modules WHERE course_id=? AND position=?').get(courseId, position);
        if (module) db.prepare('UPDATE course_modules SET title=? WHERE id=?').run(moduleData.title, module.id);
        else module = { id: Number(db.prepare('INSERT INTO course_modules (course_id,title,position) VALUES (?,?,?)').run(courseId, moduleData.title, position).lastInsertRowid) };
        for (let lessonIndex = 0; lessonIndex < moduleData.lessons.length; lessonIndex += 1) {
          const lessonId = upsertLesson(db, module.id, lessonIndex + 1, moduleData.lessons[lessonIndex]);
          if (moduleIndex === 0 && lessonIndex === 0) firstLessonId = lessonId;
        }
      }
      for (const material of data.materials) addMaterial(db, courseId, firstLessonId, material);
      for (const question of data.questions) addQuestion(db, courseId, question);
    }
  }
};
