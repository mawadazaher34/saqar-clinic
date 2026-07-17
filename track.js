// إعدادات Firebase الخاصة بكِ
const firebaseConfig = {
    apiKey: "AIzaSyC_UUUWcbB6ZXLp_9pJf9nLIvR2FC2gMD8",
    authDomain: "saqar-7bf94.firebaseapp.com",
    projectId: "saqar-7bf94",
    storageBucket: "saqar-7bf94.firebasestorage.app",
    messagingSenderId: "62895752729",
    appId: "1:62895752729:web:357baf49fdd6a478b81c08",
    measurementId: "G-RTDNQWMNP3"
};

// تشغيل الفايربيز
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.firestore();

let unsubscribeLiveTurn = null;
let hasAlerted = false; 

// تجهيز صوت التنبيه الاحترافي
const notificationSound = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-500.wav");

document.addEventListener('DOMContentLoaded', () => {
    const searchBtn = document.getElementById('searchBtn');
    
    if (searchBtn) {
        searchBtn.addEventListener('click', async () => {
            const phone = document.getElementById('searchPhone').value.trim();
            
            if (!phone) {
                alert("يرجى إدخال رقم الهاتف أولاً");
                return;
            }

            const now = new Date();
            const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

            try {
                const snapshot = await db.collection('appointments')
                    .where('phone', '==', phone)
                    .where('date', '==', todayStr)
                    .where('status', '==', 'منتظر')
                    .get();

                if (snapshot.empty) {
                    alert("لم يتم العثور على أي حجز نشط ومؤكد بهذا الرقم لتاريخ اليوم.");
                    document.getElementById("liveTurnSection").style.display = "none";
                    if (unsubscribeLiveTurn) unsubscribeLiveTurn();
                    return;
                }

                const patientData = snapshot.docs[0].data();
                const myQueueNumber = parseInt(patientData.queueNumber);

                document.getElementById("liveTurnSection").style.display = "block";
                
                if (unsubscribeLiveTurn) unsubscribeLiveTurn();
                hasAlerted = false;

                // فتح الاستماع اللحظي
                unsubscribeLiveTurn = db.collection("appointments")
                .where("date", "==", todayStr)
                .onSnapshot((querySnapshot) => {
                    let remainingPatientsAhead = 0; 
                    let currentActiveNumber = 0;   

                    querySnapshot.forEach((doc) => {
                        const app = doc.data();
                        const patientQueue = parseInt(app.queueNumber);

                        if (app.status === "منتظر" && patientQueue < myQueueNumber) {
                            remainingPatientsAhead++;
                        }
                        if (app.status === "دخول" && patientQueue > currentActiveNumber) {
                            currentActiveNumber = patientQueue;
                        }
                    });

                    // طباعة العدد في الـ Console للتأكد من القراءة
                    console.log("المرضى المتبقين أمامك حالياً:", remainingPatientsAhead);

                    // التنبيه الذكي بالصوت والرسالة معاً
                    if (remainingPatientsAhead <= 2 && remainingPatientsAhead > 0 && !hasAlerted) {
                        // تشغيل الصوت
                        notificationSound.play().catch(e => console.log("المتصفح حجب الصوت حتى يتفاعل المستخدم مع الصفحة أولاً:", e));
                        
                        alert("🚨 دورك اقترب! متبقي أمامك " + remainingPatientsAhead + " من المرضى.");
                        hasAlerted = true; 
                    }

                    document.getElementById("waitingCount").textContent = remainingPatientsAhead;
                    document.getElementById("currentDoctorTurn").textContent = currentActiveNumber === 0 ? "لم يبدأ" : currentActiveNumber;
                    document.getElementById("myNumberDisplay").textContent = myQueueNumber;
                });

            } catch (error) {
                console.error("خطأ أثناء الاستعلام: ", error);
                alert("حدث خطأ، يرجى المحاولة مرة أخرى.");
            }
        });
    }
});