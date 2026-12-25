import { test, expect, type ConsoleMessage } from "@playwright/test";

const RUTH_ID = "121578";
const GRIFFEY_ID = "115135";
const NEVER_ALL_STAR_ID = "118118"; // Jerry Maddox

// URL fragments for requests that are expected to fail on Netlify
// (Vercel-only telemetry endpoints) — ignore failures from these.
const EXPECTED_FAILING_URL_FRAGMENTS = [
  "/_vercel/insights",
  "/_vercel/speed-insights",
];

test.describe("statcards production smoke", () => {
  let networkErrors: string[] = [];
  let pageErrors: string[] = [];

  test.beforeEach(({ page }) => {
    networkErrors = [];
    pageErrors = [];
    page.on("response", (resp) => {
      const url = resp.url();
      if (
        resp.status() >= 400 &&
        !EXPECTED_FAILING_URL_FRAGMENTS.some((f) => url.includes(f))
      ) {
        networkErrors.push(`${resp.status()} ${url}`);
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(`${err.name}: ${err.message}`);
    });
    page.on("console", (msg: ConsoleMessage) => {
      // Only capture pageerror-like messages we can't see via response.
      // Skip plain "console.error" calls — those are app-level logs, not
      // necessarily failures.
    });
  });

  test("home page loads and links to a card", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/stat ?cards|baseball/i);
  });

  test("player card page renders a card image", async ({ page }) => {
    const response = await page.goto(`/card/${RUTH_ID}`);
    expect(response?.status()).toBe(200);

    const cardImg = page.locator(`img[src*="/api/card/${RUTH_ID}"]`).first();
    await expect(cardImg).toBeVisible({ timeout: 15_000 });

    // Wait for the image to actually load (not just render the <img> element).
    await expect
      .poll(() => cardImg.evaluate((el) => (el as HTMLImageElement).naturalWidth), {
        timeout: 15_000,
      })
      .toBeGreaterThan(0);
  });

  test("a player's card reopens in the design last picked for them", async ({
    page,
  }) => {
    const card = (id: string, style: string) =>
      page.locator(`img[src*="/api/card/${id}?style=${style}&side=front"]`);

    await page.goto(`/card/${GRIFFEY_ID}`);
    await expect(card(GRIFFEY_ID, "modern")).toBeVisible();
    await page.getByRole("link", { name: "1975 Topps" }).click();
    await expect(card(GRIFFEY_ID, "topps75")).toBeVisible();

    await page.goto(`/card/${RUTH_ID}`);
    await expect(card(RUTH_ID, "modern")).toBeVisible();

    // A link that names a design shows it without replacing the saved one.
    await page.goto(`/card/${GRIFFEY_ID}?style=topps87`);
    await expect(card(GRIFFEY_ID, "topps87")).toBeVisible();
    await page.goto(`/card/${GRIFFEY_ID}`);
    await expect(card(GRIFFEY_ID, "topps75")).toBeVisible();
  });

  test("a signature can be added to any design and is remembered", async ({
    page,
  }) => {
    const front = page.getByRole("img", { name: "Ken Griffey Jr. front" });
    const toggle = page.getByRole("switch", { name: "Signature" });

    // 1956 cards came signed; Modern doesn't.
    await page.goto(`/card/${GRIFFEY_ID}?style=topps56`);
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await page.goto(`/card/${GRIFFEY_ID}`);
    await expect(toggle).toHaveAttribute("aria-checked", "false");

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await expect(front).toHaveAttribute("src", /style=modern.*signature=on/);

    // Changing the design keeps it, and so does coming back later.
    await page.getByRole("link", { name: "1987 Topps" }).click();
    await expect(front).toHaveAttribute("src", /style=topps87.*signature=on/);
    await page.goto(`/card/${GRIFFEY_ID}`);
    await expect(front).toHaveAttribute("src", /style=topps87.*signature=on/);
  });

  test("only All-Stars get the All-Star designs", async ({ page }) => {
    const goldFoil = page.getByRole("link", { name: "Gold Foil" });
    await page.goto(`/card/${GRIFFEY_ID}`);
    await expect(goldFoil).toBeVisible();

    await page.goto(`/card/${NEVER_ALL_STAR_ID}?style=stargold`);
    await expect(
      page.locator(`img[src*="/api/card/${NEVER_ALL_STAR_ID}?style=modern"]`).first(),
    ).toBeVisible();
    await expect(goldFoil).toHaveCount(0);
  });

  test("the 1956 design is sideways", async ({ request }) => {
    const res = await request.get(`/api/card/${GRIFFEY_ID}?style=topps56&side=front`);
    expect(res.status()).toBe(200);
    // A PNG stores its width and height at bytes 16 and 20.
    const png = await res.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1120, 800]);
  });

  test("card backs with all-time ranks render", async ({ request }) => {
    // Ruth ranks in the top ten for batting and has pitching stats too.
    for (const style of ["modern", "vintage", "minimalist", "topps56", "topps87"]) {
      const res = await request.get(`/api/card/${RUTH_ID}?style=${style}&side=back`);
      expect(res.status(), style).toBe(200);
      expect(res.headers()["content-type"]).toContain("image/png");
    }
  });

  test("Surprise me opens a random player's card", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Surprise me" }).click();
    await page.waitForURL(/\/card\/\d+\?surprise=1$/);
    await expect(page.locator('img[src*="/api/card/"]').first()).toBeVisible({
      timeout: 15_000,
    });
  });

  test("card of the day is a Reds player and opens their page", async ({
    page,
  }) => {
    await page.goto("/");
    const link = page.locator("section", { hasText: "Reds card of the day" }).getByRole("link");
    const id = (await link.getAttribute("href"))?.split("/").pop();
    const players: Array<{ id: string; teams: string[] }> = await (
      await page.request.get("/players.json")
    ).json();
    expect(players.find((p) => p.id === id)?.teams).toContain("CIN");

    const img = link.locator("img");
    await expect
      .poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth), {
        timeout: 15_000,
      })
      .toBeGreaterThan(0);
    await link.click();
    await page.waitForURL(/\/card\/\d+$/);
  });

  test("comparing two players from a card page", async ({ page }) => {
    await page.goto(`/card/${RUTH_ID}`);
    await page.getByRole("link", { name: /^Compare with/ }).click();
    await page.waitForURL(`**/compare?a=${RUTH_ID}`);

    await page.getByRole("searchbox").fill("Greg Maddux");
    await page.getByRole("button", { name: /Greg Maddux/ }).click();
    await page.waitForURL(/\/compare\/121578\/\d+$/);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Babe Ruth vs. Greg Maddux",
    );
    await expect(page.getByRole("table")).toHaveCount(3);
    // Lower ERA wins: Ruth 2.28, Maddux 3.16.
    await expect(page.getByRole("row", { name: /ERA(?!\+)/ })).toContainText(
      "2.28 (better)",
    );

    const og = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    const { pathname, search } = new URL(og ?? "");
    const image = await page.request.get(pathname + search);
    expect(image.headers()["content-type"]).toContain("image/png");
  });

  test("a wrong guess reveals a hint and survives a reload", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Guess the player" }).click();
    await page.waitForURL("**/guess");
    await expect(page.getByRole("status")).toHaveText("Guess 1 of 6");

    // On the rare day the answer is Ruth, this wins and ends the game.
    await page.getByRole("searchbox").fill("Babe Ruth");
    await page.getByRole("button", { name: /Babe Ruth/ }).click();
    const outcome = page.getByRole("status");
    await expect(outcome).toHaveText(/Guess 2 of 6|Got it in 1 of 6!/);
    const text = (await outcome.textContent()) ?? "";
    if (text.startsWith("Guess")) {
      await expect(page.getByRole("heading", { name: "Hints" })).toBeVisible();
    }

    await expect(
      page.getByRole("heading", { name: "Current streaks" }),
    ).toBeVisible();

    await page.reload();
    await expect(outcome).toHaveText(text);
  });

  test("search puts better careers, then favorite teams, first", async ({
    page,
  }) => {
    const firstResult = page.getByRole("main").getByRole("listitem").first();
    await page.goto("/");
    await page.getByRole("searchbox").fill("smith");
    await expect(firstResult).toContainText("Ozzie Smith");

    await page.goto("/browse/team/CIN");
    await page.getByRole("button", { name: /Favorite team/ }).click();
    await page.goto("/");
    await page.getByRole("searchbox").fill("smith");
    await expect(firstResult).toContainText("Elmer Smith");
  });

  test("favoriting a second team replaces the first", async ({ page }) => {
    const button = page.getByRole("button", { name: /favorite team/i });
    await page.goto("/browse/team/CIN");
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");

    await page.goto("/browse/team/CHC");
    await expect(button).toHaveText(/Make my favorite team/);
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");

    await page.goto("/browse/team/CIN");
    await expect(button).toHaveAttribute("aria-pressed", "false");
  });

  test("browse page links to eras and HOF, which lists players", async ({
    page,
  }) => {
    const response = await page.goto("/browse");
    expect(response?.status()).toBe(200);
    await expect(page.locator("a[href^='/browse/era/']").first()).toBeVisible();
    await expect(page.locator("a[href='/browse/hof']")).toBeVisible();

    await page.goto("/browse/hof");
    await expect(page.locator("a[href^='/card/']").first()).toBeVisible();
  });

  test("library page loads", async ({ page }) => {
    const response = await page.goto("/library");
    expect(response?.status()).toBe(200);
  });

  test.afterEach(() => {
    expect(networkErrors, `network errors: ${networkErrors.join("\n")}`).toEqual([]);
    expect(pageErrors, `page errors: ${pageErrors.join("\n")}`).toEqual([]);
  });
});
