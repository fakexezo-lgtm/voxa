# Penvox 🚀

**Penvox** is a high-performance AI content generator that transforms your ideas and YouTube videos into structured, engaging posts for **LinkedIn, X (Twitter), and Reddit**. Built for creators, marketers, and busy professionals who want to maintain a consistent social presence with minimal effort.

![Penvox Preview](/public/post%20preview.png)

## ✨ Features

- **Multi-Platform Content**: Generate tailored posts for LinkedIn, X, and Reddit in one go.
- **YouTube to Post**: Paste a YouTube link, and Penvox extracts the transcript to create content based on the video's actual value.
- **AI Fallback System**: Reliable generation using a tiered provider system (Gemini -> OpenRouter -> Groq).
- **Customizable Tone**: Choose between Professional, Casual, or Creative tones.
- **Personal Library**: Save and manage your generated posts with real-time synchronization.
- **Image Support**: Upload custom images for your posts or use professional defaults.
- **Premium UI**: Fluid animations powered by GSAP and a sleek, responsive design with Tailwind CSS.

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, GSAP (Animations), Tailwind CSS.
- **Backend**: Supabase (PostgreSQL, Auth, Storage).
- **Compute**: Supabase Edge Functions (Deno).
- **AI Models**: Google Gemini 2.5, Mistral Small, Llama 3 (via Groq/OpenRouter).
- **APIs**: Supadata (YouTube Transcripts).

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- Supabase account and project
- API keys for AI providers (Google AI Studio, OpenRouter, Groq)
- Supadata API key

### Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/fakexezo-lgtm/penvox.git
   cd penvox
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Variables**
   Create a `.env` file in the root:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Edge Function Configuration**
   Set up your secrets in Supabase:
   ```bash
   supabase secrets set GEMINI_API_KEY=xxx OPENROUTER_API_KEY=xxx GROQ_API_KEY=xxx SUPADATA_API_KEY=xxx
   ```

5. **Start the dev server**
   ```bash
   npm run dev
   ```

## 📐 Architecture

Penvox is built with a **"Stability First"** approach. It features a hardened authentication lifecycle to prevent session deadlocks and a robust transcript extraction pipeline. For detailed technical specifications, refer to the [MASTER_SYSTEM_DOCUMENT.md](./MASTER_SYSTEM_DOCUMENT.md).

## 🛡️ License

Distributed under the MIT License. See `LICENSE` for more information.

## 📧 Contact

Hamza Bukhari - [hamzabukhari07@gmail.com](mailto:hamzabukhari07@gmail.com)
Project Link: [https://github.com/fakexezo-lgtm/penvox](https://github.com/fakexezo-lgtm/penvox)

---
*Built with ❤️ for the modern creator.*
