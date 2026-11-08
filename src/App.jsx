import { useState, useEffect, useRef } from 'react'
import { Music, Tv, Smartphone, ChevronLeft } from 'lucide-react'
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
  const [supabaseError, setSupabaseError] = useState(false);
  const queueRef = useRef([]);
  const completedSongIds = useRef(new Set());
  const queueRequestId = useRef(0);

  const fetchQueue = async () => {
    const requestId = ++queueRequestId.current;
    const { data, error } = await supabase
      .from('queue')
      .select('*')
      .eq('played', false)
      .order('created_at', { ascending: true });
    
    if (error) {
      console.error('Error fetching queue:', error);
      if (requestId === queueRequestId.current) setSupabaseError(true);
    } else {
      // Realtime y el polling pueden responder fuera de orden. Descarta
      // respuestas viejas y nunca reincorpora una canción ya finalizada.
      if (requestId !== queueRequestId.current) return;
      setSupabaseError(false);
      const pendingSongs = data.filter(song => !completedSongIds.current.has(song.id));
      queueRef.current = pendingSongs;
      setQueue(pendingSongs);
      setCurrentSong(pendingSongs[0] ?? null);
    }
  };

  useEffect(() => {
    fetchQueue();

    // ── Realtime: se dispara si Supabase Realtime está habilitado en la tabla
    const subscription = supabase
      .channel('queue_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queue' }, () => {
        fetchQueue();
      })
      .subscribe();

    // ── Polling de respaldo: actualiza cada 3 segundos sin importar el realtime
    const pollInterval = setInterval(fetchQueue, 3000);

    return () => {
      supabase.removeChannel(subscription);
      clearInterval(pollInterval);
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
    // El reproductor puede notificar ENDED y onError casi juntos.
    if (completedSongIds.current.has(id)) return;
    completedSongIds.current.add(id);

    // Avanzar en pantalla de inmediato, sin esperar Realtime ni el polling.
    const nextQueue = queueRef.current.filter(song => song.id !== id);
    queueRef.current = nextQueue;
    setQueue(nextQueue);
    setCurrentSong(nextQueue[0] ?? null);

    const { error } = await supabase
      .from('queue')
      .update({ played: true })
      .eq('id', id)
      .eq('played', false);

    if (error) {
      console.error('Error updating song status:', error);
      // Mantener la TV sincronizada con el servidor si el cambio falló.
      completedSongIds.current.delete(id);
      await fetchQueue();
    }
  };

  // ── PANTALLA DE SELECCIÓN ──────────────────────────────────────────
  if (mode === null) {
    return (
      <div className="select-screen">
        <div className="select-logo">
          <div className="logo-icon-wrap">
            <Music size={48} />
          </div>
          <h1>Rocola Billar</h1>
          <p>Selecciona cómo deseas continuar</p>
        </div>

        {supabaseError && (
          <div className="supabase-error-banner">
            ⚠️ No se puede conectar a la base de datos. El proyecto de Supabase puede estar pausado.
            <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Reactivarlo aquí →</a>
          </div>
        )}

        <div className="select-buttons">
          <button
            className="mode-btn tv-btn"
            onClick={() => { setTvAuthenticated(false); setMode('tv'); }}
          >
            <div className="mode-btn-icon">
              <Tv size={36} />
            </div>
            <span className="mode-btn-title">Modo TV</span>
            <span className="mode-btn-desc">Pantalla principal del local</span>
          </button>

          <button
            className="mode-btn cliente-btn"
            onClick={() => setMode('cliente')}
          >
            <div className="mode-btn-icon">
              <Smartphone size={36} />
            </div>
            <span className="mode-btn-title">Modo Cliente</span>
            <span className="mode-btn-desc">Agrega canciones a la cola</span>
          </button>
        </div>

        <p className="select-footer">ROCOLA BILLAR — SISTEMA DE JUKEBOX</p>
      </div>
    );
  }

  // ── MODO TV ────────────────────────────────────────────────────────
  if (mode === 'tv') {
    if (!tvAuthenticated) {
      return <TvLogin onSuccess={() => setTvAuthenticated(true)} />;
    }

    return (
      <div className="app-container">
        <header className="header">
          <button className="back-btn" onClick={() => { setTvAuthenticated(false); setMode(null); }}>
            <ChevronLeft size={16} /> Volver
          </button>
          <h1>
            <Music size={36} />
            Rocola Billar <span className="mode-badge tv-badge">📺 Pantalla Principal</span>
          </h1>
          <p>Reproduciendo música en vivo</p>
        </header>

        <main className="main-content">
          <div style={{ flex: '1.4', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="panel-card" style={{ flex: 1 }}>
              <h2 className="section-title-tv">Reproductor</h2>
              <Player currentSong={currentSong} onEnd={handleSongEnd} />
            </div>
          </div>
          <div className="panel-card" style={{ flex: 1 }}>
            <h2 className="section-title-gold">Cola de Reproducción</h2>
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
        <button className="back-btn" onClick={() => setMode(null)}>
          <ChevronLeft size={16} /> Volver
        </button>
        <h1>
          <Music size={36} />
          Rocola Billar <span className="mode-badge cliente-badge">🎵 Agrega tu canción</span>
        </h1>
        <p>Busca y agrega tu música favorita a la cola</p>
      </header>

      <main className="main-content">
        <div style={{ flex: '1.4', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="panel-card" style={{ flex: 1 }}>
            <h2>Buscador de Canciones</h2>
            <Search onAddSong={handleAddSong} />
          </div>
        </div>
        <div className="panel-card" style={{ flex: 1 }}>
          <h2 className="section-title-gold">Cola de Reproducción</h2>
          <QueueList queue={queue} />
        </div>
      </main>
    </div>
  );
}

export default App
