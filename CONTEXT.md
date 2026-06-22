# Repository Context

Repository นี้เก็บโปรแกรมเดียวกันสอง implementation:

- `nextjs-app` คือรุ่นหลักสำหรับ Vercel
- `python-app` คือรุ่นเดิมที่ใช้ Python standard library server

ทั้งสองรุ่นใช้ JSON หลักสูตรภายในโปรเจกต์ ไม่เชื่อม MSSQL และเรียก DeepSeek ผ่าน backend เท่านั้น ห้ามนำ API key ไปไว้ใน browser code หรือ Git

รายละเอียด architecture ของรุ่น Next.js อยู่ใน `nextjs-app/CONTEXT.md`
