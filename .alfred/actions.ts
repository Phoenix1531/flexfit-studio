// FlexFit's own test steps for Alfred (credits, bookings, the class schedule), merged into Alfred's core library
// (login, goto, click, fill, expectText…). Each step gets ctx = { page, project, vars, open, fail }:
// `open(path)` loads a page and waits for its data; `throw fail(message, expected, actual)` reports a defect.

type Booking = { id: number; name: string; time: string };

async function credits(ctx: any): Promise<number> {
  await ctx.open("/dashboard");
  const dd = ctx.page.locator("dt", { hasText: /^Credits$/ }).locator("xpath=following-sibling::dd");
  const text = (await dd.innerText()).trim();
  const n = Number(text);
  if (Number.isNaN(n)) throw new Error(`Credits are not a number: "${text}"`);
  return n;
}

const dashboardRow = (page: any, b: Booking) => page.locator(".panel", { hasText: b.name }).filter({ hasText: b.time });
const trpcInput = (json: object) => encodeURIComponent(JSON.stringify({ json }));

export const actions: Record<string, (ctx: any, step: any) => Promise<void>> = {
  async readCredits(ctx, step) {
    ctx.vars[step.save] = await credits(ctx);
  },

  // Arrange step: books the latest open 1-credit class through the API, as the logged-in user.
  // Latest = always outside the free-cancellation window; fixed cost keeps credit maths simple.
  async bookClass(ctx, step) {
    const { page } = ctx;
    const list = await page.request.get(`/api/trpc/classes.list?input=${trpcInput({ from: new Date().toISOString() })}`);
    if (!list.ok()) throw new Error(`classes.list failed: ${list.status()}`);
    const classes: any[] = (await list.json()).result.data.json;
    // Skip classes the member already holds (or one with the same name and time): the dashboard row must be unique,
    // and on an env without the duplicate-booking guard a second booking would otherwise be accepted.
    const mine = await page.request.get(`/api/trpc/bookings.mine?input=${trpcInput({})}`);
    if (!mine.ok()) throw new Error(`bookings.mine failed: ${mine.status()}`);
    const held = new Set(((await mine.json()).result.data.json as any[]).flatMap((b) => [String(b.classId), `${b.className}|${b.startsAt}`]));
    const candidates = classes.filter((c) => c.creditCost === 1 && !c.full && !held.has(String(c.id)) && !held.has(`${c.name}|${c.startsAt}`)).reverse();
    let lastError = "no candidates";
    for (const c of candidates) {
      const res = await page.request.post("/api/trpc/bookings.book", { data: { json: { classId: c.id } } });
      if (res.ok()) {
        // Same formatter as FlexFit's formatDateTime, run in the browser so locale and timezone match the UI.
        const time = await page.evaluate(
          (iso: string) => new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }),
          c.startsAt,
        );
        ctx.vars[step.save] = { id: c.id, name: c.name, time };
        return;
      }
      lastError = `${res.status()} ${(await res.text()).slice(0, 200)}`;
    }
    throw new Error(`No open 1-credit class accepted the booking (last: ${lastError})`);
  },

  async cancelBooking(ctx, step) {
    const b: Booking = ctx.vars[step.booking];
    await ctx.open("/dashboard");
    const [res] = await Promise.all([
      ctx.page.waitForResponse((r: any) => r.url().includes("bookings.cancel")),
      dashboardRow(ctx.page, b).getByRole("button", { name: "Cancel" }).click(),
    ]);
    if (!res.ok()) throw ctx.fail("Cancel request was rejected", 200, res.status());
  },

  async expectBookingRejected(ctx, step) {
    const b: Booking = ctx.vars[step.booking];
    const res = await ctx.page.request.post("/api/trpc/bookings.book", { data: { json: { classId: b.id } } });
    if (res.ok()) throw ctx.fail(`Booking "${b.name}" a second time should be rejected`, "rejected", `accepted (${res.status()})`);
  },

  async expectBookingStatus(ctx, step) {
    await ctx.open("/dashboard");
    const status = (await dashboardRow(ctx.page, ctx.vars[step.booking]).locator("span").first().innerText()).trim().toLowerCase();
    if (status !== step.status) throw ctx.fail(`Booking status should be "${step.status}"`, step.status, status);
  },

  async expectCredits(ctx, step) {
    const expected = ctx.vars[step.equals] + (step.plus ?? 0);
    const actual = await credits(ctx);
    if (actual !== expected) throw ctx.fail(`Credits should be ${expected}`, expected, actual);
  },

  // Schedule search (on /schedule). Assertions compare against what the page shows, never hard-coded data.
  async searchSchedule(ctx, step) {
    await ctx.page.getByLabel("Search classes").fill(step.query);
  },

  async readScheduleTotal(ctx, step) {
    const line = await ctx.page.getByText(/upcoming classes/).first().innerText();
    const total = Number(line.match(/(\d{1,6}) upcoming classes/)?.[1]);
    if (Number.isNaN(total)) throw new Error(`No class count in "${line}"`);
    ctx.vars[step.save] = total;
  },

  async expectScheduleMatches(ctx, step) {
    const cards: string[] = await ctx.page.locator(".panel", { has: ctx.page.locator("h2") }).allInnerTexts();
    const q = String(step.query).trim().toLowerCase();
    const misses = cards.filter((c) => !c.toLowerCase().includes(q));
    if (!cards.length || misses.length) throw ctx.fail(`Every listed class should match "${step.query}"`, "all match, at least one", `${cards.length} listed, ${misses.length} not matching`);
  },

  async expectScheduleCount(ctx, step) {
    const rows = await ctx.page.locator(".panel", { has: ctx.page.locator("h2") }).count();
    const actual = (await ctx.page.getByText(/upcoming classes/).first().innerText()).trim();
    // While searching the line reads "N of M upcoming classes"; otherwise just "N upcoming classes".
    const expected = / of /.test(actual) ? `${rows} of ${ctx.vars[step.total]} upcoming classes` : `${rows} upcoming classes`;
    if (actual !== expected) throw ctx.fail(`Count should read "${expected}"`, expected, actual);
  },
};

const plus = (s: any) => (typeof s.plus === "number" ? ` ${s.plus > 0 ? "+" : "−"} ${Math.abs(s.plus)}` : s.plus ? ` + ${s.plus}` : "");

/** One plain line per step, used as reproduction steps in bug reports. */
export const describe: Record<string, (s: any) => string> = {
  readCredits: (s) => `Note the membership credits on /dashboard (call it "${s.save}")`,
  bookClass: (s) => `Book an open 1-credit class that starts more than 12 hours from now (call it "${s.save}")`,
  cancelBooking: (s) => `Cancel booking "${s.booking}" from /dashboard`,
  expectBookingRejected: (s) => `Book the class of "${s.booking}" again: it should be rejected`,
  expectBookingStatus: (s) => `Check booking "${s.booking}" has status "${s.status}" (booked, waitlisted or cancelled)`,
  expectCredits: (s) => `Check the credits equal "${s.equals}"${plus(s)}`,
  searchSchedule: (s) => `Type "${s.query}" into the schedule's search box`,
  readScheduleTotal: (s) => `Note the number of upcoming classes (call it "${s.save}")`,
  expectScheduleMatches: (s) => `Check every listed class matches "${s.query}" by name, trainer or room`,
  expectScheduleCount: (s) => `Check the class count matches the list ("<listed> of ${s.total}" while searching)`,
};
