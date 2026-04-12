import React, { useState, useRef, useEffect } from 'react';
import { useSettings } from '../context/SettingsContext';
import { Send, Bot, User, Sparkles, MessageSquare, Trash2, BrainCircuit, Lightbulb, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from '@google/genai';

interface Message {
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

const AIRoomComponent = ({ title = "AI Study Room" }: { title?: string }) => {
  const { settings } = useSettings();
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = localStorage.getItem('ai_room_messages');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }));
      } catch (e) {
        return [];
      }
    }
    return [
      { 
        role: 'model', 
        text: `Welcome to the AI Study Room! I am your personal tutor for ${settings.site_name || "Jaber Math Care"}. How can I help you with your studies today?`,
        timestamp: new Date()
      }
    ];
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('ai_room_messages', JSON.stringify(messages));
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    const newMessages: Message[] = [...messages, { role: 'user', text: userMsg, timestamp: new Date() }];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: userMsg,
        config: {
          systemInstruction: `You are a world-class educational AI tutor for ${settings.site_name || "Jaber Math Care"}, a platform specializing in Math, Physics, and ICT for HSC and Admission candidates in Bangladesh. 
          Your goal is to help students understand complex concepts, solve problems step-by-step, and provide motivation. 
          Be polite, encouraging, and use clear language. If a student asks a math problem, explain the logic behind each step.`,
        }
      });
      
      setMessages(prev => [...prev, { 
        role: 'model', 
        text: response.text || 'I apologize, but I encountered an error processing your request.',
        timestamp: new Date()
      }]);
    } catch (error) {
      console.error("AI Room Error:", error);
      setMessages(prev => [...prev, { 
        role: 'model', 
        text: 'I am currently experiencing some technical difficulties. Please try again in a moment.',
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    if (window.confirm('Are you sure you want to clear your chat history?')) {
      setMessages([
        { 
          role: 'model', 
          text: `Chat cleared. How can I help you with your studies now?`,
          timestamp: new Date()
        }
      ]);
    }
  };

  const suggestions = [
    { icon: BrainCircuit, text: "Explain Newton's 2nd Law" },
    { icon: Lightbulb, text: "How to solve integration?" },
    { icon: BookOpen, text: "Study tips for HSC" },
    { icon: Sparkles, text: "Solve a complex math problem" }
  ];

  return (
    <div className="flex flex-col h-full bg-white rounded-[2.5rem] shadow-2xl border border-orange-100 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-red-600 p-6 text-white flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-md">
            <Bot className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight">{title}</h2>
            <p className="text-orange-100 text-xs font-bold uppercase tracking-widest">Powered by Gemini AI</p>
          </div>
        </div>
        <button 
          onClick={clearChat}
          className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-colors text-white/80 hover:text-white"
          title="Clear Chat"
        >
          <Trash2 className="h-5 w-5" />
        </button>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50 scrollbar-hide">
        {messages.map((msg, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            key={i} 
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-10 h-10 rounded-2xl flex-shrink-0 flex items-center justify-center shadow-lg ${
                msg.role === 'user' ? 'bg-orange-600 text-white' : 'bg-white text-orange-600 border border-orange-100'
              }`}>
                {msg.role === 'user' ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
              </div>
              <div className={`p-5 rounded-[2rem] shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-orange-600 text-white rounded-tr-sm' 
                  : 'bg-white text-slate-800 border border-orange-100 rounded-tl-sm'
              }`}>
                <p className="text-sm md:text-base leading-relaxed whitespace-pre-wrap font-medium">{msg.text}</p>
                <p className={`text-[10px] mt-2 font-bold uppercase tracking-widest ${
                  msg.role === 'user' ? 'text-orange-200' : 'text-slate-400'
                }`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex gap-3 max-w-[85%]">
              <div className="w-10 h-10 rounded-2xl bg-white text-orange-600 border border-orange-100 flex items-center justify-center shadow-lg">
                <Bot className="h-5 w-5 animate-pulse" />
              </div>
              <div className="bg-white border border-orange-100 p-5 rounded-[2rem] rounded-tl-sm shadow-sm flex gap-2 items-center">
                <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions */}
      {messages.length < 3 && (
        <div className="px-6 py-4 bg-white border-t border-slate-100 flex flex-wrap gap-3">
          {suggestions.map((s, i) => (
            <button
              key={i}
              onClick={() => {
                setInput(s.text);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-orange-50 text-orange-600 rounded-full text-xs font-black uppercase tracking-widest hover:bg-orange-100 transition-all border border-orange-100"
            >
              <s.icon className="h-3 w-3" />
              {s.text}
            </button>
          ))}
        </div>
      )}

      {/* Input Area */}
      <div className="p-6 bg-white border-t border-slate-100">
        <div className="relative flex items-center gap-4">
          <div className="flex-1 relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask me anything about your studies..."
              className="w-full pl-6 pr-14 py-5 bg-slate-50 border-2 border-transparent focus:bg-white focus:border-orange-500 rounded-[2rem] text-slate-800 font-bold transition-all outline-none shadow-inner"
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300">
              <MessageSquare className="h-6 w-6" />
            </div>
          </div>
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="bg-orange-600 text-white p-5 rounded-[1.5rem] hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-xl shadow-orange-200 active:scale-95"
          >
            <Send className="h-6 w-6" />
          </button>
        </div>
        <p className="text-center text-[10px] text-slate-400 font-bold mt-4 uppercase tracking-[0.2em]">
          AI can make mistakes. Check important info.
        </p>
      </div>
    </div>
  );
};

export default AIRoomComponent;
