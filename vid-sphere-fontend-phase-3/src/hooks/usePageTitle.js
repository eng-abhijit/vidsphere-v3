import { useEffect } from "react";

const usePageTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} • VidSphere` : "VidSphere";
  }, [title]);
};

export default usePageTitle;
