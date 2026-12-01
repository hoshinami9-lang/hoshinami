

import React, { useEffect, useState } from 'react';
import { supabase } from './src/supabase';
import {
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  LogOut,
  Users,
  Film,
  RefreshCw,
  Lock,
  AlertCircle,
  Menu,
  X
} from 'lucide-react';

export default function Admin() {
  const [status, setStatus] = useState('checking');
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('overview');
  const [reviews, setReviews] = useState([]);
  const [reviewCount, setReviewCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setStatus('error');
      setError('Supabase is not configured.');
      return;
    }

    let active = true;

    async function verifyAdmin(session) {
      if (!active) return;

      if (!session?.user) {
        setUser(null);
        setStatus('unauthorized');
        return;
      }

      setStatus('checking');
      setUser(session.user);

      const { data, error } = await supabase
        .from('admin_roles')
        .select('role')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (!active) return;

      if (error || data?.role !== 'admin') {
        setStatus('unauthorized');
        return;
      }

      setStatus('admin');
      loadDashboard();
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        setError(error.message);
        setStatus('error');
        return;
      }

      verifyAdmin(data.session);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setUser(null);
        setStatus('unauthorized');
      } else {
        verifyAdmin(session);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function loadDashboard() {
    if (!supabase) return;

    setLoading(true);
    setError('');

    const [reviewResult, countResult] = await Promise.all([
      supabase
        .from('reviews')
        .select('id, user_id, anime_title, score, body, created_at')
        .order('created_at', { ascending: false })
        .limit(8),

      supabase
        .from('reviews')
        .select('id', { count: 'exact', head: true })
    ]);

    if (reviewResult.error) {
      setError(reviewResult.error.message);
    } else {
      setReviews(reviewResult.data || []);
    }

    if (countResult.error) {
      setReviewCount(0);
    } else {
      setReviewCount(countResult.count || 0);
    }

    setLoading(false);
  }

  async function handleSignOut() {
    await supabase?.auth.signOut();
  }

  const styles = {
    page: {
      minHeight: '100vh',
      background: '#0c0917',
      color: '#f4efff',
      fontFamily: 'Arial, sans-serif',
      padding: '20px',
      boxSizing: 'border-box'
    },
    panel: {
      background: '#181329',
      border: '1px solid #302447',
      borderRadius: '14px',
      padding: '20px'
    },
    button: {
      background: '#251b3d',
      border: '1px solid #44345f',
      color: '#e6d9ff',
      padding: '11px 14px',
      borderRadius: '9px',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '9px',
      width: '100%',
      textAlign: 'left',
      fontSize: '14px'
    },
    muted: {
      color: '#a99cbd',
      fontSize: '13px'
    }
  };

  if (status === 'checking') {
    return (
      <div style={{
        ...styles.page,
        display: 'grid',
        placeItems: 'center'
      }}>
        <div style={styles.panel}>
          <ShieldCheck size={32} />
          <h2>Verifying administrator...</h2>
          <p style={styles.muted}>
            Checking your HoshiNami permissions.
          </p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div style={{
        ...styles.page,
        display: 'grid',
        placeItems: 'center'
      }}>
        <div style={styles.panel}>
          <AlertCircle color="#ff8585" size={32} />
          <h2>Connection problem</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (status !== 'admin') {
    return (
      <div style={{
        ...styles.page,
        display: 'grid',
        placeItems: 'center'
      }}>
        <div style={{ ...styles.panel, maxWidth: '390px' }}>
          <Lock color="#c4a3ff" size={38} />
          <h2>Admin access required</h2>
          <p style={styles.muted}>
            You must sign in with an authorized HoshiNami
            administrator account to access this dashboard.
          </p>
          <button
            style={styles.button}
            onClick={() => {
              window.location.href = '/';
            }}
          >
            Return to HoshiNami
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <style>{`
        .admin-layout {
          max-width: 1150px;
          margin: auto;
          display: grid;
          grid-template-columns: 230px minmax(0, 1fr);
          gap: 22px;
        }
        .admin-stats {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 22px;
        }
        .admin-review {
          border-bottom: 1px solid #302447;
          padding: 15px 0;
        }
        .admin-review:last-child {
          border-bottom: none;
        }
        .admin-nav button {
          margin-bottom: 10px;
        }
        .admin-action {
          background: #7046aa;
          color: white;
          border: none;
          border-radius: 9px;
          padding: 11px 15px;
          cursor: pointer;
        }
        @media(max-width: 650px) {
          .admin-layout {
            grid-template-columns: 1fr;
          }
          .admin-sidebar {
            padding: 14px !important;
          }
          .admin-nav {
            display: ${menuOpen ? 'flex' : 'none'};
            flex-direction: column;
            margin-top: 14px;
          }
          .admin-stats {
            grid-template-columns: 1fr 1fr;
          }
        }
      `}</style>

      <div style={{
        maxWidth: '1150px',
        margin: '0 auto 25px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '12px'
      }}>
        <div>
          <div style={{
            color: '#c5a5ff',
            fontSize: '12px',
            letterSpacing: '2px'
          }}>
            HOSHINAMI
          </div>
          <h1 style={{ margin: '6px 0', fontSize: '25px' }}>
            Admin Dashboard
          </h1>
        </div>

        <button
          className="admin-action"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={17} /> : <Menu size={17} />}
          <span style={{ marginLeft: 6 }}>Menu</span>
        </button>
      </div>

      <div className="admin-layout">
        <aside className="admin-sidebar" style={styles.panel}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '22px'
          }}>
            <ShieldCheck color="#c4a3ff" size={27} />
            <div>
              <b>Administrator</b>
              <div style={styles.muted}>Verified access</div>
            </div>
          </div>

          <div className="admin-nav">
            <button
              style={{
                ...styles.button,
                background: tab === 'overview' ? '#49316e' : '#251b3d'
              }}
              onClick={() => {
                setTab('overview');
                setMenuOpen(false);
              }}
            >
              <LayoutDashboard size={17} />
              Overview
            </button>

            <button
              style={{
                ...styles.button,
                background: tab === 'reviews' ? '#49316e' : '#251b3d'
              }}
              onClick={() => {
                setTab('reviews');
                setMenuOpen(false);
              }}
            >
              <MessageSquare size={17} />
              Community Reviews
            </button>
          </div>

          <div style={{
            borderTop: '1px solid #302447',
            marginTop: '20px',
            paddingTop: '18px'
          }}>
            <div style={styles.muted}>SIGNED IN AS</div>
            <p style={{
              fontSize: '12px',
              overflowWrap: 'anywhere'
            }}>
              {user?.email}
            </p>

            <button
              style={{
                ...styles.button,
                color: '#ffaaaa'
              }}
              onClick={handleSignOut}
            >
              <LogOut size={17} />
              Sign out
            </button>
          </div>
        </aside>

        <main>
          {tab === 'overview' && (
            <>
              <div style={{ marginBottom: '22px' }}>
                <div style={styles.muted}>WELCOME BACK</div>
                <h2 style={{ margin: '7px 0' }}>
                  HoshiNami Overview
                </h2>
                <p style={styles.muted}>
                  Manage and monitor your anime discovery platform.
                </p>
              </div>

              <div className="admin-stats">
                <div style={styles.panel}>
                  <MessageSquare color="#c4a3ff" />
                  <p style={styles.muted}>Total Reviews</p>
                  <h2 style={{ fontSize: '28px', margin: 0 }}>
                    {reviewCount}
                  </h2>
                </div>

                <div style={styles.panel}>
                  <ShieldCheck color="#c4a3ff" />
                  <p style={styles.muted}>Admin Status</p>
                  <h2 style={{
                    fontSize: '21px',
                    margin: 0,
                    color: '#8ee5b2'
                  }}>
                    Active
                  </h2>
                </div>
              </div>

              <div style={styles.panel}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  <h3>Recent Reviews</h3>
                  <button
                    className="admin-action"
                    onClick={loadDashboard}
                    disabled={loading}
                  >
                    <RefreshCw size={15} />
                  </button>
                </div>

                {error && (
                  <p style={{ color: '#ffaaaa' }}>{error}</p>
                )}

                {loading ? (
                  <p style={styles.muted}>Loading reviews...</p>
                ) : reviews.length === 0 ? (
                  <p style={styles.muted}>No reviews found.</p>
                ) : reviews.slice(0, 5).map(review => (
                  <div className="admin-review" key={review.id}>
                    <b>{review.anime_title || 'Anime'}</b>
                    <p style={styles.muted}>
                      Score: {review.score}/10
                    </p>
                    <p style={{
                      fontSize: '14px',
                      overflowWrap: 'anywhere'
                    }}>
                      {review.body}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'reviews' && (
            <div style={styles.panel}>
              <h2>Community Reviews</h2>
              <p style={styles.muted}>
                Review overview. Moderation actions will be added
                after database permissions are configured.
              </p>

              {reviews.length === 0 ? (
                <p style={styles.muted}>No reviews available.</p>
              ) : reviews.map(review => (
                <div className="admin-review" key={review.id}>
                  <b>{review.anime_title || 'Anime'}</b>
                  <p style={styles.muted}>
                    Rating: {review.score}/10
                  </p>
                  <p style={{ fontSize: '14px' }}>
                    {review.body}
                  </p>
                  <small style={styles.muted}>
                    {review.created_at
                      ? new Date(review.created_at).toLocaleDateString()
                      : ''}
                  </small>
                </div>
              ))}
            </div>
          )}

          <div style={{
            ...styles.panel,
            marginTop: '20px',
            display: 'flex',
            gap: '12px',
            alignItems: 'center'
          }}>
            <Film color="#c4a3ff" size={25} />
            <div>
              <b>Anime Management</b>
              <p style={styles.muted}>
                Coming in the next development step.
              </p>
            </div>
          </div>
        </main>
      </div>

      <footer style={{
        maxWidth: '1150px',
        margin: '35px auto 0',
        textAlign: 'center',
        ...styles.muted
      }}>
        HOSHINAMI ADMIN PANEL · BETA
      </footer>
    </div>
  );
}
