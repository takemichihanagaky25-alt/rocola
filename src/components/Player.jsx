import React, { useRef, useEffect } from 'react';
import YouTube from 'react-youtube';

// Si un video no arranca en este tiempo (ms), se salta automáticamente
const SKIP_TIMEOUT_MS = 8000;

export default function Player({ currentSong, onEnd }) {
  const skipTimer = useRef(null);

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
    if (onEnd && currentSong) {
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
    // pequeño delay para esperar que realmente arranque
    setTimeout(() => {
      const state = event.target.getPlayerState();
      // -1 = no iniciado, 3 = buffering => podría quedarse trabado
      if (state === -1 || state === 3) return; // aún cargando, timeout sigue activo
      clearSkipTimer(); // está reproduciendo (1) → OK
    }, 2000);
  };

  const handlePlay = () => {
    // Comenzó a reproducirse → cancelar el timer de seguridad
    clearSkipTimer();
  };

  const handleEnd = () => {
    clearSkipTimer();
    if (onEnd && currentSong) {
      onEnd(currentSong.id);
    }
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
        />
      ) : (
        <div style={{ height: '390px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
          Esperando música... ¡Busca y agrega una canción!
        </div>
      )}
    </div>
  );
}
