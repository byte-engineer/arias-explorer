import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import AriaPage from "./pages/AriaPage";
import PlacePage from "./pages/PlacePage";
import AddFile from "./pages/AddFile";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />

        {/* Dynamic place page: /place/:name */}
        <Route path="/place/:name" element={<PlacePage />} />

        {/* Backward-compatible fixed names (optional) */}
        <Route path="/mosque" element={<PlacePage fixedName="mosque" />} />
        <Route path="/park" element={<PlacePage fixedName="park" />} />

        {/* Aria by number */}
        <Route path="/aria/:id" element={<AriaPage />} />

        {/* Upload (works for Aria or Place via query params) */}
        <Route path="/add" element={<AddFile />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}
