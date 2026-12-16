import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { auth } from '../../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { ADMIN_EMAILS } from '../../config/admin';

const navLinks = [
    { name: 'Work', href: '/#work' },
    { name: 'About', href: '/#about' },
    { name: 'Honors', href: '/honors' },
    { name: 'Blog', href: '/blog' },
    { name: 'Contact', href: '/#contact' }
];

const Navbar = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [user, setUser] = useState(null);
    const location = useLocation();

    useEffect(() => onAuthStateChanged(auth, setUser), []);

    const [prevPath, setPrevPath] = useState(location.pathname);
    if (prevPath !== location.pathname) {
        setPrevPath(location.pathname);
        setIsMobileMenuOpen(false);
    }

    const isAdmin = Boolean(user?.email && ADMIN_EMAILS.includes(user.email));
    const linkIsActive = (href) => href === location.pathname ||
        (href.startsWith('/blog') && location.pathname.startsWith('/blog')) ||
        (href.startsWith('/honors') && location.pathname.startsWith('/honors'));

    const renderLink = (link, mobile = false) => {
        const className = mobile
            ? `block rounded-xl px-4 py-3 text-2xl font-semibold tracking-tight transition-colors duration-300 ${linkIsActive(link.href) ? 'bg-[#E6F4F2] text-[#0F766E]' : 'text-[#102A28] hover:bg-[#EEF4F3]'}`
            : `rounded-full px-3.5 py-2 text-sm font-semibold transition-colors duration-300 ${linkIsActive(link.href) ? 'bg-[#E6F4F2] text-[#0F766E]' : 'text-[#4B5F5C] hover:bg-[#EEF4F3] hover:text-[#102A28]'}`;
        const isAnchor = link.href.includes('#');
        return isAnchor
            ? <a key={link.name} href={link.href} onClick={() => setIsMobileMenuOpen(false)} className={className}>{link.name}</a>
            : <Link key={link.name} to={link.href} onClick={() => setIsMobileMenuOpen(false)} className={className}>{link.name}</Link>;
    };

    return (
        <header className="sticky top-0 z-50 border-b border-[#DDE7E5]/70 bg-[#F7FAFA]/90 backdrop-blur-xl">
            <div className="mx-auto flex h-[76px] max-w-[1200px] items-center justify-between px-6">
                <Link to="/" className="group flex items-center gap-3 rounded-full focus-visible:outline-2 focus-visible:outline-[#7CC7BD]">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#102A28] text-sm font-bold text-white transition-transform duration-500 group-hover:rotate-6">UK</span>
                    <span className="leading-tight">
                        <span className="block text-sm font-bold tracking-tight text-[#102A28]">Uday Kiran</span>
                        <span className="block text-xs text-[#8A9B98]">Developer · designer</span>
                    </span>
                </Link>

                <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
                    {navLinks.map((link) => renderLink(link))}
                    <Link to="/resume" className="btn-primary ml-2 !min-h-10 !rounded-full !px-4 !text-xs">Resume</Link>
                    {isAdmin && <Link to="/admin" className="ml-2 rounded-full px-3 py-2 text-sm font-semibold text-[#4B5F5C] hover:bg-[#EEF4F3]">Admin</Link>}
                </nav>

                <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen((open) => !open)}
                    className="relative z-[60] flex h-11 w-11 items-center justify-center rounded-full border border-[#DDE7E5] bg-white text-[#102A28] transition-colors hover:bg-[#EEF4F3] md:hidden"
                    aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                    aria-expanded={isMobileMenuOpen}
                >
                    <span className={`absolute transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${isMobileMenuOpen ? 'rotate-90 scale-75 opacity-0' : 'rotate-0 scale-100 opacity-100'}`}><Menu size={20} /></span>
                    <span className={`absolute transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${isMobileMenuOpen ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-75 opacity-0'}`}><X size={20} /></span>
                </button>
            </div>

            <div className={`fixed inset-0 z-50 flex min-h-screen flex-col bg-white px-6 pb-10 pt-28 transition-[opacity,visibility] duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] md:hidden ${isMobileMenuOpen ? 'visible opacity-100' : 'invisible opacity-0'}`} aria-hidden={!isMobileMenuOpen}>
                <nav className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-2" aria-label="Mobile navigation">
                    {navLinks.map((link, index) => (
                        <div key={link.name} className={`transition-[opacity,transform] duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${isMobileMenuOpen ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`} style={{ transitionDelay: isMobileMenuOpen ? `${Math.min(index * 60, 400)}ms` : '0ms' }}>
                            {renderLink(link, true)}
                        </div>
                    ))}
                    <div className="mt-4 border-t border-[#DDE7E5] pt-5">
                        <Link to="/resume" onClick={() => setIsMobileMenuOpen(false)} className="btn-primary w-full">View resume</Link>
                        {isAdmin && <Link to="/admin" onClick={() => setIsMobileMenuOpen(false)} className="mt-3 block rounded-xl px-4 py-3 text-center font-semibold text-[#4B5F5C]">Admin dashboard</Link>}
                    </div>
                </nav>
                <p className="mx-auto w-full max-w-lg pt-6 text-xs text-[#8A9B98]">Uday Kiran Vempati · Portfolio</p>
            </div>
        </header>
    );
};

export default Navbar;
