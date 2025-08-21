import { useParams, Link } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import MediaGrid from "../components/MediaGrid";
import MediaModal from "../components/MediaModal";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";

export default function AriaPage() {
  const { id } = useParams();
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let cancel = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_BASE}/api/aria/${id}`);
        if (!res.ok) throw new Error("Aria not found");
        const data = await res.json();
        if (!cancel) {
          setFolders(data.folders || []);
          setLoading(false);
        }
      } catch (e) {
        if (!cancel) {
          setError(e.message);
          setLoading(false);
        }
      }
    })();
    return () => { cancel = true; };
  }, [id]);

  const openModal = useCallback((i, arr) => {
    setItems(arr || []);
    setIndex(i || 0);
    setOpen(true);
  }, []);
  const closeModal = useCallback(() => setOpen(false), []);
  const prev = useCallback(() => setIndex((i) => (i - 1 + items.length) % items.length), [items.length]);
  const next = useCallback(() => setIndex((i) => (i + 1) % items.length), [items.length]);

  if (loading) return <div className="container"><p>Loading Aria #{id}...</p></div>;
  if (error) {
    return (
      <div className="notfound">
        <h1>Aria Not Found</h1>
        <p>The aria with ID <strong>#{id}</strong> does not exist.</p>
        <Link to="/" className="home-btn">Go Back Home</Link>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="topbar">
        <h2 className="aria-header">Aria #{id}</h2>
        <div className="topbar-actions">
          <Link to="/" className="home-btn">Home</Link>
          <Link to={`/add`} className="home-btn" style={{ marginLeft: 8 }}>Add Files</Link>
        </div>
      </div>

      {folders.map((folder) => (
        <div key={folder.name}>
          <h3 className="folder-header">{folder.name}</h3>
          <MediaGrid items={folder.items} onOpen={openModal} />
          <hr />
        </div>
      ))}

      <MediaModal open={open} items={items} index={index} onClose={closeModal} onPrev={prev} onNext={next} />
    </div>
  );
}
