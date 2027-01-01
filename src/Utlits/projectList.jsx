import almostKoachHome from "../assets/img/project/almostkoach-home.webp";
import attainMedspaHome from "../assets/img/project/attainmedspa-home.webp";
import blueEssenceHome from "../assets/img/project/blueessencewater-home.webp";
import darkHorseHome from "../assets/img/project/darkhorsediesel-home.webp";
import drShikhaHome from "../assets/img/project/drshikha-home.webp";
import futuraHome from "../assets/img/project/futurausa-home.webp";
import growbizonHome from "../assets/img/project/growbizon-home.webp";
import tescoSpaceHome from "../assets/img/project/tesco-space-home.webp";
import ynsculptHome from "../assets/img/project/ynsculpt-home.webp";

export const projectList = [
  {
    id: 1,
    image: futuraHome,
    imageHeight: 354,
    heading: "Futura USA",
    subHeading: "Architectural Metals Website",
    projectUrl: "https://futurausa.com/",
    category: ["wordpress", "all"],
    showOnHome: true,
  },
  {
    id: 2,
    image: growbizonHome,
    heading: "Grow Bizon",
    subHeading: "AI Growth Systems Website",
    projectUrl: "https://growbizon.com/",
    category: ["wordpress", "all"],
    showOnHome: true,
  },
  {
    id: 3,
    image: tescoSpaceHome,
    heading: "Tech Staff Connect",
    subHeading: "Digital Solutions Website",
    projectUrl: "https://tesco.space/",
    category: ["wordpress", "all"],
    showOnHome: true,
  },
  {
    id: 4,
    image: ynsculptHome,
    heading: "YNSculpt Academy",
    subHeading: "Dermatosurgery Academy Website",
    projectUrl: "https://ynsculpt.com/",
    category: ["wordpress", "all"],
    showOnHome: true,
  },
  {
    id: 5,
    image: almostKoachHome,
    heading: "Almost Koach",
    subHeading: "Life Coaching Website",
    projectUrl: "https://almostkoach.com/",
    category: ["wordpress", "all"],
    showOnHome: true,
  },
  {
    id: 6,
    image: drShikhaHome,
    heading: "Matrutva Fertility & IVF",
    subHeading: "Fertility Clinic Website",
    projectUrl: "https://drshikhatandon.in/",
    category: ["wordpress", "all"],
    showOnHome: true,
  },
  {
    id: 7,
    image: darkHorseHome,
    heading: "Dark Horse Diesel",
    subHeading: "Remanufactured Engines & Truck Repair",
    projectUrl: "https://darkhorsedieselusa.com/",
    category: ["shopify", "all"],
  },
  {
    id: 8,
    image: attainMedspaHome,
    heading: "Attain Skincare",
    subHeading: "Beauty Essentials Shopify Store",
    projectUrl: "https://shop.attainmedspa.com/",
    category: ["shopify", "all"],
  },
  {
    id: 9,
    image: blueEssenceHome,
    heading: "Blue Essence Water",
    subHeading: "Water Filtration Shopify Store",
    projectUrl: "https://blueessencewater.com/",
    category: ["shopify", "all"],
  },
];

export const homeProjectList = projectList.filter(({ showOnHome }) => showOnHome);

export const imagesList = [
  futuraHome,
  growbizonHome,
  tescoSpaceHome,
  ynsculptHome,
  almostKoachHome,
  drShikhaHome,
  darkHorseHome,
  attainMedspaHome,
  blueEssenceHome,
];
