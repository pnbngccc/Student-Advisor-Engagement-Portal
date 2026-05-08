import mentorHero from "../../../assets/image/mentor-hero.png";
import Hero from "../../../components/Hero/Hero";
import "./FAQPage.css";
export default function FaqPage() {
  const faqs = [
    {
      q: "Cố vấn học tập là ai?",
      a: "Cố vấn học tập (CVHT) là giảng viên được phân công phụ trách, hỗ trợ và theo dõi tình hình học tập của sinh viên trong suốt quá trình học. CVHT giúp định hướng học tập, tư vấn đăng ký học phần và giải đáp các vấn đề liên quan đến học vụ.",
    },
    {
      q: "Làm thế nào để sinh viên kết nối với cố vấn học tập?",
      a: "Sinh viên có thể đăng nhập hệ thống, xem thông tin cố vấn học tập được phân công, hoặc tìm kiếm cố vấn phù hợp theo tiêu chí của mình và đặt lịch hẹn trực tiếp trên nền tảng.",
    },
    {
      q: "Cố vấn học tập có thể hỗ trợ những gì?",
      a: "CVHT có thể theo dõi điểm GPA, tín chỉ tích lũy, tình trạng học tập của sinh viên; tư vấn kế hoạch học tập hoặc hỗ trợ giải quyết các vấn đề cá nhân ảnh hưởng đến việc học.",
    },
    {
      q: "Làm thế nào để đặt hoặc hủy lịch hẹn với cố vấn học tập?",
      a: "Sinh viên phải kết nối với CVHT mình muốn (ngoài CVHT đã được phân công ra) và đặt lịch hẹn, chọn thời gian phù hợp với CVHT. Nếu muốn hủy lịch, cần thực hiện trong vòng 6 giờ.",
    },
    {
      q: "Hệ thống có lưu lại lịch sử tư vấn không?",
      a: "Có. Mọi buổi tư vấn, trao đổi và nhận xét của cố vấn đều được lưu lại, giúp sinh viên và giảng viên dễ dàng theo dõi tiến trình học tập và định hướng lâu dài.",
    },
    {
      q: "Thông tin học tập của sinh viên có được bảo mật không?",
      a: "Tất cả dữ liệu học tập và thông tin cá nhân đều được bảo mật theo quy định. Chỉ sinh viên, cố vấn phụ trách và quản trị viên mới được phép truy cập các thông tin liên quan.",
    },
  ];

  return (
    <>
      <Hero
        title="Câu hỏi thường gặp"
        subtitle=" Giải đáp nhanh các thắc mắc phổ biến – nếu chưa có câu trả lời, hãy
            liên hệ hỗ trợ."
        background={mentorHero}
      />

      <div className="container my-4 min-vh-100">
        <nav aria-label="breadcrumb" className="mt-3">
          <ol className="breadcrumb bg-transparent p-0">
            <li className="breadcrumb-item">
              <a href="/">Trang chủ</a>
            </li>
            <li className="breadcrumb-item active" aria-current="page">
              FAQ
            </li>
          </ol>
        </nav>
        <div
          className="accordion shadow-sm rounded-4 overflow-hidden"
          id="faqAccordion"
        >
          {faqs.map((item, idx) => (
            <div className="accordion-item" key={idx}>
              <h2 className="accordion-header" id={`heading-${idx}`}>
                <button
                  className={`accordion-button ${idx !== 0 ? "collapsed" : ""}`}
                  type="button"
                  data-bs-toggle="collapse"
                  data-bs-target={`#collapse-${idx}`}
                  aria-expanded={idx === 0 ? "true" : "false"}
                  aria-controls={`collapse-${idx}`}
                >
                  {item.q}
                </button>
              </h2>
              <div
                id={`collapse-${idx}`}
                className={`accordion-collapse collapse ${
                  idx === 0 ? "show" : ""
                }`}
                aria-labelledby={`heading-${idx}`}
                data-bs-parent="#faqAccordion"
              >
                <div className="accordion-body">{item.a}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
