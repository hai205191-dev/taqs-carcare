import { useState, useEffect, useRef, useMemo } from 'react'
import './App.css'
import { supabase, loadSharedState, saveSharedState, loadSharedBookings, insertSharedBooking, patchSharedBooking, removeSharedBooking, uploadImage as uploadImageRemote, sendWhatsappOtp, verifyWhatsappOtp, signOutAuth, isAdminAllowed, sendPasswordReset, updatePassword, registerCustomer, resetCustomerPassword, signInCustomerByPhone } from './supabase'

/* ============================================
   TAQS CAR CARE - Premium Experience
   Notes: demo data is editable in Admin.
   ============================================ */

const WHATSAPP_NUMBER = '966550856550' // editable in code/admin settings display
const GOOGLE_REVIEWS_URL = 'https://www.google.com/maps/search/?api=1&query=TAQS+CAR+CARE' // replace with real listing URL
const MAP_EMBED_URL = 'https://www.google.com/maps?q=Riyadh%20Saudi%20Arabia&output=embed' // replace with real location embed

const CONTENT = {
  ar: {
    nav: { home: 'الرئيسية', services: 'الخدمات', work: 'أعمالنا', booking: 'الحجز', reviews: 'التقييمات', contact: 'التواصل', bookNow: 'احجز الآن', admin: 'الإدارة', login: 'تسجيل الدخول', logout: 'تسجيل الخروج', account: 'حسابي' },
    hero: {
      label: 'TAQS CAR CARE',
      titleA: 'سيارتك تستحق',
      titleB: 'عناية مختلفة',
      desc: 'نقدّم تجربة عناية بالسيارات بمعيار فاخر، من الغسيل الدقيق إلى اللمسة النهائية التي تليق بسيارتك.',
      cta: 'احجز موعدك الآن',
      cta2: 'شاهد أعمالنا',
      scroll: 'اسحب للأسفل',
      note: 'الحجز يُرسل كطلب ويتم تأكيده من الإدارة.',
    },
    stats: {
      rating: 'تقييم Google',
      reviews: 'مراجعة',
      outOf: 'من 5',
      source: 'بناءً على تقييمات Google المتاحة',
    },
    work: {
      label: 'أعمالنا على أرض الواقع',
      title: 'نتائج حقيقية',
      titleAccent: 'تُرى من أول نظرة',
      desc: 'صور من أعمال الغسيل والعناية. يمكنك استبدالها بصور المغسلة الحقيقية من لوحة الإدارة.',
      all: 'الكل',
      filters: { all: 'الكل', exterior: 'غسيل خارجي', interior: 'غسيل داخلي', foam: 'رغوة وتنظيف', polish: 'تلميع', beforeAfter: 'قبل وبعد' },
      before: 'قبل',
      after: 'بعد',
    },
    services: {
      label: 'الخدمات والأسعار',
      title: 'باقات عناية',
      titleAccent: 'بمعيار فاخر',
      desc: 'أسعار واضحة وقابلة للتعديل من لوحة الإدارة قبل الإطلاق الرسمي.',
      sar: 'ريال',
      book: 'احجز الخدمة',
      duration: 'المدة التقريبية',
      carType: 'نوع السيارة',
      editable: 'الأسعار قابلة للتعديل من لوحة الإدارة',
      featured: 'الأكثر طلبًا',
      items: [
        { id: 'small', name: 'غسيل سيارة صغيرة', price: 34, duration: '25-35 دقيقة', carType: 'سيارة صغيرة', desc: 'غسيل خارجي بعناية مع تجفيف ولمسة نهائية نظيفة.', features: ['غسيل خارجي يدوي', 'تنظيف الإطارات', 'تجفيف آمن', 'لمسة نهائية'], img: 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=1200&q=80&auto=format&fit=crop', cat: 'exterior' },
        { id: 'large', name: 'غسيل سيارة كبيرة', price: 48, duration: '35-45 دقيقة', carType: 'سيارة كبيرة / SUV', desc: 'غسيل مخصص للسيارات الكبيرة مع عناية كاملة بالهيكل الخارجي.', features: ['غسيل خارجي يدوي', 'عناية بالجنوط', 'تجفيف مايكروفايبر', 'لمعان الإطارات'], img: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=1200&q=80&auto=format&fit=crop', cat: 'exterior' },
        { id: 'inout', name: 'غسيل داخلي وخارجي', price: 55, duration: '60-75 دقيقة', carType: 'معظم السيارات', desc: 'باقة متوازنة تجمع نظافة الخارج وانتعاش الداخل (سعر تجريبي).', features: ['غسيل خارجي', 'تنظيف داخلي', 'مسح الطبلون والزجاج', 'تعطير خفيف'], img: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=1200&q=80&auto=format&fit=crop', cat: 'interior', popular: true, note: 'سعر تجريبي' },
        { id: 'vip', name: 'غسيل VIP', price: 75, duration: '90 دقيقة', carType: 'سيارات السيدان و SUV', desc: 'عناية أعلى بالتفاصيل لنتيجة أكثر تميزًا (سعر تجريبي).', features: ['غسيل داخلي وخارجي', 'تنظيف أدق للتفاصيل', 'عناية بالإطارات', 'لمسة فاخرة'], img: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&q=80&auto=format&fit=crop', cat: 'foam', note: 'سعر تجريبي' },
        { id: 'deep', name: 'تنظيف داخلي شامل', price: 60, duration: '75-120 دقيقة', carType: 'حسب حالة السيارة', desc: 'تنظيف داخلي أعمق للمقاعد والفتحات والأرضيات (سعر تجريبي).', features: ['كنس وشفط', 'تنظيف المقاعد والفتحات', 'مسح الأسطح', 'تعقيم خفيف'], img: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1200&q=80&auto=format&fit=crop', cat: 'interior', note: 'سعر تجريبي' },
        { id: 'tire', name: 'تلميع الإطارات', price: 15, duration: '10-15 دقيقة', carType: 'جميع السيارات', desc: 'إضافة سريعة تمنح الإطارات مظهرًا أنيقًا ولمعانًا واضحًا (سعر تجريبي).', features: ['تنظيف الإطار', 'تلميع مظهر', 'لمسة سريعة'], img: 'https://images.unsplash.com/photo-1552930294-6b595f4c2974?w=1200&q=80&auto=format&fit=crop', cat: 'polish', note: 'سعر تجريبي' },
      ],
    },
    booking: {
      label: 'نظام الحجز',
      title: 'احجز موعدك',
      titleAccent: 'بسهولة',
      desc: 'أرسل طلب الحجز وسيتم التواصل معك لتأكيد الموعد من الإدارة. لا يعتبر الحجز مؤكدًا إلا بعد اعتماد المغسلة.',
      formTitle: 'طلب حجز',
      name: 'الاسم',
      namePh: 'اسم العميل',
      phone: 'رقم التواصل',
      phonePh: '05XXXXXXXX',
      car: 'نوع السيارة',
      carPh: 'اختر نوع السيارة',
      service: 'الخدمة',
      servicePh: 'اختر الخدمة',
      date: 'التاريخ',
      time: 'الوقت',
      timePh: 'اختر الوقت',
      notes: 'ملاحظات (اختياري)',
      notesPh: 'أي تفاصيل إضافية...',
      submit: 'إرسال طلب الحجز',
      summary: 'ملخص الحجز',
      total: 'السعر التقريبي',
      pendingNote: 'سيتم إرسال الطلب للإدارة، والحجز يتأكد بعد اعتماد المغسلة.',
      successTitle: 'تم إرسال طلب الحجز',
      successDesc: 'طلبك وصل للإدارة وبانتظار الاعتماد. للتأكيد السريع يمكنك التواصل عبر واتساب.',
      whatsapp: 'إرسال الطلب عبر واتساب',
      newBooking: 'طلب جديد',
      statusPending: 'بانتظار اعتماد المغسلة',
      errors: { name: 'الرجاء إدخال الاسم', phone: 'أدخل رقم جوال صحيح', car: 'اختر نوع السيارة', service: 'اختر الخدمة', date: 'اختر التاريخ', time: 'اختر الوقت' },
      times: ['09:00 ص', '10:00 ص', '11:00 ص', '12:00 م', '01:00 م', '02:00 م', '03:00 م', '04:00 م', '05:00 م', '06:00 م', '07:00 م', '08:00 م', '09:00 م']
    },
    reviews: {
      label: 'التقييمات',
      title: 'ثقة العملاء',
      titleAccent: 'على Google',
      desc: 'نعرض التقييم العام المتاح. لا نضيف مراجعات مختلقة — يمكنك الاطلاع على التقييمات من المصدر.',
      basedOn: 'بناءً على 236 مراجعة على Google',
      ratingLabel: 'التقييم الحالي',
      viewOnGoogle: 'عرض التقييمات على Google',
      note: 'أسماء ومحتوى المراجعات التفصيلية تُعرض عبر رابط Google الرسمي.',
    },
    contact: {
      label: 'الموقع والتواصل',
      title: 'نخدمك',
      titleAccent: 'بسهولة',
      desc: 'تواصل معنا مباشرة أو احجز موعدك. عدّل بيانات الموقع وساعات العمل من لوحة الإدارة.',
      address: 'العنوان',
      addressVal: 'الرياض، المملكة العربية السعودية (عدّل العنوان من الإعدادات)',
      hours: 'أوقات العمل',
      phone: 'الهاتف / واتساب',
      call: 'اتصال مباشر',
      whatsapp: 'واتساب',
      directions: 'فتح الموقع على الخريطة',
      socials: 'روابط التواصل',
      noSocials: 'أضف روابط التواصل الاجتماعي عند توفرها.',
    },
    footer: {
      desc: 'TAQS CAR CARE — علامة عناية بالسيارات تهتم بالتفاصيل وتقدم تجربة نظافة بمعيار فاخر.',
      quick: 'روابط سريعة',
      contact: 'تواصل',
      rights: '© 2026 TAQS CAR CARE. جميع الحقوق محفوظة.',
      crafted: 'تصميم فاخر يعكس جودة الخدمة.',
    },
    admin: {
      title: 'لوحة إدارة TAQS',
      subtitle: 'إدارة الخدمات، الأسعار، الصور، الحجوزات، والإعدادات (نسخة تجريبية محلية).',
      loginTitle: 'دخول الإدارة',
      loginDesc: 'هذه لوحة تجريبية محلية. للإطلاق الحقيقي يُنصح بربطها بقاعدة بيانات وصلاحيات.',
      password: 'كلمة المرور',
      loginBtn: 'دخول',
      wrong: 'كلمة المرور غير صحيحة',
      logout: 'خروج',
      tabs: { bookings: 'الحجوزات', services: 'الخدمات', gallery: 'المعرض', settings: 'الإعدادات' },
      bookings: { title: 'طلبات الحجز', empty: 'لا توجد طلبات حجز بعد.', accept: 'قبول', reject: 'رفض', pending: 'بانتظار الاعتماد', accepted: 'مقبول', rejected: 'مرفوض', done: 'مكتمل', complete: 'إتمام' },
      services: { title: 'الخدمات والأسعار', save: 'حفظ', saved: 'تم الحفظ.', price: 'السعر', duration: 'المدة', carType: 'نوع السيارة' },
      gallery: { title: 'معرض الأعمال', add: 'إضافة صورة', url: 'رابط الصورة', caption: 'الوصف', category: 'التصنيف', addBtn: 'إضافة', delete: 'حذف', tip: 'أضف صور المغسلة الحقيقية (قبل/بعد/خارجي/داخلي/رغوة/تلميع).' },
      settings: { title: 'إعدادات التواصل والموقع', save: 'حفظ الإعدادات', saved: 'تم حفظ الإعدادات.', address: 'العنوان', map: 'رابط تضمين الخريطة (Embed URL)', google: 'رابط تقييمات Google', hours: 'ساعات العمل', whatsapp: 'رقم واتساب', instagram: 'إنستغرام (اختياري)', tiktok: 'تيك توك (اختياري)', x: 'X (اختياري)' },
    },
  },
  en: {
    nav: { home: 'Home', services: 'Services', work: 'Our Work', booking: 'Booking', reviews: 'Reviews', contact: 'Contact', bookNow: 'Book Now', admin: 'Admin', login: 'Log in', logout: 'Log out', account: 'Account' },
    hero: {
      label: 'TAQS CAR CARE',
      titleA: 'Your car deserves',
      titleB: 'a different kind of care',
      desc: 'A premium car care experience — from precise washing to the final touch your car deserves.',
      cta: 'Book your appointment',
      cta2: 'See our work',
      scroll: 'Scroll down',
      note: 'Bookings are requests and are confirmed by the team.',
    },
    stats: { rating: 'Google rating', reviews: 'reviews', outOf: 'out of 5', source: 'Based on available Google reviews' },
    work: {
      label: 'Our work in action',
      title: 'Real results,',
      titleAccent: 'seen at first glance',
      desc: 'Photos from our wash and care work. Replace with real shop photos from the admin panel.',
      all: 'All',
      filters: { all: 'All', exterior: 'Exterior', interior: 'Interior', foam: 'Foam & Cleaning', polish: 'Polish', beforeAfter: 'Before & After' },
      before: 'Before',
      after: 'After',
    },
    services: {
      label: 'Services & Pricing',
      title: 'Premium care',
      titleAccent: 'packages',
      desc: 'Clear prices, editable from the admin panel before official launch.',
      sar: 'SAR',
      book: 'Book service',
      duration: 'Estimated time',
      carType: 'Car type',
      editable: 'Prices are editable from the admin panel',
      featured: 'Most requested',
      items: [
        { id: 'small', name: 'Small Car Wash', price: 34, duration: '25-35 min', carType: 'Small car', desc: 'Careful exterior wash with safe drying and a clean finish.', features: ['Hand exterior wash', 'Tire cleaning', 'Safe drying', 'Finishing touch'], img: 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=1200&q=80&auto=format&fit=crop', cat: 'exterior' },
        { id: 'large', name: 'Large Car Wash', price: 48, duration: '35-45 min', carType: 'Large car / SUV', desc: 'Exterior wash tailored for larger vehicles with full body care.', features: ['Hand exterior wash', 'Wheel care', 'Microfiber drying', 'Tire shine'], img: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=1200&q=80&auto=format&fit=crop', cat: 'exterior' },
        { id: 'inout', name: 'Interior & Exterior Wash', price: 55, duration: '60-75 min', carType: 'Most cars', desc: 'A balanced package for a clean exterior and fresh interior (sample price).', features: ['Exterior wash', 'Interior cleaning', 'Dashboard & glass wipe', 'Light freshener'], img: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=1200&q=80&auto=format&fit=crop', cat: 'interior', popular: true, note: 'Sample price' },
        { id: 'vip', name: 'VIP Wash', price: 75, duration: '90 min', carType: 'Sedan & SUV', desc: 'Higher attention to detail for a more premium result (sample price).', features: ['Interior & exterior', 'Detailed cleaning', 'Tire care', 'Premium touch'], img: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&q=80&auto=format&fit=crop', cat: 'foam', note: 'Sample price' },
        { id: 'deep', name: 'Full Interior Cleaning', price: 60, duration: '75-120 min', carType: 'Depends on condition', desc: 'Deeper interior cleaning for seats, vents, and floors (sample price).', features: ['Vacuuming', 'Seats & vents cleaning', 'Surface wipe', 'Light sanitizing'], img: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1200&q=80&auto=format&fit=crop', cat: 'interior', note: 'Sample price' },
        { id: 'tire', name: 'Tire Shine', price: 15, duration: '10-15 min', carType: 'All cars', desc: 'A quick add-on for a clean, glossy tire look (sample price).', features: ['Tire cleaning', 'Shine finish', 'Quick service'], img: 'https://images.unsplash.com/photo-1552930294-6b595f4c2974?w=1200&q=80&auto=format&fit=crop', cat: 'polish', note: 'Sample price' },
      ],
    },
    booking: {
      label: 'Booking',
      title: 'Book your visit,',
      titleAccent: 'made easy',
      desc: 'Send a booking request and our team will confirm it. A booking is not confirmed until approved by the shop.',
      formTitle: 'Booking request',
      name: 'Name',
      namePh: 'Your name',
      phone: 'Phone number',
      phonePh: '05XXXXXXXX',
      car: 'Car type',
      carPh: 'Select car type',
      service: 'Service',
      servicePh: 'Select a service',
      date: 'Date',
      time: 'Time',
      timePh: 'Select time',
      notes: 'Notes (optional)',
      notesPh: 'Any extra details...',
      submit: 'Send booking request',
      summary: 'Booking summary',
      total: 'Estimated price',
      pendingNote: 'Your request will be sent to admin. Confirmation happens after approval.',
      successTitle: 'Booking request sent',
      successDesc: 'Your request is pending admin approval. For faster confirmation, you can also message us on WhatsApp.',
      whatsapp: 'Send request on WhatsApp',
      newBooking: 'New request',
      statusPending: 'Pending shop approval',
      errors: { name: 'Please enter your name', phone: 'Enter a valid phone number', car: 'Select car type', service: 'Select a service', date: 'Select a date', time: 'Select a time' },
      times: ['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM', '08:00 PM', '09:00 PM']
    },
    reviews: { label: 'Reviews', title: 'Trusted by customers', titleAccent: 'on Google', desc: 'We show the available public rating. No fake reviews or names are invented — see details on the official source.', basedOn: 'Based on 236 Google reviews', ratingLabel: 'Current rating', viewOnGoogle: 'View reviews on Google', note: 'Detailed review names/content are available via the official Google link.' },
    contact: { label: 'Location & Contact', title: 'Easy to', titleAccent: 'reach us', desc: 'Contact us directly or book an appointment. Update location and hours from admin settings.', address: 'Address', addressVal: 'Riyadh, Saudi Arabia (edit address in settings)', hours: 'Working hours', phone: 'Phone / WhatsApp', call: 'Call now', whatsapp: 'WhatsApp', directions: 'Open on map', socials: 'Social links', noSocials: 'Add social media links when available.' },
    footer: { desc: 'TAQS CAR CARE — a car care brand focused on detail and a premium clean experience.', quick: 'Quick links', contact: 'Contact', rights: '© 2026 TAQS CAR CARE. All rights reserved.', crafted: 'Crafted to reflect premium service quality.' },
    admin: { title: 'TAQS Admin Panel', subtitle: 'Manage services, prices, gallery, bookings, and settings (local demo).', loginTitle: 'Admin login', loginDesc: 'This is a local demo panel. For production, connect to a real database and auth.', password: 'Password', loginBtn: 'Login', wrong: 'Incorrect password', logout: 'Logout', tabs: { bookings: 'Bookings', services: 'Services', gallery: 'Gallery', settings: 'Settings' }, bookings: { title: 'Booking requests', empty: 'No booking requests yet.', accept: 'Accept', reject: 'Reject', pending: 'Pending approval', accepted: 'Accepted', rejected: 'Rejected', done: 'Completed', complete: 'Complete' }, services: { title: 'Services & prices', save: 'Save', saved: 'Saved.', price: 'Price', duration: 'Duration', carType: 'Car type' }, gallery: { title: 'Work gallery', add: 'Add image', url: 'Image URL', caption: 'Caption', category: 'Category', addBtn: 'Add', delete: 'Delete', tip: 'Add real shop photos (before/after/exterior/interior/foam/polish).' }, settings: { title: 'Contact & location settings', save: 'Save settings', saved: 'Settings saved.', address: 'Address', map: 'Map embed URL', google: 'Google reviews URL', hours: 'Working hours', whatsapp: 'WhatsApp number', instagram: 'Instagram (optional)', tiktok: 'TikTok (optional)', x: 'X (optional)' } },
  }
}

const DEFAULT_GALLERY = [
  { id:'g1', cat:'exterior', type:'single', src:'./images/work/taqs-work-1.png', alt:'سيارة بعد الغسيل الخارجي - TAQS CAR CARE' },
  { id:'g2', cat:'foam', type:'single', src:'./images/work/taqs-work-2.png', alt:'مرحلة الرغوة والتنظيف الخارجي' },
  { id:'g3', cat:'exterior', type:'single', src:'./images/work/taqs-work-3.png', alt:'لمعان خارجي بعد العناية' },
  { id:'g4', cat:'interior', type:'single', src:'./images/work/taqs-work-4.png', alt:'تنظيف داخلي للمقاعد والتابلوه' },
  { id:'g5', cat:'interior', type:'single', src:'./images/work/taqs-work-5.png', alt:'عناية داخلية دقيقة' },
  { id:'g6', cat:'polish', type:'single', src:'./images/work/taqs-work-6.png', alt:'تلميع ولمسة نهائية' },
]

const DEFAULT_SETTINGS = {
  addressAr: 'الرياض، المملكة العربية السعودية (عدّل العنوان من الإعدادات)',
  addressEn: 'Riyadh, Saudi Arabia (edit address in settings)',
  hoursAr: 'يوميًا: 9:00 صباحًا - 11:00 مساءً (قابل للتعديل)',
  hoursEn: 'Daily: 9:00 AM - 11:00 PM (editable)',
  mapUrl: MAP_EMBED_URL,
  googleUrl: GOOGLE_REVIEWS_URL,
  whatsapp: WHATSAPP_NUMBER,
  instagram: '',
  tiktok: '',
  x: '',
}

const DEFAULT_OFFERS = [
  { id:'o1', nameAr:'باقة النظافة السريعة', nameEn:'Quick Clean Package', descAr:'غسيل سيارة صغيرة + تلميع إطارات بسعر أوفر (مثال قابل للتعديل).', descEn:'Small car wash + tire shine at a better value (editable example).', price:45, oldPrice:49, active:true },
  { id:'o2', nameAr:'باقة الداخل والخارج', nameEn:'In & Out Package', descAr:'غسيل داخلي وخارجي مع لمسة عناية إضافية (مثال قابل للتعديل).', descEn:'Interior & exterior wash with extra care touch (editable example).', price:55, oldPrice:70, active:true },
]

/* ---------- helpers ---------- */
const uid = (p='id') => `${p}_${Date.now()}_${Math.random().toString(36).slice(2,7)}`
const loadLS = (k, fallback) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback } catch { return fallback } }
const saveLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
const fileToDataUrl = (file, maxW = 1600, quality = 0.84) => new Promise((resolve) => {
  const reader = new FileReader()
  reader.onerror = () => resolve('')
  reader.onload = () => {
    const src = String(reader.result || '')
    const img = new Image()
    img.onerror = () => resolve(src)
    img.onload = () => {
      try {
        const scale = Math.min(1, maxW / Math.max(img.width || 1, img.height || 1))
        const w = Math.max(1, Math.round((img.width || 1) * scale))
        const h = Math.max(1, Math.round((img.height || 1) * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w; canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) { resolve(src); return }
        ctx.drawImage(img, 0, 0, w, h)
        const isPng = file.type === 'image/png'
        const out = (isPng && scale === 1 && (file.size || 0) < 1200000) ? src : canvas.toDataURL('image/jpeg', quality)
        resolve(out)
      } catch {
        resolve(src)
      }
    }
    img.src = src
  }
  reader.readAsDataURL(file)
})
const todayISO = () => { const d=new Date(); const p=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}` }
const formatPrice = (n, lang) => lang === 'ar' ? `${n} ريال` : `${n} SAR`
const scrollToId = (id) => { const el=document.getElementById(id); if(el) el.scrollIntoView({behavior:'smooth', block:'start'}) }
const waLink = (number, text) => `https://wa.me/${String(number).replace(/[^\d]/g,'')}?text=${encodeURIComponent(text)}`

function useReveal(deps=[]) {
  const ref = useRef(null)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const els = node.querySelectorAll('.reveal')
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target) } })
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    els.forEach(el => obs.observe(el))
    return () => obs.disconnect()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return ref
}

function useInView(options={threshold:0.3}) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node || seen) return
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); obs.disconnect() } }, options)
    obs.observe(node)
    return () => obs.disconnect()
  }, [seen, options])
  return [ref, seen]
}

