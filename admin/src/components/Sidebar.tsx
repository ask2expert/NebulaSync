import React from 'react';
import { User } from 'firebase/auth';
import { BarChart3, Users, Activity, TrendingUp, LogOut } from 'lucide-react';

interface SidebarProps {
  user: User;
  onLogout: () => void;
  currentRoute: string;
  onRouteChange: (route: 'dashboard' | 'users' | 'sessions' | 'revenue') => void;
}

const Sidebar: React.FC<SidebarProps> = ({ user, onLogout, currentRoute, onRouteChange }) => {
  const styles = {
    sidebar: {
      width: '280px',
      backgroundColor: '#0F0F1A',
      borderRight: '1px solid rgba(255, 255, 255, 0.08)',
      display: 'flex',
      flexDirection: 'column' as const,
      height: '100vh',
      position: 'fixed' as const,
      left: 0,
      top: 0,
    },
    header: {
      padding: '24px 16px',
      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    },
    logo: {
      fontSize: '20px',
      fontWeight: 'bold' as const,
      color: '#6C63FF',
      marginBottom: '4px',
    },
    nav: {
      flex: 1,
      padding: '16px 0',
      overflowY: 'auto' as const,
    },
    navItem: {
      padding: '12px 16px',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      cursor: 'pointer',
      color: 'rgba(255, 255, 255, 0.65)',
      fontSize: '14px',
      transition: 'all 0.2s',
      borderLeft: '4px solid transparent',
    },
    navItemActive: {
      backgroundColor: 'rgba(108, 99, 255, 0.12)',
      color: '#6C63FF',
      borderLeftColor: '#6C63FF',
    },
    footer: {
      padding: '16px',
      borderTop: '1px solid rgba(255, 255, 255, 0.08)',
    },
    userInfo: {
      padding: '12px',
      backgroundColor: 'rgba(108, 99, 255, 0.08)',
      borderRadius: '8px',
      marginBottom: '12px',
      fontSize: '13px',
    },
    userEmail: {
      color: 'rgba(255, 255, 255, 0.65)',
      fontSize: '12px',
      marginTop: '4px',
    },
    logoutBtn: {
      width: '100%',
      padding: '10px 12px',
      backgroundColor: '#F44336',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      fontSize: '14px',
      fontWeight: 500,
    },
  };

  const navItems: Array<{ label: string; route: 'dashboard' | 'users' | 'sessions' | 'revenue'; icon: React.ReactNode }> = [
    { label: 'Dashboard', route: 'dashboard', icon: <BarChart3 size={18} /> },
    { label: 'Users', route: 'users', icon: <Users size={18} /> },
    { label: 'Sessions', route: 'sessions', icon: <Activity size={18} /> },
    { label: 'Revenue', route: 'revenue', icon: <TrendingUp size={18} /> },
  ];

  return (
    <div style={styles.sidebar}>
      <div style={styles.header}>
        <div style={styles.logo}>RolePlay AI</div>
        <div style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.35)' }}>Admin Dashboard</div>
      </div>

      <div style={styles.nav}>
        {navItems.map((item) => (
          <div
            key={item.route}
            style={{
              ...styles.navItem,
              ...(currentRoute === item.route ? styles.navItemActive : {}),
            }}
            onClick={() => onRouteChange(item.route)}
          >
            {item.icon}
            {item.label}
          </div>
        ))}
      </div>

      <div style={styles.footer}>
        <div style={styles.userInfo}>
          <div style={{ color: 'rgba(255, 255, 255, 0.85)', fontWeight: 500 }}>{user.displayName || 'Admin'}</div>
          <div style={styles.userEmail}>{user.email}</div>
        </div>
        <button style={styles.logoutBtn} onClick={onLogout}>
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
