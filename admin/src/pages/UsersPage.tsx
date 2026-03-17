import React, { useState, useEffect } from 'react';
import { auth } from '../firebase';
import { ChevronDown, ChevronUp, Edit2, Lock, Shield } from 'lucide-react';
import { AdminUser } from '../types';

const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [adjustValue, setAdjustValue] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch('https://us-central1-nebula-sync-ai.cloudfunctions.net/api/adminGetUsers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ pageSize: 50 }),
      });
      if (!response.ok) throw new Error('Failed to fetch users');
      const data = await response.json();
      setUsers(data.users);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const handleAdjustCredits = async () => {
    if (!selectedUser || !adjustValue || !adjustReason) return;

    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch('https://us-central1-nebula-sync-ai.cloudfunctions.net/api/adminUpdateCredits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          uid: selectedUser.uid,
          adjustSeconds: Math.round(parseInt(adjustValue, 10) * 60),
          reason: adjustReason,
        }),
      });
      if (!response.ok) throw new Error('Failed to update credits');
      setShowModal(false);
      setAdjustValue('');
      setAdjustReason('');
      setSelectedUser(null);
      await fetchUsers();
    } catch (err: unknown) {
      alert(`Error: ${(err as { message?: string }).message}`);
    }
  };

  const handleSuspend = async (uid: string, isSuspended: boolean) => {
    try {
      const idToken = await auth.currentUser?.getIdToken();
      const response = await fetch('https://us-central1-nebula-sync-ai.cloudfunctions.net/api/adminSuspendUser', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({ targetUid: uid, isSuspended: !isSuspended }),
      });
      if (!response.ok) throw new Error('Failed to suspend user');
      await fetchUsers();
    } catch (err: unknown) {
      alert(`Error: ${(err as { message?: string }).message}`);
    }
  };

  const filteredUsers = users.filter(
    (u) => u.email.toLowerCase().includes(searchTerm.toLowerCase()) || u.displayName.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const styles = {
    container: {
      padding: '24px',
      backgroundColor: '#0F0F1A',
      minHeight: '100vh',
    },
    header: {
      marginBottom: '24px',
    },
    title: {
      fontSize: '28px',
      fontWeight: 'bold' as const,
      color: '#FFFFFF',
      marginBottom: '16px',
    },
    searchBox: {
      padding: '10px 12px',
      backgroundColor: '#1A1A2E',
      border: '1px solid rgba(255, 255, 255, 0.08)',
      borderRadius: '8px',
      color: '#FFFFFF',
      fontSize: '14px',
      width: '100%',
      maxWidth: '300px',
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse' as const,
      backgroundColor: '#1A1A2E',
      borderRadius: '12px',
      overflow: 'hidden',
      border: '1px solid rgba(255, 255, 255, 0.08)',
    },
    tableHeader: {
      backgroundColor: '#232345',
      padding: '12px 16px',
      textAlign: 'left' as const,
      fontSize: '12px',
      fontWeight: 600,
      color: 'rgba(255, 255, 255, 0.65)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    },
    tableRow: {
      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      cursor: 'pointer',
      transition: 'background-color 0.2s',
    },
    tableCell: {
      padding: '12px 16px',
      fontSize: '14px',
      color: 'rgba(255, 255, 255, 0.85)',
    },
    expandedRow: {
      backgroundColor: '#232345',
      padding: '16px',
    },
    modal: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    },
    modalContent: {
      backgroundColor: '#1A1A2E',
      borderRadius: '12px',
      padding: '24px',
      width: '100%',
      maxWidth: '400px',
      border: '1px solid rgba(255, 255, 255, 0.08)',
    },
    button: {
      padding: '8px 12px',
      borderRadius: '6px',
      border: 'none',
      fontSize: '12px',
      fontWeight: 500,
      cursor: 'pointer',
      marginRight: '8px',
    },
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={{ color: 'rgba(255, 255, 255, 0.65)' }}>Loading users...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.title}>Users Management</div>
        <input
          type="text"
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={styles.searchBox}
        />
      </div>

      {error && <div style={{ color: '#F44336', marginBottom: '16px' }}>Error: {error}</div>}

      <table style={styles.table}>
        <thead>
          <tr style={{ backgroundColor: '#232345' }}>
            <th style={styles.tableHeader}>Name</th>
            <th style={styles.tableHeader}>Email</th>
            <th style={styles.tableHeader}>Balance</th>
            <th style={styles.tableHeader}>Calls</th>
            <th style={styles.tableHeader}>Status</th>
            <th style={styles.tableHeader}></th>
          </tr>
        </thead>
        <tbody>
          {filteredUsers.map((user) => (
            <React.Fragment key={user.uid}>
              <tr
                style={{ ...styles.tableRow }}
                onClick={() => setExpandedUserId(expandedUserId === user.uid ? null : user.uid)}
              >
                <td style={styles.tableCell}>{user.displayName || 'N/A'}</td>
                <td style={styles.tableCell}>{user.email}</td>
                <td style={styles.tableCell}>{Math.floor(user.credits.balanceSeconds / 60)} min</td>
                <td style={styles.tableCell}>{user.totalCalls}</td>
                <td style={styles.tableCell}>
                  {user.isSuspended ? (
                    <span style={{ color: '#F44336' }}>Suspended</span>
                  ) : (
                    <span style={{ color: '#4CAF50' }}>Active</span>
                  )}
                </td>
                <td style={styles.tableCell}>{expandedUserId === user.uid ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</td>
              </tr>

              {expandedUserId === user.uid && (
                <tr>
                  <td colSpan={6} style={{ padding: '0' }}>
                    <div style={styles.expandedRow}>
                      <div style={{ marginBottom: '12px' }}>
                        <div style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.65)', marginBottom: '4px' }}>Joined</div>
                        <div style={{ color: '#FFFFFF' }}>{new Date(user.joinedAt).toLocaleDateString()}</div>
                      </div>

                      <div style={{ marginBottom: '12px' }}>
                        <div style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.65)', marginBottom: '4px' }}>Total Purchased</div>
                        <div style={{ color: '#FFFFFF' }}>{Math.floor(user.credits.totalPurchasedSeconds / 60)} minutes</div>
                      </div>

                      <div style={{ marginBottom: '16px' }}>
                        <div style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.65)', marginBottom: '4px' }}>Total Used</div>
                        <div style={{ color: '#FFFFFF' }}>{user.totalMinutesUsed} minutes</div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          style={{
                            ...styles.button,
                            backgroundColor: '#6C63FF',
                            color: 'white',
                          }}
                          onClick={() => {
                            setSelectedUser(user);
                            setShowModal(true);
                          }}
                        >
                          <Edit2 size={14} style={{ marginRight: '4px' }} />
                          Adjust Credits
                        </button>

                        <button
                          style={{
                            ...styles.button,
                            backgroundColor: user.isSuspended ? '#4CAF50' : '#F44336',
                            color: 'white',
                          }}
                          onClick={() => handleSuspend(user.uid, user.isSuspended ?? false)}
                        >
                          <Lock size={14} style={{ marginRight: '4px' }} />
                          {user.isSuspended ? 'Unsuspend' : 'Suspend'}
                        </button>

                        {!user.isAdmin && (
                          <button
                            style={{
                              ...styles.button,
                              backgroundColor: '#FF9800',
                              color: 'white',
                            }}
                          >
                            <Shield size={14} style={{ marginRight: '4px' }} />
                            Make Admin
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </table>

      {showModal && selectedUser && (
        <div style={styles.modal} onClick={() => setShowModal(false)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px', color: '#FFFFFF' }}>Adjust Credits</div>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.65)', display: 'block', marginBottom: '4px' }}>
                Minutes to Add/Remove
              </label>
              <input
                type="number"
                value={adjustValue}
                onChange={(e) => setAdjustValue(e.target.value)}
                placeholder="60"
                style={{
                  width: '100%',
                  padding: '8px',
                  backgroundColor: '#0F0F1A',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '6px',
                  color: '#FFFFFF',
                }}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.65)', display: 'block', marginBottom: '4px' }}>
                Reason
              </label>
              <input
                type="text"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="e.g., Promotional credit"
                style={{
                  width: '100%',
                  padding: '8px',
                  backgroundColor: '#0F0F1A',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '6px',
                  color: '#FFFFFF',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                style={{
                  flex: 1,
                  padding: '8px',
                  backgroundColor: '#6C63FF',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
                onClick={handleAdjustCredits}
              >
                Apply
              </button>
              <button
                style={{
                  flex: 1,
                  padding: '8px',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersPage;
