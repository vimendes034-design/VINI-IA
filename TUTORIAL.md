# 🤖 VINI AI — Manual de Instalação e Execução em Python

Este guia prático ensina passo a passo como rodar todo o sistema de **Programação Extrema da VINI AI** localmente em sua máquina utilizando **Python** e o framework de alta performance **FastAPI**.

A aplicação foi totalmente portada para Python e utiliza a nova biblioteca de última geração oficial do Google: a `google-genai`.

---

## 📋 Pré-requisitos

Antes de iniciar, certifique-se de possuir instalado em seu sistema:
- **Python 3.10** ou versão superior.
- Uma chave de API do Gemini (**GEMINI_API_KEY**). Você pode obtê-la gratuitamente no [Google AI Studio](https://aistudio.google.com).

---

## 🛠️ Passo 1: Estrutura de Arquivos Necessários

Certifique-se de que possui os seguintes arquivos na pasta do seu projeto:

```text
meu-projeto-vini-ai/
├── static/
│   └── index.html      # O frontend terminal cyberpunk
├── .env                # Suas chaves de ambiente secretas
├── main.py             # Servidor Backend em FastAPI
└── requirements.txt    # Lista de dependências Python
```

---

## 🚀 Passo 2: Instalação e Configuração

> [!CRITICAL]
> **ATENÇÃO ANTES DE DIGITAR QUALQUER COMANDO:** 
> Você **DEVE** navegar no seu terminal até a pasta onde extraiu/baixou este projeto!
> Se você tentar rodar os comandos sem fazer isso, o terminal reportará o erro: 
> `ERROR: Could not open requirements file: [Errno 2] No such file or directory: 'requirements.txt'`.
>
> **Como resolver:** Use o comando `cd` (Change Directory) seguido do caminho da pasta do projeto. Exemplo:
> ```bash
> # No Windows/Mac/Linux (ajuste para a sua pasta real):
> cd C:\Users\SeuUsuario\Downloads\nome-do-projeto
> # Ou arrastar a pasta para dentro do terminal após digitar "cd "
> ```

Siga os comandos abaixo no terminal da sua máquina (Prompt de comando ou Bash) dentro da pasta do projeto:

### 1. Criar um Ambiente Virtual (Recomendado)
Para isolar as dependências e evitar conflitos no seu sistema operacional:

- **No Windows:**
  ```bash
  python -m venv venv
  .\venv\Scripts\activate
  ```

- **No macOS / Linux:**
  ```bash
  python3 -m venv venv
  source venv/bin/activate
  ```

### 2. Instalar Dependências
Instale as bibliotecas requeridas pelo projeto usando o instalador `pip`:

```bash
pip install -r requirements.txt
```

As principais bibliotecas instaladas são:
- `fastapi`: O framework web assíncrono.
- `uvicorn`: O servidor web ASGI para rodar o FastAPI.
- `google-genai`: O novo SDK oficial do Google para falar com o Gemini.
- `python-dotenv`: Para carregar as credenciais secretas do arquivo `.env`.

---

## 🔑 Passo 3: Configurar a Chave API do Gemini

Crie um arquivo texto com o nome exato `.env` na raiz do seu projeto (na mesma pasta do arquivo `main.py`):

```env
# Insira sua chave obtida no Google AI Studio
GEMINI_API_KEY="AIzaSy..."
```

*(Obs: Nunca compartilhe este arquivo .env ou envie-o para repositórios públicos de código!)*

---

## ⚡ Passo 4: Executar o Aplicativo

Com o ambiente virtual ativo e o arquivo `.env` preenchido, execute o arquivo principal usando o interpretador do Python:

```bash
python main.py
```

Você verá a seguinte mensagem de inicialização no terminal:

```text
[VINI AI] Cliente do Google GenAI Python inicializado com sucesso!
[VINI AI] Servidor de produção iniciando em http://localhost:8000
INFO:     Started server process [23348]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

---

## 🌐 Passo 5: Acessar a Interface de Programação

Abra o seu navegador web de preferência e digite o endereço local:

👉 **[http://localhost:8000](http://localhost:8000)**

Pronto! Você terá o terminal hacker de inteligência cibernética rodando localmente na sua máquina, capaz de receber comandos, trocar modelos, persistir conversas e transmitir as streams de código caractere por caractere (streaming SSE) com velocidade extrema e zero lag!

---

## 💡 Dicas de Uso Técnico

- **Linguagens Suportadas:** Peça à VINI AI para estruturar lógica em Python, MQL4, MQL5, Javascript, Rust ou C++. O sistema de renderização do painel irá identificar a linguagem e fornecer botões autônomos para você copiar o código de forma isolada, ou baixar as instruções diretamente como um arquivo físico de script na extensão certa (ex: `.py`, `.ts`).
- **Histórico Persistente:** Todas as mensagens que você envia ficam salvas de forma segura no banco de dados local do seu navegador (`localStorage`). Você pode reiniciar seu computador ou recarregar a aba, e continuará de onde parou. Use o botão **Reset** no canto superior direito para limpar a sessão.
