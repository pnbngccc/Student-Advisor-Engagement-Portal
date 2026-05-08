import Footer from "../../components/Footer/Footer";
import Navbar from "../../components/Navbar/Nav";
import ProfilePage from "./components/ProfilePage";
import "../../layout.css";

function ProfileSV() {
  return (
    <div className="app-container-single-page">
      <Navbar />
      <main className="main-content-single-page">
        <ProfilePage />
      </main>
      <Footer />
    </div>
  );
}

export default ProfileSV;
