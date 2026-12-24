const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { test } = require("node:test");
const { chromium } = require("playwright");

const guideUrl = pathToFileURL(
  path.resolve(__dirname, "..", "guide", "index.html")
).href;

async function createPage(browser, width, height = 760, javaScriptEnabled = true) {
  const isTouchViewport = width <= 760;
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: isTouchViewport,
    hasTouch: isTouchViewport,
    javaScriptEnabled
  });
  const page = await context.newPage();
  await page.goto(guideUrl);
  return { context, page, isTouchViewport };
}

async function activate(locator, isTouchViewport) {
  if (isTouchViewport) {
    await locator.tap();
  } else {
    await locator.click();
  }
}

test("guide stays inside common desktop and mobile viewport widths", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const width of [320, 360, 390, 500, 501, 760, 761, 1024, 1440]) {
      const { context, page } = await createPage(browser, width);
      try {
        const layout = await page.evaluate(() => {
          const bounds = (selector) => {
            const rect = document.querySelector(selector).getBoundingClientRect();
            return {
              left: rect.left,
              right: rect.right,
              top: rect.top,
              bottom: rect.bottom,
              width: rect.width
            };
          };
          return {
            viewport: window.innerWidth,
            documentWidth: document.documentElement.scrollWidth,
            experienceColumns: getComputedStyle(
              document.querySelector(".experience-grid")
            ).gridTemplateColumns.split(" ").length,
            chat: bounds(".chat-card"),
            egg: bounds(".egg-card")
          };
        });

        assert.ok(
          layout.documentWidth <= layout.viewport + 1,
          `horizontal page overflow at ${width}px: ${JSON.stringify(layout)}`
        );
        for (const [name, rect] of Object.entries({
          chat: layout.chat,
          egg: layout.egg
        })) {
          assert.ok(rect.left >= -1, `${name} starts off-screen at ${width}px`);
          assert.ok(
            rect.right <= width + 1,
            `${name} extends past the viewport at ${width}px`
          );
        }
        assert.equal(
          layout.experienceColumns,
          1,
          `chat and hatchling should stay vertically stacked at ${width}px`
        );
        assert.ok(
          layout.chat.bottom <= layout.egg.top + 1,
          `hatchling should appear below the chat at ${width}px: ${JSON.stringify(layout)}`
        );
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("five distinct prompts crack the whole egg, then reveal the robot in stages and trigger a full celebration", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const width of [390, 1280]) {
      const { context, page, isTouchViewport } = await createPage(browser, width);
      try {
        const prompts = page.locator(".quick-prompts .prompt");
        const count = page.locator("#egg-count");
        const reward = page.locator("#egg-reward");
        const egg = page.locator("#egg-card");
        const art = page.locator("#egg-art");

        await activate(prompts.nth(0), isTouchViewport);
        assert.equal(await count.textContent(), "1 / 5");
        assert.equal(await egg.getAttribute("data-stage"), "1");
        await activate(prompts.nth(0), isTouchViewport);
        assert.equal(await count.textContent(), "1 / 5");
        assert.equal(await reward.isHidden(), true);

        const layers = await art.evaluate((svg) => {
          const order = Array.from(svg.children).map((child) => child.getAttribute("class"));
          return {
            order,
            wholeOpacity: getComputedStyle(svg.querySelector(".egg-whole")).opacity,
            robotOpacity: getComputedStyle(svg.querySelector(".hatchling")).opacity
          };
        });
        assert.ok(
          layers.order.indexOf("hatchling") < layers.order.indexOf("shell-top") &&
          layers.order.indexOf("hatchling") < layers.order.indexOf("shell-bottom"),
          "the robot must stay behind both shell halves"
        );
        assert.ok(Number(layers.wholeOpacity) > 0.99,
          "the closed egg should render as one complete shell");
        assert.ok(Number(layers.robotOpacity) < 0.01,
          "the robot must be hidden before the shell opens");

        await activate(prompts.nth(1), isTouchViewport);
        assert.equal(await egg.getAttribute("data-stage"), "2");
        await page.waitForTimeout(300);
        const cracked = await art.evaluate((svg) => ({
          wholeOpacity: getComputedStyle(svg.querySelector(".egg-whole")).opacity,
          robotOpacity: getComputedStyle(svg.querySelector(".hatchling")).opacity,
          crackOpacity: getComputedStyle(svg.querySelector(".crack-one")).opacity
        }));
        assert.ok(Number(cracked.wholeOpacity) > 0.99,
          "cracks should appear on a still-complete egg");
        assert.ok(Number(cracked.robotOpacity) < 0.01,
          "the robot must remain hidden while the cracked shell is closed");
        assert.ok(Number(cracked.crackOpacity) > 0.99,
          "the shell should show its first visible cracks");

        await activate(prompts.nth(2), isTouchViewport);
        assert.equal(await egg.getAttribute("data-stage"), "3");
        await page.waitForTimeout(260);
        const firstOpening = await art.evaluate((svg) => ({
          wholeOpacity: getComputedStyle(svg.querySelector(".egg-whole")).opacity,
          topTransform: getComputedStyle(svg.querySelector(".shell-top")).transform,
          robotOpacity: getComputedStyle(svg.querySelector(".hatchling")).opacity
        }));
        assert.ok(Number(firstOpening.wholeOpacity) < 0.05,
          "the unbroken shell mask should disappear as the top opens");
        assert.notEqual(firstOpening.topTransform, "none",
          "the top shell should visibly lift before the robot appears");
        assert.ok(Number(firstOpening.robotOpacity) < 0.01,
          "the robot should wait until the shell has started opening");

        await page.waitForTimeout(720);
        const peekingOpacity = Number(await art.locator(".hatchling").evaluate(
          (element) => getComputedStyle(element).opacity
        ));
        assert.ok(peekingOpacity > 0.5 && peekingOpacity < 1,
          `the robot should emerge gradually through the opening: ${peekingOpacity}`);

        await activate(prompts.nth(3), isTouchViewport);
        assert.equal(await egg.getAttribute("data-stage"), "4");
        await page.waitForTimeout(950);
        const emergingOpacity = Number(await art.locator(".hatchling").evaluate(
          (element) => getComputedStyle(element).opacity
        ));
        assert.ok(emergingOpacity > 0.99,
          `the robot should be fully visible as it clears the lower shell: ${emergingOpacity}`);

        await activate(prompts.nth(4), isTouchViewport);
        assert.equal(await egg.getAttribute("data-stage"), "5");
        assert.equal(await count.textContent(), "5 / 5");
        assert.equal(await reward.isVisible(), true);
        assert.match(await page.locator("#egg-heading").textContent(), /Hatched!/);
        assert.equal(await prompts.nth(4).getAttribute("aria-pressed"), "true");
        assert.match(await egg.getAttribute("class"), /is-complete/);
        assert.match(await egg.getAttribute("class"), /is-celebrating/);
        assert.equal(await page.locator("#game-confetti span").count(), 36);

        const svgOrder = await art.evaluate((svg) =>
          Array.from(svg.children).map((child) => child.getAttribute("class"))
        );
        assert.ok(
          svgOrder.indexOf("hatchling") < svgOrder.indexOf("shell-top") &&
          svgOrder.indexOf("hatchling") < svgOrder.indexOf("shell-bottom"),
          "the hatchling must stay behind both shell halves"
        );
        await page.waitForFunction(() =>
          Number(getComputedStyle(document.querySelector("#egg-art .hatchling")).opacity) > 0.99
        );
        const hatchlingOpacity = await art.locator(".hatchling").evaluate(
          (element) => getComputedStyle(element).opacity
        );
        assert.ok(Number(hatchlingOpacity) > 0.99,
          `hatchling should be fully visible after its transition: ${hatchlingOpacity}`);
        assert.match(
          await reward.getAttribute("aria-label"),
          /Celebrate with the Sentinel-IR robot again/i
        );

        await activate(reward, isTouchViewport);
        assert.match(await egg.getAttribute("class"), /is-celebrating/);
        assert.equal(await page.locator("#game-confetti span").count(), 36);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test("typed questions work, user text is not interpreted as HTML, and the log appends", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page } = await createPage(browser, 1280);
    try {
      const messages = page.locator("#messages");
      const firstMessage = await messages.locator(".message").first().elementHandle();
      const input = page.locator("#question");

      await input.fill("Is Sentinel-IR a security scanner?");
      await input.press("Enter");
      assert.equal(await messages.locator(".message").count(), 3);
      assert.match(await messages.textContent(), /not a complete security scanner/i);
      assert.equal(await firstMessage.evaluate((element) => element.isConnected), true);

      const payload = '<img src=x onerror="window.__guideXss=1">';
      await input.fill(payload);
      await input.press("Enter");
      assert.equal(await messages.locator("img").count(), 0);
      assert.match(await messages.textContent(), /onerror=/);
      assert.equal(await page.evaluate(() => window.__guideXss || 0), 0);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("chat can be cleared without breaking the hatching progress", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page, isTouchViewport } = await createPage(browser, 390);
    try {
      await activate(page.locator('.prompt[data-intent="plain"]'), isTouchViewport);
      assert.equal(await page.locator("#egg-count").textContent(), "1 / 5");

      await activate(page.locator("#reset-chat"), isTouchViewport);
      assert.equal(await page.locator("#messages .message").count(), 1);
      assert.equal(await page.locator("#egg-count").textContent(), "1 / 5");
      assert.match(await page.locator("#messages").textContent(), /Welcome!/);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("visitors without JavaScript receive a clear explanation", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page } = await createPage(browser, 390, 760, false);
    try {
      const notice = page.locator("noscript .noscript-notice");
      assert.equal(await notice.isVisible(), true);
      assert.match(await notice.textContent(), /JavaScript is disabled/i);
      assert.equal(await page.locator("#question-form").count(), 1);
      assert.equal(await page.locator(".button-secondary").getAttribute("href"),
        "https://sentinel-ir-playground-dc30c8.gitlab.io/");
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("guide labels its interactive groups and opens project links safely", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page } = await createPage(browser, 1280);
    try {
      assert.equal(await page.locator("#messages").getAttribute("aria-label"), "Conversation");
      assert.equal(await page.locator(".quick-prompts").getAttribute("role"), "group");
      await page.locator('.prompt[data-intent="playground"]').click();
      const link = page.locator("#messages .answer-link").last();
      assert.equal(await link.getAttribute("href"),
        "https://sentinel-ir-playground-dc30c8.gitlab.io/");
      assert.equal(await link.getAttribute("target"), "_blank");
      assert.match(await link.getAttribute("rel"), /noopener/);
      assert.match(await link.getAttribute("rel"), /noreferrer/);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

async function touchSwipe(cdp, from, to, steps = 6) {
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ id: 1, x: from.x, y: from.y }]
  });
  for (let step = 1; step <= steps; step += 1) {
    const progress = step / steps;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{
        id: 1,
        x: from.x + (to.x - from.x) * progress,
        y: from.y + (to.y - from.y) * progress
      }]
    });
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: []
  });
}

