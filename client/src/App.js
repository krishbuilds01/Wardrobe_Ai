import React, { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

function App() {
  const API_BASE = process.env.REACT_APP_API_BASE || 
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" 
      ? "http://localhost:3000" 
      : "");

  const COLOR_OPTIONS = [
    "black","white","grey","gray","charcoal","navy","blue","denim","indigo",
    "brown","tan","beige","camel","cream","ivory","khaki","olive","green","emerald","mint",
    "maroon","burgundy","wine","red","pink","lavender","purple","teal",
    "gold","silver","yellow","orange","peach"
  ];

  const SUB_OPTIONS = {
    top: ["t-shirt","shirt","hoodie","sweater","sweatshirt","kurta","sherwani","suit","bandhgala"],
    bottom: ["jeans","trousers","chino","pant","jogger","cargo","shorts","churidar","pajama"],
    footwear: ["sneaker","formal","boot","mojri"],
    outerwear: ["blazer","jacket","coat","bomber","denim jacket","leather jacket","puffer","windcheater","overshirt","nehru jacket","tuxedo blazer"],
    accessory: ["watch","smartwatch","bag","backpack"],
    other: ["other"],
  };

  const [me, setMe] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authMode, setAuthMode] = useState("login");
  const [authLoading, setAuthLoading] = useState(false);
  const [authErr, setAuthErr] = useState("");
  const [authForm, setAuthForm] = useState({ email: "", password: "" });

  const fetchMe = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        credentials: "include",
      });
      const data = await res.json().catch(() => null);
      setMe(data || null);
    } catch (e) {
      console.error("me error:", e);
      setMe(null);
    } finally {
      setAuthChecking(false);
    }
  }, [API_BASE]);

  const submitAuth = async (e) => {
    e.preventDefault();
    setAuthErr("");
    setAuthLoading(true);

    try {
      const endpoint = authMode === "signup" ? "signup" : "login";
      const res = await fetch(`${API_BASE}/api/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: authForm.email,
          password: authForm.password,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || `${endpoint} failed (${res.status})`);

      await fetchMe();
      setAuthForm((p) => ({ ...p, password: "" }));
    } catch (err) {
      setAuthErr(err.message || "Auth failed");
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = async () => {
    try {
      await fetch(`${API_BASE}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (e) {
      console.error("logout error:", e);
    } finally {
      setMe(null);
    }
  };

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const [outfits, setOutfits] = useState([]);
  const [history, setHistory] = useState([]);
  const [stylist, setStylist] = useState(null);
  const [loading, setLoading] = useState(false);
  const [occasion, setOccasion] = useState("party");
  const [city, setCity] = useState("London");

  const [closetOpen, setClosetOpen] = useState(false);
  const [closet, setCloset] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    categoryMain: "top",
    categorySub: "t-shirt",
    categorySubOther: "",
    colors: [],
    stylesText: "",
    seasonsText: "",
  });

  const verdictLabel = (v) => {
    if (v === "best") return "BEST";
    if (v === "good") return "GOOD";
    return "PASS";
  };

  const verdictClass = (v) => {
    if (v === "best") return "verdict-badge verdict-badge-best";
    if (v === "good") return "verdict-badge verdict-badge-good";
    return "verdict-badge verdict-badge-pass";
  };

  const fetchCloset = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/clothes`, { credentials: "include" });
      if (res.status === 401) {
        setMe(null);
        return;
      }
      const data = await res.json().catch(() => []);
      setCloset(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("Fetch closet error:", e);
    }
  }, [API_BASE]);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/outfits/history`, { credentials: "include" });
      const data = await res.json().catch(() => []);
      setHistory(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("Fetch history error:", e);
    }
  }, [API_BASE]);

  useEffect(() => {
    if (me) { fetchCloset(); fetchHistory(); }
  }, [me, fetchCloset, fetchHistory]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") setClosetOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const uploadToCloset = async () => {
    if (!selectedFile) return;
    setUploadErr("");
    setUploading(true);

    try {
      const form = new FormData();
      form.append("image", selectedFile);

      const res = await fetch(`${API_BASE}/api/clothes/upload`, {
        method: "POST",
        body: form,
        credentials: "include",
      });

      if (res.status === 401) {
        setMe(null);
        throw new Error("Session expired. Please login again.");
      }

      if (!res.ok) {
        const maybeJson = await res.json().catch(() => null);
        throw new Error(maybeJson?.error || `Upload failed (${res.status})`);
      }

      await res.json();
      setSelectedFile(null);
      await fetchCloset();
    } catch (e) {
      console.error(e);
      setUploadErr(e.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const startEdit = (item) => {
    const mainCat = item?.category?.main || "top";
    const rawSub = String(item?.category?.sub || "").toLowerCase();

    const allowedSubs = SUB_OPTIONS[mainCat] || [];
    const subInList = allowedSubs.includes(rawSub);

    setEditingId(item._id);
    setEditForm({
      categoryMain: mainCat,
      categorySub: subInList ? rawSub : "other",
      categorySubOther: subInList ? "" : (item?.category?.sub || ""),
      colors: Array.isArray(item?.color) ? item.color.map((c) => String(c).toLowerCase()) : [],
      stylesText: Array.isArray(item?.style) ? item.style.join(", ") : "",
      seasonsText: Array.isArray(item?.season) ? item.season.join(", ") : "",
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({
      categoryMain: "top",
      categorySub: "t-shirt",
      categorySubOther: "",
      colors: [],
      stylesText: "",
      seasonsText: "",
    });
  };

  const saveEdit = async (id) => {
    const finalSub =
      editForm.categorySub === "other"
        ? (editForm.categorySubOther?.trim() || "other")
        : editForm.categorySub;

    const payload = {
      category: {
        main: editForm.categoryMain,
        sub: finalSub,
      },
      color: editForm.colors,
      style: editForm.stylesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      season: editForm.seasonsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      const res = await fetch(`${API_BASE}/api/clothes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        setMe(null);
        throw new Error("Session expired. Please login again.");
      }

      if (!res.ok) {
        const maybeJson = await res.json().catch(() => null);
        throw new Error(maybeJson?.error || `Update failed (${res.status})`);
      }

      await res.json();
      await fetchCloset();
      cancelEdit();
    } catch (e) {
      console.error(e);
      alert(e.message || "Update failed");
    }
  };

  const deleteItem = async (id) => {
    if (!window.confirm("Delete this item permanently?")) return;

    try {
      const res = await fetch(`${API_BASE}/api/clothes/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (res.status === 401) {
        setMe(null);
        throw new Error("Session expired. Please login again.");
      }

      if (!res.ok) {
        const maybeJson = await res.json().catch(() => null);
        throw new Error(maybeJson?.error || `Delete failed (${res.status})`);
      }

      await fetchCloset();
    } catch (e) {
      console.error(e);
      alert(e.message || "Delete failed");
    }
  };

  const generateOutfits = async () => {
    try {
      setLoading(true);

      const res = await fetch(
        `${API_BASE}/api/outfits/recommend?occasion=${encodeURIComponent(
          occasion
        )}&city=${encodeURIComponent(city)}`,
        { credentials: "include" }
      );

      if (res.status === 401) {
        setMe(null);
        throw new Error("Session expired. Please login again.");
      }

      const data = await res.json().catch(() => null);
      setOutfits((data?.engineResults || []).slice(0, 3));
      setStylist(data?.stylist || null);
      fetchHistory();
    } catch (err) {
      console.error("Generate outfits error:", err);
    } finally {
      setLoading(false);
    }
  };

  const CLOSET_SECTIONS = [
    { key: "top", title: "Tops" },
    { key: "bottom", title: "Bottoms" },
    { key: "footwear", title: "Footwear" },
    { key: "outerwear", title: "Outerwear" },
    { key: "accessory", title: "Accessories" },
    { key: "other", title: "Other" },
  ];

  const closetGroups = useMemo(() => {
    const groups = {
      top: [],
      bottom: [],
      footwear: [],
      outerwear: [],
      accessory: [],
      other: [],
    };

    for (const it of closet || []) {
      const key = it?.category?.main?.toLowerCase();
      if (groups[key]) {
        groups[key].push(it);
      } else {
        groups.other.push(it);
      }
    }

    return groups;
  }, [closet]);

  const closetStats = useMemo(() => {
    return {
      tops: closetGroups.top.length,
      bottoms: closetGroups.bottom.length,
      footwear: closetGroups.footwear.length,
      outerwear: closetGroups.outerwear.length,
      accessories: closetGroups.accessory.length,
      other: closetGroups.other.length,
      total: closet.length,
    };
  }, [closetGroups, closet]);

  const ClosetItemCard = ({ item }) => {
    const isEditing = editingId === item._id;

    return (
      <div className="closet-card">
        <img src={item.imageUrl} alt={item.category?.sub || "Closet item"} />

        {!isEditing ? (
          <>
            <h4 className="closet-item-title">{item.category?.sub || "item"}</h4>
            <div className="card-tags">
              {(item.color || []).map((c, i) => (
                <span key={`c-${i}`} className="tag">{c}</span>
              ))}
              {(item.season || []).map((s, i) => (
                <span key={`s-${i}`} className="tag">{s}</span>
              ))}
            </div>

            <div className="card-actions">
              <button
                className="btn"
                onClick={() => startEdit(item)}
              >
                Edit
              </button>
              <button
                className="btn btn-danger"
                onClick={() => deleteItem(item._id)}
              >
                Delete
              </button>
            </div>
          </>
        ) : (
          <div className="edit-form">
            <select
              className="input"
              value={editForm.categoryMain}
              onChange={(e) => {
                const nextMain = e.target.value;
                const firstSub = (SUB_OPTIONS[nextMain] || ["other"])[0] || "other";
                setEditForm((p) => ({
                  ...p,
                  categoryMain: nextMain,
                  categorySub: firstSub,
                  categorySubOther: "",
                }));
              }}
            >
              <option value="top">top</option>
              <option value="bottom">bottom</option>
              <option value="footwear">footwear</option>
              <option value="outerwear">outerwear</option>
              <option value="accessory">accessory</option>
              <option value="other">other</option>
            </select>

            <select
              className="input"
              value={editForm.categorySub}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, categorySub: e.target.value }))
              }
            >
              {(SUB_OPTIONS[editForm.categoryMain] || ["other"]).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
              <option value="other">other</option>
            </select>

            {editForm.categorySub === "other" && (
              <input
                className="input"
                value={editForm.categorySubOther}
                onChange={(e) =>
                  setEditForm((p) => ({ ...p, categorySubOther: e.target.value }))
                }
                placeholder="Enter sub-category"
              />
            )}

            <div className="color-picker-box">
              <div className="field-label">Colors</div>
              <div className="color-picker-grid">
                {COLOR_OPTIONS.map((c) => {
                  const active = editForm.colors.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      className={`color-chip ${active ? "active" : ""}`}
                      onClick={() =>
                        setEditForm((p) => ({
                          ...p,
                          colors: active
                            ? p.colors.filter((x) => x !== c)
                            : [...p.colors, c],
                        }))
                      }
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <input
              className="input"
              value={editForm.stylesText}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, stylesText: e.target.value }))
              }
              placeholder="Styles (comma separated)"
            />

            <input
              className="input"
              value={editForm.seasonsText}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, seasonsText: e.target.value }))
              }
              placeholder="Seasons (comma separated)"
            />

            <div className="card-actions">
              <button className="btn btn-primary" onClick={() => saveEdit(item._id)}>
                Save
              </button>
              <button className="btn" onClick={cancelEdit}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (authChecking) {
    return (
      <div className="page">
        <div className="container" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "70vh" }}>
          <div className="spinner" />
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="page">
        <div className="container">
          <div className="card auth-card">
            <h1 className="brand-title" style={{ fontSize: "2rem" }}>
              Wardrobe AI
            </h1>
            <p className="subtitle">
              Your closet, matched to the weather and the occasion.
            </p>

            <div className="auth-tabs">
              <button
                type="button"
                className={`btn ${authMode === "login" ? "btn-dark" : ""}`}
                onClick={() => setAuthMode("login")}
              >
                Login
              </button>
              <button
                type="button"
                className={`btn ${authMode === "signup" ? "btn-dark" : ""}`}
                onClick={() => setAuthMode("signup")}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={submitAuth} className="auth-form">
              <div>
                <label className="field-label" htmlFor="auth-email">Email</label>
                <input
                  id="auth-email"
                  className="input"
                  type="email"
                  value={authForm.email}
                  onChange={(e) => setAuthForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="field-label" htmlFor="auth-password">Password</label>
                <input
                  id="auth-password"
                  className="input"
                  type="password"
                  value={authForm.password}
                  onChange={(e) => setAuthForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Enter password"
                  autoComplete={authMode === "signup" ? "new-password" : "current-password"}
                />
              </div>

              {authErr && <div className="error-text">{authErr}</div>}

              <button className="btn btn-primary" type="submit" disabled={authLoading}>
                {authLoading ? "Please wait..." : authMode === "signup" ? "Create Account" : "Login"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        {/* NAVBAR */}
        <header className="card navbar">
          <div>
            <h2 className="brand-title" style={{ fontSize: "1.45rem" }}>
              Wardrobe AI
            </h2>
            <p className="subtitle" style={{ marginTop: 2 }}>{me.email}</p>
          </div>

          <div className="nav-actions">
            <div className="stats-row">
              <span className="tag">Tops: {closetStats.tops}</span>
              <span className="tag">Bottoms: {closetStats.bottoms}</span>
              <span className="tag">Shoes: {closetStats.footwear}</span>
              <span className="tag">Outerwear: {closetStats.outerwear}</span>
            </div>
            <button className="btn btn-dark" onClick={() => setClosetOpen(true)}>
              Closet ({closetStats.total})
            </button>
            <button className="btn btn-danger" onClick={logout}>
              Logout
            </button>
          </div>
        </header>

        {/* CLOSET DRAWER */}
        {closetOpen && (
          <div className="modal-backdrop" onClick={() => setClosetOpen(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div>
                  <h2 className="brand-title" style={{ fontSize: "1.4rem" }}>My Closet</h2>
                  <div className="card-tags" style={{ marginTop: 10, marginBottom: 0 }}>
                    <span className="tag">Total: {closetStats.total}</span>
                    <span className="tag">Tops: {closetStats.tops}</span>
                    <span className="tag">Bottoms: {closetStats.bottoms}</span>
                    <span className="tag">Shoes: {closetStats.footwear}</span>
                    <span className="tag">Outerwear: {closetStats.outerwear}</span>
                    <span className="tag">Accessories: {closetStats.accessories}</span>
                  </div>
                </div>
                <button className="btn" onClick={() => setClosetOpen(false)}>
                  Close
                </button>
              </div>

              <div className="upload-row">
                <label style={{ flex: 1, cursor: "pointer" }}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    style={{ display: "none" }}
                  />
                  <div className="file-drop">
                    {selectedFile ? selectedFile.name : "Choose an image file"}
                  </div>
                </label>

                <button
                  className="btn btn-primary"
                  onClick={uploadToCloset}
                  disabled={!selectedFile || uploading}
                  style={{ minWidth: 120 }}
                >
                  {uploading ? "Uploading..." : "Upload"}
                </button>
              </div>

              {uploadErr && <div className="error-text" style={{ marginBottom: 14 }}>{uploadErr}</div>}

              {closet.length === 0 ? (
                <p className="empty-state-text">No items yet. Upload your first piece above.</p>
              ) : (
                CLOSET_SECTIONS.map((section) => {
                  const items = closetGroups[section.key] || [];
                  if (items.length === 0) return null;

                  return (
                    <section key={section.key} className="closet-section">
                      <h3 className="closet-section-title">
                        {section.title} ({items.length})
                      </h3>
                      <div className="closet-grid">
                        {items.map((item) => (
                          <ClosetItemCard key={item._id} item={item} />
                        ))}
                      </div>
                    </section>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* CONTROLS */}
        <section className="card controls-card">
          <div className="controls-grid">
            <div>
              <label className="field-label" htmlFor="occasion-select">Occasion</label>
              <select
                id="occasion-select"
                className="input"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
              >
                <option value="party">Party</option>
                <option value="date">Date</option>
                <option value="office">Office</option>
                <option value="wedding">Wedding</option>
                <option value="travel">Travel</option>
                <option value="casual">Casual</option>
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="city-input">City</label>
              <input
                id="city-input"
                className="input"
                type="text"
                value={city}
                placeholder="Enter city"
                onChange={(e) => setCity(e.target.value)}
              />
            </div>

            <button className="btn btn-primary" onClick={generateOutfits} disabled={loading} style={{ height: 40 }}>
              {loading ? <div className="spinner spinner-sm" /> : "Generate Outfits"}
            </button>
          </div>
        </section>

        {/* OUTFITS GRID */}
        <div className="outfits-grid">
          {loading && (
            <div className="card" style={{ gridColumn: "1 / -1" }}>
              <div className="spinner" />
            </div>
          )}

          {!loading && outfits.length === 0 && (
            <div className="card empty-state">
              <p className="empty-state-title">No outfits generated yet</p>
              <p className="empty-state-text">
                Make sure you have at least 1 top, 1 bottom, and 1 pair of shoes in your closet.
              </p>
            </div>
          )}

          {outfits.slice(0, 3).map((o, i) => {
            const isBest = stylist && stylist.bestIndex === i;
            const rank = stylist?.rankings?.find((r) => r.index === i);

            return (
              <div
                key={i}
                className={`outfit-card ${isBest ? "outfit-card-best" : ""}`}
              >
                {isBest && <div className="pick-badge">Top Pick</div>}

                <div className="outfit-items-grid">
                  <div className="outfit-item">
                    <img src={o.top.imageUrl} alt="Top" />
                    <span className="outfit-item-label">{o.top.category.sub}</span>
                  </div>

                  {o.outerwear && (
                    <div className="outfit-item">
                      <img src={o.outerwear.imageUrl} alt="Outerwear" />
                      <span className="outfit-item-label">{o.outerwear.category.sub}</span>
                    </div>
                  )}

                  <div className="outfit-item">
                    <img src={o.bottom.imageUrl} alt="Bottom" />
                    <span className="outfit-item-label">{o.bottom.category.sub}</span>
                  </div>

                  <div className="outfit-item">
                    <img src={o.shoe.imageUrl} alt="Shoes" />
                    <span className="outfit-item-label">{o.shoe.category.sub}</span>
                  </div>
                </div>

                {rank && (
                  <div className="verdict-section">
                    <div className="verdict-header">
                      <span className="verdict-label">Stylist Note</span>
                      <span className={verdictClass(rank.verdict)}>
                        {verdictLabel(rank.verdict)}
                      </span>
                    </div>
                    <p className="verdict-reason">{rank.reason}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* STYLIST SUMMARY */}
        {stylist && (
          <section className="card summary-card">
            <h2 className="summary-title">Stylist Summary</h2>
            <p className="summary-text">
              <strong>Why this works:</strong> {stylist.explanation}
            </p>
            <ul className="summary-list">
              {stylist.tips?.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
            <p className="summary-weather">
              <strong>Weather tip:</strong> {stylist.weatherAlternative}
            </p>
          </section>
        )}

        {history.length > 0 && (
          <section className="card summary-card">
            <h2 className="summary-title">Outfit History</h2>
            <ul className="summary-list">
              {history.slice(0, 5).map((h) => (
                <li key={h._id}>
                  {new Date(h.createdAt).toLocaleDateString()} · {h.occasion} · {h.weather} —{" "}
                  {h.items.map((i) => i.clothingItemId?.category?.sub || i.role).join(", ")}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* FOOTER */}
        <footer className="footer">
          <p>© {new Date().getFullYear()} Wardrobe AI · Weather &amp; outfit matching</p>
        </footer>
      </div>
    </div>
  );
}

export default App;