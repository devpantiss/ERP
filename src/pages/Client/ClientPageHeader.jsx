import { ArrowUpRight, FolderOpen } from "lucide-react";
import { Link } from "react-router-dom";
import PageHeading from "../../components/common/PageHeading";

export default function ClientPageHeader({ eyebrow, title, description, action }) {
  return <PageHeading title={title} description={description} eyebrow={eyebrow}>{action && <Link to={action.to} className="client-button client-button-secondary">{action.label}<ArrowUpRight size={16} aria-hidden="true" /></Link>}</PageHeading>;
}

export function ClientEmptyState() {
  return <section className="client-empty-state"><FolderOpen size={32} aria-hidden="true" /><h2>No projects assigned</h2><p>Your Pantiss project administrator can connect your organization’s programs. Once assigned, they will appear here.</p></section>;
}
