// The credits (order 8.4a): Saule's song as it stands at the end of the summer (src/play/song.ts Song.verses()),
// and under it every line of docs/CREDITS.md, rolled up the screen after the last card and opened again from the
// title. Pure: it builds the roll's HTML from the file's text and the verses; the game imports the file
// (src/ui/credits-md.ts) and src/ui/front.ts shows it.

export interface CreditVerse { n: number; title: string; verse: readonly string[]; lines: readonly string[] }

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&quot;'));

/** A table's rule row (|---|---|): no words, not shown. */
export const isRule = (line: string): boolean => /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.includes('-');

/** What a line of the file says, without its markdown: headings, emphasis, code ticks and links as their text. */
export function plain(md: string): string {
  return md
    .replace(/^\s*#+\s*/, '')
    .replace(/\[([^\]]*)\]\(([^)]*)\)/g, '$1 ($2)')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .trim();
}

/** A table row's cells, each as plain text. */
export const cells = (line: string): string[] => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => plain(c));

/** The roll's insides. */
export function creditsHtml(md: string, verses: readonly CreditVerse[]): string {
  const song = verses
    .map((v) => `<div class="cr-verse"><h3>${esc(v.title)}</h3>${[...v.verse, ...v.lines].map((l) => `<p>${esc(l)}</p>`).join('')}</div>`)
    .join('');
  const out: string[] = [];
  let para: string[] = [];
  const flush = (): void => {
    if (para.length) out.push(`<p>${para.map((l) => esc(plain(l))).join('<br/>')}</p>`);
    para = [];
  };
  let head = true;
  for (const line of md.split('\n')) {
    if (!line.trim()) {
      flush();
      head = true;
      continue;
    }
    if (isRule(line)) continue;
    if (/^\s*#/.test(line)) {
      flush();
      out.push(`<h2>${esc(plain(line))}</h2>`);
      head = true;
      continue;
    }
    if (line.trim().startsWith('|')) {
      flush();
      const c = cells(line);
      // a table's first row is its head
      out.push(`<div class="cr-row${head ? ' head' : ''}">${c.map((x) => `<span>${esc(x)}</span>`).join('')}</div>`);
      head = false;
      continue;
    }
    head = true;
    para.push(line);
  }
  flush();
  return `<div class="cr-roll"><div class="kick">Saule's song</div>${song}<div class="cr-rule"></div>${out.join('')}
    <div class="thanks">Nalati Grasslands · thank you for riding</div></div><button data-a="close">Back</button>`;
}

export const CREDITS_CSS = `
.fr-credits { justify-content: flex-start; overflow-y: auto; background: rgba(10,8,14,0.94); padding: calc(var(--st) + 24px) 22px calc(var(--sb) + 24px); box-sizing: border-box; }
.fr-credits .cr-roll { max-width: 560px; margin: 0 auto; text-align: center; }
.fr-credits .kick { font: 700 10px/1 var(--f-ui); letter-spacing: 0.44em; text-transform: uppercase; color: var(--gold); margin-bottom: 18px; }
.fr-credits h2 { margin: 26px 0 10px; font: 600 22px/1.1 var(--f-title); color: #fff6dc; }
.fr-credits h3 { margin: 18px 0 6px; font: 600 15px/1.1 var(--f-title); color: #ffe9b0; }
.fr-credits p { margin: 4px auto; font: italic 500 14px/1.5 var(--f-title); opacity: 0.9; }
.fr-credits .cr-row { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 8px; text-align: left; font: 500 11px/1.4 var(--f-ui); padding: 6px 0; border-bottom: 1px solid rgba(255,240,206,0.12); overflow-wrap: anywhere; }
.fr-credits .cr-row.head { font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; opacity: 0.75; }
.fr-credits .cr-rule { height: 1px; background: rgba(230,199,128,0.4); margin: 28px auto; width: 60%; }
.fr-credits .thanks { margin: 30px 0 16px; font: 600 9.5px/1.5 var(--f-ui); letter-spacing: 0.24em; text-transform: uppercase; opacity: 0.6; }
`;
