import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    X,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    ExternalLink,
    ArrowUpRight,
    FileText,
    Mail,
    Phone,
    Send,
    Award,
    Code2,
    Sparkles,
    Minimize2,
    Github,
    Linkedin,
    Instagram,
    GraduationCap,
    Images,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useResume } from '../../context/ResumeContext';
import { STATIONS } from '../../utils/worldGeometry';
import { db } from '../../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const aboutTimeline = [
    {
        year: 'Nov 2026 – Present',
        title: 'Google Student Ambassador, VEMSTACK & Lovmi Intern',
        desc: 'Hosting Gemini AI sessions (Game On Night) at KL University, founding MSME studio VEMSTACK (vemstack.in), and interning at Lovmi Private Limited.',
    },
    {
        year: 'Jun – Nov 2026',
        title: 'SAMYAK 2026 Web Chief, APRAMEYA & Rubicorn Intern',
        desc: 'President of 23-member APRAMEYA AI Club, Chief – Website & Drafting for klsamyak.in, built klfocus.in, and interned at Rubicorn Technologies.',
    },
    {
        year: 'Sep 2025 – May 2026',
        title: 'SimpleTasks Founder & Design Leadership',
        desc: 'Shipped SimpleTasks (400+ users on Amazon Appstore; KL University 2026 Magazine feature & Dean recognition); FOCUS & Abhi Entertainment Designer.',
    },
    {
        year: '2024 – 2025',
        title: 'B.Tech CSE Entry & RPA Tech Club',
        desc: 'Started B.Tech CSE at KL University (9.52 CGPA) after Narayana Junior College; built rpa-club.web.app as Web Administrator.',
    },
];

