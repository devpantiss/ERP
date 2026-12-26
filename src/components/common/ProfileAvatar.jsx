import { useState } from "react";

export default function ProfileAvatar({ name, src }) {
  const [failed, setFailed] = useState(null);
  if (src && src !== failed) {
    return <img className="profile-photo" src={src} alt="" onError={() => setFailed(src)} />;
  }
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("");
  return <span className="profile-initials crest-icon" aria-hidden="true">{initials}</span>;
}
