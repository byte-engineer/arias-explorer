// src/pages/AddFile.js
import { useState, useRef, useEffect, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";
const DEFAULT_HEADERS = ["Backfilling_works", "Landscaping_works", "Settlement_works", "Final_results"];

function useQueryPlace() {
    const { search } = useLocation();
    const params = new URLSearchParams(search);
    const p = params.get("place");
    return p ? p.trim() : null;
}

export default function AddFile() {
    const [ariaNumber, setAriaNumber] = useState("");
    const [header, setHeader] = useState("");
    const [customHeader, setCustomHeader] = useState("");
    const [files, setFiles] = useState([]);
    const [status, setStatus] = useState("");
    const [busy, setBusy] = useState(false);
    const [dragOver, setDragOver] = useState(false);

    // NEW: fetched existing folder names
    const [fetchedFolders, setFetchedFolders] = useState([]);
    const [foldersLoading, setFoldersLoading] = useState(false);
    const [foldersErr, setFoldersErr] = useState("");

    const fileInputRef = useRef(null);
    const navigate = useNavigate();
    const place = useQueryPlace();

    const headerOptions = useMemo(() => {
        // Only show what exists on disk; if nothing fetched, fallback to defaults.
        const fetched = Array.from(
            new Set(
                (fetchedFolders || [])
                    .map((n) => (n || "").trim())
                    .filter(Boolean)
            )
        ).sort((a, b) => a.localeCompare(b));
        return fetched.length ? fetched : [...DEFAULT_HEADERS];
    }, [fetchedFolders]);

    const effectiveHeader =
        header === "__custom__" ? (customHeader || "").trim().replace(/\s+/g, "_") : header;

    const pickFiles = () => fileInputRef.current?.click();
    const handleFiles = (flist) => {
        const arr = Array.from(flist || []);
        if (arr.length) setFiles(arr);
    };

    const onDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
    };
    const onDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!dragOver) setDragOver(true);
    };
    const onDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragOver(false);
    };

    // NEW: fetch existing folders based on place or ariaNumber
    useEffect(() => {
        let aborted = false;

        async function loadFoldersByPlace(name) {
            setFoldersLoading(true);
            setFoldersErr("");
            try {
                const res = await fetch(`${API_BASE}/api/place/${encodeURIComponent(name)}`);
                const data = await res.json();
                if (aborted) return;
                if (!res.ok) throw new Error(data?.error || "Failed to load folders");
                const names = (data.folders || []).map((f) => f.name).filter(Boolean);
                setFetchedFolders(names);
            } catch (e) {
                if (!aborted) {
                    setFetchedFolders([]);
                    setFoldersErr(e.message || "Failed to load folders");
                }
            } finally {
                if (!aborted) setFoldersLoading(false);
            }
        }

        async function loadFoldersByAria(id) {
            setFoldersLoading(true);
            setFoldersErr("");
            try {
                const res = await fetch(`${API_BASE}/api/aria/${id}`);
                const data = await res.json();
                if (aborted) return;
                if (!res.ok) throw new Error(data?.error || "Failed to load folders");
                const names = (data.folders || []).map((f) => f.name).filter(Boolean);
                setFetchedFolders(names);
            } catch (e) {
                if (!aborted) {
                    setFetchedFolders([]);
                    setFoldersErr(e.message || "Failed to load folders");
                }
            } finally {
                if (!aborted) setFoldersLoading(false);
            }
        }

        // Priority: if place is set (query param), fetch by place
        if (place) {
            loadFoldersByPlace(place);
            return () => {
                aborted = true;
            };
        }

        // Else, if Aria number is a positive integer, fetch by aria
        const trimmed = (ariaNumber || "").trim();
        if (/^\d+$/.test(trimmed) && Number(trimmed) > 0) {
            loadFoldersByAria(trimmed);
        } else {
            // No valid target yet -> clear fetched list
            setFetchedFolders([]);
            setFoldersErr("");
            setFoldersLoading(false);
        }

        return () => {
            aborted = true;
        };
    }, [place, ariaNumber]);

    // If new folders arrive and current header is not available anymore, reset to first option
    useEffect(() => {
        if (header === "__custom__") return;
        const hasCurrent = headerOptions.some(
            (h) => h.toLowerCase() === (header || "").toLowerCase()
        );
        if (!hasCurrent) {
            if (headerOptions.length) setHeader(headerOptions[0]);
            else setHeader(""); // nothing available yet
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [headerOptions.join("|")]);

    {
        headerOptions.length > 0 && (
            <div className="hint" style={{ marginTop: 6 }}>
                {fetchedFolders.length
                    ? `Showing ${headerOptions.length} existing folder(s) from server`
                    : `No existing folders found — showing defaults`}
            </div>
        )
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setStatus("");

        if (!effectiveHeader) {
            setStatus("Please choose or type a header (folder name).");
            return;
        }
        if (!files || files.length === 0) {
            setStatus("Please select at least one file.");
            return;
        }
        if (!place && !ariaNumber.trim()) {
            setStatus("Please enter an Aria number or pass a place in the URL.");
            return;
        }

        const form = new FormData();
        form.append("header", effectiveHeader);
        for (const f of files) form.append("files", f);

        const endpoint = place
            ? `${API_BASE}/api/place/${encodeURIComponent(place)}/upload`
            : `${API_BASE}/api/aria/${ariaNumber}/upload`;

        try {
            setBusy(true);
            const res = await fetch(endpoint, { method: "POST", body: form });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || "Upload failed");

            setStatus(
                place
                    ? `Uploaded ${data.saved} file(s) to ${place}/${effectiveHeader}.`
                    : `Uploaded ${data.saved} file(s) to Aria ${ariaNumber}/${effectiveHeader}.`
            );

            setTimeout(() => {
                if (place) navigate(`/place/${encodeURIComponent(place)}`);
                else navigate(`/aria/${ariaNumber}`);
            }, 700);
        } catch (err) {
            setStatus(err.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="container">
            <div className="topbar">
                <h2 className="aria-header">Add Files</h2>
                <div className="topbar-actions">
                    <Link to="/" className="home-btn">Home</Link>
                    {place ? (
                        <Link to={`/place/${encodeURIComponent(place)}`} className="home-btn" style={{ marginLeft: 8 }}>
                            Preview {place}
                        </Link>
                    ) : (
                        <Link to={`/aria/${ariaNumber || 1}`} className="home-btn" style={{ marginLeft: 8 }}>
                            Preview Aria
                        </Link>
                    )}
                </div>
            </div>

            <form className="card" onSubmit={handleSubmit}>
                Target selector
                {!place && (
                    <label>
                        Aria number
                        <input
                            type="number"
                            min="1"
                            value={ariaNumber}
                            onChange={(e) => setAriaNumber(e.target.value)}
                            placeholder="e.g. 4"
                            required
                        />
                        {foldersLoading ? (
                            <div className="hint" aria-live="polite">Loading folders…</div>
                        ) : foldersErr ? (
                            <div className="hint" style={{ color: "#ffd1d1" }}>⚠ {foldersErr}</div>
                        ) : fetchedFolders.length > 0 ? (
                            <div className="hint">{fetchedFolders.length} existing folder(s) found.</div>
                        ) : null}
                    </label>
                )}
                {place && (
                    <div className="hint" style={{ marginBottom: 8 }}>
                        Uploading to place: <strong>{place}</strong>{" "}
                        {foldersLoading ? "• Loading folders…" : fetchedFolders.length ? `• ${fetchedFolders.length} existing` : ""}
                    </div>
                )}

                {/* Header (folder) */}
                <label>
                    Header (folder)
                    <div className="row">
                        <select value={header} onChange={(e) => setHeader(e.target.value)}>
                            {headerOptions.map((h) => (
                                <option key={h} value={h}>{h}</option>
                            ))}
                            <option value="__custom__">Add Folders…</option>
                        </select>
                        {header === "__custom__" && (
                            <input
                                type="text"
                                value={customHeader}
                                onChange={(e) => setCustomHeader(e.target.value)}
                                placeholder="Type a folder name, e.g. Extra_works"
                            />
                        )}
                    </div>
                </label>

                {/* Dropzone */}
                <div
                    className={`dropzone ${dragOver ? "dragging" : ""}`}
                    onClick={pickFiles}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && pickFiles()}
                    aria-label="Drop files here or click to choose"
                >
                    <div className="dz-inner">
                        <div className="dz-icon">+</div>
                        <div className="dz-text">
                            <strong>Drag & Drop files</strong> here, or <span className="dz-link">click to browse</span>
                            <div className="hint">Images, videos, audio, PDFs, Office docs, text…</div>
                        </div>
                    </div>
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        onChange={(e) => handleFiles(e.target.files)}
                        className="dz-input"
                        onClick={(e) => e.stopPropagation()}        // ← stop bubbling to container
                        onPointerDown={(e) => e.stopPropagation()}  // ← covers mouse/touch, extra safe
                    />
                </div>

                {/* Selected file list */}
                {files.length > 0 && (
                    <div className="filelist">
                        <div className="filelist-head">
                            {files.length} file{files.length > 1 ? "s" : ""} selected
                            <button type="button" className="small-clear" onClick={() => setFiles([])} aria-label="Clear selected files">
                                Clear
                            </button>
                        </div>
                        <ul>
                            {files.map((f, i) => (
                                <li key={i} title={f.name}>
                                    <span className="fname">{f.name}</span>
                                    <span className="fmeta">{(f.size / 1024).toFixed(1)} KB</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <button type="submit" disabled={busy}>
                    {busy ? "Uploading…" : "Upload"}
                </button>

                {status && <p className="status">{status}</p>}
            </form>
        </div>
    );
}