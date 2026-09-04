import { useState } from 'react';
import { Search as SearchIcon, Plus } from 'lucide-react';
import './Search.css';

const YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;

export default function Search({ onAddSong }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(
          query
        )}&type=video&videoCategoryId=10&key=${YOUTUBE_API_KEY}&maxResults=5`
      );
      const data = await response.json();
      
      if (data.items) {
        setResults(data.items);
      }
    } catch (error) {
      console.error("Error searching YouTube:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="search-container">
      <form onSubmit={handleSearch} className="search-form">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar canción o artista..."
          className="search-input"
        />
        <button type="submit" className="search-button" disabled={loading}>
          <SearchIcon size={20} />
        </button>
      </form>

      <div className="search-results">
        {loading && <div className="loading-text">Buscando...</div>}
        
        {results.map((video) => (
          <div key={video.id.videoId} className="result-item">
            <img 
              src={video.snippet.thumbnails.default.url} 
              alt="Thumbnail" 
              className="result-thumb"
            />
            <div className="result-info">
              <h4>{video.snippet.title}</h4>
              <p>{video.snippet.channelTitle}</p>
            </div>
            <button 
              className="add-button"
              onClick={() => onAddSong({
                video_id: video.id.videoId,
                title: video.snippet.title,
                thumbnail: video.snippet.thumbnails.default.url
              })}
            >
              <Plus size={20} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
