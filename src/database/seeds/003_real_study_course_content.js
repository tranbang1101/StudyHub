/** Replace the two learner-portal demo courses with sourced StudyHub learning content. */
const COURSES = [
  {
    slug: 'hoc-tap-chu-dong',
    title: 'Học tập chủ động',
    description: 'Khóa học miễn phí do StudyHub biên soạn về tự kiểm tra, ôn tập phân bố và điều chỉnh cách học. Nội dung có dẫn nguồn nghiên cứu và giáo trình mở; đây không phải khóa học được một trường đại học chứng nhận.',
    modules: [
      {
        title: 'Tạo chu trình học có phản hồi',
        lessons: [
          ['Chu trình học có chủ đích', 'Đặt mục tiêu, học một phần nhỏ, tự nhớ lại, kiểm tra và lên lịch ôn tiếp.', `Học tập chủ động là chu trình có thể quan sát được, không phải chỉ dành nhiều giờ hơn. Trước phiên học, viết một mục tiêu cụ thể: sau phiên này mình sẽ giải thích hoặc làm được điều gì? Chia nội dung thành phần vừa sức. Khi kết thúc, đóng tài liệu và thử nhớ lại; sau đó mở lại để kiểm tra và sửa điều chưa chính xác.\n\nMột lượt ôn chỉ có ích khi bạn biết mình nhớ đúng đến đâu. Vì vậy hãy ghi lại câu sai, nguyên nhân và việc sẽ làm tiếp theo. Không dùng cảm giác quen thuộc khi nhìn lại trang sách làm bằng chứng duy nhất rằng mình đã nắm bài.`, 'beginner'],
          ['Tự kiểm tra bằng trí nhớ', 'Trả lời câu hỏi khi chưa nhìn ghi chú để tìm chính xác phần đã nhớ và phần còn thiếu.', `Bài tự kiểm tra (practice testing) yêu cầu người học cố gắng gọi kiến thức ra từ trí nhớ: tự trả lời câu hỏi, làm bài tập, giải thích một khái niệm hoặc viết lại ý chính khi đã đóng tài liệu. Đây là hoạt động học, không chỉ là cách chấm điểm.\n\nBắt đầu bằng câu hỏi ngắn về khái niệm, điều kiện áp dụng và ví dụ. Sau khi trả lời, đối chiếu với tài liệu, sửa câu trả lời và ghi lại điểm còn thiếu. Nếu chưa nhớ được, xem đúng phần liên quan rồi thử lại sau; đừng biến lượt kiểm tra thành việc đoán đáp án liên tục.`, 'beginner'],
          ['Phản hồi và sửa lỗi', 'Dùng tài liệu để kiểm tra câu trả lời, sửa hiểu nhầm và tạo câu hỏi ôn lại.', `Sau khi tự nhớ lại, đối chiếu từng ý với nguồn học. Đánh dấu ba trạng thái: đúng và giải thích được; đúng nhưng chưa chắc; sai hoặc bỏ trống. Với hai trạng thái sau, mở tài liệu và tìm lý do, không chỉ chép đáp án.\n\nViết lại lời giải bằng cách diễn đạt của mình, thêm ví dụ hoặc điều kiện dễ nhầm. Lưu lại câu hỏi để thử lại vào phiên sau. Việc tự chấm không thay thế phản hồi của giảng viên khi bài tập có nhiều cách giải hoặc cần đánh giá chuyên môn.`, 'beginner']
        ]
      },
      {
        title: 'Duy trì trí nhớ và điều chỉnh kế hoạch',
        lessons: [
          ['Ôn tập phân bố theo thời gian', 'Chia các lượt học ra nhiều phiên thay vì dồn toàn bộ vào một buổi.', `Ôn tập phân bố (distributed practice) nghĩa là quay lại kiến thức trong nhiều phiên cách nhau theo thời gian. Tổng quan nghiên cứu của Dunlosky và cộng sự đánh giá practice testing và distributed practice có mức hữu ích cao trên nhiều điều kiện học tập; hiệu quả cụ thể vẫn phụ thuộc nội dung, người học và cách kiểm tra.\n\nHãy chọn lịch có thể duy trì: kiểm tra ngắn cuối buổi, quay lại vào một ngày khác, rồi trộn với nội dung đã học trước. Khoảng cách không cần cố định cho mọi môn. Nếu câu hỏi vẫn khó, rút ngắn khoảng ôn; nếu trả lời chắc, thử lại sau lâu hơn.`, 'beginner'],
          ['Xen kẽ và tự giải thích', 'Thử giải thích vì sao một phương pháp phù hợp và phân biệt các dạng bài gần giống nhau.', `Khi các dạng bài dễ nhầm, luyện xen kẽ chúng để thực hành nhận ra dạng bài và chọn cách xử lý. Tự giải thích bằng câu “vì sao?” hoặc “điều gì làm ví dụ này khác ví dụ kia?” giúp bộc lộ chỗ hiểu chưa rõ.\n\nĐây là kỹ thuật cần lựa chọn phù hợp. Tổng quan Dunlosky và cộng sự đánh giá interleaved practice và self-explanation ở mức hữu ích vừa phải, với các giới hạn về điều kiện và bằng chứng. Không áp dụng máy móc cho mọi chủ đề; nếu mới học khái niệm, hãy hiểu từng dạng cơ bản trước rồi mới xen kẽ.`, 'intermediate'],
          ['Lập kế hoạch và tự đánh giá', 'Dựa trên kết quả nhớ lại và lỗi thực tế để lên lịch phiên học kế tiếp.', `Sau mỗi phiên, ghi mục tiêu đã hoàn thành, câu nào trả lời được khi không nhìn tài liệu, lỗi thường gặp và phần cần hỏi thêm. Lập lịch ôn cho phần cần nhớ lâu; dành phiên khác cho bài cần luyện kỹ năng.\n\nĐọc lại và tô sáng có thể giúp định hướng hoặc chọn đoạn cần xem, nhưng đừng để chúng là toàn bộ cách ôn. Hãy kết hợp với tự kiểm tra và phản hồi. Mỗi tuần, đánh giá tiến độ dựa trên khả năng giải thích hoặc áp dụng kiến thức, không chỉ số giờ học.`, 'intermediate']
        ]
      }
    ],
    materials: [
      { title: 'Cẩm nang học tập chủ động', label: 'studyhub-learning-strategies.html', type: 'Link', description: 'Học liệu tiếng Việt do StudyHub biên soạn, kèm nguồn nghiên cứu và bài tự đánh giá.', url: '/materials/studyhub-learning-strategies.html' },
      { title: 'Nghiên cứu: kỹ thuật học tập hiệu quả', label: 'dunlosky-2013-pubmed', type: 'Link', description: 'Bản ghi và tóm tắt bài tổng quan trên PubMed; DOI 10.1177/1529100612453266.', url: 'https://pubmed.ncbi.nlm.nih.gov/26173288/' },
      { title: 'Giáo trình mở College Success', label: 'openstax-college-success', type: 'Link', description: 'Giáo trình miễn phí của OpenStax; xem nội dung và giấy phép tại trang nguồn.', url: 'https://openstax.org/books/college-success/pages/preface' }
    ],
    questions: [
      ['Sau khi đọc một mục về chu trình ôn tập, hoạt động nào là practice testing?', 'Đóng tài liệu và viết lại ý chính từ trí nhớ, sau đó đối chiếu', 'Đọc lại cùng đoạn nhiều lần', 'Tô sáng mọi câu có vẻ quan trọng', 'Chép nguyên mục vào vở', 'a', 'Tự kiểm tra', 'beginner', 'Practice testing là cố gắng gọi kiến thức ra từ trí nhớ; sau đó nên đối chiếu và sửa câu trả lời. Nguồn nền tảng: Dunlosky và cộng sự (2013), DOI 10.1177/1529100612453266.'],
      ['Vì sao nên kiểm tra lại câu trả lời sau khi tự nhớ lại?', 'Để phát hiện và sửa phần thiếu hoặc sai', 'Để tránh phải học phần khác', 'Để biến mọi câu hỏi thành bài thi tính điểm', 'Để thay thế hoàn toàn nguồn học', 'a', 'Phản hồi', 'beginner', 'Đối chiếu giúp phát hiện khoảng trống và sửa hiểu nhầm; lượt nhớ lại không tự chứng minh câu trả lời chính xác.'],
      ['Cách nào phù hợp nhất với ôn tập phân bố?', 'Chia việc ôn thành nhiều phiên ở các thời điểm khác nhau', 'Dồn tất cả lượt ôn vào một buổi cuối', 'Chỉ đọc đề cương một lần', 'Học liên tục mà không nghỉ', 'a', 'Ôn tập phân bố', 'beginner', 'Distributed practice là phân bố các lượt học theo thời gian, thay vì massed practice trong một buổi. Dunlosky và cộng sự đánh giá kỹ thuật này có mức hữu ích cao.'],
      ['Một người học không thể nhớ định nghĩa khi đóng sách. Bước kế tiếp nên làm gì?', 'Xem đúng phần liên quan, sửa cách giải thích rồi thử nhớ lại sau', 'Đoán nhiều lần mà không xem đáp án', 'Chép cả chương và coi như đã nhớ', 'Bỏ qua khái niệm đó', 'a', 'Xử lý lỗi', 'beginner', 'Phản hồi từ tài liệu giúp sửa câu trả lời; sau đó thử lại để xem việc sửa có giúp gọi kiến thức ra được hay không.'],
      ['Theo tổng quan của Dunlosky và cộng sự, cặp kỹ thuật nào được đánh giá mức hữu ích cao?', 'Practice testing và distributed practice', 'Tô sáng và đọc lại', 'Từ khóa ghi nhớ và tô sáng', 'Đọc lại và chép lại', 'a', 'Bằng chứng nghiên cứu', 'intermediate', 'Bài tổng quan báo cáo practice testing và distributed practice ở mức high utility; nhiều kỹ thuật khác được đánh giá thấp hơn hoặc vừa phải.'],
      ['Một sinh viên chỉ tô sáng các câu trong chương rồi dừng. Cải thiện nào phù hợp?', 'Tạo câu hỏi, tự trả lời khi chưa nhìn trang rồi kiểm tra đáp án', 'Tô sáng thêm toàn bộ đoạn', 'Đọc trang liên tục cho đến khi thấy quen', 'Chỉ học tiêu đề', 'a', 'Chiến lược ôn', 'beginner', 'Tô sáng có thể hỗ trợ chọn ý nhưng không cho biết người học tự nhớ được gì; nên bổ sung truy hồi và phản hồi.'],
      ['Khi nào xen kẽ các dạng bài có thể phù hợp?', 'Sau khi đã làm quen cơ bản và cần luyện phân biệt dạng bài', 'Trước khi biết bất kỳ khái niệm nào', 'Để tránh đọc hướng dẫn', 'Chỉ khi mọi bài có cùng cách giải', 'a', 'Xen kẽ', 'intermediate', 'Xen kẽ có thể giúp luyện nhận diện và lựa chọn cách xử lý giữa các dạng gần nhau; đây không phải kỹ thuật bắt buộc cho mọi nội dung.'],
      ['Dấu hiệu nào cho biết cần điều chỉnh lịch ôn?', 'Kết quả tự kiểm tra cho thấy một số ý thường sai hoặc bị quên', 'Số trang đã tô sáng tăng', 'Thời gian ngồi trước máy tính dài hơn', 'Tài liệu trông quen mắt', 'a', 'Tự đánh giá', 'beginner', 'Lịch ôn nên dựa vào kết quả nhớ lại và lỗi cụ thể, không chỉ thời gian hay cảm giác quen thuộc.'],
      ['Tự giải thích một ví dụ mới chủ yếu giúp người học làm gì?', 'Nêu lý do cách giải phù hợp và phát hiện phần chưa hiểu', 'Ghi nhớ nguyên văn mọi câu', 'Tránh kiểm tra đáp án', 'Thay nguồn tham khảo bằng ý kiến cá nhân', 'a', 'Tự giải thích', 'intermediate', 'Self-explanation khuyến khích người học giải thích mối liên hệ và lý do; bài tổng quan xếp kỹ thuật này ở mức hữu ích vừa phải và có giới hạn.'],
      ['Cách nào là bằng chứng tốt hơn cho thấy bạn nắm một chủ đề?', 'Giải thích hoặc áp dụng được khi không nhìn tài liệu', 'Nhận ra trang sách đã xem', 'Nhớ màu phần đã tô', 'Đọc lại nhanh hơn lần trước', 'a', 'Đánh giá năng lực', 'beginner', 'Tự truy hồi hoặc áp dụng không nhìn tài liệu kiểm tra khả năng sử dụng kiến thức trực tiếp hơn cảm giác quen thuộc khi đọc lại.']
    ]
  },
  {
    slug: 'ky-nang-doc-hieu',
    title: 'Kỹ năng đọc hiểu tài liệu',
    description: 'Khóa học miễn phí do StudyHub biên soạn về đọc có mục đích, quy trình SQ3R, ghi chú và tự kiểm tra. Học liệu dẫn tới tài liệu công khai của Cornell University Learning Strategies Center; khóa học không được Cornell chứng nhận.',
    modules: [
      {
        title: 'Đặt mục đích và khảo sát tài liệu',
        lessons: [
          ['Xác định mục đích đọc', 'Biết mình cần tìm, hiểu, thảo luận hay sử dụng thông tin vào việc gì.', `Trước khi đọc, xác định bài đọc phục vụ nhiệm vụ nào: chuẩn bị thảo luận, giải bài tập, ôn thi hay viết bài. Mục đích quyết định bạn cần ghi chú gì và cần đọc sâu đến đâu.\n\nCornell Learning Strategies Center gọi ba bước chuẩn bị là Purpose, Preview, Plan: xác định mục đích, xem trước cấu trúc và lập kế hoạch sử dụng thông tin. Hãy nhìn đề bài và yêu cầu môn học trước khi bắt đầu.`, 'beginner'],
          ['Xem trước cấu trúc', 'Dùng tiêu đề, mục lục, hình, bảng và phần tổng kết để nhận ra bản đồ của chương.', `Khảo sát (Survey) một chương bằng cách xem tiêu đề, đề mục, biểu đồ, bảng và phần tổng kết. Việc này giúp bạn nhận ra vài ý lớn trước khi đọc chi tiết. Xem trước không phải là đoán nội dung thay cho việc đọc; nó tạo khung để định vị bằng chứng khi đọc.\n\nGhi lại các đề mục dưới dạng dàn ý trống. Khi đọc, bổ sung câu trả lời và ví dụ vào đúng phần.`, 'beginner'],
          ['Đặt câu hỏi trước khi đọc từng mục', 'Chuyển đề mục thành câu hỏi để đọc nhằm tìm câu trả lời cụ thể.', `Chuyển tiêu đề hoặc đề mục thành câu hỏi. Ví dụ “Ôn tập phân bố” thành “Ôn tập phân bố khác học dồn ở điểm nào?”. Câu hỏi tạo mục đích cụ thể và giúp phân biệt luận điểm chính với ví dụ minh họa.\n\nNếu tài liệu đưa ra một kết luận, hãy hỏi: tác giả đang trả lời câu hỏi nào, dùng bằng chứng gì và điều kiện nào giới hạn kết luận đó?`, 'beginner']
        ]
      },
      {
        title: 'Đọc, nhắc lại và tổng hợp',
        lessons: [
          ['Đọc để tìm câu trả lời', 'Theo dõi luận điểm, bằng chứng và ví dụ thay vì lướt từng dòng một cách thụ động.', `Trong bước Read của SQ3R, đọc một phần để trả lời câu hỏi đã đặt. Tách ý chính khỏi chi tiết hỗ trợ; ghi lại bằng chứng hoặc ví dụ cụ thể. Nếu câu hỏi chưa được trả lời, ghi lại điều còn thiếu và tìm ở phần khác thay vì tự điền bằng suy đoán.\n\nKhi đọc tài liệu học thuật, phân biệt câu khẳng định của tác giả với dữ liệu, ví dụ hoặc nguồn họ viện dẫn. Một ví dụ đơn lẻ không tự động chứng minh kết luận áp dụng cho mọi trường hợp.`, 'intermediate'],
          ['Nhắc lại bằng lời của mình', 'Đóng tài liệu và giải thích câu trả lời; quay lại đúng phần nếu chưa giải thích được.', `Sau mỗi mục, tạm rời mắt khỏi trang và recite: nói hoặc viết câu trả lời bằng lời mình. Nếu bạn chỉ nhớ vài từ nhưng chưa thể giải thích mối liên hệ, hãy xem lại đoạn liên quan rồi thử lần nữa.\n\nKhi ghi chú, diễn đạt lại ý và ghi tên nguồn cùng số trang hoặc đề mục. Nếu dùng nguyên văn một câu, đánh dấu đó là trích dẫn và lưu vị trí để dẫn nguồn chính xác.`, 'beginner'],
          ['Ôn lại và nối các ý', 'Dùng ghi chú để kiểm tra trí nhớ và giải thích mối liên hệ giữa các phần.', `Review là nhìn lại bức tranh toàn chương: các ý chính liên kết ra sao, câu hỏi nào đã trả lời và phần nào cần đọc lại. Có thể che ghi chú rồi thử nhắc các ý lớn và ý phụ.\n\nNếu đọc nhiều nguồn, tạo bảng với cột “ý/khẳng định”, “nguồn và vị trí”, “bằng chứng”, “điểm giống hoặc khác”. Cách này giúp tránh trộn lời tác giả với nhận xét của bạn.`, 'intermediate']
        ]
      }
    ],
    materials: [
      { title: 'Cẩm nang đọc tài liệu chủ động', label: 'studyhub-active-reading.html', type: 'Link', description: 'Học liệu tiếng Việt do StudyHub biên soạn, có hướng dẫn 3P, SQ3R và phiếu tự kiểm tra.', url: '/materials/studyhub-active-reading.html' },
      { title: 'Cornell LSC: Reading Strategies', label: 'cornell-reading-strategies', type: 'Link', description: 'Hướng dẫn chính thức về mục đích, xem trước và hệ thống đọc.', url: 'https://lsc.cornell.edu/how-to-study/reading-strategies/' },
      { title: 'Cornell LSC: Textbook Reading Systems (PDF)', label: 'cornell-textbook-reading-systems.pdf', type: 'PDF', description: 'Tài liệu PDF gốc của Cornell Learning Strategies Center về SQ3R và các hệ thống đọc.', url: 'https://lsc.cornell.edu/wp-content/uploads/2015/10/Textbook-Reading-Systems.pdf' }
    ],
    questions: [
      ['Trước khi đọc chương để chuẩn bị thảo luận, việc nào nên làm đầu tiên?', 'Xem yêu cầu môn học và xác định mình cần chuẩn bị điều gì', 'Đọc mọi câu hai lần', 'Tô sáng tất cả thuật ngữ', 'Viết kết luận trước khi xem tài liệu', 'a', 'Purpose', 'beginner', 'Cornell LSC khuyến nghị bắt đầu bằng việc xác định mục đích của bài đọc và cách nội dung được dùng trong môn học.'],
      ['Trong bước Preview, người đọc nên làm gì?', 'Xem tiêu đề, đề mục, bảng/hình và cấu trúc tài liệu', 'Chỉ đọc câu đầu tiên rồi kết luận', 'Bỏ qua mục lục và phần tổng kết', 'Tra đáp án bài kiểm tra trước', 'a', 'Preview', 'beginner', 'Preview giúp nhận ra cấu trúc và chủ đề trước khi đọc chi tiết; nó không thay thế việc đọc. Nguồn: Cornell LSC, 3 P’s for Effective Reading.'],
      ['Theo 3P của Cornell LSC, Plan dùng để làm gì?', 'Quyết định sẽ sử dụng thông tin và ghi chú theo cách nào', 'Đoán điểm số cuối kỳ', 'Đọc lại toàn bộ tài liệu sau mỗi câu', 'Thay thế yêu cầu bài tập', 'a', 'Plan', 'beginner', 'Plan là quyết định sản phẩm cần có sau khi đọc, như dàn ý ôn thi, câu trích dẫn hoặc ghi chú thảo luận.'],
      ['Trong SQ3R, bước nào chuyển một đề mục thành câu hỏi?', 'Question', 'Survey', 'Read', 'Review', 'a', 'SQ3R', 'beginner', 'Trình tự SQ3R là Survey, Question, Read, Recite, Review; Question chuyển đề mục thành câu hỏi có mục đích.'],
      ['Sau khi đặt câu hỏi cho một đề mục, bước Read nên thực hiện thế nào?', 'Đọc phần đó để tìm câu trả lời cho câu hỏi', 'Đọc ngẫu nhiên các trang khác', 'Chép mọi câu mà không phân biệt ý', 'Đóng tài liệu và đoán', 'a', 'Read', 'beginner', 'Trong SQ3R, Read là đọc phần tương ứng để trả lời câu hỏi; Cornell mô tả đây là tìm kiếm chủ động chứ không lướt thụ động.'],
      ['Recite trong SQ3R có nghĩa là gì?', 'Nhìn khỏi tài liệu và nhắc lại câu trả lời bằng lời mình', 'Đọc to nguyên văn toàn chương', 'Đánh dấu mọi đoạn bằng màu', 'Chỉ xem mục lục', 'a', 'Recite', 'beginner', 'Cornell LSC hướng dẫn nhắc lại câu trả lời bằng lời mình sau khi đọc một mục; nếu chưa làm được thì xem lại đoạn liên quan.'],
      ['Nếu không thể nhắc lại câu trả lời sau khi đọc một mục, nên làm gì?', 'Xem lại phần liên quan rồi thử giải thích lại', 'Giả sử mình đã hiểu vì đã đọc xong', 'Chuyển sang nguồn khác mà không ghi câu hỏi', 'Xóa câu hỏi đã đặt', 'a', 'Tự kiểm tra', 'beginner', 'SQ3R dùng Recite để kiểm tra khả năng hiểu; chưa trả lời được là tín hiệu quay lại đúng phần cần làm rõ.'],
      ['Review khác với việc chỉ đọc lại nhanh ở điểm nào?', 'Kiểm tra trí nhớ và mối liên hệ giữa các ý chính', 'Chỉ nhìn màu sắc của trang', 'Bỏ qua ghi chú', 'Chép lại từng câu', 'a', 'Review', 'intermediate', 'Cornell mô tả Review là nhìn tổng thể ghi chú, quan hệ giữa các điểm và kiểm tra khả năng nhớ các ý phụ.'],
      ['Khi ghi một ý quan trọng để dùng trong bài viết, thông tin nào giúp truy lại nguồn?', 'Tên tài liệu và số trang hoặc đề mục', 'Màu bút đã dùng', 'Thời gian đọc', 'Tên thư mục trên máy', 'a', 'Ghi chú và nguồn', 'beginner', 'Ghi vị trí nguồn giúp kiểm tra lại ngữ cảnh và dẫn chứng chính xác; StudyHub thêm bước này vào hướng dẫn ghi chú.'],
      ['Cách nào giúp tránh nhầm ý tác giả với nhận xét của người đọc?', 'Đánh dấu riêng lời diễn giải của mình và ghi nguồn cho ý của tác giả', 'Xóa tên nguồn khỏi ghi chú', 'Chép nguyên đoạn mà không đặt ngoặc', 'Gộp mọi ý thành một đoạn không ghi chú', 'a', 'Tổng hợp nguồn', 'intermediate', 'Tách ghi chú theo nguồn và theo nhận xét của mình giúp truy xuất bằng chứng và không gán nhầm quan điểm. Hướng dẫn Cornell nhấn mạnh đọc có mục đích và ghi chú theo nhiệm vụ.']
    ]
  }
];

