const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();

// السماح لـ GitHub Pages وغيره بالاتصال بالسيرفر
app.use(cors({
    origin: "*", // هذا يعني السماح لأي موقع بالاتصال، وهو الأسهل لك حالياً
    methods: ["GET", "POST"]
}));

// رسالة بسيطة عشان تتأكد إن السيرفر شغال
app.get('/', (req, res) => {
    res.send('السيرفر شغال وجاهز لاستقبال الطلبات 🚀');
});

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*", // مهم جداً عشان تسمح للـ Socket.io بالاتصال
        methods: ["GET", "POST"]
    }
});

let orders = []; // هنا بنخزن الطلبات

io.on('connection', (socket) => {
    console.log('🟢 مستخدم متصل:', socket.id);

    // إرسال الطلبات القديمة للمستخدم الجديد (للأدمن)
    socket.emit('previous_orders', orders);

    // استقبال الطلبات والحجوزات الجديدة
    socket.on('send_order', (orderData) => {
        try {
            const fullOrder = { 
                ...orderData, 
                id: Date.now(),
                serverTime: new Date().toISOString() // نضيف وقت وصول الطلب للسيرفر
            };
            
            // إضافة الطلب في بداية القائمة (آخر طلب يظهر أولاً)
            orders.unshift(fullOrder);
            
            // مسح الطلبات القديمة جداً عشان السيرفر ميتمليش (بنحتفظ بـ 200 طلب)
            if(orders.length > 200) orders.pop();

            // إرسال الطلب فوراً لكل المتصلين (يعني الأدمن هيشوفه لحظياً)
            io.emit('new_order_to_admin', fullOrder);
            
            console.log('🔔 طلب جديد وصل:', fullOrder.type === 'booking' ? 'حجز' : 'طلب', fullOrder.id);
        } catch (error) {
            console.error('❌ خطأ في استقبال الطلب:', error);
        }
    });

    socket.on('disconnect', () => {
        console.log('🔴 مستخدم غادر:', socket.id);
    });
});

// Render بيحدد البورت لوحده، فبنستخدم process.env.PORT
const PORT = process.env.PORT || 3000; // لو Render ماحددش، هنستخدم 3000 افتراضياً
server.listen(PORT, () => {
    console.log(`=================================`);
    console.log(`🚀 السيرفر شغال على بورت: ${PORT}`);
    console.log(`=================================`);
});
