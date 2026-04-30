import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabase';

export default function AdminDashboard() {
  const { profile, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('payments');
  const [payments, setPayments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Hardcoded super admin check + role check
  const isAdmin = profile?.is_admin === true;

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !isAdmin)) {
      navigate('/');
    }
  }, [isLoading, isAuthenticated, isAdmin, navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchData();
    }
  }, [isAdmin, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    if (activeTab === 'payments') {
      const { data } = await supabase.from('payments').select('*, user_profiles!inner(full_name)').order('created_at', { ascending: false });
      setPayments(data || []);
    } else {
      const { data } = await supabase.from('user_profiles').select('*').order('created_at', { ascending: false });
      setUsers(data || []);
    }
    setLoading(false);
  };

  const handleApprove = async (paymentId, userId) => {
    try {
      // 1. Update payment status
      await supabase.from('payments').update({ status: 'approved' }).eq('id', paymentId);
      
      // 2. Grant Pro access for 30 days
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + 30);
      
      await supabase.from('user_profiles').update({ 
        role: 'pro',
        subscription_status: 'active',
        subscription_expiry: expiryDate.toISOString()
      }).eq('id', userId);

      fetchData();
      alert("Payment approved and user upgraded to Pro!");
    } catch (err) {
      alert("Error approving: " + err.message);
    }
  };

  const handleReject = async (paymentId) => {
    if (!window.confirm("Are you sure you want to reject this payment?")) return;
    try {
      await supabase.from('payments').update({ status: 'rejected' }).eq('id', paymentId);
      fetchData();
    } catch (err) {
      alert("Error rejecting: " + err.message);
    }
  };

  if (isLoading || !isAdmin) return <div className="min-h-screen bg-[#030303] text-white flex justify-center items-center">Loading Admin...</div>;

  return (
    <div className="min-h-screen bg-[#030303] text-white font-sans flex">
      {/* Sidebar */}
      <div className="w-64 border-r border-gray-800 p-6 flex flex-col">
        <h1 className="text-2xl font-bold text-blue-500 mb-8">Penvox Admin</h1>
        <div className="flex flex-col space-y-2">
          <button 
            onClick={() => setActiveTab('payments')}
            className={`text-left px-4 py-3 rounded-xl transition ${activeTab === 'payments' ? 'bg-blue-600/20 text-blue-400' : 'text-gray-400 hover:bg-gray-800'}`}
          >
            Pending Payments
          </button>
          <button 
            onClick={() => setActiveTab('users')}
            className={`text-left px-4 py-3 rounded-xl transition ${activeTab === 'users' ? 'bg-blue-600/20 text-blue-400' : 'text-gray-400 hover:bg-gray-800'}`}
          >
            User Management
          </button>
        </div>
        <button onClick={() => navigate('/app')} className="mt-auto text-left px-4 py-3 text-gray-500 hover:text-white">
          ← Back to App
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-10 overflow-y-auto">
        <h2 className="text-3xl font-bold mb-8 capitalize">{activeTab}</h2>
        
        {loading ? (
          <p className="text-gray-500">Loading data...</p>
        ) : activeTab === 'payments' ? (
          <div className="bg-[#111] border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-black/50 text-gray-400 text-sm">
                <tr>
                  <th className="p-4 font-medium">User</th>
                  <th className="p-4 font-medium">Amount/Method</th>
                  <th className="p-4 font-medium">Sender Details</th>
                  <th className="p-4 font-medium">Proof</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {payments.map(p => (
                  <tr key={p.id} className="text-sm">
                    <td className="p-4">
                      <div className="font-medium text-white">{p.user_profiles?.full_name || 'Unknown'}</div>
                      <div className="text-gray-500 text-xs">{p.user_profiles?.email}</div>
                    </td>
                    <td className="p-4">
                      Rs {p.amount} <br/><span className="text-gray-500 uppercase text-xs">{p.method}</span>
                    </td>
                    <td className="p-4 text-gray-300">{p.sender_details}</td>
                    <td className="p-4">
                      <a href={p.proof_image_url} target="_blank" rel="noreferrer" className="text-blue-500 hover:underline">View Image</a>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${p.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500' : p.status === 'approved' ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="p-4">
                      {p.status === 'pending' && (
                        <div className="flex space-x-2">
                          <button onClick={() => handleApprove(p.id, p.user_id)} className="px-3 py-1 bg-green-600 hover:bg-green-500 text-white rounded text-xs">Approve</button>
                          <button onClick={() => handleReject(p.id)} className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-xs">Reject</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr><td colSpan="6" className="p-8 text-center text-gray-500">No payments found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {users.map(u => (
              <div key={u.id} className="bg-[#111] border border-gray-800 p-6 rounded-xl">
                <h3 className="font-bold text-lg text-white truncate">{u.full_name || 'No Name'}</h3>
                <p className="text-gray-500 text-sm mb-4 truncate">{u.email}</p>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-400">Role:</span>
                  <span className={`px-2 py-1 rounded text-xs font-bold ${u.role === 'pro' ? 'bg-blue-500/20 text-blue-400' : 'bg-gray-800 text-gray-300'}`}>{u.role.toUpperCase()}</span>
                </div>
                {u.role === 'pro' && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400">Expires:</span>
                    <span className="text-sm text-gray-200">{u.subscription_expiry ? new Date(u.subscription_expiry).toLocaleDateString() : 'Lifetime'}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
