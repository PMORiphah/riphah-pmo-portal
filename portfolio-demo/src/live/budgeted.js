// "Budgeted" or not: the portal knows two project types; a visitor's own ones ("Refit", "New store") count as budgeted unless they say
// otherwise ("Non-budgeted", "Unbudgeted", "Not in budget"). A file of its own: the budget pictures use it too.
export const isBudgeted = (p) => !/\bnon\b|\bun-?budgeted\b|\bnot (?:in )?budget/i.test(p?.project_type || "");
