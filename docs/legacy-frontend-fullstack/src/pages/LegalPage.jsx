import PageHeader from "../components/PageHeader.jsx";

const TEXT = {
  privacy: ["Privacy Policy", ["This is a demonstration policy for a portfolio project.", "We store only the information you submit through forms. Passwords are hashed with Argon2id and never stored in plain text.", "Before real-world use, a lawyer must review and replace this policy to meet your jurisdiction's privacy laws."]],
  terms: ["Terms of Service", ["This is a demonstration site. Nothing here is legal advice and no attorney-client relationship is created by using it.", "Do not submit real confidential or personal legal information to a demo deployment.", "Replace these terms with reviewed, jurisdiction-specific terms before real use."]],
};
export default function LegalPage({ kind }) {
  const [title, paras] = TEXT[kind];
  return (<><PageHeader title={title} /><section className="section"><div className="container narrow">{paras.map((p) => <p key={p} className="muted">{p}</p>)}</div></section></>);
}
