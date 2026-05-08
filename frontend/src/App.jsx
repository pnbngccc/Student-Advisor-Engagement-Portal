import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { Suspense, useEffect } from "react";

import Homepage from "./components/Homepage/Homepage";
import Mentor from "./pages/MentorPage/Mentor_Page";
import FAQ from "./pages/FAQPage/FAQ_Page";
import Booking from "./pages/BookingPage/Booking_Page";
import Signin from "./components/Signin/Login";

import Forum from "./pages/ForumPage/Forum_Page";
import ForumDetail from "./pages/ForumDetailPage/Forum_Detail_Page";
import ProfileSV from "./pages/ProfilePage/Profile_Page";
import BookingHistory from "./pages/BookingHistory/Booking_History";
import HomepageAdmin from "./admin/components/HomepageAdmin/HomepageAdmin";
import Mentor_Page from "./admin/pages/MentorPage/Mentor";
import Student_Page from "./admin/pages/StudentPage/Student";
import Topic_Page from "./admin/pages/DocumentPage/Topic";
import Post_Page from "./admin/pages/PostPage/Post";
import SettingPage from "./pages/SettingPage/SettingPage";
import Auditlog from "./admin/pages/Auditlogs/Auditlog";
import HomepageMentor from "./mentor/components/HomepageMentor/HomepageMentor";
import Header from "./mentor/components/Header/Header";

import BookingPage_Mentor from "./mentor/pages/BookingPageMentor.jsx/BookingPage_Mentor";
import MatchingPage_Mentor from "./mentor/pages/MatchingPageMentor.jsx/MatchingPage";
import MentorDetail from "./pages/MentorDetailPage/Mentor_Detail_Page";
import Inbox_Page from "./pages/InboxChat/Inbox_Page";
import Mentor_Session_Page from "./mentor/pages/MentorSessionPage/Mentor_Session_Page";
import Student_Management_Page from "./mentor/pages/StudentPage/StudentPage";
import Feedback_Page from "./pages/FeedbackPage/Feedback_Page";
import Sub_Topic_Page from "./admin/pages/SubTopicPage/Sub_Topic_Page";
import Pending_Page from "./mentor/pages/PendingPageMentor/Pending_Page_Mentor";
import Comment_Page from "./admin/pages/CommentPage/Comment_Page";
import Feedback_Detail_Page from "./pages/FeedbackDetailPage/Feedback_Detail_Page";
import SessionDetail from "./pages/SessionMentorDetail/Session_Detail";
import Schedule_Page from "./mentor/pages/SchedulePageMentor.jsx/Schedule_Page";
import { Navigate } from "react-router-dom";

function AppRoutes() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user) {
      if (location.pathname === "/signin") {
        if (user.role === "mentor") {
          navigate("/mentor-homepage", { replace: true });
        } else if (user.role === "admin") {
          navigate("/admin", { replace: true });
        } else {
          navigate("/", { replace: true });
        }
      }

      if (location.pathname === "/") {
        if (user.role === "mentor") {
          navigate("/mentor-homepage", { replace: true });
        } else if (user.role === "admin") {
          navigate("/admin", { replace: true });
        } else {
          navigate("/", { replace: true });
        }
      }
    }
  }, [location.pathname, navigate]);

  return (
    <Suspense>
      <Routes>
        <Route
          path="/"
          element={
            localStorage.getItem("user") ? (
              <Homepage />
            ) : (
              <Navigate to="/signin" replace />
            )
          }
        />
        <Route path="/mentor-page" element={<Mentor />}></Route>
        <Route path="/mentor-page/:id" element={<MentorDetail />}></Route>

        <Route path="/forum-page" element={<Forum />}></Route>
        <Route path="/forum-page/:id" element={<ForumDetail />}></Route>
        <Route path="/faq-page" element={<FAQ />}></Route>
        <Route path="/booking" element={<Booking />}></Route>
        <Route path="/profile" element={<ProfileSV />}></Route>

        <Route path="/auditlogs" element={<Auditlog />}></Route>
        <Route path="/mentor-homepage" element={<HomepageMentor />}></Route>
        <Route path="/header" element={<Header />}></Route>
        <Route path="/booking-history" element={<BookingHistory />}></Route>
        <Route path="/admin" element={<HomepageAdmin />}></Route>
        <Route path="/mentor" element={<Mentor_Page />}></Route>
        <Route path="/student" element={<Student_Page />}></Route>
        <Route path="/topic" element={<Topic_Page />}></Route>
        <Route path="/post" element={<Post_Page />}></Route>
        <Route path="/settings" element={<SettingPage />} />
        <Route path="/signin" element={<Signin />}></Route>

        <Route
          path="/appointment-mentor"
          element={<BookingPage_Mentor />}
        ></Route>
        <Route
          path="/matching-mentor"
          element={<MatchingPage_Mentor />}
        ></Route>
        <Route path="/ib-chat" element={<Inbox_Page />}></Route>

        <Route path="/session-mentor" element={<Mentor_Session_Page />}></Route>
        <Route path="/rating/:id" element={<Feedback_Page />}></Route>
        <Route path="/rating-detail" element={<Feedback_Detail_Page />}></Route>
        <Route
          path="/student-manage"
          element={<Student_Management_Page />}
        ></Route>
        <Route path="/subtopic" element={<Sub_Topic_Page />}></Route>
        <Route path="/post-pending" element={<Pending_Page />}></Route>
        <Route path="/comment-management" element={<Comment_Page />}></Route>
        <Route path="/session-detail" element={<SessionDetail />}></Route>
        <Route path="/schedule-page" element={<Schedule_Page />}></Route>
      </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
