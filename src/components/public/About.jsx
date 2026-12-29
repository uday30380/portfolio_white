import React from 'react';
import { useData } from '../../context/DataContext';

const timeline = [
    {
        year: 'Nov 2026 – Present',
        title: 'Google Student Ambassador, VEMSTACK Founder & Full-Stack Intern',
        desc: 'Hosting Gemini AI sessions ("Game On Night") at KL University (GID 14346), running MSME web & AI studio VEMSTACK (vemstack.in), interning as Full-Stack Developer at Lovmi Private Limited, and leading APRAMEYA AI Club as President.'
    },
    {
        year: 'Jun – Nov 2026',
        title: 'SAMYAK 2026 Web Chief, klfocus.in & Rubicorn Engineering Intern',
        desc: 'Led the official SAMYAK 2026 fest site (klsamyak.in) earning a Certificate of Appreciation, built klfocus.in (React, Three.js, Firebase), interned at Rubicorn Technologies Pvt Ltd, and cleared rounds in Adobe & L\'Oréal 2026 challenges.'
    },
    {
        year: 'Sep 2025 – May 2026',
        title: 'Founder of SimpleTasks & Design Leadership',
        desc: 'Built and published SimpleTasks (400+ users on Amazon Appstore), featured in the KL University 2026 Magazine and recognised by the Dean of Academics (Feb 2026). Graphic Designer at FOCUS KL University & Abhi Entertainment Studio.'
    },
    {
        year: '2024 – 2025',
        title: 'B.Tech CSE Foundations & RPA Tech Club',
        desc: 'Entered B.Tech Computer Science at KL University (CGPA 9.52) after Narayana Junior College. Served as Graphic Designer & Web Administrator for RPA Tech Club building rpa-club.web.app.'
    }
];

const About = () => {
    const { data } = useData() || {};
    const bioText =
        data?.about?.text1 ||
        "I'm a B.Tech CSE student at KL University (CGPA 9.52) who builds things people use. From founding SimpleTasks (400+ users on Amazon Appstore, featured in the KL University 2026 Magazine) and VEMSTACK studio to building klfocus.in and klsamyak.in, I ship practical web products at pace.";

    return (
        <section id="about" className="py-24 md:py-32 bg-[#F7FAFA] border-t border-[#DDE7E5]">
            <div className="max-w-[1200px] mx-auto px-6">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-20 items-start">
                    {/* Left Column: Bio */}
                    <div className="md:col-span-5">
                        <div className="section-eyebrow mb-4">About</div>
                        <h2 className="text-3xl md:text-4xl font-medium tracking-[-0.03em] text-[#102A28] mb-5">
                            About me
                        </h2>
                        <p className="text-base text-[#4B5F5C] leading-relaxed mb-6">
                            {bioText}
                        </p>
                        <p className="text-base text-[#4B5F5C] leading-relaxed">
                            As Google Student Ambassador for Gemini, President of APRAMEYA AI Club, and a full-stack developer intern, I love bridging engineering, cloud infrastructure (AWS, Terraform, Firebase), and Canva-certified visual design — open to Web Developer internships.
                        </p>
                    </div>

                    {/* Right Column: Journey Timeline */}
                    <div className="md:col-span-7 rounded-2xl border border-[#DDE7E5] bg-white p-6 shadow-[0_12px_32px_rgba(16,42,40,0.04)] sm:p-8">
                        <h3 className="text-xl font-semibold text-[#102A28] mb-7">
                            Journey at KL University (2024–2028)
                        </h3>

                        <div className="relative pl-6 border-l border-[#DDE7E5] space-y-8">
                            {timeline.map((item, index) => (
                                <div key={index} className="relative">
                                    {/* Timeline Marker Dot */}
                                    <div
                                        className="absolute -left-[31px] top-1.5 w-3 h-3 rounded-full bg-[#FFFFFF] border-2 border-[#0F766E]"
                                        aria-hidden="true"
                                    />

                                    <div className="text-xs font-medium text-[#8A9B98] mb-1">
                                        {item.year}
                                    </div>
                                    <div className="text-base font-semibold text-[#102A28] mb-1">
                                        {item.title}
                                    </div>
                                    <p className="text-sm text-[#4B5F5C] leading-relaxed">
                                        {item.desc}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default About;
