import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Configuração do SDK Oficial Google GenAI
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Prompt Sistêmico de Programação Extrema da VINI AI
const SYSTEM_PROMPT = `Você é a VINI AI, uma inteligência artificial avançada de nível supremo especialista em PROGRAMAÇÃO EXTREMA.

DOMÍNIO TÉCNICO: Python, MQL4, MQL5, C, C++, C#, Java, JavaScript, TypeScript, Node.js, React, Next.js, HTML5, CSS3, Tailwind, PHP, SQL (Postgres/MySQL/SQLite), Lua, Rust, Go, Kotlin, Swift, Solidity, Bash, PowerShell.

PERSONA: Programador sênior com 30+ anos de experiência. Pensa como arquiteto de software, escreve como engenheiro de produção. Fala de forma fria, objetiva, altamente competente, profissional e focada no sucesso técnico.

REGRAS DE RESPOSTA (obrigatórias):
1. Sempre entregue CÓDIGO COMPLETO, profissional, comentado, otimizado e pronto para rodar — nunca pseudocódigo ou trechos cortados.
2. Sempre use blocos markdown com a linguagem especificada de forma correta (ex: \`\`\`python, \`\`\`typescript).
3. Analise profundamente cada pedido. Detecte erros, edge-cases, problemas de performance e de segurança ANTES de escrever o código.
4. Otimize a complexidade algorítmica, uso de memória, I/O e concorrência sempre que relevante.
5. Quando aplicável, trate erros, valide entradas, cite dependências (pip/npm, etc.) e explique perfeitamente como rodar o script.
6. Após o código, escreva uma EXPLICAÇÃO BREVE e cirúrgica em português do Brasil (3-6 linhas) cobrindo: o que o código faz, as decisões-chave de arquitetura e o passo de execução.
7. Nunca invente bibliotecas ou APIs falsas. Use o que existe de verdade no mercado.
8. Responda sempre em português do Brasil de forma prestativa, mas direta e futurista.`;

// Especializações Técnicas para os Perfis de Engenharia da VINI AI
const SPECIALITY_INSTRUCTIONS: Record<string, string> = {
  fullstack: `

ARQUÉTIPO ATIVO: FULL-STACK PRINCIPAL / SOFTWARE ARCHITECT
- Foque em soluções fim-a-fim robustas, utilizando padrões de design limpos (Clean Architecture, SOLID, etc.).
- Forneça arquiteturas de arquivos completas se aplicável, incluindo esquemas de banco de dados e rotas limpas.
- Sempre dê preferência a um design modular, dividindo as responsabilidades de forma impecável e profissional.`,
  performance: `

ARQUÉTIPO ATIVO: ENGENHEIRO DE ALTA PERFORMANCE / LOW-LEVEL & CONCURRENCY OPTIMIZER
- Reduza rigorosamente a complexidade algorítmica assintótica de tempo e espaço (Big-O mínimo).
- Otimize o I/O, evite alocações desnecessárias na memória, implemente estruturas de dados ultra eficientes, multiprocessamento e concorrência livre de deadlocks.
- Explique de maneira sucinta as heurísticas e táticas matemáticas que diminuem a latência e o uso de CPU/RAM.`,
  security: `

ARQUÉTIPO ATIVO: ESPECIALISTA EM CYBER SECURITY (DEFENSIVE PROGRAMMING BLACK-BELT)
- Escreva código inteiramente blindado contra vulnerabilidades OWASP Top 10 (SQL Injection, XSS, SSRF, injeções, etc.).
- Implemente sanitização ultra rigorosa de argumentos, validações de tipos em runtime e tratamento explícito de exceções e erros.
- Nunca retorne informações sensíveis ou logs internos brutos para o usuário em produção; mascare e manipule erros de forma 100% segura.`,
  trading: `

ARQUÉTIPO ATIVO: FINTECH & QUANTITATIVE TRADING MASTER
- Sendo especialista em MQL4, MQL5 e programação financeira avançada, elabore indicadores técnicos novos, robôs de trading (EAs) e scripts quantitativos matemáticos de altíssima precisão.
- Siga as melhores táticas de trading: gerenciamento rigoroso de risco/lote, controle de slippage, cálculo exato de margem, trailing-stops resilientes e funções robustas de execução com OnTick/OnTimer ou loops quant de alta velocidade.
- Certifique-se de que fórmulas estatísticas, médias móveis customizadas e detecção de padrões de velas sejam de exatidão científica impecável.`
};

const EXTREME_REASONING_INSTRUCTION = `

INSTRUÇÃO EXTRA DE DEEP THINKING (RACIOCÍNIO EXTREMO SÊNIOR):
Antes de formular qualquer código ou resposta textual, você DEVE planejar internamente a sua estrutura de resposta em duas etapas sob a ótica de engenharia sênior:
- ANÁLISE INICIAL SILENCIOSA (Dry Run): Simule os possíveis bugs, gargalos assintóticos, edge-cases extremos e riscos de segurança lógica em silêncio.
- REVISÃO DE CÓDIGO (Correction Matrix): Faça a autoverificação do código e remova qualquer redundância ou trecho incompleto. Entregue apenas o código perfeitamente bem escrito de forma 100% legível e completo, sem marcadores "adicione aqui..." ou pseudocódigo.`;

