import React, { useState } from 'react';
import { supabase } from '../utils/supabase';
import { useAuth } from '../context/AuthContext';

const CopyButton = ({ text }) => {
    const [copied, setCopied] = useState(false);
    return (
        <button 
            type="button"
            onClick={(e) => {
                e.preventDefault();
                navigator.clipboard.writeText(text);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            }}
            className="ml-3 shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all border border-white/5"
            title="Copy to clipboard"
        >
            <iconify-icon icon={copied ? "solar:check-circle-bold" : "solar:copy-linear"} width="16"></iconify-icon>
        </button>
    );
};

export default function PaymentModal({ onClose }) {
    const { user } = useAuth();
    const [method, setMethod] = useState('nayapay');
    const [senderName, setSenderName] = useState('');
    const [reference, setReference] = useState('');
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState(null);

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const removeFile = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setFile(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!file || !senderName) {
            setError("Please fill required fields and upload a screenshot.");
            return;
        }
        setLoading(true);
        setError(null);

        try {
            const fileExt = file.name.split('.').pop();
            const fileName = `${user.id}_${Date.now()}.${fileExt}`;

            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('payment-proofs')
                .upload(fileName, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('payment-proofs')
                .getPublicUrl(fileName);

            const response = await fetch('/api/payments/submit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
                },
                body: JSON.stringify({
                    amount: 1499,
                    method,
                    sender_name: senderName,
                    reference: reference,
                    proof_image_url: publicUrl
                })
            });

            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Submission failed');

            setSuccess(true);
        } catch (err) {
            console.error('[PaymentModal] Error:', err);
            setError(err.message || "An error occurred during submission.");
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-300">
                <div className="bg-[#0A0A0A] border border-white/10 rounded-[2.5rem] p-10 max-w-sm w-full text-center shadow-2xl">
                    <div className="w-20 h-20 bg-white/5 text-white rounded-full flex items-center justify-center mx-auto mb-6 border border-white/10">
                        <iconify-icon icon="solar:check-circle-bold" width="40"></iconify-icon>
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-3">Submission Sent</h2>
                    <p className="text-gray-500 mb-8 text-xs leading-relaxed uppercase tracking-widest font-bold">
                        Account upgrade in <span className="text-white">5-20 minutes</span>.
                    </p>
                    <button
                        onClick={onClose}
                        className="w-full py-4 bg-white text-black hover:bg-gray-200 rounded-2xl font-bold transition-all text-sm shadow-xl"
                    >
                        Acknowledge
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xl p-4 animate-in fade-in duration-300">
            <div className="bg-[#0A0A0A] border border-white/5 rounded-[2.5rem] w-full max-w-4xl relative shadow-2xl max-h-[95vh] overflow-y-auto custom-scrollbar flex flex-col md:flex-row">

                {/* Fixed Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-8 right-8 w-10 h-10 bg-white/5 hover:bg-white text-gray-400 hover:text-black rounded-full transition-all flex items-center justify-center z-20 group border border-white/5"
                    title="Close Protocol"
                >
                    <iconify-icon icon="solar:close-circle-bold" width="24" className="group-hover:rotate-90 transition-transform duration-300"></iconify-icon>
                </button>

                {/* Left Side: Instructions */}
                <div className="md:w-5/12 p-10 lg:p-12 border-b md:border-b-0 md:border-r border-white/5 space-y-8 bg-white/[0.01]">
                    <div>
                        <h2 className="text-3xl font-bold text-white tracking-tighter mb-2">Upgrade to Pro</h2>
                        <p className="text-[10px] text-gray-600 leading-relaxed uppercase tracking-widest font-bold">Terminal Activation Protocol</p>
                    </div>

                    <div className="space-y-4">
                        <div className="flex gap-4 p-5 rounded-[1.5rem] bg-white/[0.02] border border-white/5 hover:border-white/10 transition-all group">
                            <div className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-white shrink-0 font-bold text-xs group-hover:bg-white group-hover:text-black transition-all">1</div>
                            <div>
                                <h4 className="text-sm font-bold text-white mb-1">Transfer ₨1499</h4>
                                <p className="text-[10px] text-gray-600 leading-relaxed">Send the exact amount to the selected neural account below.</p>
                            </div>
                        </div>
                        <div className="flex gap-4 p-5 rounded-[1.5rem] bg-white/[0.02] border border-white/5 hover:border-white/10 transition-all group">
                            <div className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-white shrink-0 font-bold text-xs group-hover:bg-white group-hover:text-black transition-all">2</div>
                            <div>
                                <h4 className="text-sm font-bold text-white mb-1">Upload Evidence</h4>
                                <p className="text-[10px] text-gray-600 leading-relaxed">Capture the success screen and transmit it for verification.</p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6 pt-4">
                        <div className="flex p-1.5 bg-[#050505] rounded-[1.25rem] border border-white/5">
                            {['nayapay', 'meezan'].map(m => (
                                <button
                                    key={m}
                                    onClick={() => setMethod(m)}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-[10px] uppercase tracking-widest transition-all ${method === m ? 'bg-[#3B82F6] text-white shadow-2xl shadow-blue-500/20' : 'text-gray-500 hover:text-gray-300'}`}
                                >
                                    {m === 'nayapay' ? (
                                        <>
                                            <img src="/nayapay.png" alt="NayaPay" className="h-4 w-auto object-contain" />
                                            <span>NayaPay</span>
                                        </>
                                    ) : (
                                        <>
                                            <img src="/meezan bank.webp" alt="Meezan Bank" className="h-4 w-auto object-contain rounded-[2px]" />
                                            <span>Meezan Bank</span>
                                        </>
                                    )}
                                </button>
                            ))}
                        </div>

                        <div className="bg-[#050505] border border-white/5 rounded-[2rem] p-6 relative overflow-hidden group hover:border-white/20 transition-all">
                            {method === 'nayapay' ? (
                                <div className="animate-in fade-in duration-500 relative">
                                    <div className="text-[9px] uppercase tracking-widest text-gray-600 font-bold mb-3">NayaPay Identifier</div>
                                    <div className="flex items-center mb-5">
                                        <div className="text-xl sm:text-2xl font-mono text-white tracking-tighter whitespace-nowrap">+92 316 6246811</div>
                                        <CopyButton text="+923166246811" />
                                    </div>
                                    <div className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">Name: <span className="text-white">SYED ALI HAMZA SHAH BUKHARI</span></div>
                                </div>
                            ) : (
                                <div className="animate-in fade-in duration-500 relative">
                                    <div className="text-[9px] uppercase tracking-widest text-gray-600 font-bold mb-3">Meezan Bank Assets</div>
                                    <div className="flex flex-col gap-4 mb-5">
                                        <div>
                                            <div className="text-[9px] uppercase tracking-widest text-gray-500 font-bold mb-1">Account Number</div>
                                            <div className="flex items-center">
                                                <div className="text-base sm:text-lg font-mono text-white tracking-tight whitespace-nowrap">02360111368063</div>
                                                <CopyButton text="02360111368063" />
                                            </div>
                                        </div>
                                        <div>
                                            <div className="text-[9px] uppercase tracking-widest text-gray-500 font-bold mb-1">IBAN</div>
                                            <div className="flex items-center">
                                                <div className="text-[13px] sm:text-sm font-mono text-white tracking-tight whitespace-nowrap leading-tight">PK90MEZN0002360111368063</div>
                                                <CopyButton text="PK90MEZN0002360111368063" />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">Name: <span className="text-white">SYED ALI HAMZA SHAH BUKHARI</span></div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Side: Form */}
                <div className="md:w-7/12 p-10 lg:p-16 flex flex-col justify-center">
                    <h3 className="text-lg font-bold text-white mb-8 flex items-center gap-3">
                        <iconify-icon icon="solar:pen-new-square-bold-duotone" className="text-gray-400"></iconify-icon>
                        Payment Submission
                    </h3>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-600 ml-1">Operator Identity <span className="text-red-500">*</span></label>
                            <input
                                type="text"
                                required
                                value={senderName}
                                onChange={(e) => setSenderName(e.target.value)}
                                placeholder="Ali Khan / 0300..."
                                className="w-full bg-white/[0.02] border border-white/5 rounded-2xl px-5 py-4 text-sm text-white focus:outline-none focus:border-white focus:bg-white/[0.05] transition-all placeholder:text-gray-800"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-600 ml-1">Transmission Reference</label>
                            <input
                                type="text"
                                value={reference}
                                onChange={(e) => setReference(e.target.value)}
                                placeholder="Trans ID / Ref #"
                                className="w-full bg-white/[0.02] border border-white/5 rounded-2xl px-5 py-4 text-sm text-white focus:outline-none focus:border-white focus:bg-white/[0.05] transition-all placeholder:text-gray-800"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-600 ml-1">Evidence Capture <span className="text-red-500">*</span></label>
                            <input
                                type="file"
                                required
                                accept="image/*"
                                onChange={handleFileChange}
                                className="hidden"
                                id="file-upload"
                            />
                            <div className="relative group/upload">
                                <label
                                    htmlFor="file-upload"
                                    className={`w-full flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-[2rem] p-10 cursor-pointer transition-all ${file ? 'bg-white/5 border-white/20 hover:border-white/30' : 'bg-white/[0.01] border-white/5 hover:bg-white/[0.03] hover:border-white/10'}`}
                                >
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${file ? 'bg-white text-black shadow-2xl' : 'bg-white/5 text-gray-600'}`}>
                                        <iconify-icon
                                            icon={file ? "solar:file-check-bold" : "solar:upload-minimalistic-linear"}
                                            width="24"
                                        ></iconify-icon>
                                    </div>
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 max-w-[200px] truncate">
                                        {file ? file.name : 'Transmit screenshot'}
                                    </span>
                                </label>

                                {file && (
                                    <button
                                        onClick={removeFile}
                                        className="absolute top-4 right-4 p-2 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-xl transition-all flex items-center justify-center border border-red-500/10 group/remove"
                                        title="Remove File"
                                    >
                                        <iconify-icon icon="solar:trash-bin-trash-linear" width="16"></iconify-icon>
                                    </button>
                                )}
                            </div>
                        </div>

                        {error && (
                            <div className="flex items-center gap-3 p-4 bg-red-500/5 border border-red-500/10 rounded-2xl animate-shake">
                                <iconify-icon icon="solar:danger-circle-bold" className="text-red-500" width="20"></iconify-icon>
                                <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest">{error}</p>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-5 bg-white text-black hover:bg-gray-200 disabled:opacity-50 rounded-[1.5rem] font-bold transition-all text-sm flex items-center justify-center gap-3 mt-4 shadow-2xl shadow-white/5 group"
                        >
                            {loading ? (
                                <>
                                    <iconify-icon icon="solar:spinner-linear" className="animate-spin" width="20"></iconify-icon>
                                    <span className="uppercase tracking-widest text-xs">Uplinking...</span>
                                </>
                            ) : (
                                <>
                                    <span className="uppercase tracking-widest text-xs">Submit Payment Proof</span>
                                    <iconify-icon icon="solar:arrow-right-linear" width="18" className="group-hover:translate-x-2 transition-transform"></iconify-icon>
                                </>
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
