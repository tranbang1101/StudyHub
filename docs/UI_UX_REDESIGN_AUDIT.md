# StudyHub — UI/UX Audit, Design Strategy & Redesign Roadmap

**Ngày rà soát:** 15/12/2026
**Phạm vi:** Audit/chiến lược đã hoàn thành; đợt triển khai visual refresh đầu tiên đã phủ 7 trang Public Website và các view Learner, Lecturer, Admin hiện có. Đây là lớp làm mới giao diện bước đầu, chưa phải hoàn thiện kiểm tra accessibility và polish toàn sản phẩm.

## 1. Tóm tắt

StudyHub đã có một nền thiết kế và các luồng Website/Portal thực chất; đây không phải dự án bắt đầu từ trang trắng. Vấn đề chính là diện mạo hiện tại dựa nhiều vào nền sáng, card và mockup CSS, trong khi chưa có thư viện ảnh khóa học/giảng viên đủ phong phú để tạo nhận diện và xây dựng lòng tin ngay từ lần truy cập đầu tiên.

Hướng được chọn cùng người dùng là **EdTech sản phẩm rực rỡ, bố cục module và minh họa hình học**, kết hợp ảnh giáo dục được cấp phép, tuyển chọn thống nhất. Màu sắc cần được kiểm soát để phục vụ phụ huynh, người học trưởng thành, giảng viên và quản trị viên; tránh ngôn ngữ thị giác quá trẻ con hoặc neon.

Khuyến nghị thiết kế mẫu đầu tiên: **Home, Course Discovery, Course Detail và Learner Dashboard**. Bốn trang này thể hiện nhận diện, hành trình chọn khóa học, thông tin ra quyết định và trải nghiệm học thực tế.

## 2. Cách rà soát và UI/UX Pro Max

### Cài đặt và áp dụng skill

- Đã cài UI/UX Pro Max cho Codex vào `.agents/skills/ui-ux-pro-max` bằng CLI chính thức `ui-ux-pro-max-cli` (`uipro init --ai codex`). Đã xác minh `SKILL.md` và script Python; script tìm kiếm cục bộ đã chạy thành công.
- Đã đọc quy trình trong `SKILL.md`, dùng các tìm kiếm design-system/style/color/typography/UX và đối chiếu kết quả với sản phẩm cùng code hiện tại. Từ khóa gồm LMS/education, palette teal/amber, phong cách hình học, font phù hợp tiếng Việt, thao tác bàn phím và chạm.
- Skill gợi ý một palette LMS teal/amber, phong cách chức năng Flat Design và hệ chữ thân thiện tiếng Việt Be Vietnam Pro/Noto Sans. Các gợi ý trẻ em như Baloo 2/Comic Neue và bảng màu neon/Memphis không được chọn vì không phù hợp toàn bộ nhóm tuổi và mục tiêu chuyên nghiệp của StudyHub.
- Bản cài CLI có dữ liệu và script tra cứu nhưng thiếu thư mục `references/` được hướng dẫn upstream nhắc đến. Đã đọc Quick Reference chính thức trực tuyến và áp dụng các điểm ưu tiên: tương phản, focus/keyboard, alt text, không dùng màu làm tín hiệu duy nhất, touch targets, phản hồi thao tác, responsive và reduced motion. [Skill chính thức](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/.claude/skills/ui-ux-pro-max/SKILL.md) · [Quick Reference](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/src/ui-ux-pro-max/templates/base/quick-reference.md) · [Hướng dẫn cài Codex](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/README.vi.md).

### Nguồn rà soát

Đã đối chiếu cấu trúc view, route/controller/service, schema và seed, design tokens, stylesheet/JavaScript, test và tài liệu UI/UX. Đã mở site local và kiểm tra bằng Playwright các trang Home, Course Discovery, Course Detail ở 1440×900 và 390×844; cả sáu lượt trả 200, không ghi nhận Console/page errors và `scrollWidth` bằng chiều rộng viewport. Course Detail còn được mở trong context mới ở 1440×900, 1024×768, 768×1024 và 390×844; header hiển thị và không tràn ngang ở cả bốn kích thước. Các trang Portal chỉ được audit qua source vì không dùng tài khoản thực để đăng nhập. Đây là kiểm tra định hướng audit bằng screenshots, chưa phải kiểm thử hồi quy đầy đủ.

Git trước khi bắt đầu ở `feature/phase-8-hardening`, commit `8734b12`, không có thay đổi tracked. Sau công việc chỉ có skill đã cài trong `.agents/` là untracked; không có file giao diện hay logic sản phẩm bị sửa.

## 3. Kiến trúc và giao diện hiện tại

### Nền tảng đã có

- Công nghệ hiện tại là Express/EJS, CSS, JavaScript thuần và SQLite; giữ nguyên là phù hợp.
- Design foundation đã có tokens, Be Vietnam Pro/Inter tự lưu trữ, thang spacing 4px, component dùng chung, Lucide, focus state, skip link, `prefers-reduced-motion`, modal/drawer/toast, accordion, responsive layout và trang `/design-system`.
- Website có Home, About, Course Discovery/Detail, Lecturer Directory/Profile và StudyHub AI. Header/Footer công khai có điều hướng sang Portal.
- Portal có khu vực Learner, Lecturer, Admin và AI Workspace, cùng tài khoản/đăng nhập. Các nghiệp vụ được tách route; cần giữ nguyên đường đi và kiểm soát quyền khi thay UI.
- Course Discovery dùng tìm kiếm, lọc, sắp xếp và phân trang phía server. Course Detail hiển thị nội dung chương/bài, preview có quyền, học liệu công khai, giảng viên và CTA mở Portal.
- Nội dung khóa học có dữ liệu thật và một số nguồn tham khảo được ghi rõ; seed có ghi chú xuất xứ. Không hiển thị review/rating khi không có dữ liệu thực.

