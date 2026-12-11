# تسجيل الطلبات في Google Sheet

الموقع يبعت بيانات كل طلب لرابط Google Apps Script. لو الرابط فاضي، الميزة مقفولة ومفيش أي إرسال.

الخطوات كلها بتاخد حوالي 10 دقايق. اعملها بالترتيب.

## 1) اعمل الشيت

1. افتح [sheets.new](https://sheets.new) واعمل ملف جديد.
2. غيّر اسم الملف لـ `Mazak Orders` (اسم الملف مش مهم، بس يسهّل عليك).
3. سمّي التاب اللي تحت `Orders` (بالظبط كده، بحروف إنجليزي).

مش محتاج تكتب العناوين بنفسك. السكريبت بيكتبها أول مرة لوحده.

لو التاب فيه صفوف قديمة أو عناوين قديمة (مثلاً عمودين وقت)، امسح كل الصفوف من التاب — بما فيها صف العناوين. أول طلب جديد هيكتب العناوين الصح.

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
      'رقم الأوردر', 'الاسم', 'التليفون', 'المحافظة', 'العنوان',
      'المنتجات', 'إجمالي المنتجات', 'الخصم', 'الكوبون', 'التوصيل', 'الإجمالي',
      'المقدم', 'طريقة الدفع', 'وقت التوصيل', 'هدية', 'ملاحظات', 'صفحة الطلب', 'وقت التسجيل'
    ]);
  }

  function fail(reason) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: reason }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var data = {};
  try {
    if (!e || !e.postData || !e.postData.contents) return fail('no body');
    if (e.postData.contents.length > 20000) return fail('too large');
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return fail('bad json');
  }

  if (!data) return fail('bad data');

  var name = String(data.name || '').trim().slice(0, 80);
  var phone = String(data.phone || '').replace(/\D/g, '');
  var address = String(data.address || '').trim().slice(0, 300);

  if (name.length < 3) return fail('bad name');
  if (!/^[0-9]{11}$/.test(phone)) return fail('bad phone');
  if (address.length < 5) return fail('bad address');
  if (!Array.isArray(data.items) || data.items.length === 0 || data.items.length > 30) return fail('bad items');

  var items = data.items.map(function (item) {
    var itemName = String((item && item.name) || '').slice(0, 60);
    var qty = parseInt(item && item.qty, 10) || 1;
    return itemName + ' x' + qty;
  }).join(' | ');

  sheet.appendRow([
    String(data.orderId || '').slice(0, 40),
    name,
    "'" + phone,
    String(data.governorate || '').slice(0, 60),
    address,
    items,
    Number(data.subtotal) || 0,
    Number(data.discount) || 0,
    String(data.coupon || '').slice(0, 30),
    Number(data.delivery) || 0,
    Number(data.total) || 0,
    Number(data.deposit) || 0,
    String(data.paymentMethod || '').slice(0, 60),
    String(data.deliveryTime || '').slice(0, 60),
    String(data.gift || '').slice(0, 200),
    String(data.notes || '').slice(0, 500),
    String(data.page || '').slice(0, 300),
    new Date()
  ]);

  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}

// رقم أول طلب. كل طلب بعده بيزيد واحد.
var ORDER_START_NUMBER = 1001;

function nextOrderNumber() {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var props = PropertiesService.getScriptProperties();
    var last = parseInt(props.getProperty('ORDER_COUNTER') || String(ORDER_START_NUMBER - 1), 10);
    var next = last + 1;
    props.setProperty('ORDER_COUNTER', String(next));
    return ContentService.createTextOutput(JSON.stringify({ ok: true, orderNumber: next }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'busy' }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'next') return nextOrderNumber();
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

## 6) أرقام الطلبات

الأرقام متسلسلة وتبدأ بكلمة Mazak: أول طلب `Mazak-1001`، اللي بعده `Mazak-1002`، وهكذا.

- العدّاد محفوظ جوه Apps Script (مش في الشيت)، فلو نقلت الشيت أو غيرت اسمه الرقم بيكمل زي ما هو.
- عشان تغير رقم البداية: غيّر `ORDER_START_NUMBER` في السكريبت، وامسح العدّاد القديم: من Apps Script، `Project Settings` ← `Script properties` ← امسح `ORDER_COUNTER` ← `Save`. بعدها اعمل `New version`.
- الموقع بياخد الرقم أول ما العميل يعلّم على مربع تأكيد المقدم. لو العميل قفل الصفحة من غير ما يبعت، الرقم بيتحرق ومش بيرجع. يعني ممكن تلاقي فجوات في الترقيم (1001، 1002، 1004). ده طبيعي ومش مشكلة.
- لو الشبكة أو مانع الإعلانات منع الطلب، الموقع بيستخدم رقم من التاريخ والوقت زي `Mazak-20261211-141033` بدلًا من المتسلسل، والطلب بيتسجل عادي.
- عشان تجرب الرقم: افتح الرابط ده في المتصفح:

```
https://script.google.com/macros/s/AKfy.../exec?action=next
```

لازم يرجّع حاجة زي `{"ok":true,"orderNumber":1001}`. كل مرة تفتحه الرقم بيزيد واحد، وكل فتحة بتحرق رقم.

## ملاحظات

- التسجيل بيحصل قبل فتح واتساب، حتى لو العميل قفل واتساب بعد كده.
- الطلب بيتسجل حتى لو العميل ما بعتش صورة التحويل. عمود «المقدم» بيوضح المبلغ المطلوب تحويله.
- لو غيّرت الكود في السكريبت، لازم تعمل نسخة جديدة: `Deploy` ← `Manage deployments` ← ✏️ `Edit` ← `Version`: `New version` ← `Deploy`. لو مش عملت كده التغيير مش هيشتغل.
- لو غيّرت الرابط، لازم تحدّثه في `app.js` كمان.

## الأمان — اقرا ده

- **الرابط مكشوف** لأي حد يفتح الموقع، لأن `app.js` ملف عام. مفيش طريقة تخبيه في موقع ثابت.
- اللي حد يقدر يعمله: يبعت صفوف وهمية للشيت. اللي **مش** يقدر يعمله: يقرا الشيت، يعدّل صفوف، أو يمسح حاجة.
- الحماية: الشيت يفضل خاص (مش مشترك)، والسكريبت بيرفض التليفون والاسم والعنوان الغلط.
- مفيش حد أقصى لعدد الطلبات، فمفيش طلب حقيقي هيتوه في يوم مزدحم.
- لو الرابط بدأ ياخد سبام: اعمل نشر جديد للسكريبت، والرابط القديم يتقفل من `Manage deployments`.
- **متعملش** مشاركة الشيت برابط عام، ومتخليش `Web app` بصلاحية الوصول لأكتر من `Anyone` (وهي أقل صلاحية ممكنة).

## Google Analytics (اختياري)

1. اعمل حساب على [analytics.google.com](https://analytics.google.com) واعمل Property للموقع.
2. انسخ **Measurement ID** (شكله `G-XXXXXXXXXX`).
3. في `app.js` حطه هنا:

```js
const ANALYTICS_ID = 'G-XXXXXXXXXX';
```

الأحداث اللي بتتسجل: `add_to_cart` (إضافة منتج أو باقة)، `begin_checkout` (فتح السلة)، `submit_order` (إرسال الطلب على واتساب).

عشان `submit_order` يتحسب كتحويل: `Admin` ← `Key events` ← `New key event` ← اكتب `submit_order` ← `Save`.
