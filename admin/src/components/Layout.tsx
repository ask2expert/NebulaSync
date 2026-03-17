import React from 'react';

interface LayoutProps {
  sidebar: React.ReactNode;
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ sidebar, children }) => {
  const styles = {
    container: {
      display: 'flex',
      height: '100vh',
      backgroundColor: '#0F0F1A',
    },
    main: {
      flex: 1,
      marginLeft: '280px',
      overflowY: 'auto' as const,
      backgroundColor: '#0F0F1A',
    },
  };

  return (
    <div style={styles.container}>
      {sidebar}
      <div style={styles.main}>{children}</div>
    </div>
  );
};

export default Layout;
