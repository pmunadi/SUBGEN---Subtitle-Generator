
import React, { useState, useCallback, useRef } from 'react';
import { SubtitleSegment, OutputFormat, Language } from './types';
import { parseCapCutJson, convertSubtitles, downloadFile } from './utils';
import { translateSubtitles } from './geminiService';

const App: React.FC = () => {
  // State
  const [rawSegments, setRawSegments] = useState<SubtitleSegment[]>([]);
  const [outputContent, setOutputContent] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [format, setFormat] = useState<OutputFormat>('srt');
  const [targetLang, setTargetLang] = useState<Language>(Language.ENGLISH);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // File Upload Handlers
  const handleFileUpload = (file: File) => {
    if (!file) return;
    setError(null);
    setLoading(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        const segments = parseCapCutJson(json);
        if (segments.length === 0) {
          setError("No text segments found in this file. Make sure it's a valid CapCut draft JSON.");
        }
        setRawSegments(segments);
        setOutputContent(''); // Reset output on new upload
      } catch (err) {
        setError("Invalid JSON file format.");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsText(file);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  // Action Handlers
  const handleGenerate = () => {
    if (rawSegments.length === 0) {
      setError("Please upload a file first.");
      return;
    }
    const result = convertSubtitles(rawSegments, format);
    setOutputContent(result);
  };

  const handleTranslate = async () => {
    if (rawSegments.length === 0) {
      setError("Please upload a file first.");
      return;
    }
    setLoading(true);
    try {
      const translated = await translateSubtitles(rawSegments, targetLang);
      setRawSegments(translated);
      const result = convertSubtitles(translated, format);
      setOutputContent(result);
    } catch (err) {
      setError("Translation failed. Please check your API key.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!outputContent) return;
    const extension = format === 'srt' ? 'srt' : 'txt';
    downloadFile(outputContent, `subtitle_${new Date().getTime()}.${extension}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-8 py-6 flex flex-col items-center">
        <h1 className="text-4xl font-extrabold text-purple-600 tracking-tight">SUBGEN</h1>
        <p className="text-slate-500 font-medium mt-1">CapCut Subtitle Generator</p>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8 grid grid-cols-1 md:grid-cols-[1fr,180px,1fr] gap-6">
        
        {/* Left Panel: Upload & Extraction */}
        <section className="flex flex-col gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <i className="fas fa-file-import text-purple-500"></i>
              Source Panel
            </h2>

            {/* Path Info */}
            <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600 mb-4 border border-slate-100 font-mono space-y-2">
              <p><strong className="text-purple-600">Win:</strong> C:\Users\user\AppData\Local\CapCut\User Data\Projects\com.lveditor.draft\draft_content</p>
              <p><strong className="text-purple-600">Mac:</strong> /Users/user/Movies/CapCut/User Data/Projects/com.lveditor.draft/draft_info.json</p>
            </div>

            {/* Dropzone */}
            <div 
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-3
                ${isDragging ? 'border-purple-500 bg-purple-50 scale-[1.01]' : 'border-slate-300 hover:border-purple-400 hover:bg-slate-50'}`}
            >
              <i className={`fas fa-cloud-upload-alt text-3xl ${isDragging ? 'text-purple-600' : 'text-slate-400'}`}></i>
              <div className="space-y-1">
                <p className="font-semibold text-slate-700">Choose File or Drag & Drop</p>
                <p className="text-xs text-slate-400">Select CapCut JSON Draft File</p>
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept=".json"
                onChange={(e) => e.target.files && handleFileUpload(e.target.files[0])}
              />
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100 flex items-center gap-2">
                <i className="fas fa-exclamation-circle"></i>
                {error}
              </div>
            )}

            {/* Raw Extraction Preview */}
            <div className="mt-6 flex-1 flex flex-col">
              <label className="text-sm font-semibold text-slate-500 mb-2">Extracted Content Preview</label>
              <div className="flex-1 bg-slate-50 rounded-lg border border-slate-200 overflow-hidden relative min-h-[300px]">
                {loading ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 z-10">
                    <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin"></div>
                    <p className="text-sm text-purple-600 mt-2 font-medium">Processing...</p>
                  </div>
                ) : null}
                <textarea 
                  className="w-full h-full p-4 text-sm font-mono bg-transparent border-none resize-none focus:ring-0 custom-scrollbar"
                  readOnly
                  placeholder="Extracted subtitles will appear here..."
                  value={rawSegments.map(s => `[${s.id.slice(0, 4)}] ${s.text}`).join('\n')}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Middle Column: Controls */}
        <section className="flex flex-col items-center justify-center gap-6 py-10">
          <div className="bg-white p-4 rounded-2xl shadow-lg border border-slate-200 flex flex-col gap-4 w-full">
            <button 
              onClick={handleGenerate}
              disabled={loading || rawSegments.length === 0}
              className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white font-bold py-4 px-6 rounded-xl transition-all shadow-md active:scale-95 flex flex-col items-center gap-1"
            >
              <i className="fas fa-bolt text-lg"></i>
              <span>GENERATE</span>
            </button>

            <div className="h-px bg-slate-200 w-full my-2"></div>

            <div className="space-y-3">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block text-center">Translation</label>
              <select 
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value as Language)}
                className="w-full bg-slate-100 border-none rounded-lg p-2 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-purple-400"
              >
                <option value={Language.ENGLISH}>to English</option>
                <option value={Language.INDONESIAN}>to Indonesian</option>
              </select>
              <button 
                onClick={handleTranslate}
                disabled={loading || rawSegments.length === 0}
                className="w-full bg-white border-2 border-purple-500 text-purple-600 hover:bg-purple-50 disabled:border-slate-300 disabled:text-slate-400 font-bold py-3 px-6 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <i className="fas fa-language"></i>
                <span>TRANSLATE</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Panel: Output & Save */}
        <section className="flex flex-col gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <i className="fas fa-file-export text-purple-500"></i>
              Output Panel
            </h2>

            {/* Simplified Format Selection */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              {(['srt', 'txt'] as OutputFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setFormat(fmt)}
                  className={`py-2 px-1 text-sm font-bold rounded-lg transition-all border
                    ${format === fmt 
                      ? 'bg-purple-600 border-purple-600 text-white shadow-sm' 
                      : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'}`}
                >
                  {fmt === 'srt' ? '.SRT' : '.TXT'}
                </button>
              ))}
            </div>

            {/* Output Preview */}
            <div className="flex-1 bg-slate-900 rounded-lg overflow-hidden relative min-h-[300px]">
              <textarea 
                className="w-full h-full p-4 text-sm font-mono text-emerald-400 bg-transparent border-none resize-none focus:ring-0 custom-scrollbar"
                readOnly
                placeholder="Final result preview..."
                value={outputContent}
              />
            </div>

            {/* Save Button */}
            <button 
              onClick={handleSave}
              disabled={!outputContent}
              className="mt-6 w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 text-white font-bold py-4 px-6 rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
            >
              <i className="fas fa-save"></i>
              <span>SAVE AS {format === 'srt' ? '.SRT' : '.TXT'}</span>
            </button>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-slate-400 text-xs border-t border-slate-200 bg-white">
        &copy; {new Date().getFullYear()} SUBGEN Workflow Accelerator. Efficiency for Creators.
      </footer>
    </div>
  );
};

export default App;
