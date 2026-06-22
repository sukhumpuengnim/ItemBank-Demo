<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Project rules

- Read `CONTEXT.md` before changing architecture or the DeepSeek request format.
- Keep `DEEPSEEK_API_KEY` server-side; never expose it through `NEXT_PUBLIC_*` or commit `.env*`.
- Curriculum dropdowns must remain dependent: subject → strand → standard → indicator.
- Treat DeepSeek output as untrusted and validate it in `lib/exam.ts` before rendering.
- Keep the original non-Next.js application outside this repository untouched.
- Before committing, run `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`.
