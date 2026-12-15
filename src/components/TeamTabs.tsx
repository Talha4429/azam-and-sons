"use client";

import { useRef, useState } from "react";
import type { TeamMember } from "@/content/site";

export default function TeamTabs({ team }: { team: TeamMember[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeMember = team[activeIndex];

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
      return;
    }

    event.preventDefault();
    const nextIndex =
      event.key === "ArrowRight"
        ? (index + 1) % team.length
        : (index - 1 + team.length) % team.length;

    setActiveIndex(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  };

  if (!activeMember) {
    return null;
  }

  return (
    <div className="mt-6">
      <div
        role="tablist"
        aria-label="Our team"
        className="flex overflow-x-auto border-b border-gray-200 gap-2"
      >
        {team.map((member, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={member.name}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`team-tab-${index}`}
              aria-selected={isActive}
              aria-controls={`team-panel-${index}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveIndex(index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`shrink-0 px-4 py-3 text-left border-b-2 transition-colors focus:outline-none ${
                isActive
                  ? "border-brand text-brand bg-mist/60"
                  : "border-transparent text-navy hover:text-brand hover:bg-mist/30"
              }`}
            >
              <span className="block text-sm font-semibold">{member.name}</span>
              <span className="block text-xs text-steel mt-0.5">
                {member.role}
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`team-panel-${activeIndex}`}
        aria-labelledby={`team-tab-${activeIndex}`}
        className="mt-6 rounded-lg border border-gray-200 bg-mist p-6 sm:p-8"
      >
        <h3 className="font-heading text-2xl font-bold text-navy">
          {activeMember.name}
        </h3>
        <p className="mt-1 text-sm font-medium text-steel">
          {activeMember.role}
        </p>

        <div className="mt-5 space-y-2 text-sm">
          {activeMember.phones.map((phone) => (
            <div key={phone}>
              <a
                href={`tel:${phone.replace(/\s+/g, "")}`}
                className="text-navy hover:text-brand transition-colors"
              >
                {phone}
              </a>
            </div>
          ))}
          <div>
            <a
              href={`mailto:${activeMember.email}`}
              className="text-brand hover:text-brand-dark transition-colors"
            >
              {activeMember.email}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
