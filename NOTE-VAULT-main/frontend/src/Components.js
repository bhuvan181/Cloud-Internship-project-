import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Header Component
const Header = ({ user, logout, searchTerm, setSearchTerm, onNewNote }) => {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <h1 className="text-2xl font-bold text-gray-900">Note Vault</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search notes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64 pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <svg className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            
            <button
              onClick={onNewNote}
              className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:from-purple-600 hover:to-indigo-700 transform hover:scale-105 transition duration-200 flex items-center space-x-2"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span>New Note</span>
            </button>
            
            <div className="flex items-center space-x-3">
              <span className="text-gray-700">Welcome, {user.username}!</span>
              <button
                onClick={logout}
                className="text-gray-500 hover:text-gray-700 transition duration-200"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

// Sidebar Component
const Sidebar = ({ stats, folders, tags, currentView, setCurrentView, onRefresh }) => {
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [showNewTag, setShowNewTag] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#6366f1');

  const createFolder = async () => {
    if (!newFolderName.trim()) return;
    
    try {
      await axios.post(`${API}/folders`, { name: newFolderName });
      setNewFolderName('');
      setShowNewFolder(false);
      onRefresh();
    } catch (error) {
      console.error('Error creating folder:', error);
    }
  };

  const createTag = async () => {
    if (!newTagName.trim()) return;
    
    try {
      await axios.post(`${API}/tags`, { name: newTagName, color: newTagColor });
      setNewTagName('');
      setNewTagColor('#6366f1');
      setShowNewTag(false);
      onRefresh();
    } catch (error) {
      console.error('Error creating tag:', error);
    }
  };

  const menuItems = [
    { id: 'all', label: 'All Notes', icon: '📝', count: stats.total_notes },
    { id: 'favorites', label: 'Favorites', icon: '⭐', count: stats.favorites },
    { id: 'templates', label: 'Templates', icon: '📄', count: stats.templates },
    { id: 'recent', label: 'Recent', icon: '🕒', count: null },
    { id: 'trash', label: 'Trash', icon: '🗑️', count: stats.trash_count }
  ];

  return (
    <aside className="w-64 bg-white shadow-sm border-r border-gray-200 min-h-screen">
      <div className="p-4">
        <nav className="space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition duration-200 ${
                currentView === item.id
                  ? 'bg-purple-100 text-purple-700 nav-item-active'
                  : 'text-gray-700 hover:bg-gray-100 nav-item-inactive'
              } nav-item`}
            >
              <span className="flex items-center space-x-2">
                <span>{item.icon}</span>
                <span className="font-medium">{item.label}</span>
              </span>
              {item.count !== null && item.count > 0 && (
                <span className="bg-purple-200 text-purple-800 text-xs px-2 py-1 rounded-full">
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-8">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-gray-700">Folders</h3>
            <button
              onClick={() => setShowNewFolder(true)}
              className="text-purple-600 hover:text-purple-800 text-sm"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>
          
          {showNewFolder && (
            <div className="mb-3 space-y-2">
              <input
                type="text"
                placeholder="Folder name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                onKeyPress={(e) => e.key === 'Enter' && createFolder()}
              />
              <div className="flex space-x-2">
                <button
                  onClick={createFolder}
                  className="bg-purple-500 text-white px-2 py-1 rounded text-xs hover:bg-purple-600"
                >
                  Create
                </button>
                <button
                  onClick={() => setShowNewFolder(false)}
                  className="text-gray-500 px-2 py-1 text-xs hover:text-gray-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="space-y-1">
            {folders.map((folder) => (
              <button
                key={folder.id}
                onClick={() => setCurrentView(`folder-${folder.id}`)}
                className={`w-full flex items-center px-3 py-2 rounded-lg text-left transition duration-200 ${
                  currentView === `folder-${folder.id}`
                    ? 'bg-purple-100 text-purple-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <span className="mr-2">📁</span>
                <span className="text-sm truncate">{folder.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-gray-700">Tags</h3>
            <button
              onClick={() => setShowNewTag(true)}
              className="text-purple-600 hover:text-purple-800 text-sm"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>
          
          {showNewTag && (
            <div className="mb-3 space-y-2">
              <input
                type="text"
                placeholder="Tag name"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
              <input
                type="color"
                value={newTagColor}
                onChange={(e) => setNewTagColor(e.target.value)}
                className="w-full h-8 border border-gray-300 rounded"
              />
              <div className="flex space-x-2">
                <button
                  onClick={createTag}
                  className="bg-purple-500 text-white px-2 py-1 rounded text-xs hover:bg-purple-600"
                >
                  Create
                </button>
                <button
                  onClick={() => setShowNewTag(false)}
                  className="text-gray-500 px-2 py-1 text-xs hover:text-gray-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="space-y-1">
            {tags.map((tag) => (
              <button
                key={tag.id}
                onClick={() => setCurrentView(`tag-${tag.id}`)}
                className={`w-full flex items-center px-3 py-2 rounded-lg text-left transition duration-200 ${
                  currentView === `tag-${tag.id}`
                    ? 'bg-purple-100 text-purple-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <span 
                  className="w-3 h-3 rounded-full mr-2"
                  style={{ backgroundColor: tag.color }}
                ></span>
                <span className="text-sm truncate">{tag.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};

// Notes Grid Component
const NotesGrid = ({ notes, currentView, folders, tags, onNoteClick, onDeleteNote, onRestoreNote, onToggleFavorite }) => {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getFolderName = (folderId) => {
    const folder = folders.find(f => f.id === folderId);
    return folder ? folder.name : 'Uncategorized';
  };

  const getTagColor = (tagId) => {
    const tag = tags.find(t => t.id === tagId);
    return tag ? tag.color : '#6366f1';
  };

  const getTagName = (tagId) => {
    const tag = tags.find(t => t.id === tagId);
    return tag ? tag.name : tagId;
  };

  const truncateContent = (content, maxLength = 150) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  const getViewTitle = () => {
    switch (currentView) {
      case 'all': return 'All Notes';
      case 'favorites': return 'Favorite Notes';
      case 'templates': return 'Note Templates';
      case 'recent': return 'Recently Accessed';
      case 'trash': return 'Trash';
      default: return 'Notes';
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{getViewTitle()}</h2>
        <p className="text-gray-600">{notes.length} {notes.length === 1 ? 'note' : 'notes'}</p>
      </div>

      {notes.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-gray-400 text-6xl mb-4">📝</div>
          <h3 className="text-lg font-medium text-gray-700 mb-2">No notes found</h3>
          <p className="text-gray-500">
            {currentView === 'trash' 
              ? 'No notes in trash'
              : 'Create your first note to get started!'
            }
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {notes.map((note) => (
            <div
              key={note.id}
              className="bg-white rounded-2xl shadow-sm border border-gray-200 hover:shadow-md hover:transform hover:scale-105 transition duration-200 cursor-pointer stats-card"
              onClick={() => onNoteClick(note)}
            >
              <div className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-semibold text-gray-900 text-lg truncate">
                    {note.title || 'Untitled Note'}
                  </h3>
                  <div className="flex items-center space-x-2">
                    {note.is_favorite && (
                      <span className="text-yellow-500">⭐</span>
                    )}
                    {note.is_template && (
                      <span className="text-blue-500">📄</span>
                    )}
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(note.id, note.is_favorite);
                        }}
                        className="text-gray-400 hover:text-yellow-500 transition duration-200"
                      >
                        <svg className="h-4 w-4" fill={note.is_favorite ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                        </svg>
                      </button>
                      {currentView === 'trash' ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onRestoreNote(note.id);
                          }}
                          className="text-gray-400 hover:text-green-500 transition duration-200"
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                        </button>
                      ) : null}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteNote(note.id);
                        }}
                        className="text-gray-400 hover:text-red-500 transition duration-200"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

                <p className="text-gray-600 text-sm mb-4 leading-relaxed">
                  {truncateContent(note.content)}
                </p>

                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{formatDate(note.updated_at)}</span>
                  {note.folder_id && (
                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
                      📁 {getFolderName(note.folder_id)}
                    </span>
                  )}
                </div>

                {note.tags && note.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {note.tags.map((tagId) => (
                      <span
                        key={tagId}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-white"
                        style={{ backgroundColor: getTagColor(tagId) }}
                      >
                        {getTagName(tagId)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Note Editor Component
const NoteEditor = ({ note, folders, tags, onSave, onCancel }) => {
  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || '');
  const [selectedFolderId, setSelectedFolderId] = useState(note?.folder_id || '');
  const [selectedTags, setSelectedTags] = useState(note?.tags || []);
  const [isTemplate, setIsTemplate] = useState(note?.is_template || false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) {
      alert('Please enter a title for your note');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        content: content.trim(),
        folder_id: selectedFolderId || null,
        tags: selectedTags,
        is_template: isTemplate
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleTag = (tagId) => {
    setSelectedTags(prev => 
      prev.includes(tagId) 
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
  };

  const getTagName = (tagId) => {
    const tag = tags.find(t => t.id === tagId);
    return tag ? tag.name : tagId;
  };

  const getTagColor = (tagId) => {
    const tag = tags.find(t => t.id === tagId);
    return tag ? tag.color : '#6366f1';
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">
              {note ? 'Edit Note' : 'Create New Note'}
            </h2>
            <div className="flex items-center space-x-3">
              <button
                onClick={onCancel}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:from-purple-600 hover:to-indigo-700 transform hover:scale-105 transition duration-200 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Note'}
              </button>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter note title..."
                className="w-full px-4 py-3 text-lg border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Folder
                </label>
                <select
                  value={selectedFolderId}
                  onChange={(e) => setSelectedFolderId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="">No folder</option>
                  {folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Options
                </label>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={isTemplate}
                      onChange={(e) => setIsTemplate(e.target.checked)}
                      className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">Save as template</span>
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tags
              </label>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => toggleTag(tag.id)}
                    className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium transition duration-200 ${
                      selectedTags.includes(tag.id)
                        ? 'text-white'
                        : 'text-gray-700 bg-gray-100 hover:bg-gray-200'
                    }`}
                    style={{
                      backgroundColor: selectedTags.includes(tag.id) ? tag.color : undefined
                    }}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Content
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Start writing your note..."
                rows={20}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent font-mono text-sm leading-relaxed"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Components = {
  Header,
  Sidebar,
  NotesGrid,
  NoteEditor
};

export default Components;