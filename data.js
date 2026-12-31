// رشيقة (Slim) — built-in data: foods, workouts, themes.
// Values are approximate, for general guidance only.
// meals: b = فطور, l = غدا, d = عشا, s = سناك
window.SLIM_DATA = {
  cats: [
    { id: 'protein', n: 'بروتين', c: '#F07A3A' },
    { id: 'carbs', n: 'نشويات', c: '#E0B400' },
    { id: 'dish', n: 'أكلات بيتية', c: '#8A5A2B' },
    { id: 'veg', n: 'خضار وفواكه', c: '#4E9A1F' },
    { id: 'dairy', n: 'ألبان ومشروبات', c: '#3FA9F5' },
    { id: 'fat', n: 'دهون ومكسرات', c: '#B8306A' },
    { id: 'sweet', n: 'حلويات وسناك', c: '#7B5CE0' }
  ],
  foods: [
    // protein
    { id: 'egg', n: 'بيض', cat: 'protein', u: 'حبة', k: 70, p: 6, c: 0.5, f: 5, m: 'bd' },
    { id: 'labneh', n: 'لبنة', cat: 'protein', u: 'ملعقة', k: 50, p: 2.5, c: 1.5, f: 4, m: 'bd' },
    { id: 'whitecheese', n: 'جبنة بيضا', cat: 'protein', u: 'قطعة', k: 80, p: 5, c: 1, f: 6, m: 'bd' },
    { id: 'cottage', n: 'جبنة قريش', cat: 'protein', u: 'نص كوب', k: 90, p: 12, c: 4, f: 2.5, m: 'bd' },
    { id: 'foul', n: 'فول', cat: 'protein', u: 'نص كوب', k: 110, p: 7, c: 18, f: 1, m: 'bd' },
    { id: 'hummus', n: 'حمص مطحون', cat: 'protein', u: 'ملعقتين', k: 70, p: 2, c: 6, f: 4, m: 'bld' },
    { id: 'tuna', n: 'تونة بالمي', cat: 'protein', u: 'نص علبة', k: 100, p: 20, c: 0, f: 2, m: 'ld' },
    { id: 'chicken', n: 'صدر دجاج مشوي', cat: 'protein', u: '100غ', k: 165, p: 31, c: 0, f: 3.6, m: 'ld' },
    { id: 'meat', n: 'لحمة مفرومة', cat: 'protein', u: '100غ', k: 250, p: 26, c: 0, f: 15, m: 'l' },
    { id: 'fish', n: 'سمك مشوي', cat: 'protein', u: '100غ', k: 140, p: 25, c: 0, f: 4, m: 'ld' },
    { id: 'kofta', n: 'كفتة', cat: 'protein', u: 'قطعتين', k: 220, p: 16, c: 3, f: 16, m: 'l' },
    { id: 'lentils', n: 'عدس مطبوخ', cat: 'protein', u: 'كوب', k: 230, p: 18, c: 40, f: 1, m: 'l' },
    { id: 'boiledegg', n: 'بيض مسلوق', cat: 'protein', u: 'حبة', k: 70, p: 6, c: 0.5, f: 5, m: 'bd' },
    { id: 'falafel', n: 'فلافل', cat: 'protein', u: '3 حبات', k: 170, p: 6, c: 16, f: 9, m: 'b' },
    { id: 'shawarma', n: 'شاورما دجاج', cat: 'protein', u: 'ساندويشة', k: 450, p: 25, c: 40, f: 20, m: 'ld' },
    // carbs
    { id: 'brownbread', n: 'خبز أسمر', cat: 'carbs', u: 'رغيف صغير', k: 150, p: 6, c: 30, f: 1.5, m: 'bld' },
    { id: 'whitebread', n: 'خبز أبيض', cat: 'carbs', u: 'رغيف صغير', k: 165, p: 5, c: 33, f: 1, m: 'bld' },
    { id: 'oats', n: 'شوفان', cat: 'carbs', u: 'نص كوب', k: 150, p: 5, c: 27, f: 3, m: 'b' },
    { id: 'rice', n: 'رز مطبوخ', cat: 'carbs', u: 'نص كوب', k: 103, p: 2, c: 22, f: 0.2, m: 'l' },
    { id: 'bulgur', n: 'برغل مطبوخ', cat: 'carbs', u: 'نص كوب', k: 76, p: 3, c: 17, f: 0.2, m: 'l' },
    { id: 'pasta', n: 'معكرونة مطبوخة', cat: 'carbs', u: 'نص كوب', k: 110, p: 4, c: 21, f: 0.6, m: 'l' },
    { id: 'potato', n: 'بطاطا مسلوقة', cat: 'carbs', u: 'حبة وسط', k: 130, p: 3, c: 30, f: 0.2, m: 'l' },
    { id: 'fries', n: 'بطاطا مقلية', cat: 'carbs', u: 'صحن صغير', k: 310, p: 3, c: 40, f: 15, m: 'l' },
    { id: 'manakish', n: 'مناقيش زعتر', cat: 'carbs', u: 'قطعة', k: 300, p: 7, c: 38, f: 13, m: 'b' },
    { id: 'toast', n: 'توست أسمر', cat: 'carbs', u: 'شريحة', k: 70, p: 3, c: 12, f: 1, m: 'bd' },
    { id: 'ricecake', n: 'كعك رز', cat: 'carbs', u: 'حبتين', k: 70, p: 1.5, c: 15, f: 0.5, m: 's' },
    // home dishes
    { id: 'maqluba', n: 'مقلوبة', cat: 'dish', u: 'صحن', k: 450, p: 18, c: 55, f: 18, m: 'l' },
    { id: 'musakhan', n: 'مسخن', cat: 'dish', u: 'قطعة', k: 450, p: 25, c: 35, f: 24, m: 'l' },
    { id: 'mujaddara', n: 'مجدرة', cat: 'dish', u: 'صحن', k: 350, p: 13, c: 55, f: 9, m: 'l' },
    { id: 'mulukhiyah', n: 'ملوخية مع رز', cat: 'dish', u: 'صحن', k: 400, p: 20, c: 50, f: 13, m: 'l' },
    { id: 'mahshi', n: 'محشي كوسا', cat: 'dish', u: '3 حبات', k: 300, p: 12, c: 30, f: 14, m: 'l' },
    { id: 'lentilsoup', n: 'شوربة عدس', cat: 'dish', u: 'صحن', k: 180, p: 11, c: 28, f: 3, m: 'ld' },
    { id: 'fattoush', n: 'فتوش', cat: 'dish', u: 'صحن', k: 180, p: 3, c: 18, f: 11, m: 'ld' },
    // veg & fruit
    { id: 'cucumber', n: 'خيار', cat: 'veg', u: 'حبة', k: 15, p: 0.6, c: 3, f: 0.1, m: 'bld' },
    { id: 'tomato', n: 'بندورة', cat: 'veg', u: 'حبة', k: 22, p: 1, c: 5, f: 0.2, m: 'bld' },
    { id: 'salad', n: 'سلطة خضرا', cat: 'veg', u: 'صحن', k: 35, p: 2, c: 7, f: 0.3, m: 'ld' },
    { id: 'carrot', n: 'جزر', cat: 'veg', u: 'حبة', k: 25, p: 0.6, c: 6, f: 0.1, m: 's' },
    { id: 'cookedveg', n: 'خضار مطبوخة', cat: 'veg', u: 'صحن', k: 80, p: 3, c: 15, f: 1, m: 'l' },
    { id: 'apple', n: 'تفاح', cat: 'veg', u: 'حبة', k: 95, p: 0.5, c: 25, f: 0.3, m: 's' },
    { id: 'banana', n: 'موز', cat: 'veg', u: 'حبة', k: 105, p: 1.3, c: 27, f: 0.4, m: 's' },
    { id: 'orange', n: 'برتقال', cat: 'veg', u: 'حبة', k: 62, p: 1.2, c: 15, f: 0.2, m: 's' },
    { id: 'dates', n: 'تمر', cat: 'veg', u: 'حبة', k: 66, p: 0.4, c: 18, f: 0, m: 'bs' },
    { id: 'grapes', n: 'عنب', cat: 'veg', u: 'كوب', k: 100, p: 1, c: 27, f: 0.2, m: 's' },
    { id: 'strawberry', n: 'فراولة', cat: 'veg', u: 'كوب', k: 50, p: 1, c: 12, f: 0.5, m: 's' },
    { id: 'olives', n: 'زيتون', cat: 'veg', u: '5 حبات', k: 40, p: 0.3, c: 1, f: 4, m: 'bd' },
    { id: 'yogsalad', n: 'سلطة لبن وخيار', cat: 'veg', u: 'صحن صغير', k: 90, p: 5, c: 8, f: 4, m: 'ld' },
    // dairy & drinks
    { id: 'milk', n: 'حليب قليل الدسم', cat: 'dairy', u: 'كوب', k: 100, p: 8, c: 12, f: 2.5, m: 'bd' },
    { id: 'laban', n: 'لبن', cat: 'dairy', u: 'كوب', k: 110, p: 8, c: 11, f: 4, m: 'ld' },
    { id: 'greek', n: 'لبن يوناني', cat: 'dairy', u: 'علبة', k: 100, p: 10, c: 4, f: 5, m: 'sd' },
    { id: 'tea', n: 'شاي بدون سكر', cat: 'dairy', u: 'كاسة', k: 2, p: 0, c: 0, f: 0, m: 'bsd' },
    { id: 'teasugar', n: 'شاي بسكر', cat: 'dairy', u: 'كاسة', k: 35, p: 0, c: 9, f: 0, m: 'bsd' },
    { id: 'coffee', n: 'قهوة سادة', cat: 'dairy', u: 'فنجان', k: 5, p: 0, c: 1, f: 0, m: 'bs' },
    { id: 'nescafe', n: 'نسكافيه بحليب', cat: 'dairy', u: 'كوب', k: 90, p: 4, c: 10, f: 3, m: 'bs' },
    { id: 'juice', n: 'عصير برتقال', cat: 'dairy', u: 'كوب', k: 110, p: 1.5, c: 26, f: 0.5, m: 's' },
    { id: 'soda', n: 'مشروب غازي', cat: 'dairy', u: 'علبة', k: 140, p: 0, c: 39, f: 0, m: 'ls' },
    { id: 'herbal', n: 'بابونج أو ميرمية', cat: 'dairy', u: 'كاسة', k: 2, p: 0, c: 0, f: 0, m: 'd' },
    // fats & nuts
    { id: 'olive', n: 'زيت زيتون', cat: 'fat', u: 'ملعقة', k: 120, p: 0, c: 0, f: 14, m: 'bl' },
    { id: 'zaatar', n: 'زعتر وزيت', cat: 'fat', u: 'ملعقتين', k: 140, p: 1, c: 2, f: 14, m: 'bd' },
    { id: 'walnut', n: 'جوز', cat: 'fat', u: 'حبتين', k: 65, p: 1.5, c: 1.4, f: 6.5, m: 's' },
    { id: 'almond', n: 'لوز', cat: 'fat', u: '10 حبات', k: 70, p: 2.5, c: 2.5, f: 6, m: 's' },
    { id: 'avocado', n: 'أفوكادو', cat: 'fat', u: 'نص حبة', k: 120, p: 1.5, c: 6, f: 11, m: 'b' },
    { id: 'peanutbutter', n: 'زبدة فستق', cat: 'fat', u: 'ملعقة', k: 95, p: 4, c: 3, f: 8, m: 'bs' },
    // sweets & snacks
    { id: 'choco', n: 'شوكولاتة', cat: 'sweet', u: 'قطعة صغيرة', k: 110, p: 1.5, c: 12, f: 6, m: 's' },
    { id: 'biscuit', n: 'بسكوت', cat: 'sweet', u: 'حبتين', k: 90, p: 1, c: 13, f: 4, m: 's' },
    { id: 'knafeh', n: 'كنافة', cat: 'sweet', u: 'قطعة', k: 350, p: 7, c: 40, f: 18, m: 's' },
    { id: 'chips', n: 'شيبس', cat: 'sweet', u: 'كيس صغير', k: 160, p: 2, c: 15, f: 10, m: 's' },
    { id: 'honey', n: 'عسل', cat: 'sweet', u: 'ملعقة', k: 64, p: 0, c: 17, f: 0, m: 'b' },
    { id: 'jam', n: 'مربى', cat: 'sweet', u: 'ملعقة', k: 50, p: 0, c: 13, f: 0, m: 'b' },
    { id: 'popcorn', n: 'فشار', cat: 'sweet', u: 'كوب', k: 35, p: 1, c: 6, f: 0.5, m: 's' }
  ],
  meals: [
    { id: 'b', n: 'الفطور', t: '8:30 الصبح' },
    { id: 's', n: 'سناك', t: 'بين الوجبات' },
    { id: 'l', n: 'الغدا', t: '2:30 الظهر' },
    { id: 'd', n: 'العشا', t: '8:00 المسا' }
  ],
  // workout session types
  workouts: {
    upper: { n: 'أبر بدي', d: 'كتف، صدر، ظهر، وبطن بالآخر', min: 40, kcal: 220, ex: ['تسخين ونط حبل خفيف · 5 دقايق', 'ضغط على الركب · 3×10', 'رفع جانبي للكتف بقناني مي · 3×12', 'سحب ظهر بالمطاط أو قناني · 3×12', 'بلانك · 3×30 ثانية'] },
    lower: { n: 'لور بدي', d: 'أرجل وأرداف', min: 40, kcal: 240, ex: ['تسخين مشي بالمكان · 5 دقايق', 'سكوات · 3×15', 'لانجز · 3×10 لكل رجل', 'جسر أرداف · 3×15', 'رفع سمانة · 3×20'] },
    full: { n: 'تمرين كامل', d: 'كل الجسم بتمارين خفيفة', min: 35, kcal: 230, ex: ['تسخين · 5 دقايق', 'سكوات · 3×12', 'ضغط على الركب · 3×10', 'جسر أرداف · 3×12', 'بلانك · 3×25 ثانية'] },
    cardio: { n: 'كارديو', d: 'رفع نبض القلب وحرق', min: 30, kcal: 250, ex: ['تسخين · 5 دقايق', 'نط جاك · 4×40 ثانية', 'ركب عالية بالمكان · 4×30 ثانية', 'نط حبل أو مشي سريع · 10 دقايق', 'تمطيط · 5 دقايق'] },
    walk: { n: 'مشي', d: 'مشي خفيف ومريح', min: 30, kcal: 140, ex: ['مشي 30 دقيقة', 'تمطيط 5 دقايق'] },
    rest: { n: 'راحة', d: 'يوم راحة، تمطيط خفيف إذا حبيتي', min: 0, kcal: 0, ex: ['تمطيط 10 دقايق (اختياري)'] }
  },
  // weekly plans by goal, index = JS getDay() (0 = الأحد ... 6 = السبت)
  plans: {
    lose:     ['cardio', 'lower', 'rest', 'full', 'walk', 'rest', 'upper'],
    gain:     ['lower', 'rest', 'upper', 'lower', 'walk', 'rest', 'upper'],
    recomp:   ['lower', 'cardio', 'upper', 'lower', 'walk', 'rest', 'upper'],
    maintain: ['walk', 'cardio', 'rest', 'full', 'walk', 'rest', 'full']
  },
  dayNames: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  months: ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'],
  goals: [
    { id: 'lose', n: 'تنزيل وزن', d: 'عجز بسيط بالسعرات ورياضة متنوعة', i: 'scale' },
    { id: 'gain', n: 'زيادة وزن', d: 'زيادة صحية بالسعرات ووجبات أكثر', i: 'plus' },
    { id: 'recomp', n: 'بناء عضل وتنزيل دهون', d: 'بروتين عالي وتمارين مقاومة', i: 'gym' },
    { id: 'maintain', n: 'ثبات ومحافظة', d: 'نحافظ على وزنك وعاداتك الحلوة', i: 'leaf' }
  ],
  activity: [
    { id: 1.2, n: 'قليل: قاعدة معظم اليوم' },
    { id: 1.375, n: 'خفيف: مشي وشغل بيت' },
    { id: 1.55, n: 'متوسط: رياضة 3 لـ 4 مرات بالأسبوع' },
    { id: 1.725, n: 'عالي: رياضة يومية' }
  ],
  themes: [
    { id: 'lemon', n: 'ليموني', a: '#FFE45C', b: '#9BD33A', d: '#4E9A1F', bg: '#FFFDF0', s: '#FFF6BF' },
    { id: 'mint', n: 'نعناعي', a: '#B8F0D8', b: '#5CCB9E', d: '#1F8A62', bg: '#F3FFF9', s: '#E2FAF0' },
    { id: 'rose', n: 'وردي', a: '#FFC9DA', b: '#F28AB0', d: '#C2346E', bg: '#FFF6F9', s: '#FFE8F0' },
    { id: 'lav', n: 'لافندر', a: '#DCCFFF', b: '#A48BF0', d: '#6545C9', bg: '#F8F5FF', s: '#EEE8FF' },
    { id: 'sea', n: 'بحري', a: '#BFE6FF', b: '#5DB0EE', d: '#1A6BB0', bg: '#F4FAFF', s: '#E3F3FF' },
    { id: 'apricot', n: 'مشمشي', a: '#FFD3B0', b: '#F59A5E', d: '#C85A1C', bg: '#FFF8F2', s: '#FFEADB' },
    { id: 'night', n: 'ليلي', a: '#3A4A2A', b: '#C8F05A', d: '#C8F05A', bg: '#151A12', s: '#22291C', dark: true }
  ],
  moods: [
    { v: 1, n: 'زعلانة' }, { v: 2, n: 'تعبانة' }, { v: 3, n: 'عادي' }, { v: 4, n: 'منيحة' }, { v: 5, n: 'ممتازة' }
  ],
  moodTags: ['متحمسة', 'نعسانة', 'قلقانة', 'جوعانة', 'مرتاحة', 'متوترة', 'عندي طاقة']
};
