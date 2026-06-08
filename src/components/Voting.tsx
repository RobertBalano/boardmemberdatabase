import { useState, useEffect } from 'react';
import { BarChart3, ChevronRight, Users, Trophy, CheckCircle2 } from 'lucide-react';
import { supabase } from '../supabaseClient'; 

interface BallotOptionStat {
  id?: string; 
  name: string;
  votes: number;
  percent: number;
  isWinner: boolean;
}

interface BallotData {
  id: string;
  title: string;
  description: string;
  status: 'active' | 'closed';
  totalMembers: number;
  currentVotes: number;
  results: BallotOptionStat[];
}

export default function Voting() {
  const [ballots, setBallots] = useState<BallotData[]>([]);
  const [selectedBallotId, setSelectedBallotId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  

  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [votingProgress, setVotingProgress] = useState<string | null>(null);

  useEffect(() => {
    fetchBallotsWithStats();
  }, []);

  const fetchBallotsWithStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: ballotsData, error: ballotErr } = await supabase
        .from('ballots')
        .select('*')
        .order('created_at', { ascending: false });

      if (ballotErr) throw ballotErr;

      const { data: standingsData, error: standingsErr } = await supabase
        .from('v_ballot_standings')
        .select('*');

      if (standingsErr) throw standingsErr;

      const formattedBallots: BallotData[] = (ballotsData || []).map(ballot => {
        const optionsForBallot = (standingsData || []).filter(s => s.ballot_id === ballot.id);
        const totalVotes = optionsForBallot[0]?.total_votes_cast || 0;

        const resultsArray: BallotOptionStat[] = optionsForBallot.map(o => ({
          id: o.option_id,
          name: o.option_text,
          votes: o.vote_count,
          percent: o.percentage || 0,
          isWinner: o.is_winner
        }));

        return {
          id: ballot.id,
          title: ballot.title,
          description: ballot.description || '',
          status: ballot.status,
          totalMembers: ballot.total_members,
          currentVotes: totalVotes,
          results: resultsArray
        };
      });

      setBallots(formattedBallots);
    } catch (err: any) {
      setError(err.message || 'An error occurred while fetching ballot records.');
    } finally {
      setLoading(false);
    }
  };

  const handleCastVote = async (ballotId: string) => {
    if (!selectedOption) return alert('Please select an option before casting your vote.');

    try {
      setVotingProgress(ballotId);

    
      const { error: voteErr } = await supabase
        .from('ballot_votes') 
        .insert([
          {
            ballot_id: ballotId,
            option_text: selectedOption 
          }
        ]);

      if (voteErr) throw voteErr;

      setSelectedOption(null);
    
      await fetchBallotsWithStats();
    } catch (err: any) {
      alert(err.message || 'Failed to register your vote. Please try again.');
    } finally {
      setVotingProgress(null);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      
    
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Voting & Polling</h1>
          <p className="text-slate-500 mt-1 text-sm">
            {loading ? 'Syncing active statuses...' : `${ballots.filter(b => b.status === 'active').length} active · 11 Total Board Members`}
          </p>
        </div>
      </div>

      {error && <div className="p-4 mb-4 text-sm text-red-800 rounded-lg bg-red-50">{error}</div>}

      
      {loading ? (
        <div className="text-center py-12 text-slate-400 text-sm">Loading active ballot registers...</div>
      ) : (
        <div className="grid gap-4">
          {ballots.map((ballot) => {
            const isExpanded = selectedBallotId === ballot.id;
            const isActive = ballot.status === 'active';

            return (
              <div 
                key={ballot.id} 
                className={`bg-white border rounded-2xl transition-all duration-200 overflow-hidden ${
                  isExpanded ? 'border-sky-200 ring-4 ring-sky-50' : 'border-slate-100 hover:border-slate-200 shadow-sm'
                }`}
              >
              
                <div 
                  className="p-5 cursor-pointer flex items-start justify-between gap-4"
                  onClick={() => {
                    setSelectedBallotId(isExpanded ? null : ballot.id);
                    setSelectedOption(null); 
                  }}
                >
                  <div className="flex gap-4">
                    <div className={`p-3 rounded-xl ${isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'}`}>
                      <BarChart3 size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{ballot.title}</h3>
                      {ballot.description && <p className="text-sm text-slate-500 mt-1">{ballot.description}</p>}
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end gap-2">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full ${
                      isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {ballot.status}
                    </span>
                    <ChevronRight size={18} className={`text-slate-300 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                  </div>
                </div>

              
                {isExpanded && (
                  <div className="px-5 pb-6 pt-2 border-t border-slate-50 space-y-6">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
                      <span>{isActive ? 'Live Interaction & Standings' : 'Final Results'}</span>
                      <div className="flex items-center gap-1.5">
                        <Users size={14} />
                        <span>
                          {ballot.currentVotes} / {ballot.totalMembers} Members Voted
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {ballot.results.map((choice) => (
                        <div key={choice.name} className="space-y-2 p-3 rounded-xl border border-slate-100 bg-slate-50/30">
                          <div className="flex justify-between items-center text-sm">
                            <div className="flex items-center gap-3">
                              
                              
                              {isActive && (
                                <input
                                  type="radio"
                                  name={`ballot-${ballot.id}`}
                                  id={`opt-${choice.name}`}
                                  checked={selectedOption === choice.name}
                                  onChange={() => setSelectedOption(choice.name)}
                                  className="h-4 w-4 text-sky-500 border-slate-300 focus:ring-sky-400 cursor-pointer"
                                />
                              )}

                              <label htmlFor={`opt-${choice.name}`} className="font-bold text-slate-800 cursor-pointer">
                                {choice.name}
                              </label>

                              {!isActive && choice.isWinner && (
                                <span className="flex items-center gap-1 bg-amber-100 text-amber-700 text-[10px] px-2 py-0.5 rounded-full font-bold">
                                  <Trophy size={10} /> WINNER
                                </span>
                              )}
                            </div>
                            <span className="font-medium text-xs text-slate-500">
                              {choice.votes} votes ({choice.percent}%)
                            </span>
                          </div>

                        
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div 
                              className={`h-full transition-all duration-1000 ${
                                !isActive && choice.isWinner ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${choice.percent}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                  
                    {isActive && (
                      <div className="pt-4 border-t border-slate-50 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleCastVote(ballot.id)}
                          disabled={!selectedOption || votingProgress === ballot.id}
                          className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-100 disabled:text-slate-400 text-white px-5 py-2 rounded-xl text-sm font-bold transition-all disabled:cursor-not-allowed shadow-sm"
                        >
                          <CheckCircle2 size={16} />
                          {votingProgress === ballot.id ? 'Submitting...' : 'Submit Choice'}
                        </button>
                      </div>
                    )}

                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}