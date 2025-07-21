import { useState, useRef } from "react";
import { Link } from "react-router";
import axios from "axios";

import CheckBox from "@components/CheckBox.jsx";
import PasswordInput from "@components/PasswordInput.jsx";

import "./Authentication.css";

export function LogIn() {
    const handleSubmit = (formData) => {
        axios.post("authentication", {
            formData,
        });
    }

    return (<>
        <form id="login-form" action={handleSubmit}>
            <h3 className="title">مرحبًا بعودتك.</h3>
            <div className="input">
                <label htmlFor="username">اسم المستخدم<span className="superscript">*</span></label>
                <input required id="username" type="text" autoComplete="off"></input>
                <label htmlFor="PasswordInput">كلمة المرور<span className="superscript">*</span></label>
                <PasswordInput />    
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
    const handleSubmit = (formData) => {
        axios.post("authentication", {
            formData,
        });
    }

    return (
        <form id="signup-form" action={handleSubmit}>
            <h3 className="title">ابدأ الآن</h3>
            <div className="signup-sections">
                <div className="signup-section personal-info">
                    <h4 className="section-title">المعلومات الشخصية</h4>
                    <div className="input-group">
                        <label htmlFor="name">الاسم</label>
                        <input id="name" type="text" autoComplete="off" />
                    </div>
                    <div className="input-group">
                        <label htmlFor="username">اسم المستخدم<span className="superscript">*</span></label>
                        <input required id="username" type="text" autoComplete="off" />
                    </div>
                    <div className="input-group">
                        <label htmlFor="mail">البريد الإلكتروني</label>
                        <input id="mail" type="text" autoComplete="off" />
                    </div>
                    <div className="input-group">
                        <label htmlFor="phone">رقم الهاتف</label>
                        <input id="phone" type="text" autoComplete="off" />
                    </div>
                </div>
                <div className="signup-section password-info">
                    <h4 className="section-title">كلمة المرور</h4>
                    <div className="input-group">
                        <label htmlFor="PasswordInput">كلمة المرور<span className="superscript">*</span></label>
                        <PasswordInput />
                    </div>
                    <div className="input-group">
                        <label htmlFor="re-PasswordInput">تأكيد كلمة المرور<span className="superscript">*</span></label>
                        <PasswordInput id="re-PasswordInput" />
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
