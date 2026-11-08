import React, { useRef, useEffect } from 'react';
import YouTube from 'react-youtube';

// Si un video no arranca en este tiempo (ms), se salta automáticamente
// La carga puede tardar varios segundos en televisores o conexiones lentas.
const SKIP_TIMEOUT_MS = 20000;

export default function Player({ currentSong, onEnd }) {
  const skipTimer = useRef(null);
  const handledSongId = useRef(null);

  const clearSkipTimer = () => {
    if (skipTimer.current) {
      clearTimeout(skipTimer.current);
      skipTimer.current = null;
    }
  };

  // Cada vez que cambia la canción, arranca un temporizador de seguridad
  useEffect(() => {
    if (!currentSong) return;

    clearSkipTimer();
    skipTimer.current = setTimeout(() => {
      console.warn('[Player] Timeout: video no arrancó, saltando…');
      handleSkip();
    }, SKIP_TIMEOUT_MS);

    return () => clearSkipTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSong?.id]);

  const handleSkip = () => {
    clearSkipTimer();
    if (onEnd && currentSong && handledSongId.current !== currentSong.id) {
      handledSongId.current = currentSong.id;
      onEnd(currentSong.id);
    }
  };

  const opts = {
    height: '390',
    width: '100%',
    playerVars: {
      autoplay: 1,
    },
  };

  // El video empezó a reproducirse → cancelamos el timeout de seguridad
  const handleReady = (event) => {
    // Si autoplay fue bloqueado, deja visible el reproductor para que el usuario
    // lo inicie; no confundas el estado pausado con reproducción activa.
    if (event.target.getPlayerState() === 1) clearSkipTimer();
  };

  const handlePlay = () => {
    // Comenzó a reproducirse → cancelar el timer de seguridad
    clearSkipTimer();
  };

  const handleEnd = () => {
    handleSkip();
  };

  // onError o video bloqueado/no disponible → saltar al siguiente
  const handleError = () => {
    console.warn('[Player] Error en video, saltando al siguiente…');
    handleSkip();
  };

  return (
    <div style={{ width: '100%', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#000' }}>
      {currentSong ? (
        <YouTube
          key={currentSong.video_id}
          videoId={currentSong.video_id}
          opts={opts}
          onReady={handleReady}
          onPlay={handlePlay}
          onEnd={handleEnd}
          onError={handleError}
          onStateChange={(event) => {
            if (event.data === 0) handleEnd();
            if (event.data === 1) handlePlay();
          }}
        />
      ) : (
        <div style={{ height: '390px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
          Esperando música... ¡Busca y agrega una canción!
        </div>
      )}
    </div>
  );
}
