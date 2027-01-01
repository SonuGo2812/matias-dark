// Used by the pages and, after the build, by scripts/page-html.mjs
import { toolsData } from "./toolsData.js";

export const SITE_URL = "https://www.nexastudio.live";

export const pageMeta = {
  "/": {
    title: "Sonu Goswami | Website Developer in Jodhpur - Nexa Studio",
    description:
      "Sonu Goswami is a website developer in Jodhpur, Rajasthan, building fast, responsive WordPress, Shopify and custom websites for businesses in India and worldwide.",
  },
  "/portfolio": {
    title: "Portfolio & Client Projects | Sonu Goswami - Nexa Studio Jodhpur",
    description:
      "Website projects by Sonu Goswami: WordPress, Shopify and custom websites for clinics, coaches, manufacturers and online stores.",
  },
  "/tools": {
    title: "Custom Web Tools & Software Store | Nexa Studio - Sonu Goswami",
    description:
      "Website tools built by Nexa Studio: Chat Pilot, an AI assistant for WordPress, and Sentinel Security, a server-level malware watchdog. 14-day free trial.",
  },
  "/contact": {
    title: "Contact Sonu Goswami | Website Developer in Jodhpur - Nexa Studio",
    description:
      "Need a website? Send your requirement to Sonu Goswami, website developer in Jodhpur, Rajasthan, working with clients in India and worldwide.",
  },
  ...Object.fromEntries(
    toolsData.map(({ slug, name, tagline }) => [
      `/tools/${slug}`,
      { title: `${name} | Nexa Studio`, description: `${tagline}. 14-day free trial.` },
    ])
  ),
};

export const notFoundMeta = {
  title: "Page Not Found | Nexa Studio",
  description: "This page does not exist.",
};

export const canonicalFor = (path) => `${SITE_URL}${path}`;
