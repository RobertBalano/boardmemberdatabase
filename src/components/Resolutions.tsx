import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient'; 
import { Resolution } from '../types';         

export default function Resolutions() {
  const [approvedResolutions, setApprovedResolutions] = useState<Resolution[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  async function fetchApprovedResolutions() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('resolutions')
        .select('id, number, title, description')
        .eq('status', 'approved')
        .order('created_at', { ascending: false }); 

      if (error) throw error;
      setApprovedResolutions((data as Resolution[]) || []);
    } catch (error: any) {
      console.error('Error fetching resolutions:', error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchApprovedResolutions();
  }, []);

  return (
    <div className="p-8 relative">
      
    
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Approved Resolutions</h1>
          <p className="text-slate-500 mt-1 text-sm">Official board governance decisions</p>
        </div>
      </div>

      
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12">
            <p className="text-slate-500 text-sm animate-pulse">Loading approved resolutions...</p>
          </div>
        ) : (
          <>
            {approvedResolutions.map((res) => (
              <div key={res.id} className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold text-slate-900 text-sm">
                      {res.number} - {res.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">{res.description}</p>
                  </div>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 bg-emerald-50 text-emerald-600">
                    Approved
                  </span>
                </div>
              </div>
            ))}
            
            {approvedResolutions.length === 0 && (
              <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <p className="text-slate-500 text-sm">No approved resolutions found.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}