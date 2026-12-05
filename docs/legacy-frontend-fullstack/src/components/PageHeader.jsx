export default function PageHeader({ eyebrow = "JusticeLaw", title, lead }) {
  return (
    <header className="page-header"><div className="container">
      <p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{lead && <p className="lead">{lead}</p>}
    </div></header>
  );
}
