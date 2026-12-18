import React, { useState, useEffect, useMemo } from 'react';
import { X, FileText, Download, Search, Filter, RotateCcw } from 'lucide-react';
import api from '../../../services/api';
import toast from 'react-hot-toast';
import DOBCalendar from '../../../components/ui/DOBCalendar';
import Dropdown from '../../../components/ui/Dropdown';

interface UserLedgerModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
}

export default function UserLedgerModal({ isOpen, onClose, user }: UserLedgerModalProps) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [category, setCategory] = useState('ALL');

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    if (isOpen && user?._id) {
      fetchData();
    }
  }, [isOpen, user?._id, page]);

  const fetchData = async (overrideFrom?: string, overrideTo?: string) => {
    if (!user?._id) return;
    const fDate = overrideFrom !== undefined ? overrideFrom : fromDate;
    const tDate = overrideTo !== undefined ? overrideTo : toDate;
    try {
      setLoading(true);
      let url = `/api/account-statement?page=${page}&limit=50&userId=${user._id}`;
      if (fDate) url += `&fromDate=${fDate}`;
      if (tDate) url += `&toDate=${tDate}`;
      const res = await api.get(url);
      const rows = Array.isArray(res.data?.data) ? res.data.data : [];
      setData(rows);
      setTotalPages(res.data?.totalPages || 1);
    } catch (error) {
      console.error('Error fetching ledger statement:', error);
      toast.error('Failed to fetch ledger statement');
    } finally {
      setLoading(false);
    }
  };

  const filteredData = useMemo(() => {
    if (category === 'ALL') return data;
    return data.filter((row) => {
      const hay = `${row.productName || ''} ${row.description || ''}`.toLowerCase();
      if (category === 'TOPUP') return hay.includes('topup') || hay.includes('top-up') || hay.includes('recharge') || (row.credit || 0) > 0;
      if (category === 'FLIGHT') return hay.includes('flight') || hay.includes('ticket') || (row.airlinePnr && row.airlinePnr !== '—');
      if (category === 'HOTEL') return hay.includes('hotel');
      return true;
    });
  }, [data, category]);

  const totals = useMemo(() => {
    return filteredData.reduce(
      (acc, row) => {
        const dr = Number(row.netAmountDebited ?? row.debit ?? 0);
        const cr = Number(row.credit ?? 0);
        acc.debit += isNaN(dr) ? 0 : dr;
        acc.credit += isNaN(cr) ? 0 : cr;
        return acc;
      },
      { debit: 0, credit: 0 }
    );
  }, [filteredData]);

  const handleResetFilters = () => {
    setFromDate('');
    setToDate('');
    setCategory('ALL');
    setPage(1);
    fetchData('', '');
  };

  const handleDownloadCsv = () => {
    if (filteredData.length === 0) {
      toast.error('No transactions to export');
      return;
    }
    const headers = ['S.No', 'Date', 'Reference ID', 'Category', 'Description', 'Debit (INR)', 'Credit (INR)', 'Balance (INR)'];
    const rows = filteredData.map((row, idx) => {
      const rawDate = row.dateTime || row.date || row.createdAt;
      const dateStr = rawDate ? new Date(rawDate).toLocaleString('en-IN') : '-';
      const dr = Number(row.netAmountDebited ?? row.debit ?? 0);
      const cr = Number(row.credit ?? 0);
      const bal = Number(row.balance ?? 0);
      return [
        row.sNo || idx + 1,
        `"${dateStr}"`,
        `"${row.referenceNo || row.referenceNumber || '-'}"`,
        `"${row.productName || '-'}"`,
        `"${(row.description || '-').replace(/"/g, '""')}"`,
        dr,
        cr,
        bal,
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Ledger_${(user.companyName || user.name || 'Agent').replace(/\s+/g, '_')}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success('Ledger CSV downloaded');
  };

  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-6xl h-[88vh] bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#0f172a] via-[#172554] to-[#1e3a8a] flex justify-between items-center text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 rounded-xl border border-white/10">
              <FileText size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight">Ledger Account</h2>
              <p className="text-xs text-slate-300 font-medium">
                {user.companyName || user.name} &bull; {user.email || 'N/A'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/15 rounded-full transition-colors bg-white/5"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Summary Strip & Filters */}
        <div className="bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">{user.companyName || user.name}</h3>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                Phone: {user.phone || 'N/A'} &bull; Address: {user.officeAddress || user.address || 'Not Provided'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                <span className="text-emerald-700 font-semibold">Total CR: </span>
                <span className="text-emerald-800 font-black">₹{totals.credit.toLocaleString('en-IN')}</span>
              </div>
              <div className="px-3.5 py-1.5 rounded-xl bg-red-50 border border-red-200 text-xs">
                <span className="text-red-700 font-semibold">Total DR: </span>
                <span className="text-red-800 font-black">₹{totals.debit.toLocaleString('en-IN')}</span>
              </div>
              <div className="px-3.5 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs">
                <span className="text-blue-700 font-semibold">Wallet Balance: </span>
                <span className="text-blue-800 font-black">₹{Number(user.walletBalance || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          <div className="px-6 py-3.5 bg-white border-t border-slate-200/80 flex flex-wrap gap-3 items-end">
            <div className="w-44">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">From Date</label>
              <DOBCalendar value={fromDate} onChange={setFromDate} placeholder="From date" />
            </div>
            <div className="w-44">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">To Date</label>
              <DOBCalendar value={toDate} onChange={setToDate} placeholder="To date" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Category</label>
              <Dropdown
                value={category}
                onChange={setCategory}
                options={[
                  { value: 'ALL', label: 'All Categories' },
                  { value: 'TOPUP', label: 'Wallet Topup' },
                  { value: 'FLIGHT', label: 'Flight' },
                  { value: 'HOTEL', label: 'Hotel' },
                ]}
                className="w-40 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
              />
            </div>

            <button
              type="button"
              onClick={() => { setPage(1); fetchData(); }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm"
            >
              <Search size={14} /> {loading ? 'Fetching...' : 'Fetch'}
            </button>

            {(fromDate || toDate || category !== 'ALL') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all"
              >
                <RotateCcw size={13} /> Reset
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm ml-auto"
            >
              <Download size={14} /> Export CSV
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto bg-white">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-100 text-slate-600 sticky top-0 z-10 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-bold text-[11px] uppercase tracking-wider whitespace-nowrap">Txn Date</th>
                <th className="px-5 py-3 font-bold text-[11px] uppercase tracking-wider whitespace-nowrap">Ref ID</th>
                <th className="px-5 py-3 font-bold text-[11px] uppercase tracking-wider whitespace-nowrap">Category</th>
                <th className="px-5 py-3 font-bold text-[11px] uppercase tracking-wider">Remarks / Narration</th>
                <th className="px-5 py-3 font-bold text-[11px] uppercase tracking-wider text-right text-red-600 whitespace-nowrap">DR</th>
                <th className="px-5 py-3 font-bold text-[11px] uppercase tracking-wider text-right text-emerald-600 whitespace-nowrap">CR</th>
                <th className="px-5 py-3 font-bold text-[11px] uppercase tracking-wider text-right whitespace-nowrap">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && filteredData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center text-slate-500 font-semibold">
                    Loading ledger data...
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center text-slate-400 font-semibold">
                    <div className="flex flex-col items-center justify-center">
                      <Filter size={30} className="mb-2.5 opacity-25" />
                      No transactions found for the selected filters.
                    </div>
                  </td>
                </tr>
              ) : (
                filteredData.map((row, idx) => {
                  const rawDate = row.dateTime || row.date || row.createdAt;
                  const parsedDate = rawDate ? new Date(rawDate) : null;
                  const validDate = parsedDate && !isNaN(parsedDate.getTime());
                  const dr = Number(row.netAmountDebited ?? row.debit ?? 0);
                  const cr = Number(row.credit ?? 0);
                  const bal = Number(row.balance ?? 0);
                  const refId = row.referenceNo || row.referenceNumber || row.transactionId || (row.sNo ? `#${row.sNo}` : '-');

                  return (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3.5 text-xs font-semibold text-slate-800 whitespace-nowrap">
                        {validDate ? (
                          <>
                            <div>{parsedDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                            <div className="text-[11px] text-slate-400 font-medium">
                              {parsedDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                            </div>
                          </>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs whitespace-nowrap">
                        <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold border border-slate-200/80">
                          {refId}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                          {row.productName || (cr > 0 ? 'Wallet TopUp' : 'Wallet Debit')}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-slate-700">
                        {row.description || '-'}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-bold text-red-600 text-right whitespace-nowrap">
                        {dr > 0 ? `₹${dr.toLocaleString('en-IN')}` : '-'}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-bold text-emerald-600 text-right whitespace-nowrap">
                        {cr > 0 ? `₹${cr.toLocaleString('en-IN')}` : '-'}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-bold text-slate-900 text-right whitespace-nowrap">
                        ₹{bal.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot className="bg-slate-50 font-black text-slate-800 sticky bottom-0 border-t border-slate-200">
              <tr>
                <td colSpan={4} className="px-5 py-3.5 text-right text-xs uppercase tracking-wider text-slate-500">
                  Total Summary
                </td>
                <td className="px-5 py-3.5 text-right text-xs text-red-600 whitespace-nowrap">
                  ₹{totals.debit.toLocaleString('en-IN')}
                </td>
                <td className="px-5 py-3.5 text-right text-xs text-emerald-600 whitespace-nowrap">
                  ₹{totals.credit.toLocaleString('en-IN')}
                </td>
                <td className="px-5 py-3.5 text-right text-xs text-blue-700 whitespace-nowrap">
                  ₹{Number(user.walletBalance || 0).toLocaleString('en-IN')}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Pagination Controls */}
        {filteredData.length > 0 && (
          <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
            <span className="text-xs font-bold text-slate-500">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages || totalPages === 0}
                className="px-3.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
