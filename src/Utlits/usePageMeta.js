import { useEffect } from "react";
import { canonicalFor, notFoundMeta, pageMeta } from "./pageMeta";

// Keeps the head in step when the visitor moves between pages without a reload
const usePageMeta = (path) => {
  useEffect(() => {
    const meta = pageMeta[path];
    const { title, description } = meta || notFoundMeta;

    document.title = title;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", description);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!meta) {
      canonical?.remove();
      return;
    }
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalFor(path);
  }, [path]);
};

export default usePageMeta;
