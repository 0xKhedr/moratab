import { useState, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import axios from "axios";

import CheckBox from "@components/CheckBox.jsx";
import PasswordInput from "@components/PasswordInput.jsx";
import Cookies from 'js-cookie';

import "./Authentication.css";

export function LogIn() {
    const navigate = useNavigate();
    const location = useLocation();
    const usernameRef = useRef();
    const passwordRef = useRef();
    const handleSubmit = async (e) => {
        e.preventDefault();
        const username = usernameRef.current.value;
        const password = passwordRef.current.value;
        
        try {
            const res = await axios.post("/authentication", {
                username,
                password,
            });
            
            // 100% reliable: set JWT from response body if present
            if (res.data && res.data.token) {
                Cookies.set('jwt', res.data.token, { sameSite: 'strict' });
            } else {
                // Fallback: Try to extract JWT from Set-Cookie header if present
                const setCookie = res.headers && (res.headers['set-cookie'] || res.headers['Set-Cookie']);
                if (setCookie) {
                    const jwtMatch = Array.isArray(setCookie)
                        ? setCookie.map(str => str.match(/jwt=([^;]+)/)).find(Boolean)
                        : setCookie.match(/jwt=([^;]+)/);
                    if (jwtMatch && jwtMatch[1]) {
                        Cookies.set('jwt', jwtMatch[1], { sameSite: 'strict' });
                    }
                }
            }
            const from = location.state?.from?.pathname || "/";
            navigate(from, { replace: true });
        } catch (error) {
            console.error('Login error:', error);
            alert('فشل تسجيل الدخول. يرجى التحقق من اسم المستخدم وكلمة المرور.');
        }
    }

    return (<>
        <form id="login-form" onSubmit={handleSubmit}>
            <h3 className="title">مرحبًا بعودتك.</h3>
            <div className="input">
                <label htmlFor="username">اسم المستخدم<span className="superscript">*</span></label>
                <input required id="username" type="text" autoComplete="off" ref={usernameRef} />
                <label htmlFor="PasswordInput">كلمة المرور<span className="superscript">*</span></label>
                <PasswordInput inputRef={passwordRef} />    
            </div>
            <div className="option">
                <CheckBox />
                <label htmlFor="CheckBox">تذكرني</label>
                <Link id="forgot">هل نسيت كلمة المرور؟</Link>
            </div>
            <button type="submit">تسجيل الدخول</button>
        </form>
    </>);
}

export function SignUp() {
    const nameRef = useRef();
    const usernameRef = useRef();
    const mailRef = useRef();
    const phoneRef = useRef();
    const passwordRef = useRef();
    const rePasswordRef = useRef();
    const navigate = useNavigate();
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (passwordRef.current.value !== rePasswordRef.current.value) {
            alert('Passwords do not match');
            return;
        }
        
        try {
            await axios.post('/api/users', {
                name: nameRef.current.value,
                username: usernameRef.current.value,
                mail: mailRef.current.value,
                phone: phoneRef.current.value,
                password: passwordRef.current.value,
            });
            alert('Signup successful! Please log in.');
            navigate('/auth');
        } catch (err) {
            console.error('Signup error:', err);
            alert(err.response?.data?.message || 'Signup failed');
        }
    }

    return (
        <form id="signup-form" onSubmit={handleSubmit}>
            <h3 className="title">ابدأ الآن</h3>
            <div className="signup-sections">
                <div className="signup-section personal-info">
                    <h4 className="section-title">المعلومات الشخصية</h4>
                    <div className="input-group">
                        <label htmlFor="name">الاسم</label>
                        <input id="name" type="text" autoComplete="off" ref={nameRef} />
                    </div>
                    <div className="input-group">
                        <label htmlFor="username">اسم المستخدم<span className="superscript">*</span></label>
                        <input required id="username" type="text" autoComplete="off" ref={usernameRef} />
                    </div>
                    <div className="input-group">
                        <label htmlFor="mail">البريد الإلكتروني</label>
                        <input id="mail" type="text" autoComplete="off" ref={mailRef} />
                    </div>
                    <div className="input-group">
                        <label htmlFor="phone">رقم الهاتف</label>
                        <input id="phone" type="text" autoComplete="off" ref={phoneRef} />
                    </div>
                </div>
                <div className="signup-section password-info">
                    <h4 className="section-title">كلمة المرور</h4>
                    <div className="input-group">
                        <label htmlFor="PasswordInput">كلمة المرور<span className="superscript">*</span></label>
                        <PasswordInput inputRef={passwordRef} />
                    </div>
                    <div className="input-group">
                        <label htmlFor="re-PasswordInput">تأكيد كلمة المرور<span className="superscript">*</span></label>
                        <PasswordInput id="re-PasswordInput" inputRef={rePasswordRef} />
                    </div>
                </div>
            </div>
            <div className="signup-options">
                <div className="checkbox-group">
                    <CheckBox />
                    <label htmlFor="CheckBox">تذكرني</label>
                </div>
            </div>
            <div id="submit">
                <button type="submit">تسجيل</button>
            </div>
        </form>
    );
}

export default function Authentication() {
    const [form, setForm] = useState("login");
    return (<div id="authentication-page">
        <section id="authentication">
            <div className="tab">
                <button className={form === "login" ? "active" : "inactive"} id="login-button" onClick={() => { setForm("login"); }}>تسجيل الدخول</button>
                <button className={form === "signup" ? "active" : "inactive"} id="signup-button" onClick={() => { setForm("signup"); }}>تسجيل جديد</button>
            </div>
            {form === "login" ? <LogIn /> : <SignUp />}
        </section>
    </div>);
}