test("desktop mouse wheel scrolls the page and the chat independently", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page } = await createPage(browser, 1280, 760);
    try {
      const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      assert.ok(pageHeight > 760, "the page should have vertical content to scroll");

      await page.mouse.move(5, 600);
      await page.mouse.wheel(0, 420);
      await page.waitForTimeout(120);
      assert.ok(await page.evaluate(() => window.scrollY) > 0,
        "mouse wheel should move the document");

      const messages = page.locator("#messages");
      await page.locator('.prompt[data-intent="plain"]').click();
      await page.locator('.prompt[data-intent="how"]').click();
      await page.locator('.prompt[data-intent="playground"]').click();
      await page.locator('.prompt[data-intent="security"]').click();
      await page.locator('.prompt[data-intent="languages"]').click();
      const scrollable = await messages.evaluate((element) => ({
        top: element.scrollTop,
        height: element.scrollHeight,
        client: element.clientHeight
      }));
      assert.ok(scrollable.height > scrollable.client,
        "the conversation should overflow its bounded message pane");

      const box = await messages.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.wheel(0, -180);
      await page.waitForTimeout(120);
      assert.ok(await messages.evaluate((element) => element.scrollTop) <
        scrollable.top,
        "mouse wheel should scroll the conversation independently");
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("touch swipe scrolls the document and the chat in a mobile viewport", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page, isTouchViewport } = await createPage(browser, 390, 760);
    const cdp = await context.newCDPSession(page);
    try {
      const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      assert.ok(pageHeight > 760, "the mobile page should have vertical content to scroll");

      await page.evaluate(() => window.scrollTo(0, 0));
      await touchSwipe(cdp, { x: 8, y: 680 }, { x: 8, y: 340 });
      await page.waitForTimeout(180);
      assert.ok(await page.evaluate(() => window.scrollY) > 0,
        "a finger swipe should move the mobile document");

      const messages = page.locator("#messages");
      const prompts = page.locator(".quick-prompts .prompt");
      for (let index = 0; index < 5; index += 1) {
        await activate(prompts.nth(index), isTouchViewport);
      }
      await messages.scrollIntoViewIfNeeded();
      await messages.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
      });
      const before = await messages.evaluate((element) => element.scrollTop);
      assert.ok(before > 0, "the conversation should have an internal scroll range");

      const box = await messages.boundingBox();
      await touchSwipe(
        cdp,
        { x: box.x + box.width / 2, y: box.y + box.height * 0.35 },
        { x: box.x + box.width / 2, y: box.y + box.height * 0.75 }
      );
      await page.waitForTimeout(180);
      const after = await messages.evaluate((element) => element.scrollTop);
      assert.ok(after < before,
        "a finger swipe should scroll the conversation without replacing the page");
    } finally {
      await cdp.detach();
      await context.close();
    }
  } finally {
    await browser.close();
  }
});

