import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithGoogle } from '../lib/firebase';

function Login() {
  const navigate = useNavigate();
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard');
    } catch (err) {
      console.error('Sign-in error:', err);
      setError(err.message || 'Sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo-chip">V</div>
          <div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 28, letterSpacing: -0.8, color: 'var(--ink)', fontWeight: 400 }}>
              Welcome <em style={{ fontStyle: 'italic' }}>back</em>
            </div>
            <div className="login-tagline">Your heart, watched.</div>
          </div>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 8 }}>
            {error}
          </div>
        )}

        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={handleGoogle}
          disabled={loading}
          style={{ marginTop: 'var(--s-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}
        >
          {/* Google "G" icon */}
          <svg width="18" height="18" viewBox="0 0 48 48" style={{ flexShrink: 0 }}>
            <path fill="#FFC107" d="M43.6 20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l5.7-5.7C34.1 6.5 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 20-8 20-20 0-1.3-.1-2.7-.4-4z"/>
            <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.6 15.5 18.9 12 24 12c3.1 0 5.8 1.1 8 3l5.7-5.7C34.1 6.5 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
            <path fill="#4CAF50" d="M24 44c5.2 0 10-1.9 13.6-5l-6.3-5.2C29.3 35.3 26.8 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.6 5.1C9.7 39.7 16.3 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20H24v8h11.3c-.8 2.3-2.3 4.2-4.2 5.5l6.3 5.2C41.3 35.3 44 30 44 24c0-1.3-.1-2.7-.4-4z"/>
          </svg>
          {loading ? 'Signing in…' : 'Continue with Google'}
        </button>

        <div className="login-links" style={{ marginTop: 'var(--s-3)', textAlign: 'center', fontSize: 12, color: 'var(--fg-muted)' }}>
          Your health data stays in your own Firebase account.
        </div>
      </div>
    </div>
  );
}

export default Login;
