import almostKoachHome from "../assets/img/project/almostkoach-home.webp";
import drShikhaHome from "../assets/img/project/drshikha-home.webp";
import futuraHome from "../assets/img/project/futurausa-home.webp";
import growbizonHome from "../assets/img/project/growbizon-home.webp";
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
];

export const homeProjectList = projectList.filter(({ showOnHome }) => showOnHome);

export const imagesList = [
  futuraHome,
  growbizonHome,
  ynsculptHome,
  almostKoachHome,
  drShikhaHome,
];
