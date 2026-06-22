# ItemBank Demo

ระบบสาธิตสร้างข้อสอบ O-NET ป.6 ด้วย DeepSeek มีทั้ง Next.js version สำหรับ deploy บน Vercel และ Python version เดิมสำหรับทดสอบในเครื่อง

## Applications

- [`nextjs-app/`](./nextjs-app) — Next.js, TypeScript, Tailwind CSS; ใช้เป็นรุ่นหลักและ deploy บน Vercel
- [`python-app/`](./python-app) — Python standard library + HTML/Tailwind/JavaScript version เดิม

## Run Next.js

```bash
cd nextjs-app
cp .env.example .env.local
# ใส่ DEEPSEEK_API_KEY ใน .env.local
npm install
npm run dev
```

## Run Python

```bash
cd python-app
export DEEPSEEK_API_KEY='your_new_key'
python3 server.py
```

เปิด http://127.0.0.1:8000 และรัน test ด้วย `python3 -m unittest test_server.py`

## Vercel

Import repository นี้แล้วตั้ง Root Directory เป็น `nextjs-app` จากนั้นเพิ่ม `DEEPSEEK_API_KEY` ใน Vercel Environment Variables

ห้าม commit API key หรือตั้งชื่อเป็น `NEXT_PUBLIC_*`
