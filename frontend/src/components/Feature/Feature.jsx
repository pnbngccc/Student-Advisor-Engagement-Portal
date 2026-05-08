const features = [
  {
    icon: "fa-solid fa-calendar-alt",
    title: "Đặt lịch tư vấn nhanh",
    desc: "Sinh viên có thể đặt lịch trực tuyến với CVHT của mình hoặc lựa chọn cố vấn khác phù hợp nhu cầu của mình.",
  },
  {
    icon: "fa-solid fa-user-tie",
    title: "Cố vấn chuyên nghiệp",
    desc: "Đội ngũ CVHT đều là giảng viên có kinh nghiệm, sẵn sàng hướng dẫn và hỗ trợ sinh viên.",
  },
  {
    icon: "fa-solid fa-chalkboard-user",
    title: "Diễn đàn học tập",
    desc: "Nơi trao đổi chủ đề, chia sẻ và thảo luận giữa sinh viên và CVHT.",
  },

  {
    icon: "fa-solid fa-comments",
    title: "Hỗ trợ",
    desc: "Chatbot trả lời các câu hỏi đơn giản, quản lý hỗ trợ khi cần.",
  },
  {
    icon: "fa-solid fa-chart-line",
    title: "Theo dõi tiến độ học tập",
    desc: "Sinh viên và CVHT có thể xem lịch sử tư vấn, nhận phản hồi và đánh giá quá trình học tập.",
  },
  {
    icon: "fa-solid fa-shield-alt",
    title: "Bảo mật thông tin",
    desc: "Hệ thống bảo vệ dữ liệu cá nhân của sinh viên, CVHT và quản lý an toàn tuyệt đối.",
  },
];
export default function Features() {
  return (
    <section id="features" className="py-5 bg-light">
      <div className="container">
        <div className="row g-4">
          {features.map((f, i) => (
            <div key={i} className="col-md-6 col-lg-4">
              <div className="card h-100 p-4 border-0 shadow-sm text-center rounded-4">
                <div
                  className="p-3 bg-success bg-opacity-10 rounded-circle mx-auto mb-3"
                  style={{
                    width: "70px",
                    height: "70px",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <i className={`${f.icon} fa-2x text-success`}></i>
                </div>
                <h5 className="fw-semibold mb-2">{f.title}</h5>
                <p className="text-muted">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
