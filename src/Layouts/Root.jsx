import React from "react";
import Header from "../Components/Shared/Header/Header";
import Footer from "../Components/Shared/Footer/Footer";
import { Outlet, useLocation } from "react-router-dom";
import Banner from "../Components/Banner/Banner";
import CartDrawer from "../Components/Cart/CartDrawer";
import NexaChatBridge from "../Components/LiveChat/NexaChatBridge";

const Root = () => {
  const location = useLocation();

  return (
    <>
      {location.pathname === "/" ? (
        <div className={`banner__section`}>
          <Header />
          <Banner />
        </div>
      ) : (
        <Header />
      )}

      <main id="main-content">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <NexaChatBridge />
    </>
  );
};

export default Root;
