import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BackgroundEffects from '../components/BackgroundEffects';

const NICHES = ['SaaS', 'Design', 'Marketing', 'Startups', 'AI/Tech', 'Finance', 'Fitness', 'Personal Development', 'Writing', 'Web Dev', 'Creator Economy', 'Leadership'];

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({ identity: '', niche: '', customNiche: '', audience: '' });
  const [isLoading, setIsLoading] = useState(false);

  const handleFinish = () => {
      setIsLoading(true);
      setTimeout(() => {
          setIsLoading(false);
          navigate('/app/generate');
      }, 1500);
  };

  const isStepValid = () => {
      if (step === 1) return formData.identity.length >= 10;
      if (step === 2) return formData.niche !== '' || formData.customNiche.length > 2;
      if (step === 3) return formData.audience.length >= 5;
      return false;
  };

  return (
    <div className="bg-[#030303] text-[#888888] font-sans antialiased min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      <BackgroundEffects />
      
      <div className="relative z-20 w-full max-w-[500px] px-4">
        {/* Progress Bar */}
        <div className="w-full flex justify-center mb-8">
            <div className="flex gap-2">
                {[1, 2, 3].map(i => (
                    <div key={i} className={`h-1.5 w-12 rounded-full transition-colors duration-300 ${i <= step ? 'bg-[#3B82F6]' : 'bg-white/10'}`}></div>
                ))}
            </div>
        </div>

        <div className="rounded-3xl p-[1px] bg-gradient-to-br from-white/10 via-white/5 to-transparent">
          <div className="bg-[#18181b]/70 backdrop-blur-2xl rounded-[23px] p-8 sm:p-10 min-h-[380px] flex flex-col">
              
              {/* Step 1 */}
              {step === 1 && (
                  <div className="flex-1 flex flex-col">
                      <h2 className="text-2xl text-white font-medium mb-2">Tell us about yourself</h2>
                      <p className="text-sm text-[#888888] mb-8">This helps us write posts that sound like you.</p>
                      
                      <div className="flex-1">
                          <label className="block text-[#888888] text-xs mb-2">Describe yourself in a few sentences</label>
                          <textarea 
                              className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors min-h-[120px] resize-none"
                              placeholder="I'm a product designer who builds SaaS tools and shares insights about design, systems thinking, and startup life."
                              value={formData.identity}
                              onChange={(e) => setFormData({...formData, identity: e.target.value})}
                          ></textarea>
                          <div className="text-right mt-2 text-[#888888] text-[10px]">50–200 chars works best</div>
                      </div>

                      <div className="flex justify-end mt-8">
                          <button 
                              onClick={() => setStep(2)}
                              disabled={!isStepValid()}
                              className="bg-white text-black rounded-full px-6 py-2.5 text-sm font-medium hover:bg-white/90 transition-colors disabled:opacity-50"
                          >
                              Next &rarr;
                          </button>
                      </div>
                  </div>
              )}

              {/* Step 2 */}
              {step === 2 && (
                  <div className="flex-1 flex flex-col">
                      <h2 className="text-2xl text-white font-medium mb-2">What's your niche?</h2>
                      <p className="text-sm text-[#888888] mb-8">Your content's primary topic or industry.</p>
                      
                      <div className="flex-1">
                          <div className="flex flex-wrap gap-2 mb-6">
                              {NICHES.map(niche => (
                                  <button
                                      key={niche}
                                      onClick={() => setFormData({...formData, niche: niche, customNiche: ''})}
                                      className={`rounded-full px-4 py-2 text-xs transition-colors border ${formData.niche === niche ? 'bg-[#3B82F6]/10 border-[#3B82F6]/30 text-white' : 'border-white/10 text-[#888888] hover:border-white/20 hover:text-white'}`}
                                  >
                                      {niche}
                                  </button>
                              ))}
                          </div>

                          <input 
                              type="text"
                              className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors"
                              placeholder="Or type your own niche…"
                              value={formData.customNiche}
                              onChange={(e) => setFormData({...formData, customNiche: e.target.value, niche: ''})}
                          />
                      </div>

                      <div className="flex justify-between mt-8">
                          <button 
                              onClick={() => setStep(1)}
                              className="text-[#888888] text-sm hover:text-white transition-colors"
                          >
                              &larr; Back
                          </button>
                          <button 
                              onClick={() => setStep(3)}
                              disabled={!isStepValid()}
                              className="bg-white text-black rounded-full px-6 py-2.5 text-sm font-medium hover:bg-white/90 transition-colors disabled:opacity-50"
                          >
                              Next &rarr;
                          </button>
                      </div>
                  </div>
              )}

              {/* Step 3 */}
              {step === 3 && (
                  <div className="flex-1 flex flex-col">
                      <h2 className="text-2xl text-white font-medium mb-2">Who do you write for?</h2>
                      <p className="text-sm text-[#888888] mb-8">Describe the people who follow you or who you want to reach.</p>
                      
                      <div className="flex-1">
                          <input 
                              type="text"
                              className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-sm text-white placeholder-[#888888] outline-none focus:border-white/20 transition-colors mb-2"
                              placeholder="Early-stage founders, product managers..."
                              value={formData.audience}
                              onChange={(e) => setFormData({...formData, audience: e.target.value})}
                          />
                          <p className="text-[#888888] text-xs">Be specific — this directly affects post tone and vocabulary.</p>
                      </div>

                      <div className="flex justify-between mt-8">
                          <button 
                              onClick={() => setStep(2)}
                              className="text-[#888888] text-sm hover:text-white transition-colors"
                          >
                              &larr; Back
                          </button>
                          <button 
                              onClick={handleFinish}
                              disabled={!isStepValid() || isLoading}
                              className="bg-white text-black rounded-full px-6 py-2.5 text-sm font-medium hover:bg-white/90 transition-colors disabled:opacity-50 flex items-center gap-2"
                          >
                              {isLoading ? <iconify-icon icon="solar:spinner-linear" className="animate-spin"></iconify-icon> : 'Finish Setup'}
                          </button>
                      </div>
                  </div>
              )}

          </div>
        </div>
      </div>
    </div>
  );
}