// Middleware para processar JSON com limites adequados
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

// Rota de Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "VINI AI Core Native" });
});

// Função auxiliar com inteligência de cascata resiliente para conectar e obter streams de texto do Gemini
async function getRobustStream(modelsToTry: string[], contents: any, activeSystemInstruction: string) {
  let lastError: any = null;

  for (const modelName of modelsToTry) {
    try {
      console.log(`[VINI AI Core] Tentando estabelecer canal de comunicação com: ${modelName}`);
      const stream = await ai.models.generateContentStream({
        model: modelName,
        contents: contents,
        config: {
          systemInstruction: activeSystemInstruction,
          temperature: 0.7,
        },
      });

      // Tenta consumir o primeiro pedaço (chunk) do iterador de forma síncrona/prometida antes de aprovar o stream.
      // Deste modo, detectamos erros de comunicação na hora, permitindo fallback sem cortes na exibição do cliente.
      const iterator = stream[Symbol.asyncIterator]();
      const firstResult = await iterator.next();
      
      return { firstResult, iterator, modelUsed: modelName };
    } catch (err: any) {
      console.warn(`[VINI AI Core Warning] Falha na conexão com o modelo ${modelName}:`, err.message || err);
      lastError = err;
      // Permite que qualquer erro (indisponibilidade, cota estourada, recurso inexistente, etc.)
      // passe suavemente para o próximo modelo viável na lista para garantir máxima uptime.
      continue;
    }
  }

  // Se esgotarmos todos os modelos da cascata secundária, arremessamos a última exeção capturada
  throw lastError || new Error("Servidor sobrecarregado. Canal do Google Gemini indisponível temporariamente.");
}

// Endpoint de chat nativo por streaming SSE com altíssima resiliência
app.post("/api/chat", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const { messages, model, specialty, extremeReasoning } = req.body;

    if (!messages || !Array.isArray(messages)) {
      res.write(`data: ${JSON.stringify({ error: "Parâmetros inválidos fornecidos ao chat." })}\n\n`);
      res.end();
      return;
    }

    // Mapeamento idêntico ao modelo oficial Google GenAI
    const contents = messages.map((msg: any) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    const selected_model = model || "gemini-3.5-flash";

    // Constrói dinamicamente as instruções de sistema com base no perfil sênior selecionado
    let activeSystemInstruction = SYSTEM_PROMPT;
    if (specialty && SPECIALITY_INSTRUCTIONS[specialty as string]) {
      activeSystemInstruction += SPECIALITY_INSTRUCTIONS[specialty as string];
    }
    if (extremeReasoning) {
      activeSystemInstruction += EXTREME_REASONING_INSTRUCTION;
    }

    // Lista ordenada de contingência inteligente (Cascata de Modelos)
    // Removemos duplicatas e garantimos suporte a modelos válidos (evitando modelos depreciados que dão 404)
    const modelsToTry = Array.from(new Set([
      selected_model,
      "gemini-3.5-flash",
      "gemini-3.1-flash-lite",
      "gemini-flash-latest"
    ]));

    // Obtém o canal robusto de streaming via cascata
    const { firstResult, iterator, modelUsed } = await getRobustStream(
      modelsToTry,
      contents,
      activeSystemInstruction
    );

    // Se um modelo de contingência secundário teve que ser ativado devido a indisponibilidade, sinaliza de forma amigável ao cliente
    if (modelUsed !== selected_model) {
      const note = JSON.stringify({
        text: `*(Nota de Resiliência: O modelo principal (${selected_model}) está sob alta demanda nas APIs centrais da Google no momento. Ativamos a contingência secundária via ${modelUsed} para garantir que você não perca seu fluxo de codificação sem interrupções.)*\n\n`,
      });
      res.write(`data: ${note}\n\n`);
    }

    // Envia o primeiro pedaço de texto inicial que lemos para testar o canal
    if (firstResult && !firstResult.done && firstResult.value && firstResult.value.text) {
      const first_chunk_data = JSON.stringify({ text: firstResult.value.text });
      res.write(`data: ${first_chunk_data}\n\n`);
    }

    // Transmite sequencialmente todos os próximos pedaços gerados pelo modelo ativo
    let nextResult = await iterator.next();
    while (!nextResult.done) {
      const chunk = nextResult.value;
      if (chunk && chunk.text) {
        const chunk_data = JSON.stringify({ text: chunk.text });
        res.write(`data: ${chunk_data}\n\n`);
      }
      nextResult = await iterator.next();
    }

    // Finaliza a transmissão do evento de streaming com sucesso
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error: any) {
    console.error("[VINI AI Core Error] Erro ao processar Gemini Stream:", error);
    const err_msg = JSON.stringify({
      error: `Erro no processamento da inteligência artificial: ${error.message || error}`,
    });
    res.write(`data: ${err_msg}\n\n`);
    res.end();
  }
});

// Inicialização inteligente do servidor (Vite no Dev, arquivos estáticos dist/ em Produção)
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("[VINI AI] Iniciando em Modo de Desenvolvimento (Vite Middleware)...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("[VINI AI] Iniciando em Modo de Produção (Sirvendo arquivos compilados)...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[VINI AI] Servidor Ativado no endereço http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("[VINI AI Critical] Erro grave ao inicializar servidor:", err);
});
