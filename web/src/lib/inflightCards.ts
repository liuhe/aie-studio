// Model: web.DevinPanel rule-481. A reconnect rebuilds the message list from
// Devin's sessions.db, which only holds *finished* assistant messages: a
// tool_call still running when the socket was recycled (typically an
// ask_user_question blocked on the user) is not in the DB yet, so a plain
// replace would drop its card while the server replays the pending form for
// it. Keep such in-flight tool cards from the previous list, in order, after
// the DB history; their later tool_call_update still finds them by toolCallId.
export type InflightCard = { role: string; toolCallId?: string; status?: string };

export function mergeInflightToolCards<T extends InflightCard>(built: T[], prev: readonly T[]): T[] {
  const known = new Set(built.filter((m) => m.role === 'tool').map((m) => m.toolCallId));
  const carry = prev.filter(
    (m) => m.role === 'tool' && (m.status === 'pending' || m.status === 'in_progress') && !known.has(m.toolCallId),
  );
  return carry.length === 0 ? built : [...built, ...carry];
}
