import React from "react";
import { Link } from "react-router-dom";
import PageHeader from "../Components/Shared/PageHeader/PageHeader";
import usePageMeta from "../Utlits/usePageMeta";

const NotFound = () => {
  usePageMeta(null);

  return (
    <>
      <PageHeader heading={"Page Not Found"} page="404" />
      <section className="pb-120">
        <div className="container text-center">
          <p className="pra mb-4">
            This page does not exist or has moved.
          </p>
          <div className="d-flex justify-content-center flex-wrap gap-3">
            <Link to="/" className="cmn--btn fw-500">
              Back to Home
            </Link>
            <Link to="/portfolio" className="cmn--btn fw-500">
              View Work
            </Link>
          </div>
        </div>
      </section>
    </>
  );
};

export default NotFound;
