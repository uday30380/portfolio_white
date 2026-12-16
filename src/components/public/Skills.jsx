import React from 'react';

const skillGroups = [
    {
        title: 'Frontend',
        skills: [
            'React',
            'JavaScript (ES6+)',
            'Tailwind CSS',
            'HTML5 & Modern CSS',
            'Responsive web design',
            'State management',
            'Component architecture'
        ]
    },
    {
        title: 'Backend and Cloud',
        skills: [
            'Java (OOP & Multithreading)',
            'Firebase (Firestore, Auth, Storage)',
            'REST APIs',
            'Node.js basics',
            'SQL & database design',
            'Git & GitHub version control',
            'Web deployment & hosting'
        ]
    },
    {
        title: 'Design',
        skills: [
            'Figma',
            'Canva (Certified)',
            'UI/UX wireframing & prototyping',
            'Visual identity & branding',
            'Design systems',
            'Typography & layout',
            'Creative direction'
        ]
    }
];

const Skills = () => {
    return (
        <section id="skills" className="py-24 md:py-32 bg-[#EEF4F3] border-t border-[#DDE7E5]">
            <div className="max-w-[1200px] mx-auto px-6">
                <div className="mb-12 max-w-[680px]">
                    <div className="section-eyebrow mb-4">What I work with</div>
                    <h2 className="text-3xl md:text-4xl font-medium tracking-[-0.03em] text-[#102A28] mb-3">
                        Skills & capabilities
                    </h2>
                    <p className="text-base text-[#4B5F5C] max-w-[620px]">
                        The languages, frameworks, and creative tools I work with daily across software engineering and product design.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
                    {skillGroups.map((group, groupIndex) => (
                        <div
                            key={group.title}
                            className="rounded-2xl border border-[#DDE7E5] bg-white p-6 shadow-[0_12px_32px_rgba(16,42,40,0.04)] sm:p-7"
                        >
                            <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#E6F4F2] text-xs font-bold text-[#0F766E]">0{groupIndex + 1}</div>
                            <h3 className="text-lg font-medium text-[#102A28] mb-5">
                                {group.title}
                            </h3>

                            <ul className="space-y-3">
                                {group.skills.map((skill, index) => (
                                    <li
                                        key={index}
                                        className="text-sm text-[#4B5F5C] flex items-center gap-3"
                                    >
                                        <span className="w-1 h-1 rounded-full bg-[#0F766E] shrink-0" aria-hidden="true" />
                                        <span>{skill}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Skills;
