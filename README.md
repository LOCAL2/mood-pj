# Healthy Me - Mood Tracker

เว็บแอปพลิเคชันสำหรับบันทึกอารมณ์รายวัน เพื่อติดตามสุขภาพจิตและพฤติกรรมของคุณ

## ✨ คุณสมบัติหลัก

- 📝 **บันทึกอารมณ์รายวัน** - เลือกอารมณ์ เพิ่มบันทึก แนบรูปภาพ และติดตามพฤติกรรม
- 📅 **ปฏิทินอารมณ์** - ดูอารมณ์ในรูปแบบปฏิทินพร้อมสีสันที่แตกต่าง
- 📊 **สถิติและการวิเคราะห์** - กราฟแสดงแนวโน้มอารมณ์และข้อมูลเชิงลึก
- 📖 **ประวัติการบันทึก** - ค้นหาและดูประวัติการบันทึกทั้งหมด
- 🔐 **ระบบยืนยันตัวตน** - รองรับทั้งการสมัครสมาชิกและการใช้งานแบบไม่ต้องสมัคร
- 🌐 **ทำงานออฟไลน์** - บันทึกข้อมูลได้แม้ไม่มีอินเทอร์เน็ต พร้อมซิงค์อัตโนมัติ
- 📱 **Responsive Design** - ใช้งานได้ทั้งบนมือถือและคอมพิวเตอร์

## 🚀 การติดตั้งและใช้งาน

### ข้อกำหนดเบื้องต้น

- Node.js (เวอร์ชัน 18 หรือใหม่กว่า)
- npm หรือ yarn

### การติดตั้ง

1. Clone repository
```bash
git clone <repository-url>
cd mood_pj
```

2. ติดตั้ง dependencies
```bash
npm install
```

3. ตั้งค่า Firebase (ถ้าต้องการใช้งานแบบออนไลน์)
   - สร้างโปรเจกต์ Firebase ใหม่
   - เปิดใช้งาน Authentication และ Firestore
   - คัดลอก `.env.example` เป็น `.env` และใส่ข้อมูล Firebase config

4. รันแอปพลิเคชัน
```bash
npm run dev
```

5. เปิดเบราว์เซอร์ไปที่ `http://localhost:5173`

### การ Build สำหรับ Production

```bash
npm run build
```

## 🛠️ เทคโนโลยีที่ใช้

- **Frontend**: React 19 + TypeScript + Vite
- **Styling**: CSS3 with responsive design
- **Database**: Firebase Firestore (พร้อม LocalStorage fallback)
- **Authentication**: Firebase Auth
- **Charts**: Chart.js + react-chartjs-2
- **Testing**: Vitest + React Testing Library

## 📱 การใช้งาน

### การเริ่มต้นใช้งาน

1. **เลือกวิธีการเข้าสู่ระบบ**
   - สมัครสมาชิกด้วยอีเมล (ข้อมูลจะถูกเก็บในคลาวด์)
   - ใช้งานแบบไม่ต้องสมัครสมาชิก (ข้อมูลจะถูกเก็บในเครื่อง)

2. **บันทึกอารมณ์รายวัน**
   - เลือกอารมณ์: ดี (เขียว), ปกติ (เหลือง), แย่ (แดง)
   - เพิ่มบันทึกข้อความ
   - แนบรูปภาพ (ถ้าต้องการ)
   - ติดตามพฤติกรรม: การสูบบุหรี่, การดื่มแอลกอฮอล์

3. **ดูข้อมูลในรูปแบบต่างๆ**
   - **ปฏิทิน**: ดูอารมณ์ในแต่ละวันผ่านปฏิทินสีสัน
   - **สถิติ**: ดูกราฟแนวโน้มและข้อมูลเชิงลึก
   - **ประวัติ**: ค้นหาและดูรายละเอียดการบันทึกในอดีต

## 🔧 การพัฒนา

### โครงสร้างโปรเจกต์

```
src/
├── components/          # React components
├── contexts/           # React contexts (Auth)
├── services/           # Business logic และ API calls
├── types/              # TypeScript type definitions
├── test/               # Test utilities และ setup
└── App.tsx            # Main application component
```

### การรันเทส

```bash
# รันเทสทั้งหมด
npm run test

# รันเทสแบบ watch mode
npm run test:watch

# รันเทสพร้อม coverage
npm run test:coverage
```

### การ Lint

```bash
npm run lint
```

## 🌟 คุณสมบัติพิเศษ

### ระบบ Offline-First
- ข้อมูลจะถูกบันทึกใน LocalStorage ก่อนเสมอ
- เมื่อมีอินเทอร์เน็ต ระบบจะซิงค์ข้อมูลไปยัง Firebase อัตโนมัติ
- แสดงสถานะการซิงค์แบบ real-time

### การจัดการข้อมูล
- ข้อมูลจะถูกเข้ารหัสก่อนเก็บ
- รองรับการ export/import ข้อมูล
- ระบบ backup อัตโนมัติ

### UI/UX
- ออกแบบแบบ Mobile-First
- รองรับ Dark/Light theme
- Animation และ transition ที่ลื่นไหล
- Accessibility compliant

## 📄 License

MIT License - ดูรายละเอียดใน [LICENSE](LICENSE) file

## 🤝 การมีส่วนร่วม

ยินดีรับ contributions! กรุณา:

1. Fork repository
2. สร้าง feature branch
3. Commit การเปลี่ยนแปลง
4. Push ไปยัง branch
5. สร้าง Pull Request

## 📞 การติดต่อ

หากมีคำถามหรือข้อเสนอแนะ กรุณาสร้าง Issue ใน repository นี้

---

**Healthy Me** - ดูแลสุขภาพจิตของคุณทุกวัน 💚