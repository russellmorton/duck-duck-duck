import { test, expect } from "@playwright/test";
import { LANES, JUMP_POINTS } from "../../src/river.js";

let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", e => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

const state = page => page.evaluate(() => document.body.dataset.state);
const duckX = page => page.locator("#river").evaluate(el => Number(el.dataset.duck));
const num = async loc => Number((await loc.textContent()).match(/\d+/)[0]);

// christmas=0&halloween=0 keeps the plain river even at Christmas and Halloween, so these tests pass all year round.
// The seed makes the same things float down the river every time.
async function play(page, seed = 1, theme = "christmas=0&halloween=0") {
  await page.goto(`/?seed=${seed}&${theme}`);
  await page.locator("#title-screen").click();
  await expect(page.locator("#title-screen")).toBeHidden();
  await expect.poll(() => state(page)).toBe("swim");
}

test("the title shows until you tap, then the duck sets off", async ({ page }) => {
  await page.goto("/?christmas=0&halloween=0");
  await expect(page.locator("#title")).toHaveAttribute("aria-label", "Duck Duck Duck");
  await expect.poll(() => state(page)).toBe("title");
  await expect(page.locator("#title-best")).toBeHidden();
  await play(page);
  await expect(page.locator("#caption")).toHaveText("Duck, duck, duck! Off we go!");
  await expect(page.locator("#score")).toHaveText(/^\d+$/);
  await expect(page.locator("#hearts li:not(.lost)")).toHaveCount(3);
  expect(await duckX(page)).toBe((LANES - 1) / 2);
});

test("the arrow keys steer the duck, but not out of the river", async ({ page }) => {
  await play(page);
  await page.keyboard.down("ArrowLeft");
  await page.waitForTimeout(400);
  await page.keyboard.up("ArrowLeft");
  expect(await duckX(page)).toBeLessThan(1.5);
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(1600);
  await page.keyboard.up("ArrowRight");
  const x = await duckX(page);
  expect(x).toBeGreaterThan(LANES - 1);
  expect(x).toBeLessThan(LANES - .5);
});

test("sliding a finger steers the duck", async ({ page, isMobile }) => {
  await play(page);
  const v = page.viewportSize(), y = v.height * .6, x0 = v.width / 2;
  if (isMobile) {
    // real touch events, the way a phone sends them
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    await touch("touchStart", x0);
    for (let i = 1; i <= 10; i++) { await touch("touchMove", x0 - i * 12); await page.waitForTimeout(16); }
    await touch("touchEnd");
  } else {
    await page.mouse.move(x0, y);
    await page.mouse.down();
    await page.mouse.move(x0 - 150, y, { steps: 10 });
    await page.mouse.up();
  }
  await expect.poll(() => duckX(page)).toBeLessThan(1.2);
});

test("the first thing down the river is a ramp, and the duck jumps it", async ({ page }) => {
  await play(page);
  await expect(page.locator("#jumps")).toHaveText("1", { timeout: 8000 });
  await expect(page.locator("#caption")).toHaveText("Wheee!");
  expect(await num(page.locator("#score"))).toBeGreaterThanOrEqual(JUMP_POINTS);
});

test("three bumps end the swim, the score adds up, and you can go again", async ({ page }) => {
  test.setTimeout(150_000);
  await play(page, 3);
  // left in the middle of the river, the duck soon bumps into things
  await expect(page.locator("#hearts li.lost")).toHaveCount(1, { timeout: 60_000 });
  await expect.poll(() => state(page), { timeout: 90_000 }).toBe("done");
  const card = page.getByRole("dialog", { name: "Hooray!" });
  await expect(card).toBeVisible();
  const final = await num(page.locator("#final")), m = await num(page.locator("#final-m")), j = await num(page.locator("#final-j"));
  expect(m).toBeGreaterThan(0);
  expect(final).toBe(m + j * JUMP_POINTS);
  await expect(page.locator("#score")).toHaveText(String(final));
  await expect(page.locator("#new-best")).toBeVisible();
  await expect(page.locator("#best")).toHaveText(String(final));
  await expect(page.locator("#caption")).toContainText(`Hooray! You swam ${m} metres`);

  const again = page.getByRole("button", { name: "Play again" });
  await expect(again).toBeEnabled();
  await expect(again).toBeFocused();
  await again.click({ force: true });   // it pulses, so it's never "stable"
  await expect.poll(() => state(page)).toBe("swim");
  await expect(card).toBeHidden();
  await expect(page.locator("#hearts li:not(.lost)")).toHaveCount(3);
  await expect(page.locator("#jumps")).toHaveText("0");

  // the best score is remembered
  await page.reload();
  await expect(page.locator("#title-best")).toBeVisible();
  await expect(page.locator("#title-best-n")).toHaveText(String(final));
});

