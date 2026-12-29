import React from 'react';
import { Link } from 'react-router-dom';
import { Linkedin, Github, Instagram, Youtube, Globe, Sparkles } from 'lucide-react';
import { useData } from '../../context/DataContext';

const Footer = () => {
    const { data } = useData() || {};

    const socialLinks = [
        {
            name: 'LinkedIn',
            url: data?.contact?.linkedin && data.contact.linkedin !== 'https://linkedin.com/'
                ? data.contact.linkedin
                : 'https://www.linkedin.com/in/udaykiran-vempati',
            icon: Linkedin
        },
        {
            name: 'GitHub',
            url: data?.contact?.github && data.contact.github !== 'https://github.com/'
                ? data.contact.github
                : 'https://github.com/uday30380',
            icon: Github
        },
        {
            name: 'Instagram',
            url: 'https://www.instagram.com/uday_kiran_30_/',
            icon: Instagram
        },
        {
            name: 'YouTube',
            url: 'https://youtube.com',
            icon: Youtube
        }
    ];

    return (
        <footer className="bg-white border-t border-[#DDE7E5] py-10">
            <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
                {/* Left: Name & Role */}
                <div>
                    <div className="text-base font-medium text-[#102A28] tracking-[-0.02em]">
                        Uday Kiran Vempati
                    </div>
                    <p className="text-sm text-[#4B5F5C] mt-0.5">
                        Full-stack developer · Founder, <a href="https://vemstack.in" target="_blank" rel="noopener noreferrer" className="text-[#0F766E] hover:underline">VEMSTACK</a>
                    </p>
                </div>

                {/* Center / Right: Social Icons + 3D Animation CTA */}
                <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                    <Link
                        to="/3d-world"
                        className="group inline-flex items-center gap-2 rounded-full border border-[#0F766E]/30 bg-[#E6F4F2] px-4 py-2 text-xs font-semibold text-[#0F766E] shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-white hover:shadow-[0_8px_20px_rgba(15,118,110,0.22)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7CC7BD]"
                    >
                        <Globe size={15} className="transition-transform duration-500 group-hover:rotate-45" />
                        <span>3D Animation</span>
                        <Sparkles size={13} className="opacity-75 transition-transform duration-300 group-hover:scale-110" />
                    </Link>

                    <div className="hidden sm:block h-5 w-px bg-[#DDE7E5]" aria-hidden="true" />

                    <div className="flex items-center gap-2 sm:gap-3">
                        {socialLinks.map((item) => {
                            const Icon = item.icon;
                            return (
                                <a
                                    key={item.name}
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={item.name}
                                    className="w-10 h-10 rounded-lg text-[#4B5F5C] hover:bg-[#E6F4F2] hover:text-[#0F766E] flex items-center justify-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7CC7BD]"
                                >
                                    <Icon size={18} />
                                </a>
                            );
                        })}
                    </div>
                </div>

                {/* Right: Copyright */}
                <div className="text-xs text-[#8A9B98] sm:text-right">
                    © {new Date().getFullYear()} Uday Kiran Vempati. All rights reserved.
                </div>
            </div>
        </footer>
    );
};

export default Footer;
