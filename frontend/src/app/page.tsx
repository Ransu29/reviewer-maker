/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'landing' | 'review'>('landing');
  const [reviewer, setReviewer] = useState('');
  const [error, setError] = useState('');
  const [isWakingUp, setIsWakingUp] = useState(false);

  // --- CONFIGURATION ---
  const MAX_FILE_SIZE_MB = 10;
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      
      // 1. Client-Side Security: Check Size immediately
      if (selectedFile.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        setError(`File too large. Max size is ${MAX_FILE_SIZE_MB}MB.`);
        setFile(null);
        return;
      }

      setFile(selectedFile);
      setError('');
    }
  };

  const handleGenerate = async () => {
    if (!file) return;
    
    setLoading(true);
    setError('');
    setIsWakingUp(false);

    // UX: If request takes > 3 seconds, tell user we are waking up the free server
    const slowServerTimer = setTimeout(() => setIsWakingUp(true), 3000);

    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl) throw new Error("API URL not configured");

      const res = await fetch(`${apiUrl}/generate-reviewer`, {
        method: 'POST',
        body: formData,
      });

      clearTimeout(slowServerTimer);

      if (res.status === 429) {
        throw new Error("Daily limit reached! You can upload 1 file per day on the free tier.");
      }

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Generation Failed");
      }

      const data = await res.json();
      
      setReviewer(data.markdown_content);
      if(data.truncated) {
        alert("Notice: Your file was very long. We processed the first 6,000 characters.");
      }
      setStep('review');

    } catch (err: any) {
      setError(err.message);
    } finally {
      clearTimeout(slowServerTimer);
      setLoading(false);
      setIsWakingUp(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* NAVBAR */}
      <nav className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2 font-bold text-xl text-blue-900">
          <span>📚</span> LectureReviewer <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">BETA</span>
        </div>
        <div className="text-sm text-gray-500 hidden sm:block">
          Smart Exam Prep for Students
        </div>
      </nav>

      {/* MAIN CONTENT */}
      <main className="flex-grow flex flex-col items-center p-6 md:p-12 max-w-5xl mx-auto w-full">
        
        {/* ERROR BANNER */}
        {error && (
          <div className="w-full bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 flex items-center gap-2 animate-pulse">
            <span>⚠️</span> {error}
          </div>
        )}

        {step === 'landing' ? (
          <>
            {/* HERO SECTION */}
            <section className="text-center mb-12 space-y-4">
              <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight">
                Turn Slides into <span className="text-blue-600">Exam Reviewers</span>
              </h1>
              <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                Upload your lecture PDF, PowerPoint, or Word Doc. Our AI extracts the key concepts, definitions, and exam questions instantly.
              </p>
            </section>

            {/* RESTRICTIONS CARD (Transparency) */}
            <div className="w-full max-w-3xl bg-amber-50 border border-amber-200 rounded-lg p-4 mb-8 text-sm text-amber-900 flex flex-col sm:flex-row gap-4 justify-between items-center">
              <div className="flex gap-2">
                <span className="font-bold">Free Tier Limits:</span>
                <ul className="flex gap-4 list-disc list-inside">
                  <li>1 Upload / Day</li>
                  <li>Max 10 Pages</li>
                  <li>Max 10MB</li>
                </ul>
              </div>
              <span className="text-xs opacity-75">Resets at 00:00 UTC</span>
            </div>

            {/* UPLOAD ZONE */}
            <div className="w-full max-w-xl bg-white p-8 rounded-2xl shadow-xl border border-slate-100 transition-all hover:shadow-2xl">
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50 hover:bg-white transition cursor-pointer relative">
                <input 
                  type="file" 
                  accept=".pdf,.docx,.pptx"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="text-5xl mb-3">📄</div>
                <p className="font-semibold text-slate-700 text-lg">
                  {file ? file.name : "Drop your lecture file here"}
                </p>
                <p className="text-sm text-slate-400 mt-1">
                  {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "PDF, DOCX, or PPTX"}
                </p>
              </div>

              <button
                onClick={handleGenerate}
                disabled={!file || loading}
                className="w-full mt-6 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-200"
              >
                {loading ? 'Analyzing Content...' : 'Generate Reviewer ✨'}
              </button>

              {/* COLD START WARNING */}
              {isWakingUp && (
                <p className="text-xs text-center text-orange-500 mt-3 animate-bounce">
                  Server is waking up from sleep mode... this may take 30-60 seconds.
                </p>
              )}
            </div>

            {/* FEATURES GRID */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16 w-full max-w-4xl">
              {[
                { icon: "🚀", title: "Instant Summary", desc: "No more re-reading 50 slides. Get the summary in seconds." },
                { icon: "🎯", title: "Exam Focused", desc: "AI highlights definitions and likely exam questions." },
                { icon: "🔒", title: "Privacy First", desc: "Files are processed in memory and never saved." },
              ].map((f, i) => (
                <div key={i} className="text-center p-4">
                  <div className="text-3xl mb-2">{f.icon}</div>
                  <h3 className="font-bold text-slate-800">{f.title}</h3>
                  <p className="text-sm text-slate-500">{f.desc}</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          /* REVIEWER VIEW */
          <div className="w-full max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-slate-800">📝 Your Exam Reviewer</h2>
              <button 
                onClick={() => { setStep('landing'); setFile(null); }}
                className="text-sm font-medium text-slate-500 hover:text-blue-600 transition"
              >
                ← Upload Another
              </button>
            </div>

            <div className="bg-white p-8 md:p-12 rounded-xl shadow-lg border border-slate-100 min-h-[50vh]">
              <article className="prose prose-slate prose-lg max-w-none">
                <ReactMarkdown>{reviewer}</ReactMarkdown>
              </article>
            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="py-6 text-center text-slate-400 text-sm border-t bg-white">
        © {new Date().getFullYear()} LectureReviewer. Built for students.
      </footer>
    </div>
  );
}