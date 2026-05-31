import React, { useState, useRef } from 'react';
import Editor from '@monaco-editor/react';
import ReactMarkdown from 'react-markdown';
import { 
  Upload, Code2, Terminal, Cpu, Sparkles, 
  Loader2, Zap, Lightbulb, ShieldAlert, 
  Rocket, ChevronLeft, AlertCircle, RefreshCcw
} from 'lucide-react';

function App() {
  const [code, setCode] = useState('');
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisData, setAnalysisData] = useState(null);
  const [activeTab, setActiveTab] = useState('explanation');
  
  // New Error States
  const [error, setError] = useState(null);
  const [isFatalError, setIsFatalError] = useState(false);

  const [selection, setSelection] = useState({ text: '', visible: false, x: 0, y: 0, range: null });

  const editorRef = useRef(null);
  const decorationsRef = useRef([]);
  const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

  const triggerAnalysis = async (content, type = 'snippet') => {
    // Prevent execution if analyzing or if daily limit was already hit
    if (isAnalyzing || isFatalError) return;
    if (!content || content.trim().length < 5) return;
    if (!API_KEY) {
      setError("API Key missing from environment variables.");
      return;
    }

    setIsAnalyzing(true);
    setError(null); 
    setAnalysisData(null);
    setSelection(prev => ({ ...prev, visible: false }));

    if (type === 'snippet' && editorRef.current && selection.range) {
      decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, [
        {
          range: selection.range,
          options: { isWholeLine: false, className: 'bg-indigo-500/20 border-b-2 border-indigo-500' }
        }
      ]);
    }

    try {
      const NATIVE_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;

      const response = await fetch(NATIVE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Expert Senior Dev analysis. Format: JSON only (no blocks). Keys: 'explanation', 'security', 'optimization'. Markdown values. Content: ${content}`
            }]
          }],
          generationConfig: { responseMimeType: "application/json" }
        })
      });

      if (!response.ok) {
        let errorMessage = `Error ${response.status}: ${response.statusText}`;
        
        try {
          const errorJson = await response.json();
          if (errorJson.error?.message) {
            errorMessage = errorJson.error.message;
          }
        } catch (e) {}

        // --- SMART ERROR PARSING ---
        const lowerMsg = errorMessage.toLowerCase();
        const isDailyLimit = lowerMsg.includes('requests per day') || lowerMsg.includes('limit: 0');
        
        if (isDailyLimit) {
          setIsFatalError(true);
          throw new Error("DAILY_LIMIT_REACHED");
        }
        
        throw new Error(errorMessage);
      }

      const data = await response.json();
      const result = JSON.parse(data.candidates[0].content.parts[0].text);
      
      setAnalysisData({
        source: type,
        text: type === 'snippet' ? content : '',
        ...result
      });

    } catch (err) {
      setError(err.message);
      console.error("Gemini API Error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetAnalysis = () => {
    setAnalysisData(null);
    setError(null);
    setIsFatalError(false); // Allow trying again if they fix the key
    if (editorRef.current) {
      decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, []);
    }
  };

  const onDropFile = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    setFileName(file.name);
    resetAnalysis();
    const reader = new FileReader();
    reader.onload = (event) => setCode(event.target.result);
    reader.readAsText(file);
  };

  const onEditorMount = (editor) => {
    editorRef.current = editor;
    editor.onMouseUp((e) => {
      if (isFatalError) return; // Hide selection tooltip if locked
      const selectionObj = editor.getSelection();
      const selectedText = editor.getModel()?.getValueInRange(selectionObj);
      if (selectedText && selectedText.trim().length > 5) {
        const coords = e.event.browserEvent;
        setSelection({
          text: selectedText,
          visible: true,
          x: coords.clientX,
          y: coords.clientY - 40,
          range: selectionObj
        });
      } else {
        setSelection(prev => ({ ...prev, visible: false }));
      }
    });
  };

  return (
    <div className="h-screen w-full flex flex-col bg-slate-950 text-slate-300 font-sans selection:bg-indigo-500/40">
      
      {/* Suppress Tooltip if Fatal Error exists */}
      {selection.visible && !isAnalyzing && !isFatalError && (
        <button
          style={{ top: selection.y, left: selection.x }}
          onClick={() => triggerAnalysis(selection.text, 'snippet')}
          className="fixed z-50 flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-full shadow-2xl animate-in fade-in zoom-in -translate-x-1/2"
        >
          Explain Selection <Sparkles size={14} />
        </button>
      )}

      <header className="h-14 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-950/80 backdrop-blur-md z-20">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Cpu size={18} className="text-white" />
          </div>
          <span className="font-bold text-xl text-white tracking-tighter uppercase italic">CodeLens</span>
        </div>
        
        <div className="flex items-center gap-4">
          {code && !analysisData && !isAnalyzing && (
            <button 
              disabled={isFatalError}
              onClick={() => triggerAnalysis(code, 'full')}
              className={`text-xs px-4 py-2 rounded-full font-bold transition-all flex items-center gap-2 shadow-lg ${isFatalError ? 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-50' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/20'}`}
            >
              <Zap size={14} /> {isFatalError ? 'Analysis Locked' : 'Analyze Full File'}
            </button>
          )}
          {(analysisData || error) && (
            <button onClick={resetAnalysis} className="text-xs text-slate-500 hover:text-white flex items-center gap-1 transition-colors">
              <ChevronLeft size={14} /> {isFatalError ? 'Clear & Change API Key' : 'New Analysis'}
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        <section className="flex-1 border-r border-slate-800 relative flex flex-col bg-slate-900/10">
          <div className="p-2 px-4 border-b border-slate-800 flex items-center gap-2 bg-slate-950/40 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
            <Terminal size={12} className="text-indigo-400" /> {fileName || 'Ready'}
          </div>
          <div className="flex-1 relative">
            {!code ? (
              <div 
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDropFile}
                className={`absolute inset-10 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center gap-4 transition-all duration-300 ${isDragging ? 'border-indigo-500 bg-indigo-500/10 scale-95' : 'border-slate-800 bg-slate-900/20'}`}
              >
                <Upload size={40} className="text-slate-700" />
                <p className="text-slate-500 font-medium">Drop code file to start</p>
              </div>
            ) : (
              <Editor
                height="100%"
                theme="vs-dark"
                defaultLanguage="javascript"
                value={code}
                onMount={onEditorMount}
                options={{ readOnly: true, minimap: { enabled: false }, fontSize: 14, backgroundColor: '#020617' }}
              />
            )}
          </div>
        </section>

        <section className="w-[480px] bg-slate-950 flex flex-col border-l border-slate-800 relative">
          {analysisData && !isAnalyzing && (
            <div className="flex border-b border-slate-800 bg-slate-900/30 p-1">
              {['explanation', 'security', 'optimization'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-2 text-xs font-medium rounded-md capitalize ${activeTab === tab ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  {tab}
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 p-6 overflow-y-auto">
            {error && (
              <div className={`p-5 border rounded-2xl flex gap-4 animate-in slide-in-from-top-4 duration-300 ${isFatalError ? 'bg-red-500/10 border-red-500/50 text-red-200' : 'bg-orange-500/10 border-orange-500/50 text-orange-200'}`}>
                <AlertCircle size={24} className={`shrink-0 ${isFatalError ? 'text-red-500' : 'text-orange-500'}`} /> 
                <div className="overflow-hidden">
                  <p className="font-bold uppercase text-[10px] tracking-tighter mb-1 opacity-80">
                    {isFatalError ? 'Fatal Quota Limit Reached' : 'API Connection Issue'}
                  </p>
                  <p className="text-sm leading-relaxed font-medium">
                    {error === "DAILY_LIMIT_REACHED" 
                      ? "Daily Free Tier Limit Exhausted! Waiting will not help. Please update your VITE_GEMINI_API_KEY in .env.local to continue working today."
                      : error}
                  </p>
                  {isFatalError && (
                    <div className="mt-4 flex items-center gap-2 text-[10px] bg-red-500/20 w-fit px-2 py-1 rounded border border-red-500/30">
                      <RefreshCcw size={10} /> Restart your dev server after updating .env.local
                    </div>
                  )}
                </div>
              </div>
            )}

            {isAnalyzing ? (
              <div className="h-full flex flex-col items-center justify-center space-y-4">
                <Loader2 className="text-indigo-500 animate-spin" size={40} />
                <p className="text-slate-500 text-xs font-mono uppercase animate-pulse">Consulting Gemini...</p>
              </div>
            ) : analysisData ? (
              <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                <article className="prose prose-invert prose-slate max-w-none prose-pre:bg-slate-900 prose-pre:border prose-pre:border-slate-800">
                  <ReactMarkdown>{analysisData[activeTab]}</ReactMarkdown>
                </article>
              </div>
            ) : !error && (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-20 px-10">
                <Code2 size={48} className="mb-4" />
                <p className="text-sm italic">Analyze code to see details.</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;