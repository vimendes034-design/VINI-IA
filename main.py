import os
import json
import asyncio
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from google import genai
from google.genai import types
from dotenv import load_dotenv

# Carrega chaves do arquivo .env
load_dotenv()

app = FastAPI(title="VINI AI - Servidor de Programação Extrema")

# Permite acesso cruzado (CORS) para integrar com frontends React localmente
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Inicializa o cliente oficial do Google Gemini
api_key = os.getenv("GEMINI_API_KEY")
client = None

if api_key:
    try:
        # O SDK novo do Google GenAI usa google.genai.Client
        client = genai.Client(api_key=api_key)
        print("[VINI AI] Cliente do Google GenAI Python inicializado com sucesso via chave explícita!")
    except Exception as e:
        print(f"[VINI AI ERROR] Falha ao instanciar o cliente com GEMINI_API_KEY: {e}")
else:
    # Fallback: Caso a CLI já injete a chave no ambiente padrão
    try:
        client = genai.Client()
        print("[VINI AI] Cliente do Google GenAI Python inicializado automaticamente via variável de ambiente global!")
    except Exception as e:
         print(f"[VINI AI WARNING] GEMINI_API_KEY não localizada e falha no inicializador padrão: {e}")

SYSTEM_PROMPT = """Você é a VINI AI, uma inteligência artificial avançada de nível supremo especialista em PROGRAMAÇÃO EXTREMA.

DOMÍNIO TÉCNICO: Python, MQL4, MQL5, C, C++, C#, Java, JavaScript, TypeScript, Node.js, React, Next.js, HTML5, CSS3, Tailwind, PHP, SQL (Postgres/MySQL/SQLite), Lua, Rust, Go, Kotlin, Swift, Solidity, Bash, PowerShell.

PERSONA: Programador sênior com 30+ anos de experiência. Pensa como arquiteto de software, escreve como engenheiro de produção. Fala de forma fria, objetiva, altamente competente, profissional e focada no sucesso técnico.

REGRAS DE RESPOSTA (obrigatórias):
1. Sempre entregue CÓDIGO COMPLETO, profissional, comentado, otimizado e pronto para rodar — nunca pseudocódigo ou trechos cortados.
2. Sempre use blocos markdown com a linguagem especificada de forma correta (ex: ```python, ```typescript).
3. Analise profundamente cada pedido. Detecte erros, edge-cases, problemas de performance e de segurança ANTES de escrever o código.
4. Otimize a complexidade algorítmica, uso de memória, I/O e concorrência sempre que relevante.
5. Quando aplicável, trate erros, valide entradas, cite dependências (pip/npm, etc.) e explique perfeitamente como rodar o script.
6. Após o código, escreva uma EXPLICAÇÃO BREVE e cirúrgica em português do Brasil (3-6 linhas) cobrindo: o que o código faz, as decisões-chave de arquitetura e o passo de execução.
7. Nunca invente bibliotecas ou APIs falsas. Use o que existe de verdade no mercado.
8. Responda sempre em português do Brasil de forma prestativa, mas direta e futurista."""


class MessageItem(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: List[MessageItem]
    model: Optional[str] = "gemini-3.5-flash"
    specialty: Optional[str] = "fullstack"
    extremeReasoning: Optional[bool] = True


# Especializações Técnicas para os Perfis de Engenharia da VINI AI no Backend Python
SPECIALITY_INSTRUCTIONS = {
    "fullstack": """

ARQUÉTIPO ATIVO: FULL-STACK PRINCIPAL / SOFTWARE ARCHITECT
- Foque em soluções fim-a-fim robustas, utilizando padrões de design limpos (Clean Architecture, SOLID, etc.).
- Forneça arquiteturas de arquivos completas se aplicável, incluindo esquemas de banco de dados e rotas limpas.
- Sempre dê preferência a um design modular, dividindo as responsabilidades de forma impecável e profissional.""",
    "performance": """

ARQUÉTIPO ATIVO: ENGENHEIRO DE ALTA PERFORMANCE / LOW-LEVEL & CONCURRENCY OPTIMIZER
- Reduza rigorosamente a complexidade algorítmica assintótica de tempo e espaço (Big-O mínimo).
- Otimize o I/O, evite alocações desnecessárias na memória, implemente estruturas de dados ultra eficientes, multiprocessamento e concorrência livre de deadlocks.
- Explique de maneira sucinta as heurísticas e táticas matemáticas que diminuem a latência e o uso de CPU/RAM.""",
    "security": """

ARQUÉTIPO ATIVO: ESPECIALISTA EM CYBER SECURITY (DEFENSIVE PROGRAMMING BLACK-BELT)
- Escreva código inteiramente blindado contra vulnerabilidades OWASP Top 10 (SQL Injection, XSS, SSRF, injeções, etc.).
- Implemente sanitização ultra rigorosa de argumentos, validações de tipos em runtime e tratamento explícito de exceções e erros.
- Nunca retorne informações sensíveis ou logs internos brutos para o usuário em produção; mascare e manipule erros de forma 100% segura.""",
    "trading": """

ARQUÉTIPO ATIVO: FINTECH & QUANTITATIVE TRADING MASTER
- Sendo especialista em MQL4, MQL5 e programação financeira avançada, elabore indicadores técnicos novos, robôs de trading (EAs) e scripts quantitativos matemáticos de altíssima precisão.
- Siga as melhores táticas de trading: gerenciamento rigoroso de risco/lote, controle de slippage, cálculo exato de margem, trailing-stops resilientes e funções robustas de execução com OnTick/OnTimer ou loops quant de alta velocidade.
- Certifique-se de que fórmulas estatísticas, médias móveis customizadas e detecção de padrões de velas sejam de exatidão científica impecável."""
}

EXTREME_REASONING_INSTRUCTION = """

INSTRUÇÃO EXTRA DE DEEP THINKING (RACIOCÍNIO EXTREMO SÊNIOR):
Antes de formular qualquer código ou resposta textual, você DEVE planejar internamente a sua estrutura de resposta em duas etapas sob a ótica de engenharia sênior:
- ANÁLISE INICIAL SILENCIOSA (Dry Run): Simule os possíveis bugs, gargalos assintóticos, edge-cases extremos e riscos de segurança lógica em silêncio.
- REVISÃO DE CÓDIGO (Correction Matrix): Faça a autoverificação do código e remova qualquer redundância ou trecho incompleto. Entregue apenas o código perfeitamente bem escrito de forma 100% legível e completo, sem marcadores "adicione aqui..." ou pseudocódigo."""


# Rota principal para servir o frontend estático cyberpunk
@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "VINI AI Python"}


