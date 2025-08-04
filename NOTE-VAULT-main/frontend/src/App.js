import React, { useState, useEffect, createContext, useContext } from 'react';
import './App.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import Components from './Components';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Create Auth Context
const AuthContext = createContext();

// Auth Provider Component
const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API}/me`);
      setUser(response.data);
    } catch (error) {
      console.error('Error fetching user:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await axios.post(`${API}/login`, { email, password });
      const { access_token } = response.data;
      localStorage.setItem('token', access_token);
      setToken(access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      await fetchUser();
      return true;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const register = async (email, username, password) => {
    try {
      await axios.post(`${API}/register`, { email, username, password });
      return await login(email, password);
    } catch (error) {
      console.error('Registration error:', error);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout, token }}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook to use auth context
const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Login Component
const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    let success;
    if (isLogin) {
      success = await login(email, password);
    } else {
      success = await register(email, username, password);
    }

    if (!success) {
      setError(isLogin ? 'Invalid email or password' : 'Registration failed');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Note Vault</h1>
            <p className="text-gray-600">Your secure digital notebook</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="Enter your email"
              />
            </div>

            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Choose a username"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="Enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 text-white py-3 px-4 rounded-lg font-medium hover:from-purple-600 hover:to-indigo-700 transform hover:scale-105 transition duration-200 disabled:opacity-50"
            >
              {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Sign Up'}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-purple-600 hover:text-purple-800 font-medium"
              >
                {isLogin
                  ? "Don't have an account? Sign up"
                  : "Already have an account? Sign in"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// Main Dashboard Component
const Dashboard = () => {
  const { user, logout } = useAuth();
  const [notes, setNotes] = useState([]);
  const [folders, setFolders] = useState([]);
  const [tags, setTags] = useState([]);
  const [stats, setStats] = useState({});
  const [currentView, setCurrentView] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNote, setSelectedNote] = useState(null);
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [notesRes, foldersRes, tagsRes, statsRes] = await Promise.all([
        axios.get(`${API}/notes`),
        axios.get(`${API}/folders`),
        axios.get(`${API}/tags`),
        axios.get(`${API}/stats`)
      ]);

      setNotes(notesRes.data);
      setFolders(foldersRes.data);
      setTags(tagsRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshNotes = async () => {
    try {
      let url = `${API}/notes`;
      const params = new URLSearchParams();
      
      if (currentView === 'favorites') {
        params.append('is_favorite', 'true');
      } else if (currentView === 'templates') {
        params.append('is_template', 'true');
      } else if (currentView === 'recent') {
        params.append('recently_accessed', 'true');
      } else if (currentView === 'trash') {
        url = `${API}/notes/trash`;
      }
      
      if (searchTerm) {
        params.append('search', searchTerm);
      }
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      
      const response = await axios.get(url);
      setNotes(response.data);
    } catch (error) {
      console.error('Error refreshing notes:', error);
    }
  };

  useEffect(() => {
    refreshNotes();
  }, [currentView, searchTerm]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      <Components.Header 
        user={user} 
        logout={logout} 
        searchTerm={searchTerm} 
        setSearchTerm={setSearchTerm}
        onNewNote={() => {
          setSelectedNote(null);
          setShowNoteEditor(true);
        }}
      />
      
      <div className="flex">
        <Components.Sidebar 
          stats={stats}
          folders={folders}
          tags={tags}
          currentView={currentView}
          setCurrentView={setCurrentView}
          onRefresh={fetchData}
        />
        
        <main className="flex-1 p-6">
          {showNoteEditor ? (
            <Components.NoteEditor 
              note={selectedNote}
              folders={folders}
              tags={tags}
              onSave={async (noteData) => {
                try {
                  if (selectedNote) {
                    await axios.put(`${API}/notes/${selectedNote.id}`, noteData);
                  } else {
                    await axios.post(`${API}/notes`, noteData);
                  }
                  setShowNoteEditor(false);
                  setSelectedNote(null);
                  refreshNotes();
                  fetchData();
                } catch (error) {
                  console.error('Error saving note:', error);
                }
              }}
              onCancel={() => {
                setShowNoteEditor(false);
                setSelectedNote(null);
              }}
            />
          ) : (
            <Components.NotesGrid 
              notes={notes}
              currentView={currentView}
              folders={folders}
              tags={tags}
              onNoteClick={(note) => {
                setSelectedNote(note);
                setShowNoteEditor(true);
              }}
              onDeleteNote={async (noteId) => {
                try {
                  if (currentView === 'trash') {
                    await axios.delete(`${API}/notes/${noteId}/permanent`);
                  } else {
                    await axios.delete(`${API}/notes/${noteId}`);
                  }
                  refreshNotes();
                  fetchData();
                } catch (error) {
                  console.error('Error deleting note:', error);
                }
              }}
              onRestoreNote={async (noteId) => {
                try {
                  await axios.post(`${API}/notes/${noteId}/restore`);
                  refreshNotes();
                  fetchData();
                } catch (error) {
                  console.error('Error restoring note:', error);
                }
              }}
              onToggleFavorite={async (noteId, isFavorite) => {
                try {
                  await axios.put(`${API}/notes/${noteId}`, { is_favorite: !isFavorite });
                  refreshNotes();
                  fetchData();
                } catch (error) {
                  console.error('Error toggling favorite:', error);
                }
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
};

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" />;
};

// Main App Component
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;