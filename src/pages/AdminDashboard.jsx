import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabase';

const STAT_CARD_CLASS = "bg-[#0A0A0A] border border-white/5 p-6 rounded-[2rem] flex flex-col gap-1 transition-all hover:border-white/10 group";

// Updated Confirmation Modal Component to match Screenshot
const ConfirmModal = ({ isOpen, title, message, onConfirm, onCancel, type = 'danger' }) => {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-300">
      <div className="bg-[#161616] border border-white/5 rounded-[2rem] p-8 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200">
        <h3 className="text-xl font-bold text-white mb-4">{title}</h3>
        <p className="text-[#888888] text-sm mb-8 leading-relaxed">
          {message}
        </p>
        
        <div className="grid grid-cols-2 gap-3">
          <button 
            onClick={onCancel}
            className="py-3.5 rounded-2xl border border-white/10 text-white font-bold transition-all hover:bg-white/5 text-sm"
          >
            Cancel
          </button>
          <button 
            onClick={onConfirm}
            className={`py-3.5 rounded-2xl font-bold transition-all text-sm ${type === 'danger' ? 'bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20' : 'bg-white text-black hover:bg-gray-200'}`}
          >
            {type === 'danger' ? title.split(' ')[0] : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default function AdminDashboard() {
  const { profile, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('analytics');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Data States
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState(null);
  const [userFilter, setUserFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Detail View State
  const [selectedUser, setSelectedUser] = useState(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [viewerImage, setViewerImage] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Confirmation Modal State
  const [confirmConfig, setConfirmConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'danger',
    onConfirm: () => {}
  });
  
  const isAdmin = profile?.is_admin === true;

  useEffect(() => {
    if (!isAuthLoading && (!isAuthenticated || !isAdmin)) {
      navigate('/');
    }
  }, [isAuthLoading, isAuthenticated, isAdmin, navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchTabData();

      // Realtime subscription for live updates
      const profileChannel = supabase
        .channel('admin-profile-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'user_profiles' }, () => {
          console.log('[Admin] Profile change detected, refreshing...');
          fetchTabData();
        })
        .subscribe();

      const paymentChannel = supabase
        .channel('admin-payment-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, () => {
          console.log('[Admin] Payment change detected, refreshing...');
          fetchTabData();
        })
        .subscribe();

      // Backup polling (every 60s)
      const interval = setInterval(fetchTabData, 60000);

      return () => {
        supabase.removeChannel(profileChannel);
        supabase.removeChannel(paymentChannel);
        clearInterval(interval);
      };
    }
  }, [isAdmin, activeTab, userFilter, paymentFilter]);

  const fetchTabData = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      
      let url = '';
      if (activeTab === 'analytics') url = '/api/admin/analytics';
      if (activeTab === 'users') url = `/api/admin/users?role=${userFilter}&search=${searchQuery}`;
      if (activeTab === 'payments') url = `/api/admin/payments?status=${paymentFilter}`;
      if (activeTab === 'subscriptions') url = `/api/admin/users?role=pro`;

      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      
      if (activeTab === 'analytics') setStats(data.stats);
      if (activeTab === 'users' || activeTab === 'subscriptions') setUsers(data.users || []);
      if (activeTab === 'payments') setPayments(data.payments || []);
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const showConfirm = (config) => {
    setConfirmConfig({
      ...config,
      isOpen: true
    });
  };

  const closeConfirm = () => {
    setConfirmConfig(prev => ({ ...prev, isOpen: false }));
  };

  const handleUserAction = async (userId, action, payload = {}) => {
    closeConfirm();
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      let method = 'PATCH';
      let body = { ...payload };
      let url = `/api/admin/users?id=${userId}`;

      if (action === 'delete') {
        method = 'DELETE';
      }

      // If upgrading to pro manually, set expiry
      if (action === 'role' && payload.role === 'pro') {
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + 30);
        body.subscription_expiry = expiryDate.toISOString();
        body.subscription_status = 'active';
        body.daily_count = 0;
        body.monthly_count = 0;
        body.youtube_daily_count = 0;
        body.youtube_monthly_count = 0;
      }

      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: method !== 'DELETE' ? JSON.stringify(body) : undefined
      });

      if (res.ok) {
        const analyticsRes = await fetch('/api/admin/analytics', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const analyticsData = await analyticsRes.json();
        setStats(analyticsData.stats);
        
        fetchTabData();
        if (selectedUser?.id === userId) fetchUserDetails(userId);
      }
    } catch (err) {
      alert("Action failed: " + err.message);
    }
  };

  const handlePaymentStatus = async (paymentId, status) => {
    closeConfirm();
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      const res = await fetch(`/api/admin/payments?id=${paymentId}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ status })
      });

      if (res.ok) {
        const analyticsRes = await fetch('/api/admin/analytics', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const analyticsData = await analyticsRes.json();
        setStats(analyticsData.stats);

        fetchTabData();
      }
    } catch (err) {
      alert("Action failed: " + err.message);
    }
  };

  const handleDeletePayment = async (paymentId) => {
    closeConfirm();
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      
      const res = await fetch(`/api/admin/payments?id=${paymentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        fetchTabData();
      }
    } catch (err) {
      alert("Delete failed: " + err.message);
    }
  };

  const fetchUserDetails = async (userId) => {
    setIsDetailLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(`/api/admin/users?id=${userId}`, {
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });
      const data = await response.json();
      setSelectedUser(data);
    } catch (err) {
      alert("Failed to load user details");
    } finally {
      setIsDetailLoading(false);
    }
  };

  if (isAuthLoading || !isAdmin) return (
    <div className="min-h-screen bg-[#030303] text-white flex flex-col justify-center items-center gap-4 font-sans">
      <iconify-icon icon="solar:shield-warning-bold-duotone" width="48" className="text-white animate-pulse"></iconify-icon>
      <p className="text-gray-400 font-medium">Verifying Admin Access...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans flex overflow-hidden">
      
      {/* Confirmation Modal */}
      <ConfirmModal 
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        type={confirmConfig.type}
        onConfirm={confirmConfig.onConfirm}
        onCancel={closeConfirm}
      />

      {/* Sidebar - Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}

      {/* Sidebar */}
      <div className={`fixed lg:static inset-y-0 left-0 w-72 border-r border-white/5 bg-[#080808] flex-col z-[101] transition-transform duration-300 lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} flex`}>
        <div className="p-10">
          <div className="flex items-center gap-3 mb-12">
            <img src="/logo.png" alt="Penvox Logo" className="w-10 h-10 rounded-2xl object-contain" />
            <span className="font-bold text-xl tracking-tight">Penvox Admin</span>
          </div>

          <nav className="flex flex-col gap-3">
            {[
              { id: 'analytics', icon: 'solar:chart-2-linear', label: 'Dashboard' },
              { id: 'users', icon: 'solar:users-group-two-rounded-linear', label: 'User Hub' },
              { id: 'payments', icon: 'solar:card-2-linear', label: 'Payments' },
              { id: 'subscriptions', icon: 'solar:medal-star-linear', label: 'Active Plans' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setSelectedUser(null); setIsSidebarOpen(false); }}
                className={`flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 group ${activeTab === tab.id ? 'bg-white text-black shadow-xl shadow-white/5 scale-[1.02]' : 'text-gray-500 hover:text-white hover:bg-white/[0.03]'}`}
              >
                <iconify-icon icon={tab.icon} width="22" className={activeTab === tab.id ? 'text-black' : 'group-hover:scale-110 transition-transform'}></iconify-icon>
                <span className="font-bold text-sm tracking-wide">{tab.label}</span>
                {tab.id === 'payments' && stats?.pendingPayments > 0 && (
                  <span className="ml-auto w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto p-10 border-t border-white/5">
          <button onClick={() => navigate('/app')} className="flex items-center gap-3 text-xs font-bold text-gray-500 hover:text-white transition-all group uppercase tracking-widest">
            <iconify-icon icon="solar:alt-arrow-left-linear" className="group-hover:-translate-x-2 transition-transform" width="18"></iconify-icon>
            Exit Terminal
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#050505]">
        <header className="h-24 border-b border-white/5 flex items-center justify-between px-10 bg-[#050505]/80 backdrop-blur-xl sticky top-0 z-10">
          <div className="flex items-center gap-6">
             <button 
               onClick={() => setIsSidebarOpen(true)}
               className="lg:hidden p-3 bg-white/5 rounded-xl text-gray-400 hover:text-white transition-colors"
             >
               <iconify-icon icon="solar:hamburger-menu-linear" width="24"></iconify-icon>
             </button>
             <h2 className="text-2xl font-bold tracking-tight capitalize">{activeTab.replace(/([A-Z])/g, ' $1').trim()}</h2>
          </div>
          
          {activeTab === 'users' && (
            <div className="flex items-center gap-4">
              <div className="relative hidden md:block">
                <iconify-icon icon="solar:magnifer-linear" className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" width="18"></iconify-icon>
                <input 
                  type="text" 
                  placeholder="Filter by email..." 
                  className="bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-6 text-xs w-64 lg:w-80 focus:border-white/30 focus:bg-white/[0.08] outline-none transition-all placeholder:text-gray-600"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchTabData()}
                />
              </div>
              <div className="flex bg-[#0A0A0A] p-1.5 rounded-2xl border border-white/5">
                {['all', 'free', 'pro'].map(f => (
                  <button 
                    key={f}
                    onClick={() => setUserFilter(f)}
                    className={`px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${userFilter === f ? 'bg-white text-black shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="flex bg-[#0A0A0A] p-1.5 rounded-2xl border border-white/5">
              {['pending', 'approved', 'rejected', 'all'].map(f => (
                <button 
                  key={f}
                  onClick={() => setPaymentFilter(f)}
                  className={`px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${paymentFilter === f ? 'bg-white text-black shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  {f}
                </button>
              ))}
            </div>
          )}
        </header>

        <main className="p-10 overflow-y-auto">
          {loading ? (
             <div className="flex flex-col items-center justify-center py-32 gap-6 animate-in fade-in zoom-in duration-500">
                <iconify-icon icon="solar:spinner-linear" width="40" className="animate-spin text-white"></iconify-icon>
                <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">Synchronizing Database...</p>
             </div>
          ) : error ? (
            <div className="bg-red-500/5 border border-red-500/20 p-8 rounded-[2rem] text-red-400 text-sm flex items-center gap-4 animate-in slide-in-from-top duration-500">
              <iconify-icon icon="solar:danger-circle-bold" width="24"></iconify-icon>
              <p className="font-medium">System Alert: {error}</p>
            </div>
          ) : (
            <div className="animate-in fade-in duration-700">
              {activeTab === 'analytics' && stats && (
                <div className="flex flex-col gap-10">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className={STAT_CARD_CLASS}>
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 rounded-[1.25rem] bg-white/5 flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                          <iconify-icon icon="solar:users-group-two-rounded-bold-duotone" width="24"></iconify-icon>
                        </div>
                        <span className="text-[10px] px-2.5 py-1 rounded-lg bg-green-500/10 text-green-500 font-bold">+12%</span>
                      </div>
                      <span className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">Total Population</span>
                      <span className="text-4xl font-bold text-white tracking-tighter mt-1">{stats.totalUsers}</span>
                    </div>

                    <div className={STAT_CARD_CLASS}>
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 rounded-[1.25rem] bg-white/5 flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                          <iconify-icon icon="solar:medal-star-bold-duotone" width="24"></iconify-icon>
                        </div>
                        <span className="text-[10px] px-2.5 py-1 rounded-lg bg-white/10 text-white font-bold">Pro</span>
                      </div>
                      <span className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">Active Members</span>
                      <span className="text-4xl font-bold text-white tracking-tighter mt-1">{stats.proUsers}</span>
                    </div>

                    <div className={STAT_CARD_CLASS}>
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 rounded-[1.25rem] bg-white/5 flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                          <iconify-icon icon="solar:pen-bold-duotone" width="24"></iconify-icon>
                        </div>
                      </div>
                      <span className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">Total Operations</span>
                      <span className="text-4xl font-bold text-white tracking-tighter mt-1">{stats.totalPosts}</span>
                    </div>

                    <div className={STAT_CARD_CLASS}>
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 rounded-[1.25rem] bg-white/5 flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                          <iconify-icon icon="solar:videocamera-record-bold-duotone" width="24"></iconify-icon>
                        </div>
                        <span className={`text-[10px] px-2.5 py-1 rounded-lg font-bold uppercase tracking-widest ${stats?.globalYoutubeUsage >= 90 ? 'bg-red-500/10 text-red-400' : 'bg-green-500/10 text-green-400'}`}>
                          {stats?.globalYoutubeUsage >= 90 ? 'Critical' : 'Healthy'}
                        </span>
                      </div>
                      <span className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">YouTube Load</span>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-4xl font-bold text-white tracking-tighter">{stats?.globalYoutubeUsage || 0}</span>
                        <span className="text-gray-600 text-sm">/ 100</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-[#080808] border border-white/5 rounded-[3rem] p-16 flex flex-col items-center justify-center text-center gap-6 group hover:border-white/10 transition-all">
                     <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <iconify-icon icon="solar:graph-up-linear" width="40" className="text-gray-700"></iconify-icon>
                     </div>
                     <div className="space-y-2">
                        <h3 className="text-xl font-bold text-white">Neural Insights Incoming</h3>
                        <p className="text-gray-600 text-sm max-w-sm mx-auto leading-relaxed">Advanced analytics and regional trend monitoring are currently being integrated into the terminal.</p>
                     </div>
                  </div>
                </div>
              )}

              {(activeTab === 'users' || activeTab === 'subscriptions') && (
                <div className="bg-[#080808] border border-white/5 rounded-[2.5rem] overflow-hidden shadow-2xl">
                  <table className="w-full text-left border-collapse min-w-[1000px]">
                    <thead className="bg-white/[0.02] text-gray-500 text-[10px] uppercase tracking-widest font-bold">
                      <tr>
                        <th className="p-8 font-bold">Identity</th>
                        <th className="p-8 font-bold text-center">Tier</th>
                        <th className="p-8 font-bold text-center">Daily</th>
                        <th className="p-8 font-bold text-center">Monthly</th>
                        <th className="p-8 font-bold text-center">YouTube</th>
                        <th className="p-8 font-bold">Registry</th>
                        {activeTab === 'subscriptions' && <th className="p-8 font-bold">Termination</th>}
                        <th className="p-8 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {users.map(u => (
                        <tr key={u.id} className="text-sm hover:bg-white/[0.01] transition-all group">
                          <td className="p-8 cursor-pointer" onClick={() => fetchUserDetails(u.id)}>
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white font-bold group-hover:bg-white group-hover:text-black transition-all">
                                {u.full_name?.[0] || (u.email ? u.email[0].toUpperCase() : '?')}
                              </div>
                              <div>
                                <div className="font-bold text-white group-hover:translate-x-1 transition-transform inline-block">
                                  {u.full_name || u.email || 'Anonymous'}
                                </div>
                                {u.full_name && u.email && (
                                  <div className="text-gray-600 text-[10px] mt-0.5">{u.email}</div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-8 text-center">
                            <span className={`px-3 py-1 rounded-lg text-[9px] font-bold uppercase tracking-widest ${u.email === 'hamzabukhari07@gmail.com' ? 'bg-white text-black' : u.role === 'pro' ? 'bg-white/10 text-white' : 'bg-transparent text-gray-600 border border-white/5'}`}>
                              {u.email === 'hamzabukhari07@gmail.com' ? 'ADMIN' : u.role}
                            </span>
                          </td>
                          <td className="p-8 text-center">
                            <div className="flex flex-col gap-1.5 items-center">
                               <div className="text-xs font-bold text-white">
                                 {u.email === 'hamzabukhari07@gmail.com' ? '∞' : `${u.daily_count || 0} / ${u.role === 'pro' ? '50' : '5'}`}
                               </div>
                               {u.email !== 'hamzabukhari07@gmail.com' && (
                                 <div className="w-16 h-1 bg-white/5 rounded-full overflow-hidden">
                                    <div className="h-full bg-white" style={{ width: `${Math.min(100, ((u.daily_count || 0) / (u.role === 'pro' ? 50 : 5)) * 100)}%` }}></div>
                                 </div>
                               )}
                            </div>
                          </td>
                          <td className="p-8 text-center">
                            <div className="flex flex-col gap-1 items-center">
                               <div className="text-xs font-bold text-white tracking-tighter">{u.monthly_count || 0}</div>
                            </div>
                          </td>
                          <td className="p-8 text-center">
                            <div className="flex flex-col gap-1 items-center">
                               <div className={`text-xs font-bold ${u.youtube_daily_count >= (u.role === 'pro' ? 2 : 0) ? 'text-orange-400' : 'text-white'}`}>
                                 {u.email === 'hamzabukhari07@gmail.com' ? '∞' : `${u.youtube_daily_count || 0} / ${u.role === 'pro' ? '2' : '0'}`}
                               </div>
                               {u.email !== 'hamzabukhari07@gmail.com' && (
                                 <div className="text-[8px] text-gray-600 uppercase font-medium">M: {u.youtube_monthly_count || 0}/10</div>
                               )}
                            </div>
                          </td>
                          <td className="p-8 text-[10px] text-gray-600 font-medium">
                             {new Date(u.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </td>
                          {activeTab === 'subscriptions' && (
                             <td className="p-8 text-[10px] font-bold tracking-widest uppercase">
                                {u.email === 'hamzabukhari07@gmail.com' ? (
                                  <span className="text-white">UNLIMITED</span>
                                ) : u.subscription_expiry ? (
                                  <span className={new Date(u.subscription_expiry) < new Date() ? 'text-red-500' : 'text-green-500'}>
                                     {new Date(u.subscription_expiry).toLocaleDateString()}
                                  </span>
                                ) : (
                                  <span className="text-gray-700 italic lowercase font-normal">no expiry</span>
                                )}
                             </td>
                          )}
                          <td className="p-8 text-right">
                            <div className="flex items-center justify-end gap-3">
                               <button 
                                  title={u.role === 'pro' ? 'Revoke Access' : 'Grant Pro'}
                                  onClick={() => showConfirm({
                                    title: u.role === 'pro' ? 'Revoke Pro Access?' : 'Grant Pro Access?',
                                    message: `Are you sure you want to change access for ${u.email}?`,
                                    type: 'info',
                                    onConfirm: () => handleUserAction(u.id, 'role', { role: u.role === 'pro' ? 'free' : 'pro' })
                                  })}
                                  className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white text-gray-500 hover:text-black transition-all flex items-center justify-center border border-white/5"
                                >
                                   <iconify-icon icon={u.role === 'pro' ? "solar:round-arrow-down-linear" : "solar:round-arrow-up-linear"} width="18"></iconify-icon>
                                </button>
                                <button 
                                  title="Reset Quotas"
                                  onClick={() => showConfirm({
                                    title: 'Reset User Quotas?',
                                    message: `This will zero out all current generation credits for ${u.email}.`,
                                    type: 'danger',
                                    onConfirm: () => handleUserAction(u.id, 'reset', { 
                                      daily_count: 0, 
                                      monthly_count: 0, 
                                      youtube_daily_count: 0, 
                                      youtube_monthly_count: 0 
                                    })
                                  })}
                                  className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white text-gray-500 hover:text-black transition-all flex items-center justify-center border border-white/5"
                                >
                                   <iconify-icon icon="solar:refresh-linear" width="18"></iconify-icon>
                                </button>
                                <button 
                                  title="Purge Identity"
                                  onClick={() => showConfirm({
                                    title: 'Purge User Account?',
                                    message: `This will permanently delete ${u.email} and all associated data. This action cannot be undone.`,
                                    type: 'danger',
                                    onConfirm: () => handleUserAction(u.id, 'delete')
                                  })}
                                  className="w-9 h-9 rounded-xl bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white transition-all flex items-center justify-center border border-red-500/10"
                                >
                                   <iconify-icon icon="solar:trash-bin-trash-linear" width="18"></iconify-icon>
                                </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'payments' && (
                <div className="bg-[#080808] border border-white/5 rounded-[2.5rem] overflow-hidden shadow-2xl">
                  <table className="w-full text-left min-w-[900px]">
                    <thead className="bg-white/[0.02] text-gray-500 text-[10px] uppercase tracking-widest font-bold">
                      <tr>
                        <th className="p-8 font-bold w-1/5">Operator</th>
                        <th className="p-8 font-bold w-1/5">Details</th>
                        <th className="p-8 font-bold text-center w-1/6">Amount</th>
                        <th className="p-8 font-bold text-center w-1/6">Source</th>
                        <th className="p-8 font-bold text-center w-1/6">Evidence</th>
                        <th className="p-8 font-bold text-center w-1/6">Status</th>
                        <th className="p-8 font-bold text-right w-1/6">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {payments.map(p => (
                        <tr key={p.id} className="text-sm hover:bg-white/[0.01] transition-all group">
                          <td className="p-8">
                            <div className="flex items-center gap-4">
                               <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white font-bold text-[10px]">
                                 {p.user_profiles?.full_name?.[0] || p.user_profiles?.email?.[0] || '?'}
                               </div>
                               <div>
                                 <div className="font-bold text-white group-hover:text-white/80 transition-colors">{p.user_profiles?.full_name || 'Anonymous'}</div>
                                 <div className="text-[9px] text-gray-600 uppercase font-bold tracking-tighter mt-0.5">{p.user_profiles?.email}</div>
                               </div>
                            </div>
                          </td>
                          <td className="p-8">
                            <div className="font-bold text-white text-xs">{p.sender_details}</div>
                            {p.reference && <div className="text-[9px] text-gray-600 font-mono mt-1">REF: {p.reference}</div>}
                          </td>
                          <td className="p-8 text-center font-mono font-bold text-white">
                             ₨{p.amount}
                          </td>
                          <td className="p-8 text-center">
                             <span className={`px-2.5 py-1 rounded-lg text-[9px] uppercase font-bold border ${p.method === 'nayapay' ? 'bg-white/10 border-white/10 text-white' : 'bg-transparent border-white/5 text-gray-600'}`}>
                               {p.method}
                             </span>
                          </td>
                          <td className="p-8 text-center">
                            <button 
                                onClick={() => setViewerImage(p.proof_image_url)}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-[10px] text-gray-400 hover:text-white hover:bg-white/[0.08] transition-all group mx-auto font-bold uppercase tracking-widest"
                            >
                               <iconify-icon icon="solar:gallery-linear" className="group-hover:scale-110 transition-transform"></iconify-icon>
                               <span>Preview</span>
                            </button>
                          </td>
                          <td className="p-8 text-center">
                            <span className={`px-3 py-1 rounded-lg text-[9px] font-bold uppercase tracking-widest ${p.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' : p.status === 'approved' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                               {p.status}
                            </span>
                          </td>
                          <td className="p-8 text-right">
                            <div className="flex items-center justify-end gap-3">
                              {p.status === 'pending' && (
                                <>
                                  <button 
                                    onClick={() => showConfirm({
                                      title: 'Authorize Payment?',
                                      message: `Upgrade ${p.user_profiles?.email} to Pro now?`,
                                      type: 'info',
                                      onConfirm: () => handlePaymentStatus(p.id, 'approved')
                                    })}
                                    className="w-9 h-9 rounded-xl bg-white text-black hover:bg-gray-200 transition-all flex items-center justify-center shadow-lg"
                                    title="Approve Payment"
                                  >
                                    <iconify-icon icon="solar:check-circle-linear" width="18"></iconify-icon>
                                  </button>
                                  <button 
                                    onClick={() => showConfirm({
                                      title: 'Decline Payment?',
                                      message: `Reject Rs ${p.amount} from ${p.user_profiles?.email}?`,
                                      type: 'danger',
                                      onConfirm: () => handlePaymentStatus(p.id, 'rejected')
                                    })}
                                    className="w-9 h-9 rounded-xl bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white transition-all flex items-center justify-center border border-red-500/10"
                                    title="Reject Payment"
                                  >
                                    <iconify-icon icon="solar:close-circle-linear" width="18"></iconify-icon>
                                  </button>
                                </>
                              )}
                              {p.status !== 'pending' && (
                                <button 
                                  onClick={() => showConfirm({
                                    title: 'Clear History?',
                                    message: 'Wipe this payment record from the archives?',
                                    type: 'danger',
                                    onConfirm: () => handleDeletePayment(p.id)
                                  })}
                                  className="w-9 h-9 rounded-xl bg-white/5 hover:bg-red-500 text-gray-600 hover:text-white transition-all flex items-center justify-center border border-white/5"
                                  title="Delete History"
                                >
                                  <iconify-icon icon="solar:trash-bin-trash-linear" width="18"></iconify-icon>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {payments.length === 0 && (
                        <tr><td colSpan="7" className="p-24 text-center text-gray-700 italic text-sm font-medium">System reports zero activity for this filter.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* User Detail Overlay/Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-end bg-black/80 backdrop-blur-md p-4">
           <div className="w-full max-w-xl h-full bg-[#0A0A0A] border-l border-white/5 shadow-2xl flex flex-col animate-slide-in-right rounded-l-[3rem] overflow-hidden">
              <div className="p-10 border-b border-white/5 flex items-center justify-between bg-white/[0.01]">
                 <h3 className="text-xl font-bold tracking-tight">Identity Profile</h3>
                 <button onClick={() => setSelectedUser(null)} className="p-3 bg-white/5 hover:bg-white hover:text-black rounded-2xl transition-all text-gray-500 shadow-xl">
                    <iconify-icon icon="solar:close-circle-linear" width="24"></iconify-icon>
                 </button>
              </div>
              
              {isDetailLoading ? (
                 <div className="flex-1 flex flex-col items-center justify-center gap-6">
                    <iconify-icon icon="solar:spinner-linear" width="48" className="animate-spin text-white"></iconify-icon>
                    <p className="text-gray-600 text-xs font-bold uppercase tracking-widest">Retrieving Neural Profile...</p>
                 </div>
              ) : (
                <div className="flex-1 overflow-y-auto p-12 flex flex-col gap-12 custom-scrollbar">
                   <div className="flex flex-col items-center text-center gap-4">
                      <div className="w-24 h-24 rounded-[2rem] bg-white text-black flex items-center justify-center text-4xl font-bold mb-4 shadow-2xl shadow-white/10 border-4 border-white/20">
                         {selectedUser?.user?.full_name?.[0] || (selectedUser?.user?.email ? selectedUser.user.email[0].toUpperCase() : 'U')}
                      </div>
                      <h4 className="text-3xl font-bold tracking-tighter">{selectedUser?.user?.full_name || selectedUser?.user?.email || 'Anonymous'}</h4>
                      {selectedUser?.user?.full_name && selectedUser?.user?.email && (
                        <p className="text-gray-500 text-sm font-medium">{selectedUser.user.email}</p>
                      )}
                      <span className={`px-5 py-2 rounded-2xl text-[10px] font-bold uppercase tracking-widest mt-4 ${selectedUser?.user?.role === 'pro' ? 'bg-white text-black shadow-xl' : 'bg-white/5 text-gray-500 border border-white/5'}`}>
                         {selectedUser?.user?.role || 'free'} Tier
                      </span>
                   </div>

                   <div className="grid grid-cols-1 gap-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/5 rounded-3xl p-6 border border-white/5 group hover:border-white/20 transition-all">
                          <p className="text-gray-500 text-[10px] uppercase font-bold tracking-widest mb-2 opacity-60">Posts Activity</p>
                          <div className="flex items-baseline gap-2">
                             <p className="text-2xl font-bold">{selectedUser?.user?.email === 'hamzabukhari07@gmail.com' ? '∞' : selectedUser?.user?.daily_count || 0}</p>
                             <p className="text-gray-600 text-xs">/ {selectedUser?.user?.monthly_count || 0}</p>
                          </div>
                        </div>
                        <div className="bg-white/5 rounded-3xl p-6 border border-white/5 group hover:border-white/20 transition-all">
                          <p className="text-gray-500 text-[10px] uppercase font-bold tracking-widest mb-2 opacity-60">YouTube Load</p>
                          <div className="flex items-baseline gap-2">
                             <p className="text-2xl font-bold text-white">{selectedUser?.user?.email === 'hamzabukhari07@gmail.com' ? '∞' : selectedUser?.user?.youtube_daily_count || 0}</p>
                             <p className="text-gray-600 text-xs">/ {selectedUser?.user?.youtube_monthly_count || 0}</p>
                          </div>
                        </div>
                      </div>
                   </div>

                   <div className="flex flex-col gap-6">
                      <div className="flex items-center justify-between">
                         <h5 className="text-[10px] font-bold uppercase tracking-widest text-gray-500 opacity-60">Payment Ledger</h5>
                         <div className="h-[1px] flex-1 bg-white/5 mx-4"></div>
                      </div>
                      <div className="flex flex-col gap-3">
                         {selectedUser?.payments?.length > 0 ? selectedUser.payments.map(p => (
                            <div key={p.id} className="flex items-center justify-between p-5 bg-white/[0.02] rounded-3xl border border-white/5 hover:bg-white/[0.04] transition-all">
                               <div className="flex flex-col gap-1">
                                  <span className="text-sm font-bold">₨ {p.amount}</span>
                                  <span className="text-[9px] text-gray-600 font-bold uppercase tracking-widest">{p.created_at ? new Date(p.created_at).toLocaleDateString() : 'N/A'} • {p.method}</span>
                               </div>
                               <span className={`text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-lg ${p.status === 'approved' ? 'bg-green-500/10 text-green-500' : p.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500' : 'bg-red-500/10 text-red-500'}`}>{p.status}</span>
                            </div>
                         )) : (
                            <div className="text-center py-12 text-gray-700 text-xs font-bold uppercase tracking-widest border-2 border-dashed border-white/5 rounded-[2.5rem]">No Activity Logged</div>
                         )}
                      </div>
                   </div>

                   <div className="mt-auto flex flex-col gap-4 pt-8">
                       <button 
                         onClick={() => showConfirm({
                           title: selectedUser?.user?.role === 'pro' ? 'Revoke Pro Tier?' : 'Grant Pro Tier?',
                           message: `This will instantly change access levels for ${selectedUser?.user?.email}.`,
                           type: 'info',
                           onConfirm: () => handleUserAction(selectedUser?.user?.id, 'role', { role: selectedUser?.user?.role === 'pro' ? 'free' : 'pro' })
                         })}
                         className="w-full py-5 bg-white text-black hover:bg-gray-200 rounded-[1.5rem] font-bold transition-all shadow-2xl shadow-white/5 text-sm"
                       >
                          {selectedUser?.user?.role === 'pro' ? 'Revoke Pro Access' : 'Upgrade to Pro'}
                       </button>
                       <button 
                         onClick={() => showConfirm({
                           title: 'Zero Quotas?',
                           message: `Reset all usage counters for ${selectedUser?.user?.email}?`,
                           type: 'danger',
                           onConfirm: () => handleUserAction(selectedUser?.user?.id, 'reset', { daily_count: 0 })
                         })}
                         className="w-full py-5 bg-white/5 hover:bg-white/10 text-white rounded-[1.5rem] font-bold transition-all border border-white/10 text-sm"
                       >
                          Reset System Credits
                       </button>
                   </div>
                </div>
              )}
           </div>
        </div>
      )}

      {/* Proof Viewer Modal */}
      {viewerImage && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/95 backdrop-blur-2xl p-6 md:p-16" onClick={() => setViewerImage(null)}>
           <div className="relative max-w-6xl max-h-full flex flex-col items-center gap-6 animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
              <button onClick={() => setViewerImage(null)} className="absolute -top-16 right-0 p-4 bg-white/10 hover:bg-white hover:text-black rounded-full transition-all text-white shadow-2xl group">
                 <iconify-icon icon="solar:close-circle-bold" width="32"></iconify-icon>
              </button>
              <img 
                src={viewerImage} 
                alt="Payment Proof" 
                className="max-w-full max-h-[75vh] object-contain rounded-[2.5rem] shadow-[0_0_100px_rgba(255,255,255,0.05)] border border-white/10"
              />
              <div className="bg-white/5 border border-white/10 px-8 py-4 rounded-full backdrop-blur-md flex items-center gap-6 shadow-2xl">
                 <a href={viewerImage} download target="_blank" rel="noreferrer" className="text-white hover:text-gray-300 flex items-center gap-3 text-xs font-bold uppercase tracking-widest">
                   <iconify-icon icon="solar:download-linear" width="20"></iconify-icon>
                   Save Evidence
                 </a>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