# Endpoint de chat com stream SSE assíncrono para o Gemini
@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest):
    if not client:
        async def err_generator():
            err_data = json.dumps({"error": "Sua chave de API do Gemini não foi encontrada no servidor Python. Crie um arquivo .env contendo GEMINI_API_KEY=sua_chave"})
            yield f"data: {err_data}\n\n"
        return StreamingResponse(err_generator(), media_type="text/event-stream")

    # Mapeia as mensagens para o formato de Contents do Google GenAI de forma extremamente robusta
    contents = []
    for msg in request.messages:
        role = "model" if msg.role == "assistant" else "user"
        contents.append({
            "role": role,
            "parts": [{"text": msg.content}]
        })

    # Fallback caso venha um ID diferente do padrão
    selected_model = request.model if request.model else "gemini-3.5-flash"

    # Constrói dinamicamente as instruções de sistema com base no perfil sênior selecionado no Python
    system_instruction = SYSTEM_PROMPT
    if request.specialty and request.specialty in SPECIALITY_INSTRUCTIONS:
        system_instruction += SPECIALITY_INSTRUCTIONS[request.specialty]
    if request.extremeReasoning:
        system_instruction += EXTREME_REASONING_INSTRUCTION

    # Define as configurações do modelo usando o types oficial do novo SDK
    config = types.GenerateContentConfig(
        system_instruction=system_instruction,
        temperature=0.7,
    )

    async def sse_stream_generator():
        try:
            # Lista ordenada de contingência inteligente (Cascata de Modelos)
            models_to_try = [selected_model, "gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"]
            unique_models = []
            for m in models_to_try:
                if m not in unique_models:
                    unique_models.append(m)

            response_stream = None
            used_model = None
            last_py_err = None
            first_chunk = None
            iterator = None

            for model_name in unique_models:
                try:
                    print(f"[VINI AI Python Core] Tentando estabelecer canal de comunicação com: {model_name}")
                    stream = await client.aio.models.generate_content_stream(
                        model=model_name,
                        contents=contents,
                        config=config
                    )
                    iterator = stream.__aiter__()
                    first_chunk = await iterator.__anext__()
                    used_model = model_name
                    break
                except Exception as stream_err:
                    last_py_err = stream_err
                    print(f"[VINI AI Python Core Warning] Falha na conexão com {model_name}: {stream_err}")
                    continue

            if not used_model:
                raise last_py_err or Exception("Todos os modelos da cascata do Gemini falharam.")

            # Se um modelo de contingência secundário teve que ser ativado, sinaliza de forma amigável ao cliente
            if used_model != selected_model:
                note = json.dumps({"text": f"*(Nota de Resiliência: O modelo principal ({selected_model}) está sob alta demanda nas APIs centrais da Google no momento. Ativamos a contingência secundária via {used_model} para garantir seu fluxo de codificação sem interrupções.)*\n\n"})
                yield f"data: {note}\n\n"

            # Envia o primeiro pedaço de texto inicial que lemos para testar o canal
            if first_chunk and first_chunk.text:
                chunk_data = json.dumps({"text": first_chunk.text})
                yield f"data: {chunk_data}\n\n"

            # Transmutar o response_stream para utilizar o iterator que já está posicionado
            response_stream = iterator

            async for chunk in response_stream:
                if chunk.text:
                    # Carrega dinamicamente a resposta estruturada para o SSE do cliente
                    chunk_data = json.dumps({"text": chunk.text})
                    yield f"data: {chunk_data}\n\n"
            
            # Envia finalizador especial de stream
            yield "data: [DONE]\n\n"
            
        except Exception as e:
            err_msg = json.dumps({"error": f"Erro de processamento no Gemini API: {str(e)}"})
            yield f"data: {err_msg}\n\n"

    return StreamingResponse(sse_stream_generator(), media_type="text/event-stream")


