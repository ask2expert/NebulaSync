import React from 'react';

interface StatsCardProps {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  /** When provided alongside changeSuffix, renders as raw number + suffix (e.g. "3 today") */
  changePercent?: number;
  /** Suffix appended after changePercent, e.g. " today" or " new this week" */
  changeSuffix?: string;
  /** Optional sub-label shown when changePercent is undefined */
  subLabel?: string;
}

const StatsCard: React.FC<StatsCardProps> = ({
  icon, title, value, changePercent, changeSuffix, subLabel,
}) => {
  const isPositive = (changePercent ?? 0) >= 0;

  const styles = {
    card: {
      backgroundColor: '#1A1A2E',
      borderRadius: '12px',
      padding: '20px',
      border: '1px solid rgba(255,255,255,0.08)',
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: '12px',
    },
    iconContainer: {
      width: '40px',
      height: '40px',
      backgroundColor: 'rgba(108,99,255,0.12)',
      borderRadius: '8px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#6C63FF',
    },
    title: { fontSize: '13px', color: 'rgba(255,255,255,0.6)', fontWeight: 500 },
    value: {
      fontSize: '30px',
      fontWeight: 'bold' as const,
      color: '#FFFFFF',
      marginBottom: '6px',
      lineHeight: 1.2,
    },
    change: {
      fontSize: '12px',
      color: isPositive ? '#4CAF50' : '#F44336',
    },
    subLabel: { fontSize: '12px', color: 'rgba(255,255,255,0.35)' },
  };

  const renderChange = () => {
    if (changePercent === undefined) {
      return subLabel ? <div style={styles.subLabel}>{subLabel}</div> : null;
    }
    // If suffix provided, treat changePercent as a raw count not a percentage
    if (changeSuffix) {
      return (
        <div style={styles.change}>
          {isPositive ? '↑' : '↓'} {Math.abs(changePercent)}{changeSuffix}
        </div>
      );
    }
    return (
      <div style={styles.change}>
        {isPositive ? '↑' : '↓'} {Math.abs(changePercent)}% from last week
      </div>
    );
  };

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div style={styles.title}>{title}</div>
        <div style={styles.iconContainer}>{icon}</div>
      </div>
      <div style={styles.value}>{value}</div>
      {renderChange()}
    </div>
  );
};

export default StatsCard;
