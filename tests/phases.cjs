// Plays the drawing, colouring and spotting activities, and opens every activity at its first and last phase.
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { chromium } = require('playwright');

const URL = 'http://127.0.0.1:4173/';
const SHOTS = 'artifacts/screenshots/';
const FREE_PLAY = ['Finger Paint', 'English Together', 'Phonics Together', 'Plant Lab', 'Ice, Water, Steam'];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
  mkdirSync(SHOTS, { recursive: true });
  const errors = [];

  /** A phone with a saved child; `open` unlocks every phase. */
  const phone = async (open = false) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
    await context.addInitScript(start => {
      if (localStorage.getItem('wonderkids:v2')) return;
      const ids = ['phonics', 'numberWords', 'reading', 'math', 'time', 'world', 'shapesColors', 'brain', 'guided', 'tots', 'challenge', 'lab', 'art', 'spot', 'mathPlus', 'grammar', 'science', 'geography', 'coding', 'sciLab', 'games'];
      localStorage.setItem('wonderkids:show-all', 'on');
      localStorage.setItem('wonderkids:v2', JSON.stringify({ id: 'mira', name: 'Mira', age: 4, avatar: '🦁', stickers: [], stats: {},
        startPhase: Object.fromEntries(ids.map(id => [id, start])) }));
    }, open ? 99 : 1);
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    page.on('pageerror', e => errors.push(e.message));
    // Stickers pop up as stars are earned; collect them as a child would.
    await page.addLocatorHandler(page.getByRole('dialog', { name: 'New sticker' }), () => page.getByRole('button', { name: 'Awesome!' }).click());
    await page.goto(URL);
    // Screens slide in from the side, so give the width a moment to settle.
    const fits = name => page.waitForFunction(() => [document.documentElement, ...document.querySelectorAll('#root > div')].every(e => e.scrollWidth <= innerWidth), null, { timeout: 2000 })
      .catch(() => assert.fail(`${name} is too wide`));
    return {
      page, fits,
      section: async title => { await page.locator('main button').filter({ has: page.getByRole('heading', { name: title, exact: true }) }).click(); await page.getByRole('heading', { name: 'Activities' }).waitFor(); },
      activity: title => page.locator('button').filter({ has: page.getByText(title, { exact: true }) }).click(),
      phase: n => page.locator(`[data-phase="${n}"]`).click(),
      back: () => page.getByRole('button', { name: 'Back', exact: true }).click(),
      /** From an activity back through its phase map, waiting for each screen to change. */
      toSection: async () => {
        await page.getByRole('button', { name: 'Back', exact: true }).click();
        await page.locator('[data-phase]').first().waitFor();
        await page.getByRole('button', { name: 'Back', exact: true }).click();
        await page.getByRole('heading', { name: 'Activities' }).waitFor();
      },
      shot: async name => { await fits(name); await page.screenshot({ path: `${SHOTS}${name}.jpg`, type: 'jpeg', quality: 88 }); },
      /** The stars saved for a phase (saved just after they appear on screen). */
      earned: (activity, index, stars) => page.waitForFunction(([a, i, n]) => JSON.parse(localStorage.getItem('wonderkids:v2')).phases?.[a]?.[i] === n, [activity, index, stars]),
    };
  };

  /** Trace the dots of the drawing on screen with the mouse. */
  const trace = async page => {
    await page.waitForTimeout(400);
    const box = await page.locator('[data-trace-draw]').boundingBox();
    const dots = await page.locator('[data-trace-draw]').evaluate(c => [...c.parentElement.querySelectorAll('circle[r="1.8"]')].map(d => [+d.getAttribute('cx'), +d.getAttribute('cy')]));
    let last;
    for (const [x, y] of dots) {
      const [px, py] = [box.x + (x / 200) * box.width, box.y + (y / 200) * box.height];
      if (last && Math.hypot(px - last[0], py - last[1]) > 25) { await page.mouse.up(); last = undefined; }
      await page.mouse.move(px, py);
      if (!last) await page.mouse.down();
      last = [px, py];
    }
    await page.mouse.up();
  };

  const tracing = async () => {
    const p = await phone();
    await p.section('Art Studio');
    await p.shot('art-studio');
    await p.activity('Trace & Draw');
    assert.ok(await p.page.locator('[data-phase="2"]').isDisabled(), 'phase 2 starts locked');
    await p.shot('phase-map');
    await p.phase(1);
    for (let i = 0; i < 3; i++) {
      await trace(p.page);
      await p.page.getByRole('button', { name: /Next ➜|Finish/ }).click();
    }
    await p.page.getByRole('button', { name: 'Next phase ➜' }).click();
    await p.page.getByText('Phase 2 of').waitFor();
    await p.earned('art/trace', 0, 3);
    await p.back();
    assert.ok(await p.page.locator('[data-phase="2"]').isEnabled(), 'phase 2 is open now');
    await p.page.reload();
    await p.earned('art/trace', 0, 3);

    const all = await phone(true);
    await all.section('Art Studio');
    await all.activity('Trace & Draw');
    await all.phase(9);
    await all.page.waitForTimeout(400);
    await all.shot('trace-picture');
    await trace(all.page);
    await all.page.getByRole('button', { name: 'Next ➜' }).waitFor();
    await all.page.waitForTimeout(700);
    await all.shot('trace-picture-done');
  };

  const colouring = async () => {
    const p = await phone(true);
    await p.section('Art Studio');
    await p.activity('Colouring Book');
    await p.shot('colouring-map');
    await p.phase(13);
    await p.page.locator('[data-part]').first().waitFor();
    const parts = await p.page.locator('[data-part]').count();
    assert.equal(parts, 5);
    const paints = ['orange', 'orange', 'yellow', 'white', 'pink'];
    for (let i = 0; i < parts; i++) {
      await p.page.locator(`[data-paint="${paints[i]}"]`).click();
      await p.page.locator(`[data-part="${i}"]`).dispatchEvent('click');
    }
    await p.page.waitForTimeout(300);
    await p.shot('colouring');
    await p.back();
    await p.page.locator('[data-phase]').first().waitFor();
    await p.phase(13);
    assert.equal(await p.page.locator('[data-part="0"]').getAttribute('fill'), '#FB8C2B', 'the page is kept');
    await p.page.getByRole('button', { name: 'Done!' }).click();
    await p.page.getByText('Yay! You did it!').waitFor();
    await p.earned('art/colour', 12, 3);

    await p.toSection();
    await p.activity('Colour by Number');
    await p.phase(24);
    await p.page.waitForTimeout(400);
    await p.shot('colour-by-number');
    const jobs = await p.page.locator('[data-part]').evaluateAll(els => els.map(e => [e.dataset.part, Number(e.dataset.number)]));
    for (const [part, number] of jobs) {
      await p.page.locator('[data-paint]').nth(number - 1).click();
      await p.page.locator(`[data-part="${part}"]`).dispatchEvent('click');
    }
    await p.page.getByText('Yay! You did it!').waitFor();
    await p.earned('art/number', 23, 3);
  };

  const spotting = async () => {
    const p = await phone(true);
    await p.section('Spot & Find');
    await p.activity('Spot the Difference');
    await p.phase(12);
    await p.page.waitForTimeout(400);
    await p.shot('spot-the-difference');
    for (let round = 0; round < 3; round++) {
      await p.page.waitForTimeout(100);
      const spots = await p.page.locator('[data-scene="left"]').evaluate(svg => {
        const m = svg.getScreenCTM();
        return [...svg.querySelectorAll('g[data-change]')].map(g => {
          const other = document.querySelector(`[data-scene="right"] g[data-item="${g.dataset.item}"] svg`);
          const el = g.querySelector('svg') ?? other;
          const mid = a => el[a].baseVal.value;
          return [m.a * (mid('x') + mid('width') / 2), m.d * (mid('y') + mid('height') / 2)];
        });
      });
      assert.equal(spots.length, 5);
      for (const [x, y] of spots) await p.page.locator('[data-scene="left"]').evaluate((svg, [dx, dy]) => {
        const r = svg.getBoundingClientRect(), m = svg.getScreenCTM();
        svg.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: m.e + dx, clientY: m.f + dy, view: window }));
        return r.width;
      }, [x, y]);
      if (round === 0) await p.shot('spot-the-difference-found');
      await p.page.getByRole('button', { name: /Next ➜|Finish/ }).click();
    }
    await p.page.getByText('Yay! You did it!').waitFor();
    await p.earned('spot/difference', 11, 3);
    await p.toSection();

    await p.activity('Find the Objects');
    await p.phase(12);
    await p.page.waitForTimeout(400);
    await p.shot('find-the-objects');
    for (let round = 0; round < 3; round++) {
      for (const name of await p.page.locator('[data-find]').evaluateAll(els => els.map(e => e.dataset.find))) {
        for (const thing of await p.page.locator(`[data-thing="${name}"]`).all()) await thing.click();
      }
      await p.page.getByRole('button', { name: /Next ➜|Finish/ }).click();
    }
    await p.page.getByText('Yay! You did it!').waitFor();
    await p.toSection();

    await p.activity('Which Is Different?');
    await p.phase(9);
    await p.page.waitForTimeout(400);
    await p.shot('which-is-different');
    for (let i = 0; i < 6; i++) { await p.page.locator('[data-odd]').click(); await p.page.getByRole('button', { name: /Next ➜|Finish/ }).click(); }
    await p.page.getByText('Superstar!').waitFor();
    await p.toSection();
    for (const [title, name] of [['Shadow Match', 'shadow-match'], ['Close-up', 'close-up']]) {
      await p.activity(title);
      await p.phase(7);
      await p.page.waitForTimeout(400);
      await p.shot(name);
      await p.toSection();
    }
  };

  /** A whole word-family lesson, a sound hunt and a little book. Counts the sounds that really play. */
  const phonics = async () => {
    const p = await phone();
    const clips = [];
    p.page.on('response', r => { if (/\/audio\/(phonics|words|voice)\//.test(r.url())) clips.push([new globalThis.URL(r.url()).pathname, r.status()]); });
    await p.section('Phonics');
    await p.page.waitForTimeout(500);
    await p.shot('phonics');
    await p.activity('Word Families');
    await p.page.waitForTimeout(500);
    await p.shot('word-families');
    await p.phase(1);
    await p.page.waitForTimeout(500);
    await p.shot('family-meet');
    await p.page.getByRole('button', { name: /Slide together/ }).click();
    await p.page.getByRole('button', { name: 'Make words ➜' }).click();
    const makers = p.page.locator('[data-onset]');
    for (let i = 0; i < await makers.count(); i++) await makers.nth(i).click();
    await p.page.waitForTimeout(400);
    await p.shot('family-make');
    await p.page.getByRole('button', { name: 'Listening game ➜' }).click();
    for (let step = 0; step < 2; step++) for (let i = 0; i < 4; i++) {
      await p.page.locator('[data-answer]').click();
      if (!i) { await p.page.waitForTimeout(400); await p.shot(`family-${step ? 'build' : 'listen'}`); }
      await p.page.getByRole('button', { name: 'Next ➜' }).click();
    }
    await p.page.waitForTimeout(500);
    await p.shot('family-read');
    await p.page.locator('[data-read-word]').first().click();
    await p.page.getByRole('button', { name: /I read it/ }).click();
    await p.page.getByText('Yay! You did it!').waitFor();
    await p.earned('phonics/families', 0, 3);
    await p.toSection();

    await p.activity('Sound Hunt');
    await p.phase(1);
    for (let round = 0; round < 4; round++) {
      await p.page.locator('[data-hit]').first().waitFor();
      for (const hit of await p.page.locator('[data-hit]').all()) await hit.click();
      if (!round) { await p.page.waitForTimeout(300); await p.shot('sound-hunt'); }
      await p.page.getByRole('button', { name: /Next ➜|Finish/ }).click();
    }
    await p.page.getByText('Yay! You did it!').waitFor();
    await p.toSection();

    await p.activity('Little Books');
    await p.phase(1);
    await p.page.waitForTimeout(400);
    await p.shot('little-book');
    for (let i = 0; i < 4; i++) { await p.page.getByRole('button', { name: 'Turn page ➜' }).click(); await p.page.waitForTimeout(500); }
    await p.page.locator('[data-answer]').click();
    await p.page.getByText('Yay! You did it!').waitFor();

    assert.ok(clips.some(([url]) => url === '/audio/phonics/a.mp3') && clips.some(([url]) => url === '/audio/words/cat.mp3'), 'sounds and words are played');
    assert.deepEqual(clips.filter(([, status]) => status >= 400), []);
    // Safari asks for sound in pieces; the offline worker must answer with the piece.
    await p.page.evaluate(() => navigator.serviceWorker.ready);
    await p.page.reload();
    const piece = await p.page.evaluate(async () => {
      const r = await fetch('/audio/words/cat.mp3', { headers: { Range: 'bytes=0-1' } });
      return [r.status, (await r.arrayBuffer()).byteLength];
    });
    assert.deepEqual(piece, [206, 2]);
  };

  /** Open every activity of the given sections at its first and last phase. */
  const tour = async titles => {
    const p = await phone(true);
    let seen = 0;
    for (const title of titles) {
      await p.section(title);
      const names = await p.page.locator('h3:has-text("Activities") + div > button .text-xl').allTextContents();
      for (const name of names) {
        await p.activity(name);
        const free = FREE_PLAY.includes(name);
        if (free) await p.page.waitForTimeout(400);
        else await p.page.locator('[data-phase]').first().waitFor();
        const count = await p.page.locator('[data-phase]').count();
        await p.fits(`${name} map`);
        if (!free) assert.ok(count >= 5, `${name} has only ${count} phases`);
        if (count) assert.equal(await p.page.locator('[data-phase]:enabled').count(), count, `${name} is unlocked`);
        for (const n of count ? [1, count] : [0]) {
          if (n) {
            await p.phase(n);
            await p.page.getByText(`Phase ${n} of`).waitFor();
            await p.page.locator('[data-phase]').first().waitFor({ state: 'detached' });
          }
          await p.page.waitForTimeout(350);
          await p.fits(`${name} phase ${n}`);
          assert.ok((await p.page.locator('#root').innerText()).length > 20, `${name} phase ${n} is empty`);
          if (process.env.ALL_SHOTS) await p.page.screenshot({ path: `${process.env.ALL_SHOTS}/${title}-${name}-${n}.png`.replace(/[?’!]/g, '') });
          seen++;
          if (n) { await p.back(); await p.page.locator('[data-phase]').first().waitFor(); }
        }
        await p.back();
        await p.page.getByRole('heading', { name: 'Activities' }).waitFor();
      }
      await p.back();
      await p.page.getByRole('heading', { name: 'Pick a subject' }).waitFor();
    }
    return seen;
  };

  try {
    // Two halves, one after the other: the 3D pages are too slow to share the processor with everything else.
    const halves = [
      [phonics, () => tour(['Phonics']), () => tour(['3D Lab'])],
      [tracing, colouring, spotting, () => tour(['Tiny Tots', 'Number Words', 'Reading']),
        () => tour(['Math Fun', 'Time & Calendar', 'My World', 'Shapes & Colours', 'Learn with a Grown-up', 'Big Kid Challenges', 'Brain Games']),
        () => tour(['Game Zone', 'Science Lab', 'Math Plus', 'English Grammar']), () => tour(['Science', 'India & the World', 'Coding & Logic'])],
    ].filter((_, i) => !process.env.HALF || Number(process.env.HALF) === i + 1);
    let opened = 0;
    for (const half of halves) for (const seen of await Promise.all(half.map(run => run()))) opened += seen ?? 0;
    assert.deepEqual(errors, []);
    console.log(`Phase checks passed${process.env.HALF ? ` (half ${process.env.HALF})` : ''}: activities played through, and ${opened} first/last phases opened.`);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