### Ma trận hiện trạng

| Khu vực | Trạng thái hiện tại | Vấn đề ưu tiên redesign |
|---|---|---|
| WEB-01 Home | Có 13 section, CTA, giới thiệu hệ sinh thái, khóa học, AI, thư viện, nhóm học, giá/FAQ. Hero và nhiều preview được vẽ bằng CSS. | Screenshot desktop cho thấy headline tự xuống bốn dòng và chiếm nhiều diện tích; màu/khối chủ yếu nhạt xanh. Mobile sắp xếp dọc, không tràn ngang. Thiếu ảnh có chủ đích và lối vào rõ cho phụ huynh. Mock data cần giữ nhãn mẫu, không tạo social proof. |
| WEB-02 About | Có câu chuyện, hệ sinh thái, nguyên tắc và roadmap dự án. | Cần storytelling giàu hình ảnh hơn; phân biệt mốc dự án với cột mốc vận hành/thành tích thật. |
| WEB-03 Course Discovery | Search/filter/sort/grid-list/pagination và empty/error state ở backend/view. | Screenshot desktop xác nhận sidebar và grid hai cột; ảnh cover hiện là biểu tượng sách lặp lại, không phải ảnh khóa học. Mobile chuyển thành card ngang và không tràn nhưng search/filter/sort bị nén. Schema khóa học chưa có nhóm tuổi/đối tượng/learning outcomes có cấu trúc. |
| WEB-04 Course Detail | Có mô tả, trình độ, số bài học, curriculum, preview, nguồn học liệu, giảng viên, empty reviews và CTA Portal. | Ảnh cover placeholder tạo khoảng trống thị giác; trang còn thiên về văn bản. Thiếu dữ liệu mục tiêu đầu ra, độ phù hợp theo tuổi/đối tượng và phương pháp học ở dạng rõ ràng. Tạo niềm tin qua nguồn học liệu và hồ sơ thật, không phải rating giả. |
| WEB-05 Lecturer Directory | Có tìm kiếm/lọc/sort, chế độ danh sách và CTA giảng viên. | Cần làm nổi bật chuyên môn, nội dung công khai và đường đến khóa học; không thêm chỉ số nổi bật/học viên nếu database không có. |
| WEB-06 Lecturer Profile | Có bio, kỹ năng/chuyên môn, kinh nghiệm, khóa học công khai, review state, follow/share và giảng viên liên quan. | Cần phân cấp hồ sơ và nội dung giảng viên tốt hơn; empty reviews là trạng thái đúng nếu chưa có dữ liệu. |
| WEB-07 StudyHub AI | Có trang giới thiệu riêng và minh họa trải nghiệm AI. | Giao diện mô phỏng phải phân biệt với tính năng đang cấu hình/chạy; tránh badge hoặc lời hứa khiến người xem hiểu nhầm AI luôn sẵn sàng. |
| Auth & Navigation | Login/Register/Profile, header công khai, Portal link và cơ chế chuyển phiên giữa hai surface. | Đồng nhất ngôn ngữ và CTA; giữ redirect an toàn và ngữ cảnh sau đăng nhập. Không biến đăng nhập thành chuyển hướng sang Profile ngoài ý muốn. |
| Learner Portal | Dashboard có số liệu tài khoản thật, khóa học/tiến độ; nội dung minh họa được gắn nhãn. Có courses, lesson, assessment, library, groups, notifications. | Mật độ thông tin còn cơ bản; cần ưu tiên tiếp tục học, tiến độ và trạng thái. Phụ huynh chưa có tài khoản/quan hệ người giám hộ để xem tiến độ của con. |
| Lecturer Portal | Có dashboard, danh sách/tạo khóa học, nội dung chương/bài, tài liệu, câu hỏi/assessment và notifications. | Một số nhãn còn tiếng Anh; cần làm việc quản lý nội dung nhanh, rõ trạng thái xuất bản và quyền sở hữu. |
| Admin Portal | Có dashboard, người dùng, khóa học, cài đặt, audit, duyệt yêu cầu giảng viên và mời giảng viên. | Một số tiêu đề/nhãn tiếng Anh; ưu tiên bảng, lọc và quyết định xử lý, giảm trang trí và tăng khả năng quét thông tin. |
| Shared Design System | Có token/component library và trang kiểm chứng. `head.ejs` tải CSS Public, Portal và Auth trên cùng trang. | Ba trang công khai chụp trong audit không có phần tử `<img>` (visual hiện tại dựa vào CSS/icon); cần phân lớp component theo Website/Portal và kiểm soát CSS tải chung/chồng lấp; tránh đắp override trên stylesheet cũ. |

### Rủi ro sản phẩm cần giải quyết trong thiết kế

1. **Hành trình phụ huynh chưa được sản phẩm hỗ trợ trọn vẹn.** Public Website có thể giúp phụ huynh tìm hiểu khóa học, nhưng Portal hiện dựa trên tài khoản Learner; chưa thấy vai trò/liên kết người giám hộ để theo dõi tài khoản trẻ. Không quảng bá tính năng theo dõi tiến độ của con như hiện đã có.
2. **Dữ liệu khóa học chưa đủ cho lựa chọn theo độ tuổi và kết quả.** Schema có title/description/level/category và cấu trúc bài học; chưa thấy trường có cấu trúc cho nhóm tuổi, đối tượng, outcomes hoặc phương pháp. Chỉ trình bày các trường có thật; bổ sung dữ liệu cần được duyệt thành công việc riêng trước khi thêm filter.
3. **Thiếu ảnh thực tế.** `public/assets/images/` hiện gần như trống; cover/hero dùng placeholder hoặc hình CSS. Không thay bằng ảnh ngẫu nhiên. Chọn tài sản có license rõ, ghi nhận nguồn/license và dùng hướng crop/ánh sáng thống nhất.
4. **Trust không đồng nghĩa với social proof.** Không có dữ liệu review thì không hiển thị sao, lời chứng thực, lượt học hoặc biểu đồ giả. Xây niềm tin bằng nguồn học liệu, mục tiêu khóa học có căn cứ, hồ sơ giảng viên công khai và giải thích quy trình đánh giá.
5. **Ranh giới Website/Portal.** Một số Portal view tái sử dụng footer Website; redesign cần tạo cảm nhận rõ đây là không gian làm việc/học tập, nhưng dùng chung thương hiệu và tài khoản.

