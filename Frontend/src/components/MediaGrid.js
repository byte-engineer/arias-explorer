export default function MediaGrid({ items, onOpen }) {
    if (!items || items.length === 0) return <p>No files in this folder.</p>;

    const isPreviewable = (kind) => kind === "image" || kind === "video";

    return (
        <div className="image-grid">
            {items.map((it, idx) => (
                <div className="image-card" key={it.url || `${it.name}-${idx}`}>
                    {it.kind === "image" ? (
                        <img
                            src={it.url}
                            alt={it.name}
                            loading="lazy"
                            onClick={() => isPreviewable(it.kind) && onOpen && onOpen(idx, items)}
                            style={{ cursor: isPreviewable(it.kind) ? "zoom-in" : "default" }}
                        />
                    ) : it.kind === "video" ? (
                        <video
                            src={it.url}
                            onClick={() => isPreviewable(it.kind) && onOpen && onOpen(idx, items)}
                            style={{ width: "100%", height: 220, objectFit: "cover", cursor: "zoom-in" }}
                            muted
                        />
                    ) : (
                        <div className="doc-tile">
                            <div className="doc-ext">{(it.name.split(".").pop() || "").toUpperCase()}</div>
                            <a className="doc-open" href={it.url} target="_blank" rel="noreferrer">Open</a>
                            <a className="doc-download" href={it.url} download>Download</a>
                        </div>
                    )}
                    <p title={it.name}>
                        {it.name.replace(/\.[^/.]+$/, "")}
                    </p>
                </div>
            ))}
        </div>
    );
}
