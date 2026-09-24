import React from 'react';
import './QueueList.css';

export default function QueueList({ queue }) {
  return (
    <div className="queue-container">
      {queue.length === 0 ? (
        <div className="queue-empty">
          <span className="queue-empty-icon">🎶</span>
          <p>La cola está vacía.<br />¡Agrega canciones desde el Modo Cliente!</p>
        </div>
      ) : (
        queue.map((song, index) => (
          <div
            key={song.id}
            className={`queue-item ${index === 0 ? 'playing' : ''}`}
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <span className="queue-pos">{index + 1}</span>
            <img src={song.thumbnail} alt={song.title} className="queue-thumb" />
            <div className="queue-info">
              <h4>{song.title}</h4>
              {index === 0 && (
                <span className="playing-badge">
                  <span className="eq-bars">
                    <span className="eq-bar" />
                    <span className="eq-bar" />
                    <span className="eq-bar" />
                  </span>
                  Reproduciendo
                </span>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