## 4. Đối tượng và hành trình

### Persona ưu tiên

- **Phụ huynh/người giám hộ:** muốn biết khóa học phù hợp với nhu cầu và độ tuổi của trẻ hay không, trẻ sẽ học nội dung gì, nguồn tài liệu và giảng viên là ai, cần làm gì tiếp theo. Cần thông tin ngắn gọn, có thể so sánh, không cần đọc lời quảng bá dài. Thiết kế thân thiện với phụ huynh nhưng không mặc định người ra quyết định là mẹ.
- **Người học:** học sinh, sinh viên hoặc người trưởng thành tự học; cần kiểm tra trình độ, chọn khóa, tiếp tục đúng bài và hiểu tiến độ của chính mình.
- **Giảng viên:** cần tạo/sắp xếp khóa học và nội dung, biết trạng thái xuất bản, quyền truy cập và nhận phản hồi rõ.
- **Quản trị viên:** cần lọc dữ liệu, xử lý yêu cầu và thay đổi có thể kiểm tra/audit; tính rõ ràng quan trọng hơn yếu tố quảng bá.

### Hành trình mục tiêu

1. **Người tìm khóa cho trẻ:** Website → chọn mục tiêu/người học → Discovery → Detail (đối tượng, kết quả, nội dung, giảng viên, nguồn) → Portal assessment/tư vấn → người học hoặc phụ huynh chủ động chọn bước tiếp theo. Việc xem tiến độ của trẻ chỉ đưa vào trải nghiệm sau khi có cơ chế tài khoản người giám hộ thật.
2. **Người học tự thân:** Website → Discovery/Detail → Portal → assessment/tư vấn nếu người học chọn → đăng ký → Dashboard → tiếp tục học/AI.
3. **Giảng viên:** Directory/Profile công khai → tìm hiểu cơ hội → gửi yêu cầu hoặc nhận lời mời → Lecturer Portal. Không trộn nút quản lý giảng dạy vào hồ sơ công khai.

## 5. Hai hướng thiết kế và đề xuất

### Phương án A — Product-led EdTech rực rỡ, hình học *(đã chọn)*

- Bố cục module, hero lớn, vùng màu có chủ đích, hình học/illustration làm nhận diện; ảnh khóa học và con người có chọn lọc tạo cảm giác thật.
- Dùng layout khác theo nhiệm vụ: landing page kể giá trị, discovery tối ưu lọc, course detail phục vụ quyết định, portal tối ưu việc học/quản lý.
- **Ưu điểm:** năng lượng và dấu ấn thương hiệu rõ; có thể truyền chung qua Website và dashboard mà không làm chúng giống nhau.
- **Rủi ro:** dùng neon, Memphis, gradient hoặc card dày đặc sẽ tạo cảm giác trẻ em/giải trí và giảm độ tin cậy. Dùng hình học như nhịp thị giác, không như trang trí liên tục.

### Phương án B — Editorial Education, ảnh người thật và kể chuyện

- Lưới biên tập, tiêu đề lớn, nhịp nội dung dài/ngắn, ảnh lớp học/giảng viên/phụ huynh, chú thích nguồn và câu chuyện có xác thực.
- **Ưu điểm:** tự nhiên để giải thích phương pháp, chuyên môn và tạo lòng tin với phụ huynh; khóa học/giảng viên có bối cảnh người thật.
- **Rủi ro:** nếu áp dụng vào Portal sẽ làm tác vụ nặng và dashboard dài; phụ thuộc nhiều vào ảnh có quyền dùng và nội dung kể chuyện đã được xác nhận.

### Hướng kết hợp được khuyến nghị

Triển khai A làm ngôn ngữ thương hiệu, mượn ảnh và chú thích nguồn từ B ở Website. Giữ Portal chức năng, bớt họa tiết, dùng màu cho trạng thái và tiến độ. Giữ Blue hiện tại làm neo thương hiệu; thêm teal cho tiến bộ/học tập, amber cho điểm nhấn, indigo dành cho AI. Không dùng đủ màu ở mọi trang.

### Bảng màu và typography sơ bộ

| Vai trò | Màu đề xuất | Quy tắc |
|---|---|---|
| Primary/CTA | Blue `#336BCC` | Giữ màu thương hiệu, CTA chính; chữ trắng có contrast đã tính 5.10:1. |
| AI/đổi mới | Indigo `#6558D3` | Dành cho AI và điểm nhấn thứ cấp, không thay màu success. |
| Learning/progress | Teal đậm `#0F766E` | Tiến độ, hành động học; chữ trắng có contrast 5.47:1. |
| Accent | Amber đậm `#B45309` | Dùng tiết chế cho nhãn/điểm gọi; chữ trắng có contrast 5.02:1. Tránh dùng amber sáng với chữ trắng. |
| Canvas/surface | `#F5F7FB`, trắng | Giữ độ sáng và dễ đọc; có thể bổ sung vùng nền nhạt ấm để tạo nhịp trên Website. |
| Text/status | Navy `#172B4D`, gray và semantic hiện có | Duy trì tokens semantic; không dựa riêng màu để phân biệt trạng thái. |

