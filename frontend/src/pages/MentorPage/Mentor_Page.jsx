import Footer from "../../components/Footer/Footer";
import Navbar from "../../components/Navbar/Nav";
import MentorPage from "./components/MentorPage";

function Mentor() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />

      <main className="flex-fill">
        <MentorPage />
      </main>

      <Footer />
    </div>
  );
}

export default Mentor;
