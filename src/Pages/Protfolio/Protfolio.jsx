import React, { useState } from "react";
import usePageMeta from "../../Utlits/usePageMeta";

import { imagesList, projectList } from "../../Utlits/projectList";
import PageHeader from "../../Components/Shared/PageHeader/PageHeader";
import WorkeProcess from "../../Components/WorkeProcess/WorkeProcess";
import ProjectCard from "../../Components/Shared/ProjectCard/ProjectCard";
import Lightbox from "../../Components/Shared/LightBox/LightBox";
import { ScrollRestoration } from "react-router-dom";

const categoryList = [
  {
    id: 1,
    categoryName: "All",
    value: "all",
  },
  {
    id: 2,
    categoryName: "WordPress",
    value: "wordpress",
  },
  {
    id: 3,
    categoryName: "Shopify",
    value: "shopify",
  },
];

const Protfolio = () => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentId, setCurrentId] = useState(0);
  const [currentCategory, setCurrentCategory] = useState("all");

  usePageMeta("/portfolio");

  const filterProject =
    currentCategory === "all"
      ? projectList
      : projectList.filter((project) =>
          project.category.includes(currentCategory)
        );

  const openLightbox = (index) => {
    setCurrentId(index);
    setLightboxOpen(true);
  };

  return (
    <>
      <PageHeader heading={"My Work & Portfolio"} page="Work" />
      <section className="project__section pb-120">
        <div className="container">
          <div className="singletab protfolio__filter">
            <ul
              className="tablinks"
              data-aos="fade-down"
              data-aos-duration="2000"
            >
              {categoryList.map(({ id, categoryName, value }) => (
                <li
                  key={id}
                  className={`nav-links ${
                    currentCategory === value ? "active" : ""
                  } `}
                >
                  <button
                    className="tablink"
                    onClick={() => setCurrentCategory(value)}
                  >
                    {categoryName}
                  </button>
                </li>
              ))}
            </ul>
            <div className="tabcontents project__wrapone">
              {filterProject.map(
                ({ heading, id, image, imageHeight, projectUrl, subHeading }, index) => (
                  <ProjectCard
                    key={id}
                    image={image}
                    imageHeight={imageHeight}
                    heading={heading}
                    subHeading={subHeading}
                    projectUrl={projectUrl}
                    openLightbox={openLightbox}
                    index={index}
                  />
                )
              )}
            </div>
          </div>
        </div>
        {lightboxOpen && (
          <Lightbox
            images={imagesList}
            setLightboxOpen={setLightboxOpen}
            currentId={currentId}
          />
        )}
      </section>
      <WorkeProcess />
      <ScrollRestoration />
    </>
  );
};

export default Protfolio;
