/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  FileText, 
  Upload, 
  AlertTriangle, 
  CheckCircle2, 
  Download, 
  Loader2, 
  Plus, 
  X,
  Globe,
  Package,
  ShieldCheck,
  HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { extractTextFromPdf } from './services/pdfParser';
import { analyzeComplianceRisk } from './services/gemini';

interface FileWithStatus {
  file: File;
  id: string;
}

export default function App() {
  const [productType, setProductType] = useState('');
  const [countryOfOrigin, setCountryOfOrigin] = useState('');
  const [placeOfSale, setPlaceOfSale] = useState('');
  const [language, setLanguage] = useState('English');
  const [originDocs, setOriginDocs] = useState<FileWithStatus[]>([]);
  const [saleDocs, setSaleDocs] = useState<FileWithStatus[]>([]);
  const [userQuestions, setUserQuestions] = useState<string[]>(['', '', '', '', '']);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reportRef = useRef<HTMLDivElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'origin' | 'sale') => {
    const files = Array.from(e.target.files || []);
    const newFiles = files.map(f => ({ file: f, id: Math.random().toString(36).substr(2, 9) }));
    
    if (type === 'origin') {
      if (originDocs.length + newFiles.length > 5) {
        setError('Maximum 5 documents allowed for Country of Origin');
        return;
      }
      setOriginDocs([...originDocs, ...newFiles]);
    } else {
      if (saleDocs.length + newFiles.length > 5) {
        setError('Maximum 5 documents allowed for Place of Sale');
        return;
      }
      setSaleDocs([...saleDocs, ...newFiles]);
    }
  };

  const removeFile = (id: string, type: 'origin' | 'sale') => {
    if (type === 'origin') {
      setOriginDocs(originDocs.filter(f => f.id !== id));
    } else {
      setSaleDocs(saleDocs.filter(f => f.id !== id));
    }
  };

  const handleQuestionChange = (index: number, value: string) => {
    const newQuestions = [...userQuestions];
    newQuestions[index] = value;
    setUserQuestions(newQuestions);
  };

  const runAnalysis = async () => {
    if (!productType || !countryOfOrigin || !placeOfSale) {
      setError('Please fill in all basic product information.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const originTexts = await Promise.all(originDocs.map(f => extractTextFromPdf(f.file)));
      const saleTexts = await Promise.all(saleDocs.map(f => extractTextFromPdf(f.file)));

      const result = await analyzeComplianceRisk({
        productType,
        countryOfOrigin,
        originDocsText: originTexts,
        placeOfSale,
        saleDocsText: saleTexts,
        userQuestions: userQuestions.filter(q => q.trim() !== ''),
        language,
      });

      setAnalysisResult(result || 'No analysis generated.');
    } catch (err: any) {
      console.error(err);
      setError('Analysis failed: ' + (err.message || 'Unknown error'));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const downloadPDF = async () => {
    if (!reportRef.current) return;
    
    const canvas = await html2canvas(reportRef.current, {
      scale: 2,
      useCORS: true,
      logging: false,
    });
    
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
    const imgX = (pdfWidth - imgWidth * ratio) / 2;
    const imgY = 10;

    pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth * ratio, imgHeight * ratio);
    pdf.save(`Compliance_Risk_Assessment_${productType.replace(/\s+/g, '_')}.pdf`);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-[#1A1A1A] font-sans p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-emerald-600 mb-2">
              <ShieldCheck size={24} />
              <span className="text-xs font-bold uppercase tracking-widest">Compliance Engine v1.0</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-light tracking-tight leading-none mb-4">
              LatAm FMCG <br />
              <span className="font-semibold italic">Risk Assessor</span>
            </h1>
            <p className="text-zinc-500 max-w-md">
              AI-driven supply chain compliance logic for the Latin American market.
            </p>
          </div>
          <div className="flex gap-4">
            {analysisResult && (
              <button 
                onClick={downloadPDF}
                className="flex items-center gap-2 bg-white border border-zinc-200 px-6 py-3 rounded-2xl hover:bg-zinc-50 transition-colors shadow-sm"
              >
                <Download size={18} />
                <span className="font-medium">Export PDF</span>
              </button>
            )}
            <button 
              onClick={() => {
                setAnalysisResult(null);
                setProductType('');
                setCountryOfOrigin('');
                setPlaceOfSale('');
                setOriginDocs([]);
                setSaleDocs([]);
                setUserQuestions(['', '', '', '', '']);
              }}
              className="flex items-center gap-2 bg-zinc-900 text-white px-6 py-3 rounded-2xl hover:bg-zinc-800 transition-colors shadow-lg"
            >
              <Plus size={18} />
              <span className="font-medium">New Assessment</span>
            </button>
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Input Section */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-white p-6 rounded-3xl shadow-sm border border-zinc-100">
              <div className="flex items-center gap-2 mb-6 text-zinc-400">
                <Package size={18} />
                <h2 className="text-xs font-bold uppercase tracking-widest">Product Details</h2>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase mb-1 ml-1">Product Type</label>
                  <input 
                    type="text" 
                    value={productType}
                    onChange={(e) => setProductType(e.target.value)}
                    placeholder="e.g. Packaged Snacks, Beverages"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 uppercase mb-1 ml-1">Origin</label>
                    <input 
                      type="text" 
                      value={countryOfOrigin}
                      onChange={(e) => setCountryOfOrigin(e.target.value)}
                      placeholder="Country"
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 uppercase mb-1 ml-1">Place of Sale</label>
                    <input 
                      type="text" 
                      value={placeOfSale}
                      onChange={(e) => setPlaceOfSale(e.target.value)}
                      placeholder="LatAm Country"
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase mb-1 ml-1">Output Language</label>
                  <select 
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all appearance-none cursor-pointer"
                  >
                    <option value="English">English</option>
                    <option value="Spanish (Spain)">Spanish (Spain)</option>
                    <option value="Spanish (Latin America)">Spanish (Latin America)</option>
                  </select>
                </div>
              </div>
            </section>

            <section className="bg-white p-6 rounded-3xl shadow-sm border border-zinc-100">
              <div className="flex items-center gap-2 mb-6 text-zinc-400">
                <Upload size={18} />
                <h2 className="text-xs font-bold uppercase tracking-widest">Compliance Documents</h2>
              </div>

              <div className="space-y-6">
                {/* Origin Docs */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase mb-2 ml-1">Country of Origin (Max 5)</label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {originDocs.map(f => (
                      <div key={f.id} className="flex items-center gap-2 bg-zinc-100 px-3 py-1.5 rounded-lg text-sm">
                        <FileText size={14} className="text-zinc-500" />
                        <span className="truncate max-w-[100px]">{f.file.name}</span>
                        <button onClick={() => removeFile(f.id, 'origin')} className="text-zinc-400 hover:text-red-500">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <label className="flex items-center justify-center gap-2 w-full border-2 border-dashed border-zinc-200 rounded-xl p-4 cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/50 transition-all">
                    <Plus size={18} className="text-zinc-400" />
                    <span className="text-sm font-medium text-zinc-500">Add Origin PDF</span>
                    <input type="file" accept=".pdf" multiple className="hidden" onChange={(e) => handleFileUpload(e, 'origin')} />
                  </label>
                </div>

                {/* Sale Docs */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase mb-2 ml-1">Place of Sale (Max 5)</label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {saleDocs.map(f => (
                      <div key={f.id} className="flex items-center gap-2 bg-zinc-100 px-3 py-1.5 rounded-lg text-sm">
                        <FileText size={14} className="text-zinc-500" />
                        <span className="truncate max-w-[100px]">{f.file.name}</span>
                        <button onClick={() => removeFile(f.id, 'sale')} className="text-zinc-400 hover:text-red-500">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <label className="flex items-center justify-center gap-2 w-full border-2 border-dashed border-zinc-200 rounded-xl p-4 cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/50 transition-all">
                    <Plus size={18} className="text-zinc-400" />
                    <span className="text-sm font-medium text-zinc-500">Add Sale PDF</span>
                    <input type="file" accept=".pdf" multiple className="hidden" onChange={(e) => handleFileUpload(e, 'sale')} />
                  </label>
                </div>
              </div>
            </section>

            <section className="bg-white p-6 rounded-3xl shadow-sm border border-zinc-100">
              <div className="flex items-center gap-2 mb-6 text-zinc-400">
                <HelpCircle size={18} />
                <h2 className="text-xs font-bold uppercase tracking-widest">Top 5 Questions</h2>
              </div>
              <div className="space-y-3">
                {userQuestions.map((q, i) => (
                  <div key={i} className="flex gap-3 items-center">
                    <span className="text-xs font-bold text-zinc-300 w-4">{i + 1}</span>
                    <input 
                      type="text" 
                      value={q}
                      onChange={(e) => handleQuestionChange(i, e.target.value)}
                      placeholder="Ask about specific compliance risks..."
                      className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>
                ))}
              </div>
            </section>

            <button 
              onClick={runAnalysis}
              disabled={isAnalyzing}
              className="w-full bg-emerald-600 text-white py-4 rounded-3xl font-bold text-lg shadow-xl shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-3"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="animate-spin" />
                  Analyzing Compliance...
                </>
              ) : (
                <>
                  <Globe size={20} />
                  Generate Risk Assessment
                </>
              )}
            </button>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3 bg-red-50 text-red-600 p-4 rounded-2xl border border-red-100 text-sm"
              >
                <AlertTriangle size={18} />
                {error}
              </motion.div>
            )}
          </div>

          {/* Result Section */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {analysisResult ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white rounded-[2rem] shadow-xl border border-zinc-100 overflow-hidden flex flex-col h-full"
                >
                  <div className="p-8 border-b border-zinc-100 bg-zinc-50/50 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="bg-emerald-100 p-2 rounded-xl text-emerald-600">
                        <CheckCircle2 size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg">Assessment Complete</h3>
                        <p className="text-xs text-zinc-500 uppercase tracking-widest font-semibold">Generated on {new Date().toLocaleDateString()}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-8 overflow-y-auto max-h-[800px] prose prose-zinc prose-emerald max-w-none" ref={reportRef}>
                    <div className="mb-8 pb-8 border-b border-zinc-100">
                      <h2 className="text-3xl font-bold mb-2">{productType}</h2>
                      <div className="flex gap-4 text-sm text-zinc-500">
                        <span className="flex items-center gap-1"><Globe size={14} /> {countryOfOrigin}</span>
                        <span className="text-zinc-300">|</span>
                        <span className="flex items-center gap-1"><Package size={14} /> {placeOfSale}</span>
                      </div>
                    </div>
                    <Markdown>{analysisResult}</Markdown>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full min-h-[600px] border-2 border-dashed border-zinc-200 rounded-[2rem] flex flex-col items-center justify-center text-zinc-400 p-12 text-center"
                >
                  <div className="bg-zinc-100 p-6 rounded-full mb-6">
                    <ShieldCheck size={48} className="text-zinc-300" />
                  </div>
                  <h3 className="text-xl font-medium text-zinc-500 mb-2">Ready for Assessment</h3>
                  <p className="max-w-xs text-sm">Fill in the product details and upload compliance documents to start the AI-powered risk analysis.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>

        {/* Footer */}
        <footer className="mt-20 pt-8 border-t border-zinc-200 flex flex-col md:flex-row justify-between items-center gap-4 text-zinc-400 text-xs font-medium uppercase tracking-widest">
          <div>© 2026 LatAm Compliance Engine</div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-zinc-600 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-zinc-600 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-zinc-600 transition-colors">Documentation</a>
          </div>
        </footer>
      </div>
    </div>
  );
}