const skillClusters = [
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

const ProjectMiniCard = ({ project }) => {
    const [expanded, setExpanded] = useState(false);

    return (
        <div className="rounded-[18px] border border-[#F1DDB5]/16 bg-[#F1DDB5]/6 p-3.5 transition-colors hover:border-[#F4CF57]/40 hover:bg-[#F1DDB5]/10">
            <div className="flex gap-3">
                <img
                    src={project.image?.trim() ? project.image : '/uday-portrait.png'}
                    alt={project.title}
                    onError={(e) => {
                        if (!e.currentTarget.src.endsWith('/uday-portrait.png')) {
                            e.currentTarget.src = '/uday-portrait.png';
                        }
                    }}
                    className="h-14 w-20 shrink-0 rounded-[12px] border border-[#F1DDB5]/15 bg-[#19162D] object-cover"
                    loading="lazy"
                />
                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                        <h3 className="truncate text-sm font-semibold text-[#F1DDB5]">
                            {project.title}
                        </h3>
                        {project.level && (
                            <span className="shrink-0 rounded-full border border-[#F1DDB5]/20 bg-[#F1DDB5]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#F4CF57]">
                                {project.level}
                            </span>
                        )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#F1DDB5]/72">
                        {project.description}
                    </p>
                </div>
            </div>

            {/* Expandable Case Study Disclosure */}
            {(project.problem || project.solution || project.outcome) && (
                <div className="mt-2.5">
                    <button
                        type="button"
                        onClick={() => setExpanded((v) => !v)}
                        aria-expanded={expanded}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#F1DDB5]/10 px-3 py-1 text-[11px] font-semibold text-[#F1DDB5] transition-colors hover:bg-[#F1DDB5]/20"
                    >
                        <span>Case Study</span>
                        <ChevronDown
                            size={12}
                            className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                        />
                    </button>
                    {expanded && (
                        <div className="mt-2 space-y-1.5 rounded-[12px] border border-[#F1DDB5]/12 bg-[#19162D]/55 p-2.5 text-xs text-[#F1DDB5]/80">
                            {project.problem && (
                                <p>
                                    <strong className="text-[#F4CF57]">Problem: </strong>
                                    {project.problem}
                                </p>
                            )}
                            {project.solution && (
                                <p>
                                    <strong className="text-[#F4CF57]">Solution: </strong>
                                    {project.solution}
                                </p>
                            )}
                            {project.outcome && (
                                <p>
                                    <strong className="text-[#F4CF57]">Outcome: </strong>
                                    {project.outcome}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}

            <div className="mt-2.5 flex items-center justify-between border-t border-[#F1DDB5]/12 pt-2">
                <Link
                    to={`/project/${project.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#F4CF57] hover:underline underline-offset-2"
                >
                    <span>Full Project Page</span>
                    <ArrowUpRight size={12} />
                </Link>
                {project.liveLink && (
                    <a
                        href={project.liveLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#F1DDB5]/80 hover:text-[#F1DDB5]"
                    >
                        <span>Live App</span>
                        <ExternalLink size={11} />
                    </a>
                )}
            </div>
        </div>
    );
};

const INTEREST_CHIPS = [
    'Prompt Engineering',
    'AWS & Terraform',
    'Full-Stack React',
    'Gemini AI Sessions',
    '3D WebGL Worlds',
    'Studio Branding (VEMSTACK)',
];

const StationOverlayCard = ({
    stationIndex,
    isOpen,
    onClose,
    onPrevStation,
    onNextStation,
    onPostcardSent,
    gameMode,
    isStationInDockRange,
    isVisited,
}) => {
    const { data } = useData() || {};
    const { resumeData: resume } = useResume() || {};

    const station = STATIONS[stationIndex] || STATIONS[0];
    const [msgForm, setMsgForm] = useState({ name: '', email: '', message: '' });
    const [msgStatus, setMsgStatus] = useState('idle');
    const [selectedSkill, setSelectedSkill] = useState(null);
    const [lightboxIdx, setLightboxIdx] = useState(null);

    const projects = (data?.projects || []).filter((p) => p && p.status !== 'draft');
    const achievements = data?.achievements || [];
    const resumeHonors = (resume?.achievements || []).filter((a) => a && a.visible !== false);
    const educationList = (resume?.education || []).filter((edu) => edu && edu.visible !== false);
    const certificates = (data?.certificates || []).filter((c) => c && c.image && c.status !== 'draft');

    // Collect curated gallery media items for the Honors Lightbox
    const galleryItems = [
        ...certificates.map((c) => ({
            id: `cert-${c.id}`,
            src: c.image,
            title: c.title || 'Certification',
            subtitle: c.issuer || 'Verified Credential',
        })),
        ...projects
            .filter((p) => p.image?.trim())
            .slice(0, 6)
            .map((p) => ({
                id: `proj-${p.id}`,
                src: p.image,
                title: p.title,
                subtitle: p.level || 'Featured Project',
            })),
    ].slice(0, 6);

    // Match projects using the selected skill chip
    const matchingSkillProjects = selectedSkill
        ? projects.filter((p) => {
              const norm = selectedSkill.toLowerCase().replace(/\(.*?\)/g, '').trim();
              const tokens = norm.split(/[/,\s]+/).filter((t) => t.length >= 2);
              const haystack = `${p.title || ''} ${p.description || ''} ${
                  Array.isArray(p.tech) ? p.tech.join(' ') : ''
              } ${Array.isArray(p.tags) ? p.tags.join(' ') : ''}`.toLowerCase();
              return tokens.some((tk) => haystack.includes(tk));
          })
        : [];

    const handleSendMessage = async (e) => {
        e.preventDefault();
        const name = msgForm.name.trim();
        const email = msgForm.email.trim();
        const message = msgForm.message.trim();
        if (!name || !email || !message) return;

        setMsgStatus('sending');
        try {
            await addDoc(collection(db, 'messages'), {
                name,
                email,
                message: `[Postcard via 3D Planet Express]\n${message}`,
                timestamp: serverTimestamp(),
                read: false,
                createdAt: new Date().toISOString(),
            });
            setMsgStatus('success');
            setMsgForm({ name: '', email: '', message: '' });
            if (onPostcardSent) onPostcardSent();
        } catch (err) {
            console.error('3D Postcard error:', err);
            setMsgStatus('error');
        }
    };

    if (!isOpen) {
        return null;
    }

    const email = data?.contact?.email || resume?.header?.email || 'udaykiranvempati123@gmail.com';
    const phone = data?.contact?.phone || resume?.header?.phone || '+91 81858 92753';
    const nextStation = STATIONS[(stationIndex + 1) % STATIONS.length];

    return (
        <aside
            aria-label={`${station.section} Station Card`}
            className="fixed bottom-0 left-0 right-0 z-50 flex max-h-[72dvh] flex-col overflow-hidden rounded-t-[28px] border border-[#FFFAF0]/16 bg-[#1C1A3D]/78 text-[#F1DDB5] shadow-[0_20px_60px_rgba(25,22,45,0.8),inset_0_1px_0_rgba(255,250,240,0.28)] backdrop-blur-xl sm:bottom-24 sm:left-auto sm:right-6 sm:top-20 sm:max-h-[calc(100vh-12rem)] sm:w-[410px] sm:rounded-[32px]"
        >
            {/* Card Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#F1DDB5]/14 px-5 py-4">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4CF57]">
                            Platform {station.code} · {station.section}
                        </span>
                        {gameMode && (
                            <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${
                                    isVisited
                                        ? 'bg-[#6A9A3E]/25 text-[#9CC45A] border border-[#9CC45A]/35'
                                        : isStationInDockRange
                                            ? 'bg-[#F4CF57]/25 text-[#F4CF57] border border-[#F4CF57]/45 animate-pulse'
                                            : 'bg-[#F1DDB5]/10 text-[#F1DDB5]/60'
                                }`}
                            >
                                {isVisited ? '✓ Lantern Lit' : isStationInDockRange ? 'In Zone' : 'Drive Here'}
                            </span>
                        )}
                    </div>
                    <h2 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-[#F1DDB5]">
                        {station.name}
                    </h2>
                    <p className="text-xs text-[#F1DDB5]/68">{station.biome}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        title="Minimize panel to inspect 3D globe"
                        className="rounded-full p-1.5 text-[#F1DDB5]/70 transition-colors hover:bg-[#F1DDB5]/12 hover:text-[#F1DDB5]"
                    >
                        <Minimize2 size={16} />
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        title="Close"
                        className="rounded-full p-1.5 text-[#F1DDB5]/70 transition-colors hover:bg-[#F1DDB5]/12 hover:text-[#F1DDB5]"
                    >
                        <X size={16} />
                    </button>
                </div>
            </div>

            {/* Scrollable Station Content */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                {/* 1. HOME */}
                {station.id === 'home' && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-3.5 rounded-[18px] border border-[#F1DDB5]/14 bg-[#F1DDB5]/6 p-3.5">
                            <img
                                src="/uday-blazer.png"
                                alt="Uday Kiran Vempati"
                                className="h-16 w-16 shrink-0 rounded-[14px] border border-[#F1DDB5]/25 bg-[#4A2547]/50 object-cover object-top"
                            />
                            <div>
                                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F4CF57]">
                                    Station 01 · Origin
                                </div>
                                <div className="text-base font-semibold text-[#F1DDB5]">
                                    Uday Kiran Vempati
                                </div>
                                <div className="text-xs text-[#F1DDB5]/75">
                                    Google Student Ambassador · Founder, VEMSTACK · KL University
                                </div>
                            </div>
                        </div>

                        <p className="text-sm leading-relaxed text-[#F1DDB5]/82">
                            {data?.hero?.intro ||
                                'I bring software engineering and visual design together to ship useful products that feel clear from the very first click.'}
                        </p>

                        <div className="grid grid-cols-3 gap-2">
                            <div className="rounded-[14px] border border-[#F1DDB5]/14 bg-[#F1DDB5]/6 p-2.5 text-center">
                                <div className="text-base font-bold text-[#F4CF57]">9.52</div>
                                <div className="font-mono text-[10px] uppercase text-[#F1DDB5]/65">CGPA</div>
                            </div>
                            <div className="rounded-[14px] border border-[#F1DDB5]/14 bg-[#F1DDB5]/6 p-2.5 text-center">
                                <div className="text-base font-bold text-[#F4CF57]">400+</div>
                                <div className="font-mono text-[10px] uppercase text-[#F1DDB5]/65">Users</div>
                            </div>
                            <div className="rounded-[14px] border border-[#F1DDB5]/14 bg-[#F1DDB5]/6 p-2.5 text-center">
                                <div className="text-base font-bold text-[#F4CF57]">{projects.length || 11}</div>
                                <div className="font-mono text-[10px] uppercase text-[#F1DDB5]/65">Builds</div>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                            <Link
                                to="/resume"
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#F1DDB5] px-4 py-2 text-xs font-semibold text-[#19162D] transition-colors hover:bg-[#FFFAF0]"
                            >
                                <FileText size={14} />
                                <span>Resume</span>
                            </Link>
                            <a
                                href="https://vemstack.in"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#F1DDB5]/25 bg-[#F1DDB5]/8 px-3.5 py-2 text-xs font-medium text-[#F1DDB5] hover:bg-[#F1DDB5]/16"
                            >
                                <ExternalLink size={14} />
                                <span>VEMSTACK</span>
                            </a>
                            <a
                                href={data?.contact?.github && data.contact.github !== 'https://github.com/' ? data.contact.github : 'https://github.com/uday30380'}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#F1DDB5]/25 bg-[#F1DDB5]/8 px-3.5 py-2 text-xs font-medium text-[#F1DDB5] hover:bg-[#F1DDB5]/16"
                            >
                                <Github size={14} />
                                <span>GitHub</span>
                            </a>
                            <a
                                href={data?.contact?.linkedin && data.contact.linkedin !== 'https://linkedin.com/' ? data.contact.linkedin : 'https://www.linkedin.com/in/udaykiran-vempati'}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#F1DDB5]/25 bg-[#F1DDB5]/8 px-3.5 py-2 text-xs font-medium text-[#F1DDB5] hover:bg-[#F1DDB5]/16"
                            >
                                <Linkedin size={14} />
                                <span>LinkedIn</span>
                            </a>
                        </div>
                    </div>
                )}

                {/* 2. ABOUT */}
                {station.id === 'about' && (
                    <div className="space-y-4">
                        <p className="text-sm leading-relaxed text-[#F1DDB5]/84">
                            {data?.about?.text1 ||
                                "I'm a Computer Science student at KL University combining full-stack engineering with creative leadership — shipping mobile apps, leading student tech communities, and designing brand systems."}
                        </p>

                        <div className="space-y-3 border-l border-[#F4CF57]/45 pl-4">
                            {aboutTimeline.map((item, idx) => (
                                <div key={idx} className="relative">
                                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#F4CF57] ring-4 ring-[#1C1A3D]" />
                                    <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#F4CF57]">
                                        {item.year}
                                    </div>
                                    <div className="text-sm font-semibold text-[#F1DDB5]">
                                        {item.title}
                                    </div>
                                    <p className="text-xs leading-relaxed text-[#F1DDB5]/72">
                                        {item.desc}
                                    </p>
                                </div>
                            ))}
                        </div>

                        {/* Education Cards */}
                        <div className="rounded-[18px] border border-[#F1DDB5]/15 bg-[#F1DDB5]/6 p-3.5 space-y-2.5">
                            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F4CF57]">
                                <GraduationCap size={14} />
                                <span>Education</span>
                            </div>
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
                                    className="rounded-[12px] border border-[#F1DDB5]/12 bg-[#19162D]/45 p-2.5 text-xs"
                                >
                                    <div className="flex items-start justify-between gap-2 font-semibold text-[#F1DDB5]">
                                        <span>{edu.institution}</span>
                                        {(edu.startYear || edu.endYear) && (
                                            <span className="shrink-0 font-mono text-[10px] text-[#F4CF57]">
                                                {edu.startYear}
                                                {edu.endYear ? `–${edu.endYear}` : ''}
                                            </span>
                                        )}
                                    </div>
                                    {edu.degree && (
                                        <div className="mt-0.5 text-[11px] text-[#F1DDB5]/75">{edu.degree}</div>
                                    )}
                                    {edu.score && (
                                        <div className="mt-1 inline-block rounded-full bg-[#F4CF57]/18 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#F4CF57]">
                                            {edu.scoreLabel || 'Score'}: {edu.score}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Interests Chips */}
                        <div>
                            <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F1DDB5]/65">
                                Focus & Interests
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {INTEREST_CHIPS.map((chip) => (
                                    <span
                                        key={chip}
                                        className="rounded-full border border-[#F1DDB5]/18 bg-[#F1DDB5]/8 px-2.5 py-1 text-[11px] font-medium text-[#F1DDB5]/88"
                                    >
                                        {chip}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* 3. PROJECTS */}
                {station.id === 'projects' && (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-[#F1DDB5]/70">
                            <span>{projects.length} Shipped Projects</span>
                            <Link to="/#work" className="inline-flex items-center gap-1 text-[#F4CF57] hover:underline">
                                Full Grid <ArrowUpRight size={12} />
                            </Link>
                        </div>

                        <div className="space-y-2.5">
                            {projects.map((project) => (
                                <ProjectMiniCard key={project.id} project={project} />
                            ))}
                        </div>
                    </div>
                )}

                {/* 4. SKILLS */}
                {station.id === 'skills' && (
                    <div className="space-y-3">
                        <p className="text-xs leading-relaxed text-[#F1DDB5]/78">
                            Tap any skill pill to highlight real projects where it is deployed.
                        </p>

                        {skillClusters.map((cluster) => (
                            <div
                                key={cluster.title}
                                className="rounded-[18px] border border-[#F1DDB5]/14 bg-[#F1DDB5]/6 p-3.5"
                            >
                                <div className="mb-2 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F4CF57]">
                                    <Code2 size={14} />
                                    <span>{cluster.title}</span>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {cluster.items.map((skill) => {
                                        const isPressed = selectedSkill === skill;
                                        return (
                                            <button
                                                key={skill}
                                                type="button"
                                                aria-pressed={isPressed}
                                                onClick={() => setSelectedSkill(isPressed ? null : skill)}
                                                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                                                    isPressed
                                                        ? 'border-[#F4CF57] bg-[#F4CF57] text-[#19162D] font-semibold'
                                                        : 'border-[#F1DDB5]/20 bg-[#F1DDB5]/10 text-[#F1DDB5] hover:border-[#F4CF57]/60 hover:bg-[#F1DDB5]/18'
                                                }`}
                                            >
                                                {skill}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}

                        {selectedSkill && (
                            <div className="rounded-[16px] border border-[#F4CF57]/40 bg-[#19162D]/75 p-3.5 space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F4CF57]">
                                        Applied in · {selectedSkill}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedSkill(null)}
                                        className="text-[11px] text-[#F1DDB5]/65 hover:text-[#F1DDB5]"
                                    >
                                        Clear
                                    </button>
                                </div>
                                {matchingSkillProjects.length > 0 ? (
                                    <div className="space-y-1.5">
                                        {matchingSkillProjects.slice(0, 4).map((p) => (
                                            <div
                                                key={p.id}
                                                className="flex items-center justify-between gap-2 rounded-[10px] bg-[#F1DDB5]/8 px-2.5 py-1.5 text-xs"
                                            >
                                                <span className="truncate font-medium text-[#F1DDB5]">{p.title}</span>
                                                {(p.liveLink || p.githubLink) && (
                                                    <a
                                                        href={p.liveLink || p.githubLink}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="shrink-0 text-[#F4CF57] hover:underline"
                                                    >
                                                        <ExternalLink size={12} />
                                                    </a>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-[#F1DDB5]/72">
                                        Core stack skill integrated across portfolio builds & coursework.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* 5. HONORS */}
                {station.id === 'honors' && (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-[#F1DDB5]/70">
                            <span>Awards & Recognition</span>
                            <Link to="/honors" className="inline-flex items-center gap-1 text-[#F4CF57] hover:underline">
                                All Honors <ArrowUpRight size={12} />
                            </Link>
                        </div>

                        <div className="space-y-2.5">
                            {achievements.slice(0, 4).map((item) => (
                                <div
                                    key={item.id}
                                    className="rounded-[16px] border border-[#F4CF57]/22 bg-[#F4CF57]/8 p-3"
                                >
                                    <div className="flex items-start gap-2.5">
                                        <Award size={16} className="mt-0.5 shrink-0 text-[#F4CF57]" />
                                        <div>
                                            <div className="text-xs font-semibold text-[#F1DDB5]">
                                                {item.title}
                                            </div>
                                            <div className="font-mono text-[10px] text-[#F4CF57]">
                                                {item.organization} · {item.date}
                                            </div>
                                            <p className="mt-1 line-clamp-2 text-xs text-[#F1DDB5]/72">
                                                {item.description}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {resumeHonors.slice(0, 2).map((h) => (
                                <div
                                    key={h.id}
                                    className="rounded-[14px] border border-[#F1DDB5]/14 bg-[#F1DDB5]/6 p-3 text-xs text-[#F1DDB5]/82"
                                >
                                    <Sparkles size={13} className="mr-1.5 inline text-[#F4CF57]" />
                                    {h.text}
                                </div>
                            ))}
                        </div>

                        {galleryItems.length > 0 && (
                            <div className="space-y-2 pt-1">
                                <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F1DDB5]/70">
                                    <Images size={13} className="text-[#F4CF57]" />
                                    <span>Visual Gallery ({galleryItems.length})</span>
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                    {galleryItems.map((item, idx) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => setLightboxIdx(idx)}
                                            className="group relative aspect-[4/3] overflow-hidden rounded-[12px] border border-[#F1DDB5]/18 bg-[#19162D] focus:outline-none focus:ring-2 focus:ring-[#F4CF57]"
                                        >
                                            <img
                                                src={item.src}
                                                alt={item.title}
                                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                loading="lazy"
                                            />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* 6. CONTACT (Postcard Flip Experience!) */}
                {station.id === 'contact' && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-2">
                            <a
                                href={`mailto:${email}`}
                                className="flex items-center gap-2.5 rounded-[14px] border border-[#F1DDB5]/15 bg-[#F1DDB5]/6 px-3.5 py-2.5 text-xs text-[#F1DDB5] hover:border-[#F4CF57]/50 hover:bg-[#F1DDB5]/12"
                            >
                                <Mail size={15} className="text-[#F4CF57] shrink-0" />
                                <span className="truncate">{email}</span>
                            </a>
                            <a
                                href={`tel:${phone.replace(/\s+/g, '')}`}
                                className="flex items-center gap-2.5 rounded-[14px] border border-[#F1DDB5]/15 bg-[#F1DDB5]/6 px-3.5 py-2.5 text-xs text-[#F1DDB5] hover:border-[#F4CF57]/50 hover:bg-[#F1DDB5]/12"
                            >
                                <Phone size={15} className="text-[#F4CF57] shrink-0" />
                                <span>{phone}</span>
                            </a>
                        </div>

                        {/* Interactive Postcard Container */}
                        <div className="perspective-[1400px]">
                            <div
                                className="relative transition-transform duration-700"
                                style={{
                                    transformStyle: 'preserve-3d',
                                    transform: msgStatus === 'success' ? 'rotateY(180deg)' : 'rotateY(0deg)',
                                }}
                            >
                                {/* Front Face: Postcard Form */}
                                <form
                                    onSubmit={handleSendMessage}
                                    className="space-y-2.5 rounded-[18px] border border-[#F1DDB5]/18 bg-[#F1DDB5]/7 p-4"
                                    style={{ backfaceVisibility: 'hidden' }}
                                >
                                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[#F4CF57]">
                                        <span>Send Postcard</span>
                                        <span>Air Mail · KLU</span>
                                    </div>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Your name"
                                        value={msgForm.name}
                                        onChange={(e) => setMsgForm({ ...msgForm, name: e.target.value })}
                                        className="w-full rounded-[12px] border border-[#F1DDB5]/20 bg-[#19162D]/55 px-3 py-2 text-xs text-[#F1DDB5] placeholder:text-[#F1DDB5]/45 focus:border-[#F4CF57] focus:outline-none"
                                    />
                                    <input
                                        type="email"
                                        required
                                        placeholder="your@email.com"
                                        value={msgForm.email}
                                        onChange={(e) => setMsgForm({ ...msgForm, email: e.target.value })}
                                        className="w-full rounded-[12px] border border-[#F1DDB5]/20 bg-[#19162D]/55 px-3 py-2 text-xs text-[#F1DDB5] placeholder:text-[#F1DDB5]/45 focus:border-[#F4CF57] focus:outline-none"
                                    />
                                    <textarea
                                        rows={3}
                                        required
                                        placeholder="Write a message..."
                                        value={msgForm.message}
                                        onChange={(e) => setMsgForm({ ...msgForm, message: e.target.value })}
                                        className="w-full resize-none rounded-[12px] border border-[#F1DDB5]/20 bg-[#19162D]/55 px-3 py-2 text-xs text-[#F1DDB5] placeholder:text-[#F1DDB5]/45 focus:border-[#F4CF57] focus:outline-none"
                                    />
                                    {msgStatus === 'error' && (
                                        <p className="text-[11px] text-[#EE8AA8]">
                                            Could not send postcard — please email directly.
                                        </p>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={msgStatus === 'sending'}
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F1DDB5] px-4 py-2.5 text-xs font-semibold text-[#19162D] transition-colors hover:bg-[#FFFAF0] disabled:opacity-60"
                                    >
                                        <Send size={13} />
                                        <span>{msgStatus === 'sending' ? 'Posting...' : 'Stamp & Send Postcard'}</span>
                                    </button>
                                </form>

                                {/* Back Face: Postmarked Stamp Confirmation */}
                                <div
                                    className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[18px] border border-[#F4CF57]/40 bg-[#19162D]/90 p-5 text-center"
                                    style={{
                                        backfaceVisibility: 'hidden',
                                        transform: 'rotateY(180deg)',
                                    }}
                                >
                                    <div className="flex h-20 w-20 -rotate-12 flex-col items-center justify-center rounded-full border-2 border-dashed border-[#F4CF57]/80 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#F4CF57] shadow-[inset_0_0_0_4px_rgba(244,207,87,0.12)]">
                                        <span>DISPATCH</span>
                                        <span>OK</span>
                                    </div>
                                    <div className="text-base font-semibold text-[#F1DDB5]">
                                        Postcard dispatched!
                                    </div>
                                    <p className="text-xs text-[#F1DDB5]/75">
                                        Your note has been delivered straight to Uday.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setMsgStatus('idle')}
                                        className="mt-1 text-xs font-semibold text-[#F4CF57] underline underline-offset-4"
                                    >
                                        Write another note
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-[#F1DDB5]/12 pt-3">
                            <Link
                                to="/resume"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4CF57] hover:underline"
                            >
                                <FileText size={13} />
                                <span>Open Full ATS Resume</span>
                            </Link>
                            <a
                                href="https://www.instagram.com/uday_kiran_30_/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-[#F1DDB5]/75 hover:text-[#F1DDB5]"
                            >
                                <Instagram size={13} />
                                <span>Instagram</span>
                            </a>
                        </div>
                    </div>
                )}
            </div>

            {/* Station Footer Navigation */}
            <div className="flex items-center justify-between gap-2 border-t border-[#F1DDB5]/14 bg-[#19162D]/50 px-5 py-3.5">
                <button
                    type="button"
                    onClick={onPrevStation}
                    className="inline-flex items-center gap-1 rounded-full border border-[#F1DDB5]/25 bg-[#F1DDB5]/10 px-3.5 py-2 text-xs font-semibold text-[#F1DDB5] transition-colors hover:bg-[#F1DDB5]/20"
                >
                    <ChevronLeft size={14} />
                    <span>Prev</span>
                </button>

                <span className="font-mono text-[11px] text-[#F1DDB5]/60">
                    {stationIndex + 1} / {STATIONS.length}
                </span>

                <button
                    type="button"
                    onClick={onNextStation}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F1DDB5] px-4 py-2 text-xs font-semibold text-[#19162D] transition-all hover:bg-[#FFFAF0]"
                >
                    <span>Next: {nextStation.section}</span>
                    <ChevronRight size={14} />
                </button>
            </div>

            {/* Fullscreen Lightbox Overlay for Gallery & Certificates */}
            {lightboxIdx !== null && galleryItems[lightboxIdx] && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={galleryItems[lightboxIdx].title}
                    onClick={() => setLightboxIdx(null)}
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-[#090814]/88 p-4 backdrop-blur-md"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative w-full max-w-2xl overflow-hidden rounded-[24px] border border-[#F1DDB5]/25 bg-[#1C1A3D] p-4 shadow-2xl"
                    >
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <div>
                                <div className="text-sm font-semibold text-[#F1DDB5]">
                                    {galleryItems[lightboxIdx].title}
                                </div>
                                <div className="font-mono text-[10px] uppercase tracking-wider text-[#F4CF57]">
                                    {galleryItems[lightboxIdx].subtitle}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setLightboxIdx(null)}
                                aria-label="Close gallery preview"
                                className="rounded-full p-1.5 text-[#F1DDB5]/80 hover:bg-[#F1DDB5]/15 hover:text-[#F1DDB5]"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <img
                            src={galleryItems[lightboxIdx].src}
                            alt={galleryItems[lightboxIdx].title}
                            className="max-h-[65vh] w-full rounded-[14px] bg-[#19162D] object-contain"
                        />

                        {galleryItems.length > 1 && (
                            <div className="mt-3 flex items-center justify-between">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setLightboxIdx(
                                            (lightboxIdx - 1 + galleryItems.length) % galleryItems.length
                                        )
                                    }
                                    className="inline-flex items-center gap-1 rounded-full border border-[#F1DDB5]/20 bg-[#F1DDB5]/10 px-3 py-1.5 text-xs text-[#F1DDB5] hover:bg-[#F1DDB5]/20"
                                >
                                    <ChevronLeft size={14} /> Prev
                                </button>
                                <span className="font-mono text-[11px] text-[#F1DDB5]/65">
                                    {lightboxIdx + 1} / {galleryItems.length}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setLightboxIdx((lightboxIdx + 1) % galleryItems.length)}
                                    className="inline-flex items-center gap-1 rounded-full border border-[#F1DDB5]/20 bg-[#F1DDB5]/10 px-3 py-1.5 text-xs text-[#F1DDB5] hover:bg-[#F1DDB5]/20"
                                >
                                    Next <ChevronRight size={14} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </aside>
    );
};

export default StationOverlayCard;
