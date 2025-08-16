import { useEffect, useRef, useState } from "react";

// Pexels API kalitingiz (siz berganini ishlatyapman)
const API_KEY = "YJ7CuCxFSrLoPi04UKOyQx6DmD2GwpcFwvVfq8O2Dc1HkzpQLVvxgtsN";

// Pexels cheklovi: per_page maksimal 80. 100 ta uchun 80 + 20 qilib olamiz.
const FIRST_BATCH = 80;
const SECOND_BATCH = 20;

export default function App() {
  const [photos, setPhotos] = useState([]);
  const [query, setQuery] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [hadSearched, setHadSearched] = useState(false); // true bo'lsa — modal yo'q
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // StrictMode ikki marta ishlatmasligi uchun
  const didInit = useRef(false);

  // Shuffle helper
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // Pexels fetch helper
  const pexels = async (url) => {
    const res = await fetch(url, {
      headers: { Authorization: API_KEY },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };

  // Boshlang'ich: 100 ta “random-like” curated rasm
  const loadInitialHundred = async () => {
    try {
      setLoading(true);
      setErr("");

      // 1..1000 oralig'ida random sahifa (mavjud katta bazadan turli rasm keladi)
      const page = Math.floor(Math.random() * 1000) + 1;

      const [a, b] = await Promise.all([
        pexels(`https://api.pexels.com/v1/curated?per_page=${FIRST_BATCH}&page=${page}`),
        pexels(`https://api.pexels.com/v1/curated?per_page=${SECOND_BATCH}&page=${page + 1}`),
      ]);

      const list = [...(a.photos || []), ...(b.photos || [])];
      // Unique + shuffle
      const uniqueById = Array.from(new Map(list.map(p => [p.id, p])).values());
      setPhotos(shuffle(uniqueById).slice(0, 100));
      setHadSearched(false);
      setSelectedPhoto(null);
    } catch (e) {
      console.error(e);
      setErr("Rasmlarni yuklashda xatolik yuz berdi. Keyinroq urinib ko‘ring.");
    } finally {
      setLoading(false);
    }
  };

  // Search
  const searchImages = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;
    try {
      setLoading(true);
      setErr("");
      const data = await pexels(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=80&page=1`
      );
      setPhotos(data.photos || []);
      setHadSearched(true);      // endi modal yo'q
      setSelectedPhoto(null);
    } catch (e2) {
      console.error(e2);
      setErr("Qidiruvda xato. So‘zni o‘zgartirib ko‘ring.");
    } finally {
      setLoading(false);
    }
  };

  // Enter bosilganda qidirish
  const onKeyDown = (e) => {
    if (e.key === "Enter") searchImages(e);
  };

  // Reset (boshlang‘ich holatga qaytish)
  const resetToHome = () => {
    setQuery("");
    loadInitialHundred();
  };

  // Initial load
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    loadInitialHundred();
  }, []);

  return (
    <div id="container" className="app">
      <header className="header">
        <h1>Pexels Image Explorer</h1>

        <div className="search-bar">
          <input
            type="text"
            placeholder="Search images..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
          />
          <button onClick={searchImages}>Search</button>
          {hadSearched && (
            <button className="ghost" onClick={resetToHome} title="Back to 100 random">
              Reset
            </button>
          )}
        </div>

        <p className="hint">
          {hadSearched
            ? "Search rejimi: rasmlar ustiga bosganda modal ochilmaydi."
            : "Boshlang'ich rejim: rasm ustiga bossangiz ma'lumot bilan modal ochiladi."}
        </p>
      </header>

      {err && <div className="error">{err}</div>}

      {loading ? (
        <div className="loader">Loading…</div>
      ) : photos.length === 0 ? (
        <div className="empty">Hozircha rasm yo‘q 😔</div>
      ) : (
        <main className="masonry">
          {photos.map((photo) => (
            <figure
              key={photo.id}
              className="masonry-item"
              onClick={() => {
                if (!hadSearched) setSelectedPhoto(photo); // faqat boshlang'ichda modal
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (!hadSearched && (e.key === "Enter" || e.key === " ")) {
                  setSelectedPhoto(photo);
                }
              }}
            >
              <img
                src={photo.src?.medium || photo.src?.small}
                alt={photo.alt || "Photo"}
                loading="lazy"
              />
            </figure>
          ))}
        </main>
      )}

      {/* MODAL: faqat boshlang'ich holatda */}
      {!hadSearched && selectedPhoto && (
        <div className="modal" onClick={() => setSelectedPhoto(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setSelectedPhoto(null)}>
              &times;
            </button>

            <img
              src={selectedPhoto.src?.large2x || selectedPhoto.src?.large || selectedPhoto.src?.original}
              alt={selectedPhoto.alt || "Selected"}
            />

            <div className="modal-info">
              <h2>{selectedPhoto.alt || "Untitled"}</h2>
              <p><strong>Photographer:</strong> {selectedPhoto.photographer}</p>
              {selectedPhoto.url && (
                <p>
                  <strong>Link:</strong>{" "}
                  <a href={selectedPhoto.url} target="_blank" rel="noreferrer">
                    View on Pexels
                  </a>
                </p>
              )}
              <p className="desc">
                {selectedPhoto.alt
                  ? `Description: ${selectedPhoto.alt}`
                  : "No additional description provided."}
              </p>
            </div>
          </div>
        </div>
      )}

      <footer className="footer">
        <p>&copy; 2025 · Made by Saidjon</p>
      </footer>
    </div>
  );
}
