
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { 
  Search, Send, Paperclip, ArrowLeft, 
  Check, CheckCheck, File, Image as ImageIcon,
  MessageCircle, Archive, Star, Trash2, RefreshCw, WifiOff, ExternalLink
} from 'lucide-react';
import { adminApi } from '../api/adminApi';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const formatMessageTime = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatChatTime = (date) => {
  if (!date) return '';
  const d = new Date(date);
  const now = new Date();
  const diff = now - d;
  
  if (diff < 60000) return 'Now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
  if (diff < 86400000) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (diff < 604800000) return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

const MessageBubble = ({ message, isOwnMessage }) => {
  const isFile = Boolean(message.fileUrl);
  const fullFileUrl = isFile
    ? (message.fileUrl.startsWith('http') ? message.fileUrl : `${BACKEND_URL}${message.fileUrl}`)
    : '';
  const isImage =
    isFile &&
    (message.fileType?.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(message.fileUrl));
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={`flex mb-3 ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 shadow-sm ${isOwnMessage ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-br-md' : 'bg-white border border-gray-100 text-gray-800 rounded-bl-md'}`}>
        {!isOwnMessage && message.senderType === 'user' && (
          <p className="text-xs font-semibold mb-1.5 text-emerald-600">{message.senderName || 'User'}</p>
        )}
        
        {isFile ? (
          <div className="space-y-2">
            {isImage ? (
              <a href={fullFileUrl} target="_blank" rel="noopener noreferrer" className="block">
                <img
                  src={fullFileUrl}
                  alt={message.fileName || 'Attachment'}
                  className="max-w-full max-h-64 rounded-xl object-cover border border-black/10 hover:opacity-95 transition"
                />
              </a>
            ) : (
              <a
                href={fullFileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center gap-3 p-2.5 rounded-xl transition ${isOwnMessage ? 'bg-white/15 hover:bg-white/25' : 'bg-gray-50 hover:bg-gray-100 border border-gray-200'}`}
              >
                <div className={`p-2 rounded-lg ${isOwnMessage ? 'bg-white/20' : 'bg-emerald-50 text-emerald-600'}`}>
                  <File className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{message.fileName || 'Document'}</p>
                  <p className={`text-xs ${isOwnMessage ? 'text-emerald-100' : 'text-gray-400'}`}>
                    {message.fileType || 'File'} {message.fileSize ? `- ${Math.round(message.fileSize / 1024)}KB` : ''}
                  </p>
                </div>
                <ExternalLink className="w-4 h-4 shrink-0 opacity-75" />
              </a>
            )}
            {message.message && <p className="text-sm leading-relaxed">{message.message}</p>}
          </div>
        ) : (
          <p className="text-sm leading-relaxed">{message.message}</p>
        )}
        
        <div className={`flex items-center gap-1 justify-end mt-1.5 ${isOwnMessage ? 'text-emerald-100' : 'text-gray-400'}`}>
          <span className="text-xs">{formatMessageTime(message.timestamp)}</span>
          {isOwnMessage && (message.read ? <CheckCheck className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />)}
        </div>
      </div>
    </motion.div>
  );
};

const UserListItem = ({ user, isSelected, onClick }) => {
  // Use username or name (for backward compatibility)
  const displayName = user.username || user.name || 'Unknown User';
  
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      onClick={onClick}
      className={`group p-4 cursor-pointer transition-all duration-200 border-b border-gray-50 hover:bg-gradient-to-r hover:from-emerald-50/50 hover:to-transparent ${isSelected ? 'bg-gradient-to-r from-emerald-50 to-transparent border-l-4 border-l-emerald-500' : ''}`}
    >
      <div className="flex items-center gap-3">
        <div className="relative">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-semibold transition-transform duration-200 group-hover:scale-105 ${isSelected ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white' : 'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-600'}`}>
            {getInitials(displayName)}
          </div>
          {user.unreadCount > 0 && (
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-500 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-lg"
            >
              {user.unreadCount}
            </motion.div>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start">
            <h3 className={`font-semibold truncate transition-colors duration-200 ${isSelected ? 'text-emerald-700' : 'text-gray-800 group-hover:text-emerald-600'}`}>
              {displayName}
            </h3>
            <span className="text-xs text-gray-400 flex-shrink-0 ml-2 font-medium">
              {formatChatTime(user.lastMessageTime)}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <p className={`text-sm truncate flex-1 transition-colors duration-200 ${user.unreadCount > 0 ? 'text-gray-700 font-medium' : 'text-gray-500'}`}>
              {user.lastMessage || 'No messages yet'}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const EmptyChatState = () => (
  <div className="flex-1 flex flex-col items-center justify-center text-gray-400 bg-gradient-to-b from-gray-50 to-white">
    <motion.div 
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", duration: 0.5 }}
      className="w-32 h-32 bg-gradient-to-br from-emerald-100 to-emerald-200 rounded-full flex items-center justify-center mb-6 shadow-xl shadow-emerald-200/50"
    >
      <MessageCircle className="w-16 h-16 text-emerald-500" />
    </motion.div>
    <motion.h2 
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.1 }}
      className="text-2xl font-bold text-gray-600"
    >
      MediSynthia Chat
    </motion.h2>
    <motion.p 
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.2 }}
      className="text-sm mt-3 text-center max-w-md px-6 text-gray-500"
    >
      Select a conversation from the sidebar to start messaging with users.
    </motion.p>
  </div>
);

const DateSeparator = ({ date }) => {
  const today = new Date();
  const messageDate = new Date(date);
  const isToday = messageDate.toDateString() === today.toDateString();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = messageDate.toDateString() === yesterday.toDateString();
  
  let label = messageDate.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  if (isToday) label = 'Today';
  else if (isYesterday) label = 'Yesterday';
  
  return (
    <div className="flex items-center gap-4 my-4">
      <div className="flex-1 h-px bg-gray-200"></div>
      <span className="text-xs text-gray-400 font-medium px-3 py-1 bg-gray-100 rounded-full">
        {label}
      </span>
      <div className="flex-1 h-px bg-gray-200"></div>
    </div>
  );
};

const ChatArea = ({ selectedUser, messages, onSendMessage, onSendFile, uploadingFile, loading, isConnected }) => {
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!loading && selectedUser) {
      inputRef.current?.focus();
    }
  }, [selectedUser, loading]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    onSendMessage(newMessage);
    setNewMessage('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  if (!selectedUser) {
    return <EmptyChatState />;
  }

  // Use username or name (for backward compatibility)
  const displayName = selectedUser.username || selectedUser.name || 'Unknown User';

  return (
    <div className="flex-1 flex flex-col h-full bg-gradient-to-b from-emerald-50/30 to-white">
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white/80 backdrop-blur-md px-6 py-4 border-b border-gray-100 flex items-center gap-4 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <motion.div 
            whileHover={{ scale: 1.05 }}
            className="w-11 h-11 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-semibold shadow-lg shadow-emerald-200"
          >
            {getInitials(displayName)}
          </motion.div>
          <div>
            <h3 className="font-bold text-gray-800">{displayName}</h3>
            <p className="text-sm text-gray-500 flex items-center gap-1">
              {isConnected ? (
                <>
                  <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
                  Active now
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3" />
                  Offline
                </>
              )}
            </p>
          </div>
        </div>
      </motion.div>

      <div 
        className="flex-1 overflow-y-auto p-6 space-y-2"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23a7f3d0' fill-opacity='0.1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      >
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-500 rounded-full"
            />
          </div>
        ) : messages.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-full text-gray-400"
          >
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
              <MessageCircle className="w-8 h-8" />
            </div>
            <p className="text-sm">No messages yet. Start the conversation!</p>
          </motion.div>
        ) : (
          <>
            <DateSeparator date={messages[0]?.timestamp} />
            {messages.map((msg, idx) => {
              const showDate = idx > 0 && 
                new Date(msg.timestamp).toDateString() !== 
                new Date(messages[idx - 1].timestamp).toDateString();
              
              return (
                <React.Fragment key={msg._id || idx}>
                  {showDate && <DateSeparator date={msg.timestamp} />}
                  <MessageBubble
                    message={msg}
                    isOwnMessage={msg.senderType === 'admin'}
                  />
                </React.Fragment>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <motion.form 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        onSubmit={handleSend} 
        className="bg-white/90 backdrop-blur-sm px-4 py-3 border-t border-gray-100"
      >
        <div className="flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf,.doc,.docx,.txt"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && onSendFile) {
                onSendFile(file, newMessage.trim());
                setNewMessage('');
              }
              e.target.value = '';
            }}
          />
          <motion.button
            type="button"
            disabled={uploadingFile}
            onClick={() => fileInputRef.current?.click()}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            title="Attach image or document"
            className="p-2.5 hover:bg-emerald-50 rounded-full transition text-gray-500 hover:text-emerald-600 disabled:opacity-50"
          >
            {uploadingFile ? (
              <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Paperclip className="w-5 h-5" />
            )}
          </motion.button>
          
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Type a message..."
              rows={1}
              className="w-full px-5 py-3 bg-gray-50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:bg-white resize-none transition-all duration-200"
              style={{
                minHeight: '44px',
                maxHeight: '120px'
              }}
            />
          </div>
          
          <motion.button
            type="submit"
            disabled={!newMessage.trim()}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="p-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-full hover:from-emerald-600 hover:to-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
          >
            <Send className="w-5 h-5" />
          </motion.button>
        </div>
      </motion.form>
    </div>
  );
};

const SidebarTabs = ({ activeTab, setActiveTab }) => (
  <div className="flex border-b border-gray-100">
    {[
      { id: 'all', icon: MessageCircle, label: 'All' },
      { id: 'unread', icon: Archive, label: 'Unread' },
    ].map((tab) => (
      <motion.button
        key={tab.id}
        onClick={() => setActiveTab(tab.id)}
        whileTap={{ scale: 0.95 }}
        className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-all relative ${activeTab === tab.id ? 'text-emerald-600' : 'text-gray-500 hover:text-gray-700'}`}
      >
        <tab.icon className="w-4 h-4" />
        {tab.label}
        {activeTab === tab.id && (
          <motion.div
            layoutId="activeTab"
            className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500"
          />
        )}
      </motion.button>
    ))}
  </div>
);

const Messenger = () => {
  const location = useLocation();
  const initialChatUser = location.state?.chatUser || null;
  const [socket, setSocket] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(initialChatUser);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [isConnected, setIsConnected] = useState(false);
  const [adminId, setAdminId] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  
  // Use ref to always have current selectedUser in socket listeners
  const selectedUserRef = useRef(null);
  
  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  // Extract admin ID from token
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      try {
        const parts = token.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          const id = payload.id || payload._id || payload.userId;
          if (id) {
            setAdminId(id);
          } else {
            console.warn('[Admin Messenger] No ID found in token, using "admin"');
            setAdminId('admin');
          }
        }
      } catch (err) {
        console.error('Error extracting admin ID:', err);
        setAdminId('admin');
      }
    } else {
      console.warn('[Admin Messenger] No token found');
      setAdminId('admin');
    }
  }, []);

  // Initialize socket connection
  useEffect(() => {
    if (!adminId) return; // Wait until admin ID is available

    const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

    const newSocket = io(BACKEND_URL, {
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      autoConnect: true,
      auth: {
        token: localStorage.getItem('accessToken')
      }
    });

    newSocket.on('connect', () => {
      setIsConnected(true);
      setRetryCount(0);
      // Join both the admin's individual ID channel and the 'admin' channel
      // This ensures we receive messages sent to both the actual admin ID and 'admin' string
      newSocket.emit('joinUser', adminId);
      newSocket.emit('joinUser', 'admin');
      loadUsers(newSocket);
    });

    newSocket.on('connect_error', (err) => {
      setIsConnected(false);
      console.error('[Admin Messenger] Socket connection error:', err);
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    // Listen for incoming messages from users
    newSocket.on('receiveDirectMessage', (message) => {
      
      
      // Update messages for the selected user
      const currentSelectedUser = selectedUserRef.current;
      if (currentSelectedUser && message.senderId === currentSelectedUser._id.toString()) {
        setMessages(prev => {
          if (prev.find(m => m._id === message._id)) {
            return prev;
          }
          return [...prev, message];
        });
      }
      
      // Update user list with new message
      setUsers(prev => prev.map(user => {
        if (user._id.toString() === message.senderId) {
          return {
            ...user,
            lastMessage: message.message || 'File attachment',
            lastMessageTime: new Date(message.timestamp),
            unreadCount: (user.unreadCount || 0) + 1
          };
        }
        return user;
      }).sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime)));
    });

    newSocket.on('messageSent', (message) => {
      // Update messages if we sent it to the currently selected user
      const currentSelectedUser = selectedUserRef.current;
      if (currentSelectedUser && message.receiverId === currentSelectedUser._id.toString()) {
        setMessages(prev => {
          if (prev.find(m => m._id === message._id)) {
            return prev;
          }
          return [...prev, message];
        });
      }
    });

    setSocket(newSocket);

    return () => {
      newSocket.off('receiveDirectMessage');
      newSocket.off('messageSent');
      if (newSocket.connected) {
        newSocket.disconnect();
      }
    };
  }, [adminId]); // Fixed: removed selectedUser to prevent listener duplication

  const loadUsers = async (socketInstance = socket) => {
    setLoading(true);
    try {
      // Fetch users who have messaged the admin
      // This now includes both messages sent to 'admin' and to the actual admin ID
      const response = await adminApi.getChatUsers();
      
      if (response.data.success) {
        const fetchedUsers = response.data.users || [];
        if (initialChatUser?._id) {
          const existing = fetchedUsers.find((u) => u._id === initialChatUser._id);
          if (existing) {
            setUsers(fetchedUsers);
            setSelectedUser(existing);
          } else {
            const newChatUser = {
              ...initialChatUser,
              unreadCount: 0,
              lastMessageTime: new Date().toISOString(),
            };
            setUsers([newChatUser, ...fetchedUsers]);
            setSelectedUser(newChatUser);
          }
        } else {
          setUsers(fetchedUsers);
        }
      } else {
        console.error('Failed to load users:', response.data.message);
        toast.error(response.data.message || 'Failed to load users');
      }
    } catch (err) {
      console.error('Error loading users:', err);
      console.error('Error details:', err.response?.data);
      toast.error(err.response?.data?.message || 'Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (userId) => {
    setLoading(true);
    try {
      const response = await adminApi.getChatMessages(userId);

      if (response.data.success) {
        setMessages(response.data.messages || []);
      } else {
        console.error('Failed to load messages:', response.data.message);
        toast.error(response.data.message || 'Failed to load messages');
      }
    } catch (err) {
      console.error('Error loading messages:', err);
      toast.error(err.response?.data?.message || 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (messageText) => {
    if (!selectedUser || !socket || !isConnected) {
      console.warn('[Admin Messenger] Cannot send. selectedUser:', !!selectedUser, 'socket:', !!socket, 'isConnected:', isConnected);
      toast.error(isConnected ? 'Select a user first' : 'Not connected to server');
      return;
    }

    try {
      const messageData = {
        senderId: adminId,
        receiverId: selectedUser._id.toString(),
        message: messageText,
        senderType: 'admin',
      };

      // Emit through socket - let socket response handle UI update
      socket.emit('sendDirectMessage', messageData);

      // Update user's last message in sidebar only
      setUsers(prev => prev.map(u =>
        u._id === selectedUser._id
          ? { ...u, lastMessage: messageText, lastMessageTime: new Date(), unreadCount: 0 }
          : u
      ));

    } catch (err) {
      console.error('Error sending message:', err);
      toast.error('Failed to send message');
    }
  };

  const [uploadingFile, setUploadingFile] = useState(false);

  const sendFile = async (file, caption = '') => {
    if (!selectedUser) {
      toast.error('Select a user first');
      return;
    }
    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('senderId', adminId || 'admin');
      formData.append('receiverId', selectedUser._id.toString());
      formData.append('senderType', 'admin');
      if (caption) formData.append('message', caption);

      const token = localStorage.getItem('accessToken');
      const res = await fetch(`${BACKEND_URL}/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setMessages((prev) => [...prev, json.data]);
        setUsers((prev) =>
          prev.map((u) =>
            u._id === selectedUser._id
              ? {
                  ...u,
                  lastMessage: caption || json.data.fileName || 'File attachment',
                  lastMessageTime: new Date(),
                  unreadCount: 0,
                }
              : u
          )
        );
        toast.success('File sent!');
      } else {
        toast.error(json.error || json.message || 'Failed to upload file');
      }
    } catch (err) {
      console.error('Error uploading file:', err);
      toast.error('Failed to upload file');
    } finally {
      setUploadingFile(false);
    }
  };

  const retryConnection = () => {
    setRetryCount(prev => prev + 1);
    if (socket) {
      socket.disconnect();
      setTimeout(() => {
        socket.connect();
      }, 200);
    }
  };

  const handleUserSelect = (user) => {
    setSelectedUser(user);
    loadMessages(user._id);
  };

  const handleRefreshUsers = () => {
    loadUsers();
    selectedUser?._id && loadMessages(selectedUser._id);
  };

  const filteredUsers = users.filter(user => {
    const displayName = user.username || user.name || '';
    const matchesSearch = !search.trim() || 
      displayName.toLowerCase().includes(search.toLowerCase()) ||
      user.email?.toLowerCase().includes(search.toLowerCase());
    
    if (activeTab === 'unread') {
      return matchesSearch && user.unreadCount > 0;
    }
    return matchesSearch;
  });

  filteredUsers.sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime));

  return (
    <div className="h-[calc(100vh-140px)] mt-4 mx-4 bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100">
      <div className="flex h-full">
        <div className="w-96 flex flex-col bg-white border-r border-gray-100">
          <div className="p-5 border-b border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-emerald-400 bg-clip-text text-transparent">
                Messages
              </h2>
              <motion.button
                whileHover={{ rotate: 180 }}
                transition={{ duration: 0.3 }}
                onClick={handleRefreshUsers}
                className="p-2 hover:bg-gray-100 rounded-full transition text-gray-400"
              >
                <RefreshCw className={`w-5 h-5 ${retryCount > 0 ? "animate-spin" : ""}`} />
              </motion.button>
            </div>
            
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-11 pr-4 py-3 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:bg-white transition-all duration-200"
              />
            </div>
          </div>

          <SidebarTabs activeTab={activeTab} setActiveTab={setActiveTab} />

          <div className="flex-1 overflow-y-auto">
            {loading && users.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-500 rounded-full mb-4"
                />
                <p className="text-sm text-gray-400">Loading...</p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-6 text-center"
              >
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <MessageCircle className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-500 font-medium">No conversations found</p>
                <p className="text-sm text-gray-400 mt-1">Try adjusting your search</p>
              </motion.div>
            ) : (
              <AnimatePresence>
                {filteredUsers.map((user, idx) => (
                  <motion.div
                    key={user._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <UserListItem
                      user={user}
                      isSelected={selectedUser?._id === user._id}
                      onClick={() => handleUserSelect(user)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>

        <ChatArea
          selectedUser={selectedUser}
          messages={messages}
          onSendMessage={sendMessage}
          onSendFile={sendFile}
          uploadingFile={uploadingFile}
          loading={loading}
          isConnected={isConnected}
        />
      </div>
    </div>
  );
};

export default Messenger;

