import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    updateProfile,
    GoogleAuthProvider,
    signInWithPopup
} from 'firebase/auth';
import { auth, db } from '../firebase';
import { Mail, Lock, ArrowLeft, User as UserIcon, Loader2 } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { ADMIN_EMAILS, ADMIN_PASSWORDS, SYSTEM_PROXY_PASSWORD } from '../config/admin';

const Login = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const signInWithProxy = async () => {
        try {
            await signInWithEmailAndPassword(auth, 'admin@system.local', SYSTEM_PROXY_PASSWORD);
        } catch (proxyErr) {
            if (proxyErr.code === 'auth/user-not-found' || proxyErr.code === 'auth/invalid-credential' || proxyErr.code === 'auth/invalid-login-credentials') {
                try {
                    await createUserWithEmailAndPassword(auth, 'admin@system.local', SYSTEM_PROXY_PASSWORD);
                } catch (createErr) {
                    if (createErr.code === 'auth/email-already-in-use') {
                        await signInWithEmailAndPassword(auth, 'admin@system.local', SYSTEM_PROXY_PASSWORD);
                    } else {
                        throw createErr;
                    }
                }
            } else {
                throw proxyErr;
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        const trimmedEmail = email.trim();
        const trimmedPass = password.trim();

        try {
            if (isLogin) {
                // 1. Check against Firestore admin credentials (from content/portfolioData)
                let matchedCustomAdmin = false;
                try {
                    const docRef = doc(db, 'content', 'portfolioData');
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        const adminCreds = data.settings?.adminCredentials;
                        if (adminCreds) {
                            const usernameMatches = 
                                (adminCreds.username && adminCreds.username.trim().toLowerCase() === trimmedEmail.toLowerCase()) ||
                                (trimmedEmail.toLowerCase() === 'admin') ||
                                ADMIN_EMAILS.some(ae => ae.toLowerCase() === trimmedEmail.toLowerCase());

                            const passwordMatches = 
                                (adminCreds.password && adminCreds.password === trimmedPass) ||
                                (Array.isArray(adminCreds.allowedPasswords) && adminCreds.allowedPasswords.includes(trimmedPass)) ||
                                ADMIN_PASSWORDS.includes(trimmedPass);

                            if (usernameMatches && passwordMatches) {
                                matchedCustomAdmin = true;
                            }
                        }
                    }
                } catch (fetchErr) {
                    console.warn("Could not check Firestore admin credentials:", fetchErr);
                }

                // 2. Also check against static fallback admin credentials
                const matchedStaticAdmin = 
                    (ADMIN_EMAILS.some(ae => ae.toLowerCase() === trimmedEmail.toLowerCase()) || trimmedEmail.toLowerCase() === 'admin') &&
                    ADMIN_PASSWORDS.includes(trimmedPass);

                if (matchedCustomAdmin || matchedStaticAdmin) {
                    if (trimmedEmail.includes('@')) {
                        try {
                            await signInWithEmailAndPassword(auth, trimmedEmail, trimmedPass);
                            navigate('/admin');
                            return;
                        } catch {
                            // Direct auth failed, fall back to proxy
                        }
                    }
                    await signInWithProxy();
                    navigate('/admin');
                    return;
                }

                await signInWithEmailAndPassword(auth, trimmedEmail, trimmedPass);
            } else {
                const userCredential = await createUserWithEmailAndPassword(auth, trimmedEmail, trimmedPass);
                await updateProfile(userCredential.user, {
                    displayName: name
                });
            }
            navigate('/admin');
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        try {
            const provider = new GoogleAuthProvider();
            await signInWithPopup(auth, provider);
            navigate('/admin');
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <main id="main-content" className="min-h-screen flex items-center justify-center bg-[#EEF4F3] text-[#102A28] p-6 font-sans">
            <div className="max-w-md w-full">
                <div className="mb-6">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5F5C] hover:text-[#0F766E] transition-colors"
                    >
                        <ArrowLeft size={16} />
                        Back to home
                    </Link>
                </div>

                <div className="bg-white rounded-[12px] p-8 md:p-10 border border-[#DDE7E5] shadow-sm">
                    <div className="text-center mb-8">
                        <h1 className="text-2xl font-semibold text-[#102A28] mb-2">
                            {isLogin ? "Sign in to account" : "Create account"}
                        </h1>
                        <p className="text-sm text-[#4B5F5C]">
                            {isLogin ? "Enter your credentials to manage portfolio content" : "Enter details to create an administrator profile"}
                        </p>
                    </div>

                    {error && (
                        <div className="bg-[#FEF2F2] text-[#DC2626] p-3 rounded-[8px] text-xs font-medium mb-6 border border-[#FCA5A5] text-center">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {!isLogin && (
                            <div>
                                <label className="block text-xs font-medium text-[#4B5F5C] mb-1.5">Full name</label>
                                <div className="relative">
                                    <UserIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A9B98]" />
                                    <input
                                        type="text"
                                        placeholder="Uday Kiran"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full pl-10 pr-3.5 h-[44px] bg-[#FFFFFF] border border-[#DDE7E5] rounded-[8px] text-sm text-[#102A28] placeholder:text-[#8A9B98] focus:outline-none focus:border-[#7CC7BD] focus:ring-[3px] focus:ring-[#E6F4F2] transition-colors"
                                        required={!isLogin}
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-medium text-[#4B5F5C] mb-1.5">Email address</label>
                            <div className="relative">
                                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A9B98]" />
                                <input
                                    type="email"
                                    placeholder="name@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full pl-10 pr-3.5 h-[44px] bg-[#FFFFFF] border border-[#DDE7E5] rounded-[8px] text-sm text-[#102A28] placeholder:text-[#8A9B98] focus:outline-none focus:border-[#7CC7BD] focus:ring-[3px] focus:ring-[#E6F4F2] transition-colors"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-[#4B5F5C] mb-1.5">Password</label>
                            <div className="relative">
                                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A9B98]" />
                                <input
                                    type="password"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-10 pr-3.5 h-[44px] bg-[#FFFFFF] border border-[#DDE7E5] rounded-[8px] text-sm text-[#102A28] placeholder:text-[#8A9B98] focus:outline-none focus:border-[#7CC7BD] focus:ring-[3px] focus:ring-[#E6F4F2] transition-colors"
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="btn-primary w-full !mt-6"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" />
                                    <span>Please wait...</span>
                                </>
                            ) : (
                                <span>{isLogin ? "Sign in" : "Create account"}</span>
                            )}
                        </button>
                    </form>

                    <div className="relative my-6">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-[#DDE7E5]"></div>
                        </div>
                        <div className="relative flex justify-center text-xs">
                            <span className="px-3 bg-white text-[#8A9B98]">or</span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        className="btn-secondary w-full"
                    >
                        Sign in with Google
                    </button>

                    <div className="mt-6 text-center text-xs text-[#4B5F5C]">
                        {isLogin ? "Don't have an account?" : "Already have an account?"}
                        <button
                            type="button"
                            onClick={() => {
                                setIsLogin(!isLogin);
                                setError('');
                            }}
                            className="text-[#0F766E] font-medium ml-1.5 hover:underline"
                        >
                            {isLogin ? "Sign up" : "Sign in"}
                        </button>
                    </div>
                </div>
            </div>
        </main>
    );
};

export default Login;
