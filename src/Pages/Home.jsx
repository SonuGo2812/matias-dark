import React, { useEffect } from "react";
import { ScrollRestoration } from "react-router-dom";

import { serviceLabels, statsLabels } from "../Utlits/marqueeItems";
import About from "../Components/About/About";
import Projects from "../Components/Projects/Projects";
import FeaturedTools from "../Components/Tools/FeaturedTools";
import Metting from "../Components/Metting/Metting";
import Services from "../Components/Services/Services";
import WorkeProcess from "../Components/WorkeProcess/WorkeProcess";
import MarqueeWapper from "../Components/Shared/Marquee/MarqueeWapper";
import Awards from "../Components/About/Awards";

const Home = () => {
  useEffect(() => {
    document.title = "Sonu Goswami | Website Developer in Jodhpur - Nexa Studio";
  }, []);

  return (
    <>
      <MarqueeWapper direction="left" labels={serviceLabels} />
      <About />
      <MarqueeWapper direction="right" labels={statsLabels} />
      <Awards />
      <Projects />
      <FeaturedTools />
      <Metting />
      <Services isHeading={true} />
      <WorkeProcess />
      <ScrollRestoration />
    </>
  );
};

export default Home;
