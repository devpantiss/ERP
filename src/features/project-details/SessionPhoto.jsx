import { useEffect, useState } from "react";

export default function SessionPhoto({ file, alt, className }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return url && <img src={url} alt={alt} className={className} />;
}
