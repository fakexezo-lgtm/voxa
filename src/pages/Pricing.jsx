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
          <h2 className="text-2xl font-semibold mb-2">Free</h2>
          <p className="text-gray-400 mb-6">Perfect for trying out Penvox.</p>
          <div className="text-4xl font-bold mb-6">
            $0 <span className="text-lg font-normal text-gray-500">/mo</span>
          </div>
          <ul className="space-y-4 mb-8 flex-1">
            <li className="flex items-center text-gray-300">
              <svg className="w-5 h-5 text-blue-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              5 generations per day
            </li>
            <li className="flex items-center text-gray-300">
              <svg className="w-5 h-5 text-blue-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              Standard AI models
            </li>
            <li className="flex items-center text-gray-300">
              <svg className="w-5 h-5 text-blue-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              Basic YouTube to Post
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
          <div className="absolute top-0 right-0 bg-blue-500 text-white text-xs font-bold px-3 py-1 rounded-bl-lg rounded-tr-xl">
            MOST POPULAR
          </div>
          <h2 className="text-2xl font-semibold mb-2 text-white">Pro</h2>
          <p className="text-gray-400 mb-6">For creators who need unlimited power.</p>
          <div className="text-4xl font-bold mb-6 text-white">
            Rs 2000 <span className="text-lg font-normal text-gray-500">/mo</span>
          </div>
          <ul className="space-y-4 mb-8 flex-1">
            <li className="flex items-center text-white">
              <svg className="w-5 h-5 text-blue-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              Unlimited generations
            </li>
            <li className="flex items-center text-white">
              <svg className="w-5 h-5 text-blue-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              Premium AI models (Gemini 2.0)
            </li>
            <li className="flex items-center text-white">
              <svg className="w-5 h-5 text-blue-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              Priority support
            </li>
          </ul>
          <button 
            onClick={handleUpgradeClick}
            disabled={isPro}
            className={`w-full py-3 px-4 rounded-xl font-medium transition-all ${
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
