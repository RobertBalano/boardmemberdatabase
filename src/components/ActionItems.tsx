import { useState, useEffect } from 'react';
import { Clock, CheckCircle2, XCircle, FileText, Loader2, Paperclip } from 'lucide-react';
import { supabase } from '../supabaseClient'; 

type ItemStatus = 'Pending' | 'Approved' | 'Deferred' | 'Colatilla' | 'Disapproved';

interface ActionItem {
  id: string;
  meeting_title: string;
  description: string;
  status: ItemStatus;
  reason: string;
  document_url?: string;
}

export default function ActionItems() {
  const [items, setItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<ItemStatus | 'All'>('All');

  useEffect(() => {
    async function fetchActionItems() {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('action_items')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) throw error;
        setItems(data || []);
      } catch (error) {
        console.error('Error fetching data from Supabase:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchActionItems();
  }, []);

  const filtered = items.filter(i => filter === 'All' || i.status === filter);
  const pending = items.filter(i => i.status === 'Pending');

  const groupedItems = filtered.reduce((groups: { [key: string]: ActionItem[] }, item) => {
    const title = item.meeting_title?.trim() || 'Uncategorized';
    if (!groups[title]) groups[title] = [];
    groups[title].push(item);
    return groups;
  }, {});

  const getStatusConfig = (status: ItemStatus) => {
    switch (status) {
      case 'Approved': return { color: 'text-emerald-600 bg-emerald-50', icon: <CheckCircle2 size={16} /> };
      case 'Deferred': return { color: 'text-amber-600 bg-amber-50', icon: <Clock size={16} /> };
      case 'Colatilla': return { color: 'text-purple-600 bg-purple-50', icon: <FileText size={16} /> };
      case 'Disapproved': return { color: 'text-rose-600 bg-rose-50', icon: <XCircle size={16} /> };
      default: return { color: 'text-slate-500 bg-slate-100', icon: <Clock size={16} /> };
    }
  };

  return (
    <div className="p-8">
    
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Action Items</h1>
          <p className="text-slate-500 mt-1 text-sm">
            {pending.length} pending · {items.length - pending.length} processed
          </p>
        </div>
      </div>

    
      <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-2">
        {(['All', 'Pending', 'Approved', 'Deferred', 'Colatilla', 'Disapproved'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
              filter === f ? 'bg-slate-900 text-white' : 'bg-white text-slate-500 border border-slate-200'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-12 text-slate-400 gap-2 text-sm">
          <Loader2 className="animate-spin" size={20} /> Loading database items...
        </div>
      ) : (
        <div className="space-y-12">
          {Object.entries(groupedItems).map(([title, meetingItems]) => (
            <div key={title} className="space-y-4 border-l-2 border-slate-100 pl-4 ml-1">
              <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">
                {title}
              </h2>
              
              <div className="space-y-3">
                {meetingItems.map(item => {
                  const config = getStatusConfig(item.status);
                  return (
                    <div key={item.id} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${config.color}`}>
                              {config.icon} {item.status}
                            </span>
                          </div>
                          <p className={`text-sm font-semibold leading-relaxed transition-all ${
                            item.status === 'Disapproved' 
                              ? 'text-rose-800 line-through decoration-rose-300' 
                              : item.status === 'Approved' 
                                ? 'text-slate-400' 
                                : 'text-slate-800'
                          }`}>
                            {item.description}
                          </p>
                          
                          
                          {item.status === 'Colatilla' && (
                            <div className="mt-4 flex flex-col gap-2">
                              <div className="p-3 bg-purple-50/50 border border-purple-100 rounded-xl inline-block max-w-max">
                                <p className="text-[11px] text-purple-600 font-bold italic flex items-center gap-2">
                                  <FileText size={14} />
                                  Supporting document asset context
                                </p>
                              </div>
                              
                              {item.document_url ? (
                                <div className="flex items-center gap-3 mt-1">
                                  <a 
                                    href={item.document_url} 
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="text-xs text-purple-600 hover:text-purple-800 font-semibold underline flex items-center gap-1"
                                  >
                                    <Paperclip size={12} /> View Document
                                  </a>
                                </div>
                              ) : (
                                <p className="text-xs text-slate-400 italic mt-1">No attached document on record.</p>
                              )}
                            </div>
                          )}

                        
                          {item.status === 'Disapproved' && item.reason && (
                            <div className="mt-3 p-3 bg-rose-50/50 rounded-lg border border-rose-100">
                              <label className="block text-[10px] font-black text-rose-400 uppercase mb-1">Reason / Disapproval Rationale</label>
                              <p className="text-sm text-rose-800 bg-transparent outline-none">
                                {item.reason}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}