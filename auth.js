// تسجيل حساب جديد
const registerForm = document.getElementById('registerForm');
if (registerForm) {
    registerForm.onsubmit = async (e) => {
        e.preventDefault();
        const fullname = document.getElementById('fullname').value;
        const email = document.getElementById('email').value;
        const accountType = document.getElementById('accountType').value;
        const password = document.getElementById('password').value;

        try {
            const res = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullname, email, accountType, password })
            });

            const data = await res.json();
            alert(data.message);
            if (res.ok) window.location.href = 'login.html';
        } catch (err) {
            alert("خطأ في الاتصال بالسيرفر!");
        }
    };
}

// تسجيل الدخول
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.onsubmit = async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();
            if (res.ok) {
                alert(`مرحباً بك ${data.fullname}`);
                window.location.href = 'index.html';
            } else {
                alert(data.message);
            }
        } catch (err) {
            alert("خطأ في الاتصال بالسيرفر!");
        }
    };
}