import React from "react";
import Navbar from "../../../components/Navbar/Nav";
import Footer from "../../../components/Footer/Footer";
import StudentManagement from "./components/Student_Page";

function Student_Management_Page() {
  return (
    <>
      <Navbar />

      <StudentManagement />

      <Footer />
    </>
  );
}

export default Student_Management_Page;
