import React, { useState, useEffect, useRef } from 'react';
import { useHackathon } from '../context/HackathonContext';
import { 
  Sparkles, 
  Send, 
  X, 
  RotateCcw, 
  Copy, 
  Check, 
  User, 
  ExternalLink, 
  Key, 
  SlidersHorizontal,
  ChevronDown,
  Info
} from 'lucide-react';
import { generateLocalInsights, queryGeminiAPI, type AIResponse } from '../utils/aiAssistantEngine';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  applicantIds?: string[];
  suggestedPrompts?: string[];
  actionLink?: {
    tab?: string;
    label: string;
  };
}

const API_KEY_STORAGE = 'hackathon_gemini_api_key';

export const AIChatAssistant: React.FC<{ isOpen?: boolean; onClose?: () => void }> = () => {
  const { applicants, setSelectedApplicantId, setActiveTab } = useHackathon();

  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    return [
      {
        id: 'welcome',
        sender: 'assistant',
        text: `### 👋 Welcome to the Hackathon AI Intelligence Assistant!\n\nI can analyze your **live candidate database**, compute real-time selection metrics, track diversity representation, estimate logistics requirements, and highlight anomalies for the **Northern Ghana Innovation Hackathon 2026**.\n\nTry clicking any of the instant insight prompts below or type your own question!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedPrompts: [
          '📊 Executive MIS Overview',
          '🏆 Top 5 Candidates by Score',
          '👩‍💼 Female Inclusion & GESI Report',
          '🏨 Logistics & Accommodation Headcount',
          '🤝 Unmatched Tech Talents for Teams',
          '🌱 Thematic Tracks Breakdown',
          '⚠️ Flagged Applications & Audit'
        ]
      }
    ];
  });

  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(API_KEY_STORAGE) || '');
  const [tempApiKey, setTempApiKey] = useState(apiKey);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && !isMinimized) {
      scrollToBottom();
      inputRef.current?.focus();
    }
  }, [isOpen, isMinimized, messages]);

  const handleSend = async (queryText?: string) => {
    const textToSend = (queryText || inputText).trim();
    if (!textToSend || isLoading) return;

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!queryText) setInputText('');
    setIsLoading(true);

    try {
      if (apiKey && apiKey.trim().length > 10) {
        // Use Gemini API if configured
        try {
          const geminiText = await queryGeminiAPI(apiKey.trim(), textToSend, applicants);
          const aiMessage: ChatMessage = {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            text: geminiText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            suggestedPrompts: [
              '🏆 Top 5 Candidates',
              '👩‍💼 Female Leadership',
              '🏨 Accommodation Headcount'
            ]
          };
          setMessages((prev) => [...prev, aiMessage]);
        } catch (apiErr: unknown) {
          console.warn('Gemini API call failed, falling back to local engine:', apiErr);
          const fallback: AIResponse = generateLocalInsights(textToSend, applicants);
          const aiMessage: ChatMessage = {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            text: `*(Gemini API returned an error, switched to instant local intelligence engine)*\n\n` + fallback.text,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            applicantIds: fallback.applicantIds,
            suggestedPrompts: fallback.suggestedPrompts,
            actionLink: fallback.actionLink
          };
          setMessages((prev) => [...prev, aiMessage]);
        }
      } else {
        // Fast local real-time analytical engine
        // Add a slight realistic micro-pause for smooth UI feel
        await new Promise((r) => setTimeout(r, 200));
        const insight: AIResponse = generateLocalInsights(textToSend, applicants);
        const aiMessage: ChatMessage = {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: insight.text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          applicantIds: insight.applicantIds,
          suggestedPrompts: insight.suggestedPrompts,
          actionLink: insight.actionLink
        };
        setMessages((prev) => [...prev, aiMessage]);
      }
    } catch (err: unknown) {
      console.error(err);
      const errorMessage: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        text: 'Sorry, I encountered an issue while processing your request. Please try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveApiKey = () => {
    setApiKey(tempApiKey);
    if (tempApiKey.trim()) {
      localStorage.setItem(API_KEY_STORAGE, tempApiKey.trim());
    } else {
      localStorage.removeItem(API_KEY_STORAGE);
    }
    setShowSettings(false);
  };

  const handleApplicantClick = (appId: string) => {
    setSelectedApplicantId(appId);
  };

  const handleActionLink = (tab?: string) => {
    if (tab) {
      setActiveTab(tab);
    }
  };

  // Render markdown helper for chat messages
  const renderFormattedText = (raw: string) => {
    const lines = raw.split('\n');
    return lines.map((line, idx) => {
      // Table row
      if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
        return (
          <div key={idx} className="ai-table-row font-mono text-xs py-0.5 overflow-x-auto">
            {line}
          </div>
        );
      }
      // H3
      if (line.startsWith('### ')) {
        return <h4 key={idx} className="font-bold text-emerald-400 text-sm mt-2 mb-1">{line.replace('### ', '')}</h4>;
      }
      // H4
      if (line.startsWith('#### ')) {
        return <h5 key={idx} className="font-semibold text-slate-200 text-xs mt-2 mb-0.5">{line.replace('#### ', '')}</h5>;
      }
      // Blockquote
      if (line.startsWith('> ')) {
        return (
          <div key={idx} className="border-l-2 border-emerald-500 bg-slate-900/60 pl-2 py-1 my-1 text-xs text-slate-300 italic rounded-r">
            {line.replace('> ', '')}
          </div>
        );
      }
      // Bullet list
      if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
        const content = line.trim().substring(2);
        return (
          <div key={idx} className="flex items-start gap-1.5 text-xs text-slate-300 my-0.5 pl-1">
            <span className="text-emerald-400 mt-0.5">•</span>
            <span>{parseInlineFormatting(content)}</span>
          </div>
        );
      }
      // Numbered list
      const numMatch = line.trim().match(/^(\d+)\.\s+(.*)$/);
      if (numMatch) {
        return (
          <div key={idx} className="flex items-start gap-1.5 text-xs text-slate-300 my-0.5 pl-1">
            <span className="font-bold text-emerald-400 text-xs">{numMatch[1]}.</span>
            <span>{parseInlineFormatting(numMatch[2])}</span>
          </div>
        );
      }
      if (!line.trim()) {
        return <div key={idx} className="h-1.5" />;
      }
      return <p key={idx} className="text-xs text-slate-300 my-0.5 leading-relaxed">{parseInlineFormatting(line)}</p>;
    });
  };

  const parseInlineFormatting = (text: string) => {
    // Process bold **text**, code `text`, and simple inline spans
    const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="text-white font-bold">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={i} className="bg-slate-950 px-1 py-0.5 rounded text-emerald-300 font-mono text-[11px] border border-slate-800">{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

  return (
    <>
      {/* Floating Action Button (FAB) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="ai-fab-launcher"
          title="Open Hackathon AI Insights Assistant"
          aria-label="Open AI Insights Assistant"
        >
          <div className="ai-fab-icon-wrap">
            <Sparkles className="w-5 h-5 text-emerald-300 animate-pulse" />
          </div>
          <div className="ai-fab-text">
            <span className="ai-fab-title">AI Insights</span>
            <span className="ai-fab-badge">Active</span>
          </div>
        </button>
      )}

      {/* Floating Chat Drawer Window */}
      {isOpen && (
        <div className={`ai-chat-window ${isMinimized ? 'minimized' : ''}`}>
          {/* Header */}
          <div className="ai-chat-header">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  Hackathon AI Insights
                  <span className="text-[10px] font-normal px-1.5 py-0.2 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800">
                    {apiKey ? 'Gemini Mode' : 'Live Data Engine'}
                  </span>
                </h3>
                <p className="text-[10px] text-slate-400">
                  {applicants.length} applications synced in real-time
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowSettings(!showSettings)}
                className={`p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition ${showSettings ? 'text-emerald-400 bg-slate-800' : ''}`}
                title="AI Settings & Gemini API Key"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Clear conversation history?')) {
                    setMessages([
                      {
                        id: 'reset',
                        sender: 'assistant',
                        text: 'Conversation cleared. How can I assist you with candidate evaluation or event logistics?',
                        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        suggestedPrompts: [
                          '📊 Executive MIS Overview',
                          '🏆 Top 5 Candidates',
                          '🏨 Logistics Headcount'
                        ]
                      }
                    ]);
                  }
                }}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition"
                title="Clear Chat"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition"
                title={isMinimized ? 'Expand' : 'Minimize'}
              >
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isMinimized ? 'rotate-180' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Optional Settings Drawer */}
              {showSettings && (
                <div className="bg-slate-900 border-b border-slate-800 p-3 text-xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-white flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-emerald-400" />
                      Gemini API Key (Optional)
                    </span>
                    <button 
                      type="button"
                      onClick={() => setShowSettings(false)}
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-2 leading-relaxed">
                    By default, the assistant runs 100% offline using the built-in intelligent analytics engine. Enter a Google Gemini API Key if you want open-ended generative writing or donor report drafting.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      placeholder="Paste AI Studio API Key..."
                      value={tempApiKey}
                      onChange={(e) => setTempApiKey(e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={handleSaveApiKey}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-3 py-1 rounded text-xs transition"
                    >
                      Save
                    </button>
                  </div>
                  {apiKey && (
                    <div className="mt-2 flex items-center justify-between text-[10px] text-emerald-400">
                      <span>✓ Connected to Google Gemini 2.5 Flash</span>
                      <button 
                        type="button" 
                        onClick={() => { setTempApiKey(''); setApiKey(''); localStorage.removeItem(API_KEY_STORAGE); }}
                        className="text-red-400 hover:underline"
                      >
                        Remove Key
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Messages Body */}
              <div className="ai-chat-body">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`ai-message-wrapper ${msg.sender === 'user' ? 'user' : 'assistant'}`}
                  >
                    <div className={`ai-bubble ${msg.sender === 'user' ? 'user-bubble' : 'assistant-bubble'}`}>
                      {msg.sender === 'assistant' && (
                        <div className="flex items-center justify-between mb-1 pb-1 border-b border-slate-800/80">
                          <span className="text-[10px] font-semibold text-emerald-400 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" />
                            Hackathon Advisor
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.text, msg.id)}
                            className="text-slate-400 hover:text-slate-200 transition p-0.5 rounded"
                            title="Copy response"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      )}

                      <div className="ai-message-content">
                        {renderFormattedText(msg.text)}
                      </div>

                      {/* Referenced Applicant Pills */}
                      {msg.applicantIds && msg.applicantIds.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-slate-800/60">
                          <div className="text-[10px] font-semibold text-slate-400 mb-1 flex items-center gap-1">
                            <User className="w-2.5 h-2.5 text-emerald-400" />
                            Referenced Candidates (Click to review profile):
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.applicantIds.map((appId) => {
                              const candidate = applicants.find((a) => a.id === appId);
                              if (!candidate) return null;
                              return (
                                <button
                                  key={appId}
                                  type="button"
                                  onClick={() => handleApplicantClick(appId)}
                                  className="candidate-pill-btn"
                                  title={`Inspect dossier of ${candidate.fullName}`}
                                >
                                  <span>{candidate.fullName}</span>
                                  <span className="score-tag">{candidate.scores?.total || 0} pts</span>
                                  <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Action Link button */}
                      {msg.actionLink && (
                        <div className="mt-2 pt-1.5">
                          <button
                            type="button"
                            onClick={() => handleActionLink(msg.actionLink?.tab)}
                            className="ai-action-btn"
                          >
                            <span>{msg.actionLink.label}</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      <div className="text-[9px] text-slate-500 mt-1 text-right">
                        {msg.timestamp}
                      </div>
                    </div>

                    {/* Suggested follow-up prompt chips */}
                    {msg.suggestedPrompts && msg.suggestedPrompts.length > 0 && (
                      <div className="ai-suggestions-box">
                        {msg.suggestedPrompts.map((prompt, pIdx) => (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => handleSend(prompt)}
                            className="suggestion-chip"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {isLoading && (
                  <div className="ai-message-wrapper assistant">
                    <div className="ai-bubble assistant-bubble loading">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
                        <span>Analyzing live candidate database...</span>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="ai-chat-footer">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Ask about scores, candidates, logistics, tracks..."
                    className="ai-input-field"
                    disabled={isLoading}
                  />
                  <button
                    type="submit"
                    disabled={!inputText.trim() || isLoading}
                    className="ai-send-btn"
                    title="Send message"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
                <div className="flex items-center justify-between mt-1 text-[10px] text-slate-500 px-1">
                  <span>💡 Press Enter to send</span>
                  <span className="flex items-center gap-1">
                    <Info className="w-2.5 h-2.5 text-emerald-500" />
                    Live data-grounded insights
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

