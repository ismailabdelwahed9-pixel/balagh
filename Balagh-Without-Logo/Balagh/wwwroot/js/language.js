"use strict";
// Translate interface labels while leaving submitted report content unchanged.
// Keep the translation helpers scoped to this script.
(() => {
  // Map English interface labels and messages to Arabic.
  const translations = {
    "Academic prototype · Not an official government service": "نموذج أكاديمي · ليس خدمة حكومية رسمية",
    "How it works": "كيف يعمل", "Safety tips": "نصائح السلامة", "FAQ": "الأسئلة الشائعة",
    "Staff portal": "بوابة الموظفين", "Log in": "تسجيل الدخول", "Sign up": "إنشاء حساب", "Log out": "تسجيل الخروج",
    "Submit a report ↗": "إرسال بلاغ ↗", "Speak up.": "تحدث.", "Stay informed.": "تابع مستجداتك.",
    "A clearer way to report non-emergency incidents": "طريقة أوضح للإبلاغ عن الحوادث غير الطارئة",
    "A simple, bilingual reporting experience designed to help people in Egypt submit a non-emergency report and follow its progress.": "تجربة إبلاغ بسيطة باللغتين تساعد الناس في مصر على تقديم بلاغ غير طارئ ومتابعته.",
    "Start a report →": "ابدأ بلاغًا →", "▷ Track a report": "▷ تتبع بلاغًا",
    "Designed around people": "مصمم من أجلك", "Privacy · Clarity · Accountability": "الخصوصية · الوضوح · المساءلة",
    "Report received": "تم استلام البلاغ", "Your reference is ready": "رقم المتابعة جاهز",
    "WELCOME TO BALAGH": "مرحبًا بك في بلاغ", "How can we help?": "كيف نساعدك؟",
    "Choose an action to continue.": "اختر إجراءً للمتابعة.", "Submit a report": "إرسال بلاغ",
    "Tell us what happened": "أخبرنا بما حدث", "Track a report": "تتبع بلاغ",
    "Check your latest status": "تحقق من آخر تحديث", "Is it an emergency?": "هل هي حالة طارئة؟",
    "Call the appropriate emergency service.": "اتصل بخدمة الطوارئ المناسبة.",
    "Clear status updates": "تحديثات واضحة", "Know what happens next": "اعرف الخطوة التالية",
    "In immediate danger? Balagh is not an emergency service.": "هل أنت في خطر مباشر؟ بلاغ ليس خدمة طوارئ.",
    "Contact the relevant emergency service directly.": "اتصل بخدمة الطوارئ المختصة مباشرة.",
    "Police": "الشرطة", "Ambulance": "الإسعاف", "Fire": "الإطفاء",
    "A SIMPLE PROCESS": "خطوات بسيطة", "From report to resolution,": "من البلاغ إلى الحل،",
    "without the guesswork.": "بخطوات واضحة.", "Balagh brings reporting and follow-up into one guided experience.": "يجمع بلاغ الإرسال والمتابعة في تجربة واحدة.",
    "Choose a category, add the incident details, and attach a video if available.": "اختر الفئة وأضف التفاصيل وأرفق فيديو إن توفر.",
    "Receive a reference": "استلم رقم المتابعة", "Review your information and receive a unique tracking reference.": "راجع معلوماتك واستلم رقم متابعة فريدًا.",
    "Follow the progress": "تابع المستجدات", "Use your reference to view the latest status updates.": "استخدم رقمك للاطلاع على آخر تحديثات الحالة.",
    "SUBMIT A REPORT": "إرسال بلاغ", "Start with what": "ابدأ بما", "you know.": "تعرفه.",
    "Use this guided form to submit a fictional non-emergency incident for the academic project.": "استخدم هذا النموذج لتقديم حادثة افتراضية غير طارئة للمشروع الأكاديمي.",
    "Guided form": "نموذج إرشادي", "Clear prompts at each step": "إرشادات واضحة في كل خطوة",
    "Evidence optional": "الأدلة اختيارية", "Attach a short video if available": "أرفق فيديو قصيرًا إن توفر",
    "Tracking reference": "رقم المتابعة", "Check the status of your report": "تحقق من حالة بلاغك",
    "Prototype notice": "تنبيه النموذج", "Reports are saved to this project's database. Use fictional information and sample videos only. This project is not connected to authorities.": "تُحفظ البلاغات في قاعدة بيانات المشروع. استخدم معلومات وفيديوهات افتراضية فقط. المشروع غير متصل بالجهات الرسمية.",
    "What happened?": "ماذا حدث؟", "Choose the category that best describes the incident.": "اختر الفئة التي تصف الحادثة.",
    "Incident category *": "فئة الحادثة *", "Select a category": "اختر فئة",
    "Date of incident *": "تاريخ الحادثة *", "Fields marked * are required": "الحقول بعلامة * مطلوبة",
    "Continue →": "متابعة →", "← Back": "← رجوع", "Incident details": "تفاصيل الحادثة",
    "Share the basic details. Avoid unnecessary personal information.": "شارك التفاصيل الأساسية وتجنب المعلومات الشخصية غير الضرورية.",
    "Governorate *": "المحافظة *", "Choose governorate": "اختر المحافظة",
    "Area or general location *": "المنطقة أو الموقع العام *", "What happened? ": "ماذا حدث؟ ",
    "(optional)": "(اختياري)", "Video evidence ": "فيديو الدليل ", "Choose or record a video": "اختر أو سجل فيديو",
    "MP4, MOV or WebM · up to 50 MB": "MP4 أو MOV أو WebM · حتى 50 ميجابايت",
    "Remove video": "إزالة الفيديو", "The video will be available to the project admin.": "سيتمكن مسؤول المشروع من مشاهدة الفيديو.",
    "Review your report": "راجع بلاغك", "Choose how to submit and check your details.": "اختر طريقة الإرسال وراجع التفاصيل.",
    "Submit anonymously": "إرسال مجهول", "Your account is not linked to this report.": "لن يرتبط حسابك بهذا البلاغ.",
    "Submit as a registered citizen": "إرسال بحساب مسجل", "Log in first to link your account.": "سجل الدخول لربط حسابك.",
    "Submit report →": "إرسال البلاغ →", "SUBMISSION COMPLETE": "اكتمل الإرسال", "Your reference is ready.": "رقم المتابعة جاهز.",
    "Save this reference to track your report.": "احتفظ بالرقم لتتبع بلاغك.", "TRACKING REFERENCE": "رقم المتابعة",
    "Copy reference": "نسخ الرقم", "View status →": "عرض الحالة →", "Start another report": "بدء بلاغ آخر",
    "REPORT TRACKING": "متابعة البلاغ", "Every step, made": "كل خطوة", "easier to understand.": "بشكل واضح.",
    "Enter your tracking reference to see the latest status.": "أدخل رقم المتابعة لعرض آخر حالة.",
    "Check status →": "تحقق من الحالة →", "Use the reference received after submitting a report.": "استخدم الرقم الذي استلمته بعد الإرسال.",
    "SAFETY FIRST": "السلامة أولًا", "Helpful guidance,": "إرشادات مفيدة،", "without the confusion.": "بوضوح.",
    "For urgent danger": "للخطر العاجل", "Contact the relevant emergency service immediately.": "اتصل بخدمة الطوارئ المختصة فورًا.",
    "Keep useful information": "احتفظ بالمعلومات المفيدة", "Record dates and general locations only when it is safe to do so.": "سجل التواريخ والمواقع العامة عندما يكون ذلك آمنًا.",
    "Protect your privacy": "احمِ خصوصيتك", "Use fictional information and sample videos in this academic project.": "استخدم معلومات وفيديوهات افتراضية في هذا المشروع الأكاديمي.",
    "GOOD TO KNOW": "معلومات مهمة", "Frequently asked": "الأسئلة", "questions.": "الشائعة.",
    "Is Balagh an official government service?": "هل بلاغ خدمة حكومية رسمية؟",
    "No. This is an academic prototype and is not connected to government systems.": "لا. هذا نموذج أكاديمي غير متصل بالأنظمة الحكومية.",
    "Can I report an emergency here?": "هل يمكنني الإبلاغ عن حالة طارئة هنا؟",
    "No. Contact the appropriate emergency service directly.": "لا. اتصل بخدمة الطوارئ المناسبة مباشرة.",
    "Can a report be anonymous?": "هل يمكن إرسال بلاغ مجهول؟", "Yes. Choose anonymous submission during review.": "نعم. اختر الإرسال المجهول عند المراجعة.",
    "Who can see an attached video?": "من يمكنه مشاهدة الفيديو المرفق؟",
    "The project administrator can view the video with the report details in the staff portal.": "يمكن لمسؤول المشروع مشاهدة الفيديو مع التفاصيل في بوابة الموظفين.",
    "A more understandable": "تجربة إبلاغ", "reporting journey.": "أوضح.",
    "Explore the academic reporting prototype.": "استكشف نموذج الإبلاغ الأكاديمي.",
    "Try the report ↗": "جرب البلاغ ↗", "Back to top ↑": "العودة للأعلى ↑",
    "Welcome back": "مرحبًا بعودتك", "Log in to continue.": "سجل الدخول للمتابعة.",
    "Create your account": "أنشئ حسابك", "Use fictional account details for the project.": "استخدم بيانات حساب افتراضية للمشروع.",
    "Email": "البريد الإلكتروني", "Password": "كلمة المرور", "Full name": "الاسم الكامل",
    "Confirm password": "تأكيد كلمة المرور", "Create account": "إنشاء الحساب", "Close": "إغلاق",
    "Theft or stolen property": "سرقة أو ممتلكات مسروقة", "Fraud or scam": "احتيال",
    "Online scam / cybercrime": "احتيال عبر الإنترنت", "Harassment": "مضايقة", "Vandalism": "تخريب",
    "Suspicious activity": "نشاط مريب", "Other non-emergency incident": "حادثة أخرى غير طارئة",
    "Cairo": "القاهرة", "Alexandria": "الإسكندرية", "Giza": "الجيزة", "Qalyubia": "القليوبية", "Other": "أخرى",
    "Academic prototype · Staff portal": "نموذج أكاديمي · بوابة الموظفين",
    "Citizen portal": "بوابة المواطنين", "بلاغ · Staff portal": "بلاغ · بوابة الموظفين",
    "STAFF WORKSPACE": "مساحة عمل الموظفين", "Incident dashboard.": "لوحة الحوادث.",
    "Review submitted incidents, watch attached videos and update report status.": "راجع الحوادث المرسلة وشاهد الفيديوهات المرفقة وحدّث حالة البلاغ.",
    "STAFF PORTAL": "بوابة الموظفين", "Reports": "البلاغات", "Refresh": "تحديث",
    "Administrator": "المسؤول", "ADMINISTRATOR": "المسؤول", "Report overview": "نظرة عامة على البلاغات",
    "Live data from the project database.": "بيانات مباشرة من قاعدة بيانات المشروع.", "ACADEMIC DATA": "بيانات أكاديمية",
    "Total reports": "إجمالي البلاغات", "All reports": "جميع البلاغات", "New reports": "بلاغات جديدة",
    "Awaiting review": "بانتظار المراجعة", "In progress": "قيد المتابعة", "Active review": "مراجعة جارية",
    "With video": "مع فيديو", "Attached evidence": "أدلة مرفقة", "Incident reports": "بلاغات الحوادث",
    "Select a report to view its details.": "اختر بلاغًا لعرض تفاصيله.", "Filter": "تصفية",
    "All statuses": "جميع الحالات", "Submitted": "تم الإرسال", "Under Review": "قيد المراجعة",
    "Assigned": "تم التعيين", "Action Taken": "تم اتخاذ إجراء", "Closed": "مغلق",
    "Reference": "الرقم المرجعي", "Category": "الفئة", "Date": "التاريخ", "Status": "الحالة",
    "Details": "التفاصيل", "No matching reports yet.": "لا توجد بلاغات مطابقة حتى الآن.",
    "INCIDENT DETAILS": "تفاصيل الحادثة", "Description": "الوصف", "Video evidence": "فيديو الدليل",
    "No video attached.": "لا يوجد فيديو مرفق.", "Report status": "حالة البلاغ", "Save status": "حفظ الحالة",
    "Incident date": "تاريخ الحادثة", "Governorate": "المحافظة", "Location": "الموقع",
    "View": "عرض", "No description provided.": "لم يتم تقديم وصف.",
    "Use my current location": "استخدم موقعي الحالي",
    "Optional. If you choose to share, your coordinates will be sent to the admin with this report.": "اختياري. إذا اخترت المشاركة، سترسل إحداثياتك إلى المسؤول مع هذا البلاغ.",
    "Remove shared location": "إزالة الموقع المشترك",
    "Location is unavailable. Use localhost or HTTPS, or enter the general location above.": "الموقع غير متاح. استخدم localhost أو HTTPS أو أدخل الموقع العام أعلاه.",
    "Waiting for location permission…": "بانتظار إذن الموقع…",
    "Location ready to share": "الموقع جاهز للمشاركة",
    "Location permission was denied. You can still submit using the general location.": "تم رفض إذن الموقع. يمكنك الإرسال باستخدام الموقع العام.",
    "Could not get your location. You can still submit using the general location.": "تعذر الحصول على موقعك. يمكنك الإرسال باستخدام الموقع العام.",
    "Shared coordinates": "الإحداثيات المشتركة", "Estimated accuracy": "الدقة التقريبية",
    "Open in OpenStreetMap": "افتح في OpenStreetMap",
    "Opening the map shares these coordinates with OpenStreetMap.": "فتح الخريطة يشارك هذه الإحداثيات مع OpenStreetMap.",
    "Location ready to share": "الموقع جاهز للمشاركة", "meters": "متر",
    "e.g. neighbourhood or landmark": "مثلاً الحي أو معلم معروف",
    "Describe the incident in your own words": "صف الحادثة بكلماتك",
    "e.g. BLG-0123456789ABCDEF": "مثلاً BLG-0123456789ABCDEF",
    "Enter a general location of at least two characters.": "أدخل موقعًا عامًا من حرفين على الأقل.",
    "Log in to submit as a registered citizen.": "سجل الدخول للإرسال بحساب مسجل.",
    "Enter a general location.": "أدخل موقعًا عامًا.",
    "Reference copied.": "تم نسخ الرقم المرجعي.", "Passwords do not match.": "كلمتا المرور غير متطابقتين.",
    "Choose an MP4, MOV or WebM video up to 50 MB.": "اختر فيديو MP4 أو MOV أو WebM بحجم لا يتجاوز 50 ميجابايت.",
    "Checking report…": "جارٍ التحقق من البلاغ…", "Latest report status.": "آخر حالة للبلاغ.",
    "No report matches that reference.": "لا يوجد بلاغ مطابق لهذا الرقم.",
    "The shared coordinates are invalid.": "الإحداثيات المشتركة غير صالحة.",
    "Category": "الفئة", "Date": "التاريخ", "Description": "الوصف",
    "Video": "الفيديو", "Shared coordinates": "الإحداثيات المشتركة", "None": "لا يوجد"
  };
  // Find the language switch on the current page.
  const button = document.querySelector("#languageToggle");
  if (!button) return;
  // Preserve option values when their displayed labels are translated.
  document.querySelectorAll("select option").forEach(option => {
    if (!option.hasAttribute("value")) option.value = option.textContent;
  });
  // Collect text nodes and placeholders that can be translated.
  const nodes = [];
  const placeholders = [...document.querySelectorAll("[placeholder]")].map(node => ({
    node, original: node.getAttribute("placeholder")
  }));
  // Walk visible page text while leaving scripts and user input alone.
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.closest("script,style,textarea")) continue;
    const original = node.nodeValue;
    const key = original.trim();
    if (translations[key]) nodes.push({ node, original, translated: original.replace(key, translations[key]) });
  }
  // Read the saved preference and expose a translator for dynamic content.
  let arabic = localStorage.getItem("balagh-language") === "ar";
  window.BalaghLanguage = {
    t: text => arabic ? (translations[text] || text) : text,
    get locale() { return arabic ? "ar-EG" : "en-US"; }
  };
  // Apply the language, text direction, labels and placeholders.
  function apply() {
    document.documentElement.lang = arabic ? "ar" : "en";
    document.documentElement.dir = arabic ? "rtl" : "ltr";
    nodes.forEach(item => { item.node.nodeValue = arabic ? item.translated : item.original; });
    placeholders.forEach(item => item.node.setAttribute("placeholder",
      arabic ? (translations[item.original] || item.original) : item.original));
    document.dispatchEvent(new CustomEvent("balagh-language-changed"));
  }
  // Save the new preference and notify the page scripts.
  button.addEventListener("click", () => {
    arabic = !arabic;
    localStorage.setItem("balagh-language", arabic ? "ar" : "en");
    apply();
  });
  apply();
})();
