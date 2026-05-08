const ViewMentorModal = ({ mentorDetail, onClose }) => {
  if (!mentorDetail) return null;

  return (
    <div
      className="modal show d-block"
      tabIndex="-1"
      style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
    >
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Hồ Sơ</h5>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
            ></button>
          </div>
          <div className="modal-body">
            <div className="row g-3">
             
              <div className="col-md-4 text-center">
                <img
                  src={
                    mentorDetail.avatar ||
                    "https://images.spiderum.com/sp-images/9ae85f405bdf11f0a7b6d5c38c96eb0e.jpeg"
                  }
                  alt="Avatar"
                  className="rounded-circle mb-3"
                  style={{
                    width: "150px",
                    height: "150px",
                    objectFit: "cover",
                  }}
                />
                <div>
                  <div>
                    {mentorDetail.user?.role &&
                    mentorDetail.user.role.length > 0 ? (
                      (Array.isArray(mentorDetail.user.role)
                        ? mentorDetail.user.role
                        : [mentorDetail.user.role]
                      ).map((r, i) => (
                        <span key={i} className="badge bg-primary me-1">
                          {r}
                        </span>
                      ))
                    ) : (
                      <span className="text-muted">-</span>
                    )}
                  </div>
                </div>
              </div>

            
              <div className="col-md-8">
                <div className="row g-3">
                  <div className="col-md-12">
                    <label className="form-label fw-semibold">Họ và tên</label>
                    <input
                      type="text"
                      className="form-control"
                      value={mentorDetail.user?.fullname || "-"}
                      readOnly
                    />
                  </div>
                  <div className="col-md-12">
                    <label className="form-label fw-semibold">Email</label>
                    <input
                      type="text"
                      className="form-control"
                      value={mentorDetail.user?.email || "-"}
                      readOnly
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Username</label>
                    <input
                      type="text"
                      className="form-control"
                      value={mentorDetail.user?.username || "-"}
                      readOnly
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-semibold">
                      Số điện thoại
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={mentorDetail.user?.phone || "-"}
                      readOnly
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Học vị</label>
                    <input
                      type="text"
                      className="form-control"
                      value={mentorDetail.degree || "-"}
                      readOnly
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-semibold">
                      Năm kinh nghiệm
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={mentorDetail.experienceYears || "-"}
                      readOnly
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-semibold">
                      Vị trí/Chức vụ
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={mentorDetail.position || "-"}
                      readOnly
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Chuyên môn</label>
                    <input
                      type="text"
                      className="form-control"
                      value={mentorDetail.specialization || "-"}
                      readOnly
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Khoa</label>
                    <input
                      type="text"
                      className="form-control"
                      value={mentorDetail.department || "-"}
                      readOnly
                    />
                  </div>
                
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Mục tiêu</label>
                    <input
                      type="text"
                      className="form-control"
                      value={mentorDetail.goal || "-"}
                      readOnly
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">
                      Chủ đề
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={mentorDetail.topic|| "-"}
                      readOnly
                    />
                  </div>
                  <div className="col-md-12">
                    <label className="form-label fw-semibold">Mô tả</label>
                    <input
                      type="text"
                      className="form-control"
                      value={mentorDetail.description || "-"}
                      readOnly
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewMentorModal;