function upsertLesson(db, moduleId, position, lesson) {
  const existing = db.prepare('SELECT id FROM lessons WHERE module_id=? AND position=?').get(moduleId, position);
  if (existing) {
    db.prepare(`UPDATE lessons SET title=?,summary=?,content=?,is_demo=0,is_preview=?,video_url=NULL WHERE id=?`)
      .run(lesson[0], lesson[1], lesson[2], position === 1 ? 1 : 0, existing.id);
    return existing.id;
  }
  return Number(db.prepare(`INSERT INTO lessons (module_id,title,summary,content,position,is_demo,is_preview)
    VALUES (?,?,?,?,?,0,?)`).run(moduleId, lesson[0], lesson[1], lesson[2], position, position === 1 ? 1 : 0).lastInsertRowid);
}

function upsertMaterial(db, courseId, lessonId, item, existingId = null) {
  if (existingId) {
    db.prepare(`UPDATE course_materials SET lesson_id=?,title=?,file_label=?,content_type=?,description=?,is_demo=0,resource_url=? WHERE id=? AND course_id=?`)
      .run(lessonId, item.title, item.label, item.type, item.description, item.url, existingId, courseId);
    return;
  }
  const found = db.prepare('SELECT id FROM course_materials WHERE course_id=? AND file_label=?').get(courseId, item.label);
  if (found) {
    db.prepare(`UPDATE course_materials SET lesson_id=?,title=?,content_type=?,description=?,is_demo=0,resource_url=? WHERE id=?`)
      .run(lessonId, item.title, item.type, item.description, item.url, found.id);
  } else {
    db.prepare(`INSERT INTO course_materials (course_id,lesson_id,title,file_label,content_type,description,is_demo,resource_url)
      VALUES (?,?,?,?,?,?,0,?)`).run(courseId, lessonId, item.title, item.label, item.type, item.description, item.url);
  }
}

