import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabase';
import PaymentModal from '../components/PaymentModal';

export default function Pricing() {
  const { profile, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [isModalOpen, setModalOpen] = useState(false);

  const isPro = profile?.role === 'pro';

  const handleUpgradeClick = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white flex flex-col items-center py-20 px-6 font-sans">
      <div className="max-w-3xl text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
          Simple, transparent pricing
        </h1>
        <p className="text-lg text-gray-400">
          Start for free, upgrade when you need more power.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 w-full max-w-4xl">
        {/* Free Plan */}
        <div className="bg-[#111] border border-gray-800 rounded-2xl p-8 flex flex-col">
          <h2 className="text-2xl font-semibold mb-2">Free Plan</h2>
          <p className="text-gray-400 mb-6 text-sm">For beginners starting their journey.</p>
          <div className="text-4xl font-bold mb-6">
            ₨0 <span className="text-lg font-normal text-gray-500">/month</span>
          </div>
          <ul className="space-y-4 mb-8 flex-1">
            {[
              '5 posts per day',
              'Idea to post generation',
              'Basic quality',
              'Limited access'
            ].map((f, i) => (
              <li key={i} className="flex items-center text-gray-300 text-sm">
                <svg className="w-4 h-4 text-blue-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                {f}
              </li>
            ))}
            <li className="flex items-center text-gray-600 text-sm line-through">
              <svg className="w-4 h-4 text-gray-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              YouTube feature
            </li>
          </ul>
          <button 
            disabled
            className="w-full py-3 px-4 bg-gray-800 text-gray-400 rounded-xl font-medium cursor-not-allowed"
          >
            Current Plan
          </button>
        </div>

        {/* Pro Plan */}
        <div className="bg-gradient-to-b from-[#1a1a2e] to-[#111] border border-blue-500/30 rounded-2xl p-8 flex flex-col relative">
          <div className="absolute top-0 right-0 bg-blue-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg rounded-tr-xl tracking-widest">
            MOST POPULAR
          </div>
          <h2 className="text-2xl font-semibold mb-2 text-white">Pro Plan</h2>
          <p className="text-gray-400 mb-6 text-sm">For serious creators scaling their presence.</p>
          <div className="text-4xl font-bold mb-6 text-white">
            ₨1499 <span className="text-lg font-normal text-gray-500">/month</span>
          </div>
          <ul className="space-y-4 mb-8 flex-1">
            {[
              '50 posts per day',
              'YouTube to post (limited)',
              '2 videos per day',
              '10 videos per month',
              'All platforms (LinkedIn, X, Reddit)',
              'Faster generation',
              'Full quality'
            ].map((f, i) => (
              <li key={i} className="flex items-center text-white text-sm">
                <svg className="w-4 h-4 text-blue-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                {f}
              </li>
            ))}
          </ul>
          <button 
            onClick={handleUpgradeClick}
            disabled={isPro}
            className={`w-full py-3 px-4 rounded-xl font-bold text-sm transition-all ${
              isPro 
                ? 'bg-green-500/20 text-green-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20'
            }`}
          >
            {isPro ? 'You are Pro' : 'Upgrade to Pro'}
          </button>
        </div>
      </div>

      {isModalOpen && <PaymentModal onClose={() => setModalOpen(false)} />}
    </div>
  );
}
