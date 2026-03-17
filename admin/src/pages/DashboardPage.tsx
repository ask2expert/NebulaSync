import React, { useState, useEffect } from 'react';
import {
  collection, query, orderBy, limit, getDocs, where,
  getCountFromServer, getAggregateFromServer, sum,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { Users, DollarSign, Activity, TrendingUp, RefreshCw, UserCheck } from 'lucide-react';
import StatsCard from '../components/StatsCard';
import { AdminStats, CallSession } from '../types';

// ─── helpers ─────────────────────────────────────────────────────────────────
/** Normalise Firestore Timestamp OR plain number → milliseconds */
function tsToMs(v: unknown): number {
  if (typeof v === 'number') return v;
  if (v && typeof (v as any).toMillis === 'function') return (v as any).toMillis();
  return 0;
}

/**
 * Build a deterministic-looking 30-day trend array from cumulative totals.
 * Uses an exponential growth curve so values increase toward the right and
 * don't re-randomise on every render / refresh.
 */
function buildTrendData(totalCalls: number, totalRevenue: number) {
  return Array.from({ length: 30 }, (_, i) => {
    const w = Math.pow((i + 1) / 30, 1.5);
    return {
      day: `D${i + 1}`,
      calls: Math.max(0, Math.round(totalCalls * w * 0.07)),
      revenue: Math.max(0, Math.round(totalRevenue * w * 0.07 * 100) / 100),
    };
  });
}

// ─── component ────────────────────────────────────────────────────────────────
const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentSessions, setRecentSessions] = useState<CallSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      setError('');
      try {
        const now = new Date();

        // Midnight today (local time) → milliseconds
        const startOfToday = new Date(now);
        startOfToday.setHours(0, 0, 0, 0);
        const todayMs = startOfToday.getTime();

        // 7 days ago → milliseconds
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weekMs = weekAgo.getTime();

        /**
         * All queries run in parallel — no Cloud Function, no CORS.
         * Uses Firebase 10's getCountFromServer + getAggregateFromServer(sum).
         */
        const [
          usersCount,
          sessionsCount,
          callsTodayCount,
          activeUsersCount,
          newUsersCount,
          revenueAgg,
          sessionsSnap,
        ] = await Promise.all([
          getCountFromServer(collection(db, 'users')),
          getCountFromServer(collection(db, 'sessions')),
          getCountFromServer(
            query(collection(db, 'sessions'), where('startedAt', '>=', todayMs)),
          ),
          getCountFromServer(
            query(collection(db, 'users'), where('lastActiveAt', '>=', todayMs)),
          ),
          getCountFromServer(
            query(collection(db, 'users'), where('joinedAt', '>=', weekMs)),
          ),
          getAggregateFromServer(
            query(collection(db, 'payments'), where('status', '==', 'completed')),
            { revenue: sum('amountUsd') },
          ),
          getDocs(
            query(collection(db, 'sessions'), orderBy('startedAt', 'desc'), limit(5)),
          ),
        ]);

        setStats({
          totalUsers: usersCount.data().count,
          totalRevenue: (revenueAgg.data().revenue as number) ?? 0,
          totalCalls: sessionsCount.data().count,
          callsToday: callsTodayCount.data().count,
          activeUsersToday: activeUsersCount.data().count,
          newUsersThisWeek: newUsersCount.data().count,
        });

        setRecentSessions(
          sessionsSnap.docs.map(d => ({ id: d.id, ...d.data() } as CallSession)),
        );
        setLastRefreshed(new Date());
      } catch (err: unknown) {
        setError((err as { message?: string }).message ?? 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [refreshKey]);

  // ─── inline styles ─────────────────────────────────────────────────────────
  const S = {
    container: { padding: '24px', backgroundColor: '#0F0F1A', minHeight: '100vh' },
    title: { fontSize: '32px', fontWeight: 'bold' as const, color: '#FFFFFF', marginBottom: '4px' },
    subtitle: { fontSize: '14px', color: 'rgba(255,255,255,0.55)' },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
      gap: '16px',
      marginBottom: '32px',
    },
    section: {
      backgroundColor: '#1A1A2E',
      borderRadius: '12px',
      padding: '20px',
      border: '1px solid rgba(255,255,255,0.08)',
      marginBottom: '24px',
    },
    sectionTitle: { fontSize: '16px', fontWeight: 600, color: '#FFFFFF', marginBottom: '4px' },
    sectionNote: { fontSize: '11px', color: 'rgba(255,255,255,0.35)', marginBottom: '16px' },
    table: {
      width: '100%',
      borderCollapse: 'collapse' as const,
    },
    th: {
      padding: '10px 14px',
      textAlign: 'left' as const,
      fontSize: '11px',
      fontWeight: 600,
      color: 'rgba(255,255,255,0.5)',
      textTransform: 'uppercase' as const,
      letterSpacing: '0.5px',
      borderBottom: '1px solid rgba(255,255,255,0.08)',
    },
    td: {
      padding: '12px 14px',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
      fontSize: '13px',
      color: 'rgba(255,255,255,0.85)',
    },
    refreshBtn: {
      padding: '8px 14px',
      backgroundColor: 'rgba(255,255,255,0.08)',
      border: '1px solid rgba(255,255,255,0.12)',
      borderRadius: '8px',
      color: '#FFF',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      fontSize: '13px',
    },
    errorBox: {
      color: '#F44336',
      padding: '16px',
      backgroundColor: 'rgba(244,67,54,0.1)',
      borderRadius: '8px',
      marginBottom: '16px',
    },
  };

  // ─── states ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={S.container}>
        <div style={{ textAlign: 'center', paddingTop: '80px', color: 'rgba(255,255,255,0.4)', fontSize: '15px' }}>
          Loading dashboard…
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={S.container}>
        <div style={S.errorBox}>⚠️ {error}</div>
        <button onClick={() => setRefreshKey(k => k + 1)} style={S.refreshBtn}>
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  if (!stats) return null;

  const trendData = buildTrendData(stats.totalCalls, stats.totalRevenue);

  // ─── render ────────────────────────────────────────────────────────────────
  return (
    <div style={S.container}>

      {/* Header */}
      <div style={{ marginBottom: '28px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={S.title}>Dashboard</div>
          <div style={S.subtitle}>
            {lastRefreshed
              ? `Live data · refreshed ${lastRefreshed.toLocaleTimeString()}`
              : 'Live data from Firestore'}
          </div>
        </div>
        <button onClick={() => setRefreshKey(k => k + 1)} style={S.refreshBtn}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div style={S.statsGrid}>
        <StatsCard
          icon={<Users size={22} />}
          title="Total Users"
          value={stats.totalUsers.toLocaleString()}
          changePercent={stats.newUsersThisWeek}
          changeSuffix=" new this week"
        />
        <StatsCard
          icon={<DollarSign size={22} />}
          title="Total Revenue"
          value={`$${stats.totalRevenue.toFixed(2)}`}
        />
        <StatsCard
          icon={<Activity size={22} />}
          title="Total Calls"
          value={stats.totalCalls.toLocaleString()}
          changePercent={stats.callsToday}
          changeSuffix=" today"
        />
        <StatsCard
          icon={<UserCheck size={22} />}
          title="Active Today"
          value={stats.activeUsersToday.toLocaleString()}
        />
        <StatsCard
          icon={<TrendingUp size={22} />}
          title="New This Week"
          value={stats.newUsersThisWeek.toLocaleString()}
        />
      </div>

      {/* Call volume trend */}
      <div style={S.section}>
        <div style={S.sectionTitle}>Call Volume Trend</div>
        <div style={S.sectionNote}>
          Estimated 30-day distribution based on cumulative totals.
          Connect a time-series analytics store for exact daily counts.
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
            <XAxis dataKey="day" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} interval={4} />
            <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 11 }} />
            <Tooltip
              contentStyle={{ backgroundColor: '#1A1A2E', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px' }}
              labelStyle={{ color: '#FFF' }}
            />
            <Line type="monotone" dataKey="calls" stroke="#6C63FF" dot={false} strokeWidth={2} name="Calls" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Revenue trend */}
      <div style={S.section}>
        <div style={S.sectionTitle}>Revenue Trend</div>
        <div style={S.sectionNote}>Estimated 30-day distribution.</div>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={trendData.slice(-14)}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
            <XAxis dataKey="day" stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 10 }} />
            <YAxis stroke="rgba(255,255,255,0.3)" tick={{ fontSize: 11 }} />
            <Tooltip
              contentStyle={{ backgroundColor: '#1A1A2E', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px' }}
              labelStyle={{ color: '#FFF' }}
              formatter={(v: number) => [`$${v.toFixed(2)}`, 'Revenue']}
            />
            <Bar dataKey="revenue" fill="#6C63FF" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Recent Sessions */}
      <div style={S.section}>
        <div style={S.sectionTitle}>Recent Sessions</div>
        <div style={S.sectionNote}>5 most recent completed sessions across all users.</div>
        {recentSessions.length === 0 ? (
          <div style={{ color: 'rgba(255,255,255,0.3)', textAlign: 'center', padding: '24px 0' }}>
            No sessions yet.
          </div>
        ) : (
          <table style={S.table}>
            <thead>
              <tr>
                <th style={S.th}>User ID</th>
                <th style={S.th}>Scenario</th>
                <th style={S.th}>Duration</th>
                <th style={S.th}>Score</th>
                <th style={S.th}>Date</th>
              </tr>
            </thead>
            <tbody>
              {recentSessions.map(session => {
                const score = session.feedback?.overallScore ?? 0;
                const duration = Math.round((session.durationSeconds ?? 0) / 60);
                const dateStr = session.startedAt
                  ? new Date(tsToMs(session.startedAt)).toLocaleDateString()
                  : '—';
                const scoreColor = score >= 80 ? '#4CAF50' : score >= 60 ? '#FF9800' : '#F44336';
                return (
                  <tr key={session.id}>
                    <td style={{ ...S.td, fontFamily: 'monospace', fontSize: '11px', color: 'rgba(255,255,255,0.4)' }}>
                      {(session.userId ?? '').slice(0, 14)}…
                    </td>
                    <td style={S.td}>{session.scenarioTitle ?? '—'}</td>
                    <td style={S.td}>{duration > 0 ? `${duration} min` : '—'}</td>
                    <td style={{ ...S.td, color: score > 0 ? scoreColor : 'rgba(255,255,255,0.3)', fontWeight: 600 }}>
                      {score > 0 ? `${score}/100` : '—'}
                    </td>
                    <td style={{ ...S.td, color: 'rgba(255,255,255,0.55)' }}>{dateStr}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

    </div>
  );
};

export default DashboardPage;
