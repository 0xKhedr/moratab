//- React Ecosystem
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';

//- TanStack
import { useMutation } from '@tanstack/react-query';

//- Icons
import { LogIn, UserPlus, Eye, EyeOff, Lock, User } from 'lucide-react';

//- Globals
import { server } from '@lib/index.js';
import Cookies from 'js-cookie';

//- Assets & Styles
import './Auth.css';

export default function Auth() {
    const [isLogin, setIsLogin] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate();

    // Redirect to dashboard if already logged in
    useEffect(() => {
        const token = Cookies.get('jwt');
        if (token) {
            navigate('/dashboard');
        }
    }, [navigate]);

    const [loginForm, setLoginForm] = useState({
        username: '',
        password: '',
    });

    const [signupForm, setSignupForm] = useState({
        username: '',
        password: '',
    });

    const loginMutation = useMutation({
        mutationFn: async (credentials) => {
            const response = await server.post('/users/login', credentials);
            return response.data;
        },
        onSuccess: (data) => {
            if (data.data?.token) {
                Cookies.set('jwt', data.data.token, { expires: 7 });
                navigate('/dashboard');
            }
        },
        onError: (error) => {
            alert(error.response?.data?.message || 'فشل تسجيل الدخول');
        },
    });

    const signupMutation = useMutation({
        mutationFn: async (userData) => {
            const response = await server.post('/users/signup', userData);
            return response.data;
        },
        onSuccess: (data) => {
            if (data.data?.token) {
                Cookies.set('jwt', data.data.token, { expires: 7 });
                navigate('/dashboard');
            }
        },
        onError: (error) => {
            alert(error.response?.data?.message || 'فشل إنشاء الحساب');
        },
    });

    const handleLoginSubmit = (e) => {
        e.preventDefault();
        loginMutation.mutate(loginForm);
    };

    const handleSignupSubmit = (e) => {
        e.preventDefault();
        signupMutation.mutate(signupForm);
    };

    const toggleAuthMode = () => {
        setIsLogin(!isLogin);
        setShowPassword(false);
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <div className="auth-header">
                    <div className="auth-icon">
                        {isLogin ? <LogIn size={32} /> : <UserPlus size={32} />}
                    </div>
                    <h1 className="auth-title">
                        {isLogin ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}
                    </h1>
                    <p className="auth-subtitle">
                        {isLogin 
                            ? 'مرحباً بك مرة أخرى! الرجاء إدخال بيانات الدخول' 
                            : 'انضم إلينا وابدأ في إدارة عقاراتك بسهولة'}
                    </p>
                </div>

                {isLogin ? (
                    <form className="auth-form" onSubmit={handleLoginSubmit}>
                        <div className="form-group">
                            <label htmlFor="username" className="form-label">
                                <User size={18} />
                                اسم المستخدم
                            </label>
                            <input
                                id="username"
                                type="text"
                                className="form-input"
                                placeholder="اسم المستخدم"
                                value={loginForm.username}
                                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                                required
                                minLength={3}
                                maxLength={30}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="password" className="form-label">
                                <Lock size={18} />
                                كلمة المرور
                            </label>
                            <div className="password-input-wrapper">
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    className="form-input"
                                    placeholder="كلمة المرور"
                                    value={loginForm.password}
                                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                                    required
                                    minLength={6}
                                />
                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <button 
                            type="submit" 
                            className="auth-submit-btn"
                            disabled={loginMutation.isPending}
                        >
                            {loginMutation.isPending ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
                        </button>
                    </form>
                ) : (
                    <form className="auth-form" onSubmit={handleSignupSubmit}>
                        <div className="form-group">
                            <label htmlFor="signup-username" className="form-label">
                                <User size={18} />
                                اسم المستخدم
                            </label>
                            <input
                                id="signup-username"
                                type="text"
                                className="form-input"
                                placeholder="اسم المستخدم"
                                value={signupForm.username}
                                onChange={(e) => setSignupForm({ ...signupForm, username: e.target.value })}
                                required
                                minLength={3}
                                maxLength={30}
                                pattern="(?:[a-zA-Z0-9]|[_.](?=[a-zA-Z0-9]|$)){3,30}"
                                title="3-30 حرف (حروف وأرقام و . _ فقط)"
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="signup-password" className="form-label">
                                <Lock size={18} />
                                كلمة المرور
                            </label>
                            <div className="password-input-wrapper">
                                <input
                                    id="signup-password"
                                    type={showPassword ? 'text' : 'password'}
                                    className="form-input"
                                    placeholder="كلمة المرور (6 أحرف على الأقل)"
                                    value={signupForm.password}
                                    onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                                    required
                                    minLength={6}
                                />
                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <button 
                            type="submit" 
                            className="auth-submit-btn"
                            disabled={signupMutation.isPending}
                        >
                            {signupMutation.isPending ? 'جاري إنشاء الحساب...' : 'إنشاء حساب'}
                        </button>
                    </form>
                )}

                <div className="auth-footer">
                    <p className="auth-toggle-text">
                        {isLogin ? 'ليس لديك حساب؟' : 'لديك حساب بالفعل؟'}
                        <button 
                            type="button"
                            className="auth-toggle-btn"
                            onClick={toggleAuthMode}
                        >
                            {isLogin ? 'إنشاء حساب جديد' : 'تسجيل الدخول'}
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
}
