# Penvox 🚀

**Penvox** is a premium AI content engine that transforms ideas and YouTube videos into high-engagement posts for **LinkedIn, X (Twitter), and Reddit**. Built with a zero-cost, high-performance architecture, it empowers creators to maintain a professional social presence with surgical precision.

![Penvox Preview](/public/post%20preview.png)

## ✨ Core Features

- **Multi-Platform Intelligence**: Generate platform-specific content for LinkedIn, X, and Reddit simultaneously.
- **YouTube-to-Post Pipeline**: Deep-extract value from any YouTube video via transcript analysis.
- **Zero-Cost Architecture**: High-speed generation using **Vercel Serverless Functions** and **Groq AI**.
- **Admin Command Center**: Real-time management of users, subscriptions, and payment verifications.
- **Tiered Pricing System**: Built-in Free and Pro plans with specialized feature gates.
- **Template Fallback Engine**: Proprietary TypeScript-based template engine ensures 100% reliability even during API outages.
- **Premium Design System**: Fluid dark-glass aesthetics using GSAP animations and Tailwind CSS v4.

## 🛠️ Modern Tech Stack

- **Frontend**: React 18, Vite, GSAP (Advanced Animations), Tailwind CSS.
- **Backend/API**: Vercel Serverless Functions (Node.js/TypeScript).
- **Database**: Supabase (PostgreSQL, Auth, Real-time).
- **AI Engine**: Groq (Llama 3 70B), Gemini 2.0 (Backup).
- **Security**: Server-side validation, JWT-based auth, and rate limiting.

## 🚀 Getting Started

### Prerequisites
- Node.js (v20+)
- Supabase Project
- Groq API Key (for high-speed generation)
- Supadata API Key (for YouTube transcripts)

### Local Setup

1. **Clone & Install**
   ```bash
   git clone https://github.com/fakexezo-lgtm/penvox.git
   cd penvox
   npm install
   ```

2. **Environment Configuration**
   Create a `.env.local` for local development:
   ```env
   # Frontend
   VITE_SUPABASE_URL=your_url
   VITE_SUPABASE_ANON_KEY=your_key

   # Backend (Vercel)
   SUPABASE_SERVICE_ROLE_KEY=your_service_role
   GROQ_API_KEY=your_groq_key
   SUPADATA_API_KEY=your_supadata_key
   ```

3. **Database Migration**
   Apply the SQL migrations located in `./supabase/migrations/` to your Supabase instance to set up the Admin and Billing schema.

4. **Launch**
   ```bash
   npm run dev
   ```

## 📐 Architecture

Penvox has evolved from Edge Functions to a robust **Vercel API Layer**. This transition enables:
- **Transparent Output Labeling**: Know exactly which provider generated your content.
- **Hybrid Content Generation**: Intelligent fallback between AI models and local template variations.
- **Hardened Admin Workflow**: Secure verification of manual payments for regions without Stripe support.

## 🛡️ License

Distributed under the MIT License. See `LICENSE` for more information.

## 📧 Contact

Hamza Bukhari - [hamzabukhari07@gmail.com](mailto:hamzabukhari07@gmail.com)
Project Link: [https://github.com/fakexezo-lgtm/penvox](https://github.com/fakexezo-lgtm/penvox)

---
*Built with ❤️ for the modern creator by the Penvox Team.*
