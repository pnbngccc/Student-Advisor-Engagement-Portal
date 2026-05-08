import Footer from "../../components/Footer/Footer";
import Navbar from "../../components/Navbar/Nav";
import FeedbackPage from "./components/FeedbackPage";

function Feedback_Page() {
  return (
    <div className="app-container-single-page">
      <Navbar />
      <main className="main-content-single-page">
        <FeedbackPage />
      </main>
      <Footer />
    </div>
  );
}

export default Feedback_Page;
