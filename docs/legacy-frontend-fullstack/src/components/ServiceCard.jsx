import { Link } from "react-router-dom";

export default function ServiceCard({ area }) {
  const Icon = area.icon;
  return (
    <Link to={`/services#${area.slug}`} className="card service-card" data-card>
      <Icon size={34} strokeWidth={1.4} />
      <h3>{area.name}</h3>
      <p>{area.summary}</p>
    </Link>
  );
}
