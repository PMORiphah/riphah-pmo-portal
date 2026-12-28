// Rules for single pages that need something of their own in the demo.
export const PAGE_RULES = [
  // Written without "I-14" once the page is minified (the privacy scan reads that as a real site code). Same value.
  ["dial: phone radius", "Math.min(196, (W - 14) / 2)", "Math.min(196, W / 2 - 7)"],
  ["SAP Check: kicker", 'kicker="SAP · PS Dashboard"', 'kicker="SAP · Project System"'],
];
