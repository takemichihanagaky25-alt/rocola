import { useState } from 'react';
import { Tv, Lock, Eye, EyeOff } from 'lucide-react';
import './TvLogin.css';

// Contraseña para acceder al modo TV (cámbiala aquí)
const TV_PASSWORD = 'rocola2025';

export default function TvLogin({ onSuccess }) {
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password === TV_PASSWORD) {
      setError('');
      onSuccess();
    } else {
      setError('Contraseña incorrecta');
      setShaking(true);
      setTimeout(() => setShaking(false), 500);
      setPassword('');
    }
  };

  return (
    <div className="tv-login-overlay">
      <div className={`tv-login-card ${shaking ? 'shake' : ''}`}>
        <div className="tv-login-icon">
          <Tv size={48} />
        </div>
        <h2 className="tv-login-title">Modo TV</h2>
        <p className="tv-login-sub">Ingresa la contraseña del local para continuar</p>

        <form onSubmit={handleSubmit} className="tv-login-form">
          <div className="tv-login-input-wrap">
            <Lock size={16} className="tv-login-input-icon" />
            <input
              id="tv-password-input"
              type={showPw ? 'text' : 'password'}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              placeholder="Contraseña"
              className={`tv-login-input ${error ? 'input-error' : ''}`}
              autoFocus
              autoComplete="off"
            />
            <button
              type="button"
              className="tv-login-eye"
              onClick={() => setShowPw(v => !v)}
              tabIndex={-1}
              aria-label={showPw ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {error && <p className="tv-login-error">{error}</p>}

          <button id="tv-login-submit" type="submit" className="tv-login-btn">
            Entrar al Modo TV
          </button>
        </form>
      </div>
    </div>
  );
}
