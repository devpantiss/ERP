import { useLocation } from "react-router-dom";

export default function WorkspacePage({ children }) {
  const { pathname } = useLocation();
  const segments = pathname.split("/").filter(Boolean);
  const isOverview = segments.length < 2 || segments.at(-1) === "dashboard";

  return (
    <div className={`workspace-page-body${isOverview ? "" : " workspace-inner-page"}`}>
      {children}
    </div>
  );
}
