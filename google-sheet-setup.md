# تسجيل الطلبات في Google Sheet

الموقع يبعت بيانات كل طلب لرابط Google Apps Script. لو الرابط فاضي، الميزة مقفولة ومفيش أي إرسال.

الخطوات كلها بتاخد حوالي 10 دقايق. اعملها بالترتيب.

## 1) اعمل الشيت

1. افتح [sheets.new](https://sheets.new) واعمل ملف جديد.
2. غيّر اسم الملف لـ `Mazak Orders` (اسم الملف مش مهم، بس يسهّل عليك).
3. سمّي التاب اللي تحت `Orders` (بالظبط كده، بحروف إنجليزي).

مش محتاج تكتب العناوين بنفسك. السكريبت بيكتبها أول مرة لوحده.

## 2) افتح Apps Script

1. من جوه الشيت: `Extensions` ← `Apps Script`.
2. اتفتح تاب جديد فيه ملف `Code.gs` وفيه دالة فاضية اسمها `myFunction`.
3. امسح كل الكود اللي جوه.
4. انسخ الكود اللي تحت ده كله والصقه.

```js
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Orders');
  if (!sheet) sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet('Orders');

  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'وقت التسجيل', 'رقم الطلب', 'الاسم', 'التليفون', 'المحافظة', 'العنوان',
      'المنتجات', 'إجمالي المنتجات', 'الخصم', 'الكوبون', 'التوصيل', 'الإجمالي',
      'المقدم', 'طريقة الدفع', 'وقت التوصيل', 'هدية', 'ملاحظات', 'صفحة الطلب'
    ]);
  }

  var data = {};
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    data = {};
  }

  var items = (data.items || []).map(function (item) {
    return item.name + ' x' + item.qty;
  }).join(' | ');

  sheet.appendRow([
    new Date(),
    data.orderId || '',
    data.name || '',
    "'" + (data.phone || ''),
    data.governorate || '',
    data.address || '',
    items,
    data.subtotal || 0,
    data.discount || 0,
    data.coupon || '',
    data.delivery || 0,
    data.total || 0,
    data.deposit || 0,
    data.paymentMethod || '',
    data.deliveryTime || '',
    data.gift || '',
    data.notes || '',
    data.page || ''
  ]);

  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Orders');
  var count = sheet ? Math.max(sheet.getLastRow() - 1, 0) : 0;
  var html = '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<title>Mazak</title><style>'
    + 'body{font-family:system-ui,Arial,sans-serif;background:#161210;color:#f6efe6;text-align:center;padding:48px 20px;margin:0}'
    + 'h1{color:#d89a5a;font-size:22px;margin:0 0 12px}'
    + 'p{font-size:15px;line-height:1.9;margin:8px 0;color:#cfc4b6}'
    + 'strong{color:#f6efe6;font-size:20px}'
    + '</style></head><body>'
    + '<h1>تسجيل الطلبات شغال</h1>'
    + '<p>الصفحة دي بتتأكد بس إن السكريبت منشور صح.</p>'
    + '<p>عدد الطلبات المسجلة: <strong>' + count + '</strong></p>'
    + '<p>الطلبات بتتسجل لوحدها لما العميل يضغط «إرسال الطلب على واتساب».</p>'
    + '</body></html>';
  return HtmlService.createHtmlOutput(html).setTitle('Mazak — تسجيل الطلبات');
}
```

5. اضغط أيقونة الحفظ (💾) أو `Ctrl+S`. اسم الملف مش مهم.

## 3) انشر السكريبت

1. فوق على اليمين: `Deploy` ← `New deployment`.
2. جنب «Select type» اضغط الترس ⚙️ واختار `Web app`.
3. `Description`: اكتب `Mazak orders`.
4. `Execute as`: اختار **Me (your email)**.
5. `Who has access`: اختار **Anyone**. (مهم جدًا — لو خليتها «Anyone with Google account» الطلبات مش هتوصل.)
6. اضغط `Deploy`.
7. هيطلب منك موافقة على الصلاحيات: اضغط `Authorize access` ← اختار حسابك ← لو ظهرت شاشة «Google hasn’t verified this app» اضغط `Advanced` ← `Go to ... (unsafe)` ← `Allow`.
8. هيظهر لك **Web app URL**، شكله كده:

```
https://script.google.com/macros/s/AKfy...long.../exec
```

انسخه. خد بالك: لازم ينتهي بـ `/exec` مش `/dev`.

## 4) حط الرابط في الموقع

1. افتح ملف `app.js`.
2. في أول الملف، عند السطر 18، هتلاقي:

```js
const ORDER_WEBHOOK_URL = '';
```

3. حط الرابط بين العلامتين:

```js
const ORDER_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfy.../exec';
```

4. احفظ الملف.
5. لو الموقع منشور (GitHub Pages أو أي استضافة)، ارفع التعديل.
6. افتح الموقع واضغط `Ctrl+F5` عشان المتصفح يجيب النسخة الجديدة.

## 5) اتأكد إنه شغال

1. اعمل طلب كامل على الموقع (منتج + اسم + تليفون + عنوان + تأكيد المقدم).
2. اضغط «إرسال الطلب على واتساب».
3. افتح الشيت. لازم تلاقي صف جديد فيه رقم الطلب والاسم والتليفون والمنتجات والإجمالي.

لو فتحت الرابط في المتصفح، المفروض تشوف صفحة سوداء مكتوب فيها «تسجيل الطلبات شغال» وعدد الطلبات المسجلة. لو لسه بتشوف `Script function not found: doGet`، يبقى الكود الجديد مش متنشر — اعمل `Deploy` ← `Manage deployments` ← ✏️ ← `Version`: `New version` ← `Deploy`.

لو الصف مش ظاهر:
- اتأكد إن التاب اسمه `Orders` بالظبط.
- افتح Apps Script ← `Executions` (على الشمال). لو فيه تنفيذ فاشل، اضغط عليه واقرا الرسالة.
- اتأكد إن `Who has access` = **Anyone**.
- جرّب تفتح الرابط في تاب جديد. لو ظهر `Script function not found: doGet` يبقى النشر تمام (السكريبت مش فيه doGet، وده طبيعي).

## ملاحظات

- التسجيل بيحصل قبل فتح واتساب، حتى لو العميل قفل واتساب بعد كده.
- الطلب بيتسجل حتى لو العميل ما بعتش صورة التحويل. عمود «المقدم» بيوضح المبلغ المطلوب تحويله.
- لو غيّرت الكود في السكريبت، لازم تعمل نسخة جديدة: `Deploy` ← `Manage deployments` ← ✏️ `Edit` ← `Version`: `New version` ← `Deploy`. لو مش عملت كده التغيير مش هيشتغل.
- لو غيّرت الرابط، لازم تحدّثه في `app.js` كمان.

## Google Analytics (اختياري)

1. اعمل حساب على [analytics.google.com](https://analytics.google.com) واعمل Property للموقع.
2. انسخ **Measurement ID** (شكله `G-XXXXXXXXXX`).
3. في `app.js` حطه هنا:

```js
const ANALYTICS_ID = 'G-XXXXXXXXXX';
```

الأحداث اللي بتتسجل: `add_to_cart` (إضافة منتج أو باقة)، `begin_checkout` (فتح السلة)، `submit_order` (إرسال الطلب على واتساب).
