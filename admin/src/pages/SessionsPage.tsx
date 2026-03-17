import React, { useState, useEffect, useCallback } from 'react';
import {
  collection, query, orderBy, limit, getDocs, where, Timestamp,
  startAfter, DocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../firebase';
import { ChevronDown, ChevronUp, RefreshCw, Search } from 'lucide-react';
import { CallSession } from '../types';

const PAGE_SIZE = 20;

const scoreColor = (score: number) =>
  score >= 80 ? '#4CAF50' : score >= 60 ? '#FF9800' : '#F44336';

const SessionsPage: React.FC = () => {
  const [sessions, setSessions] = useState<CallSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchUserId, setSearchUserId] = useState('');
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const fetchSessions = useCallback(async (reset = false) => {
    setLoading(true);
    setError('');
    try {
      let q = query(
        collection(db, 'sessions'),
        ...(filterStatus !== 'all' ? [where('status', '==', filterStatus)] : []),
        orderBy('startedAt', 'desc'),
        limit(PAGE_SIZE + 1),
        ...(reset || !lastDoc ? [] : [startAfter(lastDoc)]),
      );

      const snap = await getDocs(q);
      const docs = snap.docs.slice(0, PAGE_SIZE).map(d => ({ id: d.id, ...d.data() } as CallSession));
      setHasMore(snap.docs.length > PAGE_SIZE);
      setLastDoc(snap.docs[PAGE_SIZE - 1] ?? null);
      setSessions(prev => reset ? docs : [...prev, ...docs]);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch sessions');
    } finally {
      setLoading(false);
    }
  }, [filterStatus, lastDoc]);

  useEffect(() => {
    setLastDoc(null);
    setSessions([]);
    fetchSessions(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus]);

  const displayed = searchUserId.trim()
    ? sessions.filter(s => s.userId?.includes(searchUserId.trim()))
    : sessions;

  const S = {
    container: { padding: '24px', backgroundColor: '#0F0F1A', minHeight: '100vh' },
    topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' },
    title: { fontSize: '28px', fontWeight: 'bold' as const, color: '#FFFFFF', marginBottom: '4px' },
    subtitle: { fontSize: '14px', color: 'rgba(255,255,255,0.45)' },
    filterRow: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' as const },
    filterBtn: (active: boolean) => ({
      padding: '8px 14px',
      backgroundColor: active ? '#6C63FF' : '#1A1A2E',
      border: `1px solid ${active ? '#6C63FF' : 'rgba(255,255,255,0.08)'}`,
      borderRadius: '6px',
      color: active ? '#FFFFFF' : 'rgba(255,255,255,0.65)',
      cursor: 'pointer',
      fontSize: '13px',
      fontWeight: 500,
    }),
    searchInput: {
      padding: '8px 12px 8px 34px',
      backgroundColor: '#1A1A2E',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: '8px',
      color: '#FFFFFF',
      fontSize: '13px',
      width: '220px',
      outline: 'none',
    },
    card: {
      backgroundColor: '#1A1A2E',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: '12px',
      marginBottom: '10px',
      cursor: 'pointer',
      overflow: 'hidden',
    },
    cardHeader: {
      padding: '14px 16px',
      display: 'flex',
      alignItems: 'center',
      gap: '14px',
    },
    score: (v: number) => ({
      width: '44px',
      height: '44px',
      borderRadius: '8px',
      backgroundColor: scoreColor(v) + '25',
      border: `2px solid ${scoreColor(v)}`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      fontSize: '14px',
      fontWeight: 'bold' as const,
      color: scoreColor(v),
    }),
    info: { flex: 1, minWidth: 0 },
    scenarioTitle: { fontSize: '14px', fontWeight: 600, color: '#FFFFFF', marginBottom: '3px' },
    meta: { fontSize: '12px', color: 'rgba(255,255,255,0.5)' },
    duration: { fontSize: '12px', color: 'rgba(255,255,255,0.65)', minWidth: '56px', textAlign: 'right' as const },
    expandedContent: {
      padding: '16px',
      backgroundColor: '#232345',
      borderTop: '1px solid rgba(255,255,255,0.08)',
    },
    transcriptBubble: (role: string) => ({
      marginBottom: '8px',
      padding: '10px 14px',
      backgroundColor: role === 'assistant' ? 'rgba(108,99,255,0.12)' : 'rgba(255,255,255,0.05)',
      borderRadius: '8px',
      borderLeft: `3px solid ${role === 'assistant' ? '#6C63FF' : 'rgba(255,255,255,0.2)'}`,
    }),
    roleLabel: (role: string) => ({
      fontSize: '10px',
      fontWeight: 700,
      letterSpacing: '0.5px',
      color: role === 'assistant' ? '#6C63FF' : 'rgba(255,255,255,0.5)',
      textTransform: 'uppercase' as const,
      marginBottom: '4px',
    }),
    transcriptText: { fontSize: '13px', color: 'rgba(255,255,255,0.85)', lineHeight: '1.45' },
    loadMoreBtn: {
      display: 'block',
      width: '100%',
      padding: '12px',
      backgroundColor: 'rgba(108,99,255,0.12)',
      border: '1px solid rgba(108,99,255,0.3)',
      borderRadius: '8px',
      color: '#6C63FF',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: 500,
      marginTop: '8px',
    },
    error: { color: '#F44336', padding: '16px', backgroundColor: 'rgba(244,67,54,0.1)', borderRadius: '8px', marginBottom: '16px' },
    empty: { color: 'rgba(255,255,255,0.35)', textAlign: 'center' as const, padding: '40px 0' },
  };

  const formatDate = (v?: number | Timestamp) => {
    if (!v) return '—';
    const ms = typeof v === 'number' ? v : v.toMillis();
    return new Date(ms).toLocaleString();
  };

  return (
    <div style={S.container}>
      {/* Header */}
      <div style={S.topBar}>
        <div>
          <div style={S.title}>Call Sessions</div>
          <div style={S.subtitle}>{loading ? 'Loading…' : `${displayed.length} sessions shown`}</div>
        </div>
        <div style={S.filterRow}>
          {/* Search by userId */}
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
            <input
              type="text"
              placeholder="Filter by user ID…"
              value={searchUserId}
              onChange={e => setSearchUserId(e.target.value)}
              style={S.searchInput}
            />
          </div>
          {/* Status filters */}
          {['all', 'ended', 'active', 'error'].map(f => (
            <button key={f} style={S.filterBtn(filterStatus === f)} onClick={() => setFilterStatus(f)}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
          <button
            style={{ ...S.filterBtn(false), display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => { setLastDoc(null); setSessions([]); fetchSessions(true); }}
          >
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      {error && <div style={S.error}>Error: {error}</div>}

      {/* Session cards */}
      {displayed.length === 0 && !loading ? (
        <div style={S.empty}>No sessions found.</div>
      ) : (
        displayed.map(session => {
          const score = session.feedback?.overallScore ?? 0;
          const duration = Math.round((session.durationSeconds ?? 0) / 60);
          const ts = formatDate(session.startedAt as unknown as number | Timestamp | undefined);

          return (
            <div
              key={session.id}
              style={S.card}
              onClick={() => setExpandedId(expandedId === session.id ? null : session.id)}
            >
              <div style={S.cardHeader}>
                {score > 0 ? (
                  <div style={S.score(score)}>{score}</div>
                ) : (
                  <div style={{ ...S.score(0), color: 'rgba(255,255,255,0.3)', borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'transparent' }}>—</div>
                )}
                <div style={S.info}>
                  <div style={S.scenarioTitle}>{session.scenarioTitle ?? 'Unknown Scenario'}</div>
                  <div style={S.meta}>
                    uid: {session.userId} • {session.difficulty ?? '—'} • {ts}
                  </div>
                </div>
                <div style={S.duration}>{duration > 0 ? `${duration}m` : '—'}</div>
                <div style={{ color: 'rgba(255,255,255,0.4)' }}>
                  {expandedId === session.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </div>
              </div>

              {expandedId === session.id && (
                <div style={S.expandedContent}>
                  {/* Feedback summary */}
                  {session.feedback && (
                    <div style={{ marginBottom: '16px', padding: '12px', backgroundColor: 'rgba(108,99,255,0.1)', borderRadius: '8px', border: '1px solid rgba(108,99,255,0.2)' }}>
                      <div style={{ fontSize: '12px', fontWeight: 600, color: '#6C63FF', marginBottom: '6px' }}>AI FEEDBACK</div>
                      <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.8)', lineHeight: '1.45', marginBottom: '8px' }}>
                        {session.feedback.summary}
                      </div>
                      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', marginBottom: '4px' }}>STRENGTHS</div>
                          {session.feedback.strengths?.slice(0, 2).map((s, i) => (
                            <div key={i} style={{ fontSize: '12px', color: '#4CAF50', marginBottom: '2px' }}>✓ {s}</div>
                          ))}
                        </div>
                        <div>
                          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', marginBottom: '4px' }}>IMPROVEMENTS</div>
                          {session.feedback.improvements?.slice(0, 2).map((s, i) => (
                            <div key={i} style={{ fontSize: '12px', color: '#FF9800', marginBottom: '2px' }}>→ {s}</div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Transcript */}
                  {session.transcript && session.transcript.length > 0 ? (
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.45)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Transcript ({session.transcript.length} turns)
                      </div>
                      {session.transcript.slice(0, 6).map((item, idx) => (
                        <div key={idx} style={S.transcriptBubble(item.role)}>
                          <div style={S.roleLabel(item.role)}>{item.role === 'user' ? 'User' : 'AI'}</div>
                          <div style={S.transcriptText}>{item.text}</div>
                        </div>
                      ))}
                      {session.transcript.length > 6 && (
                        <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)', paddingLeft: '4px' }}>
                          + {session.transcript.length - 6} more turns…
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.3)' }}>No transcript available.</div>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}

      {loading && (
        <div style={{ color: 'rgba(255,255,255,0.45)', textAlign: 'center', padding: '24px 0' }}>Loading…</div>
      )}

      {hasMore && !loading && (
        <button
          style={S.loadMoreBtn}
          onClick={() => fetchSessions(false)}
        >
          Load more sessions
        </button>
      )}
    </div>
  );
};

export default SessionsPage;
