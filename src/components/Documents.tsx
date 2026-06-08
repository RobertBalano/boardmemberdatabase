import { useState, useEffect } from 'react';
import { Search, Lock, Eye } from 'lucide-react';
import { supabase } from '../supabaseClient'; 

interface Document {
  id: string;
  title: string;
  file_name: string;
  storage_path: string;
  type: 'policy' | 'moa' | 'memo' | 'contract' | 'other';
  category: string;
  restriction: 'confidential' | 'controlled';
  size_bytes: number;
  uploaded_date: string;
}

export default function Documents() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const types = ['all', 'policy', 'moa', 'memo', 'contract', 'other'];
  const coreCategories = ['Administrative', 'Academic', 'Finance', 'Legal', 'HR', 'Compliance'];

  const existingCategories = Array.from(
    new Set(
      documents.map(d => d.category.charAt(0).toUpperCase() + d.category.slice(1).toLowerCase())
    )
  ).filter(cat => cat !== 'Governance');

  const categories = Array.from(new Set([...coreCategories, ...existingCategories]));

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: supabaseError } = await supabase
        .from('documents')
        .select('*')
        .order('uploaded_date', { ascending: false });

      if (supabaseError) throw supabaseError;
      setDocuments(data || []);
    } catch (err: any) {
      setError(err.message || 'An error occurred while fetching items.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDocument = async (storagePath: string) => {
    try {
      const { data, error } = await supabase.storage
        .from('boardsec-documents')
        .createSignedUrl(storagePath, 60);

      if (error) throw error;
      if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank');
      }
    } catch (err: any) {
      alert(err.message || 'Error generating secure view link.');
    }
  };

  const filtered = documents.filter(d => {
    const matchesSearch = d.title.toLowerCase().includes(search.toLowerCase()) || d.file_name.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' || d.type === filterType.toLowerCase();
    const matchesCategory = filterCategory === 'all' || d.category.toLowerCase() === filterCategory.toLowerCase();
    const isNotGovernance = d.category.toLowerCase() !== 'governance'; 
    
    return matchesSearch && matchesType && matchesCategory && isNotGovernance;
  });

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatSize(bytes: number) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Documents & Records</h1>
          <p className="text-slate-500 mt-1 text-sm">
            {loading ? 'Synchronizing with database live node...' : `${filtered.length} active documents synced`}
          </p>
        </div>
      </div>

      <div className="space-y-4 mb-6">
        <div className="relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search documents..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition bg-white"
          />
        </div>

        <div className="flex flex-col gap-3">
        
          <div className="flex gap-3 flex-wrap items-center">
            <span className="text-xs font-medium text-slate-500 w-16">Type:</span>
            {types.map(t => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filterType === t 
                    ? 'bg-emerald-600 text-white' 
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-800 hover:text-slate-900'
                }`}
              >
                {t === 'moa' ? 'MOA' : t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          
          <div className="flex gap-3 flex-wrap items-center">
            <span className="text-xs font-medium text-slate-500 w-16">Category:</span>
            <button
              onClick={() => setFilterCategory('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterCategory === 'all' 
                  ? 'bg-amber-500 text-slate-900 font-semibold' 
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-800 hover:text-slate-900'
              }`}
            >
              All
            </button>
            {categories.map(c => (
              <button
                key={c}
                onClick={() => setFilterCategory(c)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filterCategory === c 
                    ? 'bg-amber-500 text-slate-900 font-semibold' 
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-800 hover:text-slate-900'
                }`}
              >
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <div className="p-4 mb-4 text-sm text-red-800 rounded-lg bg-red-50">{error}</div>}

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-sm">Querying document records data stream...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map(doc => (
            <div
              key={doc.id}
              className="bg-white border border-slate-100 rounded-xl p-5 hover:border-sky-200 hover:shadow-md transition-all group relative"
            >
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-slate-900 text-sm truncate">{doc.title}</h3>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{doc.file_name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleViewDocument(doc.storage_path)}
                        className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"
                        title="View Document"
                      >
                        <Eye size={16} />
                      </button>
                      <span className={`text-[10px] capitalize tracking-wider font-bold px-1.5 py-0.5 rounded border flex items-center gap-1 ${
                        doc.restriction === 'confidential'
                          ? 'bg-rose-50 text-rose-700 border-rose-100' 
                          : 'bg-blue-50 text-blue-700 border-blue-100'
                      }`}>
                        {doc.restriction === 'confidential' && <Lock size={10} />}
                        {doc.restriction}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-2.5 text-xs text-slate-500">
                    <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-100 rounded font-medium capitalize">{doc.category}</span>
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded font-medium capitalize">
                      {doc.type === 'moa' ? 'MOA' : doc.type}
                    </span>
                    <span>{formatSize(doc.size_bytes)}</span>
                    <span>Uploaded {formatDate(doc.uploaded_date)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}