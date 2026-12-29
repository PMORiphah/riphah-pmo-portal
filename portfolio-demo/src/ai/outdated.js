/** The briefing was written in the morning. When a visitor has changed a project since, it would contradict the dashboard above it. */
export const outdated = (row, tables) => { const at = Date.parse(row.created_at); return (tables.projects || []).some((p) => Date.parse(p.updated_at) > at); };