test("sound can be turned off, and stays off", async ({ page }) => {
  await page.goto("/?christmas=0&halloween=0");
  const mute = page.locator("#mute");
  await expect(mute).toHaveAttribute("aria-pressed", "false");
  await mute.click();
  await expect(mute).toHaveAttribute("aria-pressed", "true");
  await expect(mute).toHaveAttribute("aria-label", "Sound off");
  await page.reload();
  await expect(page.locator("#mute")).toHaveAttribute("aria-pressed", "true");
});

test("Enter starts the game from the title", async ({ page }) => {
  await page.goto("/?christmas=0&halloween=0");
  await page.keyboard.press("Enter");
  await expect.poll(() => state(page)).toBe("swim");
});

test("nothing spills off the side of the screen", async ({ page }) => {
  await play(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  const hud = await page.locator(".hud").boundingBox();
  const right = await page.locator(".btns").boundingBox();
  expect(right.x + right.width).toBeLessThanOrEqual(hud.width);
  const stats = await page.locator(".pills").boundingBox();
  expect(stats.x + stats.width).toBeLessThan(right.x);
});

test("the Halloween theme: an autumn river, a witch's hat and trick or treat", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 9, 20, 10, 0));   // October: Halloween by the date
  await page.goto("/");
  await expect(page.getByRole("radio", { name: "Auto" })).toBeChecked();
  expect(await page.evaluate(() => document.body.dataset.theme)).toBe("halloween");
  await expect(page.locator("#title-tag")).toHaveText("Happy Halloween!");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#8a9d45");

  await play(page, 1, "halloween=1");
  await expect(page.locator("#river")).toHaveAttribute("aria-label", /witch's hat/);
  await expect(page.locator("#caption")).toHaveText("Duck, duck, duck! Trick or treat!");
  await expect(page.locator("#results-title")).toHaveText("Boo! Hooray!");
  // the game itself plays just the same
  await expect(page.locator("#jumps")).toHaveText("1", { timeout: 8000 });

  // picked in July, it's remembered
  await page.clock.setFixedTime(new Date(2026, 6, 4, 10, 0));
  await page.goto("/");
  await page.getByRole("radio", { name: "Halloween" }).click();
  expect(await page.evaluate(() => document.body.dataset.theme)).toBe("halloween");
  await page.reload();
  await expect(page.getByRole("radio", { name: "Halloween" })).toBeChecked();
  expect(await page.evaluate(() => document.body.dataset.theme)).toBe("halloween");
});

test("the theme chooser picks Auto, Everyday or Christmas, and is remembered", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 12, 10, 0));   // December: Christmas by the date
  await page.goto("/");
  const radio = name => page.getByRole("radio", { name });
  const theme = () => page.evaluate(() => document.body.dataset.theme ?? "");
  await expect(radio("Auto")).toBeChecked();
  await expect.poll(theme).toBe("christmas");

  await radio("Everyday").click();
  await expect(radio("Everyday")).toBeChecked();
  await expect.poll(theme).toBe("");
  await expect(page.locator("#title-screen")).toBeVisible();   // picking isn't a tap to start
  await page.reload();
  await expect(radio("Everyday")).toBeChecked();
  await expect.poll(theme).toBe("");

  await radio("Auto").click();
  await expect.poll(theme).toBe("christmas");
  await page.clock.setFixedTime(new Date(2026, 4, 12, 10, 0));   // May
  await page.reload();
  await expect.poll(theme).toBe("");
  await radio("Christmas").click();
  await expect.poll(theme).toBe("christmas");
  await play(page, 1, "");
  expect(await page.evaluate(() => document.body.dataset.theme)).toBe("christmas");
});

