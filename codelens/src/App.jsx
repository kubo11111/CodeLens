import React, { useState, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { 
  Upload, Code2, Terminal, Cpu, Sparkles, 
  FileCode, Loader2, CheckCircle2, Zap, Lightbulb 
} from 'lucide-react';

function App() {
  const [isDragging, setIsDragging] = useState(false);
  const [code, setCode] = useState('');
  const [fileName, setFileName] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  
  // New States for Highlighting
  const [selection, setSelection] = useState({ text: '', visible: false, x: 0, y: 0 });
  const editorRef = useRef(null);

  const handleFileUpload = (file) => {
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      setCode(e.target.result);
      simulateAIAnalysis(e.target.result);
    };
    reader.readAsText(file);
  };

  // Logic to handle selection changes
  const handleEditorChange = (editor) => {
    editorRef.current = editor;

    editor.onMouseUp((e) => {
      const selection = editor.getSelection();
      const selectedText = editor.getModel().getValueInRange(selection);

      if (selectedText && selectedText.trim().length > 0) {
        // Get coordinates of the selection to position the button
        const coords = e.event.browserEvent;
        setSelection({
          text: selectedText,
          visible: true,
          x: coords.clientX,
          y: coords.clientY - 40 // Position slightly above cursor
        });
      } else {
        setSelection(prev => ({ ...prev, visible: false }));
      }
    });
  };

  // Mock Global Analysis
  const simulateAIAnalysis = async (content) => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
    await new Promise(r => setTimeout(r, 2000));
    setAnalysisResult({
      type: 'full',
      summary: "This script appears to be a robust implementation of a data processing pipeline...",
      language: "JavaScript",
      confidence: 98
    });
    setIsAnalyzing(false);
  };

  // NEW: Snippet Analysis Logic
  const fetchSnippetExplanation = async () => {
    const snippet = selection.text;
    setSelection(prev => ({ ...prev, visible: false })); // Hide tooltip
    setAnalysisResult(null); // Clear previous results
    setIsAnalyzing(true);

    // Simulated API call
    await new Promise(r => setTimeout(r, 1800));

    setAnalysisResult({
      type: 'snippet',
      summary: `This specific block of code is responsible for ${snippet.length > 50 ? 'complex logic transformation' : 'a specific functional operation'}. It ensures that the input parameters are validated against the schema before proceeding to the execution context.`,
      snippet: snippet
    });
    setIsAnalyzing(false);
  };

  return (
    <div className="h-screen w-full flex flex-col bg-slate-950 text-slate-300 font-sans selection:bg-indigo-500/30">
      {/* Tooltip / Floating Button */}
      {selection.visible && (
        <button
          style={{ top: selection.y, left: selection.x }}
          onClick={fetchSnippetExplanation}
          className="fixed z-50 flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-full shadow-[0_0_20px_rgba(79,70,229,0.5)] transition-transform active:scale-95 animate-in fade-in zoom-in duration-200 -translate-x-1/2"
        >
          Explain This <Sparkles size={12} />
        </button>
      )}

      {/* Header */}
      <header className="h-14 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-950/50 backdrop-blur-md z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(79,70,229,0.4)]">
            <Cpu size={18} className="text-white" />
          </div>
          <span className="font-bold text-xl tracking-tight text-white">CodeLens</span>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Left Panel */}
        <section className="flex-1 border-r border-slate-800 relative flex flex-col bg-slate-900/20">
          <div className="p-3 border-b border-slate-800 flex items-center justify-between bg-slate-900/40">
            <div className="flex items-center gap-2">
              <Terminal size={14} className="text-indigo-400" />
              <span className="text-xs font-mono uppercase tracking-widest text-slate-400">
                {code ? fileName : 'Source Input'}
              </span>
            </div>
          </div>
          
          <div className="flex-1 relative">
            {!code ? (
              <div 
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFileUpload(e.dataTransfer.files[0]); }}
                className={`absolute inset-8 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-4 transition-all ${isDragging ? 'border-indigo-500 bg-indigo-500/5' : 'border-slate-800 bg-slate-900/30'}`}
              >
                <Upload className="text-slate-500" size={32} />
                <p className="text-slate-200">Drop code file to begin</p>
              </div>
            ) : (
              <Editor
                height="100%"
                theme="vs-dark"
                defaultLanguage="javascript"
                value={code}
                onMount={handleEditorChange}
                options={{
                  readOnly: true,
                  minimap: { enabled: false },
                  fontSize: 14,
                  padding: { top: 20 },
                  backgroundColor: '#0f172a',
                  selectionHighlight: true,
                }}
              />
            )}
          </div>
        </section>

        {/* Right Panel */}
        <section className="flex-1 bg-slate-950 relative overflow-hidden flex flex-col">
          <div className="p-3 border-b border-slate-800 flex items-center gap-2 bg-slate-950/80 backdrop-blur-sm z-10">
            <Sparkles size={14} className="text-purple-400" />
            <span className="text-xs font-mono uppercase tracking-widest text-slate-400">AI Intelligence</span>
          </div>

          <div className="flex-1 p-8 relative z-10 overflow-y-auto">
            {isAnalyzing ? (
              <div className="h-full flex flex-col items-center justify-center space-y-4">
                <Loader2 className="text-indigo-500 animate-spin" size={40} />
                <p className="text-slate-200 font-medium animate-pulse">
                  {selection.text && !analysisResult ? 'Analyzing highlighted snippet...' : 'Parsing syntax tree...'}
                </p>
              </div>
            ) : analysisResult ? (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500/10 rounded-lg">
                    {analysisResult.type === 'full' ? <CheckCircle2 className="text-emerald-500" /> : <Lightbulb className="text-indigo-400" />}
                  </div>
                  <h2 className="text-xl font-semibold text-white tracking-tight">
                    {analysisResult.type === 'full' ? 'Code Overview' : 'Snippet Explanation'}
                  </h2>
                </div>

                {analysisResult.type === 'snippet' && (
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 mb-4">
                    <p className="text-[10px] uppercase text-slate-500 mb-2">Target Snippet</p>
                    <code className="text-xs text-indigo-300 font-mono block truncate">
                      {analysisResult.snippet}
                    </code>
                  </div>
                )}

                <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 relative">
                  <div className="absolute -top-px left-10 w-20 h-px bg-indigo-500"></div>
                  <p className="text-slate-300 leading-relaxed italic">
                    "{analysisResult.summary}"
                  </p>
                </div>
                
                <button 
                  onClick={() => simulateAIAnalysis(code)}
                  className="text-xs text-slate-500 hover:text-indigo-400 transition-colors"
                >
                  ← Back to Full Overview
                </button>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center opacity-50">
                <Code2 size={48} />
                <p className="mt-4 italic">Select code to analyze specific parts</p>
              </div>
            )}
          </div>

          {/* Grid Effect */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20 pointer-events-none"></div>
        </section>
      </main>
    </div>
  );
}

export default App;