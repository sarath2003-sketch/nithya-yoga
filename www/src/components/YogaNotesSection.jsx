import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Trash2, X, Lock } from 'lucide-react';
import { DEFAULT_NOTES } from '../utils/storage';
import { getCurrentAccount } from '../utils/accounts';
import { getAccountIdentifier, loadUserScopedData, saveUserScopedData } from '../utils/userHistory';
import { apiFetch } from '../utils/api';

export default function YogaNotesSection({ user, lang = 'en' }) {
  const activeAccount = user?.email || user?.username ? user : getCurrentAccount();
  const acctKey = getAccountIdentifier(activeAccount);

  const [notes, setNotes] = useState(() => loadUserScopedData('nithya_notes', DEFAULT_NOTES, activeAccount));
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newTag, setNewTag] = useState('Yoga');

  // Re-load strictly this signed-in account's notes whenever active account changes
  useEffect(() => {
    setNotes(loadUserScopedData('nithya_notes', DEFAULT_NOTES, activeAccount));
    const token = localStorage.getItem('nithya_auth_token') || localStorage.getItem('nithya_admin_token');
    if (token && activeAccount?.email) {
      apiFetch('/api/account/notes', {
        headers: { Authorization: `Bearer ${token}` }
      }).then(res => {
        if (res?.ok && Array.isArray(res.notes) && res.notes.length > 0) {
          setNotes(res.notes);
          saveUserScopedData('nithya_notes', res.notes, activeAccount);
        }
      }).catch(() => {});
    }
  }, [acctKey]);

  useEffect(() => {
    saveUserScopedData('nithya_notes', notes, activeAccount);
  }, [notes, acctKey]);

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const colors = ['icon-orange-note', 'icon-red-note', 'icon-blue-note', 'icon-teal-note'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    const createdNote = {
      id: `note-${Date.now()}`,
      title: newTitle.trim(),
      content: newContent.trim() || 'Mindful reflection...',
      date: new Date().toLocaleDateString(),
      tag: newTag,
      colorClass: randomColor
    };

    setNotes(prev => [createdNote, ...prev]);

    const token = localStorage.getItem('nithya_auth_token') || localStorage.getItem('nithya_admin_token');
    if (token) {
      apiFetch('/api/account/notes', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(createdNote)
      }).catch(() => {});
    }

    setNewTitle('');
    setNewContent('');
    setIsAdding(false);
  };

  const handleDeleteNote = (id) => {
    setNotes(prev => prev.filter(n => n.id !== id));
    const token = localStorage.getItem('nithya_auth_token') || localStorage.getItem('nithya_admin_token');
    if (token) {
      apiFetch(`/api/account/notes/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {});
    }
  };

  return (
    <div className="dashboard-card yoga-notes-card">
      <div className="card-header-row">
        <div>
          <h3 className="card-title-main">
            <BookOpen size={18} className="text-violet" />
            <span>{lang === 'ta' ? 'யோகா குறிப்புகள்' : 'Yoga Notes'}</span>
            <span className="notes-private-badge" title={lang === 'ta' ? 'தனிப்பட்ட கணக்கு தரவு' : 'Private to your signed-in account'}>
              <Lock size={11} />
              <span>{activeAccount?.username ? `@${activeAccount.username}` : 'Private'}</span>
            </span>
          </h3>
          <p className="card-sub-motto">
            {lang === 'ta'
              ? 'உங்கள் கணக்கிற்கு மட்டுமே சொந்தமான தனிப்பட்ட யோகா குறிப்புகள்.'
              : 'Private notes & reflections synced exclusively to your account.'}
          </p>
        </div>

        <button
          type="button"
          className="btn-add-note-pill"
          onClick={() => setIsAdding(!isAdding)}
        >
          {isAdding ? <X size={14} /> : <Plus size={14} />}
          <span>{isAdding ? (lang === 'ta' ? 'ரத்து' : 'Cancel') : (lang === 'ta' ? 'குறிப்பு சேர்க்க' : 'Add Note')}</span>
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleAddNote} className="inline-add-note-form">
          <input
            type="text"
            className="input-field-custom"
            placeholder={lang === 'ta' ? 'தலைப்பு...' : 'Note Title...'}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            required
          />
          <textarea
            className="input-field-custom textarea-mini"
            placeholder={lang === 'ta' ? 'குறிப்பை எழுதுங்கள்...' : 'Write note...'}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
          />
          <div className="notes-form-footer">
            <select
              className="select-field-custom"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
            >
              <option value="Yoga">Yoga</option>
              <option value="Health">Health</option>
              <option value="Routine">Routine</option>
              <option value="Wellness">Wellness</option>
            </select>
            <button type="submit" className="btn-save-note">
              {lang === 'ta' ? 'சேமி' : 'Save'}
            </button>
          </div>
        </form>
      )}

      <div className="notes-vertical-stack">
        {notes.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-muted)' }}>
            {lang === 'ta' ? 'உங்கள் தனிப்பட்ட குறிப்புகள் இங்கே சேமிக்கப்படும்.' : 'No personal notes yet — add your first reflection above.'}
          </div>
        ) : (
          notes.map((note) => (
            <div key={note.id} className="note-item-row">
              <div className={`note-icon-badge ${note.colorClass || 'icon-orange-note'}`}>
                <BookOpen size={15} />
              </div>

              <div className="note-text-block">
                <div className="note-title-line">
                  <strong className="note-title-strong">
                    {lang === 'ta' && note.titleTa ? note.titleTa : note.title}
                  </strong>
                </div>
                <p className="note-excerpt-p">
                  {lang === 'ta' && note.contentTa ? note.contentTa : (note.content || note.body)}
                </p>
                <div className="note-date-sub">
                  <span>🗓 {note.date}</span>
                </div>
              </div>

              <div className="notes-item-actions">
                <div className="note-tag-pill">
                  {lang === 'ta' && note.tagTa ? note.tagTa : (note.tag || note.category)}
                </div>
                <button
                  type="button"
                  className="btn-delete-note-mini"
                  onClick={() => handleDeleteNote(note.id)}
                  title="Delete note"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