Đây là palette sơ bộ, cần đo contrast lại trên mọi tổ hợp text/state trước khi phát hành. Giữ font cục bộ **Be Vietnam Pro** cho tiêu đề và **Inter** cho body/UI trong bản đầu để tránh thêm tải font ngoài; skill có gợi ý Be Vietnam Pro/Noto Sans nhưng không có lợi ích đủ lớn để thay font hiện được lưu cục bộ. Không chọn font comic cho nhóm đa lứa tuổi.

### Hình ảnh

- Ảnh giáo dục được cấp phép, có provenance/license; lựa chọn cùng tông ánh sáng, crop và màu; ưu tiên giảng viên, người học và bối cảnh phù hợp nội dung.
- Course cover phản ánh chủ đề thật, không lấy ảnh “học sinh vui vẻ” chung chung để giả vờ là ảnh khóa học.
- Hình học/illustration dùng để phân biệt hệ sinh thái/AI và tạo nhịp; có alt phù hợp hoặc `aria-hidden` nếu trang trí.
- Ảnh dưới màn hình đầu tải lazy, giữ tỉ lệ khung để tránh layout shift; có phương án dự phòng bằng cover thương hiệu khi chưa có ảnh hợp lệ.

## 6. Kế hoạch Design System

1. **Brand & surface rules:** xác định cách phân biệt Website/Portal nhưng nhận diện vẫn là StudyHub; token cho primary/secondary/accent, semantic state, canvas/surface/text, gradient và khi nào không dùng gradient.
2. **Type/layout:** giữ BVP/Inter, xác định scale tối ưu cho hero/section/card/table; container, spacing, grids và breakpoint nhất quán; hỗ trợ nội dung dài tiếng Việt.
3. **Component family:** header/navigation Website; app shell/navigation Portal; CTA; course/lecturer cards theo ngữ cảnh (không ép cùng một card); filter/search; badges; progress; table; form; modal/drawer; toast; skeleton/empty/error/success; image/thumbnail.
4. **Interaction/accessibility:** focus rõ và không bị sticky UI che; keyboard; touch controls; labels/alt; screen reader order; modal focus; reduced motion; trạng thái disabled/loading/error và đường hồi phục.
5. **CSS architecture:** duy trì CSS thuần; tách nạp stylesheet theo surface/page để tránh tất cả public/auth/portal styles cùng tải; thống nhất tokens, loại bỏ selector override sau khi có snapshot/test hồi quy.
6. **Content/asset rules:** chỉ render trường có dữ liệu; schema thiếu thì không giả lập filter; ghi license và nguồn assets; minh họa UI luôn phân biệt với trạng thái trực tiếp.

## 7. Roadmap redesign

| Giai đoạn | Mục tiêu và thay đổi | Giữ lại / component | Ưu tiên, tiêu chí nghiệm thu và rủi ro |
|---|---|---|---|
| 0. Nền tảng & prototype | Chốt token, layer Website/Portal, hình học/ảnh, style guide; dựng prototype 4 trang đầu. | Giữ EJS/CSS/JS, routes, dữ liệu và header/footer phù hợp; xây component foundations. | **P0.** Duyệt được một ngôn ngữ trực quan dùng được cho marketing và dashboard; xác minh mọi claim theo dữ liệu. Rủi ro: đổi token diện rộng gây regression. |
| 1. Home | Thông điệp giá trị rõ; entry point riêng cho phụ huynh/người học/giảng viên; hero visual, lộ trình, course/instructor content và trust có nguồn. | Tận dụng 13 section hiện có, CTA, FAQ, pricing caveat, icons. | **P1.** Người mới nhận ra bước tiếp theo; không có testimonial/stats giả; CTA tới đúng Website/Portal. Rủi ro: quá nhiều thông điệp làm loãng CTA. |
| 2. Discovery + Course Detail | Hỗ trợ so sánh nhanh: chủ đề, level, lesson, tài liệu/nguồn, instructor và target/outcomes chỉ khi dữ liệu thật có. Nâng course imagery và Portal handoff. | Giữ backend search/filter/sort/pagination, URL state, permission, empty/error, curriculum và preview. | **P1.** Query URL/Back/Forward, filter và quyền preview vẫn đúng; course thiếu cover có placeholder thương hiệu; không rating giả. Rủi ro: age/outcome muốn hiển thị nhưng schema chưa có. |
| 3. Lecturer Directory + Profile | Tạo hệ thống khám phá người dạy và chứng cứ năng lực từ public data; phân cấp khóa học và experience. | Giữ query backend, public profile opt-in, follow/share, course cards, empty review. | **P2.** Chỉ public fields và course Published/Public; không số liệu Featured/rating giả. Rủi ro: ảnh avatar/biography không đồng nhất hoặc chưa đủ. |
| 4. About + AI Intro | Tăng visual storytelling về sứ mệnh đã xác thực; AI có nhận diện indigo và thể hiện rõ demo/config state. | Giữ FAQ/principles, an toàn AI, links đến workspace. | **P2.** Không biến roadmap thành thành tích; AI không tuyên bố sẵn sàng nếu config chưa hoạt động. |
| 5. Learner Portal | Thiết kế dashboard/học tập tập trung: continue learning, khóa đang học, progress, assessment/results, AI và library. | Giữ dữ liệu thật, quyền từng tài liệu, route và dashboard empty state; shared auth. | **P2.** Không hiển thị số liệu giả, không đổi trạng thái ghi nhận tiến độ; Portal khác trải nghiệm Website. Rủi ro: parent progress cần guardian relationship chưa có. |
| 6. Lecturer Portal | Làm rõ trạng thái khóa học/chương/bài/tài liệu/câu hỏi, giúp giảng viên quản lý nội dung hiệu quả. | Giữ backend ownership/authorization, lesson/material/test flows. | **P2.** Giảng viên chỉ thấy dữ liệu có quyền; nhãn tiếng Việt nhất quán; form có validation/error preservation. |
| 7. Admin Portal | Tối ưu bảng, trạng thái, audit, lọc và thao tác phê duyệt; giữ diện mạo công cụ quản trị. | Giữ backend permission, audit log, confirmation, transactional decisions. | **P2.** Thao tác admin vẫn được bảo vệ ở backend; thao tác nguy hiểm có xác nhận; responsive không cắt thông tin trọng yếu. |
| 8. Final responsive/accessibility/regression | Hoàn tất tablet/mobile, assets, loading/empty/error, visual regression, keyboard/screen reader và CSS cleanup. | Giữ API, route, DB, logic. | **P0 trước phát hành.** Kiểm tra 1440×900, 1024×768, 768×1024, 390×844; bổ sung viewport 1024 hiện chưa có project Playwright; WCAG 2.2 AA mục tiêu. Rủi ro: chỉ kiểm tra desktop hoặc một trạng thái dữ liệu. |

