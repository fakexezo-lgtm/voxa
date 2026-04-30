import React, { useState } from 'react';
import { supabase } from '../utils/supabase';
import { useAuth } from '../context/AuthContext';

export default function PaymentModal({ onClose }) {
  const { user } = useAuth();
  const [method, setMethod] = useState('nayapay');
  const [senderDetails, setSenderDetails] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !senderDetails) {
      setError("Please fill all fields and upload a screenshot.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      // 1. Upload image
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}_${Date.now()}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('payment-proofs')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('payment-proofs')
        .getPublicUrl(fileName);

      // 2. Insert record
      const { error: insertError } = await supabase
        .from('payments')
        .insert({
          user_id: user.id,
          amount: 2000,
          method: method,
          sender_details: senderDetails,
          proof_image_url: publicUrl,
          status: 'pending'
        });

      if (insertError) throw insertError;

      setSuccess(true);
    } catch (err) {
      console.error(err);
      setError(err.message || "An error occurred during submission.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
        <div className="bg-[#111] border border-gray-800 rounded-2xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Payment Submitted</h2>
          <p className="text-gray-400 mb-6">Your proof of payment has been sent. An admin will review and upgrade your account within 24 hours.</p>
          <button onClick={onClose} className="w-full py-3 bg-gray-800 hover:bg-gray-700 text-white rounded-xl transition">
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#111] border border-gray-800 rounded-2xl p-6 md:p-8 max-w-md w-full relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>

        <h2 className="text-2xl font-bold text-white mb-2">Upgrade to Pro</h2>
        <p className="text-gray-400 mb-6 text-sm">Send Rs 2000 using one of the methods below, then upload your screenshot.</p>

        <div className="flex space-x-2 mb-6">
          <button 
            onClick={() => setMethod('nayapay')}
            className={`flex-1 py-2 rounded-lg font-medium text-sm transition ${method === 'nayapay' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400'}`}
          >
            NayaPay
          </button>
          <button 
            onClick={() => setMethod('meezan')}
            className={`flex-1 py-2 rounded-lg font-medium text-sm transition ${method === 'meezan' ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-400'}`}
          >
            Meezan Bank
          </button>
        </div>

        <div className="bg-black/50 border border-gray-800 rounded-xl p-4 mb-6">
          {method === 'nayapay' ? (
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">NayaPay Number</p>
              <p className="text-lg font-mono text-white mb-2">0300 1234567</p>
              <p className="text-sm text-gray-400">Account Title: Hamza Bukhari</p>
            </div>
          ) : (
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Meezan Bank IBAN</p>
              <p className="text-sm font-mono text-white mb-2 break-all">PK00MEZN0000000000000000</p>
              <p className="text-sm text-gray-400">Account Title: Hamza Bukhari</p>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Your Sender Name / Number</label>
            <input 
              type="text" 
              value={senderDetails}
              onChange={(e) => setSenderDetails(e.target.value)}
              placeholder="E.g. Ali Khan / 0300..."
              className="w-full bg-black/50 border border-gray-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Proof Screenshot</label>
            <input 
              type="file" 
              accept="image/*"
              onChange={handleFileChange}
              className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-500/10 file:text-blue-500 hover:file:bg-blue-500/20"
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl font-medium transition mt-4"
          >
            {loading ? 'Submitting...' : 'Submit Verification'}
          </button>
        </form>
      </div>
    </div>
  );
}
