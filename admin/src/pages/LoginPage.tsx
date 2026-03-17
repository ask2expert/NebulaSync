import React, { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import { AlertCircle } from 'lucide-react';

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      const claims = await result.user.getIdTokenResult();

      if (!claims.claims.admin) {
        setError('Access Denied: Admin privileges required.');
      }
    } catch (err: unknown) {
      const errorCode = (err as { code?: string }).code;
      const message = (err as { message?: string }).message || 'Login failed';

      if (errorCode === 'auth/invalid-email') {
        setError('Invalid email address');
      } else if (errorCode === 'auth/user-not-found') {
        setError('User not found');
      } else if (errorCode === 'auth/wrong-password') {
        setError('Incorrect password');
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const styles = {
    container: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      backgroundColor: '#0F0F1A',
    },
    card: {
      backgroundColor: '#1A1A2E',
      borderRadius: '12px',
      padding: '40px',
      width: '100%',
      maxWidth: '400px',
      border: '1px solid rgba(255, 255, 255, 0.08)',
    },
    title: {
      fontSize: '28px',
      fontWeight: 'bold' as const,
      color: '#FFFFFF',
      marginBottom: '8px',
      textAlign: 'center' as const,
    },
    subtitle: {
      fontSize: '14px',
      color: 'rgba(255, 255, 255, 0.65)',
      textAlign: 'center' as const,
      marginBottom: '32px',
    },
    form: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '16px',
    },
    inputGroup: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '6px',
    },
    label: {
      fontSize: '13px',
      fontWeight: 500,
      color: 'rgba(255, 255, 255, 0.85)',
    },
    input: {
      padding: '10px 12px',
      backgroundColor: '#0F0F1A',
      border: '1px solid rgba(255, 255, 255, 0.08)',
      borderRadius: '6px',
      color: '#FFFFFF',
      fontSize: '14px',
      outline: 'none',
      transition: 'border-color 0.2s',
    },
    button: {
      padding: '10px 12px',
      backgroundColor: '#6C63FF',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      fontSize: '14px',
      fontWeight: 600,
      cursor: 'pointer',
      marginTop: '8px',
    },
    errorBox: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: '12px',
      backgroundColor: 'rgba(244, 67, 54, 0.1)',
      border: '1px solid rgba(244, 67, 54, 0.3)',
      borderRadius: '6px',
      padding: '12px',
      color: '#F44336',
      fontSize: '14px',
    },
    errorText: {
      flex: 1,
    },
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.title}>Admin Login</div>
        <div style={styles.subtitle}>RolePlay AI Dashboard</div>

        {error && (
          <div style={styles.errorBox}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <div style={styles.errorText}>{error}</div>
          </div>
        )}

        <form onSubmit={handleLogin} style={styles.form}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
              placeholder="admin@example.com"
              disabled={loading}
            />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
              placeholder="••••••••"
              disabled={loading}
            />
          </div>

          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
