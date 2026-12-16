import React, { useEffect, useRef, useState } from 'react';

const words = ['Good', 'software', 'should', 'work', 'well', 'and', 'feel', 'clear.'];

const TaglineReveal = () => {
    const wordRefs = useRef([]);
    const [activeWords, setActiveWords] = useState(() => {
        if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return new Set(words.map((_, index) => index));
        }
        return new Set();
    });

    useEffect(() => {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion) {
            return undefined;
        }

        const observers = wordRefs.current.map((node, index) => {
            if (!node) return null;
            const observer = new IntersectionObserver(([entry]) => {
                if (entry.isIntersecting) {
                    setActiveWords((current) => new Set(current).add(index));
                    observer.unobserve(node);
                }
            }, { threshold: 0.1, rootMargin: '-20% 0px -40% 0px' });
            observer.observe(node);
            return observer;
        });

        return () => observers.forEach((observer) => observer?.disconnect());
    }, []);

    return (
        <section className="border-y border-[#DDE7E5] bg-white py-20 sm:py-28" aria-label="Guiding principle">
            <div className="mx-auto max-w-[1200px] px-6">
                <p className="section-eyebrow mb-7">How I think about building</p>
                <p className="max-w-[900px] text-4xl font-semibold leading-[1.12] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
                    {words.map((word, index) => (
                        <React.Fragment key={word}>
                            <span
                                ref={(node) => { wordRefs.current[index] = node; }}
                                className={`tagline-word ${activeWords.has(index) ? 'is-active' : ''}`}
                            >
                                {word}
                            </span>{' '}
                        </React.Fragment>
                    ))}
                </p>
            </div>
        </section>
    );
};

export default TaglineReveal;
