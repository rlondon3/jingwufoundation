import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bot, Search, Calendar, Clock, MessageSquare, Trash2, Filter, Edit2, Save, X, RotateCcw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useBadge } from '../contexts/BadgeContext';
import aiSifuHistoryService, { ConversationHistory, ConversationStats } from '../services/aiSifuHistoryService';
import studentNotesService, { StudentNote } from '../services/studentNotesService';
import ConfirmDialog from '../components/ui/ConfirmDialog';


const SifuNotesPage = () => {
  const { user } = useAuth();
  const { refreshSifuNotesBadge } = useBadge();
  const [conversations, setConversations] = useState<ConversationHistory[]>([]);
  const [stats, setStats] = useState<ConversationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<number | null>(null);
  const [limit, setLimit] = useState(20);
  const [offset, setOffset] = useState(0);
  const [expandedConversation, setExpandedConversation] = useState<number | null>(null);
  
  // Note editing state
  const [conversationNotes, setConversationNotes] = useState<{ [conversationId: number]: StudentNote[] }>({});
  const [editingNote, setEditingNote] = useState<{ conversationId: number; noteId?: number } | null>(null);
  const [editNoteText, setEditNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  
  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    type: 'conversation' as 'conversation' | 'note',
    id: 0,
    title: '',
    message: '',
  });

  const fetchConversations = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      let data: ConversationHistory[];
      
      if (searchTerm) {
        data = await aiSifuHistoryService.searchUserConversations(user.id, searchTerm, limit);
      } else if (selectedCourse) {
        data = await aiSifuHistoryService.getConversationsByCourse(user.id, selectedCourse, limit);
      } else {
        data = await aiSifuHistoryService.getUserConversations(user.id, limit, offset);
      }

      setConversations(data);
      setError(null);
    } catch (err: any) {
      console.error('Failed to fetch conversations:', err);
      setError('Failed to load conversation history');
    } finally {
      setLoading(false);
    }
  };

  // Mark conversations as viewed (for badge system)
  const markConversationsAsViewed = async () => {
    if (!user?.id) return;

    try {
      await aiSifuHistoryService.markConversationsAsViewed(user.id);
      // Refresh the badge count to reflect the changes
      await refreshSifuNotesBadge();
    } catch (err) {
      console.error('Failed to mark conversations as viewed:', err);
      // Don't show error to user as this is a background operation
    }
  };

  const fetchStats = async () => {
    if (!user?.id) return;

    try {
      const data = await aiSifuHistoryService.getUserConversationStats(user.id);
      setStats(data);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  };

  const deleteConversation = async (conversationId: number) => {
    try {
      await aiSifuHistoryService.deleteConversation(conversationId);
      setConversations(conversations.filter(c => c.id !== conversationId));
      // Remove associated notes from state
      const updatedNotes = { ...conversationNotes };
      delete updatedNotes[conversationId];
      setConversationNotes(updatedNotes);
      fetchStats(); // Refresh stats
      setConfirmDialog({ isOpen: false, type: 'conversation', id: 0, title: '', message: '' });
    } catch (err) {
      console.error('Failed to delete conversation:', err);
      setError('Failed to delete conversation');
    }
  };

  // Fetch notes for a specific conversation
  const fetchNotesForConversation = async (conversationId: number) => {
    try {
      const notes = await studentNotesService.getNotesByConversation(conversationId);
      setConversationNotes(prev => ({
        ...prev,
        [conversationId]: notes
      }));
    } catch (err) {
      console.error('Failed to fetch notes for conversation:', err);
    }
  };

  // Start editing a note or create new note
  const startEditingNote = (conversationId: number, noteId?: number) => {
    const conversation = conversations.find(c => c.id === conversationId);
    if (!conversation) return;

    const existingNote = noteId ? conversationNotes[conversationId]?.find(n => n.id === noteId) : null;
    
    setEditingNote({ conversationId, noteId });
    setEditNoteText(existingNote ? existingNote.note_text : conversation.response_text);
  };

  // Save note (create or update)
  const saveNote = async () => {
    if (!editingNote || !user?.id) return;

    try {
      setSavingNote(true);
      const conversation = conversations.find(c => c.id === editingNote.conversationId);
      if (!conversation) return;

      if (editingNote.noteId) {
        // Update existing note
        const updatedNote = await studentNotesService.updateNote(editingNote.noteId, {
          note_text: editNoteText
        });
        
        setConversationNotes(prev => ({
          ...prev,
          [editingNote.conversationId]: prev[editingNote.conversationId]?.map(note => 
            note.id === editingNote.noteId ? updatedNote : note
          ) || []
        }));
      } else {
        // Create new note
        const newNote = await studentNotesService.createNote({
          ai_conversation_id: editingNote.conversationId,
          course_id: conversation.course_context || 0,
          note_text: editNoteText
        });
        
        setConversationNotes(prev => ({
          ...prev,
          [editingNote.conversationId]: [...(prev[editingNote.conversationId] || []), newNote]
        }));
      }
      
      setEditingNote(null);
      setEditNoteText('');
    } catch (err) {
      console.error('Failed to save note:', err);
      setError('Failed to save note');
    } finally {
      setSavingNote(false);
    }
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingNote(null);
    setEditNoteText('');
  };

  // Delete note
  const deleteNote = async (noteId: number, conversationId: number) => {
    try {
      await studentNotesService.deleteNote(noteId);
      setConversationNotes(prev => ({
        ...prev,
        [conversationId]: prev[conversationId]?.filter(note => note.id !== noteId) || []
      }));
      setConfirmDialog({ isOpen: false, type: 'note', id: 0, title: '', message: '' });
    } catch (err) {
      console.error('Failed to delete note:', err);
      setError('Failed to delete note');
    }
  };

  // Get display text for conversation response
  const getDisplayText = (conversation: ConversationHistory) => {
    const notes = conversationNotes[conversation.id] || [];
    const latestNote = notes.length > 0 ? notes[notes.length - 1] : null;
    return latestNote ? latestNote.note_text : conversation.response_text;
  };

  // Check if showing edited note
  const isShowingEditedNote = (conversationId: number) => {
    const notes = conversationNotes[conversationId] || [];
    return notes.length > 0;
  };

  // Revert to original response
  const revertToOriginal = (conversationId: number) => {
    const notes = conversationNotes[conversationId] || [];
    if (notes.length > 0) {
      const latestNote = notes[notes.length - 1];
      setConfirmDialog({
        isOpen: true,
        type: 'note',
        id: latestNote.id,
        title: 'Revert to Original Response',
        message: 'Are you sure you want to delete your note and show the original AI response? This action cannot be undone.'
      });
    }
  };

  // Handle expanding conversation and fetch notes
  const handleExpandConversation = (conversationId: number) => {
    setExpandedConversation(conversationId);
    if (!conversationNotes[conversationId]) {
      fetchNotesForConversation(conversationId);
    }
  };

  useEffect(() => {
    fetchConversations();
    fetchStats();
  }, [user?.id, limit, offset, selectedCourse]);

  // Mark conversations as viewed when the page loads (for badge system)
  useEffect(() => {
    const markAsViewed = async () => {
      // Wait a bit to ensure conversations are loaded first
      await new Promise(resolve => setTimeout(resolve, 1000));
      await markConversationsAsViewed();
    };

    if (user?.id && conversations.length > 0) {
      markAsViewed();
    }
  }, [user?.id, conversations.length]);

  useEffect(() => {
    // Debounce search
    const timeoutId = setTimeout(() => {
      if (searchTerm) {
        setOffset(0);
        fetchConversations();
      } else if (!selectedCourse) {
        fetchConversations();
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getUniqueCoursesFromConversations = () => {
    const courses = conversations
      .filter(c => c.course_context && c.course_title)
      .reduce((acc, curr) => {
        if (!acc.find(c => c.id === curr.course_context)) {
          acc.push({
            id: curr.course_context!,
            title: curr.course_title!,
          });
        }
        return acc;
      }, [] as { id: number; title: string }[]);
    
    return courses;
  };

  if (loading && conversations.length === 0) {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <Bot className="w-8 h-8 text-secondary-500" />
          <h1 className="text-2xl font-bold text-gray-900">Sifu's Notes</h1>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-lg shadow p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Questions</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total_conversations}</p>
                </div>
                <MessageSquare className="w-8 h-8 text-blue-500" />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-lg shadow p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Courses Discussed</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.courses_discussed}</p>
                </div>
                <Bot className="w-8 h-8 text-green-500" />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-lg shadow p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Recent Questions</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.recent_conversations}</p>
                  <p className="text-xs text-gray-500">Last 7 days</p>
                </div>
                <Clock className="w-8 h-8 text-purple-500" />
              </div>
            </motion.div>
          </div>
        )}

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search your questions and responses..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div className="md:w-64">
              <select
                value={selectedCourse || ''}
                onChange={(e) => {
                  const value = e.target.value;
                  setSelectedCourse(value ? parseInt(value) : null);
                  setSearchTerm('');
                  setOffset(0);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
              >
                <option value="">All Courses</option>
                {getUniqueCoursesFromConversations().map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {/* Conversations List */}
        <div className="space-y-4">
          {conversations.length === 0 ? (
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <Bot className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No conversations yet</h3>
              <p className="text-gray-600">
                Visit your enrolled courses and start chatting with AI Sifu to see your conversation history here.
              </p>
            </div>
          ) : (
            conversations.map((conversation) => (
              <motion.div
                key={conversation.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-lg shadow hover:shadow-md transition-shadow"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-600">{formatDate(conversation.created_at)}</span>
                        {conversation.course_title && (
                          <>
                            <span className="text-gray-300">•</span>
                            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                              {conversation.course_title}
                            </span>
                          </>
                        )}
                        {conversation.cached_response && (
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                            Cached
                          </span>
                        )}
                      </div>
                      <h3 className="font-medium text-gray-900 mb-2">
                        {conversation.question_text}
                      </h3>
                    </div>
                    <button
                      onClick={() => setConfirmDialog({
                        isOpen: true,
                        type: 'conversation',
                        id: conversation.id,
                        title: 'Delete Conversation',
                        message: `Are you sure you want to delete this conversation? This will also delete any notes you've made. This action cannot be undone.`
                      })}
                      className="text-gray-400 hover:text-red-500 transition-colors p-1"
                      title="Delete conversation"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {expandedConversation === conversation.id ? (
                    <div className="border-t border-gray-200 pt-4">
                      <div className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-gray-900">
                            {isShowingEditedNote(conversation.id) ? 'Your Notes:' : 'AI Sifu\'s Response:'}
                          </h4>
                          <div className="flex items-center gap-2">
                            {isShowingEditedNote(conversation.id) && (
                              <button
                                onClick={() => revertToOriginal(conversation.id)}
                                className="text-gray-500 hover:text-gray-700 transition-colors p-1"
                                title="Revert to original AI response"
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => startEditingNote(conversation.id, conversationNotes[conversation.id]?.[conversationNotes[conversation.id]?.length - 1]?.id)}
                              className="text-gray-500 hover:text-gray-700 transition-colors p-1"
                              title="Add personal notes to this AI response. This doesn't change the original AI response, just adds your own notes for reference."
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        
                        {editingNote?.conversationId === conversation.id ? (
                          <div className="space-y-3">
                            <textarea
                              value={editNoteText}
                              onChange={(e) => setEditNoteText(e.target.value)}
                              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent text-sm"
                              rows={6}
                              placeholder="Edit your notes..."
                            />
                            <div className="flex items-center gap-2">
                              <button
                                onClick={saveNote}
                                disabled={savingNote || !editNoteText.trim()}
                                className="px-3 py-1.5 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-1"
                              >
                                <Save className="w-3 h-3" />
                                {savingNote ? 'Saving...' : 'Save'}
                              </button>
                              <button
                                onClick={cancelEditing}
                                className="px-3 py-1.5 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors text-sm flex items-center gap-1"
                              >
                                <X className="w-3 h-3" />
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className={`text-gray-700 whitespace-pre-wrap text-sm leading-relaxed ${
                            isShowingEditedNote(conversation.id) ? 'italic font-bold' : ''
                          }`}>
                            {getDisplayText(conversation)}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-4 text-xs text-gray-500">
                        <span>Response time: {conversation.response_time_ms}ms</span>
                        <button
                          onClick={() => setExpandedConversation(null)}
                          className="text-secondary-500 hover:text-secondary-600 font-medium"
                        >
                          Hide Response
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleExpandConversation(conversation.id)}
                      className="text-secondary-500 hover:text-secondary-600 text-sm font-medium"
                    >
                      View AI Response →
                    </button>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Load More Button */}
        {conversations.length >= limit && (
          <div className="text-center mt-6">
            <button
              onClick={() => {
                setOffset(offset + limit);
                fetchConversations();
              }}
              disabled={loading}
              className="px-6 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Load More'}
            </button>
          </div>
        )}
        
        {/* Confirm Dialog */}
        <ConfirmDialog
          isOpen={confirmDialog.isOpen}
          title={confirmDialog.title}
          message={confirmDialog.message}
          confirmText={confirmDialog.type === 'conversation' ? 'Delete Conversation' : 'Delete Note'}
          cancelText="Cancel"
          variant="danger"
          onConfirm={() => {
            if (confirmDialog.type === 'conversation') {
              deleteConversation(confirmDialog.id);
            } else {
              const conversationId = editingNote ? editingNote.conversationId : 
                Object.keys(conversationNotes).find(key => 
                  conversationNotes[parseInt(key)]?.some(note => note.id === confirmDialog.id)
                );
              if (conversationId) {
                deleteNote(confirmDialog.id, parseInt(conversationId));
              }
            }
          }}
          onCancel={() => setConfirmDialog({ isOpen: false, type: 'conversation', id: 0, title: '', message: '' })}
        />
      </div>
    </div>
  );
};

export default SifuNotesPage;