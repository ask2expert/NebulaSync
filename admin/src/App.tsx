import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from './firebase';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';
import SessionsPage from './pages/SessionsPage';
import RevenuePage from './pages/RevenuePage';
import Sidebar from './components/Sidebar';
import Layout from './components/Layout';

type Route = 'dashboard' | 'users' | 'sessions' | 'revenue';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState<Route>('dashboard');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      const claims = await firebaseUser.getIdTokenResult();
      const isAdminUser = claims.claims.admin === true;

      if (!isAdminUser) {
        await signOut(auth);
        setUser(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      setUser(firebaseUser);
      setIsAdmin(true);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          backgroundColor: '#0F0F1A',
        }}
      >
        <div style={{ color: '#6C63FF', fontSize: '18px' }}>Loading...</div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <LoginPage />;
  }

  const handleLogout = async () => {
    await signOut(auth);
  };

  const renderPage = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardPage />;
      case 'users':
        return <UsersPage />;
      case 'sessions':
        return <SessionsPage />;
      case 'revenue':
        return <RevenuePage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <Layout
      sidebar={<Sidebar user={user} onLogout={handleLogout} currentRoute={route} onRouteChange={setRoute} />}
    >
      {renderPage()}
    </Layout>
  );
};

export default App;
