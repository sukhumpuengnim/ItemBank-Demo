# Project Context

## Purpose

Demo สร้างข้อสอบ O-NET ระดับ ป.6 สำหรับวิชาภาษาไทย ภาษาอังกฤษ คณิตศาสตร์ และวิทยาศาสตร์ โดยใช้ DeepSeek สร้างโจทย์ ตัวเลือก เฉลย คำอธิบาย และรูป SVG เรขาคณิต

## Architecture

- Next.js App Router + TypeScript + Tailwind CSS
- หน้าเว็บเรียก `POST /api/generate`; API key อยู่ใน Route Handler ฝั่ง server เท่านั้น
- หลักสูตรอยู่ใน `data/curriculum.json` ไม่เชื่อมต่อ MSSQL
- UI ใช้สัดส่วน desktop 40:60 และเรียงเป็นคอลัมน์บน mobile
- รูปสี่เหลี่ยมคางหมูสร้างเป็น SVG จากข้อมูลที่ผ่าน validation ไม่ใช้ URL รูปจาก AI

## Invariants

- ID ของสาระ มาตรฐาน และตัวชี้วัดต้องสัมพันธ์กันตามลำดับใน JSON
- เมื่อเปลี่ยนค่าระดับบน ต้องล้างค่าระดับล่างทั้งหมด
- Request รับ prompt ไม่เกิน 1,000 ตัวอักษรและ payload ไม่เกิน 16 KB
- ข้อสอบต้องมี 4 ตัวเลือก คำตอบหนึ่งข้อ และ diagram รูปสี่เหลี่ยมคางหมูต้องมีมุมที่ไม่ทราบค่า `?` เพียงหนึ่งจุด
- ห้าม commit API key, `.env.local`, `.next/` หรือ `node_modules/`

## Deployment

Deploy บน Vercel โดยตั้ง `DEEPSEEK_API_KEY` ใน Project Environment Variables ระบบนี้เป็น demo สาธารณะจึงควรใช้ Deployment Protection หรือ Firewall เพื่อจำกัดค่าใช้จ่าย API

## Known constraints

- คุณภาพและความสอดคล้องของข้อสอบยังขึ้นกับ DeepSeek และข้อมูลตัวชี้วัดใน JSON
- `allowedDevOrigins` รองรับ `127.0.0.1` เพื่อให้ React hydration ทำงานเมื่อทดสอบผ่าน local IP
- ไม่มี authentication, persistence หรือระบบจัดการคลังข้อสอบ
