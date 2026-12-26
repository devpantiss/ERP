import { PanelsTopLeft } from "lucide-react";

import { useLocation } from "react-router-dom";
import { ROLE_NAVIGATION } from "../Sidebars/roleNavigation";

const pageIcons = new Map(Object.values(ROLE_NAVIGATION).flat()
  .flatMap(group => group.items.flatMap(item => item.children || [item]))
  .map(item => [item.path, item.icon]));

export function HeadingSymbol({ icon }) {
  const { pathname } = useLocation();
  const Icon = icon || pageIcons.get(pathname) || PanelsTopLeft;
  return <span className="workspace-heading-symbol" aria-hidden="true"><Icon size={25} strokeWidth={1.8} /></span>;
}

export default function PageHeading({ title, description, eyebrow = "Workspace overview", children, icon }) {
  return (
    <header className="workspace-heading">
      <HeadingSymbol icon={icon} />
      <div className="workspace-heading-copy">
        <p className="workspace-heading-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {description && <p className="workspace-heading-description">{description}</p>}
      </div>
      {children && <div className="workspace-heading-actions">{children}</div>}
    </header>
  );
}
