// every picture by name (phoneCards.js says which card shows which)
import * as guest from "./scenesGuest.js";
import * as manager from "./scenesManager.js";
import * as pages from "./scenesPages.js";
import * as shared from "./scenesShared.js";

export const PICTURES = { ...shared, ...guest, ...pages, ...manager };
