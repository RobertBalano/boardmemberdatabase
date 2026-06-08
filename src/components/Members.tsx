import { useState, useRef, useEffect } from 'react';
import { Mail, Phone, Camera, Edit2, Check } from 'lucide-react';
import { supabase } from '../supabaseClient'; 

export default function MembersSecretaryView() {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>(null);

  const editFileInputRef = useRef<HTMLInputElement>(null);

  
  const fetchMembers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('board_members')
      .select(`
        id, name, role, designation, email, phone, avatar, is_active,
        representative:board_members!representative_for_id(
          id, name, role, designation, email, phone, avatar, is_active
        )
      `)
      .is('representative_for_id', null) 
      .order('created_at', { ascending: true });

    if (!error && data) {
      setMembers(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const startEditing = (member: any) => {
    setEditingId(member.id);
    setEditForm({ ...member });
  };

  const handleSaveEdit = async (id: string) => {
    const { error } = await supabase
      .from('board_members')
      .update({
        name: editForm.name,
        role: editForm.role,
        designation: editForm.designation,
        email: editForm.email,
        phone: editForm.phone,
        avatar: editForm.avatar
      })
      .eq('id', id);

    if (!error) {
      setEditingId(null);
      fetchMembers();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditForm({ ...editForm, avatar: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const MemberCard = ({ member, isRep = false }: { member: any; isRep?: boolean }) => {
    const isEditing = editingId === member.id;

    const getRoleStyles = (role: string) => {
      if (isRep) return 'bg-amber-100 text-amber-600';
      switch (role) {
        case 'Chair': return 'bg-sky-100 text-sky-600';
        case 'Vice Chair': return 'bg-emerald-100 text-emerald-600';
        case 'Secretary': return 'bg-purple-100 text-purple-600';
        default: return 'bg-slate-100 text-slate-600';
      }
    };

    return (
      <div className={`bg-white p-6 rounded-[2rem] border transition-all duration-300 ${!member.is_active ? 'opacity-40 grayscale' : ''} ${isRep ? 'border-amber-100 ml-12 mt-[-1rem] relative z-0 border-t-0 rounded-t-none bg-amber-50/20' : 'border-slate-100 shadow-sm z-10 relative'}`}>
        
      
        <div className="flex justify-between items-center mb-2">
          <div>
            {isEditing ? (
              <button onClick={() => handleSaveEdit(member.id)} className="text-emerald-600 hover:text-emerald-700 flex items-center gap-1 text-xs font-bold bg-emerald-50 px-3 py-1 rounded-full">
                <Check size={12} /> Save
              </button>
            ) : (
              <button onClick={() => startEditing(member)} className="text-slate-400 hover:text-slate-600 flex items-center gap-1 text-xs font-medium">
                <Edit2 size={12} /> Edit Info
              </button>
            )}
          </div>
          
          <div className="scale-75 origin-right flex items-center">
            <span className={`text-[10px] font-bold uppercase tracking-tighter ${member.is_active ? 'text-emerald-500' : 'text-slate-400'}`}>
              {member.is_active ? '• Active' : '• Inactive'}
            </span>
          </div>
        </div>

        
        <div className="flex items-center gap-5 mb-4 relative">
          <div className="relative flex-shrink-0">
            <div 
              onClick={() => isEditing && editFileInputRef.current?.click()}
              className={`${isRep ? 'w-14 h-14' : 'w-20 h-20'} rounded-full overflow-hidden bg-slate-100 border-2 border-white shadow-sm ${isEditing ? 'cursor-pointer ring-2 ring-sky-400' : ''}`}
            >
              {isEditing ? (
                editForm?.avatar ? (
                  <img src={editForm.avatar} className="w-full h-full object-cover" alt="Preview" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-50"><Camera size={16} /></div>
                )
              ) : member.avatar ? (
                <img src={member.avatar} className="w-full h-full object-cover" alt={member.name} />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300 font-bold text-xl">{member.name.charAt(0)}</div>
              )}
            </div>
            {isEditing && <input type="file" ref={editFileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />}
            <div className={`absolute bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white shadow-sm transition-colors duration-300 ${member.is_active ? 'bg-emerald-500' : 'bg-slate-400'}`}></div>
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            {isEditing ? (
              <input className="w-full border rounded px-2 py-1 text-sm font-bold bg-slate-50 outline-none" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} />
            ) : (
              <h3 className={`${isRep ? 'text-base' : 'text-lg'} font-bold text-[#1e293b] leading-tight mb-1`}>{member.name}</h3>
            )}

            {isEditing ? (
              <select className="border text-xs rounded px-1.5 py-0.5 bg-slate-50" value={editForm.role} onChange={e => setEditForm({...editForm, role: e.target.value})}>
                <option value="Chair">Chair</option>
                <option value="Vice Chair">Vice Chair</option>
                <option value="Secretary">Secretary</option>
                <option value="Member">Member</option>
                <option value="Representative">Representative</option>
              </select>
            ) : (
              <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider ${getRoleStyles(member.role)}`}>
                {isRep ? 'Representative' : member.role}
              </span>
            )}
          </div>
        </div>

        {!isRep && (
          <div className="mb-4">
            {isEditing ? (
              <textarea rows={2} className="w-full border rounded px-2 py-1 text-xs bg-slate-50 outline-none resize-none" value={editForm.designation} onChange={e => setEditForm({...editForm, designation: e.target.value})} />
            ) : (
              <p className="text-xs text-slate-400 font-medium italic leading-relaxed">{member.designation}</p>
            )}
          </div>
        )}

        
        <div className="space-y-2 pt-4 border-t border-slate-50">
          <div className="flex items-center gap-3 text-slate-500 text-sm">
            <Mail size={14} className="text-slate-300" /> 
            {isEditing ? (
              <input className="flex-1 border rounded px-2 py-0.5 text-xs bg-slate-50 outline-none" value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} />
            ) : (
              <span className="truncate">{member.email}</span>
            )}
          </div>
          <div className="flex items-center gap-3 text-slate-500 text-sm">
            <Phone size={14} className="text-slate-300" /> 
            {isEditing ? (
              <input className="flex-1 border rounded px-2 py-0.5 text-xs bg-slate-50 outline-none" value={editForm.phone} onChange={e => setEditForm({...editForm, phone: e.target.value})} />
            ) : (
              <span>{member.phone}</span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 p-8 bg-[#f8fafc] min-h-screen">
      <div className="flex justify-between items-center mb-10 max-w-6xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold text-[#1e293b]">Governing Board</h1>
          <p className="text-slate-400 text-sm">Management of University Board Members</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-400 font-medium">Loading Board Configurations...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-12 max-w-6xl mx-auto">
          {members.map((m) => (
            <div key={m.id} className="flex flex-col">
              <MemberCard member={m} />
              {m.representative && m.representative.map((rep: any) => (
                <div key={rep.id} className="relative">
                  <div className="absolute left-10 top-0 w-0.5 h-4 bg-amber-200"></div>
                  <MemberCard member={rep} isRep />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}