function upsertQuestion(db, courseId, question) {
  const [prompt, a, b, c, d, correct, topic, difficulty, explanation] = question;
  if (db.prepare('SELECT 1 FROM course_assessment_questions WHERE course_id=? AND prompt=?').get(courseId, prompt)) return;
  const choices = [a, b, c, d];
  const correctIndex = ['a', 'b', 'c', 'd'].indexOf(correct);
  const correctChoice = choices[correctIndex];
  const rotation = db.prepare('SELECT COUNT(*) AS count FROM course_assessment_questions WHERE course_id=?').get(courseId).count % choices.length;
  const orderedChoices = choices.slice(rotation).concat(choices.slice(0, rotation));
  const correctOption = ['a', 'b', 'c', 'd'][orderedChoices.indexOf(correctChoice)];
  db.prepare(`INSERT INTO course_assessment_questions
    (course_id,prompt,options_json,correct_option,explanation,topic,difficulty,is_published)
    VALUES (?,?,?,?,?,?,?,1)`)
    .run(courseId, prompt, JSON.stringify(Object.fromEntries(['a', 'b', 'c', 'd'].map((key, index) => [key, orderedChoices[index]]))), correctOption, explanation, topic, difficulty);
}

module.exports = {
  version: '003',
  name: 'real_study_course_content',
  run(db) {
    const apply = db.transaction(() => {
      for (const courseData of COURSES) {
        const course = db.prepare('SELECT id FROM courses WHERE slug=?').get(courseData.slug);
        if (!course) continue;
        const courseId = course.id;
        db.prepare(`UPDATE courses SET title=?,description=?,is_demo=0,is_published=1,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
          .run(courseData.title, courseData.description, courseId);

        const firstLessonByModule = [];
        for (let moduleIndex = 0; moduleIndex < courseData.modules.length; moduleIndex += 1) {
          const moduleData = courseData.modules[moduleIndex];
          const modulePosition = moduleIndex + 1;
          let module = db.prepare('SELECT id FROM course_modules WHERE course_id=? AND position=?').get(courseId, modulePosition);
          if (module) {
            db.prepare('UPDATE course_modules SET title=? WHERE id=?').run(moduleData.title, module.id);
          } else {
            const moduleId = Number(db.prepare('INSERT INTO course_modules (course_id,title,position) VALUES (?,?,?)')
              .run(courseId, moduleData.title, modulePosition).lastInsertRowid);
            module = { id: moduleId };
          }
          for (let lessonIndex = 0; lessonIndex < moduleData.lessons.length; lessonIndex += 1) {
            const lessonId = upsertLesson(db, module.id, lessonIndex + 1, moduleData.lessons[lessonIndex]);
            if (lessonIndex === 0) firstLessonByModule[modulePosition - 1] = lessonId;
          }
        }

        const oldMaterialIds = db.prepare('SELECT id FROM course_materials WHERE course_id=? ORDER BY id').all(courseId);
        for (let i = 0; i < courseData.materials.length; i += 1) {
          upsertMaterial(db, courseId, firstLessonByModule[0], courseData.materials[i], oldMaterialIds[i]?.id || null);
        }
        for (const question of courseData.questions) upsertQuestion(db, courseId, question);
      }
    });
    apply();
  }
};
