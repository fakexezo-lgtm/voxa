# Data Flow Diagrams

## 1. Generation Pipeline (Request Path)
User -> Frontend -> Vercel API -> Groq API -> Supabase DB -> Frontend

## 2. Profile Sync
Auth State Change -> Context Refresh -> Supabase Query -> Local State Update

## 3. Payment Verification
User Upload -> Storage Bucket -> Payments Table -> Admin Dashboard -> DB Update -> User Profile Sync
