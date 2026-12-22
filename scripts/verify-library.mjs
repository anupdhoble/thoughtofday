// Re-checks every "verified" quote in the library against its source book.
// Usage: npm run library:verify
import { readFileSync } from 'node:fs';
import { containsVerbatim, extractText } from '../src/lib/sourceText.ts';

const library = JSON.parse(readFileSync(new URL('../src/data/library.json', import.meta.url), 'utf8'));
const byRef = Map.groupBy(library, (q) => q.ref);
const queue = [...byRef.keys()];
const problems = [];

async function worker() {
  for (let ref = queue.pop(); ref; ref = queue.pop()) {
    const [repo, file] = ref.split('/');
    const url = `https://raw.githubusercontent.com/standardebooks/${repo}/master/src/epub/text/${file}.xhtml`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = extractText(await res.text());
      for (const q of byRef.get(ref)) if (!containsVerbatim(text, q.text)) problems.push(`Not found in ${ref}: ${q.text}`);
    } catch (error) {
      problems.push(`Could not read ${url}: ${error.message}`);
    }
  }
}

await Promise.all(Array.from({ length: 10 }, worker));
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`All ${library.length} quotes match their source, across ${byRef.size} chapters.`);