test("the Christmas theme: snow, a Santa hat and ho ho ho", async ({ page }) => {
  await page.goto("/?christmas=0&halloween=0");
  await expect(page.locator("#title-tag")).toBeHidden();
  expect(await page.evaluate(() => document.body.dataset.theme)).toBeUndefined();

  await play(page, 1, "christmas=1");
  expect(await page.evaluate(() => document.body.dataset.theme)).toBe("christmas");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "favicon-christmas.svg");
  await expect(page.locator("#river")).toHaveAttribute("aria-label", /Santa hat/);
  await expect(page.locator("#caption")).toHaveText("Duck, duck, duck! Ho ho ho!");
  await expect(page.locator("#results-title")).toHaveText("Ho ho ho!");
  // the game itself plays just the same
  await expect(page.locator("#jumps")).toHaveText("1", { timeout: 8000 });

  await page.goto("/?christmas=1");
  await expect(page.locator("#title-tag")).toHaveText("Merry Christmas!");
});

test("picking Christmas on the title screen turns it on in July, and is remembered", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 6, 4, 10, 0));   // July
  await page.goto("/");
  const pick = page.getByRole("radio", { name: "Christmas" });
  await expect(pick).not.toBeChecked();
  await expect(page.locator("#title-tag")).toBeHidden();

  await pick.click();
  await expect(pick).toBeChecked();
  await expect(page.locator("#title-tag")).toBeVisible();
  await expect.poll(() => state(page)).toBe("title");   // picking isn't a tap to start
  await page.reload();
  await expect(page.getByRole("radio", { name: "Christmas" })).toBeChecked();
  await page.locator("#title-screen").click();
  await expect(page.locator("#caption")).toHaveText("Duck, duck, duck! Ho ho ho!");

  await page.reload();
  await page.getByRole("radio", { name: "Everyday" }).click();
  await expect(page.locator("#title-tag")).toBeHidden();
  expect(await page.evaluate(() => document.body.dataset.theme)).toBeUndefined();
});

// The Toy Box button sits in the top-left corner with nothing on top of it.
async function toyboxInCorner(page) {
  const link = page.locator("#toybox");
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", "https://toybox-games.vercel.app");
  const box = await link.boundingBox();
  expect(box.x).toBeLessThan(40);
  expect(box.y).toBeLessThan(40);
  const onTop = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest("#toybox"),
    [box.x + box.width / 2, box.y + box.height / 2]);
  expect(onTop).toBe(true);
}

test("the Toy Box button is in the top-left corner on the title and while playing", async ({ page }) => {
  await page.goto("/?christmas=0&halloween=0");
  await toyboxInCorner(page);
  await play(page);
  await toyboxInCorner(page);
});

test("while playing, the theme button switches theme without leaving the game", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 6, 20, 10, 0));   // July: everyday by the date
  await page.goto("/?seed=1");
  const btn = page.locator("#theme-btn"), pop = page.locator("#theme-pop");
  const merry = () => page.evaluate(() => document.body.dataset.theme === "christmas");
  await expect(btn).toBeHidden();   // the title screen has the chooser itself
  await page.locator("#title-screen").click();
  await expect(page.locator("#title-screen")).toBeHidden();
  await expect(btn).toBeVisible();
  await btn.click();
  await expect(pop).toBeVisible();
  await expect(btn).toHaveAttribute("aria-expanded", "true");
  const box = await pop.boundingBox(), pickBox = await page.locator("#theme-pick").boundingBox();
  expect(pickBox.y).toBeGreaterThan(box.y);   // the chooser shows in the pop-up
  expect(pickBox.y + pickBox.height).toBeLessThan(box.y + box.height);
  await pop.getByRole("radio", { name: "Christmas" }).click();
  await expect(pop).toBeHidden();
  expect(await page.evaluate(() => document.querySelector("#theme-btn svg").outerHTML ===
    document.querySelector('#theme-pick [data-theme="christmas"] svg').outerHTML)).toBe(true);   // the button shows the look that's on
  expect(await merry()).toBe(true);
  await expect(page.locator("#title-screen")).toBeHidden();   // still playing
  // a tap elsewhere or Esc closes it without picking
  await btn.click();
  await page.keyboard.press("Escape");
  await expect(pop).toBeHidden();
  await btn.click();
  await expect(pop).toBeVisible();
  await page.mouse.click(20, (page.viewportSize().height) / 2);
  await expect(pop).toBeHidden();
  expect(await merry()).toBe(true);
  // and it's remembered
  await page.reload();
  await expect(page.getByRole("radio", { name: "Christmas" })).toBeChecked();
});
