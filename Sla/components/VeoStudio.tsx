import React, { useState } from 'react';
import { Video, Loader2, Play } from 'lucide-react';
import { generateVeoVideo } from '../services/geminiService';

const VeoStudio: React.FC = () => {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [error, setError] = useState<string|null>(null);

  const handleGenerate = async () => {
    if (!prompt) return;
    setIsGenerating(true);
    setError(null);
    setVideoUrl(null);

    try {
      const url = await generateVeoVideo(prompt, aspectRatio);
      if (url) {
        setVideoUrl(url);
      } else {
        setError("Failed to generate video. Please try again.");
      }
    } catch (err) {
      setError("An error occurred. Ensure you have selected a valid paid API key.");
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="p-8 h-full bg-slate-50 flex flex-col items-center overflow-y-auto">
      <div className="max-w-3xl w-full">
        <header className="mb-8 text-center">
          <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-900/20">
            <Video className="text-white" size={32} />
          </div>
          <h2 className="text-3xl font-bold text-slate-900">Veo Video Studio</h2>
          <p className="text-slate-500 mt-2">Generate training materials or visual aids instantly.</p>
        </header>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-8">
            <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">Video Prompt</label>
                <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe the video you want to create (e.g., 'A professional call center agent smiling and talking on a headset in a modern office')"
                    className="w-full h-32 p-4 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-primary outline-none resize-none"
                />
            </div>
            
            <div className="flex items-center justify-between">
                <div className="flex gap-4">
                    <button 
                        onClick={() => setAspectRatio('16:9')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium border ${aspectRatio === '16:9' ? 'bg-slate-100 border-slate-900 text-slate-900' : 'border-slate-200 text-slate-500'}`}
                    >
                        Landscape (16:9)
                    </button>
                    <button 
                        onClick={() => setAspectRatio('9:16')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium border ${aspectRatio === '9:16' ? 'bg-slate-100 border-slate-900 text-slate-900' : 'border-slate-200 text-slate-500'}`}
                    >
                        Portrait (9:16)
                    </button>
                </div>
                <button
                    onClick={handleGenerate}
                    disabled={isGenerating || !prompt}
                    className="bg-brand-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition"
                >
                    {isGenerating ? <Loader2 className="animate-spin" size={20} /> : <Video size={20} />}
                    {isGenerating ? 'Generating...' : 'Generate Video'}
                </button>
            </div>
            
            {error && (
                <div className="mt-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
                    {error}
                </div>
            )}
        </div>

        {videoUrl && (
            <div className="bg-black rounded-2xl overflow-hidden shadow-2xl mx-auto border-4 border-slate-900" style={{ maxWidth: aspectRatio === '16:9' ? '100%' : '360px' }}>
                <video controls autoPlay loop className="w-full h-auto block">
                    <source src={videoUrl} type="video/mp4" />
                    Your browser does not support the video tag.
                </video>
            </div>
        )}
        
        {isGenerating && !videoUrl && (
             <div className="text-center py-12">
                 <div className="inline-block relative">
                     <div className="w-16 h-16 border-4 border-slate-200 border-t-brand-primary rounded-full animate-spin"></div>
                 </div>
                 <p className="mt-4 text-slate-500 font-medium">Creating your video with Veo...</p>
                 <p className="text-xs text-slate-400">This may take a few moments.</p>
             </div>
        )}
      </div>
    </div>
  );
};

export default VeoStudio;