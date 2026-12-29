import SiteHead from "../Components/Shared/SiteHead";
import { Outlet, ScrollRestoration } from "react-router";

import { ToastContainer } from "react-toastify";
import Container from "../Components/Shared/Container";
import Navbar from "../Components/Shared/Navbar";
import Footer from "../Components/Shared/Footer";

const MainLayout = () => {
  return (
    <Container>
      <div className="flex flex-col min-h-screen">
        <SiteHead />
        <a className="skip-content" href="#main-content">Skip to content</a>
        <Navbar />

        {/*  Main Content Area */}

        <div id="main-content" tabIndex={-1} className="min-w-0 flex-1"><Outlet /></div>
        <ScrollRestoration />

        {/*  Footer */}
        <Footer />

        {/* Global Toast Container for notifications */}
        <ToastContainer position="bottom-right" autoClose={3000} />
      </div>
    </Container>
  );
};

export default MainLayout;
