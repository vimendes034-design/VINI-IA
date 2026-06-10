import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Terminal,
  Cpu,
  Send,
  RotateCcw,
  Sparkles,
  Copy,
  Check,
  FileDown,
  User,
  ExternalLink,
  Code2,
  Trash2,
  AlertCircle,
  HelpCircle,
  BookOpen,
  ArrowRight,
  RefreshCw,
  Brain,
  ShieldCheck,
  Zap,
  TrendingUp,
  Database
} from "lucide-react";

// Definição de interface para mensagens do chat
interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

const SUGGESTIONS = [
  "Crie um script de automação em Python com BeautifulSoup para extrair notícias",
  "Crie um bot de Trading em Python para analisar médias móveis simples",
  "Crie uma API REST em Python usando FastAPI com banco de dados SQLite",
  "Escreva um script Python para redimensionar fotos em lote em uma pasta",
];

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [selectedModel, setSelectedModel] = useState("gemini-3.5-flash");
  const [isLoading, setIsLoading] = useState(false);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [showTutorial, setShowTutorial] = useState(true);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Estados da IA Sênior Extrema
  const [selectedSpecialty, setSelectedSpecialty] = useState(() => {
    return localStorage.getItem("vini_ai_specialty") || "fullstack";
  });
  const [useExtremeReasoning, setUseExtremeReasoning] = useState(() => {
    const saved = localStorage.getItem("vini_ai_extreme_reasoning");
    return saved !== null ? saved === "true" : true;
  });
  const [sidebarTab, setSidebarTab] = useState<"ai" | "tutorial">("ai");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Salva estados da IA Sênior Extrema
  useEffect(() => {
    localStorage.setItem("vini_ai_specialty", selectedSpecialty);
  }, [selectedSpecialty]);

  useEffect(() => {
    localStorage.setItem("vini_ai_extreme_reasoning", String(useExtremeReasoning));
  }, [useExtremeReasoning]);

  // Inicializa com mensagens persistidas ou a mensagem de boas-vindas padrão
  useEffect(() => {
    const savedMessages = localStorage.getItem("vini_ai_messages");
    if (savedMessages) {
      try {
        setMessages(JSON.parse(savedMessages));
      } catch (e) {
        initializeDefaultMessage();
      }
    } else {
      initializeDefaultMessage();
    }
  }, []);

  // Salva no localStorage sempre que as mensagens mudam
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem("vini_ai_messages", JSON.stringify(messages));
    }
  }, [messages]);

  // Rola até a última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const initializeDefaultMessage = () => {
    const defaultWelcome: Message = {
      id: "welcome",
      role: "assistant",
      content: `**VINI AI ONLINE** — Sistema Supremo de Programação Ativado. 🦾

O ambiente local em Python FastAPI está devidamente configurado e pronto para conceber algoritmos perfeitos, APIs otimizadas e scripts profissionais em minutos.

Peça-me para programar qualquer solução em **Python**, **MQL4/5**, **C++**, **React**, etc. e eu entregarei o código completo, polido e comentado, pronto para entrar em produção.

Use o painel lateral para ver o tutorial detalhado de como rodar o app localmente no seu computador ou escolha uma sugestão abaixo para ver o poder do interpretador.`,
      timestamp: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages([defaultWelcome]);
    localStorage.setItem("vini_ai_messages", JSON.stringify([defaultWelcome]));
  };

  const handleClearChat = () => {
    setShowResetConfirm(true);
  };

  const executeReset = () => {
    setErrorStatus(null);
    setSelectedModel("gemini-3.5-flash");
    localStorage.removeItem("vini_ai_messages");
    localStorage.removeItem("vini_ai_python_messages");
    initializeDefaultMessage();
    setShowResetConfirm(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  };

  const currentFormattedTime = () => {
    return new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  };

  // Envia a mensagem do usuário
  const handleSendMessage = async (textToSend?: string) => {
    const activeText = textToSend !== undefined ? textToSend : input;
    if (!activeText.trim() || isLoading) return;

    setErrorStatus(null);
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    const newUserMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: activeText,
      timestamp: currentFormattedTime(),
    };

    const newAssistantMessage: Message = {
      id: `assistant-${Date.now()}`,
      role: "assistant",
      content: "",
      timestamp: currentFormattedTime(),
    };

    const updatedMessages = [...messages, newUserMessage];
    setMessages([...updatedMessages, newAssistantMessage]);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: updatedMessages,
          model: selectedModel,
          specialty: selectedSpecialty,
          extremeReasoning: useExtremeReasoning,
        }),
      });

      if (!response.ok) {
        throw new Error("Não foi possível conectar com o servidor VINI AI.");
      }

      if (!response.body) {
        throw new Error("Fluxo de resposta do servidor está indisponível.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let aggregatedText = "";
      let isDone = false;

      while (!isDone) {
        const { value, done } = await reader.read();
        if (done) {
          isDone = true;
          break;
        }

        const rawText = decoder.decode(value, { stream: true });
        const lines = rawText.split("\n");

        for (const line of lines) {
          const cleanedLine = line.trim();
          if (!cleanedLine) continue;

          if (cleanedLine === "data: [DONE]") {
            isDone = true;
            break;
          }

          if (cleanedLine.startsWith("data: ")) {
            const dataStr = cleanedLine.slice(6);
            try {
              const dataObj = JSON.parse(dataStr);
              if (dataObj.error) {
                throw new Error(dataObj.error);
              }
              if (dataObj.text) {
                aggregatedText += dataObj.text;
                // Atualiza a última mensagem dinamicamente
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === newAssistantMessage.id
                      ? { ...msg, content: aggregatedText }
                      : msg
                  )
                );
              }
            } catch (err: any) {
              console.error("Erro ao analisar chunk JSON:", err);
              if (err.message) {
                throw err;
              }
            }
          }
        }
      }
    } catch (err: any) {
      console.error("Erro na comunicação com a API:", err);
      const errorMessage = err.message || "Erro inesperado. Verifique sua GEMINI_API_KEY.";
      setErrorStatus(errorMessage);

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === newAssistantMessage.id
            ? {
                ...msg,
                content: `⚠️ **VINI AI ERROR:** ${errorMessage}\n\n*Por favor, verifique se a chave de API correta está configurada no painel de segredos (Secrets) do Google AI Studio.*`,
              }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyzeCode = (code: string, lang: string) => {
    const text = `Por favor, faça uma análise detalhada, revise e otimize o seguinte código escrito em **${lang}**:\n\n\`\`\`${lang}\n${code}\n\`\`\`\n\nIdentifique possíveis bugs, gargalos de performance e ofereça uma versão otimizada e rica em comentários explicativos.`;
    handleSendMessage(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleExportMarkdown = () => {
    const mdContent = messages
      .map((msg) => {
        const header = msg.role === "user" ? "### 👤 USUÁRIO" : "### 🦾 VINI AI (Sênior Core)";
        return `${header} [${msg.timestamp}]\n\n${msg.content}\n`;
      })
      .join("\n---\n\n");

    const fullFileContent = `# VINI AI - LOG DE PROGRAMAÇÃO EXTREMA\n\nModelo Inteligente: ${selectedModel}\n\n${mdContent}`;
    const blob = new Blob([fullFileContent], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `vini_ai_sessao_${Date.now()}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="relative h-screen bg-[#0F172A] text-slate-200 font-sans flex flex-col overflow-hidden leading-normal selection:bg-[#3B82F6]/30 selection:text-white antialiased">
      
      {/* Header (Sleek Theme style) */}
      <header className="min-h-16 h-auto sm:h-16 border-b border-slate-800 bg-slate-900/50 flex flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 md:px-8 py-3.5 sm:py-0 shrink-0 z-20 shadow-md">
        <div className="flex items-center justify-between w-full sm:w-auto">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center shadow-md shadow-blue-900/20">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </div>
            <div className="flex items-center gap-2">
              <h1 className="text-base md:text-lg font-semibold tracking-tight text-white flex items-center gap-2">
                VINI AI <span className="text-slate-500 text-[10px] sm:text-xs font-normal bg-slate-800 rounded px-1.5 py-0.5">v2.4.0 API</span>
              </h1>
            </div>
          </div>
          
          {/* Mobile indicator for Python/JS Environment */}
          <div className="sm:hidden flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-[9px] text-emerald-400 font-medium">
            <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse"></div>
            <span>Ativo</span>
          </div>
        </div>

        {/* Status bar & Controles */}
        <div className="flex items-center gap-3">
          {/* Status Badge */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
            <span className="text-[11px] text-emerald-400 font-medium">Ambiente Python 3.10 Ativo</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
            {/* Seletor de Modelo */}
            <div className="flex items-center gap-1 sm:gap-1.5 bg-slate-900 border border-slate-800 rounded-md px-1.5 py-1 sm:px-2.5 sm:py-1.5 text-xs text-slate-300">
              <Cpu className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="bg-transparent border-none outline-none text-slate-200 font-mono text-[10px] sm:text-[11px] cursor-pointer pr-1"
              >
                <option value="gemini-3.5-flash" className="bg-slate-900">VINI AI Core (Flash)</option>
                <option value="gemini-3.1-flash-lite" className="bg-slate-900 font-mono">VINI AI Lite (Flash Lite)</option>
                <option value="gemini-3.1-pro-preview" className="bg-slate-900">VINI AI Supreme (Pro)</option>
              </select>
            </div>

            {/* Alternador de Tutorial */}
            <button
              onClick={() => setShowTutorial(!showTutorial)}
              className={`p-1.5 rounded-md border text-slate-400 hover:text-white transition-all cursor-pointer ${
                showTutorial ? "bg-slate-800 border-slate-700 text-blue-400" : "bg-slate-900 border-slate-800"
              }`}
              title="Alternar painel de ajuda / tutorial"
            >
              <BookOpen className="w-4 h-4" />
            </button>

            {/* Exportar */}
            <button
              onClick={handleExportMarkdown}
              title="Exportar sessão"
              className="p-1.5 rounded-md border border-slate-800 bg-slate-900 text-slate-400 hover:text-[#00ffd2] hover:border-[#00ffd2]/30 transition-all cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
            </button>

            {/* Limpar log */}
            <button
              onClick={handleClearChat}
              title="Resetar terminal e conexões"
              className="p-1.5 rounded-md border border-slate-800 bg-slate-900 text-slate-400 hover:text-red-400 hover:border-red-400/30 transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Panel */}
      <main className="flex-1 flex overflow-hidden relative z-10">
        
        {/* Sidebar / Tutorial de Execução (Sleek Theme style) */}
        <AnimatePresence>
          {showTutorial && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="hidden lg:flex flex-col border-r border-slate-800 bg-slate-900/30 shrink-0 overflow-y-auto"
            >
              {/* Sidebar Tabs */}
              <div className="flex border-b border-slate-850 bg-slate-950/25">
                <button
                  onClick={() => setSidebarTab("ai")}
                  className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    sidebarTab === "ai"
                      ? "border-blue-500 text-blue-400 bg-blue-500/5"
                      : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/10"
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" />
                  Perfil IA Sênior
                </button>
                <button
                  onClick={() => setSidebarTab("tutorial")}
                  className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    sidebarTab === "tutorial"
                      ? "border-blue-500 text-blue-400 bg-blue-500/5"
                      : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/10"
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Apoio Local
                </button>
              </div>

              {sidebarTab === "ai" ? (
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1 flex items-center gap-1.5 select-none">
                        <Cpu className="w-3.5 h-3.5 text-blue-400" />
                        Perfil do Engenheiro
                      </h2>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Selecione o arquétipo sênior que guiará a geração de código e as heurísticas no seu projeto.
                      </p>
                    </div>

                    {/* Botões de Especialidades */}
                    <div className="space-y-2">
                      {[
                        {
                          id: "fullstack",
                          label: "Full-Stack Principal",
                          desc: "Projetos robustos, React layouts, APIs FastAPI, banco de dados pronto para rodar.",
                          icon: Database,
                          color: "text-blue-400 border-blue-500/20 bg-blue-950/10 hover:bg-blue-950/20"
                        },
                        {
                          id: "performance",
                          label: "Otimizador de Performance",
                          desc: "Heurísticas focadas em Big-O reduzido, concorrência, baixo overhead, CPU e RAM.",
                          icon: Zap,
                          color: "text-amber-400 border-amber-500/20 bg-amber-950/10 hover:bg-amber-950/20"
                        },
                        {
                          id: "security",
                          label: "Cyber Security Expert",
                          desc: "Código defensivo com sanitização de inputs, tratamento de exceções e varredura OWASP.",
                          icon: ShieldCheck,
                          color: "text-emerald-400 border-emerald-500/20 bg-emerald-950/10 hover:bg-emerald-950/20"
                        },
                        {
                          id: "trading",
                          label: "Quant & Trading Master",
                          desc: "Especialista em MQL4/MQL5, tickers de mercado, robôs de trading e fórmulas quantitativas.",
                          icon: TrendingUp,
                          color: "text-purple-400 border-purple-500/20 bg-purple-950/10 hover:bg-purple-950/20"
                        }
                      ].map((spec) => {
                        const IconComp = spec.icon;
                        const isSelected = selectedSpecialty === spec.id;
                        return (
                          <button
                            key={spec.id}
                            onClick={() => setSelectedSpecialty(spec.id)}
                            className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer flex gap-3 text-xs ${
                              isSelected
                                ? "bg-slate-800 border-blue-500/60 shadow-lg shadow-blue-500/5 ring-1 ring-blue-500/10"
                                : "bg-slate-900/40 border-slate-800 hover:border-slate-700/60"
                            }`}
                          >
                            <div className={`p-1.5 rounded bg-slate-950/60 border border-slate-800 h-fit ${isSelected ? spec.color : "text-slate-500"}`}>
                              <IconComp className="w-3.5 h-3.5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <span className={`text-[11px] font-bold tracking-tight ${isSelected ? "text-white" : "text-slate-300"}`}>
                                  {spec.label}
                                </span>
                                {isSelected && (
                                  <span className="text-[8px] bg-blue-500/10 text-blue-400 font-bold px-1 py-0.2 rounded uppercase tracking-wider animate-pulse">Ativo</span>
                                )}
                              </div>
                              <p className="text-[10px] text-slate-500 leading-tight mt-0.5">{spec.desc}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Toggle Raciocínio Extremo */}
                    <div className="pt-3 border-t border-slate-800/80">
                      <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-800 bg-slate-950/30">
                        <div className="flex items-center gap-2">
                          <Brain className={`w-4 h-4 ${useExtremeReasoning ? "text-blue-400" : "text-slate-500"}`} />
                          <div>
                            <span className="text-[11px] font-bold text-slate-200 block leading-tight">Supremo Raciocínio</span>
                            <span className="text-[9px] text-slate-500 block leading-tight">Multi-pass chain-of-thought interno</span>
                          </div>
                        </div>
                        
                        <button
                          onClick={() => setUseExtremeReasoning(!useExtremeReasoning)}
                          className={`w-10 h-5.5 rounded-full p-0.5 transition-all outline-none border cursor-pointer ${
                            useExtremeReasoning
                              ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                              : "bg-slate-800 border-slate-705 text-slate-500"
                          }`}
                        >
                          <div className={`w-4 h-4 rounded-full bg-slate-205 transition-all ${useExtremeReasoning ? "translate-x-4.5 bg-emerald-400 shadow shadow-emerald-500/80" : "translate-x-0"}`} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Dica de Programação Dinâmica */}
                  <div className="p-3 bg-blue-500/5 rounded-lg border border-blue-500/10 text-slate-400 text-[10px] leading-normal space-y-1">
                    <div className="flex items-center gap-1 text-blue-300 font-semibold text-[11px]">
                      <Sparkles className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
                      Status Ativo: Sênior Supremo
                    </div>
                    <p className="leading-tight">
                      {selectedSpecialty === "fullstack" && "VINI AI focará nos fluxos de ponta a ponta: estruturando banco de dados, rotas de alto nível e interfaces completas."}
                      {selectedSpecialty === "performance" && "VINI AI otimizará agressivamente o código para menor complexidade ciclomática e latência mínima."}
                      {selectedSpecialty === "security" && "VINI AI aplicará filtros anti-exploit e validações avançadas para produção indestrutível."}
                      {selectedSpecialty === "trading" && "VINI AI usará as diretrizes mais rigorosas para MetaTrader, correlações quant e matemática aplicada."}
                    </p>
                  </div>
                </div>
              ) : (
                /* Tutorial de Execução */
                <div className="p-5 flex-1 flex flex-col justify-between space-y-6">
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-blue-400" />
                        Como rodar em python
                      </h2>
                      <p className="text-[11px] text-slate-400 leading-relaxed mb-4">
                        Este projeto foi totalmente encapsulado para rodar em Python FastAPI. Veja o passo a passo de como levantar o servidor na sua máquina:
                      </p>
                    </div>

                    <div className="space-y-4">
                      {/* Passo 1 */}
                      <div className="relative pl-7">
                        <div className="absolute left-0 top-0 w-5 h-5 bg-slate-800 border border-slate-700 rounded-full flex items-center justify-center text-[10px] font-bold text-blue-400">
                          1
                        </div>
                        <h3 className="text-[11px] font-semibold text-white mb-1">Entrar na Pasta (Crucial)</h3>
                        <p className="text-[10px] text-slate-400 leading-relaxed">
                          Abra o terminal e navegue até a pasta extraída usando o comando:
                          <code className="block bg-slate-950 p-2 rounded text-[9px] text-blue-400 font-mono mt-1 leading-normal">
                            cd /caminho/do/projeto-vini-ai
                          </code>
                        </p>
                      </div>

                      {/* Passo 2 */}
                      <div className="relative pl-7">
                        <div className="absolute left-0 top-0 w-5 h-5 bg-slate-800 border border-slate-700 rounded-full flex items-center justify-center text-[10px] font-bold text-blue-400">
                          2
                        </div>
                        <h3 className="text-[11px] font-semibold text-white mb-1">Instalação</h3>
                        <p className="text-[10px] text-slate-400 leading-relaxed">
                          Com o terminal na pasta certa, ative seu ambiente virtual e instale as dependências:
                          <code className="block bg-slate-950 p-2 rounded text-[9px] text-green-400 font-mono mt-1 leading-normal">
                            pip install -r requirements.txt
                          </code>
                        </p>
                      </div>

                      {/* Passo 3 */}
                      <div className="relative pl-7">
                        <div className="absolute left-0 top-0 w-5 h-5 bg-slate-800 border border-slate-700 rounded-full flex items-center justify-center text-[10px] font-bold text-blue-400">
                          3
                        </div>
                        <h3 className="text-[11px] font-semibold text-white mb-1">Configuração (.env)</h3>
                        <p className="text-[10px] text-slate-400 leading-relaxed">
                          Crie um arquivo <code className="text-blue-300 font-mono">.env</code> na raiz e declare a chave do Gemini:
                          <code className="block bg-slate-950 p-2 rounded text-[9px] text-blue-300 font-mono mt-1 leading-normal truncate">
                            GEMINI_API_KEY="sua_chave_aqui"
                          </code>
                        </p>
                      </div>

                      {/* Passo 4 */}
                      <div className="relative pl-7">
                        <div className="absolute left-0 top-0 w-5 h-5 bg-slate-800 border border-slate-700 rounded-full flex items-center justify-center text-[10px] font-bold text-blue-400">
                          4
                        </div>
                        <h3 className="text-[11px] font-semibold text-white mb-1">Execução</h3>
                        <p className="text-[10px] text-slate-400 leading-relaxed">
                          Execute o backend FastAPI que servirá a interface cyberpunk:
                          <code className="block bg-slate-950 p-2 rounded text-[9px] text-[#00ffd2] font-mono mt-1 leading-normal">
                            python main.py
                          </code>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Seção para Resetar o Projeto */}
                  <div className="pt-4 border-t border-slate-800/80 bg-slate-950/20 space-y-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-widest text-red-400 flex items-center gap-1.5 select-none">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Resetar Ambiente
                    </h3>
                    <p className="text-[10px] text-slate-500 leading-normal">
                      Clique abaixo se precisar redefinir as conexões e zerar o histórico de desenvolvimento.
                    </p>
                    <button
                      onClick={handleClearChat}
                      className="w-full py-1.5 px-3 bg-red-950/20 hover:bg-red-900/30 text-red-400 hover:text-red-300 border border-red-900/40 hover:border-red-500/30 rounded text-[10px] font-mono font-medium tracking-tight flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Resetar Projeto
                    </button>
                  </div>
                </div>
              )}
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Chat / Terminal Area */}
        <section className="flex-1 flex flex-col bg-[#0b0f1a] overflow-hidden">
          {/* Mock editor header tab */}
          <div className="h-10 border-b border-slate-800 flex items-center px-4 bg-slate-900/40 shrink-0 select-none">
            <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-blue-400" />
              vini_ai_terminal_session.sh
            </span>
            <div className="ml-auto flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/40"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20 border border-yellow-500/40"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-green-500/20 border border-green-500/40"></div>
            </div>
          </div>

          {/* Messages block */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scrollbar-thin">
            {errorStatus && (
              <div className="bg-red-500/10 border border-red-500/20 rounded p-4 flex gap-3 text-red-300 text-xs md:text-sm">
                <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
                <div>
                  <p className="font-bold text-white">Falha no Processamento do Gemini</p>
                  <p className="text-red-400/90 mt-1">{errorStatus}</p>
                </div>
              </div>
            )}

            <AnimatePresence initial={false}>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex gap-3.5 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
                >
                  {/* Ícone */}
                  <div
                    className={`w-8 h-8 rounded border shrink-0 flex items-center justify-center ${
                      msg.role === "user"
                        ? "bg-slate-800/80 border-slate-700 text-slate-300"
                        : "bg-blue-600/10 border-blue-500/30 text-blue-400 shadow-md shadow-blue-500/5"
                    }`}
                  >
                    {msg.role === "user" ? <User className="w-4 h-4" /> : <Terminal className="w-4 h-4" />}
                  </div>

                  {/* Baloco de Conteúdo */}
                  <div className={`flex flex-col max-w-[85%] min-w-0 ${msg.role === "user" ? "items-end" : "items-start"}`}>
                    <div
                      className={`w-full overflow-hidden rounded-lg px-4 py-3 border font-sans text-xs md:text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-slate-800/50 border-slate-700/60 text-slate-200"
                          : "bg-slate-900/60 border-slate-800/60 text-slate-300"
                      }`}
                    >
                      <RichTextContent content={msg.content} onAnalyzeCode={handleAnalyzeCode} />
                      {isLoading && msg.content === "" && (
                        <span className="flex items-center gap-1.5 text-xs text-blue-400 font-mono mt-1">
                          <span className="w-2 h-4 bg-blue-400 animate-pulse" />
                          Processando fluxo de código e arquitetura...
                        </span>
                      )}
                    </div>

                    {/* Timestamp */}
                    <span className="text-[10px] text-slate-500 font-mono mt-1 px-1 flex items-center gap-2">
                      {msg.timestamp}
                      {msg.role === "assistant" && msg.content && (
                        <>
                          <span>·</span>
                          <button
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(msg.content);
                                alert("Conteúdo copiado!");
                              } catch (e) {}
                            }}
                            className="hover:text-blue-400 hover:underline transition-colors"
                          >
                            copiar resposta
                          </button>
                        </>
                      )}
                    </span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>

          {/* Form Action Area (Footer/Input de comandos no Estilo Sleek) */}
          <div className="shrink-0 border-t border-slate-800 bg-slate-900/90 backdrop-blur px-4 py-4 space-y-4">
            
            {/* Caixa de Sugestões se estiver vazio */}
            {messages.length <= 1 && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1 mx-0.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  Comandos de início recomendados
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {SUGGESTIONS.map((s, index) => (
                    <button
                      key={index}
                      onClick={() => handleSendMessage(s)}
                      className="text-left py-2 px-3 bg-slate-950/60 hover:bg-slate-900 border border-slate-800/60 hover:border-slate-700 rounded text-xs text-slate-400 hover:text-white transition-all cursor-pointer truncate"
                    >
                      &gt; {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input bar */}
            <div className="flex items-stretch gap-2">
              <div className="relative flex-1 bg-slate-950/40 rounded-md border border-slate-800 focus-within:border-slate-700 transition-all flex items-center p-1 px-3">
                <span className="text-slate-500 font-bold text-sm mr-2 select-none self-start mt-2">$</span>
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  placeholder="Escreva exata lógica ou script que necessita..."
                  rows={1}
                  disabled={isLoading}
                  className="w-full bg-transparent border-none outline-none text-slate-100 placeholder:text-slate-600 font-mono text-xs md:text-sm py-2 resize-none max-h-48 overflow-y-auto leading-relaxed"
                  style={{ height: "42px" }}
                />
              </div>

              <button
                onClick={() => handleSendMessage()}
                disabled={isLoading || !input.trim()}
                className="px-5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white disabled:text-slate-500 rounded-md text-xs font-semibold shadow-lg shadow-blue-900/10 flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Enviar</span>
              </button>
            </div>

            {/* Footer shortcuts tip */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-1 text-[10px] text-slate-500 select-none">
              <span>
                Use [Shift + Enter] para novas linhas · [Ctrl+S] para exportar histórico de desenvolvimento
              </span>
              <span>
                Backend FastAPI + Google GenAI Python
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer bar */}
      <footer className="h-8 border-t border-slate-800 bg-slate-900 flex items-center justify-between px-6 shrink-0 z-20 text-[10px] text-slate-500">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            <span>SERVIDOR ONLINE PORT 8000</span>
          </div>
          <span className="uppercase tracking-wider">UTF-8</span>
        </div>
        <div className="italic">
          VINI AI — Suprema Codificação e Arquitetura de Software © 2026
        </div>
      </footer>

      {/* Modal de Confirmação de Reset (State-driven para compatibilidade com iframe sandbox) */}
      <AnimatePresence>
        {showResetConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-[#0b1329] border border-red-500/30 rounded-xl shadow-2xl p-6 max-w-md w-full relative overflow-hidden"
            >
              {/* Brilho de aviso avermelhado */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-orange-500 to-red-500 opacity-80" />
              
              <div className="flex items-start gap-4 mt-2">
                <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
                  <AlertCircle className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                    ⚠️ CONFIRMAR RESET DE AMBIENTE
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    Você está prestes a apagar todo o histórico de conversas, arquivos baixados, códigos gerados e redefinir as conexões do VINI AI.
                  </p>
                  <p className="text-xs text-red-400/80 mt-2 font-mono">
                    Esta ação é irreversível e o terminal voltará ao estado original.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 font-mono text-xs">
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="px-4 py-2 hover:bg-slate-900 border border-slate-800 rounded text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  CANCELAR
                </button>
                <button
                  onClick={executeReset}
                  className="px-4 py-2 bg-red-950/40 hover:bg-red-950/80 border border-red-800/80 hover:border-red-500 rounded text-red-400 hover:text-red-300 transition-all cursor-pointer shadow-lg shadow-red-950/10 flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  CONFIRMAR RESET
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Estilos adicionais */}
      <style>{`
        .scrollbar-thin::-webkit-scrollbar {
          width: 5px;
          height: 5px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: rgba(15,23,42,0.3);
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: rgba(59,130,246,0.1);
          border-radius: 4px;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: rgba(59,130,246,0.3);
        }
      `}</style>
    </div>
  );
}

/**
 * Componente local para renderizar blocos de conteúdo com rendering inteligente de código markdown
 */
function RichTextContent({
  content,
  onAnalyzeCode,
}: {
  content: string;
  onAnalyzeCode?: (code: string, lang: string) => void;
}) {
  if (!content) return null;

  // Divide o texto para identificar blocos de código ```linguagem ... ```
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2">
      {parts.map((part, index) => {
        if (part.startsWith("```") && part.endsWith("```")) {
          // Extrai o código e a linguagem do bloco
          const lines = part.slice(3, -3).split("\n");
          const firstLine = lines[0].trim();
          const language = firstLine || "txt";
          const code = lines.slice(1).join("\n").trim();

          return (
            <CodeRenderer
              key={index}
              language={language}
              code={code}
              onAnalyze={onAnalyzeCode}
            />
          );
        } else {
          return (
            <p key={index} className="whitespace-pre-wrap break-words overflow-hidden text-slate-300">
              {part.split("\n").map((line, lIdx) => (
                <span key={lIdx} className="block min-h-[1.2rem] break-words whitespace-pre-wrap">
                  <TextFormatter text={line} />
                </span>
              ))}
            </p>
          );
        }
      })}
    </div>
  );
}

/**
 * Renderizador de Negrito e Formatação de Linha
 */
function TextFormatter({ text }: { text: string }) {
  if (!text) return null;

  // Match simples para **termo**
  const boldParts = text.split(/(\*\*.*?\*\*)/g);

  return (
    <>
      {boldParts.map((bPart, idx) => {
        if (bPart.startsWith("**") && bPart.endsWith("**")) {
          return (
            <strong key={idx} className="text-blue-400 font-semibold">
              {bPart.slice(2, -2)}
            </strong>
          );
        }
        return <span key={idx}>{bPart}</span>;
      })}
    </>
  );
}

/**
 * Painel Customizado para Exibição dos Snippets de Código
 */
function CodeRenderer({
  language,
  code,
  onAnalyze,
}: {
  language: string;
  code: string;
  onAnalyze?: (code: string, lang: string) => void;
  key?: any;
}) {
  const [copied, setCopied] = useState(false);

  const cleanLang = language.toLowerCase();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {}
  };

  const handleDownloadFile = () => {
    // Determina a extensão do arquivo baseada na linguagem especificada
    const extensions: Record<string, string> = {
      python: "py",
      py: "py",
      typescript: "ts",
      ts: "ts",
      javascript: "js",
      js: "js",
      mql4: "mq4",
      mql5: "mq5",
      cpp: "cpp",
      c: "c",
      css: "css",
      html: "html",
      json: "json",
      rust: "rs",
      rs: "rs",
      go: "go",
    };

    const ext = extensions[cleanLang] || "txt";
    const blob = new Blob([code], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `vini_ai_snippet.${ext}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="my-4 rounded-md border border-slate-800 bg-slate-950 overflow-hidden shadow-lg font-mono text-xs">
      {/* Barra de controle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-900 px-3.5 py-2.5 sm:py-2 border-b border-slate-800/80 select-none">
        <div className="flex items-center gap-2">
          <Code2 className="w-3.5 h-3.5 text-blue-400" />
          <span className="uppercase text-slate-400 font-bold text-[10px] tracking-wider">
            {cleanLang || "Código"}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* Analisar Código */}
          {onAnalyze && (
            <button
              onClick={() => onAnalyze(code, cleanLang)}
              className="p-1 px-1.5 sm:px-2 text-blue-400 hover:text-blue-300 hover:bg-blue-950/40 border border-blue-900/30 hover:border-blue-500/30 rounded flex items-center gap-1 transition-all cursor-pointer mr-0 px-2 bg-blue-950/20 active:scale-95 shadow-sm"
              title="Analisar e otimizar este código com a VINI AI"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
              <span className="text-[9px] font-bold hidden sm:inline">analisar código</span>
            </button>
          )}

          {/* Baixar */}
          <button
            onClick={handleDownloadFile}
            className="p-1 px-1.5 text-slate-400 hover:text-blue-400 hover:bg-slate-800/40 rounded flex items-center gap-1 transition-all cursor-pointer"
            title="Baixar código como arquivo"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span className="text-[9px] hidden sm:inline">obter arquivo</span>
          </button>

          {/* Copiar com destaque máximo */}
          <button
            onClick={handleCopy}
            className={`px-2 py-1 sm:px-3 sm:py-1.5 rounded-md flex items-center gap-1 sm:gap-1.5 transition-all cursor-pointer font-bold border active:scale-95 shadow-md ${
              copied
                ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/30 shadow-emerald-950/20"
                : "bg-blue-600 hover:bg-blue-500 text-white border-blue-500 hover:border-blue-400 shadow-blue-500/10"
            }`}
            title="Copiar código gerado"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[10px] uppercase tracking-wider font-mono hidden sm:inline">Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-white" />
                <span className="text-[10px] uppercase tracking-wider font-mono hidden sm:inline">Copiar Código</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Corpo do Código */}
      <pre className="p-4 overflow-x-auto leading-relaxed text-slate-300 bg-slate-950/80 scrollbar-thin">
        <code>{code}</code>
      </pre>
    </div>
  );
}