test("MCP guide wording explains the opt-in audit log accurately", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page } = await createPage(browser, 1280);
    try {
      await page.locator("#question").fill("What is the MCP server and what folders can it read?");
      await page.locator("#question").press("Enter");
      const answer = await page.locator("#messages").textContent();
      assert.match(answer, /do not modify project files/i);
      assert.match(answer, /optional audit logging/i);
      assert.match(answer, /never source code/i);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});


test("hatch celebration respects the reduced-motion preference", async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const { context, page } = await createPage(browser, 1280);
    try {
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const prompt of await page.locator(".quick-prompts .prompt").all()) {
        await prompt.click();
      }

      const durations = await page.evaluate(() => ({
        confetti: getComputedStyle(document.querySelector("#game-confetti span")).animationDuration,
        arms: getComputedStyle(document.querySelector("#egg-art .robot-arm-left")).animationDuration,
        hatchlingDelay: getComputedStyle(document.querySelector("#egg-art .hatchling")).transitionDelay
      }));
      assert.ok(parseFloat(durations.confetti) <= 0.01,
        `confetti should respect reduced motion: ${JSON.stringify(durations)}`);
      assert.ok(parseFloat(durations.arms) <= 0.01,
        `robot clapping should respect reduced motion: ${JSON.stringify(durations)}`);
      assert.equal(durations.hatchlingDelay, "0s",
        `the hatching reveal should not be delayed for reduced motion: ${JSON.stringify(durations)}`);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});
