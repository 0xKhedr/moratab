import { useState, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import axios from "axios";

import CheckBox from "@components/CheckBox.jsx";
import PasswordInput from "@components/PasswordInput.jsx";
import Cookies from 'js-cookie';

import "./Authentication.css";

async function handleLogIn(username, password, remember) {
    const res = await axios.post("/authentication", {
        username,
        password,
    });
    
    const { jwt } = res.data.data;
    if (!remember) delete jwt.options.expires;
    Cookies.set('jwt', jwt.token, jwt.options);
}

export function LogIn() {
    const usernameRef = useRef();
    const passwordRef = useRef();
    const rememberRef = useRef();

    const [error, setError] = useState();

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            handleLogIn(usernameRef.current.value, passwordRef.current.value, rememberRef.current.value === "on");
            useNavigate()(useLocation().state?.from?.pathname || "/", { replace: true });

        } catch (error) {
            if (error.status !== 401) console.error(error);

            setError(error.response.data.data);
        }
    }

    return (<form id="login-form" onSubmit={handleSubmit}>
        
        <h3 className="title">مرحبًا بعودتك.</h3>

        <div className="input">
            <label htmlFor="login-username">المستخدم<span className="superscript">*</span></label>
            <input required ref={usernameRef} className={error?.username ? "error" : ""} id="login-username" type="text" autoComplete="off" />
            { error?.username && <p className="error">يرجي إدخال إسم المستخدم الصحيح</p> }

            <label htmlFor="login-password">كلمة السر<span className="superscript">*</span></label>
            <PasswordInput ref={passwordRef} className={error?.password ? "error" : ""} id="login-password" />
            { error?.password && <p className="error">يرجي إدخال كلمة السر الصحيحة</p> }
        </div>

        <div className="option">
            <CheckBox ref={rememberRef} id="login-remember" />
            <label htmlFor="login-remember">تذكرني</label>

            <Link id="login-forgot">هل نسيت كلمة المرور؟</Link>
        </div>

        <button type="submit">تسجيل</button>
        
    </form>);
}

export function SignUp() {
    const usernameRef = useRef();
    const nameRef = useRef();
    const emailRef = useRef();
    const phoneRef = useRef();
    const passwordRef = useRef();
    const repasswordRef = useRef();
    const rememberRef = useRef();

    const [error, setError] = useState();
    
    const handleSubmit = async (e) => {
        e.preventDefault();

        const username = usernameRef.current.value;
        const password = passwordRef.current.value;

        try {
            await axios.post('/users', {
                username,
                password,
                name: nameRef.current.value,
                email: emailRef.current.value,
                phone: phoneRef.current.value,
            });
            
            handleLogIn(username, password, rememberRef.current.value === "on");
            useNavigate()(useLocation().state?.from?.pathname || "/", { replace: true });

        } catch (error) {
            if (err.status !== 401) console.error(error);

            setError(error.data.data);
        }
    }

    return (<form id="signup-form" onSubmit={handleSubmit}>

        <h3 className="title">مرحبًا بقدومك.</h3>

        <div className="input">
            <div className="input-group">
                <label htmlFor="signup-username">اسم المستخدم<span className="superscript">*</span></label>
                <input ref={usernameRef} required id="signup-username" type="text" autoComplete="off" />
            </div>

            <div className="input-group">
                <label htmlFor="signup-name">الاسم</label>
                <input ref={nameRef} id="signup-name" type="text" autoComplete="off" />
            </div>

            <div className="input-group">
                <label htmlFor="signup-mail">البريد الإلكتروني</label>
                <input ref={emailRef} id="signup-mail" type="text" autoComplete="off" />
            </div>

            <div className="input-group">
                <label htmlFor="signup-phone">رقم الهاتف</label>
                <input ref={phoneRef} id="signup-phone" type="text" autoComplete="off" />
            </div>

            <div className="input-group">
                <label htmlFor="signup-password">كلمة المرور<span className="superscript">*</span></label>
                <PasswordInput inputRef={passwordRef} id="signup-password" />
            </div>

            <div className="input-group">
                <label htmlFor="signup-repassword">تأكيد كلمة المرور<span className="superscript">*</span></label>
                <PasswordInput inputRef={repasswordRef} id="signup-repassword" />
            </div>
        </div>

        <CheckBox id="signup-remember" />
        <label htmlFor="signup-remember">تذكرني</label>

        <button type="submit">تسجيل</button>

    </form>);
}

export default function Authentication() {
    const [form, setForm] = useState("login");

    return (<div id="authentication-page">

        <section id="authentication">
            <div className="tab">
                <button className={form === "login" ? "active" : ""} id="login-button" onClick={() => { setForm("login"); }}>تسجيل دخول</button>
                <button className={form === "signup" ? "active" : ""} id="signup-button" onClick={() => { setForm("signup"); }}>إنشاء حساب</button>
            </div>

            {form === "login" ? <LogIn /> : <SignUp />}
        </section>

    </div>);
}
