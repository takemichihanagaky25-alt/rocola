import { useState, useEffect } from 'react'
import { Music } from 'lucide-react'
import Search from './components/Search'
import Player from './components/Player'
import QueueList from './components/QueueList'
import { supabase } from './supabaseClient'
import './App.css'

function App() {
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

    // Subscribe to realtime changes on the queue table
    const subscription = supabase
      .channel('queue_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queue' }, (payload) => {
        fetchQueue();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);

  const handleAddSong = async (song) => {
    try {
      const { data, error } = await supabase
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
    // Mark song as played
    const { error } = await supabase
      .from('queue')
      .update({ played: true })
      .eq('id', id);

    if (error) {
      console.error('Error updating song status:', error);
    }
  };

  // Check if it's the TV view via URL parameter
  const urlParams = new URLSearchParams(window.location.search);
  const isTvView = urlParams.get('pantalla') === 'tv';

  return (
    <div className="app-container">
      <header className="header">
        <h1>
          <Music size={40} />
          Rocola Billar {isTvView ? '(Pantalla Principal)' : ''}
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          {isTvView ? 'Reproduciendo música en vivo' : 'Agrega tu música favorita a la cola'}
        </p>
      </header>

      <main className="main-content">
        {/* If it's TV, show Player. If not, show Search */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {isTvView ? (
            <div style={{ border: '1px solid var(--surface-color)', backgroundColor: 'var(--surface-color)', borderRadius: '12px', padding: '20px' }}>
              <h2 style={{ marginBottom: '15px' }}>Reproductor</h2>
              <Player currentSong={currentSong} onEnd={handleSongEnd} />
            </div>
          ) : (
            <div style={{ border: '1px solid var(--surface-color)', backgroundColor: 'var(--surface-color)', borderRadius: '12px', padding: '20px', flex: 1 }}>
              <h2 style={{ marginBottom: '15px' }}>Buscador de Canciones</h2>
              <Search onAddSong={handleAddSong} />
            </div>
          )}
        </div>
        
        <div style={{ flex: 1, border: '1px solid var(--surface-color)', backgroundColor: 'var(--surface-color)', borderRadius: '12px', padding: '20px' }}>
          <h2 style={{ marginBottom: '15px' }}>Cola de Reproducción</h2>
          <QueueList queue={queue} />
        </div>
      </main>
    </div>
  )
}

export default App
