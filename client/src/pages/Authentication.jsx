import { useState, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import axios from "axios";
import Cookies from 'js-cookie';

import Check from "@/components/Check.jsx";
import Secret from "@/components/Secret.jsx";

import "./Authentication.css";

export default function Authentication() {
    const [form, setForm] = useState("login");

    const handleLoginButtonClick = () => {
        setForm("login");
    };

    const handleSignupButtonClick = () => {
        setForm("signup");
    }

    return (<div id="authentication-page">
        <section id="authentication">
            <div id="authentication-menu">
                <button className={form === "login" ? "active" : ""} id="login-button" onClick={handleLoginButtonClick}>تسجيل دخول</button>
                <button className={form === "signup" ? "active" : ""} id="signup-button" onClick={handleSignupButtonClick}>إنشاء حساب</button>
            </div>

            {form === "login" ? <LogIn /> : <SignUp />}
        </section>
    </div>);
}

async function handleLogin(username, password, remember) {
    const res = await axios.post("/authentication", {
        username,
        password,
    });
    
    const { jwt } = res.data.data;
    if (!remember) delete jwt.options.expires;
    Cookies.set('jwt', jwt.token, jwt.options);
}

export function LogIn() {
    const [error, setError] = useState();

    const usernameRef = useRef();
    const passwordRef = useRef();
    const rememberRef = useRef();

    const navigate = useNavigate();
    const location = useLocation();

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            await handleLogin(usernameRef.current.value, passwordRef.current.value, rememberRef.current.value === "on");
            navigate(location.state?.from?.pathname ?? "/", { replace: true });

        } catch (error) {
            if (error.status === 401) setError(error.response.data.data);
            else console.error(error);
        }
    }

    return (<form className="latin-input" id="login-form" onSubmit={handleSubmit}>
        <h3 className="form-title">مرحبًا بعودتك.</h3>

        <div className="input-group">
            <label htmlFor="login-username" className="required-asterisk">المستخدم</label>
            <input required ref={usernameRef} id="login-username" type="text" autoComplete="off" />
            { error?.username && <p className="error">يرجي إدخال إسم المستخدم الصحيح</p> }

            <label htmlFor="login-password" className="required-asterisk">كلمة السر</label>
            <Secret required ref={passwordRef} id="login-password" />
            { error?.password && <p className="error">يرجي إدخال كلمة السر الصحيحة</p> }
        </div>

        <div className="option-group">
            <Check ref={rememberRef} id="login-remember" />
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
    
    const handleUsernameBlur = () => {
        if (usernameRef.current.value) nameRef.current.placeholder = usernameRef.current.value;
    }

    const handleRepasswordBlur = () => {
        if (repasswordRef.current.value !== passwordRef.current.value) setError({ repassword: "Passwords do not match" });
        else setError({ ...error, repassword: undefined });
    }
    
    const handleSubmit = async (e) => {
        e.preventDefault();

        const username = usernameRef.current.value;
        const password = passwordRef.current.value;

        try {
            await axios.post('/users', {
                username,
                password,
                name: nameRef.current.value ?? nameRef.current.placeholder,
                email: emailRef.current.value,
                phone: phoneRef.current.value,
            });
            
            await handleLogin(username, password, rememberRef.current.value === "on");
            navigate(location.state?.from?.pathname ?? "/", { replace: true });

        } catch (error) {
            if (err.status === 401) setError(error.response.data.data);
            else console.error(error);
        }
    }

    return (<form className="latin-input" id="signup-form" onSubmit={handleSubmit}>
        <h3 className="form-title">مرحبًا بقدومك.</h3>

        <div className="input-group">
            <div className="input-container col-span-6">
                <label htmlFor="signup-username" className="required-asterisk">إسم المستخدم</label>
                <input required ref={usernameRef} id="signup-username" type="text" autoComplete="off" onBlur={handleUsernameBlur} />
                { error?.username && <p className="error">إسم مستخدم خاطئ</p> }
            </div>

            <div className="input-container col-span-6">
                <label htmlFor="signup-name">إسم الظهور</label>
                <input ref={nameRef} id="signup-name" type="text" autoComplete="off" />
                { error?.name && <p className="error">إسم ظهور خاطئ</p> }
            </div>

            <div className="input-container col-span-7">
                <label htmlFor="signup-email" className="required-asterisk">البريد الإلكتروني</label>
                <input required ref={emailRef} id="signup-email" type="text" autoComplete="off" />
                { error?.email && <p className="error">بريد إلكتروني خاطئ</p> }
            </div>

            <div className="input-container col-span-5">
                <label htmlFor="signup-phone">رقم الهاتف</label>
                <input ref={phoneRef} id="signup-phone" type="text" autoComplete="off" />
                { error?.phone && <p className="error">رقم هاتف خاطئ</p> }
            </div>

            <div className="input-container col-span-6">
                <label htmlFor="signup-password" className="required-asterisk">كلمة السر</label>
                <Secret required ref={passwordRef} id="signup-password" />
                { error?.password && <p className="error">كلمة سر خاطئة</p> }
            </div>

            <div className="input-container col-span-6">
                <label htmlFor="signup-repassword" className="required-asterisk">تأكيد كلمة السر</label>
                <Secret required ref={repasswordRef} id="signup-repassword" onBlur={handleRepasswordBlur} />
                { error?.repassword && <p className="error">كلمة سر غير مطابقة</p> }
            </div>
        </div>

        <div className="option-group">
            <Check id="signup-remember" />
            <label htmlFor="signup-remember">تذكرني</label>
        </div>
        
        <button type="submit">تسجيل</button>
    </form>);
}
