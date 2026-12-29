/**
 * Seed data for Uday Kiran Vempati's Resume
 * Synced with LinkedIn Profile PDF (December 2026).
 */

export const initialResumeData = {
    header: {
        name: "UDAY KIRAN VEMPATI",
        degreeLine: "B.Tech Computer Science & Engineering (3rd year), K L University, Vaddeswaram, AP",
        phone: "+91 81858 92753",
        email: "udaykiranvempati123@gmail.com",
        linkedin: "linkedin.com/in/udaykiran-vempati",
        github: "github.com/uday30380",
        portfolio: "udaykiranportfolio.web.app"
    },
    profile: "B.Tech CSE student at KL University (CGPA 9.52), Google Student Ambassador (Gemini), and Founder of VEMSTACK & SimpleTasks (400+ users, Amazon Appstore; featured in KL University 2026 Magazine). Built klfocus.in & klsamyak.in; open to Web Developer internships.",
    education: [
        {
            id: "edu-1",
            institution: "K L University (KLEF)",
            location: "Vaddeswaram, AP",
            degree: "B.Tech, Computer Science & Engineering",
            startYear: "2024",
            endYear: "2028",
            endLabel: "(expected)",
            scoreLabel: "CGPA",
            score: "9.52 / 10",
            note: "(latest completed semester)",
            order: 1,
            visible: true
        },
        {
            id: "edu-2",
            institution: "Narayana Junior College",
            location: "Nidamanuru, AP",
            degree: "Intermediate (Class XII) · AP BIE",
            startYear: "",
            endYear: "",
            endLabel: "",
            scoreLabel: "Score",
            score: "947 / 1000",
            note: "(94.7%)",
            order: 2,
            visible: true
        },
        {
            id: "edu-3",
            institution: "Class X",
            location: "Andhra Pradesh",
            degree: "AP SSC",
            startYear: "",
            endYear: "",
            endLabel: "",
            scoreLabel: "Score",
            score: "488 / 600",
            note: "(81.33%)",
            order: 3,
            visible: true
        }
    ],
    projects: [
        {
            id: "proj-1",
            title: "SimpleTasks – productivity web & mobile app",
            role: "founder, full-stack",
            techStack: "Firebase, JavaScript, Cloud Hosting, Amazon Appstore",
            dates: "Sep 2025 – present",
            link: "simpletasks.online",
            bullets: [
                "Built and published a task & habit app with 400+ registered users on the Amazon Appstore; featured in KL University 2026 Magazine.",
                "Built an admin dashboard, automated daily engagement email pipeline, and earned recognition from the Dean of Academics (Feb 2026)."
            ],
            order: 1,
            visible: true
        },
        {
            id: "proj-2",
            title: "klfocus.in & klsamyak.in – university flagship websites",
            role: "lead & chief web",
            techStack: "React, Three.js, Firebase, Cloudflare",
            dates: "2026",
            link: "klsamyak.in",
            bullets: [
                "Built klfocus.in (React, Three.js, Firebase) and served as Chief – Website & Drafting for SAMYAK 2026 fest (Certificate of Appreciation)."
            ],
            order: 2,
            visible: true
        },
        {
            id: "proj-3",
            title: "Library Microservices System – cloud-deployed backend",
            role: "AWS",
            techStack: "Spring Boot, Eureka, API Gateway, JWT, Docker Compose, Terraform, AWS EC2",
            dates: "Nov 2026",
            link: "",
            bullets: [
                "Built microservices with Eureka discovery, single API gateway, JWT role-based auth, Docker Compose containers, and Terraform AWS infra."
            ],
            order: 3,
            visible: true
        }
    ],
    experience: [
        {
            id: "exp-1",
            role: "Google Student Ambassador (Gemini)",
            organisation: "Google Student Ambassadors (India) · GID 14346",
            mode: "campus",
            dates: "Nov 2026 – present",
            bullets: [
                "Host Gemini product trials (Game On Night with Gemini & Nano Banana) and campus AI sessions at KL University; run ambassador interviews."
            ],
            order: 1,
            visible: true
        },
        {
            id: "exp-2",
            role: "Full Stack Developer Intern",
            organisation: "Lovmi Private Limited",
            mode: "",
            dates: "Nov 2026 – present",
            bullets: [
                "Developing production full-stack web features, APIs, and responsive user interfaces."
            ],
            order: 2,
            visible: true
        },
        {
            id: "exp-3",
            role: "Founder",
            organisation: "VEMSTACK (vemstack.in)",
            mode: "",
            dates: "Nov 2026 – present",
            bullets: [
                "MSME-registered studio building websites, web apps, UI/UX, graphic design and AI automation for businesses."
            ],
            order: 3,
            visible: true
        },
        {
            id: "exp-4",
            role: "President",
            organisation: "APRAMEYA – AI & Autonomous Systems Club, KL University",
            mode: "",
            dates: "Oct 2026 – present",
            bullets: [
                "Lead a 23-member club; coordinated hands-on workshop \"Firebase Frenzy: Build & Deploy Live\" (Oct 2026)."
            ],
            order: 4,
            visible: true
        },
        {
            id: "exp-5",
            role: "Full Stack Developer Intern",
            organisation: "Rubicorn Technologies Pvt Ltd",
            mode: "",
            dates: "Jun 2026 – Aug 2026",
            bullets: [
                "Built and integrated full-stack web features during summer engineering internship."
            ],
            order: 5,
            visible: true
        },
        {
            id: "exp-6",
            role: "Internshala Student Partner & Chief – Website & Drafting (SAMYAK 2026)",
            organisation: "Internshala & K L University",
            mode: "",
            dates: "Sep 2026 – present",
            bullets: [
                "Led SAMYAK 2026 fest website (klsamyak.in) and campus Internshala Trainings campaigns."
            ],
            order: 6,
            visible: true
        },
        {
            id: "exp-7",
            role: "Graphic Designer & Web Administrator",
            organisation: "RPA Tech Club (rpa-club.web.app) & FOCUS KL University",
            mode: "",
            dates: "Jan 2024 – present",
            bullets: [
                "Built full-stack RPA Tech Club web platform with animations and backend workflows; lead creative design for FOCUS."
            ],
            order: 7,
            visible: true
        },
        {
            id: "exp-8",
            role: "Junior Graphic Designer",
            organisation: "Abhi Entertainment Studio",
            mode: "virtual",
            dates: "Nov 2025 – present",
            bullets: [
                "Create posters, thumbnails and brand visuals to tight deadlines."
            ],
            order: 8,
            visible: false
        },
        {
            id: "exp-9",
            role: "Graphic Design Intern",
            organisation: "InAmigos Foundation",
            mode: "remote",
            dates: "Jun 2025 – Jul 2025",
            bullets: [
                "Designed awareness and outreach creatives for a non-profit."
            ],
            order: 9,
            visible: false
        }
    ],
    achievements: [
        {
            id: "ach-1",
            text: "Certifications: Claude Code in Action; Advanced & Essentials Automation Certifications; Canva for Work; Code Red – Crack the Clinical Code; Google Cloud AI/Data Skill Badges (2026).",
            order: 1,
            visible: true
        },
        {
            id: "ach-2",
            text: "Adobe University Hackathon 2026 – cleared Round 1 assessment, reached Round 2 (Case Study on Brand Visibility).",
            order: 2,
            visible: true
        },
        {
            id: "ach-3",
            text: "L'Oréal Sustainability Challenge 2026 – cleared Sustainability Discovery Round with LoopLine (IoT sensing & AI SKU-sequencing).",
            order: 3,
            visible: true
        }
    ],
    skills: [
        {
            id: "skill-1",
            label: "Programming",
            items: "Java, JavaScript, HTML/CSS",
            order: 1,
            visible: true
        },
        {
            id: "skill-2",
            label: "Web",
            items: "React, Three.js, Vite, Tailwind CSS, REST APIs, Git & GitHub, responsive UI",
            order: 2,
            visible: true
        },
        {
            id: "skill-3",
            label: "Cloud & DevOps",
            items: "Firebase, Google Cloud, AWS (EC2, Docker Compose, Terraform), dashboards",
            order: 3,
            visible: true
        },
        {
            id: "skill-4",
            label: "AI & Automation",
            items: "Prompt Engineering, Gemini, Nano Banana, Claude Code, AI automation",
            order: 4,
            visible: true
        },
        {
            id: "skill-5",
            label: "Design",
            items: "Canva (Certified), Adobe tools, UI/UX design, branding",
            order: 5,
            visible: true
        },
        {
            id: "skill-6",
            label: "Strengths",
            items: "problem solving, leadership, communication, fast learner",
            order: 6,
            visible: true
        },
        {
            id: "skill-7",
            label: "Languages",
            items: "English (Professional), Telugu (Native), Korean (Elementary)",
            order: 7,
            visible: true
        }
    ],
    sectionOrder: ["profile", "education", "projects", "experience", "achievements", "skills"],
    sectionVisible: {
        profile: true,
        education: true,
        projects: true,
        experience: true,
        achievements: true,
        skills: true
    },
    updatedAt: "December 2026"
};
