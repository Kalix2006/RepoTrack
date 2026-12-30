import type { Adjudicator, Room, RoomType } from '../types';

/**
 * Normalizes raw venue strings from the Master File into canonical room codes.
 * Examples:
 *   "CG107(Lab3)"    -> "CG107 (Lab 3)"
 *   "CG107(Lab 3)"   -> "CG107 (Lab 3)"
 *   "CG111/(Lab 1)"  -> "CG111 (Lab 1)"
 *   "CG115\n\n\n"    -> "CG115"
 */
export function normalizeVenueCode(raw: string): string {
  const collapsed = raw.replace(/\s+/g, ' ').trim();
  if (!collapsed) return 'UNASSIGNED';

  // Normalize "CG111/(Lab 1)" or "CG107(Lab3)" -> "CG111 (Lab 1)", "CG107 (Lab 3)"
  const labMatch = collapsed.match(/^([A-Z0-9]+)\s*\/?\s*\(\s*Lab\s*(\d+)\s*\)$/i);
  if (labMatch) {
    return `${labMatch[1].toUpperCase()} (Lab ${labMatch[2]})`;
  }

  return collapsed.toUpperCase();
}

export function inferRoomType(code: string): RoomType {
  return /\(Lab\s*\d+\)/i.test(code) ? 'lab' : 'classroom';
}

export function roomIdForCode(code: string): string {
  return `room-${code.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`;
}

export function adjudicatorEmailForRoom(code: string): string {
  const slug = code.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/(^\.|\.$)/g, '');
  return `adj.${slug}@repotrack.local`;
}

/**
 * Builds canonical Room[] and placeholder Adjudicator[] from raw venue strings.
 */
export function buildRoomsAndAdjudicators(
  rawVenues: Iterable<string>,
  passwordHash: string,
  createdAt: string,
): { rooms: Room[]; adjudicators: Adjudicator[] } {
  const seen = new Map<string, Room>();
  for (const raw of rawVenues) {
    const code = normalizeVenueCode(raw);
    if (!seen.has(code)) {
      seen.set(code, {
        id: roomIdForCode(code),
        code,
        roomType: inferRoomType(code),
        createdAt,
      });
    }
  }

  const rooms = Array.from(seen.values()).sort((a, b) => a.code.localeCompare(b.code));
  const adjudicators: Adjudicator[] = rooms.map((room, idx) => ({
    id: `adj-${String(idx + 1).padStart(3, '0')}`,
    name: `Adjudicator (${room.code})`,
    email: adjudicatorEmailForRoom(room.code),
    roomId: room.id,
    roomCode: room.code,
    passwordHash,
    isActive: true,
    createdAt,
  }));

  return { rooms, adjudicators };
}
