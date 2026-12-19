import React, { useEffect, useState } from 'react';
import api from '../../../services/api';
import toast from 'react-hot-toast';
import { Search, CheckCircle, Trash2, Plus, X, Edit, FileText, Power, Download, ZoomIn } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Loader from '../../../components/common/Loader';
import RefreshButton from '../../../components/ui/RefreshButton';
import Dropdown from '../../../components/ui/Dropdown';
import { useConfirm } from '../../../context/ConfirmContext';

export default function AdminPendingUsers() {
  const confirm = useConfirm();
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const navigate = useNavigate();
  const [selectedDocsAgent, setSelectedDocsAgent] = useState<any | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ title: string; src: string } | null>(null);

  const handleDownloadDoc = async (src: string, filename: string) => {
    try {
      if (src.startsWith('data:')) {
        const link = document.createElement('a');
        link.href = src;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        return;
      }
      const res = await fetch(src);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      window.open(src, '_blank', 'noreferrer');
    }
  };
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [roleChoiceMap, setRoleChoiceMap] = useState<Record<string, 'B2B_AGENT' | 'SUPPLIER_AGENT' | 'BOTH'>>({});

  const fetchAgents = async () => {
    try {
      const { data } = await api.get(`/api/admin/users?role=B2B_AGENT,SUPPLIER_AGENT&agentStatus=PENDING,PENDING_APPROVAL,INCOMPLETE&includeRoleRequests=true&page=${page}&limit=10`);
      setAgents(data.data || (Array.isArray(data) ? data : []));
      setTotalPages(data.totalPages || 1);
    } catch (error) {
      console.error('Error fetching agents:', error);
      toast.error('Failed to load agents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, [page]);

  const getSelectedRolesArray = (agent: any): ('B2B_AGENT' | 'SUPPLIER_AGENT')[] => {
    const choice = roleChoiceMap[agent._id];
    if (choice === 'BOTH') return ['B2B_AGENT', 'SUPPLIER_AGENT'];
    if (choice === 'B2B_AGENT') return ['B2B_AGENT'];
    if (choice === 'SUPPLIER_AGENT') return ['SUPPLIER_AGENT'];
    if (agent.pendingRoleRequest) {
      return Array.from(new Set([...(agent.roles || []).filter((r: string) => r === 'B2B_AGENT' || r === 'SUPPLIER_AGENT'), agent.pendingRoleRequest])) as ('B2B_AGENT' | 'SUPPLIER_AGENT')[];
    }
    return agent.roles?.includes('SUPPLIER_AGENT') ? ['SUPPLIER_AGENT'] : ['B2B_AGENT'];
  };

  const handleApprove = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    const targetAgent = agents.find((a: any) => a._id === id);
    const rolesPayload = status === 'APPROVED' && targetAgent ? getSelectedRolesArray(targetAgent) : undefined;
    try {
      await api.put(`/api/admin/agents/${id}/approve`, { status, roles: rolesPayload });
      toast.success(`Request ${status.toLowerCase()} successfully`);
      fetchAgents();
    } catch (error) {
      console.error(`Error updating agent status:`, error);
      toast.error(`Failed to update agent status`);
    }
  };

  const handleDelete = async (id: string) => {
    const isConfirmed = await confirm({
      title: 'Delete Request?',
      message: 'Are you sure you want to permanently delete this registration request? This action cannot be undone.',
      isDestructive: true
    });

    if (isConfirmed) {
      try {
        await api.delete(`/api/admin/users/${id}`);
        toast.success('Agent deleted successfully');
        setAgents(agents.filter((a: any) => a._id !== id));
      } catch (error) {
        console.error('Error deleting agent:', error);
        toast.error('Failed to delete agent');
      }
    }
  };

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    try {
      await api.put(`/api/admin/users/${id}`, { isActive: !currentStatus });
      toast.success(`Agent ${!currentStatus ? 'activated' : 'deactivated'} successfully`);
      setAgents(agents.map((a: any) => a._id === id ? { ...a, isActive: !currentStatus } : a));
    } catch (error) {
      toast.error('Failed to update agent status');
    }
  };

  const startEdit = (agent: any) => {
    navigate(`/admin/user-profile/${agent._id}`);
  };

  const filteredAgents = agents.filter((agent: any) => 
    agent.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    agent.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <Loader />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 bg-white p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Pending Users</h1>
          <p className="text-sm text-slate-500 font-medium">Review and approve new agent sign-ups</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative flex-1 md:flex-initial">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search agents..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full md:w-64 pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>
          <RefreshButton onClick={fetchAgents} loading={loading} count={agents.length} />
        </div>
      </div>

      
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/90 text-slate-500 uppercase font-bold text-[11px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5">Agent</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5">Company</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 whitespace-nowrap">Applied On</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAgents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">No agents found.</td>
                </tr>
              ) : (
                filteredAgents.map((agent: any) => {
                  const statusLabel = (agent.agentStatus || 'PENDING_APPROVAL')
                    .replace(/_/g, ' ')
                    .toLowerCase()
                    .replace(/\b\w/g, (c: string) => c.toUpperCase());
                  const roleLabel = (agent.roles?.[0] || 'AGENT').replace(/_/g, ' ');

                  return (
                  <tr key={agent._id} className="hover:bg-slate-50/70 transition-colors group">
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0">
                          {agent.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-900">{agent.name}</span>
                          <span className="text-[11px] font-medium text-slate-400">{roleLabel}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium text-slate-800 whitespace-nowrap">{agent.email}</span>
                        <span className="text-xs text-slate-500 whitespace-nowrap">{agent.phone || 'No phone'}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {agent.companyName ? (
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800 whitespace-nowrap">{agent.companyName}</span>
                          {agent.companyRole && <span className="text-xs text-slate-500">{agent.companyRole}</span>}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-xs">Not specified</span>
                      )}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center ${
                          agent.agentStatus === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 
                          agent.agentStatus === 'REJECTED' ? 'bg-red-50 text-red-700 border border-red-200' :
                          'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                            agent.agentStatus === 'APPROVED' ? 'bg-emerald-500' : 
                            agent.agentStatus === 'REJECTED' ? 'bg-red-500' :
                            'bg-amber-500'
                          }`}></span>
                          {statusLabel}
                        </span>
                        {agent.isActive === false && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-semibold">
                            Inactive
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-600 whitespace-nowrap">
                      {new Date(agent.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="flex justify-end gap-1.5 items-center">
                        {(agent.panCardImage || agent.idProofImage || agent.gstImage || agent.officeAddress) && (
                          <button 
                            onClick={() => setSelectedDocsAgent(agent)}
                            className="inline-flex items-center gap-1 bg-purple-50 text-purple-700 hover:bg-purple-100 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors border border-purple-200"
                            title="View Verification Documents"
                          >
                            <FileText size={13} /> Docs
                          </button>
                        )}
                        {(agent.agentStatus !== 'APPROVED' || !!agent.pendingRoleRequest) && (
                          <>
                            {agent.pendingRoleRequest ? (
                              <span className="inline-flex items-center px-2 py-1 rounded-lg text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                Upgrade: {agent.pendingRoleRequest === 'SUPPLIER_AGENT' ? '+Supplier' : '+B2B Agent'}
                              </span>
                            ) : (
                              <div className="w-40 text-left">
                                <Dropdown
                                  value={roleChoiceMap[agent._id] || (agent.roles?.includes('SUPPLIER_AGENT') ? 'SUPPLIER_AGENT' : 'B2B_AGENT')}
                                  onChange={(val) => setRoleChoiceMap((prev) => ({ ...prev, [agent._id]: val as any }))}
                                  options={[
                                    { value: 'B2B_AGENT', label: 'B2B Agent' },
                                    { value: 'SUPPLIER_AGENT', label: 'Supplier' },
                                    { value: 'BOTH', label: 'Both (Agent + Supplier)' }
                                  ]}
                                  direction="auto"
                                  className="text-xs"
                                />
                              </div>
                            )}
                            <button 
                              onClick={() => handleApprove(agent._id, 'APPROVED')}
                              className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors border border-emerald-200"
                              title="Approve"
                            >
                              <CheckCircle size={13} /> Approve
                            </button>
                            <button 
                              onClick={() => handleApprove(agent._id, 'REJECTED')}
                              className="inline-flex items-center gap-1 bg-red-50 text-red-700 hover:bg-red-100 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors border border-red-200"
                              title="Reject"
                            >
                              <X size={13} /> Reject
                            </button>
                          </>
                        )}
                        <button 
                          onClick={() => handleToggleActive(agent._id, agent.isActive !== false)}
                          className={`p-1.5 rounded-lg transition-colors border ${agent.isActive !== false ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200'}`}
                          title={agent.isActive !== false ? 'Deactivate Account' : 'Activate Account'}
                        >
                          <Power size={14} />
                        </button>
                        <button 
                          onClick={() => startEdit(agent)}
                          className="p-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg transition-colors border border-blue-200"
                          title="Edit User Profile"
                        >
                          <Edit size={14} />
                        </button>
                        <button 
                          onClick={() => handleDelete(agent._id)}
                          className="p-1.5 bg-slate-50 text-slate-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors border border-slate-200"
                          title="Delete Request"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Controls */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gray-50">
          <button 
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-bold text-gray-600 bg-white hover:bg-gray-50 disabled:opacity-50 transition"
          >
            Previous
          </button>
          <span className="text-xs font-semibold text-gray-500">Page {page} of {totalPages}</span>
          <button 
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-bold text-gray-600 bg-white hover:bg-gray-50 disabled:opacity-50 transition"
          >
            Next
          </button>
        </div>
      </div>



            {/* View Verification Documents Modal */}
      {selectedDocsAgent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50">
              <div>
                <h2 className="text-xl font-black text-gray-900">Agent Documents & Verification</h2>
                <p className="text-xs text-gray-500 font-semibold">{selectedDocsAgent.companyName} ({selectedDocsAgent.name})</p>
              </div>
              <button 
                onClick={() => setSelectedDocsAgent(null)}
                className="p-2 text-gray-400 hover:bg-gray-200 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-blue-50/50 p-4 rounded-2xl border border-blue-100">
                <div>
                  <span className="block text-gray-400 font-bold uppercase text-[10px]">Office Address</span>
                  <span className="font-bold text-gray-800">{selectedDocsAgent.officeAddress || 'N/A'}</span>
                </div>
                <div>
                  <span className="block text-gray-400 font-bold uppercase text-[10px]">Location</span>
                  <span className="font-bold text-gray-800">{selectedDocsAgent.city || ''}, {selectedDocsAgent.state || ''}</span>
                </div>
                <div>
                  <span className="block text-gray-400 font-bold uppercase text-[10px]">PAN Number</span>
                  <span className="font-bold text-gray-800 uppercase">{selectedDocsAgent.panNumber || 'N/A'}</span>
                </div>
                <div>
                  <span className="block text-gray-400 font-bold uppercase text-[10px]">GST Number</span>
                  <span className="font-bold text-gray-800 uppercase">{selectedDocsAgent.gstn || 'N/A'}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                {[
                  {
                    title: 'PAN Card',
                    badge: selectedDocsAgent.panNumber || 'N/A',
                    badgeClass: 'bg-blue-100 text-blue-700',
                    src: selectedDocsAgent.panCardImage,
                    fileKey: 'pan-card',
                    spanFull: false,
                  },
                  {
                    title: 'ID Proof',
                    badge: selectedDocsAgent.idProofType || 'N/A',
                    badgeClass: 'bg-emerald-100 text-emerald-700',
                    src: selectedDocsAgent.idProofImage,
                    fileKey: 'id-proof',
                    spanFull: false,
                  },
                  ...(selectedDocsAgent.gstImage
                    ? [{
                        title: 'GST Certificate',
                        badge: selectedDocsAgent.gstn || 'N/A',
                        badgeClass: 'bg-purple-100 text-purple-700',
                        src: selectedDocsAgent.gstImage,
                        fileKey: 'gst-certificate',
                        spanFull: true,
                      }]
                    : []),
                ].map((doc) => {
                  const isImage = Boolean(doc.src && (doc.src.startsWith('data:image') || doc.src.startsWith('http')));
                  const safeName = `${(selectedDocsAgent.name || 'agent').replace(/\s+/g, '-').toLowerCase()}-${doc.fileKey}`;
                  return (
                    <div key={doc.fileKey} className={`bg-gray-50 border border-gray-100 rounded-2xl p-4 flex flex-col ${doc.spanFull ? 'md:col-span-2' : ''}`}>
                      <h4 className="font-bold text-gray-800 mb-3 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <span>{doc.title}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase ${doc.badgeClass}`}>{doc.badge}</span>
                        </span>
                        {isImage && (
                          <span className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewDoc({ title: `${doc.title} — ${selectedDocsAgent.name}`, src: doc.src })}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 text-[11px] font-semibold transition-colors"
                              title="View Fullscreen"
                            >
                              <ZoomIn size={12} /> View
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadDoc(doc.src, `${safeName}.png`)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 text-[11px] font-semibold transition-colors"
                              title="Download Document"
                            >
                              <Download size={12} />
                            </button>
                          </span>
                        )}
                      </h4>
                      <div className={`flex-1 bg-white rounded-xl border border-gray-200 overflow-hidden flex items-center justify-center p-2 ${doc.spanFull ? 'h-48 md:h-64' : 'h-48'}`}>
                        {doc.src ? (
                          isImage ? (
                            <button
                              type="button"
                              onClick={() => setPreviewDoc({ title: `${doc.title} — ${selectedDocsAgent.name}`, src: doc.src })}
                              className="w-full h-full flex items-center justify-center group cursor-zoom-in"
                              title="Click to zoom"
                            >
                              <img src={doc.src} alt={doc.title} className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform" />
                            </button>
                          ) : (
                            <div className="font-mono text-gray-500 break-all text-[10px] text-center">{doc.src}</div>
                          )
                        ) : (
                          <p className="text-gray-400 italic text-center w-full">No Image</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            
            <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
              <button 
                onClick={() => setSelectedDocsAgent(null)}
                className="px-5 py-2 text-xs font-bold text-gray-600 hover:bg-gray-200 rounded-xl transition-colors"
              >
                Close
              </button>
              <div className="flex gap-3">
                <button 
                  onClick={() => { handleApprove(selectedDocsAgent._id, 'REJECTED'); setSelectedDocsAgent(null); }}
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all shadow-md"
                >
                  Reject Agent
                </button>
                <button 
                  onClick={() => { handleApprove(selectedDocsAgent._id, 'APPROVED'); setSelectedDocsAgent(null); }}
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-md"
                >
                  Approve Agent
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Document Preview Lightbox */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-[60] flex flex-col bg-black/85 backdrop-blur-sm p-4 sm:p-6 animate-in fade-in"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="flex items-center justify-between text-white pb-3 max-w-5xl w-full mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm sm:text-base font-bold truncate">{previewDoc.title}</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadDoc(previewDoc.src, `${previewDoc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
              >
                <Download size={14} /> Download
              </button>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Close preview"
              >
                <X size={18} />
              </button>
            </div>
          </div>
          <div
            className="flex-1 flex items-center justify-center overflow-auto max-w-5xl w-full mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewDoc.src}
              alt={previewDoc.title}
              className="max-w-full max-h-[82vh] object-contain rounded-xl shadow-2xl bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
