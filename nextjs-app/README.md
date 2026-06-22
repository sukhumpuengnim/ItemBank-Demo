# O-NET AI Item Builder — Next.js

ระบบสาธิตสร้างข้อสอบ O-NET ป.6 ด้วย DeepSeek สร้างด้วย Next.js App Router, TypeScript และ Tailwind CSS ข้อมูลหลักสูตรอ่านจาก `data/curriculum.json` โดยไม่ต้องใช้ MSSQL

## รันในเครื่อง

```bash
cp .env.example .env.local
# แก้ .env.local แล้วใส่ DeepSeek API key ใหม่
npm install
npm run dev
```

เปิด URL ที่ Next.js แจ้งใน terminal (ปกติคือ http://localhost:3000; ถ้า port ถูกใช้งานจะเป็น 3001) ส่วน production local ใช้ `npm run build && npm run start`

## โครงสร้างหลัก

- `app/` — หน้า App Router และ Route Handler สำหรับ DeepSeek
- `components/` — แบบฟอร์ม ผลลัพธ์ข้อสอบ และรูป SVG
- `data/curriculum.json` — ข้อมูลสาระ มาตรฐาน และตัวชี้วัดแบบต่อเนื่อง
- `lib/exam.ts` — validation, prompt และ type ของข้อสอบ

บริบทและข้อตกลงทางเทคนิคอยู่ใน [CONTEXT.md](./CONTEXT.md)

## Deploy บน Vercel

1. Push โฟลเดอร์นี้ขึ้น Git repository แล้ว Import โปรเจกต์ใน Vercel
2. ถ้า Import repository หลักที่มีโปรแกรมเดิมอยู่ด้วย ให้ตั้ง Root Directory เป็น `nextjs-app`; ถ้า push โฟลเดอร์นี้แยกเป็น repository ไม่ต้องตั้ง
3. ใน Project Settings → Environment Variables เพิ่ม `DEEPSEEK_API_KEY` ให้ครบ Production, Preview และ Development ตามที่ต้องการ
4. Deploy — Vercel จะตรวจจับ Next.js และใช้ build command ให้อัตโนมัติ

ห้ามตั้งชื่อ key เป็น `NEXT_PUBLIC_*` เพราะจะถูกฝังใน JavaScript ฝั่ง browser ควรเปลี่ยน key เดิมที่เคยถูกเผยแพร่ และถ้าเปิด demo สาธารณะให้เปิด Vercel Deployment Protection/Firewall เพื่อจำกัดการใช้ API

## ตรวจสอบ

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

หากต้อง rollback ให้ Promote deployment ก่อนหน้าใน Vercel กลับเป็น Production ปัจจุบัน `npm audit` รายงานช่องโหว่ระดับ moderate ใน PostCSS ที่มากับ Next.js 16.2.9 และยังไม่มี non-breaking fix; ไม่ควรใช้ `npm audit fix --force` เพราะจะ downgrade Next.js เป็นรุ่นเก่า
