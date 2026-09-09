import React from 'react';
import YouTube from 'react-youtube';

export default function Player({ currentSong, onEnd }) {
  const opts = {
    height: '390',
    width: '100%',
    playerVars: {
      autoplay: 1,
    },
  };

  const handleEnd = () => {
    if (onEnd && currentSong) {
      onEnd(currentSong.id);
    }
  };

  return (
    <div style={{ width: '100%', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#000' }}>
      {currentSong ? (
        <YouTube 
          videoId={currentSong.video_id} 
          opts={opts} 
          onEnd={handleEnd}
          onError={handleEnd}
        />
      ) : (
        <div style={{ height: '390px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
          Esperando música... ¡Busca y agrega una canción!
        </div>
      )}
    </div>
  );
}