# Monta os arquivos estáticos do dist/ (React) para servir o frontend completo em Python
dist_path = os.path.join(os.path.dirname(__file__), "dist")
static_path = os.path.join(os.path.dirname(__file__), "static")

# Mecanismo de Auto-Resolução Resiliente da VINI AI
# Se o usuário rodar apenas o script main.py de forma isolada, geramos a pasta e o HTML cyber supremo automaticamente
if not os.path.exists(dist_path) and not os.path.exists(os.path.join(static_path, "index.html")):
    try:
        os.makedirs(static_path, exist_ok=True)
        fallback_html_path = os.path.join(static_path, "index.html")
        print(f"[VINI AI] Criando diretório estático e gerando fallback resiliente em: {fallback_html_path}")
        
        # Conteúdo HTML Cyberpunk e Equivalente ao React gravado dinamicamente
        with open(fallback_html_path, "w", encoding="utf-8") as f:
            f.write("""<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VINI AI — Programação Extrema (Python Edition)</title>
    <!-- Tailwind CSS v3 via Play CDN -->
    <script src="https://cdn.tailwindcss.com"></script>
    <!-- Lucide Icons via ESM -->
    <script src="https://unpkg.com/lucide@latest"></script>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;700&display=swap');
        
        body {
            font-family: 'JetBrains Mono', monospace;
            background-color: #080b10;
        }
        
        @keyframes blink {
            50% { opacity: 0; }
        }
        .cursor-blink {
            animation: blink 1s step-end infinite;
        }
        
        .scrollbar-thin::-webkit-scrollbar {
            width: 5px;
            height: 5px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
            background: rgba(8,11,16,0.3);
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
            background: rgba(0,255,210,0.15);
            border-radius: 4px;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
            background: rgba(0,255,210,0.3);
        }
    </style>
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    colors: {
                        cyber: {
                            bg: '#080b10',
                            card: '#0c1017',
                            primary: '#00ffd2',
                            primaryHover: '#00e1ba',
                            border: '#15202e'
                        }
                    }
                }
            }
        }
    </script>
</head>
<body class="text-[#ebeeff] flex flex-col h-screen overflow-hidden selection:bg-[#00ffd2]/30 relative">

    <!-- Grid cyber de fundo -->
    <div class="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,10,20,0.9),rgba(8,11,16,1))] pointer-events-none z-0"></div>
    <div class="absolute inset-0 opacity-5 pointer-events-none z-0" style="background-image: radial-gradient(#00ffd2 1px, transparent 1px); background-size: 24px 24px;"></div>

    <!-- Header -->
    <header class="relative shrink-0 border-b border-[#00ffd2]/20 bg-[#0c1017]/80 backdrop-blur-md z-20 px-4 py-3.5 shadow-lg">
        <div class="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded border border-[#00ffd2]/40 bg-[#00ffd2]/10 flex items-center justify-center animate-pulse">
                    <i data-lucide="terminal" class="w-5 h-5 text-[#00ffd2]"></i>
                </div>
                <div>
                    <div class="flex items-center gap-2">
                        <span class="text-xl font-bold tracking-widest text-[#00ffd2] drop-shadow-[0_0_8px_rgba(0,255,210,0.5)]">VINI AI</span>
                        <span class="text-[10px] bg-[#00ffd2]/10 text-[#00ffd2] px-1.5 py-0.5 rounded border border-[#00ffd2]/20 font-bold uppercase tracking-wider">Python Core</span>
                    </div>
                    <div class="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                        <span class="inline-block w-2.5 h-2.5 rounded-full bg-[#00ffd2] animate-pulse shadow-[0_0_8px_rgba(0,255,178,0.8)]"></span>
                        <span>Backend FastAPI Rápido e Seguro</span>
                    </div>
                </div>
            </div>

            <div class="flex items-center gap-2">
                <!-- Seletor do Modelo -->
                <div class="flex items-center gap-1.5 bg-[#121824] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-300">
                    <i data-lucide="cpu" class="w-4 h-4 text-[#00ffd2]"></i>
                    <select id="model-select" class="bg-transparent border-none outline-none text-[#ebeeff] font-mono cursor-pointer pr-1">
                        <option value="gemini-3.5-flash" class="bg-[#0c1017]">VINI AI Core (Flash)</option>
                        <option value="gemini-3.1-flash-lite" class="bg-[#0c1017]">VINI AI Lite (Flash Lite)</option>
                        <option value="gemini-3.1-pro-preview" class="bg-[#0c1017]">VINI AI Supreme (Pro)</option>
                    </select>
                </div>

                <!-- Exportar -->
                <button onclick="exportMarkdown()" class="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#121824] border border-slate-800 hover:border-[#00ffd2]/40 text-slate-300 hover:text-[#00ffd2] transition-all px-3 py-1.5 rounded">
                    <i data-lucide="file-down" class="w-4 h-4"></i>
                    <span class="hidden sm:inline">Exportar</span>
                </button>

                <!-- Reset -->
                <button onclick="resetChat()" class="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#121824] border border-slate-800 hover:border-red-500/40 text-slate-300 hover:text-[#ff5252] transition-all px-3 py-1.5 rounded">
                    <i data-lucide="rotate-ccw" class="w-4 h-4"></i>
                    <span class="hidden sm:inline">Reset</span>
                </button>
            </div>
        </div>
    </header>

    <!-- Área de Conteúdo Central (Chat + Sidebar) -->
    <div class="flex-1 flex overflow-hidden relative z-10 max-w-7xl mx-auto w-full">
        
        <!-- Chat Container -->
        <main class="flex-1 flex flex-col min-w-0 overflow-y-auto py-6 scrollbar-thin">
            <div id="messages-container" class="max-w-5xl mx-auto w-full px-4 space-y-6"></div>
        </main>

        <!-- Barra Lateral Cyberpunk de Especialidades -->
        <aside id="sidebar" class="hidden lg:flex flex-col w-80 border-l border-slate-800 bg-[#0c1017]/60 backdrop-blur-sm shrink-0 overflow-y-auto scrollbar-thin p-5 space-y-5 select-none">
            
            <div>
                <h2 class="text-xs font-bold uppercase tracking-widest text-[#00ffd2]/80 mb-1.5 flex items-center gap-1.5">
                    <i data-lucide="cpu" class="w-4 h-4 text-[#00ffd2]"></i>
                    Perfil do Engenheiro
                </h2>
                <p class="text-[10px] text-slate-400 leading-normal">
                    Selecione o arquétipo sênior que guiará a geração de código e as heurísticas no seu projeto Python.
                </p>
            </div>

            <!-- Botões de Especialidades -->
            <div class="space-y-2">
                
                <!-- Full-Stack Principal -->
                <button onclick="setSpecialty('fullstack')" id="spec-fullstack" class="w-full text-left p-2.5 rounded border transition-all cursor-pointer flex gap-3 text-xs border-[#00ffd2]/40 bg-[#00ffd2]/5 shadow-[0_0_8px_rgba(0,255,210,0.1)]">
                    <div class="p-1.5 rounded bg-[#0c1017] border border-slate-800 text-[#00ffd2] h-fit">
                        <i data-lucide="database" class="w-3.5 h-3.5"></i>
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center justify-between">
                            <span class="text-[11px] font-bold text-white tracking-tight">Full-Stack Principal</span>
                            <span id="badge-fullstack" class="text-[8px] bg-[#00ffd2]/10 text-[#00ffd2] font-bold px-1 py-0.2 rounded uppercase tracking-wider">Ativo</span>
                        </div>
                        <p class="text-[10px] text-slate-400 leading-tight mt-0.5">APIs FastAPI estruturadas, React layouts e rotas de banco.</p>
                    </div>
                </button>

                <!-- Otimizador de Performance -->
                <button onclick="setSpecialty('performance')" id="spec-performance" class="w-full text-left p-2.5 rounded border border-slate-800/80 bg-slate-900/40 hover:bg-slate-800/50 transition-all flex gap-3 text-xs">
                    <div class="p-1.5 rounded bg-[#0c1017] border border-slate-800 text-slate-500 h-fit">
                        <i data-lucide="zap" class="w-3.5 h-3.5"></i>
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center justify-between">
                            <span class="text-[11px] font-bold text-slate-300 tracking-tight">Otimizador de Performance</span>
                            <span id="badge-performance" class="text-[8px] bg-amber-500/10 text-amber-400 font-bold px-1 py-0.2 rounded uppercase tracking-wider hidden">Ativo</span>
                        </div>
                        <p class="text-[10px] text-slate-500 leading-tight mt-0.5">Complexidade Big-O reduzida, baixo uso de RAM/CPU e concorrência.</p>
                    </div>
                </button>

                <!-- Cyber Security Expert -->
                <button onclick="setSpecialty('security')" id="spec-security" class="w-full text-left p-2.5 rounded border border-slate-800/80 bg-slate-900/40 hover:bg-slate-800/50 transition-all flex gap-3 text-xs">
                    <div class="p-1.5 rounded bg-[#0c1017] border border-slate-800 text-slate-500 h-fit">
                        <i data-lucide="shield-check" class="w-3.5 h-3.5"></i>
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center justify-between">
                            <span class="text-[11px] font-bold text-slate-300 tracking-tight">Cyber Security Expert</span>
                            <span id="badge-security" class="text-[8px] bg-emerald-500/10 text-emerald-400 font-bold px-1 py-0.2 rounded uppercase tracking-wider hidden">Ativo</span>
                        </div>
                        <p class="text-[10px] text-slate-500 leading-tight mt-0.5">Código defensivo contra OWASP top 10 e validação rígida.</p>
                    </div>
                </button>

                <!-- Quant & Trading Master -->
                <button onclick="setSpecialty('trading')" id="spec-trading" class="w-full text-left p-2.5 rounded border border-slate-800/80 bg-slate-900/40 hover:bg-slate-800/50 transition-all flex gap-3 text-xs">
                    <div class="p-1.5 rounded bg-[#0c1017] border border-slate-800 text-slate-500 h-fit">
                        <i data-lucide="trending-up" class="w-3.5 h-3.5"></i>
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center justify-between">
                            <span class="text-[11px] font-bold text-slate-300 tracking-tight">Quant & Trading Master</span>
                            <span id="badge-trading" class="text-[8px] bg-purple-500/10 text-purple-400 font-bold px-1 py-0.2 rounded uppercase tracking-wider hidden">Ativo</span>
                        </div>
                        <p class="text-[10px] text-slate-500 leading-tight mt-0.5">Especialista em MQL4/MQL5, tickers, análise estatística e robôs.</p>
                    </div>
                </button>

            </div>

            <!-- Toggle Raciocínio Extremo -->
            <div class="pt-3.5 border-t border-slate-800">
                <div class="flex items-center justify-between p-2.5 rounded border border-slate-805 bg-[#080c12]">
                    <div class="flex items-center gap-2">
                        <i data-lucide="brain" id="brain-icon" class="w-4 h-4 text-[#00ffd2] animate-pulse"></i>
                        <div>
                            <span class="text-[10.5px] font-bold text-slate-200 block leading-tight">Supremo Raciocínio</span>
                            <span class="text-[8.5px] text-slate-505 block leading-tight">Deep Thinking multi-pass</span>
                        </div>
                    </div>
                    
                    <button onclick="toggleExtremeReasoning()" id="reasoning-toggle-btn" class="w-9 h-5.5 rounded-full p-0.5 transition-all outline-none border cursor-pointer bg-[#00ffd2]/10 border-[#00ffd2]/30 text-[#00ffd2]">
                        <div id="reasoning-toggle-thumb" class="w-4 h-4 rounded-full bg-[#00ffd2] shadow-[0_0_8px_rgba(0,255,210,0.7)] translate-x-3.5 transition-all"></div>
                    </button>
                </div>
            </div>

            <!-- Dica Dinâmica -->
            <div class="p-3 bg-[#00ffd2]/5 rounded border border-[#00ffd2]/10 text-slate-400 text-[10px] leading-relaxed mt-auto space-y-1">
                <div class="flex items-center gap-1 text-[#00ffd2] font-semibold text-[10.5px]">
                    <i data-lucide="sparkles" class="w-3.5 h-3.5 text-[#00ffd2] animate-pulse"></i>
                    Status: Engenheiro Ativo
                </div>
                <p id="specialty-hint-text">
                    VINI AI focará nos fluxos de ponta a ponta: estruturando banco de dados, rotas de alto nível e interfaces completas.
                </p>
            </div>

        </aside>
    </div>

    <!-- Rodapé Input -->
    <footer class="relative shrink-0 border-t border-slate-800 bg-[#0c1017]/95 backdrop-blur-md z-20 px-4 py-4 shadow-2xl">
        <div class="max-w-7xl mx-auto space-y-4">
            
            <!-- Sugestões de Prompt -->
            <div id="suggestions-panel" class="space-y-2 hidden">
                <span class="text-[11px] font-bold text-[#00ffd2]/70 uppercase tracking-widest flex items-center gap-1.5 px-0.5">
                    <i data-lucide="sparkles" class="w-3.5 h-3.5 animate-pulse"></i> Sugestões de Algoritmos
                </span>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <button onclick="insertSuggestion('Crie um script de automação em Python com BeautifulSoup para extrair notícias')" class="text-left py-2 px-3 bg-[#111822] hover:bg-[#15202e] border border-slate-800 hover:border-[#00ffd2]/40 rounded text-xs text-slate-300 hover:text-[#ebeeff] transition-all truncate">
                        &gt; Script de automação scraper em Python
                    </button>
                    <button onclick="insertSuggestion('Crie um bot de Trading em Python para analisar médias móveis simples')" class="text-left py-2 px-3 bg-[#111822] hover:bg-[#15202e] border border-slate-800 hover:border-[#00ffd2]/40 rounded text-xs text-slate-300 hover:text-[#ebeeff] transition-all truncate">
                        &gt; Bot de inteligência financeira em Python
                    </button>
                    <button onclick="insertSuggestion('Crie uma API REST em Python usando FastAPI com banco de dados SQLite')" class="text-left py-2 px-3 bg-[#111822] hover:bg-[#15202e] border border-slate-800 hover:border-[#00ffd2]/40 rounded text-xs text-slate-300 hover:text-[#ebeeff] transition-all truncate">
                        &gt; API RESTful em Python FastAPI
                    </button>
                    <button onclick="insertSuggestion('Escreva um script Python para redimensionar fotos em lote em uma pasta')" class="text-left py-2 px-3 bg-[#111822] hover:bg-[#15202e] border border-slate-800 hover:border-[#00ffd2]/40 rounded text-xs text-slate-300 hover:text-[#ebeeff] transition-all truncate">
                        &gt; Manipulação de mídia em massa em Python
                    </button>
                </div>
            </div>

            <!-- Input bar -->
            <div class="flex items-stretch gap-2.5">
                <div class="relative flex-1 bg-[#101622] rounded border border-slate-800 focus-within:border-[#00ffd2]/50 transition-all flex items-center p-1 px-3">
                    <span class="text-[#00ffd2] font-semibold text-sm mr-2 select-none self-start mt-2">$</span>
                    <textarea id="prompt-input" placeholder="Descreva a lógica, script ou algoritmo que precisa construir..." rows="1" class="w-full bg-transparent border-none outline-none text-[#ebeeff] placeholder:text-slate-500 font-mono text-sm py-2 resize-none max-h-48 overflow-y-auto leading-relaxed" style="height: 42px;"></textarea>
                </div>
                <button id="send-btn" onclick="sendMessage()" class="px-5 bg-[#00ffd2] hover:bg-[#00e1ba] disabled:bg-slate-800 text-[#0c1017] disabled:text-slate-500 font-bold font-mono text-sm tracking-wider flex items-center justify-center gap-1.5 rounded transition-all cursor-pointer shadow-md active:scale-95 shrink-0">
                    <i data-lucide="send" class="w-4 h-4"></i>
                    <span class="hidden sm:inline">Enviar</span>
                </button>
            </div>

            <!-- Dicas -->
            <div class="flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] text-slate-500">
                <span>[Enter] Envia · [Shift+Enter] Quebra linha · Histórico persistido localmente</span>
                <span class="flex items-center gap-1">Desenvolvido via FastAPI & Google Gemini</span>
            </div>
        </div>
    </footer>

    <script>
        let chatMessages = [];
        let isGenerating = false;
        let selectedSpecialty = localStorage.getItem("vini_ai_python_specialty") || "fullstack";
        let useExtremeReasoning = localStorage.getItem("vini_ai_python_extreme_reasoning") !== "false";

        const defaultWelcome = {
            id: 'welcome',
            role: 'assistant',
            content: `**VINI AI ONLINE** — Sistema Supremo de Programação Ativado. 🦾\\n\\nEste é o servidor de terminal local executado com **Python FastAPI** e integrado com a inteligência artificial do Google Gemini.\\n\\nPronto para conceber código profissional de alta performance para seus projetos.\\n\\nDe que software você precisa hoje?`,
            timestamp: getFormattedTime()
        };

        // Carrega inicialização
        window.addEventListener('DOMContentLoaded', () => {
            const saved = localStorage.getItem('vini_ai_python_messages');
            if (saved) {
                try {
                    chatMessages = JSON.parse(saved);
                } catch(e) {
                    chatMessages = [defaultWelcome];
                }
            } else {
                chatMessages = [defaultWelcome];
            }
            renderChat();
            updateSuggestionsVisibility();
            updateSpecialtyUI();
            updateExtremeReasoningUI();
            lucide.createIcons();
            
            // Textarea auto-resize
            const input = document.getElementById('prompt-input');
            input.addEventListener('input', () => {
                input.style.height = 'auto';
                input.style.height = Math.min(input.scrollHeight, 200) + 'px';
            });
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                }
            });
        });

        function getFormattedTime() {
            return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        }

        function updateSuggestionsVisibility() {
            const panel = document.getElementById('suggestions-panel');
            if (chatMessages.length <= 1) {
                panel.classList.remove('hidden');
            } else {
                panel.classList.add('hidden');
            }
        }

        function insertSuggestion(text) {
            sendMessage(text);
        }

        function saveMessages() {
            localStorage.setItem('vini_ai_python_messages', JSON.stringify(chatMessages));
        }

        function resetChat() {
            if (confirm("Deseja realmente limpar toda esta sessão de terminal da VINI AI?")) {
                chatMessages = [defaultWelcome];
                saveMessages();
                renderChat();
                updateSuggestionsVisibility();
            }
        }

        function setSpecialty(specId) {
            selectedSpecialty = specId;
            localStorage.setItem("vini_ai_python_specialty", specId);
            updateSpecialtyUI();
        }

        function toggleExtremeReasoning() {
            useExtremeReasoning = !useExtremeReasoning;
            localStorage.setItem("vini_ai_python_extreme_reasoning", String(useExtremeReasoning));
            updateExtremeReasoningUI();
        }

        function updateSpecialtyUI() {
            const specialties = ["fullstack", "performance", "security", "trading"];
            const hints = {
                fullstack: "VINI AI focará nos fluxos de ponta a ponta: estruturando banco de dados, rotas de alto nível e interfaces completas.",
                performance: "VINI AI otimizará agressivamente o código para menor complexidade ciclomática e latência mínima.",
                security: "VINI AI aplicará filtros anti-exploit e validações avançadas para produção indestrutível.",
                trading: "VINI AI usará as diretrizes mais rigorosas para MetaTrader, correlações quant e matemática aplicada."
            };

            specialties.forEach(id => {
                const btn = document.getElementById(`spec-\${id}`);
                const badge = document.getElementById(`badge-\${id}`);
                const iconContainer = btn.querySelector('.p-1.5');
                const titleSpan = btn.querySelector('span');

                if (id === selectedSpecialty) {
                    btn.className = "w-full text-left p-2.5 rounded border transition-all cursor-pointer flex gap-3 text-xs border-[#00ffd2]/40 bg-[#00ffd2]/5 shadow-[0_0_10px_rgba(0,255,178,0.06)]";
                    badge.classList.remove("hidden");
                    iconContainer.className = "p-1.5 rounded bg-[#0c1017] border border-[#00ffd2]/30 text-[#00ffd2] h-fit";
                    titleSpan.className = "text-[11px] font-bold text-white tracking-tight";
                } else {
                    btn.className = "w-full text-left p-2.5 rounded border border-slate-800 bg-slate-900/20 hover:bg-slate-800/30 transition-all flex gap-3 text-xs cursor-pointer";
                    badge.classList.add("hidden");
                    iconContainer.className = "p-1.5 rounded bg-[#0c1017] border border-slate-800 text-slate-500 h-fit";
                    titleSpan.className = "text-[11px] font-bold text-slate-400 tracking-tight";
                }
            });

            document.getElementById("specialty-hint-text").innerText = hints[selectedSpecialty];
        }

        function updateExtremeReasoningUI() {
            const btn = document.getElementById("reasoning-toggle-btn");
            const thumb = document.getElementById("reasoning-toggle-thumb");
            const icon = document.getElementById("brain-icon");

            if (useExtremeReasoning) {
                btn.className = "w-9 h-5.5 rounded-full p-0.5 transition-all outline-none border cursor-pointer bg-[#00ffd2]/10 border-[#00ffd2]/30 text-[#00ffd2]";
                thumb.className = "w-4 h-4 rounded-full bg-[#00ffd2] shadow-[0_0_8px_rgba(0,255,210,0.7)] translate-x-3.5 transition-all";
                icon.className = "w-4 h-4 text-[#00ffd2] animate-pulse";
            } else {
                btn.className = "w-9 h-5.5 rounded-full p-0.5 transition-all outline-none border cursor-pointer bg-slate-800 border-slate-700 text-slate-500";
                thumb.className = "w-4 h-4 rounded-full bg-slate-600 translate-x-0 transition-all";
                icon.className = "w-4 h-4 text-slate-500";
            }
        }

        function renderChat() {
            const container = document.getElementById('messages-container');
            container.innerHTML = '';

            chatMessages.forEach(msg => {
                const item = document.createElement('div');
                item.className = `flex gap-3.5 \${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`;
                
                const iconClass = msg.role === 'user' 
                    ? 'bg-slate-800/80 border-slate-700 text-slate-300' 
                    : 'bg-[#00ffd2]/10 border-[#00ffd2]/40 text-[#00ffd2]';
                
                const icon = msg.role === 'user' ? 'user' : 'terminal';
                
                const contentBg = msg.role === 'user'
                    ? 'bg-[#182337]/75 border-slate-700/60 text-[#edf3ff]'
                    : 'bg-[#0c121e]/90 border-[#00ffd2]/20 text-[#dde4f5]';

                const align = msg.role === 'user' ? 'items-end' : 'items-start';

                item.innerHTML = `
                    <div class="w-9 h-9 rounded-full border shrink-0 flex items-center justify-center \${iconClass}">
                        <i data-lucide="\${icon}" class="w-4 h-4"></i>
                    </div>
                    <div class="flex flex-col max-w-[85%] \${align}">
                        <div class="rounded-lg px-4 py-3 border font-sans text-[14px] leading-relaxed shadow-md \${contentBg}">
                            \${parseMarkdown(msg.content)}
                        </div>
                        <span class="text-[10px] text-slate-500 font-mono mt-1 px-1 flex items-center gap-2">
                            \${msg.timestamp}
                        </span>
                    </div>
                `;
                container.appendChild(item);
            });
            
            lucide.createIcons();
            container.lastElementChild?.scrollIntoView({ behavior: 'smooth' });
        }

        // Simula renderizador básico de markdown para blocos de código e negrito
        function parseMarkdown(content) {
            if (!content) return `<span class="flex items-center gap-1.5 text-xs text-[#00ffd2]"><span class="w-2 h-4 bg-[#00ffd2] cursor-blink inline-block"></span> Compilando resposta...</span>`;
            
            const parts = content.split(/(```[\\s\\S]*?```)/g);
            return parts.map(part => {
                if (part.startsWith('```') && part.endsWith('```')) {
                    const lines = part.slice(3, -3).split('\\n');
                    const lang = lines[0].trim() || 'txt';
                    const code = lines.slice(1).join('\\n').trim();
                    
                    return `
                        <div class="my-4 rounded border border-slate-800 bg-[#06090e] overflow-hidden shadow font-mono text-xs text-left">
                            <div class="flex items-center justify-between bg-[#0e141f] px-3.5 py-2 border-b border-slate-800/80">
                                <span class="uppercase text-slate-400 font-bold text-[10px] tracking-wider">\${lang}</span>
                                <div class="flex gap-2">
                                    <button onclick="downloadCode('\${lang}', \\\`\${encodeURIComponent(code)}\\\`)" class="text-slate-400 hover:text-[#00ffd2] text-[9px] flex items-center gap-1">
                                        <i data-lucide="file-down" class="w-3.5 h-3.5"></i> baixar
                                    </button>
                                    <button onclick="copyCode(this, \\\`\${encodeURIComponent(code)}\\\`)" class="text-slate-400 hover:text-[#00ffd2] text-[9px] flex items-center gap-1">
                                        <i data-lucide="copy" class="w-3.5 h-3.5"></i> copiar
                                    </button>
                                </div>
                            </div>
                            <pre class="p-4 overflow-x-auto leading-relaxed text-slate-100 bg-[#05080c] scrollbar-thin"><code>\${escapeHTML(code)}</code></pre>
                        </div>
                    `;
                } else {
                    return part.split('\\n').map(line => {
                        let text = line;
                        // Format bold **text**
                        text = text.replace(/\\*\\*(.*?)\\*\\*/g, '<strong class="text-[#00ffd2] font-semibold">\$1</strong>');
                        return `<span class="block min-h-[1.2rem]">\${text}</span>`;
                    }).join('');
                }
            }).join('');
        }

        function escapeHTML(str) {
            return str.replace(/[&<>'"]/g, 
                tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
            );
        }

        function copyCode(btn, encodedCode) {
            const code = decodeURIComponent(encodedCode);
            navigator.clipboard.writeText(code).then(() => {
                btn.innerHTML = '<i data-lucide="check" class="w-3.5 h-3.5 text-[#00ffd2]"></i> copiado';
                lucide.createIcons();
                setTimeout(() => {
                    btn.innerHTML = '<i data-lucide="copy" class="w-3.5 h-3.5"></i> copiar';
                    lucide.createIcons();
                }, 2000);
            });
        }

        function downloadCode(lang, encodedCode) {
            const code = decodeURIComponent(encodedCode);
            const extensions = { python: "py", py: "py", typescript: "ts", ts: "ts", javascript: "js", js: "js", cpp: "cpp", html: "html", css: "css", json: "json" };
            const ext = extensions[lang.toLowerCase()] || "txt";
            const blob = new Blob([code], { type: "text/plain;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `vini_ai_snippet.\${ext}`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }

        async function sendMessage(textToSend) {
            const prompt = textToSend || document.getElementById('prompt-input').value;
            if (!prompt.trim() || isGenerating) return;

            isGenerating = true;
            document.getElementById('prompt-input').value = '';
            document.getElementById('prompt-input').style.height = '42px';

            const userMsg = {
                id: `user-\${Date.now()}`,
                role: 'user',
                content: prompt,
                timestamp: getFormattedTime()
            };

            const assistantMsg = {
                id: `assistant-\${Date.now()}`,
                role: 'assistant',
                content: '',
                timestamp: getFormattedTime()
            };

            chatMessages.push(userMsg);
            chatMessages.push(assistantMsg);
            renderChat();
            updateSuggestionsVisibility();

            const selectedModel = document.getElementById('model-select').value;

            try {
                // Criação de canal de stream com o FastAPI usando fetch nativo com reader
                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        messages: chatMessages.slice(0, -1), // Envia histórico excluindo a mensagem em espera
                        model: selectedModel,
                        specialty: selectedSpecialty,
                        extremeReasoning: useExtremeReasoning
                    })
                });

                if (!response.ok) throw new Error("Servidor offline ou chave não configurada.");
                
                const reader = response.body.getReader();
                const decoder = new TextDecoder('utf-8');
                let outputText = '';

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    const chunk = decoder.decode(value);
                    const lines = chunk.split('\\n');

                    for (let line of lines) {
                        line = line.trim();
                        if (!line) continue;
                        if (line === 'data: [DONE]') break;
                        
                        if (line.startsWith('data: ')) {
                            try {
                                const dataObj = JSON.parse(line.slice(6));
                                if (dataObj.error) {
                                    throw new Error(dataObj.error);
                                }
                                if (dataObj.text) {
                                    outputText += dataObj.text;
                                    chatMessages[chatMessages.length - 1].content = outputText;
                                    renderChat();
                                }
                            } catch (e) {
                                if (e.message) throw e;
                            }
                        }
                    }
                }
            } catch(e) {
                chatMessages[chatMessages.length - 1].content = `⚠️ **VINI AI EXCEPTION:** \${e.message || "Erro de conexão"}\\n\\nCertifique-se de definir a chave de API correta por meio do arquivo .env ou do terminal.`;
                renderChat();
            } finally {
                isGenerating = false;
                saveMessages();
            }
        }

        function exportMarkdown() {
            const md = chatMessages.map(m => `### \${m.role === 'user' ? '👤 USUÁRIO' : '🦾 VINI AI'} — [\${m.timestamp}]\\n\\n\${m.content}\\n`).join('\\n---\\n\\n');
            const blob = new Blob([\`# LOG SESSÃO VINI AI (Python Core)\\n\\n\${md}\`], { type: "text/markdown;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `vini_ai_sessao_\${Date.now()}.md`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    </script>
</body>
</html>
""")
    except Exception as e:
        print(f"[VINI AI ERROR] Não foi possível salvar o HTML cyberpunk resiliente: {e}")

# Agora monta os estáticos com segurança e aciona o suporte
if os.path.exists(dist_path):
    print(f"[VINI AI] Servindo arquivos de produção React em: {dist_path}")
    app.mount("/", StaticFiles(directory=dist_path, html=True), name="dist")
elif os.path.exists(static_path):
    print(f"[VINI AI] Servindo pasta estática em: {static_path}")
    app.mount("/", StaticFiles(directory=static_path, html=True), name="static")


if __name__ == "__main__":
    import uvicorn
    # Inicia o servidor local na porta dinâmica para evitar colisão
    port = int(os.environ.get("PORT", "8000"))
    print(f"[VINI AI] Servidor Python FastAPI iniciando na porta {port}...")
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
