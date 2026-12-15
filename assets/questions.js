/* أسئلة تدريبية أصلية، وليست من الاختبار الرسمي. */
(function () {
  'use strict';
  var groups = {
    print: [
      ['console.log("JS", 4);', 'JS 4', ['JS4', '"JS" 4', '4 JS'], 'الفاصلة في console.log تفصل بين القيم بمسافة. علامات التنصيص مش جزء من النص.'],
      ['console.log("سطر أول");\nconsole.log("سطر ثانٍ");', 'سطر أول\nسطر ثانٍ', ['سطر أول سطر ثانٍ', 'سطر ثانٍ', 'سطر أول'], 'كل استدعاء جديد لـ console.log يضيف سطر مخرج مستقل.'],
      ['console.log("7 + 2");', '7 + 2', ['9', '72', '7 2'], 'كل اللي جوه التنصيص نص. المحرك لا يحسب العمليات المكتوبة داخله.']
    ],
    operations: [
      ['console.log(18 - 4 * 3);', '6', ['42', '54', '14'], 'نضرب 4 × 3 الأول، وبعدين نطرح 12 من 18.'],
      ['console.log("12" + (10 % 4));', '122', ['14', '2', '1210'], 'باقي قسمة 10 على 4 هو 2. إضافته للنص "12" تدمجه بدل ما تجمعه.'],
      ['console.log(24 / (2 + 4));', '4', ['16', '6', '12'], 'الأقواس بتحدد المقسوم عليه الأول: 2 + 4 = 6، و24 ÷ 6 = 4.']
    ],
    vars: [
      ['let x = 9;\nlet y = x;\nx = 12;\nconsole.log(y);', '9', ['12', '0', 'undefined'], 'y أخدت نسخة من الرقم 9 وقت الإسناد. تغيير x بعد كده مش بيغير y.'],
      ['let count = 2;\ncount += 5;\ncount--;\nconsole.log(count);', '6', ['7', '5', '2'], 'count += 5 تزود المتغير إلى 7، وcount-- تنقصه واحد.'],
      ['const price = 6;\nlet units = 3;\nunits = units + 2;\nconsole.log(price * units);', '30', ['18', '16', '20'], 'price فضلت 6، وunits أصبحت 5، فالناتج 30.']
    ],
    if: [
      ['const points = 50;\nif (points >= 50) {\n  console.log("ينجح");\n} else {\n  console.log("يعيد");\n}', 'ينجح', ['يعيد', 'ينجح ثم يعيد', 'مفيش مخرج'], 'علامة >= تشمل قيمة الحد نفسها، ففرع if هو اللي بيتنفّذ.'],
      ['const water = 2;\nif (water > 3) {\n  console.log("كفاية");\n}\nconsole.log("انتهى");', 'انتهى', ['كفاية', 'كفاية\nانتهى', 'مفيش مخرج'], 'السطر الأول للطباعة جوه if مش هيتنفّذ. الطباعة التانية خارج الشرط.'],
      ['const n = 13;\nif (n % 4 === 0) {\n  console.log("بدون باقي");\n} else {\n  console.log(n % 4);\n}', '1', ['0', '3', 'بدون باقي'], 'باقي قسمة 13 على 4 هو 1، فنروح للبديل ونطبع الباقي.']
    ],
    'else-if': [
      ['const temp = 22;\nif (temp >= 30) console.log("حار");\nelse if (temp >= 20) console.log("معتدل");\nelse console.log("بارد");', 'معتدل', ['حار', 'بارد', 'حار\nمعتدل'], '22 أقل من 30 لكن أكبر من 20، ففرع else if هو اللي يتنفّذ.'],
      ['const time = 8;\nif (time < 10) console.log("أ");\nelse if (time < 12) console.log("ب");\nelse console.log("ج");', 'أ', ['ب', 'ج', 'أ\nب'], 'أول شرط اتحقق، فالشرط اللي بعده مش بيتفحص في نفس السلسلة.'],
      ['const size = 3;\nif (size > 9) console.log("كبير");\nelse if (size > 3) console.log("متوسط");\nelse console.log("صغير");', 'صغير', ['متوسط', 'كبير', 'مفيش مخرج'], 'الشرط size > 3 لا يشمل 3 نفسها، فهنوصل لآخر بديل.']
    ],
    logic: [
      ['console.log(8 >= 8 && 6 < 6);', 'false', ['true', '8', '6'], 'أول مقارنة صحيحة، لكن 6 مش أصغر من نفسها. مع && لازم الاتنين صح.'],
      ['console.log(!(9 < 2) || 3 === 4);', 'true', ['false', '9', 'undefined'], '9 < 2 نتيجتها false؛ علامة ! تعكسها إلى true، وده يكفي مع ||.'],
      ['console.log("10" !== 10);', 'true', ['false', '10', 'خطأ في التنفيذ'], '!== مقارنة صارمة لعدم المساواة. اختلاف نوع النص والرقم كفاية عشان النتيجة true.']
    ],
    for: [
      ['for (let i = 2; i <= 6; i += 2) {\n  console.log(i);\n}', '2\n4\n6', ['2\n4', '2\n3\n4\n5\n6', '0\n2\n4\n6'], 'البداية 2، والخطوة +2، والشرط يشمل 6. عند 8 الحلقة تقف.'],
      ['let total = 0;\nfor (let i = 1; i < 4; i++) total += i;\nconsole.log(total);', '6', ['10', '3', '4'], 'تدخل الحلقة بالقيم 1 و2 و3. مجموعها 6، ومفيش دورة عند 4.'],
      ['for (let i = 3; i > 0; i--) {\n  console.log(i);\n}', '3\n2\n1', ['3\n2\n1\n0', '1\n2\n3', '2\n1'], 'العداد بيتناقص من 3. لما يوصل 0، الشرط يبقى غلط قبل الطباعة.']
    ],
    arrays: [
      ['const a = [6, 4, 2];\nconsole.log(a[1]);', '4', ['6', '2', 'undefined'], 'المصفوفة بتبدأ بفهرس 0، فالفهرس 1 يشير للعنصر التاني.'],
      ['const marks = [17, 12];\nmarks[0] = 20;\nconsole.log(marks[0], marks.length);', '20 2', ['17 2', '20 3', '12 2'], 'تغيير العنصر الأول لا يغير عدد العناصر. وconst لا تمنع تعديل العنصر نفسه.'],
      ['const names = ["ندى", "ليلى", "ملك"];\nconsole.log(names[names.length]);', 'undefined', ['ملك', '3', 'ندى'], 'length تساوي 3، لكن الفهارس الموجودة 0 و1 و2 فقط.']
    ],
    'array-patterns': [
      ['const a = [3, 9, 5];\nlet sum = 0;\nfor (let i = 0; i < a.length; i++) {\n  if (a[i] > 4) sum += a[i];\n}\nconsole.log(sum);', '14', ['2', '17', '9'], 'الشرط يقبل 9 و5، وsum بتجمع قيمهم، مش عددهم.'],
      ['const a = [0, 6, 0, 1];\nlet count = 0;\nfor (let i = 0; i < a.length; i++) {\n  if (a[i] === 0) count++;\n}\nconsole.log(count);', '2', ['0', '4', '7'], 'الصفر موجود عند الفهرسين 0 و2. بنزود العداد مرة لكل ظهور.'],
      ['const a = [4, 1, 7];\nlet highest = a[0];\nfor (let i = 1; i < a.length; i++) {\n  if (a[i] > highest) highest = a[i];\n}\nconsole.log(highest);', '7', ['4', '1', '12'], 'نبدأ بأول عنصر 4، نتجاهل 1 الأصغر، وبعدين نستبدل 4 بالعدد 7.']
    ],
    functions: [
      ['function gap(a, b) { return a - b; }\nconsole.log(gap(11, 4));', '7', ['-7', '15', 'undefined'], '11 تروح لأول مدخل a، و4 تروح لـ b. الدالة ترجع 11 - 4.'],
      ['function twice(n) { n * 2; }\nconsole.log(twice(6));', 'undefined', ['12', '6', '0'], 'الكود حسب n * 2 من غير ما يرجّع القيمة باستخدام return.'],
      ['function f(x) { return x * 3; }\nconst result = f(2) + f(4);\nconsole.log(result);', '18', ['6', '12', '24'], 'الاستدعاء الأول يرجّع 6، والتاني يرجّع 12، فالمجموع 18.']
    ],
    math: [
      ['console.log(Math.floor(-6.1));', '-7', ['-6', '6', '-6.1'], 'floor بتختار العدد الصحيح ناحية الأصغر، حتى لو الرقم سالب.'],
      ['console.log(Math.ceil(3.01) + Math.round(2.4));', '6', ['5', '7', '4'], 'ceil(3.01) تساوي 4، وround(2.4) تساوي 2.'],
      ['console.log(Math.min(8, -2, 4) + Math.max(1, 7, 5));', '5', ['11', '9', '-2'], 'أقل قيمة في المجموعة الأولى -2، وأكبر قيمة في التانية 7، والمجموع 5.']
    ],
    types: [
      ['console.log(Number("15") + 3);', '18', ['153', '15', 'NaN'], 'Number بتحول النص لرقم أولًا، فعملية + تجمع الرقمين.'],
      ['console.log(typeof String(9));', 'string', ['number', '9', 'boolean'], 'String تحوّل الرقم لنص قبل ما typeof تختبر نوعه.'],
      ['console.log(Boolean("0"), Boolean(0));', 'true false', ['false false', 'true true', 'false true'], '"0" نص غير فاضي فنتيجته true. الرقم 0 قيمته المنطقية false.']
    ]
  };
  window.REVIEW.questions = Object.keys(groups).flatMap(function (topic) {
    return groups[topic].map(function (item, i) {
      return {id: topic + '-' + (i + 1), topic: topic, code: item[0], answer: item[1], distractors: item[2], note: item[3]};
    });
  });
})();
