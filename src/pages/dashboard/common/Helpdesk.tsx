import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import api from '../../../services/api';
import { MessageSquare, Plus, Clock, CheckCircle, AlertCircle, X, Send, ChevronDown, RefreshCw, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Loader from '../../../components/common/Loader';

const defaultSocketUrl = typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
  ? 'https://api.yatramandi.com'
  : 'http://localhost:5000';
const SOCKET_URL = import.meta.env.VITE_API_URL || defaultSocketUrl;

interface TicketMessage {
  _id: string;
  sender: {
    _id: string;
    name: string;
    roles: string[];
  } | string;
  message: string;
  timestamp: string;
}

interface Ticket {
  _id: string;
  subject: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

const SUBJECT_OPTIONS = [
  'Flight Booking Failed / Amount Deducted',
  'Refund Not Credited Yet',
  'Ticket / PNR Not Received',
  'Flight Cancellation / Reschedule Request',
  'Passenger Name / Detail Correction',
  'Wallet Top-Up / Payment Issue',
  'GST Invoice / Ledger Query',
  'Other Support Query',
];

export default function Helpdesk() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Form states
  const [subject, setSubject] = useState(SUBJECT_OPTIONS[0]);
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [showSubjectDropdown, setShowSubjectDropdown] = useState(false);
  const [showPriorityDropdown, setShowPriorityDropdown] = useState(false);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as Element).closest('.custom-dropdown')) {
        setShowSubjectDropdown(false);
        setShowPriorityDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    fetchTickets();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedTicket?._id, selectedTicket?.messages?.length]);

  useEffect(() => {
    if (!isModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isModalOpen]);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) return;

    const socket = io(SOCKET_URL, {
      withCredentials: true,
      auth: { token },
    });

    socket.on('connect', () => {
      socket.emit('join_user_room', { token });
    });

    socket.on('ticket_updated', (updated: Ticket) => {
      if (!updated?._id) return;
      setTickets((prev) =>
        [...prev.map((t) => (t._id === updated._id ? updated : t))].sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        )
      );
      setSelectedTicket((prev) => (prev?._id === updated._id ? updated : prev));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const fetchTickets = async (silent = false) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const res = await api.get('/api/tickets/my');
      if (res.data.success) {
        const freshList: Ticket[] = res.data.data;
        setTickets(freshList);
        setSelectedTicket((prev) => {
          if (!prev) return prev;
          return freshList.find((t) => t._id === prev._id) || prev;
        });
      }
    } catch (error: any) {
      toast.error('Failed to load tickets');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/tickets', { subject, description, priority });
      if (res.data.success) {
        toast.success('Ticket created successfully');
        setIsModalOpen(false);
        setSubject(SUBJECT_OPTIONS[0]);
        setDescription('');
        setPriority('Medium');
        const created: Ticket = res.data.data;
        if (created?._id) {
          setTickets((prev) => [created, ...prev]);
          setSelectedTicket(created);
        } else {
          fetchTickets();
        }
      }
    } catch (error) {
      toast.error('Failed to create ticket');
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim() || sendingReply) return;

    setSendingReply(true);
    try {
      const res = await api.post(`/api/tickets/${selectedTicket._id}/reply`, { message: replyMessage });
      if (res.data.success) {
        setReplyMessage('');
        const updated: Ticket = res.data.data;
        setSelectedTicket(updated);
        setTickets((prev) =>
          [...prev.map((t) => (t._id === updated._id ? updated : t))].sort(
            (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          )
        );
      }
    } catch (error) {
      toast.error('Failed to send reply');
    } finally {
      setSendingReply(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Open': return 'bg-yellow-100 text-yellow-800';
      case 'In Progress': return 'bg-blue-100 text-blue-800';
      case 'Resolved': return 'bg-green-100 text-green-800';
      case 'Closed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return 'text-red-500';
      case 'Medium': return 'text-orange-500';
      case 'Low': return 'text-blue-500';
      default: return 'text-gray-500';
    }
  };

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="min-h-[calc(100vh-72px)] bg-gradient-to-br from-slate-100 via-blue-50/80 to-indigo-100/70 p-4 md:p-6">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-5 h-[calc(100vh-120px)]">
      {/* Left Column - Ticket List */}
      <div className={`w-full ${selectedTicket ? 'hidden md:flex' : 'flex'} md:w-1/3 flex-col bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg shadow-slate-900/5 border border-slate-200/80 overflow-hidden`}>
        <div className="p-4 bg-gradient-to-r from-[#0f294d] via-[#173b6e] to-[#1d4ed8] text-white flex justify-between items-center shadow-sm">
          <div>
            <h2 className="font-bold flex items-center gap-2 text-base">
              <MessageSquare size={18} className="text-orange-400" /> Support Tickets
            </h2>
            <p className="text-[11px] text-blue-100/80 mt-0.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live helpdesk chat
            </p>
          </div>
          <div className="flex gap-2 items-center">
            <button 
              onClick={() => fetchTickets(true)}
              disabled={refreshing}
              className="p-1.5 text-blue-100 hover:bg-white/15 hover:text-white rounded-lg transition-colors disabled:opacity-60"
              title="Refresh Tickets"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="px-2.5 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition flex items-center gap-1 text-xs font-semibold shadow-sm"
              title="Create New Ticket"
            >
              <Plus size={15} /> New
            </button>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {tickets.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <MessageSquare size={48} className="mx-auto mb-3 opacity-20" />
              <p>No support tickets found.</p>
            </div>
          ) : (
            tickets.map(ticket => (
              <div 
                key={ticket._id}
                onClick={() => setSelectedTicket(ticket)}
                className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition ${selectedTicket?._id === ticket._id ? 'bg-blue-50/50 border-l-4 border-l-blue-600' : 'border-l-4 border-l-transparent'}`}
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-gray-800 truncate pr-2">{ticket.subject}</h3>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${getStatusColor(ticket.status)}`}>
                    {ticket.status}
                  </span>
                </div>
                <p className="text-xs text-gray-500 line-clamp-2 mb-2">{ticket.description}</p>
                <div className="flex justify-between items-center text-[10px] text-gray-400">
                  <span className="flex items-center gap-1">
                    <AlertCircle size={12} className={getPriorityColor(ticket.priority)} /> {ticket.priority}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={12} /> {new Date(ticket.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Column - Ticket Details & Chat */}
      {selectedTicket ? (
        <div className="w-full md:w-2/3 bg-white rounded-2xl shadow-lg shadow-slate-900/5 border border-slate-200/80 flex flex-col h-full overflow-hidden relative">
          <div className="p-4 border-b border-slate-200/80 flex justify-between items-center bg-gradient-to-r from-slate-50 via-white to-blue-50/60 z-10 shadow-sm">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${getStatusColor(selectedTicket.status)}`}>
                  {selectedTicket.status}
                </span>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Clock size={12} /> {new Date(selectedTicket.createdAt).toLocaleString()}
                </span>
              </div>
              <h2 className="text-lg md:text-xl font-bold text-slate-800">{selectedTicket.subject}</h2>
            </div>
            <button 
              onClick={() => setSelectedTicket(null)}
              className="md:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-full"
            >
              <X size={20} />
            </button>
          </div>

          {/* Chat History */}
          <div
            className="flex-1 overflow-y-auto p-5 flex flex-col gap-3.5"
            style={{
              backgroundColor: '#e8eef8',
              backgroundImage:
                'radial-gradient(rgba(30, 64, 175, 0.12) 1.25px, transparent 1.25px), linear-gradient(135deg, #e8f0fe 0%, #eef2f9 50%, #e0e7ff 100%)',
              backgroundSize: '20px 20px, 100% 100%',
            }}
          >
            {/* Initial Request as first message */}
            <div className="flex justify-end">
              <div className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-2xl rounded-tr-sm px-4 py-3 max-w-[80%] shadow-md shadow-blue-500/20">
                <div className="text-[11px] font-medium text-blue-100 mb-1">You • Initial Request</div>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{selectedTicket.description}</p>
              </div>
            </div>

            {selectedTicket.messages.map((msg, index) => {
              const senderRoles = typeof msg.sender !== 'string' ? (msg.sender.roles || []) : [];
              const isMyMsg = !(senderRoles.includes('SUPER_ADMIN') || senderRoles.includes('SUB_ADMIN'));
              return (
                <div key={msg._id || index} className={`flex ${isMyMsg ? 'justify-end' : 'justify-start'}`}>
                  <div className={`${isMyMsg ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-tr-sm shadow-blue-500/20' : 'bg-white/95 backdrop-blur-sm border border-slate-200/80 text-gray-800 rounded-tl-sm'} rounded-2xl px-4 py-2.5 max-w-[80%] shadow-md`}>
                    <div className={`text-[11px] font-medium mb-1 ${isMyMsg ? 'text-blue-100' : 'text-indigo-600'}`}>
                      {isMyMsg ? 'You' : 'TrippeChalo Support'} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          {/* Reply Box */}
          {selectedTicket.status !== 'Closed' && selectedTicket.status !== 'Resolved' && (
            <div className="p-4 border-t border-gray-100 bg-white">
              <form onSubmit={handleReply} className="flex gap-2">
                <input
                  type="text"
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Type your reply here..."
                  className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                />
                <button 
                  type="submit"
                  disabled={!replyMessage.trim() || sendingReply}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition min-w-[100px] justify-center"
                >
                  {sendingReply ? (
                    <><Loader2 size={18} className="animate-spin" /> <span className="hidden sm:inline">Sending...</span></>
                  ) : (
                    <><Send size={18} /> <span className="hidden sm:inline">Send</span></>
                  )}
                </button>
              </form>
            </div>
          )}

          {(selectedTicket.status === 'Closed' || selectedTicket.status === 'Resolved') && (
            <div className="p-4 border-t border-gray-100 bg-gray-50 text-center text-sm text-gray-500">
              This ticket is marked as {selectedTicket.status}. You cannot reply to it.
            </div>
          )}
        </div>
      ) : (
        <div
          className="hidden md:flex w-2/3 rounded-2xl border border-slate-200/80 shadow-lg shadow-slate-900/5 items-center justify-center text-slate-600 flex-col"
          style={{
            backgroundColor: '#e8eef8',
            backgroundImage:
              'radial-gradient(rgba(30, 64, 175, 0.12) 1.25px, transparent 1.25px), linear-gradient(135deg, #e8f0fe 0%, #eef2f9 50%, #e0e7ff 100%)',
            backgroundSize: '20px 20px, 100% 100%',
          }}
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0f294d] to-[#1d4ed8] shadow-lg flex items-center justify-center text-white mb-4">
            <MessageSquare size={28} />
          </div>
          <p className="font-bold text-slate-800 text-base">Select a ticket to view live chat</p>
          <p className="text-xs text-slate-500 mt-1">Replies from TrippeChalo Support appear here in real time</p>
        </div>
      )}
      </div>

      {/* New Ticket Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm overscroll-none"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-visible border border-slate-200/80 animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 rounded-t-2xl bg-gradient-to-r from-[#0f294d] via-[#173b6e] to-[#1d4ed8] text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center text-orange-400">
                  <MessageSquare size={18} />
                </div>
                <div>
                  <h2 className="text-base font-bold leading-tight">Create New Support Ticket</h2>
                  <p className="text-[11px] text-blue-100/80">Our support team replies in real time</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 hover:bg-white/15 rounded-lg text-blue-100 hover:text-white transition"
              >
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleCreateTicket} className="p-6 flex flex-col gap-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Subject</label>
                <div className="relative custom-dropdown">
                  <div
                    className="flex items-center justify-between w-full px-4 py-2.5 border border-slate-200 rounded-xl cursor-pointer bg-slate-50/60 hover:bg-white hover:border-blue-400 transition"
                    onClick={() => {
                      setShowSubjectDropdown(!showSubjectDropdown);
                      setShowPriorityDropdown(false);
                    }}
                  >
                    <span className="text-sm font-medium text-slate-800 truncate pr-2">{subject}</span>
                    <ChevronDown size={18} className={`text-slate-400 flex-shrink-0 transition-transform ${showSubjectDropdown ? 'rotate-180' : ''}`} />
                  </div>
                  {showSubjectDropdown && (
                    <div className="absolute top-full left-0 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-2xl z-50 max-h-56 overflow-y-auto overscroll-contain py-1">
                      {SUBJECT_OPTIONS.map((option) => (
                        <div
                          key={option}
                          className={`px-4 py-2.5 text-sm cursor-pointer transition flex items-center justify-between ${
                            subject === option
                              ? 'bg-blue-50 text-blue-700 font-semibold'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                          onClick={() => {
                            setSubject(option);
                            setShowSubjectDropdown(false);
                          }}
                        >
                          <span>{option}</span>
                          {subject === option && <CheckCircle size={15} className="text-blue-600 flex-shrink-0" />}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Priority</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'Low', label: 'Low', dot: 'bg-emerald-500', active: 'border-emerald-500 bg-emerald-50/80 text-emerald-800' },
                    { value: 'Medium', label: 'Medium', dot: 'bg-amber-500', active: 'border-amber-500 bg-amber-50/80 text-amber-800' },
                    { value: 'High', label: 'High', dot: 'bg-red-500', active: 'border-red-500 bg-red-50/80 text-red-800' },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setPriority(item.value)}
                      className={`px-2 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap flex items-center justify-center gap-1.5 transition ${
                        priority === item.value
                          ? `${item.active} shadow-sm`
                          : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${item.dot}`} />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Issue Details</label>
                <textarea 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share PNR / Booking ID or explain what happened..."
                  required
                  rows={4}
                  className="w-full px-4 py-3 bg-slate-50/60 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white resize-none transition"
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 text-sm font-semibold transition"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={!subject || !description.trim()}
                  className="px-5 py-2.5 bg-gradient-to-r from-[#1d4ed8] to-[#0f294d] text-white rounded-xl hover:opacity-95 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-blue-900/15 flex items-center gap-2 transition"
                >
                  <Send size={15} /> Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