### Khu vực source dự kiến bị ảnh hưởng

- **Public:** `src/views/public/*.ejs`, partials `header-public.ejs`, `footer-public.ejs`, `course-card.ejs`; CSS `public.css`, `public-pages-04-06.css`, `components.css`, `tokens.css`, `fonts.css`; ảnh mới trong `public/assets/images/`.
- **Portal/auth/admin:** views trong `src/views/learner/`, `lecturer/`, `admin/`, `ai/`, header partials; CSS `portal.css`, `auth.css`, `admin-upgrade-requests.css`.
- **Tương tác/QA:** `public/assets/js/ui.js`, `course-discovery.js`, `lecturer-directory.js`, `lecturer-profile.js`, `ai-workspace.js`; `playwright.config.js`, `tests/e2e/` và `docs/UI_UX_DESIGN.md`.

Đây là vùng dự kiến, không phải lệnh sửa đồng loạt. Trước mỗi nhóm redesign phải rà file hiện tại và chỉ sửa component/route liên quan.

## 8. Tiêu chí kiểm thử và nghiệm thu khi triển khai

- Chạy lại các luồng Website → Portal, login redirect, search/filter/query state, course preview, lecturer profile, enrollment/assessment, AI unavailable/available và role-based Portal.
- E2E viewport Desktop 1440×900, Tablet ngang 1024×768, Tablet dọc 768×1024, Mobile 390×844. Thêm 1024×768 vào Playwright project ở giai đoạn triển khai.
- Kiểm tra horizontal overflow, zoom/text scaling, keyboard-only, focus visibility/not-obscured, alt/labels, tương phản 4.5:1 (3:1 chữ lớn), touch targets, reduced motion, form errors/loading/empty/error/retry.
- So sánh screenshots trước/sau ở các trang mẫu và kiểm tra Console/Network; không đánh dấu hoàn thành theo code review tĩnh.
- Regression xác nhận routes, query strings, database behavior, permission và dữ liệu seed không bị đổi bởi phần trình bày.

## 9. Rủi ro cần tránh

- Chọn ảnh trẻ em/giảng viên thiếu license, ngữ cảnh hoặc consent; dùng ảnh minh họa như bằng chứng thật.
- Thêm age filter/outcomes/reviews chỉ để giao diện phong phú dù database không có dữ liệu.
- Dùng neon, quá nhiều accent, gradient liên tục hoặc chuyển động làm giảm khả năng đọc.
- Dùng typography quá trẻ con cho nhóm người lớn; tải font ngoài dù đã có font local.
- Đồng nhất mọi trang thành một lưới card; ép giao diện marketing vào Portal học tập.
- Tải mọi stylesheet trên tất cả route và bồi thêm CSS override thay vì có phân lớp.
- Thiết kế theo desktop rồi thu nhỏ; che focus bằng sticky CTA/drawer; bỏ trạng thái lỗi/empty/không cấu hình.
- Thay đổi route, session/auth, quyền, dữ liệu khóa học hoặc Portal handoff để khớp giao diện.

### Tham khảo sản phẩm và hướng dẫn

