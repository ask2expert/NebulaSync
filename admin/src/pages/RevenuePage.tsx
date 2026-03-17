import React, { useState, useEffect } from 'react';
import {
  collection, query, orderBy, limit, getDocs, where, Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { Download, RefreshCw } from 'lucide-react';
import { PaymentRecord } from '../types';

interface MonthlyRevenue {
  month: string;
  revenue: number;
  transactions: number;
}

const PACKAGE_COLORS: Record<string, string> = {
  starter: '#6C63FF',
  popular: '#4CAF50',
  pro: '#FF9800',
  enterprise: '#F44336',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const RevenuePage: React.FC = () => {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const fetchPayments = async () => {
      setLoading(true);
      setError('');
      try {
        const q = query(
          collection(db, 'payments'),
          where('status', '==', 'completed'),
          orderBy('createdAt', 'desc'),
          limit(200),
        );
        const snap = await getDocs(q);
        setPayments(snap.docs.map(d => d.data() as PaymentRecord));
      } catch (err: unknown) {
        setError((err as { message?: string }).message || 'Failed to fetch payments');
      } finally {
        setLoading(false);
      }
    };
    fetchPayments();
  }, [refreshKey]);

  // ─── Derived analytics ───────────────────────────────────────────────────────
  const totalRevenue = payments.reduce((sum, p) => sum + p.amountUsd, 0);
  const avgOrderValue = payments.length > 0 ? totalRevenue / payments.length : 0;

  // Monthly revenue — last 6 months
  const monthlyData: MonthlyRevenue[] = (() => {
    const now = new Date();
    const buckets: MonthlyRevenue[] = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return { month: MONTHS[d.getMonth()], revenue: 0, transactions: 0 };
    });
    const cutoff = new Date(now.getFullYear(), now.getMonth() - 5, 1).getTime();
    payments.forEach(p => {
      const ts = typeof p.createdAt === 'number'
        ? p.createdAt
        : (p.createdAt as unknown as Timestamp)?.toMillis?.() ?? 0;
      if (ts < cutoff) return;
      const d = new Date(ts);
      const idx = (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - (now.getMonth() - 5);
      if (idx >= 0 && idx < 6) {
        buckets[idx].revenue += p.amountUsd;
        buckets[idx].transactions += 1;
      }
    });
    return buckets;
  })();

  // Revenue by package
  const packageRevenue = payments.reduce((acc, p) => {
    const key = p.packageLabel ?? p.packageId ?? 'Other';
    const existing = acc.find(x => x.name === key);
    if (existing) { existing.value += p.amountUsd; }
    else { acc.push({ name: key, value: p.amountUsd, packageId: p.packageId }); }
    return acc;
  }, [] as Array<{ name: string; value: number; packageId: string }>);

  const handleExport = () => {
    const csv = [
      ['Payment ID', 'Package', 'Amount (USD)', 'Status', 'Date'],
      ...payments.map(p => [
        p.id ?? p.stripeSessionId,
        p.packageLabel ?? p.packageId,
        p.amountUsd.toFixed(2),
        p.status,
        new Date(
          typeof p.createdAt === 'number'
            ? p.createdAt
            : (p.createdAt as unknown as Timestamp)?.toMillis?.() ?? 0,
        ).toLocaleDateString(),
      ]),
    ]
      .map(row => row.map(v => `"${v}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payments-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const S = {
    container: { padding: '24px', backgroundColor: '#0F0F1A', minHeight: '100vh' },
    title: { fontSize: '28px', fontWeight: 'bold' as const, color: '#FFFFFF', marginBottom: '4px' },
    subtitle: { fontSize: '14px', color: 'rgba(255,255,255,0.55)', marginBottom: '24px' },
    topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '16px',
      marginBottom: '24px',
    },
    statCard: {
      backgroundColor: '#1A1A2E',
      borderRadius: '12px',
      padding: '20px',
      border: '1px solid rgba(255,255,255,0.08)',
    },
    statValue: { fontSize: '28px', fontWeight: 'bold' as const, color: '#6C63FF' },
    statLabel: { fontSize: '12px', color: 'rgba(255,255,255,0.55)', marginTop: '4px' },
    chartSection: {
      backgroundColor: '#1A1A2E',
      borderRadius: '12px',
      padding: '20px',
      border: '1px solid rgba(255,255,255,0.08)',
      marginBottom: '24px',
    },
    chartTitle: { fontSize: '16px', fontWeight: 600, color: '#FFFFFF', marginBottom: '16px' },
    chartsRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' },
    table: {
      width: '100%',
      borderCollapse: 'collapse' as const,
      backgroundColor: '#1A1A2E',
      borderRadius: '12px',
      overflow: 'hidden',
      border: '1px solid rgba(255,255,255,0.08)',
    },
    th: {
      backgroundColor: '#232345',
      padding: '12px 16px',
      textAlign: 'left' as const,
      fontSize: '12px',
      fontWeight: 600,
      color: 'rgba(255,255,255,0.65)',
      borderBottom: '1px solid rgba(255,255,255,0.08)',
    },
    td: {
      padding: '12px 16px',
      fontSize: '14px',
      color: 'rgba(255,255,255,0.85)',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
    },
    exportBtn: {
      padding: '10px 16px',
      backgroundColor: '#6C63FF',
      color: '#FFF',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      fontSize: '14px',
      fontWeight: 500,
    },
    refreshBtn: {
      padding: '10px 16px',
      backgroundColor: 'rgba(255,255,255,0.08)',
      color: '#FFF',
      border: '1px solid rgba(255,255,255,0.12)',
      borderRadius: '8px',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      fontSize: '14px',
    },
    statusBadge: (status: string) => ({
      padding: '3px 8px',
      borderRadius: '4px',
      fontSize: '12px',
      fontWeight: 500,
      backgroundColor: status === 'completed' ? 'rgba(76,175,80,0.15)' : 'rgba(255,152,0,0.15)',
      color: status === 'completed' ? '#4CAF50' : '#FF9800',
    }),
    error: { color: '#F44336', padding: '16px', backgroundColor: 'rgba(244,67,54,0.1)', borderRadius: '8px', marginBottom: '16px' },
  };

  return (
    <div style={S.container}>
      {/* Header */}
      <div style={S.topBar}>
        <div>
          <div style={S.title}>Revenue Analytics</div>
          <div style={S.subtitle}>
            {loading ? 'Loading…' : `${payments.length} completed payments`}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button style={S.refreshBtn} onClick={() => setRefreshKey(k => k + 1)}>
            <RefreshCw size={14} />
            Refresh
          </button>
          <button style={S.exportBtn} onClick={handleExport} disabled={payments.length === 0}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {error && <div style={S.error}>Error: {error}</div>}

      {/* KPI Cards */}
      <div style={S.statsGrid}>
        <div style={S.statCard}>
          <div style={S.statValue}>${totalRevenue.toFixed(2)}</div>
          <div style={S.statLabel}>Total Revenue</div>
        </div>
        <div style={S.statCard}>
          <div style={S.statValue}>${avgOrderValue.toFixed(2)}</div>
          <div style={S.statLabel}>Avg Order Value</div>
        </div>
        <div style={S.statCard}>
          <div style={S.statValue}>{payments.length}</div>
          <div style={S.statLabel}>Total Transactions</div>
        </div>
        <div style={S.statCard}>
          <div style={{ ...S.statValue, color: '#4CAF50' }}>
            ${monthlyData[monthlyData.length - 1]?.revenue.toFixed(2) ?? '0.00'}
          </div>
          <div style={S.statLabel}>This Month</div>
        </div>
      </div>

      {/* Charts Row */}
      <div style={S.chartsRow}>
        {/* Monthly Revenue Bar */}
        <div style={S.chartSection}>
          <div style={S.chartTitle}>Monthly Revenue (Last 6 Months)</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="month" stroke="rgba(255,255,255,0.35)" fontSize={12} />
              <YAxis stroke="rgba(255,255,255,0.35)" fontSize={12} tickFormatter={v => `$${v}`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1A1A2E', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px' }}
                labelStyle={{ color: '#FFFFFF' }}
                formatter={(v: number) => [`$${v.toFixed(2)}`, 'Revenue']}
              />
              <Bar dataKey="revenue" fill="#6C63FF" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Package Pie */}
        <div style={S.chartSection}>
          <div style={S.chartTitle}>Revenue by Package</div>
          {packageRevenue.length === 0 && !loading ? (
            <div style={{ color: 'rgba(255,255,255,0.35)', textAlign: 'center', paddingTop: '60px' }}>No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={packageRevenue}
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  dataKey="value"
                  label={({ name, percent }) => `${name.split(' ')[0]} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {packageRevenue.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={PACKAGE_COLORS[entry.packageId] ?? Object.values(PACKAGE_COLORS)[index % 4]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#1A1A2E', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px' }}
                  formatter={(v: number) => [`$${v.toFixed(2)}`, 'Revenue']}
                />
                <Legend wrapperStyle={{ color: 'rgba(255,255,255,0.75)', fontSize: '13px' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Payments Table */}
      <div style={S.chartSection}>
        <div style={S.chartTitle}>Recent Payments</div>
        {loading ? (
          <div style={{ color: 'rgba(255,255,255,0.45)', padding: '24px 0' }}>Loading payments…</div>
        ) : payments.length === 0 ? (
          <div style={{ color: 'rgba(255,255,255,0.35)', padding: '24px 0' }}>No payments found.</div>
        ) : (
          <table style={S.table}>
            <thead>
              <tr>
                <th style={S.th}>Payment ID</th>
                <th style={S.th}>Package</th>
                <th style={S.th}>Amount</th>
                <th style={S.th}>Status</th>
                <th style={S.th}>Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.slice(0, 50).map(p => {
                const ts = typeof p.createdAt === 'number'
                  ? p.createdAt
                  : (p.createdAt as unknown as Timestamp)?.toMillis?.() ?? 0;
                return (
                  <tr key={p.id ?? p.stripeSessionId}>
                    <td style={{ ...S.td, fontFamily: 'monospace', fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>
                      {(p.id ?? p.stripeSessionId ?? '').slice(0, 18)}…
                    </td>
                    <td style={S.td}>{p.packageLabel ?? p.packageId}</td>
                    <td style={{ ...S.td, color: '#4CAF50', fontWeight: 600 }}>
                      ${p.amountUsd.toFixed(2)}
                    </td>
                    <td style={S.td}>
                      <span style={S.statusBadge(p.status)}>
                        {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                      </span>
                    </td>
                    <td style={{ ...S.td, color: 'rgba(255,255,255,0.55)' }}>
                      {new Date(ts).toLocaleString()}
                    </td>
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

export default RevenuePage;
