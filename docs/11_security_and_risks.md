# Security and Risks

## 1. Implemented Protections
- **RLS:** Mandatory Row-Level Security for all user data.
- **CORS:** Origin-restricted API access.
- **Sanitization:** Strict filtering of user-supplied URLs and prompts.

## 2. Key Risks
- **API Abuse:** Rate-limiting is essential to protect Groq/YouTube costs.
- **Service Role Leaks:** Avoid exposing service_role keys in the client bundle.
- **Third-Party Outages:** Dependence on Groq and Vercel availability.

## 3. Compliance
- Standard data isolation per tenant/user.
