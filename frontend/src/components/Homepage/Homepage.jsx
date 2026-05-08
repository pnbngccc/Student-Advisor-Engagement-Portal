import Hero from "../Header/Header";
import AdvisorsSection from "../AdvisorSection/AdvisorSection";
import BookingSection from "../BookingSection/BookingSection";
import Features from "../Feature/Feature";
import "../../layout.css";
import CallToAction from "../CTA/CTA";
import Footer from "../Footer/Footer";
import Navbar from "../Navbar/Nav";
import Chatbot from "../Chatbot/Chatbot";
import MyMentor from "../MyMentor/MyMentor";
function Homepage() {
  return (
    <div>
      <>
        <Navbar />
        <Hero />
        <AdvisorsSection />
        <BookingSection />
        <Features />
        <MyMentor />
        <CallToAction />

        <Chatbot />
        <Footer />
      </>
    </div>
  );
}

export default Homepage;
