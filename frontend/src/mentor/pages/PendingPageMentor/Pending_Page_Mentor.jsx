import React from "react";
import Navbar from "../../../components/Navbar/Nav";
import Footer from "../../../components/Footer/Footer";
import PendingSubTopicPage from "./components/PendingPageMentor";

function Pending_Page() {
  return (
    <>
      <Navbar />

      <PendingSubTopicPage />
      <Footer />
    </>
  );
}

export default Pending_Page;