- [Coursera course catalog](https://www.coursera.org/browse) cho thấy cách hỗ trợ so sánh bằng bộ lọc chủ đề, giảng viên, kỹ năng, loại khóa và trình độ, cùng mô tả, hồ sơ người dạy và review. StudyHub chỉ nên dùng các tiêu chí hiện có dữ liệu thật.
- [Khan Academy for Parents](https://support.khanacademy.org/hc/en-us/articles/360040168512-Khan-Academy-for-Parents-Quick-Start-Guide) mô tả Parent Dashboard, liên kết tài khoản trẻ và xem hoạt động/tiến độ. Đây là ví dụ về một năng lực sản phẩm cần quan hệ phụ huynh–người học thực sự; StudyHub hiện chưa có cơ chế tương đương.
- [Outschool class listing guidance](https://support.outschool.com/en/articles/19209-class-policies-listing-requirements) nhấn mạnh thông tin độ tuổi phù hợp và hướng dẫn phụ huynh khi nội dung cần lưu ý. Với StudyHub, age-fit chỉ nên xuất hiện sau khi có metadata và quy trình nội dung phù hợp.
- [UI/UX Pro Max Skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) được dùng để tra cứu style, LMS palette, typography và UX; lựa chọn cuối cùng được đối chiếu lại với nhận diện, stack và nhóm tuổi của StudyHub.

## 10. Prototype triển khai đầu tiên

Hướng đã chọn là **Product-led EdTech rực rỡ, hình học, kết hợp ảnh giáo dục có license**, giữ xanh StudyHub làm neo; Website ưu tiên hành trình chọn khóa cho gia đình và người học, Portal ưu tiên tác vụ học/quản lý. Prototype đầu tiên làm mới bốn trang: Home, Course Discovery, Course Detail và Learner Dashboard; thêm các accent teal/amber/coral vào tokens; thêm một ảnh Unsplash được ghi nguồn và dùng như minh họa. Home lấy ba khóa học Published/Public mới nhất qua service backend hiện có. Không thay đổi schema hay nghiệp vụ.

Các điểm triển khai:

- CSS prototype được scope theo body class và chỉ được nạp cùng stylesheet hiện có; routes, query state, permission, enrollment/assessment và dữ liệu trang được giữ nguyên.
- Ảnh/cover khóa học chưa có asset riêng được thể hiện rõ là minh họa nhận diện; mock AI trên Home được gắn nhãn minh họa, tránh ngụ ý AI đang trả lời trực tiếp.
- Hướng dành cho phụ huynh chỉ hỗ trợ khám phá thông tin công khai; chưa tuyên bố có tài khoản giám hộ hoặc theo dõi tiến độ trẻ.
- Playwright có thêm viewport laptop 1024×768 và smoke checks cho các bề mặt đã làm. Full regression sau drawer focus management: Vitest 66/66; Playwright 141 passed, 3 skipped, không có test fail. Kiểm tra accessibility/responsive tập trung pass 18/18 trên bốn project; gồm accessible names/alt ở Website, labels/overflow Portal, skip-link, reduced motion và keyboard focus trap/return trên drawer. Modal được xác minh riêng sau cập nhật với 1/1 test mobile. Ba case skipped là trạng thái AI chưa cấu hình trong test E2E có mock provider. Chi tiết tại `docs/TESTING.md`.

Điểm kiến trúc cần coi là phụ thuộc roadmap, không giải quyết bằng trình bày: **nếu StudyHub muốn phụ huynh theo dõi tiến độ học của con, cần cơ chế quan hệ người giám hộ thực sự trong sản phẩm**. Thiết kế hiện tại chỉ làm rõ discovery cho phụ huynh và không hứa tính năng theo dõi chưa tồn tại.

Các trang Public Website và lớp visual cho các view Learner, Lecturer, Admin hiện có đã được làm mới. Đã bổ sung các kiểm tra accessibility tự động cơ bản và sửa quản lý focus của drawer/modal; đối chiếu screenshot, rà WCAG 2.2 AA đầy đủ và polish chi tiết vẫn là bước tiếp theo. Chưa có tuyên bố hoàn tất redesign toàn dự án.

## 11. Bổ sung tiện ích chung và kiểm tra

- UI/UX Pro Max được chạy tại chỗ để đối chiếu hướng thiết kế; các token StudyHub hiện có được giữ nguyên thay vì thay bằng palette khuyến nghị khác.
- Theo lựa chọn rõ ràng của người dùng (`local_static_labels`), bộ chọn VI/EN dịch cục bộ các cụm giao diện tĩnh được allowlist, bao gồm heading, mô tả, nút, nhãn và empty state bên cạnh điều hướng. Marker/dictionary đã được mở rộng trên các view Public, Auth, Learner, Lecturer, Admin và AI; đây là dịch theo cụm khớp chính xác, không phải tự động dịch mọi câu trên mọi route. Các literal chưa có trong dictionary vẫn giữ nguyên ngôn ngữ nguồn. Không quét DOM, không gửi dữ liệu ra dịch vụ ngoài và không dịch hồ sơ, tiến độ, nội dung khóa học do người dùng tạo hoặc hội thoại AI.
- Tài liệu chính thức [GTranslate Website Translator Widget](https://gtranslate.io/website-translator-widget) mô tả dịch website HTML nhưng không xác nhận cơ chế loại trừ đáng tin cậy để bảo vệ nội dung riêng tư ở cấp từng phần tử. Vì vậy GTranslate chỉ được tải cho khách chưa đăng nhập trên hai trang tĩnh `/about` và `/ai`; trang chủ, trang khóa học/giảng viên, auth và mọi Portal/AI đã đăng nhập chỉ dùng dịch cục bộ cho các nhãn được cho phép rõ ràng. Không thay đổi auth, API, route hay xử lý AI.
- Nút “Về đầu trang” dùng chung, có tên truy cập cho screen reader, vùng bấm tối thiểu 44×44 px, chỉ hiện sau khi cuộn và tôn trọng `prefers-reduced-motion`. Reduced-motion cũng được áp dụng cho chuyển động của widget GTranslate.
- Homepage có độ tương phản và phân cấp hero rõ hơn: nền xanh StudyHub–teal, vạch nhấn thị giác cạnh nội dung, scale tiêu đề được điều chỉnh theo độ rộng và khung ảnh làm điểm neo; không đổi route hoặc nội dung nghiệp vụ.
- Hero dùng Swiper 14.5.0 với ba ảnh local có alt text, tự chạy và loop; không có nút next/previous, có nút tạm dừng/tiếp tục có thể dùng bằng bàn phím, và autoplay tắt theo `prefers-reduced-motion`. Nhãn nguồn đã bỏ khỏi ảnh nhưng nguồn Unsplash vẫn được ghi trong `public/assets/images/CREDITS.md`.
- Kiểm tra E2E trước đó đạt 21 lượt, bỏ qua 3 lượt trên desktop/tablet/mobile; slider đã được xác minh tự chạy qua đủ ba ảnh, không có nút next/previous và reduced-motion tắt autoplay. GTranslate được mock và CDN bị chặn nên chất lượng dịch trực tiếp/dịch vụ ngoài chưa được xác minh.
- Ma trận kiểm tra trực tiếp cho bộ dịch cục bộ (khác với số lượng template có marker):

  | Bề mặt | Đã kiểm tra hành vi dịch | Giới hạn kiểm tra |
  |---|---|---|
  | Public | `/`, `/courses`, `/lecturers`, `/lecturers/:slug`: nội dung body chuyển VI/EN; tên khóa học, tên/bio giảng viên giữ nguyên. `/about` và `/ai`: chỉ xác nhận widget GTranslate được giới hạn ở trang khách tĩnh. | Chưa xác minh chất lượng bản dịch GTranslate ngoài thực tế; course detail, preview, upgrade form và design system chưa có kiểm tra dịch trực tiếp riêng. |
  | Auth | `/login` và `/register`: heading/mô tả chuyển VI/EN; `/profile`: tiêu đề/nhãn chuyển ngôn ngữ, nội dung bio không đổi. | Invitation/handoff và các trạng thái lỗi chưa được kiểm tra dịch end-to-end riêng. |
  | Learner | `/portal` và `/portal/courses`: nội dung body chuyển VI/EN; tên tài khoản giữ nguyên. `/ai/workspace`: empty state chuyển ngôn ngữ. | Assessment, lesson, library, groups và notifications có marker trong template nhưng chưa được kiểm tra dịch trực tiếp theo route. |
  | Lecturer | `/lecturer`: dashboard body chuyển VI/EN; tên giảng viên giữ nguyên. | Course/curriculum/material/question/progress/notification views chưa được kiểm tra dịch trực tiếp theo route. |
  | Admin | `/admin`: dashboard body chuyển VI/EN. `/admin/courses`: tiêu đề bảng đổi ngôn ngữ trong khi tên khóa học giữ nguyên; `/admin/users` có nhãn khu vực đã dịch trong bài kiểm tra luồng mời giảng viên. | Audit, settings, approvals và các trạng thái bảng/lọc chưa được kiểm tra dịch trực tiếp theo route. |
  | AI đã đăng nhập | `/ai/workspace`: giao diện tĩnh/empty state chuyển VI/EN; prompt/phản hồi AI giữ nguyên, không phát sinh request dịch ngoài. | Chỉ các luồng và nội dung được tạo trong E2E mock đã được xác minh; không dịch nội dung hội thoại thực. |

  Marker tường minh hiện có trong 46 EJS view, bao gồm cả các bề mặt Public, Auth, Learner, Lecturer, Admin và AI. Đây là dictionary khớp cụm tĩnh; chưa có kiểm kê chứng minh mọi literal trên mọi route đã được dịch. Những template/route không nêu ở cột đã kiểm tra chỉ được rà source, không được coi là đã kiểm chứng giao diện dịch.
- Kiểm tra cập nhật: batch E2E `language-controls`, `public-pages` và `admin-upgrade-requests` đạt 42/42 trên desktop/tablet/mobile/laptop; `npm test` đạt 66/66; `node --check` và `git diff --check` đạt. GTranslate CDN bị chặn/mock trong E2E nên chất lượng dịch trực tiếp ngoài dịch vụ chưa được xác minh. Vẫn cần kiểm tra thủ công trước khi khẳng định mọi route/literal được dịch đầy đủ.
- Các literal tĩnh còn được xác nhận chưa gắn marker: trang `/design-system` vẫn có các nhãn UI Preview như `Primary`, `Accent Gradient`, `Loading...`, `Dashboard` và các mẫu Typography; trang kiểm tra kỹ thuật còn `Health Check` và thông tin mốc dự án. Đây là phần chưa dịch/chưa kiểm thử trực tiếp; tên thương hiệu và định dạng tệp như `StudyHub AI`, `PDF`, `DOC` được giữ nguyên có chủ đích. Các marker mới bao phủ thêm gợi ý mật khẩu/đăng ký, nhãn truy cập Admin, hộp thoại duyệt yêu cầu và nhãn hồ sơ giảng viên công khai; dữ liệu hồ sơ/tài khoản động tiếp tục giữ nguyên.
- Điều hướng các vai trò công bố trang hiện tại bằng `aria-current`; trang xem trước bài học có đúng đích skip-link. Bảng Admin có nhãn region, nhận focus bàn phím khi cuộn ngang và dùng `scope="col"` cho tiêu đề cột.
- Mục điều hướng/đăng xuất Portal và nút xóa hội thoại AI có vùng bấm tối thiểu 44×44 px. E2E đã phát hiện một bản CSS AI Workspace lặp ở cuối file ghi đè kích thước nút 44 px thành 28 px; cả hai khai báo nay đã thống nhất.
- Sau các sửa lỗi cuối: E2E learner dashboard và kiểm tra tràn ngang đạt 6/6 trên desktop/tablet/mobile; AI Workspace đạt 3/3 trên cùng các viewport. Batch E2E regression desktop liên quan đạt 18 test, skip 1 test; lỗi AI ban đầu sau đó được xác nhận đạt ở cả ba viewport. Test skip là nhánh phụ thuộc AI provider chưa cấu hình trong mock.
- `npm test`: 69/69 đạt. `git diff --check`, kiểm tra cú pháp JavaScript và biên dịch EJS đều đạt. Đây không thay thế cho kiểm tra accessibility thủ công hoặc kiểm thử toàn bộ sản phẩm.

## 12. Hoàn thiện Phase 2 — Public Website

- Phạm vi chỉ gồm các view Public đã có: trang chủ, danh mục và chi tiết khóa học, danh sách và hồ sơ giảng viên, About, AI giới thiệu và bài học xem trước. Không tạo trang trùng, không chỉnh Portal, route, controller, database hay quy trình nghiệp vụ.
- Trang chủ hiện giữ nguyên thứ tự các phần: Hero, Proof/Positioning, Featured Courses, Ecosystem, Learning Journey, StudyHub AI, Library, Study Groups, Getting Started, Audience, Pricing Plans, Commitment, FAQ và Final CTA. Dữ liệu khóa học/giảng viên tiếp tục lấy từ dữ liệu công khai; các preview minh họa vẫn được ghi rõ là mẫu, không thêm số liệu thành tích.
- CSS Public ánh xạ các màu cũ sang semantic tokens của Phase 1; các cột nội dung co giãn và tiêu đề/tên dài có thể xuống dòng để hạn chế tràn ở trang chi tiết, danh mục, thư mục và hồ sơ.
- **Video hero chưa thể bật:** repository không có `public/assets/videos/studyhub-hero.mp4` hoặc `public/assets/images/studyhub-hero-poster.webp`. Hero tiếp tục dùng ba ảnh WebP local đã có và slider Swiper hiện hành làm fallback; không tải footage chưa xác minh quyền sử dụng hoặc giả lập một video. Để thay bằng video autoplay, cần cung cấp MP4 và poster có giấy phép rõ ràng tại đúng đường dẫn, đồng thời ghi nguồn/license trong `public/assets/images/CREDITS.md`.
- Kiểm tra E2E Phase 2 xác nhận thứ tự section/CTA của homepage, slider ảnh local và reduced-motion, cùng kiểm tra tràn ngang trên các trang Public ở desktop, laptop, tablet và mobile: 27/27 đạt. `npm test`: 66/66 đạt. Kiểm tra tự động không thay thế review accessibility thủ công.

## 13. Phase 2 remediation — verified status

This section records the current Phase 2 remediation and supersedes earlier status notes in this document where they conflict.

- **Hero media:** see the newer Hero Multi-Video Gallery record below; it supersedes the earlier missing-video/Swiper status in this section.
- **Image credits:** the existing Unsplash credit for `studyhub-learning-collaboration.webp` is retained. The source, creator and license for `studyhub-classroom-collaboration.webp` and `studyhub-classroom-learning.webp` are not recorded in the repository history or credits file; `public/assets/images/CREDITS.md` marks both as unverified. These two files are no longer used by the homepage hero.
- **Contact and legal information:** `/contact`, `/privacy-policy` and `/terms-of-service` now render bilingual status-only pages instead of invented contact details or legal terms. Before replacing those notices, the owner must provide a confirmed support email/channel, an approved privacy notice with its effective date and actual data-handling details, and approved terms of service.
- **Plan copy:** public Free/Premium benefit claims were removed. The source defines both tier identifiers, but does not establish public prices, per-tier AI limits or reset periods. Those details remain unpublished until the owner confirms the actual benefits, price, AI quotas and reset policy. Existing course free-status labels remain tied to the current no-payment course flow.
- **VI/EN:** direct browser inspection confirmed local English translation of static body copy on `/`, `/about`, `/ai`, `/courses`, `/lecturers`, `/login` and `/register`; database course/category values remain unchanged. Course-detail UI labels have explicit local keys while course titles, descriptions, lesson names and authored content remain untranslated. The `/design-system` showcase still contains untranslated sample copy and is not included in the customer-facing Public Website coverage claim.
- **Auth/Portal E2E failure classification and disposition:** six repeated Admin/Lecturer assertions expected English while the relevant browser context remained in Vietnamese; the tests now select English in each context, including the learner session created by the lecturer flow. Three repeated profile-update assertions matched both the language switcher's empty `role=status` region and the success status; the locator now scopes to the success text. Three learner AI failures showed the retry state because the earlier direct invocation lacked the official mock; rerunning the official mocked AI flow passed on desktop, tablet and mobile. No product-flow defect was evidenced; assertions and AI mocks were retained.
- **Final verification:** `npm test` passed 69/69; Public/design-system/language/hero/smoke E2E passed 66/66 across desktop, tablet and mobile. The 12 previously failing Auth/Portal cases were rerun with their corrected language/locator setup and official AI mock; all 12 passed. The focused lecturer resource flow also passed on all three viewports.
- **Owner evidence still required:** image licenses/attributions for the two unused classroom images; verified contact channel; approved privacy and terms texts; actual Free/Premium entitlements, pricing and AI limits/reset periods. This remediation does not constitute a full accessibility audit or legal review.

## 14. Homepage hero multi-video gallery

- The homepage now uses four videos downloaded through the supplied Pexels pages' visible Free download controls. The exact titles, authors, page URLs, Pexels License reference and poster paths are recorded in `public/assets/images/CREDITS.md`; the credit explicitly disclaims endorsement.
- Four local MP4s and four WebP posters were verified. Posters are still frames extracted locally from their matching MP4s. The gallery uses one video element/source at a time, switches on `ended`, and provides Previous, Next, Pause/Play and four indicators; reduced-motion mode starts paused and disables automatic transitions. A failed video keeps its poster and leaves navigation available.
- FFmpeg was not installed, so the MP4s remain in the downloaded encodings; no H.264 re-encoding, 16:9 conversion or faststart optimization is claimed.
- Hero gallery, homepage, public-page and smoke E2E passed 54/54 across desktop, tablet and mobile. The hero tests verified actual playback of each local file, manual controls, end-of-video advancement, reduced-motion behavior, a simulated media-load error fallback, and loading only the selected video's source. `npm test` passed 69/69.
