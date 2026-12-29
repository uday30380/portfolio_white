import React from 'react';
import { ArrowDownRight, ArrowUpRight, Github, Instagram, Linkedin, Youtube } from 'lucide-react';

const socialLinks = [
    { name: 'LinkedIn', url: 'https://www.linkedin.com/in/udaykiran-vempati', icon: Linkedin },
    { name: 'GitHub', url: 'https://github.com/uday30380', icon: Github },
    { name: 'Instagram', url: 'https://www.instagram.com/uday_kiran_30_/', icon: Instagram },
    { name: 'YouTube', url: 'https://youtube.com', icon: Youtube }
];

const Hero = () => (
    <section id="hero" className="relative overflow-hidden bg-[#F7FAFA] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto grid w-full max-w-[1200px] items-center gap-10 px-6 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
            <div className="order-2 animate-fade-in lg:order-1">
                <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-[#DDE7E5] bg-white px-4 py-2 text-xs font-semibold tracking-wide text-[#4B5F5C] shadow-sm">
                    <span className="h-2 w-2 rounded-full bg-[#0F766E]" aria-hidden="true" />
                    GOOGLE STUDENT AMBASSADOR · CSE @ KL UNIVERSITY
                </div>

                <p className="mb-3 text-base font-semibold text-[#0F766E] sm:text-lg">
                    Full-stack web developer · Founder, VEMSTACK & SimpleTasks
                </p>
                <h1 className="mb-6 max-w-[680px] text-5xl font-semibold leading-[1.02] tracking-[-0.055em] text-[#102A28] sm:text-6xl lg:text-7xl">
                    I build digital products with care.
                </h1>
                <p className="mb-8 max-w-[560px] text-base leading-8 text-[#4B5F5C] sm:text-lg">
                    B.Tech CSE student at KL University (CGPA 9.52) shipping full-stack apps with React, Firebase & AWS, leading APRAMEYA AI Club, and running Gemini sessions on campus.
                </p>

                <div className="mb-8 flex flex-wrap items-center gap-3">
                    <a href="#work" className="btn-primary">
                        Explore my work <ArrowDownRight size={17} />
                    </a>
                    <a href="#contact" className="btn-secondary">
                        Get in touch <ArrowUpRight size={16} />
                    </a>
                </div>

                <div className="flex items-center gap-2 border-t border-[#DDE7E5] pt-5">
                    <span className="mr-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#8A9B98]">Find me</span>
                    {socialLinks.map((item) => {
                        const SocialIcon = item.icon;
                        return (
                            <a
                                key={item.name}
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={item.name}
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-transparent text-[#4B5F5C] transition-colors duration-300 hover:border-[#DDE7E5] hover:bg-white hover:text-[#0F766E]"
                            >
                                <SocialIcon size={18} />
                            </a>
                        );
                    })}
                </div>
            </div>

            <div className="order-1 lg:order-2">
                <div className="relative mx-auto max-w-[520px]">
                    <div className="absolute -inset-3 rounded-[28px] border border-[#DDE7E5]" aria-hidden="true" />
                    <div className="relative aspect-[0.92] overflow-hidden rounded-[24px] bg-[#E6F4F2]">
                        <img
                            src="/uday-blazer.png"
                            alt="Uday Kiran Vempati"
                            className="h-full w-full select-none object-contain object-bottom"
                            loading="eager"
                            decoding="async"
                        />
                    </div>
                    <div className="absolute -bottom-5 left-4 rounded-2xl border border-[#DDE7E5] bg-white px-5 py-4 shadow-[0_16px_40px_rgba(16,42,40,0.10)] sm:left-8">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8A9B98]">Focus</p>
                        <p className="mt-1 text-sm font-semibold text-[#102A28]">React · Firebase · AWS · Design</p>
                    </div>
                </div>
            </div>
        </div>
    </section>
);

export default Hero;
