# AK Tech — نظام إدارة شركة البرمجة

سيستم داخلي لمستخدم واحد: عملاء، مشاريع، عقود صيانة، دفعات، خزنة/مصاريف، وتنبيهات (داخل السيستم + إيميل + واتساب).

## التقنيات
- **Frontend:** React (Vite) — عربي RTL
- **Backend:** Django + Django REST Framework + JWT
- **Database:** PostgreSQL (أو SQLite للتطوير المحلي)

## التشغيل السريع

### 1) إعداد البيئة
```bash
cp .env.example .env
```

افتراضياً `USE_SQLITE=True` عشان تشتغل من غير Docker.

مع PostgreSQL عبر Docker:
```bash
# عدّل .env: USE_SQLITE=False
docker compose up -d
```

### 2) الباكند
```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# Linux/macOS
# source .venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

حساب تجريبي إن تم إنشاؤه مسبقاً:
- المستخدم: `admin`
- كلمة المرور: `admin123`

### 3) الفرونت
```bash
cd frontend
npm install
npm run dev
```

افتح: [http://localhost:5173](http://localhost:5173)

الـ API على: [http://127.0.0.1:8000/api/](http://127.0.0.1:8000/api/)

## التنبيهات اليومية
يفحص عقود الصيانة (خلال 7 أيام / منتهية) والدفعات (خلال 3 أيام / متأخرة):

```bash
cd backend
python manage.py run_alerts
```

أو من الواجهة: زر **تشغيل فحص التنبيهات**.

يمكن جدولته بـ Windows Task Scheduler أو cron:
```bash
0 9 * * * cd /path/to/backend && .venv/bin/python manage.py run_alerts
```

## الإيميل المجاني (Gmail)
1. فعّل 2-Step Verification على Gmail.
2. أنشئ [App Password](https://myaccount.google.com/apppasswords).
3. في `.env`:
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=you@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
DEFAULT_FROM_EMAIL=AK Tech <you@gmail.com>
ADMIN_EMAIL=you@gmail.com
```

## واتساب (Meta Cloud API — حد مجاني)
1. أنشئ تطبيق على [Meta for Developers](https://developers.facebook.com/) وفعّل WhatsApp.
2. خذ `WHATSAPP_TOKEN` و `WHATSAPP_PHONE_NUMBER_ID`.
3. اضبط Webhook على:
   - URL: `https://YOUR-PUBLIC-URL/api/whatsapp/webhook/`
   - Verify token: نفس `WHATSAPP_VERIFY_TOKEN` في `.env`
4. في `.env`:
```env
WHATSAPP_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
WHATSAPP_VERIFY_TOKEN=systemak-verify-token
ADMIN_WHATSAPP_NUMBER=2010xxxxxxxx
WHATSAPP_ALERT_TEMPLATE_NAME=  # اختياري بعد موافقة Meta على قالب
```

- **الاستقبال:** مجاني — أي رقم يراسلك يتسجل كعميل/جهة واتساب.
- **الإرسال للأدمن:** يعتمد على نافذة المحادثة أو قالب معتمد؛ الحد المجاني الشهري محدود حسب سياسة Meta.

للتطوير المحلي للـ Webhook استخدم نفقاً مثل ngrok:
```bash
ngrok http 8000
```

## النشر على Vercel
السيستم منشور على [https://systemak.vercel.app](https://systemak.vercel.app).

- الواجهة تُبنى من `frontend/` كملفات ثابتة، والـ Django يشتغل كـ serverless function في [api/index.py](api/index.py) على مسار `/api` (نفس الدومين، بدون CORS).
- قاعدة البيانات: Neon Postgres متوصلة بالمشروع، و`DATABASE_URL` بيتضاف تلقائياً.
- التنبيهات اليومية: Vercel Cron بينادي `/api/cron/alerts/` كل يوم الساعة 9 صباحاً بتوقيت القاهرة، ومحمي بـ `CRON_SECRET`.
- متغيرات البيئة على Vercel: `SECRET_KEY`، `CRON_SECRET`، `DATABASE_URL`، وأضف متغيرات الإيميل وواتساب من لوحة Vercel لما تجهزها.

نشر تحديث جديد:
```bash
npx vercel deploy --prod
```

تشغيل migrations على قاعدة الإنتاج بعد أي تعديل في النماذج:
```bash
npx vercel env pull .env.local
# انسخ DATABASE_URL_UNPOOLED من .env.local إلى متغير DATABASE_URL ثم:
cd backend
python manage.py migrate
```

تغيير كلمة مرور الأدمن على الإنتاج (بنفس `DATABASE_URL`):
```bash
python manage.py changepassword admin
```

## الوحدات
| الوحدة | الوظيفة |
|--------|---------|
| العملاء | بيانات + مشاريع/صيانة/دفعات/واتساب |
| المشاريع | تفاصيل، تسليم، مبلغ، متبقي |
| الصيانة | بداية/نهاية اشتراك + حالة |
| المدفوعات | استحقاق، تسجيل مدفوع، يدخل الخزنة |
| الخزنة | رصيد، وارد/صادر، مصاريف |
| التنبيهات | داخل السيستم + إيميل + واتساب |

## ملاحظات
- مستخدم واحد (أدمن) — بدون أدوار متعددة.
- إعدادات SMTP/WhatsApp من `.env` وليست من الواجهة.
- غيّر `SECRET_KEY` وكلمة مرور الأدمن قبل أي نشر حقيقي.
