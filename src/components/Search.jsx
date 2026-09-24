import { useState } from 'react';
import { Search as SearchIcon, Plus, AlertCircle } from 'lucide-react';
import './Search.css';

const YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;

export default function Search({ onAddSong }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [addedIds, setAddedIds] = useState(new Set());

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setHasSearched(true);
    setErrorMsg('');
    setResults([]);

    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(
          query
        )}&type=video&videoCategoryId=10&key=${YOUTUBE_API_KEY}&maxResults=5`
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const reason = errData?.error?.errors?.[0]?.reason || '';
        if (response.status === 403) {
          if (reason === 'quotaExceeded') {
            setErrorMsg('La cuota diaria de la API de YouTube se agotó. Intenta mañana.');
          } else {
            setErrorMsg('La API Key de YouTube no tiene permisos o está restringida.');
          }
        } else if (response.status === 400) {
          setErrorMsg('API Key de YouTube inválida. Verifica el archivo .env.local');
        } else {
          setErrorMsg(`Error de YouTube (${response.status}). Intenta de nuevo.`);
        }
        return;
      }

      const data = await response.json();
      if (data.items && data.items.length > 0) {
        setResults(data.items);
      } else {
        setResults([]);
      }
    } catch (error) {
      console.error("Error searching YouTube:", error);
      if (error.message?.includes('Failed to fetch') || error.name === 'TypeError') {
        setErrorMsg('Sin conexión a internet o la URL de la API está bloqueada.');
      } else {
        setErrorMsg('Error inesperado al buscar. Revisa la consola para más detalles.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = (video) => {
    onAddSong({
      video_id: video.id.videoId,
      title: video.snippet.title,
      thumbnail: video.snippet.thumbnails.default.url,
    });
    setAddedIds(prev => new Set([...prev, video.id.videoId]));
  };

  return (
    <div className="search-container">
      <form onSubmit={handleSearch} className="search-form">
        <div className="search-input-wrap">
          <SearchIcon size={18} className="search-input-icon" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar canción o artista..."
            className="search-input"
          />
        </div>
        <button type="submit" className="search-button" disabled={loading}>
          <SearchIcon size={20} />
        </button>
      </form>

      <div className="search-results">
        {loading && (
          <div className="loading-wrap">
            <div className="loading-spinner" />
            Buscando...
          </div>
        )}

        {!loading && errorMsg && (
          <div className="search-error">
            <AlertCircle size={18} />
            {errorMsg}
          </div>
        )}

        {!loading && !errorMsg && hasSearched && results.length === 0 && (
          <div className="search-empty">
            <span className="search-empty-icon">🎵</span>
            No se encontraron resultados
          </div>
        )}

        {!loading && !hasSearched && (
          <div className="search-empty">
            <span className="search-empty-icon">🔍</span>
            Busca una canción para agregarla a la cola
          </div>
        )}

        {results.map((video, i) => {
          const isAdded = addedIds.has(video.id.videoId);
          return (
            <div
              key={video.id.videoId}
              className="result-item"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <img 
                src={video.snippet.thumbnails.medium?.url || video.snippet.thumbnails.default.url} 
                alt="Thumbnail" 
                className="result-thumb"
              />
              <div className="result-info">
                <h4>{video.snippet.title}</h4>
                <p>{video.snippet.channelTitle}</p>
              </div>
              <button 
                className={`add-button ${isAdded ? 'added' : ''}`}
                onClick={() => handleAdd(video)}
                title={isAdded ? 'Agregada' : 'Agregar a la cola'}
                disabled={isAdded}
              >
                {isAdded ? '✓' : <Plus size={20} />}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
