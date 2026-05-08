import React, { useEffect, useState } from "react";
import axios from "axios";
import { Line, Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement,
} from "chart.js";
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement
);

export default function DashboardMentor() {
  const [appointmentsTotal, setAppointmentsTotal] = useState(0);
  const [connectionsTotal, setConnectionsTotal] = useState(0);
  const [mentorSessionsTotal, setMentorSessionsTotal] = useState(0);

  const [apptChartType, setApptChartType] = useState("line");
  const [connChartType, setConnChartType] = useState("line");
  const [mentorChartType, setMentorChartType] = useState("weekly");

  const [lineData, setLineData] = useState(null);
  const [pieData, setPieData] = useState(null);

  const [connLineData, setConnLineData] = useState(null);
  const [connPieData, setConnPieData] = useState(null);

  const [completedSessions, setCompletedSessions] = useState([]);
  const [workingHours, setWorkingHours] = useState(0);
  const [busyFree, setBusyFree] = useState({ booked: 0, available: 0 });

  const [weeklySessionsData, setWeeklySessionsData] = useState({
    labels: [],
    data: [],
  });
  const [monthlySessionsData, setMonthlySessionsData] = useState({
    labels: [],
    data: [],
  });
  const userToken = JSON.parse(localStorage.getItem("user"))?.token;
  const headers = userToken ? { Authorization: `Bearer ${userToken}` } : {};

  const fetchAppointments = async () => {
    try {
      const apptRes = await axios.get(
        "http://localhost:8080/api/mentorappointment/report",
        { headers }
      );
      setAppointmentsTotal(apptRes.data.totalAppointments || 0);

      const appts = (
        await axios.get("http://localhost:8080/api/mentorappointment/mentor", {
          headers,
        })
      ).data.data;

      const countsByDay = {};
      appts.forEach((a) => {
        const day = new Date(a.appointment_time).getDate();
        countsByDay[day] = (countsByDay[day] || 0) + 1;
      });
      const days = Object.keys(countsByDay).sort((a, b) => a - b);
      setLineData({
        labels: days.map((d) => `Ngày ${d}`),
        datasets: [
          {
            label: "Số lịch hẹn",
            data: days.map((d) => countsByDay[d]),
            fill: true,
            backgroundColor: "rgba(27, 162, 52, 0.33)",
            borderColor: "rgba(25, 135, 84)",
            tension: 0.4,
          },
        ],
      });

      const countsByStatus = {};
      appts.forEach((a) => {
        const status = a.status || "unknown";
        countsByStatus[status] = (countsByStatus[status] || 0) + 1;
      });
      setPieData({
        labels: Object.keys(countsByStatus),
        datasets: [
          {
            label: "Số lượng",
            data: Object.values(countsByStatus),
            backgroundColor: [
              "rgba(54, 162, 235, 0.7)",
              "rgba(255, 206, 86, 0.7)",
              "rgba(75, 192, 192, 0.7)",
              "rgba(255, 99, 132, 0.7)",
            ],
            borderColor: "#fff",
            borderWidth: 2,
          },
        ],
      });
    } catch (err) {
      console.error("Error fetching appointments:", err);
    }
  };
  const fetchAndMergeAppointments = async () => {
    try {
      const [reportRes, studentReqRes, mentorSessRes, workTimeRes] =
        await Promise.all([
          axios.get("http://localhost:8080/api/mentorappointment/report", {
            headers,
          }),
          axios.get("http://localhost:8080/api/mentorappointment/mentor", {
            headers,
          }),
          axios.get(
            "http://localhost:8080/api/mentorappointment/mentor-session",
            { headers }
          ),
          axios.get(
            "http://localhost:8080/api/mentorappointment/report/work-time",
            {
              headers,
            }
          ),
        ]);
      setWorkingHours(workTimeRes.data?.hours || 0);

      setAppointmentsTotal(reportRes.data.totalAppointments || 0);
      setMentorSessionsTotal(mentorSessRes.data.data.length || 0);

      const requests = studentReqRes.data.data || [];
      const sessions = mentorSessRes.data.data || [];
      const allAppointments = [...requests, ...sessions];

      const finished = allAppointments.filter((a) => a.status === "completed");
      finished.sort(
        (a, b) => new Date(b.appointment_time) - new Date(a.appointment_time)
      );
      setCompletedSessions(finished);

      const countsByDay = {};
      allAppointments.forEach((a) => {
        const day = new Date(a.appointment_time).getDate();
        countsByDay[day] = (countsByDay[day] || 0) + 1;
      });
      const days = Object.keys(countsByDay).sort((a, b) => a - b);

      setLineData({
        labels: days.map((d) => `Ngày ${d}`),
        datasets: [
          {
            label: "Tổng hoạt động",
            data: days.map((d) => countsByDay[d]),
            fill: true,
            backgroundColor: "rgba(27, 162, 52, 0.2)",
            borderColor: "rgba(25, 135, 84, 1)",
            tension: 0.4,
          },
        ],
      });

      const countsByStatus = {};
      allAppointments.forEach((a) => {
        const status = a.status || "unknown";
        countsByStatus[status] = (countsByStatus[status] || 0) + 1;
      });

      setPieData({
        labels: Object.keys(countsByStatus),
        datasets: [
          {
            label: "Số lượng",
            data: Object.values(countsByStatus),
            backgroundColor: [
              "#36a2eb",
              "#ffce56",
              "#4bc0c0",
              "#ff6384",
              "#9966ff",
            ],
            borderColor: "#fff",
            borderWidth: 2,
          },
        ],
      });
    } catch (err) {
      console.error("Error fetching and merging appointments:", err);
    }
  };

  const fetchWeeklySessions = async () => {
    const res = await axios.get(
      "http://localhost:8080/api/mentorappointment/report/weekly",
      { headers }
    );
    const data = res.data.data;

    const weeklyData = {};
    data.forEach((ws) => {
      weeklyData[ws.week] = (weeklyData[ws.week] || 0) + ws.totalSessions;
    });

    const labels = Object.keys(weeklyData);
    const values = Object.values(weeklyData);

    setWeeklySessionsData({ labels, data: values });
  };
  const fetchMonthlySessions = async () => {
    const res = await axios.get(
      "http://localhost:8080/api/mentorappointment/report/monthly",
      { headers }
    );
    const data = res.data.data;

    const monthlyData = {};
    data.forEach((ms) => {
      monthlyData[ms.month] = (monthlyData[ms.month] || 0) + ms.totalSessions;
    });

    const labels = Object.keys(monthlyData);
    const values = Object.values(monthlyData);

    setMonthlySessionsData({ labels, data: values });
  };

  const fetchBusyFreeStatus = async () => {
    try {
      const mentorId = JSON.parse(localStorage.getItem("user"))?.id;
      if (!mentorId) {
        console.warn("No mentorId found in localStorage.");
        return;
      }

      const res = await axios.get(
        `http://localhost:8080/api/schedule/mentor/${mentorId}`,
        { headers }
      );

      const schedules = res.data.data || [];
      const bookedCount = schedules.filter((s) => s.status === "booked").length;
      const availableCount = schedules.filter(
        (s) => s.status === "available"
      ).length;

      console.log(
        `>>> bookedCount: ${bookedCount}, availableCount: ${availableCount}`
      );

      setBusyFree({ booked: bookedCount, available: availableCount });
    } catch (err) {
      console.error("Error fetching busy/free status:", err);
    }
  };

  const fetchWorkingTime = async () => {
    const res = await axios.get(
      "http://localhost:8080/api/mentorappointment/report/work-time",
      { headers }
    );
    setWorkingHours(res.data.hours);
  };

  const fetchConnections = async () => {
    try {
      const connRes = await axios.get(
        "http://localhost:8080/api/connection/report",
        { headers }
      );
      setConnectionsTotal(connRes.data.totalConnections || 0);

      const conns = (
        await axios.get("http://localhost:8080/api/connection", { headers })
      ).data.data;

      const connByDay = {};
      conns.forEach((c) => {
        const day = new Date(c.createdAt).getDate();
        connByDay[day] = (connByDay[day] || 0) + 1;
      });
      const connDays = Object.keys(connByDay).sort((a, b) => a - b);
      setConnLineData({
        labels: connDays.map((d) => `Ngày ${d}`),
        datasets: [
          {
            label: "Số kết nối",
            data: connDays.map((d) => connByDay[d]),
            fill: true,
            backgroundColor: "rgba(255, 99, 132, 0.2)",
            borderColor: "rgba(255, 99, 132, 1)",
            tension: 0.4,
          },
        ],
      });

      const connByStatus = {};
      conns.forEach((c) => {
        const status = c.status || "unknown";
        connByStatus[status] = (connByStatus[status] || 0) + 1;
      });
      setConnPieData({
        labels: Object.keys(connByStatus),
        datasets: [
          {
            label: "Số lượng",
            data: Object.values(connByStatus),
            backgroundColor: [
              "rgba(255, 99, 132, 0.7)",
              "rgba(54, 162, 235, 0.7)",
              "rgba(255, 206, 86, 0.7)",
              "rgba(75, 192, 192, 0.7)",
            ],
            borderColor: "#fff",
            borderWidth: 2,
          },
        ],
      });
    } catch (err) {
      console.error("Error fetching connections:", err);
    }
  };

  const fetchMentorSessions = async () => {
    try {
      const res = await axios.get(
        "http://localhost:8080/api/mentorappointment/mentor-session",
        {
          headers,
        }
      );

      setMentorSessionsTotal(res.data.data.length || 0);
    } catch (err) {
      console.error("Error fetching mentor sessions:", err);
    }
  };

  useEffect(() => {
    fetchMentorSessions();
    fetchAppointments();
    fetchAndMergeAppointments();
    fetchConnections();
    fetchWeeklySessions();
    fetchMonthlySessions();
    fetchBusyFreeStatus();
    fetchWorkingTime();
  }, []);

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: true, position: "top" } },
    scales: {
      y: {
        ticks: {
          callback: (value) => (Number.isInteger(value) ? value : null),
        },
        beginAtZero: true,
      },
    },
  };

  const handleExportPDF = async () => {
    try {
      
      const apptLineChartBase64 = document
        .querySelector("#apptLineChart")
        ?.toDataURL();
      const apptPieChartBase64 = document
        .querySelector("#apptPieChart")
        ?.toDataURL();
      const connLineChartBase64 = document
        .querySelector("#lineChart")
        ?.toDataURL();
      const connPieChartBase64 = document
        .querySelector("#pieChart")
        ?.toDataURL();

      const mentorSessionChartBase64 = document
        .querySelector("#mentorWeeklyChart")
        ?.toDataURL();

      const response = await axios.post(
        "http://localhost:8080/api/report/pdf",
        {
          apptLineChart: apptLineChartBase64,
          apptPieChart: apptPieChartBase64,
          connLineChart: connLineChartBase64,
          connPieChart: connPieChartBase64,
          mentorSessionChart: mentorSessionChartBase64,

          busyFree: busyFree, 
          completedSessions: completedSessions, 
          workingHours: workingHours, 
        },
        { headers, responseType: "blob" }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "mentor_report.pdf");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Lỗi khi xuất PDF:", err);
    }
  };
  const getSessionDuration = (appt) => {
    if (appt.schedule && appt.schedule.start_time && appt.schedule.end_time) {
      const start = new Date(appt.schedule.start_time);
      const end = new Date(appt.schedule.end_time);
      const duration = (end - start) / (1000 * 60 * 60); 
      return duration > 0 ? duration : 0;
    }
    if (appt.type === "mentor_session") {
      return 1.5;
    }
    return 0;
  };
  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <small className="text-muted d-block mb-1">
            Xin chào, Cố vấn — theo dõi các thông tin cần thiết ngay tại đây!
          </small>
        </div>
        <button className="btn btn-success shadow-sm" onClick={handleExportPDF}>
          <i className="fa-solid fa-file-arrow-down me-2"></i>
          Xuất báo cáo
        </button>
      </div>

      <div className="row g-3 mb-5">
        <div className="col-md">
          <div className="card text-center shadow-sm border-0">
            <div className="card-body">
              <i className="fa-solid fa-calendar-check text-success mb-2 fs-2"></i>
              <h3 className="fw-bold">{appointmentsTotal}</h3>
              <p className="text-muted mb-0">Tổng số lần sinh viên đặt lịch</p>
            </div>
          </div>
        </div>

        <div className="col-md">
          <div className="card text-center shadow-sm border-0">
            <div className="card-body">
              <i className="fa-solid fa-users text-danger mb-2 fs-2"></i>
              <h3 className="fw-bold">{connectionsTotal}</h3>
              <p className="text-muted mb-0">Số lần kết nối</p>
            </div>
          </div>
        </div>
        <div className="col-md">
          <div className="card text-center shadow-sm border-0">
            <div className="card-body">
              <i
                className="fa-solid fa-chalkboard-user mb-2 fs-2"
                style={{ color: "#d59d3cff" }}
              ></i>
              <h3 className="fw-bold">{mentorSessionsTotal}</h3>
              <p className="text-muted mb-0">Tổng số buổi cố vấn</p>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-5">
        <div className="col-12">
          <div className="card shadow-sm border-0 rounded-4 h-100">
            <div className="card-body p-4">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div>
                  <h5 className="fw-bold text-muted mb-1">
                    Tình trạng lịch hẹn
                  </h5>
                  <small className="text-muted">
                    Tổng quan khả năng tiếp nhận
                  </small>
                </div>

                <div className="d-flex gap-3">
                  <div className="text-end">
                    <div
                      className="fw-bold fs-5"
                      style={{ color: "#c4ad5bff" }}
                    >
                      {busyFree.booked}
                    </div>
                    <small className="text-muted" style={{ fontSize: "12px" }}>
                      Đã đặt
                    </small>
                  </div>
                  <div className="vr"></div>
                  <div className="text-end">
                    <div
                      className="fw-bold fs-5"
                      style={{ color: "#c2b278ff" }}
                    >
                      {busyFree.available}
                    </div>
                    <small className="text-muted" style={{ fontSize: "12px" }}>
                      Còn trống
                    </small>
                  </div>
                </div>
              </div>

              <div
                className="progress rounded-pill"
                style={{ height: "12px", backgroundColor: "#e9ecef" }}
              >
                <div
                  className="progress-bar rounded-pill"
                  role="progressbar"
                  style={{
                    backgroundColor: "#c4ad5bff",
                    width:
                      busyFree.booked + busyFree.available === 0
                        ? "0%"
                        : `${
                            (busyFree.booked /
                              (busyFree.booked + busyFree.available)) *
                            100
                          }%`,
                  }}
                  aria-valuenow={busyFree.booked}
                  aria-valuemin={0}
                  aria-valuemax={busyFree.booked + busyFree.available}
                ></div>
                <div
                  className="progress-bar rounded-pill ms-1"
                  role="progressbar"
                  style={{
                    backgroundColor: "#c2b278ff",
                    width:
                      busyFree.booked + busyFree.available === 0
                        ? "100%"
                        : `${
                            (busyFree.available /
                              (busyFree.booked + busyFree.available)) *
                            100
                          }%`,
                  }}
                ></div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-12">
          <div className="card shadow-sm border-0 h-100 rounded-3">
            <div className="card-header bg-white pt-3 pb-2 d-flex justify-content-between align-items-center">
              <div className="d-flex align-items-center gap-2">
                <div>
                  <h6 className="text-muted">Các buổi đã hoàn thành</h6>
                </div>
              </div>
              <div className="text-end">
                <h3 className="fw-bold text-danger mb-0">{workingHours}h</h3>
                <span className="badge bg-light text-danger">Tổng giờ</span>
              </div>
            </div>

            <div className="card-body p-0">
              <div
                className="table-responsive"
                style={{ maxHeight: "250px", overflowY: "auto" }}
              >
                <table
                  className="table table-hover align-middle mb-0"
                  style={{ fontSize: "13px" }}
                >
                  <thead className="table-light sticky-top">
                    <tr>
                      <th className="ps-3 py-2">Thời gian</th>
                      <th className="py-2">Nội dung</th>
                      <th className="text-end pe-3 py-2">Thời lượng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {completedSessions.length > 0 ? (
                      completedSessions.map((session) => {
                        const duration = getSessionDuration(session);
                        return (
                          <tr key={session.id}>
                            <td className="ps-3">
                              <div className="fw-bold text-dark">
                                Ngày{" "}
                                {new Date(
                                  session.appointment_time
                                ).toLocaleDateString("vi-VN", {
                                  day: "2-digit",
                                  month: "2-digit",
                                })}
                              </div>
                              <small className="text-muted">
                                {new Date(
                                  session.appointment_time
                                ).toLocaleTimeString("vi-VN", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </small>
                            </td>
                            <td>
                              <div
                                className="fw-semibold text-truncate"
                                style={{ maxWidth: "180px" }}
                                title={session.topic}
                              >
                                {session.topic || "Không có chủ đề"}
                              </div>
                              <div className="d-flex gap-1 mt-1">
                                {session.type === "mentor_session" ? (
                                  <span
                                    className="badge bg-info-subtle text-info border border-info-subtle"
                                    style={{ fontSize: "10px" }}
                                  >
                                    Cố vấn nhóm
                                  </span>
                                ) : (
                                  <span
                                    className="badge bg-primary-subtle text-primary border border-primary-subtle"
                                    style={{ fontSize: "10px" }}
                                  >
                                    Tư vấn 1-1
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="text-end pe-3">
                              <span className="fw-bold text-success">
                                +{duration.toFixed(1)}h
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="3" className="text-center text-muted py-4">
                          Chưa có hoạt động nào được ghi nhận.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card shadow-sm border-0 rounded-3">
            <div className="card-header bg-success text-white fw-bold d-flex justify-content-between align-items-center">
              <span>Thống kê lịch hẹn</span>
              <select
                className="form-select form-select-sm w-auto"
                value={apptChartType}
                onChange={(e) => setApptChartType(e.target.value)}
              >
                <option value="line">Theo ngày</option>
                <option value="pie">Theo trạng thái</option>
              </select>
            </div>
            <div
              className="card-body d-flex justify-content-center"
              style={{ minHeight: 200 }}
            >
              {apptChartType === "line" && lineData && (
                <Line
                  id="apptLineChart"
                  data={lineData}
                  options={{ ...chartOptions, maintainAspectRatio: false }}
                />
              )}
              {apptChartType === "pie" && pieData && (
                <Pie
                  id="apptPieChart"
                  data={pieData}
                  options={{ ...chartOptions, maintainAspectRatio: false }}
                />
              )}
              {!lineData && !pieData && (
                <div className="text-center text-muted py-5">
                  Đang tải dữ liệu...
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card shadow-sm border-0 rounded-3">
            <div className="card-header bg-danger text-white fw-bold d-flex justify-content-between align-items-center">
              <span>Thống kê kết nối</span>
              <select
                className="form-select form-select-sm w-auto"
                value={connChartType}
                onChange={(e) => setConnChartType(e.target.value)}
              >
                <option value="line">Theo ngày</option>
                <option value="pie">Theo trạng thái</option>
              </select>
            </div>
            <div
              className="card-body d-flex justify-content-center"
              style={{ minHeight: 200 }}
            >
              {connChartType === "line" && connLineData && (
                <Line
                  id="lineChart"
                  data={connLineData}
                  options={{ ...chartOptions, maintainAspectRatio: false }}
                />
              )}
              {connChartType === "pie" && connPieData && (
                <Pie
                  id="pieChart"
                  data={connPieData}
                  options={{ ...chartOptions, maintainAspectRatio: false }}
                />
              )}
              {!connLineData && !connPieData && (
                <div className="text-center text-muted py-5">
                  Đang tải dữ liệu...
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-12">
          <div className="card shadow-sm border-0">
            <div
              className="card-header d-flex justify-content-between align-items-center text-white fw-bold"
              style={{ backgroundColor: "#d59d3cff" }}
            >
              <span>Thống kê buổi cố vấn</span>
              <select
                className="form-select form-select-sm w-auto"
                value={mentorChartType}
                onChange={(e) => setMentorChartType(e.target.value)}
              >
                <option value="weekly">Theo tuần</option>
                <option value="monthly">Theo tháng</option>
              </select>
            </div>
            <div className="card-body" style={{ minHeight: 250 }}>
              <Line
                id="mentorWeeklyChart"
                data={{
                  labels:
                    mentorChartType === "weekly"
                      ? weeklySessionsData.labels
                      : monthlySessionsData.labels,
                  datasets: [
                    {
                      label: "Số buổi cố vấn",
                      data:
                        mentorChartType === "weekly"
                          ? weeklySessionsData.data
                          : monthlySessionsData.data,
                      fill: true,
                      backgroundColor: "rgba(255, 206, 86, 0.2)",
                      borderColor: "rgba(255, 206, 86, 1)",
                      tension: 0.4,
                    },
                  ],
                }}
                options={{ ...chartOptions, maintainAspectRatio: false }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
