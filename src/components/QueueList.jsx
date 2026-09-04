import React from 'react';
import { Play } from 'lucide-react';
import './QueueList.css';

export default function QueueList({ queue }) {
  return (
    <div className="queue-container">
      {queue.length === 0 ? (
        <p className="empty-text">La cola está vacía.</p>
      ) : (
        queue.map((song, index) => (
          <div key={song.id} className={`queue-item ${index === 0 ? 'playing' : ''}`}>
            <img src={song.thumbnail} alt={song.title} className="queue-thumb" />
            <div className="queue-info">
              <h4>{song.title}</h4>
              {index === 0 && (
                <span className="playing-badge">
                  <Play size={12} /> Reproduciendo
                </span>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
