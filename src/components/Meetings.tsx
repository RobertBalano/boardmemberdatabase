import { useState, useEffect } from 'react';
import { 
  Calendar, MapPin, Users, ChevronRight, Clock, X, Eye, FileText
} from 'lucide-react';
import { supabase } from '../supabaseClient'; 

type FrontendStatus = 'Scheduled' | 'In-Progress' | 'Completed' | 'Cancelled';

interface Meeting {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  status: FrontendStatus;
  attendee_count?: number; 
  estimated_duration_min?: number;
  agenda_name?: string;
}

const FROM_DB_STATUS: Record<string, FrontendStatus> = {
  'scheduled': 'Scheduled',
  'in_progress': 'In-Progress',
  'completed': 'Completed',
  'cancelled': 'Cancelled'
};

export default function BoardMeetingsView() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selected, setSelected] = useState<Meeting | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    async function getMeetings() {
      setLoading(true);
      try {
        let query = supabase
          .from('meetings')
          .select('id, title, scheduled_date, scheduled_time, location, status, attendee_count, estimated_duration_min, agenda_name')
          .order('scheduled_date', { ascending: false });

        if (filterStatus !== 'all') {
          const dbFilterValue = filterStatus === 'in-progress' ? 'in_progress' : filterStatus;
          query = query.eq('status', dbFilterValue);
        }

        const { data, error } = await query;
        if (error) throw error;

        if (data) {
          const mappedMeetings: Meeting[] = data.map((m: any) => ({
            id: m.id,
            title: m.title,
            date: m.scheduled_date,
            time: m.scheduled_time,
            location: m.location,
            status: FROM_DB_STATUS[m.status] ?? 'Scheduled', 
            attendee_count: m.attendee_count,
            estimated_duration_min: m.estimated_duration_min,
            agenda_name: m.agenda_name || ''
          }));
          setMeetings(mappedMeetings);

          if (selected) {
            const currentSelected = mappedMeetings.find(item => item.id === selected.id);
            if (currentSelected) setSelected(currentSelected);
          }
        }
      } catch (err) {
        console.error('Error fetching meetings from Supabase:', err);
      } finally {
        setLoading(false);
      }
    }

    getMeetings();
  }, [filterStatus]);

  function formatDate(d: string) {
    return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }

  function statusBadge(status: string) {
    const map: Record<string, string> = {
      'Scheduled': 'bg-sky-50 text-sky-600 border-sky-100',
      'Completed': 'bg-emerald-50 text-emerald-600 border-emerald-100',
      'In-Progress': 'bg-amber-50 text-amber-600 border-amber-100',
      'Cancelled': 'bg-rose-50 text-rose-500 border-rose-100',
    };
    return map[status] ?? 'bg-slate-100 text-slate-500';
  }
  
  function handleViewDocument(filePath: string) {
    if (!filePath) return;

    const { data } = supabase.storage
      .from('meeting-agendas')
      .getPublicUrl(filePath);

    if (data?.publicUrl) {
      window.open(data.publicUrl, '_blank');
    } else {
      alert('Unable to open document.');
    }
  }

  return (
    <div className="p-8">
      
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Board Meetings</h1>
        <p className="text-slate-500 mt-1 text-sm">{meetings.length} total meetings available</p>
      </div>

  
      <div className="flex gap-2 mb-6">
        {['all', 'scheduled', 'in-progress', 'completed', 'cancelled'].map(f => (
          <button
            key={f}
            onClick={() => setFilterStatus(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filterStatus === f ? 'bg-slate-900 text-white' : 'bg-white text-slate-500 border border-slate-200 hover:border-slate-300'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

    
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-8 text-sm text-slate-400 italic">Loading meetings...</div>
        ) : meetings.length === 0 ? (
          <div className="text-center py-8 text-sm text-slate-400 italic">No meetings found.</div>
        ) : (
          meetings.map(meeting => (
            <div
              key={meeting.id}
              onClick={() => setSelected(meeting)}
              className="bg-white border border-slate-100 rounded-xl p-5 cursor-pointer hover:border-sky-200 hover:shadow-md transition-all duration-200 group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-slate-900 text-sm">{meeting.title}</h3>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${statusBadge(meeting.status)}`}>
                      {meeting.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <Calendar size={12} className="text-slate-400" />
                      {formatDate(meeting.date)} at {meeting.time}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin size={12} className="text-slate-400" />
                      {meeting.location}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Users size={12} className="text-slate-400" />
                      {meeting.attendee_count ?? 0} attendees
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock size={12} className="text-slate-400" />
                      {meeting.estimated_duration_min ?? 0} min estimated
                    </span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:text-sky-400 transition-colors mt-0.5 flex-shrink-0" />
              </div>
            </div>
          ))
        )}
      </div>

    
      {selected && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-start justify-end p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[calc(100vh-2rem)] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
              <div>
                <h2 className="font-bold text-slate-900">{selected.title}</h2>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${statusBadge(selected.status)}`}>
                  {selected.status}
                </span>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-600 transition-colors p-1">
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 space-y-4 text-xs text-slate-600">
              <p><strong>Location:</strong> {selected.location}</p>
              <p><strong>Time:</strong> {formatDate(selected.date)} @ {selected.time}</p>
              <p><strong>Duration:</strong> {selected.estimated_duration_min ?? 0} minutes</p>
              <p><strong>Total Attendees:</strong> {selected.attendee_count ?? 0}</p>
               
              <div className="border-t border-slate-100 pt-4">
                <strong className="block text-slate-700 mb-2">Agenda Documentation:</strong>
                {selected.agenda_name ? (
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium">
                    <span className="flex items-center gap-2 max-w-[80%] truncate">
                      <FileText size={14} className="text-slate-400 flex-shrink-0" />
                      <span className="truncate">{selected.agenda_name.split('-').slice(1).join('-') || selected.agenda_name}</span>
                    </span>
                    <button 
                      onClick={() => handleViewDocument(selected.agenda_name || '')}
                      className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-white rounded border border-slate-200 transition-all flex items-center gap-1 font-medium bg-white px-3" 
                      title="View Document"
                    >
                      <Eye size={14} />
                      <span>View</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-slate-400 italic">No agenda uploaded or attached.</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}