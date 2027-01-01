import { useCallback, useEffect, useRef, useState } from "react";

export function useImagePreviews(limit) {
  const [images,setImages] = useState([]);
  const urls = useRef(new Set());
  useEffect(() => {
    const active = new Set(images.map(image => image.preview));
    for (const url of urls.current) {
      if (!active.has(url)) { URL.revokeObjectURL(url); urls.current.delete(url); }
    }
  }, [images]);
  useEffect(() => {
    const allocated = urls.current;
    return () => { for (const url of allocated) URL.revokeObjectURL(url); allocated.clear(); };
  }, []);
  const onDrop = useCallback(files => {
    const additions = files.map(file => {
      const preview = URL.createObjectURL(file);
      urls.current.add(preview);
      return { file, preview };
    });
    setImages(previous => [...previous,...additions].slice(0,limit));
  }, [limit]);
  return {images,setImages,onDrop};
}
