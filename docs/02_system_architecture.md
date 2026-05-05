# System Architecture

## 1. High-Level Overview
A hybrid serverless architecture combining a React SPA with Vercel Serverless Functions and Supabase BaaS.

## 2. Component Diagram (Conceptual)
- **Frontend:** React + Vite (Hosted on Vercel)
- **Backend API:** Vercel Functions (Node.js)
- **Database/Auth:** Supabase (PostgreSQL + GoTrue)
- **AI Core:** Groq Cloud (LLaMA 3 API)

## 3. Communication Patterns
- **Client to DB:** Direct (Supabase Client) for real-time data and simple CRUD.
- **Client to Logic:** HTTP POST to Vercel Functions for heavy computation (AI/Transcripts).
- **Backend to DB:** Supabase Service Role (Admin) for bypassing RLS in protected logic.
