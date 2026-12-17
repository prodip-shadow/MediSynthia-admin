import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Search,
  Send,
  Paperclip,
  ArrowLeft,
  Check,
  CheckCheck,
  File,
  MessageCircle,
  Archive,
  RefreshCw,
  WifiOff,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { adminApi } from "../api/adminApi";
import {
  acquireAdminSocket,
  releaseAdminSocket,
} from "../utils/socketManager";
import { PageContainer, PageHeader, StatusDot } from "../components/AdminUI";
import { useAuthenticatedFileUrl } from "../utils/authenticatedFile";

const getInitials = (name) => {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

const formatMessageTime = (date) => {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const formatChatTime = (date) => {
  if (!date) return "";
  const d = new Date(date);
  const now = new Date();
  const diff = now - d;

  if (diff < 60000) return "Now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
  if (diff < 86400000)
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (diff < 604800000) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
};

const MessageBubble = ({ message, isOwnMessage }) => {
  const isFile = Boolean(message.fileUrl);
  const fullFileUrl = useAuthenticatedFileUrl(isFile ? message.fileUrl : "");
  const isImage =
    isFile &&
    (message.fileType?.startsWith("image/") ||
      /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(message.fileUrl));

  return (
    <div
      className={`flex mb-3 ${isOwnMessage ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[75%] rounded-[12px] px-4 py-2.5 ${
          isOwnMessage
            ? "bg-[#059669] text-white"
            : "bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#171717] dark:text-[#ededed]"
        }`}
      >
        {!isOwnMessage && message.senderType === "user" && (
          <p className="text-[11px] font-medium mb-1 text-[#059669] dark:text-[#10b981]">
            {message.senderName || "User"}
          </p>
        )}

        {isFile ? (
          <div className="space-y-2">
            {isImage ? (
              <a
                href={fullFileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                <img
                  src={fullFileUrl}
                  alt={message.fileName || "Attachment"}
                  className="max-w-full max-h-64 rounded-[8px] object-cover border border-black/10"
                />
              </a>
            ) : (
              <a
                href={fullFileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center gap-3 p-2.5 rounded-[8px] transition-colors duration-150 ${
                  isOwnMessage
                    ? "bg-white/15 hover:bg-white/20"
                    : "bg-[#fafafa] dark:bg-[#141415] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08]"
                }`}
              >
                <div
                  className={`p-2 rounded-[6px] ${
                    isOwnMessage
                      ? "bg-white/20"
                      : "bg-white dark:bg-[#19191b] text-[#059669] dark:text-[#10b981]"
                  }`}
                >
                  <File className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium truncate">
                    {message.fileName || "Document"}
                  </p>
                  <p
                    className={`font-mono text-[11px] ${
                      isOwnMessage
                        ? "text-white/80"
                        : "text-[#737373] dark:text-[#85858b]"
                    }`}
                  >
                    {message.fileType || "File"}{" "}
                    {message.fileSize
                      ? `- ${Math.round(message.fileSize / 1024)}KB`
                      : ""}
                  </p>
                </div>
                <ExternalLink
                  className="w-4 h-4 shrink-0 opacity-75"
                  strokeWidth={1.5}
                />
              </a>
            )}
            {message.message && (
              <p className="text-[13px] leading-relaxed">{message.message}</p>
            )}
          </div>
        ) : (
          <p className="text-[13px] leading-relaxed">{message.message}</p>
        )}

        <div
          className={`flex items-center gap-1 justify-end mt-1 ${
            isOwnMessage
              ? "text-white/80"
              : "text-[#737373] dark:text-[#85858b]"
          }`}
        >
          <span className="font-mono tabular-nums text-[11px]">
            {formatMessageTime(message.timestamp)}
          </span>
          {isOwnMessage &&
            (message.read ? (
              <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
            ) : (
              <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
            ))}
        </div>
      </div>
    </div>
  );
};

const UserListItem = ({ user, isSelected, onClick }) => {
  const displayName = user.username || user.name || "Unknown user";

  return (
    <div
      onClick={onClick}
      className={`p-3.5 cursor-pointer transition-colors duration-150 border-b border-neutral-900/[0.06] dark:border-white/[0.06] ${
        isSelected
          ? "bg-[#f4f4f5] dark:bg-[#232325] border-l-2 border-l-[#059669] dark:border-l-[#10b981]"
          : "hover:bg-[#fafafa] dark:hover:bg-[#232325]/60"
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          <div
            className={`w-10 h-10 rounded-[8px] flex items-center justify-center text-[13px] font-medium border ${
              isSelected
                ? "bg-[#059669] border-[#059669] text-white"
                : "bg-[#fafafa] dark:bg-[#141415] border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6]"
            }`}
          >
            {getInitials(displayName)}
          </div>
          {user.unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[#059669] text-white font-mono tabular-nums text-[10px] font-medium rounded-full flex items-center justify-center">
              {user.unreadCount}
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-baseline gap-2">
            <h3
              className={`text-[13px] font-medium truncate ${
                isSelected
                  ? "text-[#059669] dark:text-[#10b981]"
                  : "text-[#171717] dark:text-[#ededed]"
              }`}
            >
              {displayName}
            </h3>
            <span className="font-mono tabular-nums text-[11px] text-[#737373] dark:text-[#85858b] shrink-0">
              {formatChatTime(user.lastMessageTime)}
            </span>
          </div>
          <p
            className={`text-[12px] truncate mt-0.5 ${
              user.unreadCount > 0
                ? "text-[#171717] dark:text-[#ededed] font-medium"
                : "text-[#737373] dark:text-[#85858b]"
            }`}
          >
            {user.lastMessage || "No messages yet"}
          </p>
        </div>
      </div>
    </div>
  );
};

const EmptyChatState = () => (
  <div className="flex-1 flex flex-col items-center justify-center bg-[#fafafa] dark:bg-[#141415] p-6 text-center">
    <div className="w-12 h-12 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] flex items-center justify-center mb-4">
      <MessageCircle
        className="w-5 h-5 text-[#059669] dark:text-[#10b981]"
        strokeWidth={1.5}
      />
    </div>
    <h2 className="text-[16px] font-medium text-[#171717] dark:text-[#ededed]">
      MediSynthia Chat
    </h2>
    <p className="text-[13px] mt-1.5 max-w-sm text-[#737373] dark:text-[#85858b]">
      Select a conversation from the sidebar to start messaging with customers.
    </p>
  </div>
);

const DateSeparator = ({ date }) => {
  const today = new Date();
  const messageDate = new Date(date);
  const isToday = messageDate.toDateString() === today.toDateString();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = messageDate.toDateString() === yesterday.toDateString();

  let label = messageDate.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  if (isToday) label = "Today";
  else if (isYesterday) label = "Yesterday";

  return (
    <div className="flex items-center gap-3 my-4">
      <div className="flex-1 h-px bg-neutral-900/[0.08] dark:bg-white/[0.08]" />
      <span className="font-mono text-[11px] text-[#737373] dark:text-[#85858b] px-2.5 py-0.5 rounded-[6px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b]">
        {label}
      </span>
      <div className="flex-1 h-px bg-neutral-900/[0.08] dark:bg-white/[0.08]" />
    </div>
  );
};

const ChatArea = ({
  selectedUser,
  onBackMobile,
  messages,
  onSendMessage,
  onSendFile,
  uploadingFile,
  loading,
  isConnected,
}) => {
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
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
    setNewMessage("");
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  if (!selectedUser) {
    return <EmptyChatState />;
  }

  const displayName =
    selectedUser.username || selectedUser.name || "Unknown user";

  return (
    <div className="flex-1 flex flex-col h-full bg-[#fafafa] dark:bg-[#141415]">
      {/* Chat header */}
      <div className="bg-white dark:bg-[#19191b] px-4 sm:px-5 py-3.5 border-b border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            className="md:hidden p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6]"
            aria-label="Back to conversations"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <div className="w-9 h-9 rounded-[8px] bg-[#059669] flex items-center justify-center text-white text-[13px] font-medium shrink-0">
            {getInitials(displayName)}
          </div>
          <div className="min-w-0">
            <h3 className="text-[14px] font-medium text-[#171717] dark:text-[#ededed] truncate">
              {displayName}
            </h3>
            <div className="mt-0.5">
              {isConnected ? (
                <StatusDot tone="success" label="Active now" />
              ) : (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#737373] dark:text-[#85858b]">
                  <WifiOff className="w-3 h-3" strokeWidth={1.5} />
                  <span>Offline</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-1">
        {loading && messages.length === 0 ? (
          <div className="flex justify-center items-center h-full">
            <Loader2
              className="w-5 h-5 animate-spin text-[#059669] dark:text-[#10b981]"
              strokeWidth={1.5}
            />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-[#737373] dark:text-[#85858b]">
            <MessageCircle className="w-8 h-8 mb-2 opacity-60" strokeWidth={1.5} />
            <p className="text-[13px]">
              No messages yet. Start the conversation.
            </p>
          </div>
        ) : (
          <>
            <DateSeparator date={messages[0]?.timestamp} />
            {messages.map((msg, idx) => {
              const showDate =
                idx > 0 &&
                new Date(msg.timestamp).toDateString() !==
                  new Date(messages[idx - 1].timestamp).toDateString();

              return (
                <React.Fragment key={msg._id || idx}>
                  {showDate && <DateSeparator date={msg.timestamp} />}
                  <MessageBubble
                    message={msg}
                    isOwnMessage={msg.senderType === "admin"}
                  />
                </React.Fragment>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input form */}
      <form
        onSubmit={handleSend}
        className="bg-white dark:bg-[#19191b] px-4 py-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08]"
      >
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf,.doc,.docx,.txt"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && onSendFile) {
                onSendFile(file, newMessage.trim());
                setNewMessage("");
              }
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={uploadingFile}
            onClick={() => fileInputRef.current?.click()}
            title="Attach image or document"
            className="p-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] hover:text-[#059669] transition-colors duration-150 disabled:opacity-50"
          >
            {uploadingFile ? (
              <Loader2
                className="w-4 h-4 animate-spin text-[#059669]"
                strokeWidth={1.5}
              />
            ) : (
              <Paperclip className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>

          <div className="flex-1">
            <textarea
              ref={inputRef}
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Type a message..."
              rows={1}
              className="w-full px-3.5 py-2 bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] text-[13px] text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981] resize-none"
              style={{
                minHeight: "40px",
                maxHeight: "120px",
              }}
            />
          </div>

          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="p-2.5 bg-[#059669] hover:bg-[#047857] text-white rounded-[8px] transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </form>
    </div>
  );
};

const SidebarTabs = ({ activeTab, setActiveTab }) => (
  <div className="flex border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
    {[
      { id: "all", icon: MessageCircle, label: "All" },
      { id: "unread", icon: Archive, label: "Unread" },
    ].map((tab) => (
      <button
        key={tab.id}
        type="button"
        onClick={() => setActiveTab(tab.id)}
        className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[13px] font-medium border-b-2 transition-colors duration-150 ${
          activeTab === tab.id
            ? "border-[#059669] dark:border-[#10b981] text-[#059669] dark:text-[#10b981]"
            : "border-transparent text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]"
        }`}
      >
        <tab.icon className="w-3.5 h-3.5" strokeWidth={1.5} />
        <span>{tab.label}</span>
      </button>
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
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [isConnected, setIsConnected] = useState(false);
  const [adminId, setAdminId] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [uploadingFile, setUploadingFile] = useState(false);

  const selectedUserRef = useRef(null);

  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  // Extract admin ID from token
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      try {
        const parts = token.split(".");
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          const id = payload.id || payload._id || payload.userId;
          if (id) {
            setAdminId(id);
          } else {
            console.warn(
              '[Admin Messenger] No ID found in token, using "admin"'
            );
            setAdminId("admin");
          }
        }
      } catch (err) {
        console.error("Error extracting admin ID:", err);
        setAdminId("admin");
      }
    } else {
      console.warn("[Admin Messenger] No token found");
      setAdminId("admin");
    }
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    const safetyTimer = setTimeout(() => setLoading(false), 5000);
    try {
      const response = await adminApi.getChatUsers();

      if (response.data.success) {
        const fetchedUsers = response.data.users || [];
        if (initialChatUser?._id) {
          const existing = fetchedUsers.find(
            (u) => u._id === initialChatUser._id
          );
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
        console.error("Failed to load users:", response.data.message);
        toast.error(response.data.message || "Failed to load users");
      }
    } catch (err) {
      console.error("Error loading users:", err);
      toast.error(err.response?.data?.message || "Failed to connect to server");
    } finally {
      clearTimeout(safetyTimer);
      setLoading(false);
    }
  };

  // Initialize shared socket connection
  useEffect(() => {
    if (!adminId) return;

    const newSocket = acquireAdminSocket(localStorage.getItem("accessToken"));

    const handleConnect = () => {
      setIsConnected(true);
      setRetryCount(0);
      newSocket.emit("joinUser", adminId);
      newSocket.emit("joinUser", "admin");
      loadUsers(newSocket);
    };

    const handleConnectError = (err) => {
      setIsConnected(false);
      console.error("[Admin Messenger] Socket connection error:", err);
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleReceiveDirectMessage = (message) => {
      const currentSelectedUser = selectedUserRef.current;
      const isViewingSender =
        currentSelectedUser &&
        message.senderId === currentSelectedUser._id.toString();

      if (isViewingSender) {
        setMessages((prev) => {
          if (prev.find((m) => m._id === message._id)) {
            return prev;
          }
          return [...prev, message];
        });
        // Mark newly arrived message as read in DB while admin is actively viewing this chat
        adminApi
          .getChatMessages(message.senderId)
          .then(() => {
            window.dispatchEvent(new Event("adminChatRead"));
          })
          .catch(() => {});
      }

      setUsers((prev) =>
        prev
          .map((user) => {
            if (user._id.toString() === message.senderId) {
              return {
                ...user,
                lastMessage: message.message || "File attachment",
                lastMessageTime: new Date(message.timestamp),
                unreadCount: isViewingSender ? 0 : (user.unreadCount || 0) + 1,
              };
            }
            return user;
          })
          .sort(
            (a, b) =>
              new Date(b.lastMessageTime) - new Date(a.lastMessageTime)
          )
      );
    };

    const handleMessageSent = (message) => {
      const currentSelectedUser = selectedUserRef.current;
      if (
        currentSelectedUser &&
        message.receiverId === currentSelectedUser._id.toString()
      ) {
        setMessages((prev) => {
          if (prev.find((m) => m._id === message._id)) {
            return prev;
          }
          return [...prev, message];
        });
      }
    };

    newSocket.on("connect", handleConnect);
    newSocket.on("connect_error", handleConnectError);
    newSocket.on("disconnect", handleDisconnect);
    newSocket.on("receiveDirectMessage", handleReceiveDirectMessage);
    newSocket.on("messageSent", handleMessageSent);

    setSocket(newSocket);

    if (newSocket.connected) {
      handleConnect();
    }

    return () => {
      newSocket.off("connect", handleConnect);
      newSocket.off("connect_error", handleConnectError);
      newSocket.off("disconnect", handleDisconnect);
      newSocket.off("receiveDirectMessage", handleReceiveDirectMessage);
      newSocket.off("messageSent", handleMessageSent);
      releaseAdminSocket();
    };
  }, [adminId]);

  const loadMessages = async (userId) => {
    setLoading(true);
    const safetyTimer = setTimeout(() => setLoading(false), 5000);
    try {
      const response = await adminApi.getChatMessages(userId);

      if (response.data.success) {
        setMessages(response.data.messages || []);
        setUsers((prev) =>
          prev.map((u) =>
            u._id.toString() === userId.toString() ? { ...u, unreadCount: 0 } : u
          )
        );
        window.dispatchEvent(new Event("adminChatRead"));
      } else {
        console.error("Failed to load messages:", response.data.message);
        toast.error(response.data.message || "Failed to load messages");
      }
    } catch (err) {
      console.error("Error loading messages:", err);
      toast.error(err.response?.data?.message || "Failed to load messages");
    } finally {
      clearTimeout(safetyTimer);
      setLoading(false);
    }
  };

  const sendMessage = async (messageText) => {
    if (!selectedUser || !socket || !isConnected) {
      toast.error(isConnected ? "Select a user first" : "Not connected to server");
      return;
    }

    try {
      const messageData = {
        senderId: adminId,
        receiverId: selectedUser._id.toString(),
        message: messageText,
        senderType: "admin",
      };

      socket.emit("sendDirectMessage", messageData);

      setUsers((prev) =>
        prev.map((u) =>
          u._id === selectedUser._id
            ? {
                ...u,
                lastMessage: messageText,
                lastMessageTime: new Date(),
                unreadCount: 0,
              }
            : u
        )
      );
    } catch (err) {
      console.error("Error sending message:", err);
      toast.error("Failed to send message");
    }
  };

  const sendFile = async (file, caption = "") => {
    if (!selectedUser) {
      toast.error("Select a user first");
      return;
    }
    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("senderId", adminId || "admin");
      formData.append("receiverId", selectedUser._id.toString());
      formData.append("senderType", "admin");
      if (caption) formData.append("message", caption);

      const res = await adminApi.uploadChatFile(formData);
      const json = res.data;
      if (json?.success && json?.data) {
        setMessages((prev) => [...prev, json.data]);
        setUsers((prev) =>
          prev.map((u) =>
            u._id === selectedUser._id
              ? {
                  ...u,
                  lastMessage:
                    caption || json.data.fileName || "File attachment",
                  lastMessageTime: new Date(),
                  unreadCount: 0,
                }
              : u
          )
        );
        toast.success("File sent");
      } else {
        toast.error(json?.error || json?.message || "Failed to upload file");
      }
    } catch (err) {
      console.error("Error uploading file:", err);
      toast.error("Failed to upload file");
    } finally {
      setUploadingFile(false);
    }
  };

  const retryConnection = () => {
    setRetryCount((prev) => prev + 1);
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
    if (selectedUser?._id) {
      loadMessages(selectedUser._id);
    }
  };

  const filteredUsers = users
    .filter((user) => {
      const displayName = user.username || user.name || "";
      const matchesSearch =
        !search.trim() ||
        displayName.toLowerCase().includes(search.toLowerCase()) ||
        user.email?.toLowerCase().includes(search.toLowerCase());

      if (activeTab === "unread") {
        return matchesSearch && user.unreadCount > 0;
      }
      return matchesSearch;
    })
    .sort(
      (a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime)
    );

  return (
    <PageContainer className="py-6">
      <PageHeader
        title="Messages"
        subtitle="Real-time customer support and prescription consultation"
        syncing={loading}
        actions={
          <>
            <StatusDot
              tone={isConnected ? "success" : "danger"}
              label={isConnected ? "Connected" : "Disconnected"}
            />
            {!isConnected && (
              <button
                type="button"
                onClick={retryConnection}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[12px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
              >
                Reconnect
              </button>
            )}
            <button
              type="button"
              onClick={handleRefreshUsers}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
            >
              <RefreshCw
                className={`w-4 h-4 text-[#525252] dark:text-[#a1a1a6] ${
                  retryCount > 0 ? "animate-spin" : ""
                }`}
                strokeWidth={1.5}
              />
              <span>Refresh</span>
            </button>
          </>
        }
      />

      <div className="h-[calc(100dvh-200px)] sm:h-[calc(100vh-220px)] min-h-[420px] sm:min-h-[520px] bg-white dark:bg-[#19191b] rounded-[12px] overflow-hidden border border-neutral-900/[0.08] dark:border-white/[0.08] flex">
        {/* Sidebar */}
        <div
          className={`${
            selectedUser ? "hidden md:flex" : "flex"
          } w-full md:w-80 lg:w-96 flex-col bg-white dark:bg-[#19191b] border-r border-neutral-900/[0.08] dark:border-white/[0.08]`}
        >
          <div className="p-3.5 border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373] dark:text-[#85858b]"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-9 pr-3 py-2 bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] text-[13px] text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981]"
              />
            </div>
          </div>

          <SidebarTabs activeTab={activeTab} setActiveTab={setActiveTab} />

          <div className="flex-1 overflow-y-auto">
            {loading && users.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-[#737373] dark:text-[#85858b]">
                <Loader2
                  className="w-5 h-5 animate-spin text-[#059669] dark:text-[#10b981] mb-2"
                  strokeWidth={1.5}
                />
                <p className="text-[13px]">Loading conversations...</p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-8 text-center">
                <MessageCircle
                  className="w-8 h-8 text-[#737373] dark:text-[#85858b] mx-auto mb-2 opacity-60"
                  strokeWidth={1.5}
                />
                <p className="text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6]">
                  No conversations found
                </p>
                <p className="text-[12px] text-[#737373] dark:text-[#85858b] mt-1">
                  Try adjusting your search
                </p>
              </div>
            ) : (
              filteredUsers.map((user) => (
                <UserListItem
                  key={user._id}
                  user={user}
                  isSelected={selectedUser?._id === user._id}
                  onClick={() => handleUserSelect(user)}
                />
              ))
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div
          className={`${
            selectedUser ? "flex" : "hidden md:flex"
          } flex-1 flex-col h-full`}
        >
          <ChatArea
            selectedUser={selectedUser}
            onBackMobile={() => setSelectedUser(null)}
            messages={messages}
            onSendMessage={sendMessage}
            onSendFile={sendFile}
            uploadingFile={uploadingFile}
            loading={loading}
            isConnected={isConnected}
          />
        </div>
      </div>
    </PageContainer>
  );
};

export default Messenger;
