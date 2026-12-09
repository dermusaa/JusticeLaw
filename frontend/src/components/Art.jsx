// Photographs extracted from the JusticeLaw design reference (see reference-assets/ASSET_GUIDE.md).
// Files live in public/images/; BASE_URL keeps paths correct under the GitHub Pages base (/JusticeLaw/).
const src = (file) => `${import.meta.env.BASE_URL}images/${file}`;

function Photo({ file, alt, w, h, className = "", eager = false }) {
  return (
    <picture className="photo-source">
      <source type="image/webp" srcSet={src(file.replace(/\.png$/, ".webp"))} />
      <img
        src={src(file)} alt={alt} width={w} height={h} className={`photo ${className}`}
        loading={eager ? "eager" : "lazy"} decoding="async" {...(eager ? { fetchpriority: "high" } : {})}
      />
    </picture>
  );
}

export function HeroArt() {
  return (
    <div className="art-scene">
      <Photo file="library-background.png" alt="" w={111} h={150} className="art-bg" eager />
      <Photo file="lady-justice.png" alt="Bronze Lady Justice statue holding scales in a dark law library" w={266} h={271} className="art-hero" eager />
    </div>
  );
}

// Admin "Portrait style" options a/b/c map to the three demo lawyer photos.
const portraits = { a: "omar-al-hassan.png", b: "lina-al-khatib.png", c: "khaled-mansour.png" };
export function Portrait({ variant = "a", label = "Lawyer portrait" }) {
  return <Photo file={portraits[variant] || portraits.a} alt={label} w={134} h={123} className="art-cover" />;
}

export function GavelArt({ label = "Judge's gavel on a sound block" }) {
  return <Photo file="criminal-law-gavel.png" alt={label} w={134} h={64} className="art-cover" />;
}
export function HouseArt({ label = "Miniature house model and keys" }) {
  return <Photo file="real-estate-house.png" alt={label} w={136} h={64} className="art-cover" />;
}
export function HandshakeArt({ label = "Business handshake" }) {
  return <Photo file="business-handshake.png" alt={label} w={135} h={64} className="art-cover" />;
}

export function ConsultArt() {
  return (
    <div className="art-scene">
      <Photo file="library-background.png" alt="" w={111} h={150} className="art-bg dim" />
      <Photo file="consultation-gavel.png" alt="Judge's gavel on a wooden table" w={109} h={109} className="art-gavel" />
    </div>
  );
}

export function ColumnsArt({ label = "Classical courthouse column" }) {
  return <Photo file="courthouse-column.png" alt={label} w={152} h={261} className="art-column" />;
}
