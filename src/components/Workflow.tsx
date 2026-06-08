import { useState, useEffect } from 'react';
import { CheckCircle2, Clock, XCircle, ChevronRight, X, ThumbsUp, ThumbsDown } from 'lucide-react';
import { supabase } from '../supabaseClient';

interface WorkflowItem {
  id: string;
  title: string;
  description: string;
  initiated_by: string;
  status: 'pending' | 'approved' | 'cancelled';
  created_at: string;
  votes?: VoteItem[];
}

interface VoteItem {
  id: string;
  member_name: string;
  vote_status: 'pending' | 'approved' | 'cancelled';
}

interface DBBoardMember {
  id: string;
  name: string;
  role: string;
}

export default function LiveWorkflowDashboard() {
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [dbBoardMembers, setDbBoardMembers] = useState<DBBoardMember[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selected, setSelected] = useState<WorkflowItem | null>(null);
  

  const [submittingVoteId, setSubmittingVoteId] = useState<string | null>(null);

  
  const activeVotingMembers = dbBoardMembers.filter(m => m.role !== 'secretary');
  const majorityRequirement = Math.floor(activeVotingMembers.length / 2) + 1;


  const fetchBoardMembers = async () => {
    const { data, error } = await supabase
      .from('board_members')
      .select('id, name, role');
    if (!error && data) {
      setDbBoardMembers(data as DBBoardMember[]);
    }
  };

  
  const fetchWorkflows = async () => {
    const { data, error } = await supabase
      .from('workflows')
      .select(`*, votes:workflow_votes(id, member_name, vote_status)`)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setWorkflows(data as WorkflowItem[]);
    }
  };

  
  useEffect(() => {
    if (selected) {
      const freshData = workflows.find(w => w.id === selected.id);
      if (freshData) {
        setSelected(freshData);
      }
    }
  }, [workflows]);

  
  useEffect(() => {
    fetchBoardMembers();
    fetchWorkflows();

    const channel = supabase
      .channel('live-board-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'workflows' }, () => { fetchWorkflows(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'workflow_votes' }, () => { fetchWorkflows(); })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);


  const handleCastVote = async (voteId: string, newStatus: 'approved' | 'cancelled') => {
    if (!selected) return;

    try {
      setSubmittingVoteId(voteId);

      
      const { error: voteUpdateError } = await supabase
        .from('workflow_votes')
        .update({ vote_status: newStatus })
        .eq('id', voteId);

      if (voteUpdateError) throw voteUpdateError;

      
      const currentWorkflow = workflows.find(w => w.id === selected.id);
      if (currentWorkflow && currentWorkflow.votes) {
        
        const projectedVotes = currentWorkflow.votes.map(v => 
          v.id === voteId ? { ...v, vote_status: newStatus } : v
        );

        const approves = projectedVotes.filter(v => v.vote_status === 'approved').length;
        const rejects = projectedVotes.filter(v => v.vote_status === 'cancelled').length;
        const totalVotersCount = projectedVotes.length;
        const calculatedMajority = Math.floor(totalVotersCount / 2) + 1;

        let autoWorkflowStatus: 'pending' | 'approved' | 'cancelled' = 'pending';
        if (approves >= calculatedMajority) {
          autoWorkflowStatus = 'approved';
        } else if (rejects >= calculatedMajority) {
          autoWorkflowStatus = 'cancelled';
        }

      
        if (autoWorkflowStatus !== 'pending' && currentWorkflow.status === 'pending') {
          await supabase
            .from('workflows')
            .update({ status: autoWorkflowStatus })
            .eq('id', selected.id);
        }
      }

      await fetchWorkflows();
    } catch (err: any) {
      console.error("Supabase Vote Execution Error:", err.message);
      alert(err.message || "Failed to register vote transaction.");
    } finally {
      setSubmittingVoteId(null);
    }
  };

  const filtered = filterStatus === 'all' ? workflows : workflows.filter(w => w.status === filterStatus);

  return (
    <div className="p-8">
    
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Workflow & Approvals</h1>
          <p className="text-slate-500 mt-1 text-sm">{workflows.length} total workflows</p>
        </div>
      </div>

    
      <div className="flex gap-2 mb-6">
        {['all', 'pending', 'approved', 'cancelled'].map(f => (
          <button
            key={f}
            onClick={() => setFilterStatus(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filterStatus === f ? 'bg-slate-900 text-white' : 'bg-white text-slate-500 border border-slate-200'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      
      <div className="space-y-3">
        {filtered.map(workflow => {
          const totalVotesCast = workflow.votes?.filter(v => v.vote_status !== 'pending').length || 0;
          const maxPossibleVotes = workflow.votes?.length || activeVotingMembers.length || 11;
          const statusColor =
            workflow.status === 'approved' ? 'text-emerald-500 bg-emerald-50' : workflow.status === 'cancelled' ? 'text-rose-500 bg-rose-50' : 'text-amber-500 bg-amber-50';

          return (
            <div
              key={workflow.id}
              onClick={() => setSelected(workflow)}
              className="bg-white border border-slate-100 rounded-xl p-5 cursor-pointer hover:border-sky-200 hover:shadow-md transition-all group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-slate-900 text-sm">{workflow.title}</h3>
                    <div className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${statusColor}`}>
                      {workflow.status === 'approved' && <CheckCircle2 size={12} />}
                      {workflow.status === 'cancelled' && <XCircle size={12} />}
                      {workflow.status === 'pending' && <Clock size={12} />}
                      {workflow.status.charAt(0).toUpperCase() + workflow.status.slice(1)}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mb-2">{workflow.description}</p>
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span>Initiated by <b>{workflow.initiated_by}</b></span>
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium">
                      Live Tally: {totalVotesCast} / {maxPossibleVotes} voted
                    </span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:text-sky-400 mt-0.5" />
              </div>
            </div>
          );
        })}
      </div>

  
      {selected && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-start justify-end p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg h-[calc(100vh-2rem)] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-900">{selected.title}</h2>
                <p className="text-xs text-slate-500 mt-1">Initiated by {selected.initiated_by}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-6">
          
              <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 p-4 rounded-xl">
                <div>
                  <p className="text-[10px] uppercase tracking-wide font-medium text-slate-400">Approved</p>
                  <p className="text-lg font-bold text-emerald-600">{selected.votes?.filter(v => v.vote_status === 'approved').length || 0}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide font-medium text-slate-400">Cancelled</p>
                  <p className="text-lg font-bold text-rose-600">{selected.votes?.filter(v => v.vote_status === 'cancelled').length || 0}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide font-medium text-slate-400">Awaiting</p>
                  <p className="text-lg font-bold text-amber-600">{selected.votes?.filter(v => v.vote_status === 'pending').length || 0}</p>
                </div>
              </div>

            
              <div>
                <div className="mb-3">
                  <p className="text-xs font-semibold text-slate-700">
                    Voter Ledger (Requires {selected.votes ? Math.floor(selected.votes.length / 2) + 1 : majorityRequirement} for Majority decision)
                  </p>
                  {selected.status !== 'pending' && (
                    <p className="text-[11px] text-slate-400 mt-0.5 italic">
                      * This workflow has reached an automated conclusion and is locked from further edits.
                    </p>
                  )}
                </div>
                
                <div className="space-y-2">
                  {selected.votes?.map(vote => {
                    const isVotePending = vote.vote_status === 'pending';
                    const isWorkflowOpen = selected.status === 'pending';
                    const isActionDisabled = submittingVoteId !== null || !isWorkflowOpen;

                    return (
                      <div key={vote.id || vote.member_name} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg gap-4">
                        <span className="text-sm font-medium text-slate-800 truncate">{vote.member_name}</span>
                        
                        <div className="flex items-center gap-2 shrink-0">
                        
                          {isVotePending && isWorkflowOpen ? (
                            <div className="flex gap-1">
                              <button
                                title="Approve Workflow"
                                disabled={isActionDisabled}
                                onClick={() => handleCastVote(vote.id, 'approved')}
                                className="p-1.5 bg-white border border-emerald-200 text-emerald-600 hover:bg-emerald-50 disabled:opacity-40 rounded-md transition-colors"
                              >
                                <ThumbsUp size={14} />
                              </button>
                              <button
                                title="Reject / Cancel Workflow"
                                disabled={isActionDisabled}
                                onClick={() => handleCastVote(vote.id, 'cancelled')}
                                className="p-1.5 bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 rounded-md transition-colors"
                              >
                                <ThumbsDown size={14} />
                              </button>
                            </div>
                          ) : (
                          
                            <div className="flex items-center">
                              {vote.vote_status === 'approved' && <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">Approved</span>}
                              {vote.vote_status === 'cancelled' && <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">Cancelled</span>}
                              {vote.vote_status === 'pending' && <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">Pending</span>}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}