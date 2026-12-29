import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gamepad2, Compass } from 'lucide-react';
import { useData } from '../../context/DataContext';

const HeroWelcomeCard = ({ onExploreWorld, onStartGameMode }) => {
    const { data } = useData() || {};
    const intro =
        data?.hero?.intro ||
        'B.Tech CSE student at KL University (CGPA 9.52) · Google Student Ambassador (Gemini) · Founder of VEMSTACK & SimpleTasks (400+ users, Amazon Appstore).';

    const links = [
        { label: 'Resume', to: '/resume', internal: true },
        { label: 'VEMSTACK', href: 'https://vemstack.in' },
        { label: 'GitHub', href: data?.contact?.github && data.contact.github !== 'https://github.com/' ? data.contact.github : 'https://github.com/uday30380' },
        { label: 'LinkedIn', href: data?.contact?.linkedin && data.contact.linkedin !== 'https://linkedin.com/' ? data.contact.linkedin : 'https://www.linkedin.com/in/udaykiran-vempati' },
    ];

    return (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center sm:place-items-center lg:justify-start p-4 sm:p-8 lg:pl-12">
            <div
                className="pointer-events-auto grid w-full max-w-[780px] grid-cols-1 items-center gap-5 rounded-[32px] border border-[#FFFAF0]/16 bg-[#1C1A3D]/52 p-3 sm:grid-cols-[260px_minmax(0,1fr)] sm:gap-8 sm:p-4 sm:pr-9 backdrop-blur-xl shadow-[0_24px_64px_rgba(25,22,45,0.65),inset_0_1px_0_rgba(255,250,240,0.28)]"
            >
                {/* Framed Portrait Slot with Warm Cream Glow */}
                <div
                    className="relative h-[220px] sm:h-[380px] overflow-hidden rounded-[24px] border border-[#FFFAF0]/12"
                    style={{
                        background:
                            'radial-gradient(120% 80% at 50% 100%, rgba(241, 221, 181, 0.42), rgba(241, 221, 181, 0.08) 72%, rgba(25, 22, 45, 0.35) 100%)',
                    }}
                >
                    <img
                        src="/uday-blazer.png"
                        alt="Uday Kiran Vempati"
                        className="absolute bottom-0 left-1/2 h-[94%] w-auto max-w-none -translate-x-1/2 select-none object-contain"
                    />
                </div>

                {/* Copy & Actions */}
                <div className="px-2 pb-3 sm:px-0 sm:pb-0 text-center sm:text-left">
                    <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#F4CF57]/35 bg-[#F4CF57]/12 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F4CF57]">
                        <Compass size={12} />
                        <span>Interactive 3D Planet</span>
                    </div>

                    <h1 className="text-3xl sm:text-5xl font-semibold leading-[1.04] tracking-[-0.02em] text-[#F1DDB5]">
                        Uday Kiran
                        <span className="block">Vempati</span>
                    </h1>

                    <p className="mt-3 text-sm sm:text-[15.5px] leading-relaxed text-[#F1DDB5]/78">
                        {intro}
                    </p>

                    <ul className="mt-4 flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1.5 text-[13px] font-medium text-[#F1DDB5]/80">
                        {links.map((item) => (
                            <li key={item.label}>
                                {item.internal ? (
                                    <Link
                                        to={item.to}
                                        className="underline decoration-[#F1DDB5]/40 underline-offset-4 transition-colors hover:text-[#F4CF57]"
                                    >
                                        {item.label}
                                    </Link>
                                ) : (
                                    <a
                                        href={item.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="underline decoration-[#F1DDB5]/40 underline-offset-4 transition-colors hover:text-[#F4CF57]"
                                    >
                                        {item.label}
                                    </a>
                                )}
                            </li>
                        ))}
                    </ul>

                    {/* Primary & Game Mode Actions */}
                    <div className="mt-6 flex flex-col gap-2.5 sm:max-w-[320px]">
                        <button
                            type="button"
                            onClick={onExploreWorld}
                            className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-[30px] bg-[#F1DDB5] px-6 text-sm sm:text-[15px] font-semibold text-[#19162D] shadow-[0_10px_25px_rgba(25,22,45,0.45)] transition-all hover:-translate-y-0.5 hover:bg-[#FFFAF0] active:scale-[0.98]"
                        >
                            <span>Board the Express</span>
                            <ArrowRight size={17} />
                        </button>

                        <button
                            type="button"
                            onClick={onStartGameMode}
                            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[30px] border border-[#F1DDB5]/30 bg-[#F1DDB5]/8 px-5 text-sm font-semibold text-[#F1DDB5] transition-all hover:bg-[#F1DDB5]/18 active:scale-[0.98]"
                        >
                            <Gamepad2 size={16} className="text-[#F4CF57]" />
                            <span>Drive in Game Mode</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HeroWelcomeCard;

