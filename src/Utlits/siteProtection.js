const blockedKeyCombos = new Set(["I", "J", "C"]);

const isBlockedShortcut = (event) => {
  const key = event.key.toUpperCase();
  const usesMeta = event.metaKey || event.ctrlKey;

  if (key === "F12") {
    return true;
  }

  if (!usesMeta) {
    return false;
  }

  if (event.shiftKey && blockedKeyCombos.has(key)) {
    return true;
  }

  return key === "U";
};

export const initSiteProtection = () => {
  if (!import.meta.env.PROD) {
    return () => {};
  }

  const handleContextMenu = (event) => {
    event.preventDefault();
  };

  const handleKeyDown = (event) => {
    if (isBlockedShortcut(event)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  document.addEventListener("contextmenu", handleContextMenu);
  document.addEventListener("keydown", handleKeyDown, true);

  return () => {
    document.removeEventListener("contextmenu", handleContextMenu);
    document.removeEventListener("keydown", handleKeyDown, true);
  };
};
