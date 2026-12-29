import React from 'react';
import { useData } from '../../context/DataContext';
import { Link } from 'react-router-dom';
import { ArrowRight, Award } from 'lucide-react';

const linkedinHonors = [
    {
        id: 'gsa-gemini',
        title: 'Google Student Ambassador (Gemini)',
        issuer: 'Google Student Ambassadors (India) · GID 14346',
        date: 'Nov 2026',
    },
    {
        id: 'adobe-r2',
        title: 'Adobe University Hackathon 2026 – Round 2',
        issuer: 'Adobe',
        date: '2026',
    },
    {
        id: 'loreal-discovery',
        title: "L'Oréal Sustainability Challenge 2026 – Discovery Round",
        issuer: "L'Oréal",
        date: '2026',
    },
    {
        id: 'claude-code-cert',
        title: 'Claude Code in Action & Automation Certifications',
        issuer: 'Anthropic / Verified Credentials',
        date: '2026',
    },
    {
        id: 'simpletasks-mag',
        title: 'SimpleTasks – KL University 2026 Magazine & Dean Recognition',
        issuer: 'KL University · Amazon Appstore',
        date: 'Feb 2026',
    },
    {
        id: 'samyak-appreciation',
        title: 'Certificate of Appreciation – SAMYAK 2026 Web Chief',
        issuer: 'KL University · klsamyak.in',
        date: 'Nov 2026',
    }
];

const Certificates = () => {
    const { data } = useData() || {};

    const rawList = [
        ...(data?.honors || []).map(h => ({
            id: `honor-${h.id}`,
            title: h.title,
            issuer: h.issuer || h.organization || 'KL University',
            date: h.date || h.year || '2026'
        })),
        ...(data?.certificates || []).map(c => ({
            id: `cert-${c.id}`,
            title: c.title,
            issuer: c.issuer || c.organization || 'Industry Certification',
            date: c.date || c.year || '2026'
        })),
        ...(data?.achievements || []).map(a => ({
            id: `achieve-${a.id}`,
            title: a.title,
            issuer: a.organization || 'Recognition',
            date: a.date || '2026'
        }))
    ];

    const seenTitles = new Set(rawList.map((r) => (r.title || '').toLowerCase().trim()));
    const combinedList = [
        ...rawList,
        ...linkedinHonors.filter((h) => !seenTitles.has(h.title.toLowerCase().trim())),
    ];

    const displayList = combinedList.slice(0, 6);

    return (
        <section id="honors" className="py-20 md:py-28 bg-[#F7FAFA] border-t border-[#DDE7E5]">
            <div className="max-w-[1200px] mx-auto px-6">
                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                    <div>
                        <div className="flex items-center gap-3 text-sm text-[#4B5F5C] mb-4"><span className="w-8 h-px bg-[#0F766E]" aria-hidden="true" /> Recognition</div>
                        <h2 className="text-3xl md:text-4xl font-medium tracking-[-0.03em] text-[#102A28] mb-2">
                            Honors and certifications
                        </h2>
                        <p className="text-base text-[#4B5F5C]">
                            Recent awards, official recognitions, and verified credentials.
                        </p>
                    </div>

                    <Link
                        to="/honors"
                        className="link-accent shrink-0 text-sm"
                    >
                        <span>See all honors & certifications</span>
                        <ArrowRight size={15} />
                    </Link>
                </div>

                {/* 6 Compact Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8">
                    {displayList.map((item) => (
                        <div
                            key={item.id}
                            className="bg-transparent border-t border-[#DDE7E5] py-6 flex flex-col justify-between"
                        >
                            <div>
                                <div className="flex items-center justify-between mb-4">
                                    <Award size={17} className="text-[#0F766E]" />
                                    <span className="text-sm text-[#8A9B98]">{item.date}</span>
                                </div>
                                <h3 className="text-base font-semibold text-[#102A28] mb-1.5 line-clamp-2">
                                    {item.title}
                                </h3>
                                <p className="text-sm text-[#4B5F5C] mb-4">
                                    {item.issuer}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Certificates;
