import { PanelsTopLeft } from "lucide-react";

export default function PageHeading({ title, description, eyebrow = "Workspace overview", children }) {
  return (
    <header className="workspace-heading">
      <span className="workspace-heading-symbol" aria-hidden="true"><PanelsTopLeft size={24} strokeWidth={1.5} /></span>
      <div className="workspace-heading-copy">
        <p className="workspace-heading-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {description && <p className="workspace-heading-description">{description}</p>}
      </div>
      {children && <div className="workspace-heading-actions">{children}</div>}
    </header>
  );
}
