import { useEffect, useCallback } from "react";

export default function MediaModal({ open, items, index, onClose, onPrev, onNext }) {
    const handleKey = useCallback((e) => {
        if (!open) return;
        if (e.key === "Escape") onClose();
        if (e.key === "ArrowLeft") onPrev();
        if (e.key === "ArrowRight") onNext();
    }, [open, onClose, onPrev, onNext]);

    useEffect(() => {
        document.addEventListener("keydown", handleKey);
        return () => document.removeEventListener("keydown", handleKey);
    }, [handleKey]);

    if (!open || !items || items.length === 0) return null;
    const file = items[index];

    const isImage = file.kind === "image";
    const isVideo = file.kind === "video";

    return (
        <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                {isImage && <img src={file.url} alt={file.name} className="modal-image" />}
                {isVideo && <video src={file.url} className="modal-image" controls autoPlay />}

                {!isImage && !isVideo && (
                    <div className="modal-caption">
                        This file type can’t be previewed here.{" "}
                        <a href={file.url} target="_blank" rel="noreferrer">Open in new tab</a>
                        {" "}or{" "}
                        <a href={file.url} download>Download</a>.
                    </div>
                )}

                <div className="modal-caption">{file.name}</div>

                <button className="modal-nav left" onClick={onPrev} aria-label="Previous">‹</button>
                <button className="modal-nav right" onClick={onNext} aria-label="Next">›</button>
                <button className="modal-close" onClick={onClose} aria-label="Close">×</button>
            </div>
        </div>
    );
}
