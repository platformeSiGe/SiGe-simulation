const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = 3000;
const SECRET_KEY = "sige_secret_key_2026_thesis_startup";

app.use(cors());
app.use(bodyParser.json());

// توجيه السيرفر لملفات public والملفات الرئيسية
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname)));

// قائمة المستخدمين مع الحساب الرسمي المعتمد
const users = [
    {
        id: 1,
        fullname: "Chercheur R&D",
        email: "startup.physique2026@gmail.com",
        password: bcrypt.hashSync("platform2026", 10),
        accountType: "Laboratoire"
    }
];

// ثوابت السيليكون والجرمانيوم المعتمدة في المذكرة
const PhysData = {
    Si: { 
        c11: 165.7, c12: 63.9, c44: 79.6, 
        k: 0.021, d: 4.2, 
        rho: 2329, B: 97.8, G: 79.6, E: 165.7, 
        VL: 9000, VT: 5400, VR: 4900 
    },
    Ge: { 
        c11: 128.5, c12: 48.3, c44: 67.1, 
        k: 0.026, d: 4.6, 
        rho: 5323, B: 75.8, G: 67.1, E: 128.5, 
        VL: 5400, VT: 3000, VR: 2800 
    }
};

// إنشاء حساب جديد
app.post('/api/register', async (req, res) => {
    try {
        const { fullname, email, password, accountType } = req.body;
        const existingUser = users.find(u => u.email === email);
        if (existingUser) {
            return res.status(400).json({ message: "هذا البريد الإلكتروني مسجل بالفعل!" });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = { id: Date.now(), fullname, email, password: hashedPassword, accountType };
        users.push(newUser);
        res.status(201).json({ message: "تم إنشاء الحساب بنجاح!" });
    } catch (e) {
        res.status(500).json({ message: "خطأ في السيرفر" });
    }
});

// تسجيل الدخول
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = users.find(u => u.email === email);
        if (!user) {
            return res.status(400).json({ message: "البريد الإلكتروني أو كلمة المرور غير صحيحة!" });
        }
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(400).json({ message: "البريد الإلكتروني أو كلمة المرور غير صحيحة!" });
        }
        const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY, { expiresIn: '24h' });
        res.json({ message: "تم تسجيل الدخول بنجاح", token, fullname: user.fullname });
    } catch (e) {
        res.status(500).json({ message: "خطأ في السيرفر" });
    }
});

// محرك حسابات المتغيرات للبلاتفورم
app.post('/api/calculate', (req, res) => {
    const { varKey, x, P, T, unitRho, unitOthers } = req.body;
    const si = PhysData.Si[varKey];
    const ge = PhysData.Ge[varKey];

    const k_eff = (1 - x) * PhysData.Si.k + x * PhysData.Ge.k;
    const d_eff = (1 - x) * PhysData.Si.d + x * PhysData.Ge.d;
    const Y_ref = (1 - x) * si + x * ge;

    // المعادلة النموذجية لحساب التأثير المشترك
    let val = Y_ref + (d_eff * P) - (k_eff * (T - 300));

    // معالجة الوحدات
    if (varKey === 'rho' && unitRho === 'g/cm3') {
        val /= 1000;
    }
    if (unitOthers === 'Pa_cms') {
        if (['c11', 'c12', 'c44', 'B', 'G', 'E'].includes(varKey)) val *= 1e9;
        if (['VL', 'VT', 'VR'].includes(varKey)) val *= 100;
    }

    res.json({ result: parseFloat(val.toFixed(3)) });
});

// تشغيل السيرفر بشكل نظيف وصحيح
app.listen(PORT, () => {
    console.log(`Le serveur tourne sur: http://localhost:${PORT}`);
});
