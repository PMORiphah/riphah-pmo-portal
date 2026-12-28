// Reads PS report pages with the function's own code (supabase/functions/ps-intake/page.ts) in Deno, for the tests that run in Node.
// In: a JSON list of pages on standard input. Out: for each the report, or {error}.
import { readPage } from "../../supabase/functions/ps-intake/page.ts";
const pages = JSON.parse(await new Response(Deno.stdin.readable).text()) as string[];
console.log(JSON.stringify(pages.map((html) => { try { return readPage(html); } catch (e) { return { error: (e as Error).message }; } })));
