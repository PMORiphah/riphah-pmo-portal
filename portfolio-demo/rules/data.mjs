// Rules that go with the demo's data. Same form as in ../brand.mjs: [name, pattern, replacement].
export const DATA_RULES = [
  // Updates: a reply stands under the message it answers, and that message under the line of its own day. An answer given on a later
  // day therefore says its day as well ("14 Oct, 11:20"), or the time alone would read as if it had come on the day above.
  ["Updates: a reply knows the time of its message", "<CommentBubble key={r.id} T={T} comment={r} replies={[]}", "<CommentBubble key={r.id} T={T} comment={r} under={comment.created_at} replies={[]}"],
  ["Updates: the bubble takes it", "function CommentBubble({ T, comment, replies,", "function CommentBubble({ T, comment, under, replies,"],
  ["Updates: a later answer says its day", "{uClock(comment.created_at)}</span>", '{under && uDayKey(under) !== uDayKey(comment.created_at) ? `${uDayLabel(comment.created_at).replace(/^\\w{3},? (.*) \\d{4}$/, "$1")}, ${uClock(comment.created_at)}` : uClock(comment.created_at)}</span>'],
];