function CountUp({ to, duration=1600, decimals=0, suffix='' }) {
  const [ref, seen] = useInView({ threshold: 0.4 })
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (!seen) return
    let raf; const start = performance.now()
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      setVal(to * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [seen, to, duration])
  const shown = decimals ? val.toFixed(decimals) : Math.round(val).toLocaleString('en-US')
  return <span ref={ref}>{shown}{suffix}</span>
}

function Icon({ name, size=24 }) {
  const p = { width:size, height:size, viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeWidth:'1.7', strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':true, style:{display:'inline-block',verticalAlign:'middle',flexShrink:0} }
  const icons = {
    arrow: <svg {...p}><path d="M5 12h14m-6-5 5 5-5 5"/></svg>,
    arrowLeft: <svg {...p}><path d="M19 12H5m6-5-5 5 5 5"/></svg>,
    check: <svg {...p}><path d="M20 6 9 17l-5-5"/></svg>,
    clock: <svg {...p}><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg>,
    phone: <svg {...p}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.15 12.81 19.79 19.79 0 0 1 1.08 4.14 2 2 0 0 1 3.06 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L7.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"/></svg>,
    pin: <svg {...p}><path d="M12 22s7-5.4 7-11.2A7 7 0 1 0 5 10.8C5 16.6 12 22 12 22Z"/><circle cx="12" cy="10.5" r="2.7"/></svg>,
    wa: <svg {...p} fill="currentColor" stroke="none"><path d="M17.5 14.3c-.3-.1-1.7-.8-1.9-.9-.3-.1-.5-.1-.7.2l-.8 1c-.1.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.8-.7-1.4-1.7-1.6-2-.2-.3 0-.4.1-.6l.5-.6.3-.5c.1-.2.1-.4 0-.6l-.9-2.1c-.2-.5-.5-.4-.7-.4h-.6c-.2 0-.6.1-.9.4-.3.3-1.1 1.1-1.1 2.7s1.2 3.2 1.3 3.4c.2.2 2.3 3.5 5.6 4.9.8.3 1.4.5 1.9.7.8.2 1.5.2 2.1.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3ZM12 2a10 10 0 0 0-8.7 14.9L2 22l5.2-1.3A10 10 0 1 0 12 2Z"/></svg>,
    x: <svg {...p}><path d="M6 6l12 12M18 6 6 18"/></svg>,
    menu: <svg {...p}><path d="M4 7h16M4 12h16M4 17h16"/></svg>,
    calendar: <svg {...p}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>,
    user: <svg {...p}><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="4"/></svg>,
    home: <svg {...p}><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.8V21h13V9.8"/></svg>,
    grid: <svg {...p}><rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/></svg>,
    tag: <svg {...p}><path d="M20 13 11 22l-8-8 9-9h7l1 8Z"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor" stroke="none"/></svg>,
    star: <svg {...p} fill="currentColor" stroke="none"><path d="M12 3.8l2.95 5.98 6.6.96-4.78 4.66 1.13 6.58L12 18.9 6.1 22l1.13-6.58L2.45 10.74l6.6-.96L12 3.8Z"/></svg>,
    logout: <svg {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9"/></svg>,
    trash: <svg {...p}><path d="M5 7h14m-9 0V5h4v2m-6 0 1 11h6l1-11"/></svg>,
    eye: <svg {...p}><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.7"/></svg>,
    edit: <svg {...p}><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"/></svg>,
    plus: <svg {...p}><path d="M12 5v14M5 12h14"/></svg>,
    shield: <svg {...p}><path d="M12 3 20 6v5c0 5.5-3.8 8.7-8 10-4.2-1.3-8-4.5-8-10V6l8-3Z"/></svg>,
    spark: <svg {...p} fill="currentColor" stroke="none"><path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3Z"/></svg>,
    map: <svg {...p}><path d="M3 6.5 9 4l6 2.5 6-2.5v13L15 19.5 9 17 3 19.5v-13Z"/><path d="M9 4v13M15 6.5V19.5"/></svg>,
    instagram: <svg {...p}><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/></svg>,
  }
  return icons[name] || null
}

function Stars({ value=5, size=16 }) {
  return <span className="stars" aria-label={`${value} out of 5`}>{[1,2,3,4,5].map(i => <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i <= Math.round(value) ? '#3dd68c' : 'none'} stroke="#3dd68c" strokeWidth="1.4"><path d="M12 3.8l2.95 5.98 6.6.96-4.78 4.66 1.13 6.58L12 18.9 6.1 22l1.13-6.58L2.45 10.74l6.6-.96L12 3.8Z"/></svg>)}</span>
}

/* ---------- App ---------- */
export default function App() {
  const [lang, setLang] = useState(() => loadLS('taqs_lang', 'ar'))
  const [route, setRoute] = useState(() => window.location.hash === '#/admin' ? 'admin' : 'home')
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [loading, setLoading] = useState(true)

  const [bookings, setBookings] = useState(() => { const v = loadLS('taqs_bookings', []); return Array.isArray(v) ? v : [] })
  const [servicesData, setServicesData] = useState(() => loadLS('taqs_services', null))
  const [galleryItems, setGalleryItems] = useState(() => { const v = loadLS('taqs_gallery', DEFAULT_GALLERY); const ok = Array.isArray(v) && v.length && v.every(x => x && (x.src || (x.before && x.after))); const isOldDefault = ok && v.some(x => typeof x.src === 'string' && x.src.includes('unsplash.com')); return (ok && !isOldDefault) ? v : DEFAULT_GALLERY })
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...loadLS('taqs_settings', {}) }))
  const [offers, setOffers] = useState(() => { const v = loadLS('taqs_offers', DEFAULT_OFFERS); return Array.isArray(v) ? v : DEFAULT_OFFERS })
  const [adminSession, setAdminSession] = useState(null)
  const [adminAllowed, setAdminAllowed] = useState(false)
  const [recoveryMode, setRecoveryMode] = useState(false)
  const [sharedReady, setSharedReady] = useState(!supabase)
  const adminAuthed = !!adminSession && adminAllowed
  const [user, setUser] = useState(() => loadLS('taqs_user', null))
  const [showLogin, setShowLogin] = useState(false)
  const [lightbox, setLightbox] = useState(null)
  const [bookingPrefill, setBookingPrefill] = useState({ service: '' })

  const t = CONTENT[lang]
  const isAr = lang === 'ar'

  const services = useMemo(() => {
    const base = t.services.items
    if (!servicesData) return base
    return base.map(s => ({ ...s, ...(servicesData[s.id] || {}) }))
  }, [t, servicesData])

  useEffect(() => { const tm = setTimeout(() => setLoading(false), 900); return () => clearTimeout(tm) }, [])

  // Supabase: live session + server-side admin allowlist + recovery detection
  useEffect(() => {
    if (!supabase) return
    let alive = true
    const verifyAdmin = async (s) => {
      if (!s) { if (alive) setAdminAllowed(false); return }
      const ok = await isAdminAllowed()
      if (alive) setAdminAllowed(ok)
    }
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      const s = data?.session || null
      if (s && window.location.hash.includes('type=recovery')) setRecoveryMode(true)
      setAdminSession(s)
      verifyAdmin(s)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return
      if (event === 'PASSWORD_RECOVERY' && session) setRecoveryMode(true)
      setAdminSession(session || null)
      verifyAdmin(session)
    })
    loadSharedState().then(remote => {
      if (!alive) return
      if (remote) {
        if (remote.servicesData !== undefined) setServicesData(remote.servicesData)
        if (Array.isArray(remote.galleryItems) && remote.galleryItems.length) setGalleryItems(remote.galleryItems)
        if (remote.settings) setSettings(prev => ({ ...prev, ...remote.settings }))
        if (Array.isArray(remote.offers)) setOffers(remote.offers)
      }
      setSharedReady(true)
    })
    return () => { alive = false; sub?.subscription?.unsubscribe() }
  }, [])

  // Shared bookings load for admin + persist shared content
  useEffect(() => {
    if (adminAuthed && supabase) {
      loadSharedBookings().then(list => { if (Array.isArray(list)) setBookings(list) })
    }
  }, [adminAuthed])

  useEffect(() => {
    if (!sharedReady || !adminAuthed || !supabase) return
    const tm = setTimeout(() => {
      saveSharedState({ servicesData, galleryItems, settings, offers })
    }, 400)
    return () => clearTimeout(tm)
  }, [sharedReady, adminAuthed, servicesData, galleryItems, settings, offers])

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = isAr ? 'rtl' : 'ltr'
    saveLS('taqs_lang', lang)
  }, [lang, isAr])

  useEffect(() => {
    const onHash = () => { setRoute(window.location.hash === '#/admin' ? 'admin' : 'home'); setMenuOpen(false) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => saveLS('taqs_bookings', bookings), [bookings])
  useEffect(() => saveLS('taqs_services', servicesData), [servicesData])
  useEffect(() => saveLS('taqs_gallery', galleryItems), [galleryItems])
  useEffect(() => saveLS('taqs_settings', settings), [settings])
  useEffect(() => saveLS('taqs_offers', offers), [offers])
  useEffect(() => saveLS('taqs_user', user), [user])

  const goHome = (sectionId) => {
    if (route !== 'home') { window.location.hash = '#/'; setRoute('home'); setTimeout(() => { if (sectionId) scrollToId(sectionId); else window.scrollTo({top:0,behavior:'smooth'}) }, 70) }
    else { if (sectionId) scrollToId(sectionId); else window.scrollTo({top:0,behavior:'smooth'}) }
    setMenuOpen(false)
  }
  const goAdmin = () => { window.location.hash = '#/admin'; setMenuOpen(false) }

  const addBooking = (b) => {
    const local = { ...b, id: uid('b'), status: 'pending', createdAt: new Date().toISOString() }
    setBookings(prev => [local, ...prev])
    if (supabase) {
      insertSharedBooking(b).then(saved => {
        if (saved) setBookings(prev => prev.map(x => x.id === local.id ? saved : x))
      })
    }
  }
  const updateBooking = (id, patch) => {
    setBookings(prev => prev.map(b => b.id === id ? { ...b, ...patch } : b))
    if (supabase) patchSharedBooking(id, patch)
  }
  const deleteBooking = (id) => {
    setBookings(prev => prev.filter(b => b.id !== id))
    if (supabase) removeSharedBooking(id)
  }
  const upsertService = (id, patch) => setServicesData(prev => ({ ...(prev || {}), [id]: { ...((prev||{})[id]||{}), ...patch } }))
  const resetServices = () => setServicesData(null)

  const navItems = [
    { id:'home', label:t.nav.home, action:() => goHome('hero') },
    { id:'services', label:t.nav.services, action:() => goHome('services') },
    { id:'work', label:t.nav.work, action:() => goHome('work') },
    { id:'booking', label:t.nav.booking, action:() => goHome('booking') },
    { id:'reviews', label:t.nav.reviews, action:() => goHome('reviews') },
    { id:'contact', label:t.nav.contact, action:() => goHome('contact') },
  ]

  if (recoveryMode && supabase) {
    return (
      <ResetPasswordView isAr={isAr}
        onDone={async () => {
          await signOutAuth()
          setRecoveryMode(false)
          setAdminAllowed(false)
          window.location.hash = '#/admin'
        }}
        onUpdate={updatePassword}
      />
    )
  }

  return (
    <div className="app">
      {loading && <Preloader />}
      <Header t={t} lang={lang} isAr={isAr} scrolled={scrolled} menuOpen={menuOpen} setMenuOpen={setMenuOpen}
        navItems={navItems} route={route} user={user}
        onLang={() => setLang(l => l === 'ar' ? 'en' : 'ar')}
        onBook={() => goHome('booking')} onAdmin={goAdmin} onLogo={() => goHome('hero')}
        onLogin={() => setShowLogin(true)} onLogout={async () => { await signOutAuth(); setUser(null); saveLS('taqs_user', null) }} />

      {route === 'admin' ? (
        <AdminView t={t} lang={lang} isAr={isAr}
          authed={adminAuthed}
          supabaseEnabled={!!supabase}
          uploadImageFile={uploadImageRemote}
          onLogin={async (email, password) => {
            if (!supabase) throw new Error('Supabase غير مفعّل')
            const { error } = await supabase.auth.signInWithPassword({ email, password })
            if (error) throw error
            const ok = await isAdminAllowed()
            if (!ok) {
              await signOutAuth()
              setAdminSession(null)
              setAdminAllowed(false)
              throw new Error(isAr ? 'هذا البريد غير مصرّح له بالدخول إلى لوحة الإدارة' : 'This account is not allowed in the admin panel')
            }
            setAdminAllowed(true)
          }}
          onForgotPassword={async (email) => {
            if (!supabase) throw new Error('Supabase غير مفعّل')
            await sendPasswordReset(email)
          }}
          onLogout={async () => {
            sessionStorage.removeItem('taqs_admin_session')
            if (supabase) await signOutAuth()
            setAdminSession(null)
          }}
          bookings={bookings} updateBooking={updateBooking} deleteBooking={deleteBooking}
          services={services} upsertService={upsertService} resetServices={resetServices}
          galleryItems={galleryItems} setGalleryItems={setGalleryItems}
          settings={settings} setSettings={setSettings}
          offers={offers} setOffers={setOffers}
        />
      ) : (
        <main>
          <Hero t={t} isAr={isAr} onBook={() => goHome('booking')} onExplore={() => goHome('work')} />
          <StatsBar t={t} />
          <ServicesSection t={t} lang={lang} isAr={isAr} services={services} onBook={(id)=>{ setBookingPrefill({service:id}); goHome('booking') }} />
          <OffersSection isAr={isAr} lang={lang} offers={offers} onBook={()=>goHome('booking')} />
          <WorkSection t={t} isAr={isAr} items={galleryItems} onOpen={setLightbox} />
          <BookingSection t={t} lang={lang} isAr={isAr} services={services} prefill={bookingPrefill} setPrefill={setBookingPrefill} onSubmit={addBooking} user={user} onLoginRequest={()=>setShowLogin(true)} settings={settings} />
          <ReviewsSection t={t} isAr={isAr} settings={settings} />
          <ContactSection t={t} isAr={isAr} settings={settings} />
          <CtaBanner t={t} onBook={() => goHome('booking')} />
        </main>
      )}

      <Footer t={t} isAr={isAr} onNav={goHome} onAdmin={goAdmin} settings={settings} />
      {route === 'home' && <MobileTabBar t={t} isAr={isAr} onNav={goHome} onBook={() => goHome('booking')} onAccount={() => user ? goHome('booking') : setShowLogin(true)} user={user} />}
      {showLogin && <CustomerAuthModal isAr={isAr} onClose={() => setShowLogin(false)}
        onSendOtp={sendWhatsappOtp} onVerifyOtp={verifyWhatsappOtp}
        onRegister={registerCustomer} onResetPassword={resetCustomerPassword}
        onSignIn={async (phone, password) => {
          const u = await signInCustomerByPhone(phone, password)
          setUser(u); saveLS('taqs_user', u); setShowLogin(false)
        }} />}
      {lightbox && <Lightbox item={lightbox} onClose={() => setLightbox(null)} t={t} />}
    </div>
  )
}

/* ---------- Preloader ---------- */
function Preloader() {
  return (
    <div className="preloader" aria-label="Loading" role="status">
      <div className="preloader-inner">
        <div className="preloader-mark">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none"><path d="M3 14c0-.55.45-1 1-1h1.5l1.6-3.7A2 2 0 0 1 8.95 8h6.1a2 2 0 0 1 1.85 1.3L18.5 13H20a1 1 0 0 1 1 1v2.5a1 1 0 0 1-1 1h-1.05a2.25 2.25 0 0 1-4.4 0H9.45a2.25 2.25 0 0 1-4.4 0H4a1 1 0 0 1-1-1V14Z" fill="currentColor"/></svg>
        </div>
        <div className="preloader-word">TAQS</div>
        <div className="preloader-line"><span></span></div>
      </div>
    </div>
  )
}

/* ---------- Header ---------- */
function Header({ t, lang, isAr, scrolled, menuOpen, setMenuOpen, navItems, route, user, onLang, onBook, onAdmin, onLogo, onLogin, onLogout }) {
  return (
    <header className={`site-header ${scrolled ? 'scrolled' : ''}`}>
      <div className="container header-inner">
        <button className="brand" onClick={onLogo} aria-label="TAQS home">
          <span className="brand-mark" aria-hidden="true">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none"><path d="M3 14c0-.55.45-1 1-1h1.5l1.6-3.7A2 2 0 0 1 8.95 8h6.1a2 2 0 0 1 1.85 1.3L18.5 13H20a1 1 0 0 1 1 1v2.5a1 1 0 0 1-1 1h-1.05a2.25 2.25 0 0 1-4.4 0H9.45a2.25 2.25 0 0 1-4.4 0H4a1 1 0 0 1-1-1V14Z" fill="currentColor" opacity=".9"/><circle cx="7.25" cy="17.5" r="1.25" fill="#121417"/><circle cx="16.75" cy="17.5" r="1.25" fill="#121417"/></svg>
          </span>
          <span className="brand-name">TAQS</span>
          <span className="brand-sub">CAR CARE</span>
        </button>

        <nav className={`main-nav ${menuOpen ? 'open' : ''}`} aria-label="Primary">
          <ul>
            {navItems.map(item => (
              <li key={item.id}><button className="nav-link" onClick={item.action}>{item.label}</button></li>
            ))}
            <li className="mobile-only"><button className="nav-link" onClick={onAdmin}>{t.nav.admin}</button></li>
            <li className="mobile-only">
              {user ? <button className="nav-link" onClick={() => { onLogout(); setMenuOpen(false) }}>{t.nav.logout}</button>
                    : <button className="nav-link" onClick={() => { onLogin(); setMenuOpen(false) }}>{t.nav.login}</button>}
            </li>
          </ul>
          <div className="mobile-nav-cta">
            <button className="btn btn-primary btn-block" onClick={() => { onBook(); setMenuOpen(false) }}>{t.nav.bookNow}</button>
          </div>
        </nav>

        <div className="header-actions">
          <button className="lang-switch" onClick={onLang} aria-label="Switch language">
            <span className="lang-switch-globe" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" stroke="currentColor" strokeWidth="1.5"/></svg></span>
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>
          {user ? (
            <button className="user-pill desktop-only" onClick={onLogout} title={t.nav.logout}>
              <span className="user-pill-avatar">{(user.name || 'U').charAt(0)}</span>
              <span className="user-pill-name">{user.name.split(' ')[0]}</span>
            </button>
          ) : (
            <button className="btn btn-ghost btn-sm login-btn" onClick={onLogin} aria-label={t.nav.login}><Icon name="user" size={18} /><span>{t.nav.login}</span></button>
          )}
          <button className="btn btn-primary btn-sm desktop-only" onClick={onBook}>{t.nav.bookNow}</button>
          <button className={`menu-toggle ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(v => !v)} aria-label="Menu" aria-expanded={menuOpen}><span></span><span></span></button>
        </div>
      </div>
    </header>
  )
}

/* ---------- Hero ---------- */
function Hero({ t, isAr, onBook, onExplore }) {
  const heroRef = useRef(null)
  const [offset, setOffset] = useState(0)
  useEffect(() => {
    const onScroll = () => {
      const node = heroRef.current
      if (!node) return
      const r = node.getBoundingClientRect()
      if (r.bottom < -100 || r.top > window.innerHeight) return
      setOffset(window.scrollY * 0.22)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <section className="hero" id="hero" ref={heroRef}>
      <div className="hero-media" aria-hidden="true">
        <div className="hero-media-inner" style={{ transform: `translate3d(0, ${offset}px, 0) scale(1.08)` }}>
          <img className="hero-video" src="./images/work/taqs-work-1.png" alt="" />
        </div>
        <div className="hero-overlay"></div>
        <div className="hero-overlay-bottom"></div>
      </div>

      <div className="container hero-content">
        <p className="hero-label reveal-hero"><span className="hero-label-line"></span><span>{t.hero.label}</span></p>
        <h1 className="hero-title reveal-hero delay-1">
          <span className="hero-title-line">{t.hero.titleA}</span>
          <span className="hero-title-line accent">{t.hero.titleB}</span>
        </h1>
        <p className="hero-desc reveal-hero delay-2">{t.hero.desc}</p>
        <div className="hero-actions reveal-hero delay-3">
          <button className="btn btn-primary btn-lg" onClick={onBook}><span>{t.hero.cta}</span><Icon name={isAr ? 'arrowLeft' : 'arrow'} size={18} /></button>
          <button className="btn btn-outline btn-lg" onClick={onExplore}>{t.hero.cta2}</button>
        </div>
        <p className="hero-note reveal-hero delay-4"><span className="hero-note-dot"></span>{t.hero.note}</p>
      </div>

      <button className="hero-scroll" onClick={onExplore} aria-label={t.hero.scroll}>
        <span className="hero-scroll-line"></span>
        <span className="hero-scroll-text">{t.hero.scroll}</span>
      </button>
    </section>
  )
}

/* ---------- Stats ---------- */
function StatsBar({ t }) {
  const ref = useReveal([])
  return (
    <section className="stats-bar" ref={ref} aria-label="stats">
      <div className="container stats-inner">
        <div className="stat-card reveal">
          <div className="stat-icon"><Icon name="star" size={20} /></div>
          <div className="stat-main">
            <div className="stat-num"><CountUp to={4.4} decimals={1} /></div>
            <div className="stat-label">{t.stats.rating} <span className="muted">({t.stats.outOf})</span></div>
          </div>
        </div>
        <div className="stat-card reveal reveal-delay-1">
          <div className="stat-icon"><Icon name="user" size={20} /></div>
          <div className="stat-main">
            <div className="stat-num"><CountUp to={236} /></div>
            <div className="stat-label">{t.stats.reviews}</div>
          </div>
        </div>
        <div className="stat-card stat-card-note reveal reveal-delay-2">
          <div className="stat-note">{t.stats.source}</div>
        </div>
      </div>
    </section>
  )
}

/* ---------- Services ---------- */
function ServicesSection({ t, lang, isAr, services, onBook }) {
  const ref = useReveal([lang])
  return (
    <section className="section section-services" id="services" ref={ref}>
      <div className="container">
        <div className="section-head reveal">
          <span className="section-label">{t.services.label}</span>
          <h2 className="section-title">{t.services.title} <span className="accent">{t.services.titleAccent}</span></h2>
          <p className="section-desc">{t.services.desc}</p>
        </div>

        <div className="services-grid">
          {services.map((s, i) => (
            <article className={`service-card reveal reveal-delay-${(i % 4) + 1} ${s.popular ? 'popular' : ''}`} key={s.id}>
              <div className="service-card-media">
                <img src={s.img} alt={s.name} loading="lazy" />
                <div className="service-card-media-top">
                  <span className="service-pill">{s.carType}</span>
                  {s.popular && <span className="service-pill featured">{t.services.featured}</span>}
                </div>
              </div>
              <div className="service-card-body">
                <div className="service-card-head">
                  <h3 className="service-card-title">{s.name}</h3>
                  <div className="service-price">
                    <span className="service-price-num">{s.price}</span>
                    <span className="service-price-cur">{t.services.sar}</span>
                  </div>
                </div>
                <p className="service-card-desc">{s.desc}</p>
                <div className="service-meta">
                  <span><Icon name="clock" size={16} /> {s.duration}</span>
                  {s.note && <span className="service-note">{s.note}</span>}
                </div>
                <ul className="service-features">
                  {s.features.slice(0,4).map((f, idx) => <li key={idx}><Icon name="check" size={16} /><span>{f}</span></li>)}
                </ul>
                <button className={`btn btn-block ${s.popular ? 'btn-primary' : 'btn-outline'}`} onClick={() => onBook(s.id)}>
                  <span>{t.services.book}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
        <p className="services-footnote reveal"><Icon name="edit" size={16} /> {t.services.editable}</p>
      </div>
    </section>
  )
}

/* ---------- Offers ---------- */
function OffersSection({ isAr, lang, offers, onBook }) {
  const list = Array.isArray(offers) ? offers : []
  const ref = useReveal([lang, list.length])
  const active = list.filter(o => o && o.active !== false)
  if (active.length === 0) return null
  return (
    <section className="section section-offers" id="offers" ref={ref}>
      <div className="container">
        <div className="section-head reveal">
          <span className="section-label">{isAr ? 'العروض والباقات' : 'Offers & Packages'}</span>
          <h2 className="section-title">{isAr ? 'عروض مختارة' : 'Selected offers'} <span className="accent">{isAr ? 'بقيمة أوضح' : 'with clear value'}</span></h2>
          <p className="section-desc">{isAr ? 'عروض قابلة للتعديل من لوحة الإدارة. يتم عرضها هنا عند تفعيلها فقط.' : 'Editable offers managed from admin. Only active offers appear here.'}</p>
        </div>
        <div className="offers-grid">
          {active.map((o, i) => (
            <article className={`offer-card reveal reveal-delay-${(i%3)+1}`} key={o.id}>
              <span className="offer-tag">{isAr ? 'عرض' : 'Offer'}</span>
              <h3 className="offer-name">{isAr ? (o.nameAr || o.nameEn) : (o.nameEn || o.nameAr)}</h3>
              <p className="offer-desc">{isAr ? (o.descAr || o.descEn) : (o.descEn || o.descAr)}</p>
              <div className="offer-price">
                <span className="offer-price-now">{o.price} <small>{isAr ? 'ريال' : 'SAR'}</small></span>
                {o.oldPrice ? <span className="offer-price-old">{o.oldPrice} {isAr ? 'ريال' : 'SAR'}</span> : null}
              </div>
              <button className="btn btn-primary btn-block" onClick={onBook}>{isAr ? 'احجز العرض' : 'Book offer'}</button>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------- Work / Gallery ---------- */
function WorkSection({ t, isAr, items, onOpen }) {
  const ref = useReveal([items.length])
  const [filter, setFilter] = useState('all')
  const cats = ['all','exterior','interior','foam','polish','beforeAfter']
  const filtered = filter === 'all' ? items : items.filter(i => i.cat === filter)

  return (
    <section className="section section-work" id="work" ref={ref}>
      <div className="container">
        <div className="gallery-head">
          <div className="section-head reveal">
            <span className="section-label">{t.work.label}</span>
            <h2 className="section-title">{t.work.title} <span className="accent">{t.work.titleAccent}</span></h2>
            <p className="section-desc">{t.work.desc}</p>
          </div>
          <div className="gallery-filters reveal reveal-delay-1">
            {cats.map(c => (
              <button key={c} className={`filter-btn ${filter === c ? 'active' : ''}`} onClick={() => setFilter(c)}>{t.work.filters[c]}</button>
            ))}
          </div>
        </div>

        <div className="work-grid reveal reveal-delay-2">
          {filtered.map((item, idx) => (
            <button className={`work-card ${item.type === 'compare' ? 'compare' : ''} ${idx === 0 ? 'featured' : ''}`} key={item.id} onClick={() => onOpen(item)} aria-label={item.alt || 'work'}>
              {item.type === 'compare' ? (
                <div className="compare-media">
                  <div className="compare-half">
                    <img src={item.before} alt={`${t.work.before} - ${item.alt || ''}`} loading="lazy" />
                    <span className="ba-label">{t.work.before}</span>
                  </div>
                  <div className="compare-half after">
                    <img src={item.after} alt={`${t.work.after} - ${item.alt || ''}`} loading="lazy" />
                    <span className="ba-label">{t.work.after}</span>
                  </div>
                </div>
              ) : (
                <img src={item.src} alt={item.alt || ''} loading="lazy" />
              )}
              <div className="work-card-overlay">
                <span className="work-card-tag">{t.work.filters[item.cat] || item.cat}</span>
                <span className="work-card-zoom"><Icon name="eye" size={18} /></span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------- Booking ---------- */
function BookingSection({ t, lang, isAr, services, prefill, setPrefill, onSubmit, user, onLoginRequest, settings }) {
  const ref = useReveal([lang])
  const [form, setForm] = useState({ name:'', phone:'', car:'', service:'', date:'', time:'', notes:'' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(false)
  const [last, setLast] = useState(null)

  useEffect(() => { if (prefill.service) setForm(f => ({ ...f, service: prefill.service })) }, [prefill])
  useEffect(() => { if (user) setForm(f => ({ ...f, name: f.name || user.name || '', phone: f.phone || user.phone || '' })) }, [user])

  const carTypes = isAr ? ['سيارة صغيرة', 'سيارة كبيرة / SUV', 'سيدان', 'بيك أب', 'أخرى'] : ['Small car', 'Large car / SUV', 'Sedan', 'Pickup', 'Other']
  const selected = services.find(s => s.id === form.service)
  const set = (k,v) => { setForm(f => ({...f,[k]:v})); setErrors(e => ({...e,[k]:''})) }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = t.booking.errors.name
    if (!/^(05|5|\+?9665)\d{7,8}$/.test(form.phone.replace(/\s/g,''))) e.phone = t.booking.errors.phone
    if (!form.car) e.car = t.booking.errors.car
    if (!form.service) e.service = t.booking.errors.service
    if (!form.date) e.date = t.booking.errors.date
    if (!form.time) e.time = t.booking.errors.time
    setErrors(e); return Object.keys(e).length === 0
  }

  const submit = (e) => {
    e.preventDefault()
    if (!validate()) return
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      car: form.car,
      serviceId: form.service,
      serviceLabel: selected?.name || form.service,
      price: selected?.price || 0,
      date: form.date,
      time: form.time,
      notes: form.notes.trim(),
    }
    onSubmit(payload)
    setLast(payload)
    setSent(true)
    setForm(f => ({ ...f, service:'', date:'', time:'', notes:'' }))
    setPrefill({ service:'' })
  }

  const waMsg = () => {
    if (!last) return '#'
    const msg = isAr
      ? `مرحباً TAQS CAR CARE، أريد تأكيد طلب حجز (بانتظار اعتماد المغسلة):\nالاسم: ${last.name}\nالجوال: ${last.phone}\nالسيارة: ${last.car}\nالخدمة: ${last.serviceLabel}\nالموعد: ${last.date} ${last.time}\nالسعر التقريبي: ${last.price} ريال${last.notes ? `\nملاحظات: ${last.notes}` : ''}`
      : `Hi TAQS CAR CARE, I'd like to confirm a booking request (pending shop approval):\nName: ${last.name}\nPhone: ${last.phone}\nCar: ${last.car}\nService: ${last.serviceLabel}\nTime: ${last.date} ${last.time}\nEstimated price: ${last.price} SAR${last.notes ? `\nNotes: ${last.notes}` : ''}`
    return waLink(settings.whatsapp || WHATSAPP_NUMBER, msg)
  }

  return (
    <section className="section section-booking" id="booking" ref={ref}>
      <div className="container booking-layout">
        <div className="booking-copy reveal">
          <span className="section-label">{t.booking.label}</span>
          <h2 className="section-title">{t.booking.title} <span className="accent">{t.booking.titleAccent}</span></h2>
          <p className="section-desc">{t.booking.desc}</p>

          <div className="account-card">
            {user ? (
              <div className="account-card-top">
                <div className="account-avatar">{(user.name || 'U').charAt(0)}</div>
                <div>
                  <strong className="account-name">{isAr ? 'أهلًا، ' : 'Hello, '}{user.name}</strong>
                  <p className="account-sub">{isAr ? 'تم حفظ بياناتك لتعبئة الحجز تلقائيًا.' : 'Your details are saved to auto-fill booking.'}</p>
                </div>
              </div>
            ) : (
              <>
                <div className="account-card-top">
                  <div className="account-avatar guest"><Icon name="user" size={20} /></div>
                  <div>
                    <strong className="account-name">{isAr ? 'سجّل دخولك لتجربة أسرع' : 'Log in for a faster experience'}</strong>
                    <p className="account-sub">{isAr ? 'احفظ اسمك ورقمك لتعبئة الحجز تلقائيًا.' : 'Save your name and number to auto-fill bookings.'}</p>
                  </div>
                </div>
                <button className="btn btn-outline btn-sm account-login-btn" onClick={onLoginRequest}>{isAr ? 'تسجيل الدخول' : 'Log in'}</button>
              </>
            )}
          </div>

          <div className="booking-points">
            <div className="perk"><span className="perk-icon"><Icon name="calendar" size={20} /></span><div><strong>{isAr ? 'طلب حجز منظم' : 'Organized request'}</strong><p>{isAr ? 'اختر الخدمة والوقت المناسب لك.' : 'Choose your service and preferred time.'}</p></div></div>
            <div className="perk"><span className="perk-icon"><Icon name="shield" size={20} /></span><div><strong>{isAr ? 'تأكيد من الإدارة' : 'Admin confirmation'}</strong><p>{isAr ? 'يتم اعتماد الطلب من المغسلة قبل التأكيد النهائي.' : 'The shop approves the request before final confirmation.'}</p></div></div>
            <div className="perk"><span className="perk-icon"><Icon name="wa" size={20} /></span><div><strong>{isAr ? 'تواصل سريع' : 'Quick contact'}</strong><p>{isAr ? 'يمكنك إرسال الطلب مباشرة عبر واتساب.' : 'You can also send the request via WhatsApp.'}</p></div></div>
          </div>
        </div>

        <div className="booking-card reveal reveal-delay-2">
          {!sent ? (
            <form className="booking-form" onSubmit={submit} noValidate>
              <h3 className="booking-form-title">{t.booking.formTitle}</h3>
              <div className="form-grid">
                <div className="field">
                  <label>{t.booking.name}</label>
                  <input value={form.name} onChange={e=>set('name',e.target.value)} placeholder={t.booking.namePh} />
                  {errors.name && <span className="field-error">{errors.name}</span>}
                </div>
                <div className="field">
                  <label>{t.booking.phone}</label>
                  <input value={form.phone} onChange={e=>set('phone',e.target.value)} placeholder={t.booking.phonePh} inputMode="tel" />
                  {errors.phone && <span className="field-error">{errors.phone}</span>}
                </div>
                <div className="field">
                  <label>{t.booking.car}</label>
                  <select value={form.car} onChange={e=>set('car',e.target.value)}>
                    <option value="">{t.booking.carPh}</option>
                    {carTypes.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  {errors.car && <span className="field-error">{errors.car}</span>}
                </div>
                <div className="field">
                  <label>{t.booking.service}</label>
                  <select value={form.service} onChange={e=>set('service',e.target.value)}>
                    <option value="">{t.booking.servicePh}</option>
                    {services.map(s => <option key={s.id} value={s.id}>{s.name} — {formatPrice(s.price, lang)}</option>)}
                  </select>
                  {errors.service && <span className="field-error">{errors.service}</span>}
                </div>
                <div className="field">
                  <label>{t.booking.date}</label>
                  <input type="date" min={todayISO()} value={form.date} onChange={e=>set('date',e.target.value)} />
                  {errors.date && <span className="field-error">{errors.date}</span>}
                </div>
                <div className="field">
                  <label>{t.booking.time}</label>
                  <select value={form.time} onChange={e=>set('time',e.target.value)}>
                    <option value="">{t.booking.timePh}</option>
                    {t.booking.times.map(tm => <option key={tm} value={tm}>{tm}</option>)}
                  </select>
                  {errors.time && <span className="field-error">{errors.time}</span>}
                </div>
              </div>
              <div className="field">
                <label>{t.booking.notes}</label>
                <textarea value={form.notes} onChange={e=>set('notes',e.target.value)} placeholder={t.booking.notesPh} rows={3} />
              </div>

              <div className="booking-summary">
                <span>{t.booking.total}</span>
                <strong className="booking-total">{selected ? formatPrice(selected.price, lang) : '—'}</strong>
              </div>
              <p className="booking-policy">{t.booking.pendingNote}</p>
              <button type="submit" className="btn btn-primary btn-block btn-lg"><span>{t.booking.submit}</span><Icon name={isAr?'arrowLeft':'arrow'} size={18} /></button>
            </form>
          ) : (
            <div className="booking-success">
              <div className="success-icon"><svg width="36" height="36" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#3dd68c" strokeWidth="1.6"/><path d="m8 12 3 3 5-6" stroke="#3dd68c" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
              <h3>{t.booking.successTitle}</h3>
              <p>{t.booking.successDesc}</p>
              <div className="pending-badge"><span className="pending-dot"></span>{t.booking.statusPending}</div>
              {last && (
                <div className="success-summary">
                  <div><span>{t.booking.service}</span><strong>{last.serviceLabel}</strong></div>
                  <div><span>{t.booking.date}</span><strong>{last.date} · {last.time}</strong></div>
                  <div><span>{t.booking.total}</span><strong className="green">{formatPrice(last.price, lang)}</strong></div>
                </div>
              )}
              <div className="success-actions">
                <a className="btn btn-primary" href={waMsg()} target="_blank" rel="noreferrer"><Icon name="wa" size={18} /><span>{t.booking.whatsapp}</span></a>
                <button className="btn btn-outline" onClick={() => setSent(false)}>{t.booking.newBooking}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

/* ---------- Reviews ---------- */
function ReviewsSection({ t, isAr, settings }) {
  const ref = useReveal([])
  return (
    <section className="section section-reviews" id="reviews" ref={ref}>
      <div className="container reviews-layout">
        <div className="reviews-summary reveal">
          <span className="section-label">{t.reviews.label}</span>
          <h2 className="section-title">{t.reviews.title} <span className="accent">{t.reviews.titleAccent}</span></h2>
          <p className="section-desc">{t.reviews.desc}</p>
          <a className="btn btn-primary google-btn" href={settings.googleUrl || GOOGLE_REVIEWS_URL} target="_blank" rel="noreferrer">
            <Icon name="star" size={18} /><span>{t.reviews.viewOnGoogle}</span>
          </a>
          <p className="reviews-note">{t.reviews.note}</p>
        </div>

        <div className="reviews-cards reveal reveal-delay-2">
          <div className="rating-card rating-card-main">
            <div className="rating-card-top">
              <div>
                <p className="rating-label">{t.reviews.ratingLabel}</p>
                <div className="rating-big">
                  <span className="rating-num">4.4</span>
                  <div className="rating-big-meta">
                    <Stars value={4.4} size={20} />
                    <span className="rating-outof">{t.stats.outOf}</span>
                  </div>
                </div>
              </div>
              <div className="google-badge" aria-label="Google">
                <svg width="28" height="28" viewBox="0 0 24 24"><path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5c-.2 1.3-1 2.4-2.1 3.1v2.6h3.4c2-1.8 3.1-4.5 3.1-7.5Z"/><path fill="#34A853" d="M12 22c2.8 0 5.2-.9 6.9-2.5l-3.4-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.7v2.7C4.4 19.7 7.9 22 12 22Z"/><path fill="#FBBC05" d="M6.2 13.6c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V6.9H2.7A9.9 9.9 0 0 0 2 12c0 1.6.4 3.1 1 4.5l3.2-2.9Z"/><path fill="#EA4335" d="M12 6.1c1.5 0 2.9.5 4 1.6l3-3C17.2 3 14.8 2 12 2 7.9 2 4.4 4.3 2.7 7.9l3.5 2.7c.8-2.5 3.1-4.5 5.8-4.5Z"/></svg>
              </div>
            </div>
            <p className="rating-based">{t.reviews.basedOn}</p>
            <div className="rating-highlight">
              <div className="rating-highlight-item"><strong>4.4</strong><span>{t.stats.outOf}</span></div>
              <div className="rating-highlight-divider"></div>
              <div className="rating-highlight-item"><strong>236</strong><span>{t.stats.reviews}</span></div>
            </div>
            <p className="rating-disclaimer">{t.reviews.note}</p>
          </div>

          <div className="review-trust-grid">
            <div className="review-trust-card">
              <div className="review-trust-icon"><Icon name="check" size={20} /></div>
              <h4>{isAr ? 'تقييم حقيقي' : 'Real rating'}</h4>
              <p>{isAr ? 'نعرض التقييم العام كما هو على Google بدون تعديل.' : 'We show the public Google rating as-is, without edits.'}</p>
            </div>
            <div className="review-trust-card">
              <div className="review-trust-icon"><Icon name="shield" size={20} /></div>
              <h4>{isAr ? 'بدون مراجعات مختلقة' : 'No fake reviews'}</h4>
              <p>{isAr ? 'لا نضيف أسماء أو تعليقات عملاء غير حقيقية.' : 'We do not invent customer names or testimonials.'}</p>
            </div>
            <div className="review-trust-card">
              <div className="review-trust-icon"><Icon name="map" size={20} /></div>
              <h4>{isAr ? 'المصدر الرسمي' : 'Official source'}</h4>
              <p>{isAr ? 'يمكنك التحقق من التفاصيل مباشرة من صفحة Google.' : 'You can verify details directly on Google.'}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- Contact ---------- */
function ContactSection({ t, isAr, settings }) {
  const ref = useReveal([])
  const address = isAr ? (settings.addressAr || DEFAULT_SETTINGS.addressAr) : (settings.addressEn || DEFAULT_SETTINGS.addressEn)
  const hours = isAr ? (settings.hoursAr || DEFAULT_SETTINGS.hoursAr) : (settings.hoursEn || DEFAULT_SETTINGS.hoursEn)
  const wa = settings.whatsapp || WHATSAPP_NUMBER
  const phoneDisplay = wa.startsWith('966') ? `+${wa.slice(0,3)} ${wa.slice(3,5)} ${wa.slice(5,8)} ${wa.slice(8)}` : wa
  const socials = [
    settings.instagram ? { id:'ig', label:'Instagram', href: settings.instagram, icon:'instagram' } : null,
    settings.tiktok ? { id:'tt', label:'TikTok', href: settings.tiktok, icon:'spark' } : null,
    settings.x ? { id:'x', label:'X', href: settings.x, icon:'x' } : null,
  ].filter(Boolean)

  return (
    <section className="section section-contact" id="contact" ref={ref}>
      <div className="container">
        <div className="section-head reveal">
          <span className="section-label">{t.contact.label}</span>
          <h2 className="section-title">{t.contact.title} <span className="accent">{t.contact.titleAccent}</span></h2>
          <p className="section-desc">{t.contact.desc}</p>
        </div>

        <div className="contact-layout">
          <div className="contact-card reveal">
            <div className="contact-list">
              <div className="contact-item">
                <span className="contact-icon"><Icon name="pin" size={20} /></span>
                <div>
                  <strong>{t.contact.address}</strong>
                  <p>{address}</p>
                </div>
              </div>
              <div className="contact-item">
                <span className="contact-icon"><Icon name="clock" size={20} /></span>
                <div>
                  <strong>{t.contact.hours}</strong>
                  <p>{hours}</p>
                </div>
              </div>
              <div className="contact-item">
                <span className="contact-icon"><Icon name="phone" size={20} /></span>
                <div>
                  <strong>{t.contact.phone}</strong>
                  <p dir="ltr" style={{textAlign: isAr ? 'right' : 'left'}}>{phoneDisplay}</p>
                </div>
              </div>
            </div>

            <div className="contact-actions">
              <a className="btn btn-primary" href={`tel:+${wa}`}><Icon name="phone" size={18} /><span>{t.contact.call}</span></a>
              <a className="btn btn-outline" href={waLink(wa, isAr ? 'مرحباً TAQS CAR CARE، أود الاستفسار عن خدمة.' : 'Hi TAQS CAR CARE, I would like to ask about a service.')} target="_blank" rel="noreferrer"><Icon name="wa" size={18} /><span>{t.contact.whatsapp}</span></a>
            </div>

            <div className="contact-socials">
              <span className="contact-socials-label">{t.contact.socials}</span>
              {socials.length > 0 ? (
                <div className="social-row">
                  {socials.map(s => <a key={s.id} className="social-btn" href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}><Icon name={s.icon} size={18} /></a>)}
                </div>
              ) : <p className="muted">{t.contact.noSocials}</p>}
            </div>
          </div>

          <div className="map-card reveal reveal-delay-2">
            <div className="map-frame-wrap">
              <iframe
                title="TAQS location map"
                src={settings.mapUrl || MAP_EMBED_URL}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="map-frame"
              />
            </div>
            <a className="map-link" href={(settings.mapUrl || MAP_EMBED_URL).replace('&output=embed','')} target="_blank" rel="noreferrer">
              <Icon name="map" size={16} /><span>{t.contact.directions}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- CTA ---------- */
function CtaBanner({ t, onBook }) {
  const ref = useReveal([])
  return (
    <section className="cta-banner" ref={ref}>
      <div className="cta-banner-bg" aria-hidden="true">
        <img src="./images/work/taqs-work-3.png" alt="" loading="lazy" />
        <div className="cta-banner-overlay"></div>
      </div>
      <div className="container cta-banner-inner reveal">
        <h2 className="cta-banner-title">{t.hero.titleA} {t.hero.titleB}</h2>
        <p className="cta-banner-desc">{t.hero.desc}</p>
        <button className="btn btn-primary btn-lg" onClick={onBook}>{t.hero.cta}</button>
      </div>
    </section>
  )
}

/* ---------- Footer ---------- */
function Footer({ t, isAr, onNav, onAdmin, settings }) {
  const wa = settings.whatsapp || WHATSAPP_NUMBER
  const phoneDisplay = wa.startsWith('966') ? `+${wa.slice(0,3)} ${wa.slice(3,5)} ${wa.slice(5,8)} ${wa.slice(8)}` : wa
  const address = isAr ? (settings.addressAr || DEFAULT_SETTINGS.addressAr) : (settings.addressEn || DEFAULT_SETTINGS.addressEn)
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <div className="footer-logo">
            <span className="brand-mark" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M3 14c0-.55.45-1 1-1h1.5l1.6-3.7A2 2 0 0 1 8.95 8h6.1a2 2 0 0 1 1.85 1.3L18.5 13H20a1 1 0 0 1 1 1v2.5a1 1 0 0 1-1 1h-1.05a2.25 2.25 0 0 1-4.4 0H9.45a2.25 2.25 0 0 1-4.4 0H4a1 1 0 0 1-1-1V14Z" fill="currentColor" opacity=".9"/><circle cx="7.25" cy="17.5" r="1.25" fill="#121417"/><circle cx="16.75" cy="17.5" r="1.25" fill="#121417"/></svg></span>
            <span className="brand-name">TAQS</span>
          </div>
          <p className="footer-desc">{t.footer.desc}</p>
          <div className="footer-social">
            <a className="social-btn" href={waLink(wa, isAr ? 'مرحباً TAQS CAR CARE' : 'Hi TAQS CAR CARE')} target="_blank" rel="noreferrer" aria-label="WhatsApp"><Icon name="wa" size={18} /></a>
            <a className="social-btn" href={`tel:+${wa}`} aria-label="Call"><Icon name="phone" size={18} /></a>
            {settings.instagram && <a className="social-btn" href={settings.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><Icon name="instagram" size={18} /></a>}
          </div>
        </div>
        <div className="footer-col">
          <h4 className="footer-title">{t.footer.quick}</h4>
          <ul className="footer-links">
            <li><button onClick={() => onNav('services')}>{t.nav.services}</button></li>
            <li><button onClick={() => onNav('work')}>{t.nav.work}</button></li>
            <li><button onClick={() => onNav('booking')}>{t.nav.booking}</button></li>
            <li><button onClick={() => onNav('reviews')}>{t.nav.reviews}</button></li>
            <li><button onClick={() => onNav('contact')}>{t.nav.contact}</button></li>
          </ul>
        </div>
        <div className="footer-col">
          <h4 className="footer-title">{t.footer.contact}</h4>
          <ul className="footer-contact">
            <li><Icon name="phone" size={16} /><a href={`tel:+${wa}`} dir="ltr">{phoneDisplay}</a></li>
            <li><Icon name="wa" size={16} /><a href={waLink(wa, isAr ? 'مرحباً TAQS CAR CARE' : 'Hi TAQS CAR CARE')} target="_blank" rel="noreferrer">WhatsApp</a></li>
            <li><Icon name="pin" size={16} /><span>{address}</span></li>
          </ul>
        </div>
        <div className="footer-col">
          <h4 className="footer-title">{t.contact.hours}</h4>
          <p className="footer-hours-text">{isAr ? (settings.hoursAr || DEFAULT_SETTINGS.hoursAr) : (settings.hoursEn || DEFAULT_SETTINGS.hoursEn)}</p>
          <button className="footer-admin-link" onClick={onAdmin}>{t.nav.admin}</button>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>{t.footer.rights}</span>
        <span className="footer-made">{t.footer.crafted}</span>
      </div>
    </footer>
  )
}

/* ---------- Mobile tab bar ---------- */
function MobileTabBar({ t, isAr, onNav, onBook, onAccount, user }) {
  const items = [
    { id:'home', icon:'home', label:t.nav.home, action:() => onNav('hero') },
    { id:'services', icon:'grid', label:t.nav.services, action:() => onNav('services') },
    { id:'book', icon:'calendar', label:isAr?'احجز':'Book', action:onBook, primary:true },
    { id:'work', icon:'eye', label:isAr?'الأعمال':'Work', action:() => onNav('work') },
    { id:'account', icon:'user', label: user ? (isAr?'حسابي':'Account') : (isAr?'دخول':'Log in'), action:onAccount },
  ]
  return (
    <nav className="mobile-tabbar" aria-label={isAr ? 'التنقل السفلي' : 'Bottom navigation'}>
      {items.map(it => (
        <button key={it.id} className={`tabbar-item ${it.primary ? 'primary' : ''}`} onClick={it.action} aria-label={it.label}>
          <span className="tabbar-icon"><Icon name={it.icon} size={22} /></span>
          <span className="tabbar-label">{it.label}</span>
        </button>
      ))}
    </nav>
  )
}

/* ---------- Customer Auth Modal (Phone + WhatsApp OTP + Password) ---------- */
function CustomerAuthModal({ isAr, onClose, onSendOtp, onVerifyOtp, onRegister, onResetPassword, onSignIn }) {
  const [mode, setMode] = useState('login') // login | register | reset
  const [step, setStep] = useState('form')  // form | phone | code | password
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { const onKey = (e) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey) }, [onClose])

  const go = (m, s) => { setMode(m); setStep(s); setErr(''); setOk(''); setCode(''); setPassword(''); setConfirm('') }
  const validPhone = () => /^(05|5|\+?9665)\d{7,8}$/.test(phone.replace(/\s/g, ''))
  const purpose = mode === 'reset' ? 'reset' : 'register'

  const submitLogin = async (e) => {
    e.preventDefault(); setErr(''); setOk('')
    if (!validPhone()) { setErr(isAr ? 'أدخل رقم جوال سعودي صحيح' : 'Enter a valid Saudi phone number'); return }
    if (!password) { setErr(isAr ? 'أدخل كلمة المرور' : 'Enter your password'); return }
    setBusy(true)
    try { await onSignIn(phone.trim(), password) }
    catch (ex) { setErr(ex?.message || (isAr ? 'تعذر تسجيل الدخول' : 'Sign in failed')) }
    setBusy(false)
  }

  const submitPhone = async (e) => {
    e.preventDefault(); setErr(''); setOk('')
    if (!validPhone()) { setErr(isAr ? 'أدخل رقم جوال سعودي صحيح (05XXXXXXXX)' : 'Enter a valid Saudi phone number'); return }
    setBusy(true)
    try { await onSendOtp({ phone: phone.trim(), purpose }); setStep('code') }
    catch (ex) { setErr(ex?.message || (isAr ? 'تعذر إرسال الرمز' : 'Could not send code')) }
    setBusy(false)
  }

  const submitCode = async (e) => {
    e.preventDefault(); setErr(''); setOk('')
    if (!/^\d{6}$/.test(code.trim())) { setErr(isAr ? 'أدخل الرمز المكوّن من 6 أرقام' : 'Enter the 6-digit code'); return }
    setBusy(true)
    try {
      const res = await onVerifyOtp({ phone: phone.trim(), code: code.trim(), purpose })
      if (mode === 'register' && res?.exists) {
        setErr(isAr ? 'هذا الرقم مسجّل مسبقًا — سجّل الدخول بكلمة المرور.' : 'This number already has an account — sign in with your password.')
        setBusy(false); return
      }
      if (mode === 'reset' && !res?.exists) {
        setErr(isAr ? 'لا يوجد حساب لهذا الرقم.' : 'No account found for this number.')
        setBusy(false); return
      }
      if (mode === 'register' && res?.name) setName(res.name)
      setStep('password')
    } catch (ex) { setErr(ex?.message || (isAr ? 'الرمز غير صحيح' : 'Invalid code')) }
    setBusy(false)
  }

  const submitPassword = async (e) => {
    e.preventDefault(); setErr(''); setOk('')
    if (mode === 'register' && !name.trim()) { setErr(isAr ? 'أدخل اسمك' : 'Enter your name'); return }
    if (password.length < 6) { setErr(isAr ? 'كلمة المرور 6 أحرف على الأقل' : 'Password must be at least 6 characters'); return }
    if (password !== confirm) { setErr(isAr ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match'); return }
    setBusy(true)
    try {
      if (mode === 'register') {
        await onRegister({ phone: phone.trim(), name: name.trim(), password })
        await onSignIn(phone.trim(), password)
      } else {
        await onResetPassword({ phone: phone.trim(), password })
        go('login', 'form')
        setOk(isAr ? 'تم تحديث كلمة المرور بنجاح، سجّل الدخول الآن.' : 'Password updated. Sign in now.')
      }
    } catch (ex) { setErr(ex?.message || (isAr ? 'تعذر إكمال العملية' : 'Could not complete')) }
    setBusy(false)
  }

  const title = mode === 'login'
    ? (isAr ? 'تسجيل الدخول' : 'Sign in')
    : mode === 'register'
      ? (step === 'phone' ? (isAr ? 'إنشاء حساب جديد' : 'Create account') : step === 'code' ? (isAr ? 'رمز واتساب' : 'WhatsApp code') : (isAr ? 'أنشئ كلمة المرور' : 'Create password'))
      : (step === 'phone' ? (isAr ? 'استعادة كلمة المرور' : 'Reset password') : step === 'code' ? (isAr ? 'رمز واتساب' : 'WhatsApp code') : (isAr ? 'كلمة مرور جديدة' : 'New password'))

  const desc = mode === 'login'
    ? (isAr ? 'أدخل رقم جوالك وكلمة المرور للدخول.' : 'Enter your phone number and password to sign in.')
    : step === 'phone'
      ? (isAr ? 'أدخل رقم جوالك السعودي وسنرسل رمز تحقق من 6 أرقام عبر واتساب TAQS CAR CARE.' : 'Enter your Saudi mobile number and we will send a 6-digit code via TAQS CAR CARE WhatsApp.')
      : step === 'code'
        ? (isAr ? 'أرسلنا رمزًا من 6 أرقام على واتساب رقم ' + phone : 'We sent a 6-digit code to WhatsApp number ' + phone)
        : (isAr ? 'احمِ حسابك بكلمة مرور قوية.' : 'Protect your account with a strong password.')

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="login-modal" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close"><Icon name="x" size={20} /></button>
        <div className="login-modal-badge"><Icon name={mode === 'login' ? 'user' : 'wa'} size={24} /></div>
        <p className="login-modal-kicker">TAQS CAR CARE</p>
        <h2 className="login-modal-title">{title}</h2>
        <p className="login-modal-desc">{desc}</p>

        {mode === 'login' && (
          <form className="login-form" onSubmit={submitLogin}>
            <div className="field"><label>{isAr ? 'رقم الجوال' : 'Phone number'}</label><input value={phone} onChange={e=>{setPhone(e.target.value);setErr('')}} placeholder="05XXXXXXXX" inputMode="tel" autoComplete="tel" autoFocus /></div>
            <div className="field"><label>{isAr ? 'كلمة المرور' : 'Password'}</label><input type="password" value={password} onChange={e=>{setPassword(e.target.value);setErr('')}} placeholder="••••••••" autoComplete="current-password" /></div>
            {err && <p className="form-error">{err}</p>}
            {ok && <p className="field-success">{ok}</p>}
            <button type="submit" disabled={busy} className="btn btn-primary btn-block btn-lg">
              <span>{busy ? '...' : (isAr ? 'تسجيل الدخول' : 'Sign in')}</span><Icon name={isAr ? 'arrowLeft' : 'arrow'} size={18} />
            </button>
            <div className="auth-gate-links">
              <button type="button" onClick={() => go('reset', 'phone')}>{isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}</button>
              <button type="button" onClick={() => go('register', 'phone')}>{isAr ? 'إنشاء حساب جديد' : 'Create account'}</button>
            </div>
          </form>
        )}

        {mode !== 'login' && step === 'phone' && (
          <form className="login-form" onSubmit={submitPhone}>
            <div className="field"><label>{isAr ? 'رقم الجوال' : 'Phone number'}</label><input value={phone} onChange={e=>{setPhone(e.target.value);setErr('')}} placeholder="05XXXXXXXX" inputMode="tel" autoComplete="tel" autoFocus /></div>
            {err && <p className="form-error">{err}</p>}
            <button type="submit" disabled={busy} className="btn btn-primary btn-block btn-lg">
              <span>{busy ? '...' : (isAr ? 'إرسال الرمز عبر واتساب' : 'Send code via WhatsApp')}</span><Icon name="wa" size={18} />
            </button>
            <div className="auth-gate-links">
              <button type="button" onClick={() => go('login', 'form')}>{isAr ? 'عندك حساب؟ سجّل دخول' : 'Have an account? Sign in'}</button>
            </div>
          </form>
        )}

        {mode !== 'login' && step === 'code' && (
          <form className="login-form" onSubmit={submitCode}>
            <div className="field"><label>{isAr ? 'رمز التحقق' : 'Verification code'}</label><input value={code} onChange={e=>{setCode(e.target.value);setErr('')}} placeholder="000000" inputMode="numeric" maxLength={6} className="otp-input" autoFocus /></div>
            {err && <p className="form-error">{err}</p>}
            <button type="submit" disabled={busy} className="btn btn-primary btn-block btn-lg">
              <span>{busy ? '...' : (isAr ? 'تأكيد الرمز' : 'Verify code')}</span><Icon name="check" size={18} />
            </button>
            <div className="auth-gate-links">
              <button type="button" onClick={async () => { setErr(''); setBusy(true); try { await onSendOtp({ phone: phone.trim(), purpose }) } catch (ex) { setErr(ex?.message || '') } setBusy(false) }}>{isAr ? 'إعادة إرسال الرمز' : 'Resend code'}</button>
              <button type="button" onClick={() => { setStep('phone'); setCode(''); setErr('') }}>{isAr ? 'تعديل الرقم' : 'Change number'}</button>
            </div>
          </form>
        )}

        {mode !== 'login' && step === 'password' && (
          <form className="login-form" onSubmit={submitPassword}>
            {mode === 'register' && <div className="field"><label>{isAr ? 'الاسم' : 'Name'}</label><input value={name} onChange={e=>{setName(e.target.value);setErr('')}} placeholder={isAr ? 'اسمك' : 'Your name'} autoFocus /></div>}
            <div className="field"><label>{mode === 'reset' ? (isAr ? 'كلمة المرور الجديدة' : 'New password') : (isAr ? 'كلمة المرور' : 'Password')}</label><input type="password" value={password} onChange={e=>{setPassword(e.target.value);setErr('')}} placeholder="••••••••" autoComplete="new-password" autoFocus={mode === 'reset'} /></div>
            <div className="field"><label>{isAr ? 'تأكيد كلمة المرور' : 'Confirm password'}</label><input type="password" value={confirm} onChange={e=>{setConfirm(e.target.value);setErr('')}} placeholder="••••••••" autoComplete="new-password" /></div>
            {err && <p className="form-error">{err}</p>}
            <button type="submit" disabled={busy} className="btn btn-primary btn-block btn-lg">
              <span>{busy ? '...' : (mode === 'register' ? (isAr ? 'إنشاء الحساب ودخول' : 'Create account & sign in') : (isAr ? 'حفظ كلمة المرور' : 'Save password'))}</span><Icon name="check" size={18} />
            </button>
          </form>
        )}

        <p className="login-modal-note">{isAr ? 'تصفح الموقع والحجز متاح للجميع بدون تسجيل — حسابك لتسهيل الحجز فقط، وصلاحياته منفصلة عن الإدارة.' : 'Browsing and booking are open to everyone — your account is for faster booking only and is separate from admin access.'}</p>
      </div>
    </div>
  )
}

/* ---------- Lightbox ---------- */
function Lightbox({ item, onClose, t }) {
  const [tab, setTab] = useState('after')
  useEffect(() => { const onKey = (e) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey) }, [onClose])
  const isCompare = item.type === 'compare'
  return (
    <div className="lightbox" role="dialog" aria-modal="true" onClick={onClose}>
      <button className="lightbox-close" onClick={onClose} aria-label="Close"><Icon name="x" size={22} /></button>
      <figure className="lightbox-figure" onClick={e => e.stopPropagation()}>
        {isCompare ? (
          <>
            <div className="lightbox-tabs">
              <button className={`lightbox-tab ${tab==='before'?'active':''}`} onClick={()=>setTab('before')}>{t.work.before}</button>
              <button className={`lightbox-tab ${tab==='after'?'active':''}`} onClick={()=>setTab('after')}>{t.work.after}</button>
            </div>
            <img src={tab === 'before' ? item.before : item.after} alt={item.alt || ''} />
          </>
        ) : (
          <img src={item.src} alt={item.alt || ''} />
        )}
        {item.alt && <figcaption>{item.alt}</figcaption>}
      </figure>
    </div>
  )
}

/* ---------- Password Recovery (Supabase recovery session) ---------- */
function ResetPasswordView({ isAr, onUpdate, onDone }) {
  const [pass, setPass] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setOk('')
    if (pass.length < 6) { setErr(isAr ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' : 'Password must be at least 6 characters'); return }
    if (pass !== confirm) { setErr(isAr ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match'); return }
    setBusy(true)
    try {
      await onUpdate(pass)
      setOk(isAr ? 'تم تحديث كلمة المرور بنجاح. سجّل الدخول الآن بكلمة المرور الجديدة.' : 'Password updated successfully. Sign in with your new password.')
      setTimeout(onDone, 2200)
    } catch (ex) { setErr(ex?.message || (isAr ? 'تعذر تحديث كلمة المرور — قد يكون الرابط منتهيًا' : 'Could not update password — the link may have expired')) }
    setBusy(false)
  }

  return (
    <main className="admin-page">
      <div className="container admin-login-wrap">
        <form className="admin-login-card" onSubmit={submit}>
          <div className="admin-login-icon"><Icon name="shield" size={24} /></div>
          <h1>{isAr ? 'تعيين كلمة مرور جديدة' : 'Set a new password'}</h1>
          <p>{isAr ? 'أدخل كلمة مرور قوية جديدة لحساب الإدارة في TAQS CAR CARE.' : 'Choose a strong new password for your TAQS CAR CARE admin account.'}</p>
          <div className="field">
            <label>{isAr ? 'كلمة المرور الجديدة' : 'New password'}</label>
            <input type="password" value={pass} onChange={e => { setPass(e.target.value); setErr('') }} placeholder="••••••••" autoComplete="new-password" autoFocus />
          </div>
          <div className="field">
            <label>{isAr ? 'تأكيد كلمة المرور' : 'Confirm password'}</label>
            <input type="password" value={confirm} onChange={e => { setConfirm(e.target.value); setErr('') }} placeholder="••••••••" autoComplete="new-password" />
            {err && <span className="field-error">{err}</span>}
            {ok && <span className="field-success">{ok}</span>}
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary btn-block">{busy ? '...' : (isAr ? 'حفظ كلمة المرور' : 'Save password')}</button>
        </form>
      </div>
    </main>
  )
}

/* ---------- Admin ---------- */
function AdminView({ t, lang, isAr, authed, supabaseEnabled, uploadImageFile, onLogin, onLogout, onForgotPassword, bookings, updateBooking, deleteBooking, services, upsertService, resetServices, galleryItems, setGalleryItems, settings, setSettings, offers, setOffers }) {
  const a = t.admin
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [forgotMode, setForgotMode] = useState(false)
  const [forgotDone, setForgotDone] = useState('')
  const [tab, setTab] = useState('bookings')
  const [saved, setSaved] = useState('')
  const [draftServices, setDraftServices] = useState({})
  const [newImg, setNewImg] = useState({ src:'', alt:'', cat:'exterior', type:'single', before:'', after:'' })
  const [settingsDraft, setSettingsDraft] = useState(settings)
  const [newOffer, setNewOffer] = useState({ nameAr:'', nameEn:'', descAr:'', descEn:'', price:'', oldPrice:'', active:true })

  useEffect(() => { setSettingsDraft(settings) }, [settings])
  useEffect(() => {
    const m = {}; services.forEach(s => { m[s.id] = { price:s.price, duration:s.duration, carType:s.carType, name:s.name, desc:s.desc, img:s.img, note:s.note || '' } }); setDraftServices(m)
  }, [services])

  const flash = (msg) => { setSaved(msg); setTimeout(()=>setSaved(''), 1800) }

  if (!authed) {
    return (
      <main className="admin-page">
        <div className="container admin-login-wrap">
          {forgotMode ? (
            <form className="admin-login-card" onSubmit={async (e) => {
              e.preventDefault(); setErr(''); setForgotDone(''); setBusy(true)
              try {
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
                  setErr(isAr ? 'أدخل بريدًا إلكترونيًا صحيحًا' : 'Enter a valid email'); setBusy(false); return
                }
                await onForgotPassword(email.trim())
                setForgotDone(isAr ? 'أرسلنا رابط استعادة كلمة المرور إلى بريدك الإلكتروني. تحقق من صندوق الوارد ورسائل البريد غير المرغوبة.' : 'We sent a password recovery link to your email. Check your inbox and spam folder.')
              } catch (ex) { setErr(ex?.message || (isAr ? 'تعذر إرسال رابط الاستعادة' : 'Could not send recovery link')) }
              setBusy(false)
            }}>
              <div className="admin-login-icon"><Icon name="shield" size={24} /></div>
              <h1>{isAr ? 'استعادة كلمة المرور' : 'Reset password'}</h1>
              <p>{isAr ? 'أدخل البريد الإلكتروني المسجّل لحساب الإدارة وسنرسل لك رابط تعيين كلمة مرور جديدة.' : 'Enter your admin email and we will send a link to set a new password.'}</p>
              <div className="field">
                <label>{isAr ? 'البريد الإلكتروني' : 'Email'}</label>
                <input type="email" value={email} onChange={e => { setEmail(e.target.value); setErr(''); setForgotDone('') }} placeholder="admin@example.com" autoComplete="email" />
                {err && <span className="field-error">{err}</span>}
                {forgotDone && <span className="field-success">{forgotDone}</span>}
              </div>
              <button type="submit" disabled={busy} className="btn btn-primary btn-block">{busy ? '...' : (isAr ? 'إرسال رابط الاستعادة' : 'Send recovery link')}</button>
              <div className="auth-gate-links">
                <button type="button" onClick={() => { setForgotMode(false); setErr(''); setForgotDone('') }}>{isAr ? 'العودة لتسجيل الدخول' : 'Back to sign in'}</button>
              </div>
            </form>
          ) : (
            <form className="admin-login-card" onSubmit={async (e)=>{
              e.preventDefault(); setErr(''); setBusy(true)
              try {
                if (!supabaseEnabled) throw new Error(isAr ? 'الربط بـ Supabase غير مفعّل' : 'Supabase is not configured')
                await onLogin(email.trim(), pass)
              } catch (err) { setErr(err?.message || a.wrong) }
              setBusy(false)
            }}>
              <div className="admin-login-icon"><Icon name="shield" size={24} /></div>
              <h1>{a.loginTitle}</h1>
              <p>{a.loginDesc}</p>
              <div className="field">
                <label>{isAr ? 'الإيميل' : 'Email'}</label>
                <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@example.com" autoComplete="username" />
              </div>
              <div className="field">
                <label>{a.password}</label>
                <input type="password" value={pass} onChange={e=>setPass(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
                {err && <span className="field-error">{err}</span>}
              </div>
              <button type="submit" disabled={busy} className="btn btn-primary btn-block">{busy ? '...' : a.loginBtn}</button>
              <div className="auth-gate-links">
                <button type="button" onClick={() => { setForgotMode(true); setErr(''); setForgotDone('') }}>{isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}</button>
              </div>
            </form>
          )}
        </div>
      </main>
    )
  }

  const statusLabel = (s) => ({ pending:a.bookings.pending, accepted:a.bookings.accepted, rejected:a.bookings.rejected, completed:a.bookings.done }[s] || s)

  const saveAllServices = () => {
    Object.entries(draftServices).forEach(([id, v]) => upsertService(id, { ...v, price: Number(v.price) || 0, img: (v.img||'').trim(), note: (v.note||'').trim(), duration: (v.duration||'').trim(), carType: (v.carType||'').trim(), name: (v.name||'').trim(), desc: (v.desc||'').trim() }))
    flash(a.services.saved)
  }

  const addImage = (e) => {
    e.preventDefault()
    if (newImg.type === 'compare') {
      if (!newImg.before.trim() || !newImg.after.trim()) return
      setGalleryItems(prev => [{ id: uid('g'), type:'compare', cat:'beforeAfter', before:newImg.before.trim(), after:newImg.after.trim(), alt:newImg.alt.trim() || 'Before & After' }, ...prev])
    } else {
      if (!newImg.src.trim()) return
      setGalleryItems(prev => [{ id: uid('g'), type:'single', cat:newImg.cat, src:newImg.src.trim(), alt:newImg.alt.trim() || 'TAQS work' }, ...prev])
    }
    setNewImg({ src:'', alt:'', cat:'exterior', type:'single', before:'', after:'' })
  }

  const saveSettings = () => { setSettings(settingsDraft); flash(a.settings.saved) }

  return (
    <main className="admin-page">
      <div className="container">
        <div className="admin-head">
          <div>
            <span className="section-label">TAQS CAR CARE</span>
            <h1 className="admin-title">{a.title}</h1>
            <p className="admin-sub">{a.subtitle}</p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={onLogout}><Icon name="logout" size={18} /><span>{a.logout}</span></button>
        </div>

        <div className="admin-stats">
          <div className="admin-stat"><span className="admin-stat-num">{bookings.length}</span><span className="admin-stat-label">{a.tabs.bookings}</span></div>
          <div className="admin-stat"><span className="admin-stat-num">{bookings.filter(b=>b.status==='pending').length}</span><span className="admin-stat-label">{a.bookings.pending}</span></div>
          <div className="admin-stat"><span className="admin-stat-num">{services.length}</span><span className="admin-stat-label">{a.tabs.services}</span></div>
          <div className="admin-stat"><span className="admin-stat-num">{galleryItems.length}</span><span className="admin-stat-label">{a.tabs.gallery}</span></div>
        </div>

        <div className="admin-tabs">
          {[
            {k:'bookings',label:a.tabs.bookings},
            {k:'services',label:a.tabs.services},
            {k:'gallery',label:a.tabs.gallery},
            {k:'offers',label:isAr?'العروض':'Offers'},
            {k:'settings',label:a.tabs.settings},
          ].map(x => <button key={x.k} className={`admin-tab ${tab===x.k?'active':''}`} onClick={()=>setTab(x.k)}>{x.label}</button>)}
        </div>

        {tab === 'bookings' && (
          <div className="admin-panel">
            <div className="admin-panel-head"><h2>{a.bookings.title}</h2></div>
            {bookings.length === 0 ? <p className="admin-empty">{a.bookings.empty}</p> : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>{isAr?'العميل':'Customer'}</th><th>{isAr?'الجوال':'Phone'}</th><th>{isAr?'الخدمة':'Service'}</th><th>{isAr?'السيارة':'Car'}</th><th>{isAr?'الموعد':'Time'}</th><th>{isAr?'الحالة':'Status'}</th><th>{isAr?'إجراء':'Action'}</th></tr></thead>
                  <tbody>
                    {bookings.map(b => (
                      <tr key={b.id}>
                        <td><strong>{b.name}</strong></td>
                        <td dir="ltr">{b.phone}</td>
                        <td>{b.serviceLabel} <span className="muted">({b.price} SAR)</span></td>
                        <td>{b.car}</td>
                        <td><span className="nowrap">{b.date}</span> <span className="muted">{b.time}</span></td>
                        <td><span className={`status-pill status-${b.status}`}>{statusLabel(b.status)}</span></td>
                        <td>
                          <div className="admin-actions">
                            {b.status === 'pending' && <button className="mini-btn confirm" onClick={()=>updateBooking(b.id,{status:'accepted'})}>{a.bookings.accept}</button>}
                            {b.status === 'pending' && <button className="mini-btn cancel" onClick={()=>updateBooking(b.id,{status:'rejected'})}>{a.bookings.reject}</button>}
                            {b.status === 'accepted' && <button className="mini-btn done" onClick={()=>updateBooking(b.id,{status:'completed'})}>{a.bookings.complete}</button>}
                            <button className="mini-btn danger" onClick={()=>deleteBooking(b.id)} aria-label="delete"><Icon name="trash" size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'services' && (
          <div className="admin-panel">
            <div className="admin-panel-head">
              <h2>{a.services.title}</h2>
              <div className="admin-panel-head-actions">
                {saved && <span className="save-msg">{saved}</span>}
                <button className="btn btn-ghost btn-sm" onClick={resetServices}>{isAr ? 'استعادة الافتراضي' : 'Reset defaults'}</button>
              </div>
            </div>
            <div className="admin-services">
              {services.map(s => {
                const d = draftServices[s.id] || s
                return (
                  <div className="admin-service-row" key={s.id}>
                    <div className="admin-service-info">
                      <img src={s.img} alt="" className="admin-service-thumb" />
                      <div className="admin-service-main">
                        <strong>{s.name}</strong>
                        <span className="muted">{s.note || (isAr ? 'قابل للتعديل' : 'Editable')}</span>
                      </div>
                    </div>
                    <div className="admin-service-fields">
                      <div className="field full"><label>{isAr ? 'اسم الخدمة' : 'Service name'}</label><input value={d.name || ''} onChange={e=>setDraftServices(p=>({...p,[s.id]:{...p[s.id],name:e.target.value}}))} /></div>
                      <div className="field"><label>{a.services.price}</label><input type="number" min="0" value={d.price} onChange={e=>setDraftServices(p=>({...p,[s.id]:{...p[s.id],price:e.target.value}}))} /></div>
                      <div className="field"><label>{a.services.duration}</label><input value={d.duration} onChange={e=>setDraftServices(p=>({...p,[s.id]:{...p[s.id],duration:e.target.value}}))} /></div>
                      <div className="field"><label>{a.services.carType}</label><input value={d.carType} onChange={e=>setDraftServices(p=>({...p,[s.id]:{...p[s.id],carType:e.target.value}}))} /></div>
                      <div className="field full"><label>{isAr ? 'وصف الخدمة' : 'Description'}</label><input value={d.desc || ''} onChange={e=>setDraftServices(p=>({...p,[s.id]:{...p[s.id],desc:e.target.value}}))} /></div>
                      <div className="field full">
                        <label>{isAr ? 'صورة الخدمة (ملف أو رابط)' : 'Service image (file or URL)'}</label>
                        <input type="file" accept="image/*" onChange={async (e)=>{ const f=e.target.files?.[0]; if(f){ const data = uploadImageFile ? await uploadImageFile(f) : await fileToDataUrl(f); if(data) setDraftServices(p=>({...p,[s.id]:{...p[s.id],img:data}})) } }} />
                        <input value={(d.img || '').startsWith('data:') ? '' : (d.img || '')} onChange={e=>setDraftServices(p=>({...p,[s.id]:{...p[s.id],img:e.target.value}}))} placeholder="https://... أو ./images/work/..." />
                        {d.img && <img src={d.img} alt="" className="admin-upload-preview" />}
                      </div>
                      <div className="field full"><label>{isAr ? 'ملاحظة (مثل: سعر تجريبي)' : 'Note (e.g. sample price)'}</label><input value={d.note || ''} onChange={e=>setDraftServices(p=>({...p,[s.id]:{...p[s.id],note:e.target.value}}))} /></div>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="admin-panel-foot">
              <button className="btn btn-primary" onClick={saveAllServices}>{a.services.save}</button>
            </div>
          </div>
        )}

        {tab === 'gallery' && (
          <div className="admin-panel">
            <div className="admin-panel-head">
              <h2>{a.gallery.title}</h2>
              <div className="admin-panel-head-actions">
                <button className="btn btn-ghost btn-sm" onClick={()=>setGalleryItems(DEFAULT_GALLERY)}>{isAr ? 'استعادة صور الموقع الافتراضية' : 'Reset default gallery'}</button>
              </div>
            </div>
            <p className="muted" style={{marginBottom:16}}>{a.gallery.tip}</p>
            <form className="admin-gallery-form" onSubmit={addImage}>
              <div className="field">
                <label>{isAr ? 'النوع' : 'Type'}</label>
                <select value={newImg.type} onChange={e=>setNewImg(p=>({...p,type:e.target.value}))}>
                  <option value="single">{isAr ? 'صورة واحدة' : 'Single image'}</option>
                  <option value="compare">{isAr ? 'قبل / بعد' : 'Before / After'}</option>
                </select>
              </div>
              {newImg.type === 'compare' ? (
                <>
                  <div className="field">
                    <label>{isAr ? 'صورة قبل (ملف أو رابط)' : 'Before image (file or URL)'}</label>
                    <input type="file" accept="image/*" onChange={async (e)=>{ const f=e.target.files?.[0]; if(f){ const d = uploadImageFile ? await uploadImageFile(f) : await fileToDataUrl(f); if(d) setNewImg(p=>({...p,before:d})) } }} />
                    <input value={newImg.before.startsWith('data:') ? '' : newImg.before} onChange={e=>setNewImg(p=>({...p,before:e.target.value}))} placeholder="https://..." />
                    {newImg.before && <img src={newImg.before} alt="" className="admin-upload-preview" />}
                  </div>
                  <div className="field">
                    <label>{isAr ? 'صورة بعد (ملف أو رابط)' : 'After image (file or URL)'}</label>
                    <input type="file" accept="image/*" onChange={async (e)=>{ const f=e.target.files?.[0]; if(f){ const d = uploadImageFile ? await uploadImageFile(f) : await fileToDataUrl(f); if(d) setNewImg(p=>({...p,after:d})) } }} />
                    <input value={newImg.after.startsWith('data:') ? '' : newImg.after} onChange={e=>setNewImg(p=>({...p,after:e.target.value}))} placeholder="https://..." />
                    {newImg.after && <img src={newImg.after} alt="" className="admin-upload-preview" />}
                  </div>
                </>
              ) : (
                <>
                  <div className="field">
                    <label>{isAr ? 'الصورة (ملف أو رابط)' : 'Image (file or URL)'}</label>
                    <input type="file" accept="image/*" onChange={async (e)=>{ const f=e.target.files?.[0]; if(f){ const d = uploadImageFile ? await uploadImageFile(f) : await fileToDataUrl(f); if(d) setNewImg(p=>({...p,src:d})) } }} />
                    <input value={newImg.src.startsWith('data:') ? '' : newImg.src} onChange={e=>setNewImg(p=>({...p,src:e.target.value}))} placeholder="https://..." />
                    {newImg.src && <img src={newImg.src} alt="" className="admin-upload-preview" />}
                  </div>
                  <div className="field"><label>{a.gallery.category}</label>
                    <select value={newImg.cat} onChange={e=>setNewImg(p=>({...p,cat:e.target.value}))}>
                      <option value="exterior">{t.work.filters.exterior}</option>
                      <option value="interior">{t.work.filters.interior}</option>
                      <option value="foam">{t.work.filters.foam}</option>
                      <option value="polish">{t.work.filters.polish}</option>
                      <option value="beforeAfter">{t.work.filters.beforeAfter}</option>
                    </select>
                  </div>
                </>
              )}
              <div className="field"><label>{a.gallery.caption}</label><input value={newImg.alt} onChange={e=>setNewImg(p=>({...p,alt:e.target.value}))} placeholder={a.gallery.caption} /></div>
              <button type="submit" className="btn btn-primary">{a.gallery.addBtn}</button>
            </form>

            <div className="admin-gallery-grid">
              {galleryItems.map(g => (
                <div className="admin-gallery-item" key={g.id}>
                  <img src={g.type === 'compare' ? g.after : g.src} alt={g.alt || ''} loading="lazy" />
                  <div className="admin-gallery-item-foot">
                    <span className="muted">{t.work.filters[g.cat] || g.cat}{g.type==='compare' ? ` • ${isAr?'قبل/بعد':'B/A'}` : ''}</span>
                    <button className="mini-btn danger" onClick={()=>setGalleryItems(prev=>prev.filter(x=>x.id!==g.id))}>{a.gallery.delete}</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'offers' && (
          <div className="admin-panel">
            <div className="admin-panel-head"><h2>{isAr ? 'العروض والخصومات' : 'Offers & discounts'}</h2>{saved && <span className="save-msg">{saved}</span>}</div>
            <div className="admin-offer-form">
              <div className="settings-grid">
                <div className="field"><label>{isAr?'اسم العرض (عربي)':'Offer name (AR)'}</label><input value={newOffer.nameAr} onChange={e=>setNewOffer(p=>({...p,nameAr:e.target.value}))} /></div>
                <div className="field"><label>{isAr?'اسم العرض (EN)':'Offer name (EN)'}</label><input value={newOffer.nameEn} onChange={e=>setNewOffer(p=>({...p,nameEn:e.target.value}))} /></div>
                <div className="field"><label>{isAr?'الوصف (عربي)':'Description (AR)'}</label><input value={newOffer.descAr} onChange={e=>setNewOffer(p=>({...p,descAr:e.target.value}))} /></div>
                <div className="field"><label>{isAr?'الوصف (EN)':'Description (EN)'}</label><input value={newOffer.descEn} onChange={e=>setNewOffer(p=>({...p,descEn:e.target.value}))} /></div>
                <div className="field"><label>{isAr?'السعر':'Price'}</label><input type="number" value={newOffer.price} onChange={e=>setNewOffer(p=>({...p,price:e.target.value}))} /></div>
                <div className="field"><label>{isAr?'السعر قبل الخصم':'Old price'}</label><input type="number" value={newOffer.oldPrice} onChange={e=>setNewOffer(p=>({...p,oldPrice:e.target.value}))} /></div>
              </div>
              <div className="admin-panel-foot" style={{paddingTop:12,borderTop:'none'}}>
                <button className="btn btn-primary btn-sm" onClick={()=>{
                  if(!newOffer.nameAr && !newOffer.nameEn) return;
                  setOffers(prev=>[{...newOffer, id:uid('o'), price:Number(newOffer.price)||0, oldPrice:Number(newOffer.oldPrice)||0}, ...prev]);
                  setNewOffer({ nameAr:'', nameEn:'', descAr:'', descEn:'', price:'', oldPrice:'', active:true });
                  flash(isAr?'تمت إضافة العرض':'Offer added');
                }}><Icon name="plus" size={16} /><span>{isAr?'إضافة عرض':'Add offer'}</span></button>
              </div>
            </div>
            <div className="admin-offers-list">
              {(offers||[]).map(o => (
                <div className="admin-offer-row" key={o.id}>
                  <div className="admin-offer-main">
                    <label className="check-label"><input type="checkbox" checked={o.active !== false} onChange={e=>setOffers(prev=>prev.map(x=>x.id===o.id?{...x,active:e.target.checked}:x))} /><span>{isAr?'مفعّل':'Active'}</span></label>
                    <div>
                      <strong style={{color:'#fff',display:'block'}}>{isAr?(o.nameAr||o.nameEn):(o.nameEn||o.nameAr)}</strong>
                      <span className="muted">{o.price} SAR {o.oldPrice? <s style={{opacity:.6}}>{o.oldPrice}</s>:''}</span>
                    </div>
                  </div>
                  <button className="mini-btn danger" onClick={()=>setOffers(prev=>prev.filter(x=>x.id!==o.id))}>{a.gallery.delete}</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="admin-panel">
            <div className="admin-panel-head"><h2>{a.settings.title}</h2>{saved && <span className="save-msg">{saved}</span>}</div>
            <div className="settings-grid">
              <div className="field"><label>{a.settings.address} (AR)</label><input value={settingsDraft.addressAr} onChange={e=>setSettingsDraft(p=>({...p,addressAr:e.target.value}))} /></div>
              <div className="field"><label>{a.settings.address} (EN)</label><input value={settingsDraft.addressEn} onChange={e=>setSettingsDraft(p=>({...p,addressEn:e.target.value}))} /></div>
  hoursAr: 'يوميًا: 9:00 صباحًا - 11:00 مساءً (قابل للتعديل)',
              <div className="field"><label>{a.settings.hours} (EN)</label><input value={settingsDraft.hoursEn} onChange={e=>setSettingsDraft(p=>({...p,hoursEn:e.target.value}))} /></div>
              <div className="field"><label>{a.settings.whatsapp}</label><input value={settingsDraft.whatsapp} onChange={e=>setSettingsDraft(p=>({...p,whatsapp:e.target.value}))} placeholder="9665XXXXXXXX" /></div>
              <div className="field"><label>{a.settings.google}</label><input value={settingsDraft.googleUrl} onChange={e=>setSettingsDraft(p=>({...p,googleUrl:e.target.value}))} placeholder="https://..." /></div>
              <div className="field full"><label>{a.settings.map}</label><input value={settingsDraft.mapUrl} onChange={e=>setSettingsDraft(p=>({...p,mapUrl:e.target.value}))} placeholder="https://www.google.com/maps?...&output=embed" /></div>
              <div className="field"><label>{a.settings.instagram}</label><input value={settingsDraft.instagram} onChange={e=>setSettingsDraft(p=>({...p,instagram:e.target.value}))} placeholder="https://instagram.com/..." /></div>
              <div className="field"><label>{a.settings.x}</label><input value={settingsDraft.x} onChange={e=>setSettingsDraft(p=>({...p,x:e.target.value}))} placeholder="https://x.com/..." /></div>
              <div className="field"><label>{a.settings.tiktok}</label><input value={settingsDraft.tiktok} onChange={e=>setSettingsDraft(p=>({...p,tiktok:e.target.value}))} placeholder="https://tiktok.com/@..." /></div>
            </div>
            <div className="admin-panel-foot">
              <button className="btn btn-primary" onClick={saveSettings}>{a.settings.save}</button>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
