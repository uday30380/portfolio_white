import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { STATIONS } from '../../utils/worldGeometry';

const BOARD_LEN = 12;

const FlapCell = ({ char, index }) => {
    return (
        <span
            key={`${char}-${index}`}
            className="relative inline-flex h-[22px] w-[13px] sm:h-[29px] sm:w-[19px] items-center justify-center rounded-[4px] bg-[#252147] font-mono text-[10px] sm:text-[13px] font-semibold text-[#F1DDB5] shadow-[inset_0_1px_0_rgba(255,250,240,0.16)] overflow-hidden"
        >
            <span className="relative z-10 leading-none">{char}</span>
            {/* Mechanical center split hairline */}
            <span
                aria-hidden="true"
                className="pointer-events-none absolute left-0 right-0 top-1/2 z-20 h-[1px] bg-[#19162D]/90"
            />
        </span>
    );
};

const padBoard = (text) => {
    const clean = (text || '').toUpperCase().slice(0, BOARD_LEN);
    return clean.padEnd(BOARD_LEN, ' ').split('');
};

const SplitFlapBoard = ({ stationIndex, isMoving, gameMode, onPrev, onNext, onToggleCard }) => {
    const station = STATIONS[stationIndex] || STATIONS[0];
    const line1Text = isMoving
        ? `TO ${station.boardLabel}`
        : `${station.code} ${station.section}`;
    const line2Text = isMoving
        ? 'IN TRANSIT'
        : gameMode
            ? `PLAY ${station.name}`
            : station.name;

    const cellsRow1 = padBoard(line1Text);
    const cellsRow2 = padBoard(line2Text);

    return (
        <div
            className="pointer-events-auto fixed left-1/2 top-[58px] sm:top-4 z-40 flex -translate-x-1/2 items-center gap-1.5 sm:gap-2.5 rounded-[28px] border border-[#FFFAF0]/15 bg-[#1C1A3D]/65 p-1 sm:p-1.5 backdrop-blur-xl shadow-[0_16px_40px_rgba(25,22,45,0.55),inset_0_1px_0_rgba(255,250,240,0.22)]"
        >
            {/* Previous Station Chevron */}
            <button
                type="button"
                onClick={onPrev}
                aria-label="Previous station"
                title="Previous Station"
                className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-[#F1DDB5]/10 text-[#F1DDB5] transition-all hover:bg-[#F1DDB5]/20 active:scale-95"
            >
                <ChevronLeft size={18} />
            </button>

            {/* Two-Row Split-Flap Timetable */}
            <button
                type="button"
                onClick={onToggleCard}
                title="Toggle current station details"
                className="grid gap-1 rounded-[12px] px-1 py-0.5 text-left transition-colors hover:bg-[#F1DDB5]/8"
            >
                <div className="flex items-center gap-2">
                    <span className="hidden sm:inline-block w-9 font-mono text-[9px] font-semibold tracking-[0.14em] text-[#F1DDB5]/65">
                        STOP
                    </span>
                    <div className="flex gap-[2px]">
                        {cellsRow1.map((ch, idx) => (
                            <FlapCell key={`r1-${idx}-${ch}`} char={ch} index={idx} />
                        ))}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="hidden sm:inline-block w-9 font-mono text-[9px] font-semibold tracking-[0.14em] text-[#FFB347]">
                        {isMoving ? 'LIVE' : 'STAT'}
                    </span>
                    <div className="flex gap-[2px]">
                        {cellsRow2.map((ch, idx) => (
                            <FlapCell key={`r2-${idx}-${ch}`} char={ch} index={idx} />
                        ))}
                    </div>
                </div>
            </button>

            {/* Next Station Chevron */}
            <button
                type="button"
                onClick={onNext}
                aria-label="Next station"
                title="Next Station"
                className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-[#F1DDB5]/10 text-[#F1DDB5] transition-all hover:bg-[#F1DDB5]/20 active:scale-95"
            >
                <ChevronRight size={18} />
            </button>
        </div>
    );
};

export default SplitFlapBoard;

