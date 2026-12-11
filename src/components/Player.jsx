import React, { useRef, useEffect } from 'react';
import YouTube from 'react-youtube';

// Si un video falla al cargar, se salta automáticamente tras este margen.
const SKIP_TIMEOUT_MS = 20000;

export default function Player({ currentSong, onEnd }) {
  const skipTimer = useRef(null);
  const handledSongId = useRef(null);
  const playerRef = useRef(null);
  const playerReady = useRef(false);
  const initialVideoId = useRef(null);
  const loadedVideoId = useRef(null);
  const currentVideoId = currentSong?.video_id;

  // Keep one YouTube iframe alive for the whole queue. Remounting it for every
  // track can make browser autoplay rules require another user click.
  if (currentSong && !initialVideoId.current) {
    initialVideoId.current = currentSong.video_id;
  }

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

  // Load the next track through the existing iframe so playback continues
  // automatically after the previous video ends.
  useEffect(() => {
    if (!playerReady.current || !currentVideoId || loadedVideoId.current === currentVideoId) return;

    const player = playerRef.current?.getInternalPlayer();
    if (!player) return;

    loadedVideoId.current = currentVideoId;
    player.loadVideoById(currentVideoId);
  }, [currentVideoId]);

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
    playerReady.current = true;
    loadedVideoId.current = initialVideoId.current;

    // A queue update may arrive while the iframe is still initializing.
    if (currentSong && currentSong.video_id !== initialVideoId.current) {
      loadedVideoId.current = currentSong.video_id;
      event.target.loadVideoById(currentSong.video_id);
    }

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
      {initialVideoId.current ? (
        <YouTube
          ref={playerRef}
          videoId={initialVideoId.current}
          opts={opts}
          style={{ display: currentSong ? 'block' : 'none' }}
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
