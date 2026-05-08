import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Bar, Pie, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
  ArcElement,
} from "chart.js";

import "./Dashboard.css";

ChartJS.register(
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
  ArcElement
);

const Dashboard = () => {
  const [studentCount, setStudentCount] = useState(0);
  const [mentorCount, setMentorCount] = useState(0);
  const [appointmentCount, setAppointmentCount] = useState(0);
  const [mentorSessionCount, setMentorSessionCount] = useState(0);
  const [studentParticipantCount, setStudentParticipantCount] = useState(0);
  const [postCount, setPostCount] = useState(0);

  const [latestAppointments, setLatestAppointments] = useState([]);
  const [topMentorsList, setTopMentorsList] = useState([]);

  const initialStats = {
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    rejected: 0,
    in_progress: 0,
    missed: 0,
    cancel_pending: 0,
  };

  const [statsData, setStatsData] = useState({
    studentRequest: { ...initialStats },
    mentorSession: { ...initialStats },
    cancellationRate: 0,
    totalMonth: 0,
    canceledMonth: 0,
  });

  const chartRef = useRef(null);
  const studentPieRef = useRef(null);
  const mentorDoughnutRef = useRef(null);

  
  const fetchAllMentorsWorkTime = async () => {
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token;
      const res = await axios.get(
        "http://localhost:8080/api/mentorappointment/report/work-time-all",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        setTopMentorsList(res.data.data.slice(0, 10)); 
      }
    } catch (error) {
      console.error("Error fetching mentors work time:", error);
    }
  };


  const fetchLatestAppointments = async () => {
    try {
      const token = JSON.parse(localStorage.getItem("user"))?.token;
      const res = await axios.get("http://localhost:8080/api/appointment", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setLatestAppointments(res.data.data);
      }
    } catch (error) {
      console.error("Error fetching latest appointments:", error);
    }
  };


  useEffect(() => {
    const fetchReports = async () => {
      try {
        const token = JSON.parse(localStorage.getItem("user"))?.token || "";
        const config = { headers: { Authorization: `Bearer ${token}` } };

        const [
          resStudent,
          resMentor,
          resAppt,
          resSession,
          resParticipants,
          resPost,
        ] = await Promise.all([
          axios.get("http://localhost:8080/api/student/report"),
          axios.get("http://localhost:8080/api/mentor/report"),
          axios.get(
            "http://localhost:8080/api/appointmentparticipant/report-admin"
          ),
          axios.get(
            "http://localhost:8080/api/mentorappointment/report-mentor-sessions"
          ),
          axios.get(
            "http://localhost:8080/api/appointmentparticipant/report-student-participants"
          ),
          axios.get("http://localhost:8080/api/post/report-admin", config),
        ]);

        if (resStudent.data.success) setStudentCount(resStudent.data.total);
        if (resMentor.data.success) setMentorCount(resMentor.data.total);
        if (resAppt.data.success) setAppointmentCount(resAppt.data.total);
        if (resSession.data.success)
          setMentorSessionCount(resSession.data.total);
        if (resParticipants.data.success)
          setStudentParticipantCount(resParticipants.data.total);
        if (resPost.data.success) setPostCount(resPost.data.totalPosts);
      } catch (error) {
        console.error("Error fetching general reports:", error);
      }
    };

    const fetchDashboardStats = async () => {
      try {
        const token = JSON.parse(localStorage.getItem("user"))?.token;
        const res = await axios.get(
          "http://localhost:8080/api/appointment/dashboard-stats",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.data.success) {
          setStatsData(res.data.data);
        }
      } catch (error) {
        console.error("Error fetching dashboard stats:", error);
      }
    };

    fetchReports();
    fetchDashboardStats();
    fetchAllMentorsWorkTime();
    fetchLatestAppointments();
  }, []);


  const statusLabels = [
    "Đang chờ",
    "Chờ hủy",
    "Đã xác nhận",
    "Đang diễn ra",
    "Đã hoàn thành",
    "Đã hủy",
    "Từ chối",
    "Lỡ hẹn",
  ];

  const statusColors = [
    "#ffc107", 
    "#fd7e14", 
    "#0d6efd", 
    "#f0990dff", 
    "#198754",
    "#dc3545", 
    "#be4640ff", 
    "#53b86eff", 
  ];

  const getChartData = (dataObj) => ({
    labels: statusLabels,
    datasets: [
      {
        label: "Số lượng",
        data: [
          dataObj.pending,
          dataObj.cancel_pending,
          dataObj.confirmed,
          dataObj.in_progress,
          dataObj.completed,
          dataObj.cancelled,
          dataObj.rejected,
          dataObj.missed,
        ],
        backgroundColor: statusColors,
        hoverOffset: 4,
      },
    ],
  });

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: { boxWidth: 10, font: { size: 10 } },
      },
    },
  };

  
  const barChartData = {
    labels: ["Buổi cố vấn (CVHT chủ động tạo)", "Lượt sinh viên tham gia"],
    datasets: [
      {
        label: "Số lượng",
        data: [mentorSessionCount, studentParticipantCount],
        backgroundColor: ["#36A2EB", "#FF6384"],
      },
    ],
  };


  const handleExportPDF = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      if (!user || !user.token) return;
      const headers = { Authorization: `Bearer ${user.token}` };

      const barChartBase64 = chartRef.current?.toBase64Image();
      const studentPieBase64 = studentPieRef.current?.toBase64Image();
      const mentorDoughnutBase64 = mentorDoughnutRef.current?.toBase64Image();
      const response = await axios.post(
        "http://localhost:8080/api/report/pdf-admin",
        {
          barChart: barChartBase64,
          studentPieChart: studentPieBase64,
          mentorDoughnutChart: mentorDoughnutBase64,
          topMentorsList: topMentorsList,
          latestAppointments: latestAppointments,
          statsData: statsData,
        },
        { headers, responseType: "blob" }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "admin_report.pdf");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Lỗi khi xuất PDF:", err);
      alert("Không thể xuất báo cáo PDF lúc này.");
    }
  };

  const cards = [
    {
      title: "Lịch hẹn SV - CVHT  ",
      count: appointmentCount.toLocaleString(),
      icon: "fa-regular fa-calendar-check",
      textColor: "text-primary",
    },
    {
      title: "Sinh viên",
      count: studentCount.toLocaleString(),
      icon: "fa-solid fa-users",
      textColor: "text-success",
    },
    {
      title: "Cố vấn",
      count: mentorCount.toLocaleString(),
      icon: "fa-solid fa-user-tie",
      textColor: "text-warning",
    },
    {
      title: "Bài viết diễn đàn",
      count: postCount.toLocaleString(),
      icon: "fa-solid fa-folder-open",
      textColor: "text-danger",
    },
  ];
 
  const getTypeName = (type) => {
    if (type === "student_request") return "Sinh viên đặt";
    if (type === "mentor_session") return "Cố vấn tạo";
    return "Không rõ"; 
  };
  const pastelColors = {
    pending: { background: "#d7ce65ff", color: "#000000ff" },
    confirmed: { background: "#C8F7DC", color: "#1E6B50" },
    in_progress: { background: "#dac461d2", color: "#000000ff" },
    completed: { background: "#cff0ffff", color: "#2b506aff" },
    cancel_pending: { background: "#FFF4C2", color: "#7A6A21" },
    cancelled: { background: "#FFD6D9", color: "#8A3A43" },
    rejected: { background: "#FFB8C6", color: "#8A2E45" },
    missed: { background: "#ffb8c3ff", color: "#8a2e3fff" },
  };

  const statusMap = {
    pending: "Đang chờ",
    confirmed: "Đã xác nhận",
    in_progress: "Đang diễn ra",
    completed: "Hoàn thành",
    cancel_pending: "Chờ hủy",
    cancelled: "Đã hủy",
    rejected: "Từ chối",
    missed: "Trễ hẹn",
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3 mt-3">
        <h5>Tổng quan hệ thống</h5>
        <button className="btn btn-success btn-sm" onClick={handleExportPDF}>
          <i className="fa fa-file-pdf me-2"></i> Xuất báo cáo
        </button>
      </div>

      <div className="row g-3 mb-4">
        {cards.map((card, index) => (
          <div className="col-md-3" key={index}>
            <div className="card p-3 h-100 border-0 shadow-sm">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <div className="text-muted small mb-1">{card.title}</div>
                  <h4 className="mb-0 fw-bold">{card.count}</h4>
                </div>
                <i
                  className={`${card.icon} fs-2 ${card.textColor} opacity-75`}
                ></i>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row">
        <div className="col-md-12 mb-4">
          <div className="card p-3 h-100 shadow-sm border-0">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="mb-3 fw-bold text-uppercase text-secondary">
                Top cố vấn hoạt động tích cực
              </h6>
              <span className="badge bg-primary-subtle text-primary">
                Tháng này
              </span>
            </div>
            <div
              className="table-responsive"
              style={{ maxHeight: "300px", overflowY: "auto" }}
            >
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light sticky-top">
                  <tr>
                    <th className="py-2">STT</th>
                    <th className="py-2">Họ và tên</th>
                    <th className="py-2 text-end">Giờ công</th>
                  </tr>
                </thead>
                <tbody>
                  {topMentorsList.length > 0 ? (
                    topMentorsList.map((mentor, index) => (
                      <tr key={index}>
                        <td className="fw-bold text-muted">{index + 1}</td>
                        <td>
                          <div className="fw-semibold">{mentor.fullname}</div>
                        </td>
                        <td className="text-end">
                          <span className="badge bg-success-subtle text-success">
                            {mentor.totalHours}h
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" className="text-center py-3 text-muted">
                        Chưa có dữ liệu
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-md-12 mb-4">
          <div className="card p-4 shadow-sm border-0">
            <h6 className="mb-4 fw-bold text-uppercase text-secondary border-bottom pb-2">
              Thống kê chi tiết trạng thái
            </h6>

            <div className="row text-center">
              <div className="col-md-4 mb-3 border-end">
                <h6 className="mb-3 text-muted">Sinh viên đặt lịch</h6>
                <div style={{ height: "300px" }}>
                  <Pie
                    ref={studentPieRef}
                    data={getChartData(statsData.studentRequest)}
                    options={chartOptions}
                  />
                </div>
              </div>

              <div className="col-md-4 mb-3 border-end">
                <h6 className="mb-3 text-muted">Cố vấn tạo buổi</h6>
                <div style={{ height: "300px" }}>
                  <Doughnut
                    ref={mentorDoughnutRef}
                    data={getChartData(statsData.mentorSession)}
                    options={chartOptions}
                  />
                </div>
              </div>

              <div className="col-md-4 d-flex align-items-center justify-content-center">
                <div className="w-100">
                  <h6 className="mb-3 text-danger">Tỉ lệ hủy</h6>
                  <div className="position-relative d-inline-block">
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center shadow-sm bg-white border border-4 border-danger"
                      style={{ width: "160px", height: "160px" }}
                    >
                      <div>
                        <span className="display-6 fw-bold text-danger">
                          {statsData.cancellationRate}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 text-muted small">
                    <span className="fw-bold text-dark">
                      {statsData.canceledMonth}
                    </span>{" "}
                    lượt / tổng{" "}
                    <span className="fw-bold text-dark">
                      {statsData.totalMonth}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-12 mb-4">
          <div className="card p-3 shadow-sm border-0">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="mb-3 fw-bold text-uppercase text-secondary">
                Lịch hẹn mới nhất
              </h6>
              <span className="badge bg-light text-dark">5 lịch gần đây</span>
            </div>

            <div className="table-responsive">
              <table className="table table-hover mb-0 align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Sinh viên</th>
                    <th>Cố vấn</th>
                    <th>Thời gian</th>
                    <th>Loại lịch</th>
                    <th className="text-end">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {latestAppointments.length > 0 ? (
                    latestAppointments.map((item, index) => (
                      <tr key={index}>
                        <td>
                          {item.studentName || (
                            <span className="text-muted">N/A</span>
                          )}
                        </td>
                        <td>
                          {item.mentorName || (
                            <span className="text-muted">N/A</span>
                          )}
                        </td>

                        <td>{new Date(item.time).toLocaleString("vi-VN")}</td>
                        <td>
                          <span
                            className="badge border"
                            style={{
                              backgroundColor:
                                item.type === "student_request"
                                  ? "#9ad7b1aa"
                                  : "#cfd0fcff",
                              color:
                                item.type === "student_request"
                                  ? "#2a563bff"
                                  : "#450a91",
                              borderColor:
                                item.type === "student_request"
                                  ? "#b6effb"
                                  : "#d0bfff",
                              fontSize: "0.85rem",
                              fontWeight: "500",
                            }}
                          >
                            {getTypeName(item.type)}
                          </span>
                        </td>
                        <td className="text-end">
                          <span
                            style={{
                              padding: "6px 12px",
                              borderRadius: "6px",
                              fontSize: "0.85rem",
                              fontWeight: "600",
                              ...pastelColors[item.status],
                            }}
                          >
                            {statusMap[item.status]}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="text-center text-muted py-3">
                        Chưa có lịch hẹn nào
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-md-12 mb-4">
          <div className="card p-3 shadow-sm border-0">
            <h6 className="mb-3 fw-bold text-uppercase text-secondary">
              So sánh lượng buổi cố vấn & Sinh viên tham gia
            </h6>
            <div style={{ height: "300px" }}>
              <Bar
                ref={chartRef}
                data={barChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
