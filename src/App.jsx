import { useState, useEffect } from 'react'
import { Music, Tv, Smartphone } from 'lucide-react'
import Search from './components/Search'
import Player from './components/Player'
import QueueList from './components/QueueList'
import TvLogin from './components/TvLogin'
import { supabase } from './supabaseClient'
import './App.css'

function App() {
  const [mode, setMode] = useState(null); // null = pantalla inicio, 'tv', 'cliente'
  const [tvAuthenticated, setTvAuthenticated] = useState(false); // login TV
  const [queue, setQueue] = useState([]);
  const [currentSong, setCurrentSong] = useState(null);

  const fetchQueue = async () => {
    const { data, error } = await supabase
      .from('queue')
      .select('*')
      .eq('played', false)
      .order('created_at', { ascending: true });
    
    if (error) {
      console.error('Error fetching queue:', error);
    } else {
      setQueue(data);
      if (data.length > 0) {
        setCurrentSong(data[0]);
      } else {
        setCurrentSong(null);
      }
    }
  };

  useEffect(() => {
    fetchQueue();

    const subscription = supabase
      .channel('queue_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queue' }, () => {
        fetchQueue();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);

  const handleAddSong = async (song) => {
    try {
      const { error } = await supabase
        .from('queue')
        .insert([
          {
            video_id: song.video_id,
            title: song.title,
            thumbnail: song.thumbnail,
            played: false
          }
        ]);
        
      if (error) {
        alert('Error al agregar: ' + error.message);
        console.error('Error adding song to queue:', error);
      }
    } catch (err) {
      alert('Error de conexión: ' + err.message);
    }
  };

  const handleSongEnd = async (id) => {
    const { error } = await supabase
      .from('queue')
      .update({ played: true })
      .eq('id', id);

    if (error) {
      console.error('Error updating song status:', error);
    }
  };

  // ── PANTALLA DE SELECCIÓN ──────────────────────────────────────────
  if (mode === null) {
    return (
      <div className="select-screen">
        <div className="select-logo">
          <Music size={56} />
          <h1>Rocola Billar</h1>
          <p>Selecciona cómo deseas continuar</p>
        </div>
        <div className="select-buttons">
          <button className="mode-btn tv-btn" onClick={() => { setTvAuthenticated(false); setMode('tv'); }}>
            <Tv size={48} />
            <span className="mode-btn-title">Modo TV</span>
            <span className="mode-btn-desc">Pantalla principal del local</span>
          </button>
          <button className="mode-btn cliente-btn" onClick={() => setMode('cliente')}>
            <Smartphone size={48} />
            <span className="mode-btn-title">Modo Cliente</span>
            <span className="mode-btn-desc">Agrega canciones a la cola</span>
          </button>
        </div>
      </div>
    );
  }

  // ── MODO TV ────────────────────────────────────────────────────────
  if (mode === 'tv') {
    // Mostrar login si aún no está autenticado
    if (!tvAuthenticated) {
      return <TvLogin onSuccess={() => setTvAuthenticated(true)} />;
    }

    return (
      <div className="app-container">
        <header className="header">
          <button className="back-btn" onClick={() => { setTvAuthenticated(false); setMode(null); }}>← Volver</button>
          <h1>
            <Music size={40} />
            Rocola Billar <span className="mode-badge tv-badge">📺 Pantalla Principal</span>
          </h1>
          <p style={{ color: 'var(--text-muted)' }}>Reproduciendo música en vivo</p>
        </header>
        <main className="main-content">
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ border: '1px solid var(--surface-color)', backgroundColor: 'var(--surface-color)', borderRadius: '12px', padding: '20px' }}>
              <h2 style={{ marginBottom: '15px' }}>Reproductor</h2>
              <Player currentSong={currentSong} onEnd={handleSongEnd} />
            </div>
          </div>
          <div style={{ flex: 1, border: '1px solid var(--surface-color)', backgroundColor: 'var(--surface-color)', borderRadius: '12px', padding: '20px' }}>
            <h2 style={{ marginBottom: '15px' }}>Cola de Reproducción</h2>
            <QueueList queue={queue} />
          </div>
        </main>
      </div>
    );
  }

  // ── MODO CLIENTE ────────────────────────────────────────────────────
  return (
    <div className="app-container">
      <header className="header">
        <h1>
          <Music size={40} />
          Rocola Billar <span className="mode-badge cliente-badge">🎵 Agrega tu canción</span>
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>Busca y agrega tu música favorita a la cola</p>
      </header>
      <main className="main-content">
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ border: '1px solid var(--surface-color)', backgroundColor: 'var(--surface-color)', borderRadius: '12px', padding: '20px', flex: 1 }}>
            <h2 style={{ marginBottom: '15px' }}>Buscador de Canciones</h2>
            <Search onAddSong={handleAddSong} />
          </div>
        </div>
        <div style={{ flex: 1, border: '1px solid var(--surface-color)', backgroundColor: 'var(--surface-color)', borderRadius: '12px', padding: '20px' }}>
          <h2 style={{ marginBottom: '15px' }}>Cola de Reproducción</h2>
          <QueueList queue={queue} />
        </div>
      </main>
    </div>
  );
}

export default App
