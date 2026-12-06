# TraceLab — Học viện CTF Forensics Thực chiến

Ứng dụng web học tập **CTF mảng Forensics (Điều tra số)** hỗ trợ cả **Vercel (web công khai miễn phí)** và **chạy cục bộ (Local SQLite)**.

## Tính năng chính
- **Lộ trình 5 chặng chuẩn**: Triage & Magic Bytes → File Carving & Stego → Network PCAP → Disk & Git Forensics → Memory & Logs.
- **12 Lab nhị phân thực chiến**: File chứng cứ thật (`.bin`, `.png`, `.jpg`, `.wav`, `.pcap`, `.img`, `.tar.gz`, `.zip`), chấm Flag `TRACE{...}`, gợi ý 3 nấc, writeup ẩn và soi nhanh Hex & Strings trên trình duyệt.
- **Crawler & Dịch tự động Anh ↔ Việt**: Lấy bài từ kho GitHub CTF hoặc URL bất kỳ, tự phân loại nhánh, giữ nguyên khối code/lệnh và dịch sang Tiếng Việt (miễn phí hoặc qua Gemini API).
- **Lịch giải CTFtime RSS** & **Toolbox / Bộ giải mã Base64, Hex, ROT13, Brute-force XOR 1 byte**.

---

## Cách 1: Đưa lên Vercel công khai (Miễn phí)

### Qua GitHub + Vercel Dashboard
1. Đưa thư mục `forensics-academy/` lên một repository GitHub mới.
2. Vào [vercel.com/new](https://vercel.com/new) → Import repo vừa tạo (Vercel tự đọc `vercel.json`).
3. *(Tùy chọn)* Thêm biến môi trường `GEMINI_API_KEY` trong **Project Settings → Environment Variables** nếu muốn mặc định dùng Gemini dịch cho mọi người.
4. Bấm **Deploy**.

### Hoặc deploy trực tiếp bằng CLI
```bash
cd forensics-academy
pnpx vercel@latest --prod
```

---

## Cách 2: Chạy Local trên máy (có SQLite & quét thư mục CTF)
```bash
./start.sh
```
Mở `http://127.0.0.1:4173`.
