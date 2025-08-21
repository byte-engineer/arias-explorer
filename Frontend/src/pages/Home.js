import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

export default function Home() {
  const [value, setValue] = useState("");
  const navigate = useNavigate();

  const go = () => {
    const v = (value || "").trim();
    if (!v) return;
    if (/^\d+$/.test(v)) navigate(`/aria/${v}`);       // only digits -> Aria number
    else navigate(`/place/${encodeURIComponent(v)}`);   // otherwise -> Place name
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      go();
    }
  };

  return (
    <div className="home">
      <h1>Aria Explorer</h1>
      <div>
        <p className="muted">Type an Aria number (e.g. 4) or a Place name (e.g. mosque, park, siteA).</p>

        <input
          className="home-input slim"
          type="text"
          placeholder="e.g. 4  or  mosque"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
        />

        <div className="home-buttons">
          <Link to="/add" className="icon-btn square" aria-label="Add Files">
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </Link>
          <button onClick={go} className="primary-btn">Open</button>
        </div>

        <div style={{ marginTop: 18, display: "flex", gap: 10, justifyContent: "center" }}>
        </div>
      </div>
    </div>
  );
}
