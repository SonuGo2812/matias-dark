import React, { useState } from "react";
import usePageMeta from "../../Utlits/usePageMeta";

import { imagesList, projectList } from "../../Utlits/projectList";
import PageHeader from "../../Components/Shared/PageHeader/PageHeader";
import WorkeProcess from "../../Components/WorkeProcess/WorkeProcess";
import ProjectCard from "../../Components/Shared/ProjectCard/ProjectCard";
import Lightbox from "../../Components/Shared/LightBox/LightBox";
import { ScrollRestoration } from "react-router-dom";

const Protfolio = () => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentId, setCurrentId] = useState(0);

  usePageMeta("/portfolio");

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
            <div className="tabcontents project__wrapone">
              {projectList.map(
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
