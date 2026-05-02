import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import './App.css';

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function cleanMessage(msg) {
  if (!msg) return '';
  return msg.charAt(0).toUpperCase() + msg.slice(1).replace(/[-_]/g, ' ');
}

export default function App() {
  const [notifications, setNotifications] = useState([]);
  const [limit, setLimit] = useState(10);
  const [filter, setFilter] = useState('All');
  const [viewedIds, setViewedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('viewedIds') || '[]'); }
    catch { return []; }
  });

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await axios.get(`/api/priority-inbox?limit=${limit}`);
      if (res.data?.data?.notifications) {
        setNotifications(res.data.data.notifications.map(n => ({
          id: n.id, type: n.type, message: n.message,
          timestamp: n.timestamp, priorityScore: n.priorityScore
        })));
      }
    } catch (err) { console.error(err); }
  }, [limit]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);
  useEffect(() => { localStorage.setItem('viewedIds', JSON.stringify(viewedIds)); }, [viewedIds]);

  function markViewed(id) {
    if (!viewedIds.includes(id)) setViewedIds(prev => [...prev, id]);
  }

  const types = [...new Set(notifications.map(n => n.type))].filter(Boolean);
  const filtered = notifications.filter(n => filter === 'All' || n.type === filter);

  return (
    <div className="container">
      <div className="page-header">
        <h1 className="page-title">Notifications</h1>
        <p className="page-subtitle">Priority inbox — {filtered.length} items</p>
      </div>

      <div className="controls">
        <label>Show</label>
        <input type="number" value={limit} min={1} max={100}
          onChange={e => setLimit(Math.max(1, Math.min(100, Number(e.target.value || 10))))} />
        <label>Filter</label>
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="All">All</option>
          {types.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <button className="btn-refresh" onClick={fetchNotifications}>Refresh</button>
      </div>

      <hr className="divider" />

      {filtered.length === 0 ? (
        <div className="empty">No notifications found.</div>
      ) : (
        filtered.map(n => {
          const viewed = viewedIds.includes(n.id);
          return (
            <div className="notif-item" key={n.id}>
              <div className="notif-left">
                <div className="notif-top">
                  <span className="notif-type">{n.type}</span>
                  {!viewed && <span className="notif-new">NEW</span>}
                </div>
                <div className="notif-message">{cleanMessage(n.message)}</div>
                <div className="notif-time">{formatTime(n.timestamp)}</div>
              </div>
              <div className="notif-right">
                <span className="notif-score">{n.priorityScore}</span>
                <button className={`btn-view ${viewed ? 'done' : ''}`}
                  onClick={() => markViewed(n.id)}>
                  {viewed ? 'Viewed' : 'Mark read'}
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
