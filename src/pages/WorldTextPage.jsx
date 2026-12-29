import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Globe,
    ArrowLeft,
    FileText,
    Github,
    Linkedin,
    Instagram,
    ExternalLink,
    Mail,
    Phone,
    Send,
    Award,
    Sparkles,
    GraduationCap,
    Code2,
} from 'lucide-react';
import SEO from '../components/public/SEO';
import { useData } from '../context/DataContext';
import { useResume } from '../context/ResumeContext';
import { STATIONS } from '../utils/worldGeometry';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const SKILL_GROUPS = [
    {
        title: 'Frontend & Interactive UI',
        items: ['React', 'Three.js / WebGL', 'JavaScript (ES6+)', 'Tailwind CSS', 'Vite', 'Responsive UI'],
    },
    {
        title: 'Backend, Cloud & AI',
        items: ['AWS & Terraform', 'Docker Compose', 'Firebase (Firestore, Auth)', 'Java & Spring Boot', 'Prompt Engineering', 'AI Automation'],
    },
    {
        title: 'Design & Leadership',
        items: ['Canva for Work', 'Adobe Tools & Figma', 'Claude Code', 'UI/UX Prototyping', 'Visual Branding', 'EN / TE / KO'],
    },
];

const WorldTextPage = () => {
    const { data } = useData() || {};
    const { resumeData: resume } = useResume() || {};

    const projects = (data?.projects || []).filter((p) => p && p.status !== 'draft');
    const achievements = data?.achievements || [];
    const resumeHonors = (resume?.achievements || []).filter((a) => a && a.visible !== false);
    const educationList = (resume?.education || []).filter((edu) => edu && edu.visible !== false);
    const certificates = (data?.certificates || []).filter((c) => c && c.image && c.status !== 'draft');

    const email = data?.contact?.email || resume?.header?.email || 'udaykiranvempati123@gmail.com';
    const phone = data?.contact?.phone || resume?.header?.phone || '+91 81858 92753';

    const [selectedSkill, setSelectedSkill] = useState(null);
    const [msgForm, setMsgForm] = useState({ name: '', email: '', message: '' });
    const [msgStatus, setMsgStatus] = useState('idle');

    const handleSendMessage = async (e) => {
        e.preventDefault();
        const name = msgForm.name.trim();
        const senderEmail = msgForm.email.trim();
        const message = msgForm.message.trim();
        if (!name || !senderEmail || !message) return;

        setMsgStatus('sending');
        try {
            await addDoc(collection(db, 'messages'), {
                name,
                email: senderEmail,
                message: `[Postcard via 3D Reader View]\n${message}`,
                timestamp: serverTimestamp(),
                read: false,
                createdAt: new Date().toISOString(),
            });
            setMsgStatus('success');
            setMsgForm({ name: '', email: '', message: '' });
        } catch (err) {
            console.error('Reader Postcard error:', err);
            setMsgStatus('error');
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-[#19162D] via-[#241B3A] to-[#19162D] text-[#F1DDB5]">
            <SEO
                pageTitle="Reader View · 3D Planet Express | Uday Kiran Vempati"
                pageDescription="Accessible twilight reader view of Uday Kiran Vempati's interactive 3D Planet Express portfolio — origin, education, shipped builds, skills, honors, and contact."
            />

            {/* Sticky Top Bar */}
            <header className="sticky top-0 z-40 border-b border-[#F1DDB5]/14 bg-[#19162D]/80 backdrop-blur-xl">
                <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="flex items-center gap-2">
                        <Link
                            to="/3d-world"
                            className="inline-flex items-center gap-2 rounded-full bg-[#F1DDB5] px-4 py-2 text-xs font-semibold text-[#19162D] transition-transform hover:-translate-y-0.5 hover:bg-[#FFFAF0]"
                        >
                            <Globe size={14} />
                            <span>3D Planet</span>
                        </Link>
                        <Link
                            to="/"
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#F1DDB5]/22 bg-[#F1DDB5]/8 px-3.5 py-2 text-xs font-medium text-[#F1DDB5] hover:bg-[#F1DDB5]/16"
                        >
                            <ArrowLeft size={14} />
                            <span className="hidden sm:inline">Main Site</span>
                        </Link>
                    </div>

                    <nav aria-label="Reader Sections" className="hidden md:flex items-center gap-1">
                        {STATIONS.map((s) => (
                            <a
                                key={s.id}
                                href={`#${s.id}`}
                                className="rounded-full px-3 py-1.5 font-mono text-[11px] text-[#F1DDB5]/78 transition-colors hover:bg-[#F1DDB5]/12 hover:text-[#F4CF57]"
                            >
                                {s.section}
                            </a>
                        ))}
                    </nav>

                    <Link
                        to="/resume"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#F4CF57]/40 bg-[#F4CF57]/12 px-3.5 py-2 text-xs font-semibold text-[#F4CF57] hover:bg-[#F4CF57]/20"
                    >
                        <FileText size={14} />
                        <span>Resume</span>
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-4xl space-y-10 px-4 py-10 sm:px-6 sm:py-14">
                {/* 1. HOME / ORIGIN */}
                <section
                    id="home"
                    className="rounded-[28px] border border-[#FFFAF0]/15 bg-[#1C1A3D]/68 p-6 sm:p-8 shadow-[0_20px_60px_rgba(25,22,45,0.6)] backdrop-blur-xl"
                >
                    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                        <img
                            src="/uday-blazer.png"
                            alt="Uday Kiran Vempati"
                            className="h-24 w-24 shrink-0 rounded-[20px] border border-[#F1DDB5]/25 bg-[#4A2547]/50 object-cover object-top"
                        />
                        <div className="space-y-2">
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4CF57]">
                                Platform 01 · Origin Reader
                            </span>
                            <h1 className="text-2xl sm:text-4xl font-semibold tracking-[-0.02em] text-[#F1DDB5]">
                                Uday Kiran Vempati
                            </h1>
                            <p className="text-sm sm:text-base leading-relaxed text-[#F1DDB5]/80">
                                {data?.hero?.intro ||
                                    'Full-stack software developer & designer at KL University — shipping cloud-hosted products, microservices, and thoughtful user interfaces.'}
                            </p>
                            <div className="flex flex-wrap gap-2 pt-2">
                                <a
                                    href="https://vemstack.in"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-full border border-[#F1DDB5]/22 bg-[#F1DDB5]/8 px-3.5 py-1.5 text-xs font-medium text-[#F1DDB5] hover:bg-[#F1DDB5]/18"
                                >
                                    <ExternalLink size={14} /> VEMSTACK
                                </a>
                                <a
                                    href={data?.contact?.github && data.contact.github !== 'https://github.com/' ? data.contact.github : 'https://github.com/uday30380'}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-full border border-[#F1DDB5]/22 bg-[#F1DDB5]/8 px-3.5 py-1.5 text-xs font-medium text-[#F1DDB5] hover:bg-[#F1DDB5]/18"
                                >
                                    <Github size={14} /> GitHub
                                </a>
                                <a
                                    href={data?.contact?.linkedin && data.contact.linkedin !== 'https://linkedin.com/' ? data.contact.linkedin : 'https://www.linkedin.com/in/udaykiran-vempati'}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-full border border-[#F1DDB5]/22 bg-[#F1DDB5]/8 px-3.5 py-1.5 text-xs font-medium text-[#F1DDB5] hover:bg-[#F1DDB5]/18"
                                >
                                    <Linkedin size={14} /> LinkedIn
                                </a>
                                <a
                                    href="https://www.instagram.com/uday_kiran_30_/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-full border border-[#F1DDB5]/22 bg-[#F1DDB5]/8 px-3.5 py-1.5 text-xs font-medium text-[#F1DDB5] hover:bg-[#F1DDB5]/18"
                                >
                                    <Instagram size={14} /> Instagram
                                </a>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 2. ABOUT & EDUCATION */}
                <section
                    id="about"
                    className="rounded-[28px] border border-[#FFFAF0]/15 bg-[#1C1A3D]/68 p-6 sm:p-8 backdrop-blur-xl space-y-5"
                >
                    <div>
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4CF57]">
                            Platform 02 · About & Academic Path
                        </span>
                        <h2 className="mt-1 text-2xl font-semibold text-[#F1DDB5]">Education & Journey</h2>
                    </div>
                    <p className="text-sm leading-relaxed text-[#F1DDB5]/82">
                        {data?.about?.text1 ||
                            "I'm a Computer Science student combining full-stack engineering with creative leadership — shipping mobile apps, leading AI student communities, and designing brand systems."}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {(educationList.length > 0
                            ? educationList
                            : [
                                  {
                                      id: 'klu',
                                      institution: 'K L University (KLEF), Vaddeswaram',
                                      degree: 'B.Tech, Computer Science & Engineering',
                                      startYear: '2024',
                                      endYear: '2028 (expected)',
                                      scoreLabel: 'CGPA',
                                      score: '9.52 / 10',
                                  },
                              ]
                        ).map((edu) => (
                            <div
                                key={edu.id}
                                className="rounded-[18px] border border-[#F1DDB5]/16 bg-[#F1DDB5]/6 p-4 space-y-1"
                            >
                                <div className="flex items-center gap-2 font-mono text-[11px] text-[#F4CF57]">
                                    <GraduationCap size={14} />
                                    <span>
                                        {edu.startYear}
                                        {edu.endYear ? `–${edu.endYear}` : ''}
                                    </span>
                                </div>
                                <div className="text-sm font-semibold text-[#F1DDB5]">{edu.institution}</div>
                                {edu.degree && <div className="text-xs text-[#F1DDB5]/75">{edu.degree}</div>}
                                {edu.score && (
                                    <div className="pt-1 text-xs font-semibold text-[#F4CF57]">
                                        {edu.scoreLabel || 'Score'}: {edu.score}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </section>

                {/* 3. PROJECTS */}
                <section
                    id="projects"
                    className="rounded-[28px] border border-[#FFFAF0]/15 bg-[#1C1A3D]/68 p-6 sm:p-8 backdrop-blur-xl space-y-5"
                >
                    <div className="flex items-center justify-between gap-2">
                        <div>
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4CF57]">
                                Platform 03 · Makers Bay
                            </span>
                            <h2 className="mt-1 text-2xl font-semibold text-[#F1DDB5]">
                                Shipped Projects ({projects.length})
                            </h2>
                        </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        {projects.map((project) => (
                            <article
                                key={project.id}
                                className="flex flex-col justify-between rounded-[20px] border border-[#F1DDB5]/16 bg-[#F1DDB5]/6 p-4 space-y-3"
                            >
                                <div className="space-y-2.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <h3 className="text-base font-semibold text-[#F1DDB5]">{project.title}</h3>
                                        {project.level && (
                                            <span className="shrink-0 rounded-full border border-[#F1DDB5]/20 bg-[#F1DDB5]/10 px-2 py-0.5 font-mono text-[10px] text-[#F4CF57]">
                                                {project.level}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs leading-relaxed text-[#F1DDB5]/78">{project.description}</p>
                                    {Array.isArray(project.tech) && project.tech.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5">
                                            {project.tech.slice(0, 5).map((t, i) => (
                                                <span
                                                    key={i}
                                                    className="rounded-full bg-[#F1DDB5]/10 px-2 py-0.5 text-[10px] text-[#F1DDB5]/85"
                                                >
                                                    {t}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                {(project.liveLink || project.githubLink) && (
                                    <div className="flex items-center gap-3 border-t border-[#F1DDB5]/12 pt-2.5 text-xs">
                                        {project.liveLink && (
                                            <a
                                                href={project.liveLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 font-medium text-[#F4CF57] hover:underline"
                                            >
                                                <span>Live Demo</span>
                                                <ExternalLink size={12} />
                                            </a>
                                        )}
                                        {project.githubLink && (
                                            <a
                                                href={project.githubLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 font-medium text-[#F1DDB5]/80 hover:text-[#F1DDB5]"
                                            >
                                                <Github size={12} />
                                                <span>Source</span>
                                            </a>
                                        )}
                                    </div>
                                )}
                            </article>
                        ))}
                    </div>
                </section>

                {/* 4. SKILLS */}
                <section
                    id="skills"
                    className="rounded-[28px] border border-[#FFFAF0]/15 bg-[#1C1A3D]/68 p-6 sm:p-8 backdrop-blur-xl space-y-5"
                >
                    <div>
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4CF57]">
                            Platform 04 · Gearworks
                        </span>
                        <h2 className="mt-1 text-2xl font-semibold text-[#F1DDB5]">Engineering Stack</h2>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                        {SKILL_GROUPS.map((group) => (
                            <div
                                key={group.title}
                                className="rounded-[18px] border border-[#F1DDB5]/15 bg-[#F1DDB5]/6 p-4 space-y-3"
                            >
                                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F4CF57]">
                                    <Code2 size={14} />
                                    <span>{group.title}</span>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {group.items.map((sk) => {
                                        const pressed = selectedSkill === sk;
                                        return (
                                            <button
                                                key={sk}
                                                type="button"
                                                aria-pressed={pressed}
                                                onClick={() => setSelectedSkill(pressed ? null : sk)}
                                                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                                                    pressed
                                                        ? 'border-[#F4CF57] bg-[#F4CF57] text-[#19162D] font-semibold'
                                                        : 'border-[#F1DDB5]/20 bg-[#F1DDB5]/10 text-[#F1DDB5] hover:border-[#F4CF57]/60'
                                                }`}
                                            >
                                                {sk}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                    {selectedSkill && (
                        <div className="rounded-[16px] border border-[#F4CF57]/40 bg-[#19162D]/75 p-4 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-mono font-semibold uppercase tracking-wider text-[#F4CF57]">
                                    Applied in builds · {selectedSkill}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setSelectedSkill(null)}
                                    className="text-[#F1DDB5]/70 hover:text-[#F1DDB5]"
                                >
                                    Clear
                                </button>
                            </div>
                            <p className="text-xs text-[#F1DDB5]/80">
                                {projects
                                    .filter((p) => {
                                        const norm = selectedSkill.toLowerCase().replace(/\(.*?\)/g, '').trim();
                                        const tokens = norm.split(/[/,\s]+/).filter((t) => t.length >= 2);
                                        const hay = `${p.title || ''} ${p.description || ''} ${
                                            Array.isArray(p.tech) ? p.tech.join(' ') : ''
                                        }`.toLowerCase();
                                        return tokens.some((tk) => hay.includes(tk));
                                    })
                                    .map((p) => p.title)
                                    .join(' · ') || 'Core portfolio stack integration'}
                            </p>
                        </div>
                    )}
                </section>

                {/* 5. HONORS */}
                <section
                    id="honors"
                    className="rounded-[28px] border border-[#FFFAF0]/15 bg-[#1C1A3D]/68 p-6 sm:p-8 backdrop-blur-xl space-y-5"
                >
                    <div>
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4CF57]">
                            Platform 05 · Summit Arch
                        </span>
                        <h2 className="mt-1 text-2xl font-semibold text-[#F1DDB5]">Honors & Credentials</h2>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {achievements.map((item) => (
                            <div
                                key={item.id}
                                className="rounded-[16px] border border-[#F4CF57]/25 bg-[#F4CF57]/8 p-4 flex gap-3"
                            >
                                <Award size={18} className="shrink-0 text-[#F4CF57] mt-0.5" />
                                <div>
                                    <div className="text-sm font-semibold text-[#F1DDB5]">{item.title}</div>
                                    <div className="font-mono text-[11px] text-[#F4CF57]">
                                        {item.organization} · {item.date}
                                    </div>
                                    <p className="mt-1 text-xs text-[#F1DDB5]/78">{item.description}</p>
                                </div>
                            </div>
                        ))}
                        {resumeHonors.map((h) => (
                            <div
                                key={h.id}
                                className="rounded-[16px] border border-[#F1DDB5]/16 bg-[#F1DDB5]/6 p-4 text-xs leading-relaxed text-[#F1DDB5]/85"
                            >
                                <Sparkles size={14} className="mr-1.5 inline text-[#F4CF57]" />
                                {h.text}
                            </div>
                        ))}
                    </div>
                    {certificates.length > 0 && (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 pt-2">
                            {certificates.slice(0, 6).map((cert) => (
                                <a
                                    key={cert.id}
                                    href={cert.image}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group overflow-hidden rounded-[14px] border border-[#F1DDB5]/18 bg-[#19162D] p-2 transition-colors hover:border-[#F4CF57]"
                                >
                                    <img
                                        src={cert.image}
                                        alt={cert.title || 'Certificate'}
                                        className="aspect-[4/3] w-full rounded-[10px] object-cover"
                                        loading="lazy"
                                    />
                                    <div className="mt-1.5 truncate text-[11px] font-medium text-[#F1DDB5]">
                                        {cert.title}
                                    </div>
                                </a>
                            ))}
                        </div>
                    )}
                </section>

                {/* 6. CONTACT */}
                <section
                    id="contact"
                    className="rounded-[28px] border border-[#FFFAF0]/15 bg-[#1C1A3D]/68 p-6 sm:p-8 backdrop-blur-xl space-y-5"
                >
                    <div>
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4CF57]">
                            Platform 06 · Signal Overlook
                        </span>
                        <h2 className="mt-1 text-2xl font-semibold text-[#F1DDB5]">Send a Postcard</h2>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2">
                        <div className="space-y-3 text-sm">
                            <p className="text-[#F1DDB5]/80">
                                Direct dispatch from Reader View or switch back to the 3D Planet Express to watch the origami postcard take flight.
                            </p>
                            <a
                                href={`mailto:${email}`}
                                className="flex items-center gap-2.5 rounded-[14px] border border-[#F1DDB5]/18 bg-[#F1DDB5]/6 px-4 py-3 text-xs text-[#F1DDB5] hover:border-[#F4CF57]"
                            >
                                <Mail size={15} className="text-[#F4CF57]" />
                                <span>{email}</span>
                            </a>
                            <a
                                href={`tel:${phone.replace(/\s+/g, '')}`}
                                className="flex items-center gap-2.5 rounded-[14px] border border-[#F1DDB5]/18 bg-[#F1DDB5]/6 px-4 py-3 text-xs text-[#F1DDB5] hover:border-[#F4CF57]"
                            >
                                <Phone size={15} className="text-[#F4CF57]" />
                                <span>{phone}</span>
                            </a>
                        </div>

                        <form onSubmit={handleSendMessage} className="space-y-3">
                            <input
                                type="text"
                                required
                                placeholder="Your name"
                                value={msgForm.name}
                                onChange={(e) => setMsgForm({ ...msgForm, name: e.target.value })}
                                className="w-full rounded-[12px] border border-[#F1DDB5]/22 bg-[#19162D]/60 px-3.5 py-2.5 text-xs text-[#F1DDB5] placeholder:text-[#F1DDB5]/45 focus:border-[#F4CF57] focus:outline-none"
                            />
                            <input
                                type="email"
                                required
                                placeholder="your@email.com"
                                value={msgForm.email}
                                onChange={(e) => setMsgForm({ ...msgForm, email: e.target.value })}
                                className="w-full rounded-[12px] border border-[#F1DDB5]/22 bg-[#19162D]/60 px-3.5 py-2.5 text-xs text-[#F1DDB5] placeholder:text-[#F1DDB5]/45 focus:border-[#F4CF57] focus:outline-none"
                            />
                            <textarea
                                rows={3}
                                required
                                placeholder="Write your message..."
                                value={msgForm.message}
                                onChange={(e) => setMsgForm({ ...msgForm, message: e.target.value })}
                                className="w-full resize-none rounded-[12px] border border-[#F1DDB5]/22 bg-[#19162D]/60 px-3.5 py-2.5 text-xs text-[#F1DDB5] placeholder:text-[#F1DDB5]/45 focus:border-[#F4CF57] focus:outline-none"
                            />
                            {msgStatus === 'success' && (
                                <p className="text-xs font-medium text-[#9CC45A]">
                                    Postcard stamped & delivered!
                                </p>
                            )}
                            {msgStatus === 'error' && (
                                <p className="text-xs text-[#EE8AA8]">
                                    Could not dispatch message — please email directly.
                                </p>
                            )}
                            <button
                                type="submit"
                                disabled={msgStatus === 'sending'}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F1DDB5] px-5 py-2.5 text-xs font-semibold text-[#19162D] hover:bg-[#FFFAF0] disabled:opacity-60"
                            >
                                <Send size={14} />
                                <span>{msgStatus === 'sending' ? 'Posting...' : 'Stamp & Send Postcard'}</span>
                            </button>
                        </form>
                    </div>
                </section>
            </main>
        </div>
    );
};

export default WorldTextPage;
