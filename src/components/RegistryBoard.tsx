import type { CSSProperties } from 'react';
import { cn, summarizeTeamSubmissions } from '../lib/utils';
import type { Student, Submission, Team } from '../types';

interface RegistryBoardProps {
  teams: Team[];
  submissions: Submission[];
  /** Roster, used to roll each member's submission up into a team-level cell colour. */
  students: Pick<Student, 'id' | 'teamId'>[];
  totalSlots?: number;
  maxCells?: number;
  compact?: boolean;
  interactive?: boolean;
  onSelect?: (teamId: string) => void;
  showLegend?: boolean;
  className?: string;
}

interface CellState {
  team?: Team;
  state: 'empty' | 'idle' | 'pending' | 'verified' | 'changes_requested';
  label: string;
}

export function RegistryBoard({
  teams,
  submissions,
  students,
  totalSlots = 300,
  maxCells,
  compact = false,
  interactive = false,
  onSelect,
  showLegend = true,
  className,
}: RegistryBoardProps) {
  const cellsToRender = Math.min(totalSlots, maxCells ?? totalSlots);

  const cells: CellState[] = [];
  for (let index = 0; index < cellsToRender; index += 1) {
    const team = teams[index];
    if (!team) {
      cells.push({
        state: 'empty',
        label: `Slot ${String(index + 1).padStart(3, '0')} · Open`,
      });
      continue;
    }
    const summary = summarizeTeamSubmissions(team.id, submissions, students);
    const state = summary.status === 'not_submitted' ? 'idle' : summary.status;
    const awaiting = Math.max(0, summary.totalMembers - summary.submitted);
    const detail =
      summary.submitted === 0
        ? 'Awaiting repository'
        : summary.allVerified
          ? `All ${summary.totalMembers} repositories verified`
          : [
              `${summary.verified} verified`,
              `${summary.pending} in review`,
              summary.changes > 0 ? `${summary.changes} need changes` : null,
              awaiting > 0 ? `${awaiting} awaiting repo` : null,
            ]
              .filter(Boolean)
              .join(' · ');
    cells.push({
      team,
      state,
      label: `${team.teamCode} · ${team.teamName} · ${detail}`,
    });
  }

  return (
    <div className={cn('registry', className)}>
      <div
        className={cn('registry-board', compact && 'registry-board--compact')}
        role="group"
        aria-label={`Registry board: ${teams.length} of ${totalSlots} team slots filled`}
      >
        {cells.map((cell, index) => {
          const style = { '--cell-delay': `${Math.min(index * 6, 420)}ms` } as CSSProperties;
          if (cell.team && interactive && onSelect) {
            const team = cell.team;
            return (
              <button
                key={index}
                type="button"
                className={cn('registry-cell', `registry-cell--${cell.state}`)}
                style={style}
                title={cell.label}
                aria-label={`Open ${team.teamCode} ${team.teamName}`}
                onClick={() => onSelect(team.id)}
              />
            );
          }
          if (cell.team) {
            return (
              <span
                key={index}
                className={cn('registry-cell', `registry-cell--${cell.state}`)}
                style={style}
                title={cell.label}
                role="img"
                aria-label={cell.label}
              />
            );
          }
          return (
            <span
              key={index}
              className="registry-cell registry-cell--empty"
              style={style}
              title={cell.label}
              aria-hidden="true"
            />
          );
        })}
      </div>

      {showLegend ? (
        <div className="registry-legend" aria-label="Registry legend">
          <span className="registry-legend__item">
            <i className="registry-legend__dot registry-legend__dot--verified" />
            Verified
          </span>
          <span className="registry-legend__item">
            <i className="registry-legend__dot registry-legend__dot--pending" />
            In review
          </span>
          <span className="registry-legend__item">
            <i className="registry-legend__dot registry-legend__dot--changes" />
            Changes requested
          </span>
          <span className="registry-legend__item">
            <i className="registry-legend__dot registry-legend__dot--idle" />
            Awaiting repo
          </span>
          <span className="registry-legend__item">
            <i className="registry-legend__dot registry-legend__dot--empty" />
            Open slot
          </span>
        </div>
      ) : null}
    </div>
  );
}
