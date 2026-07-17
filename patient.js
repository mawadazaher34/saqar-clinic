const firebaseConfig = {
  apiKey: "AIzaSyC_UUUWcbB6ZXLp_9pJf9nLIvR2FC2gMD8",
  authDomain: "saqar-7bf94.firebaseapp.com",
  projectId: "saqar-7bf94",
  storageBucket: "saqar-7bf94.firebasestorage.app",
  messagingSenderId: "62895752729",
  appId: "1:62895752729:web:357baf49fdd6a478b81c08",
  measurementId: "G-RTDNQWMNP3"
};

// تشغيل فايربيز
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.firestore();

// 2. منع اختيار تاريخ سابق من الواجهة فور تحميل الصفحة
const dateInput = document.getElementById('bookingDate');
const today = new Date().toISOString().split('T')[0];
dateInput.min = today;

// 3. كود الحجز عند الضغط على زر الإرسال
document.getElementById('bookingForm').addEventListener('submit', async (e) => {
    e.preventDefault(); // منع الصفحة من إعادة التحميل

    const name = document.getElementById('patientName').value;
    const phone = document.getElementById('patientPhone').value;
    const selectedDate = document.getElementById('bookingDate').value;
    const resultMessage = document.getElementById('resultMessage');

    try {
        // الاستعلام عن الحجوزات النشطة (المنتظرة) في نفس التاريخ المختار للتأكد من الحد الأقصى
        const activeSnapshot = await db.collection('appointments')
            .where('date', '==', selectedDate)
            .where('status', '==', 'منتظر')
            .get();

        // شرط الحد الأقصى: لو العدد الحالي للمنتظرين 20 يرفض الحجز
        if (activeSnapshot.size >= 20) {
            resultMessage.style.display = 'block';
            resultMessage.style.backgroundColor = '#f8d7da';
            resultMessage.style.color = '#721c24';
            resultMessage.innerText = 'عفواً، الحجوزات مكتملة في هذا التاريخ (الحد الأقصى 20 مريض).';
            return;
        }

        // --- التعديل الاحترافي لحساب رقم الدور ---
        // بنجيب كل الحجوزات في اليوم ده (بدون شرط الحالة) عشان نشوف أعلى رقم وصلنا له كام
        const allSnapshot = await db.collection('appointments')
            .where('date', '==', selectedDate)
            .get();

        let queueNumber = 1; // الافتراضي لو ده أول حجز في اليوم المختار

        if (!allSnapshot.empty) {
            let maxNumber = 0;
            allSnapshot.forEach((doc) => {
                const currentQueue = parseInt(doc.data().queueNumber) || 0;
                if (currentQueue > maxNumber) {
                    maxNumber = currentQueue;
                }
            });
            queueNumber = maxNumber + 1; // رقم الدور الجديد هو أعلى رقم تم تسجيله + 1
        }
        // ----------------------------------------

        // حفظ البيانات في قاعدة البيانات المشتركة بالرقم الجديد الصحيح
        await db.collection('appointments').add({
            name: name,
            phone: phone,
            date: selectedDate,
            queueNumber: queueNumber,
            status: 'منتظر', 
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        // إظهار رقم الدور للمريض
        resultMessage.style.display = 'block';
        resultMessage.style.backgroundColor = '#d4edda';
        resultMessage.style.color = '#155724';
        resultMessage.innerHTML = `تم الحجز بنجاح! <br> رقم دورك هو: <strong style="font-size: 24px;">${queueNumber}</strong>`;
        
        // إعادة تهيئة النموذج
        document.getElementById('bookingForm').reset();
        dateInput.min = today;

    } catch (error) {
        console.error("خطأ في الحجز: ", error);
        alert("حدث خطأ أثناء الحجز، يرجى المحاولة مرة أخرى.");
    }
});

// 4. كود إلغاء الحجز برقم الهاتف
document.getElementById('cancelBtn').addEventListener('click', async () => {
    const phone = document.getElementById('cancelPhone').value;
    if (!phone) {
        alert("يرجى إدخال رقم الهاتف للإلغاء");
        return;
    }

    try {
        // البحث عن الحجز النشط بهذا الرقم
        const snapshot = await db.collection('appointments')
            .where('phone', '==', phone)
            .where('status', '==', 'منتظر')
            .get();

        if (snapshot.empty) {
            alert("لم يتم العثور على حجز نشط بهذا الرقم اليوم.");
            return;
        }

        // تغيير حالة أول حجز يجده إلى "ملغي"
        const docId = snapshot.docs[0].id;
        await db.collection('appointments').doc(docId).update({
            status: 'ملغي'
        });

        alert("تم إلغاء حجزك بنجاح.");
        document.getElementById('cancelPhone').value = '';
    } catch (error) {
        console.error("خطأ في الإلغاء: ", error);
    }
});