import { readFile } from "fs/promises";
import { join } from "path";
import { deepEqual } from "assert";

import puppeteer from "puppeteer";


const ARGS = process.argv.slice(2);
const HEADLESS = !ARGS.includes("--no-headless");
const KEEPALIVE = ARGS.includes("--keepalive");
const NO_HEADLESS_TIMEOUT = ARGS.includes("--timeout") ? parseInt(ARGS[ARGS.indexOf("--timeout") + 1]) : 2000;
const CONCURRENCY = ARGS.includes("--concurrency") ? parseInt(ARGS[ARGS.indexOf("--concurrency") + 1]) : 4;
const DEFAULT_VIEWPORT = [ 800, 600 ];
const LIBRARY_PATH = join(import.meta.dirname, "../dist.browser/iDOMatic.js");

const pendingBrowserSlots = [];

let hasError = false;
let runningBrowsers = 0;
// Shared by all runs: each runs in a context of its own
let browserPromise = null;
let librarySourcePromise = null;


async function acquireBrowserSlot() {
    if(runningBrowsers < CONCURRENCY) {
        runningBrowsers++;

        return;
    }

    await new Promise(resolve => pendingBrowserSlots.push(resolve));
}

function releaseBrowserSlot() {
    const next = pendingBrowserSlots.shift();

    next ? next() : runningBrowsers--;
}

function getBrowser() {
    browserPromise ??= puppeteer.launch({
        args: [
            `--window-size=${DEFAULT_VIEWPORT[0]},${DEFAULT_VIEWPORT[1]}`,
            '--allow-file-access-from-files',
            '--disable-web-security'
        ],
        defaultViewport: null,
        headless: HEADLESS
    });

    return browserPromise;
}

function getLibrarySource() {
    librarySourcePromise ??= readFile(LIBRARY_PATH)
        .then(source => source.toString());

    return librarySourcePromise;
}

async function cleanupBrowsers() {
    if(!browserPromise) return;

    const browser = browserPromise;

    browserPromise = null;

    try {
        await (await browser).close();
    } catch (err) {
        console.error(err);
    }
}

function wrapAssertion(cb, entry) {
    try {
        cb();
    } catch(err) {
        if(err.code !== "ERR_ASSERTION") {
            console.error(err);

            process.exitCode = 2;

            return;
        }

        Error.captureStackTrace(err, entry);

        hasError = true;

        console.error(`\x1b[31mAssertion Error${err.message ? ` '${err.message}'` : ""}\x1b[0m`);
        console.error(`\x1b[2m${err.stack.split("\n").slice(1).join("\n")}\x1b[0m`);
    }
}

async function runBrowserInSlot(url, inPageCallback, inPageCallbackArgs = [], options = {}) {
    const browser = await getBrowser();
    const context = await browser.createBrowserContext();

    try {
        const page = await context.newPage();

        page.on("pageerror", err => console.error(err));

        if(options.viewport) {
            await page.setViewport({
                width: options.viewport[0],
                height: options.viewport[1]
            });
        }

        await page.evaluateOnNewDocument(await getLibrarySource());

        await page.goto(url, {
            waitUntil: "load"
        });

        const result = await page.evaluate(inPageCallback, ...inPageCallbackArgs);

        !KEEPALIVE
            && await new Promise(r => setTimeout(async () => {
                await context.close();
                r();
            }, HEADLESS ? 0 : NO_HEADLESS_TIMEOUT));

        return result;
    } catch(err) {
        try {
            await context.close();
        } catch (err) {
            console.error(err);
        }

        throw err;
    }
}


global.assertEqual = function assertEqual(a, b, message) {
    wrapAssertion(() => deepEqual(a, b, message), assertEqual);
}

global.test = async function(title, cb) {
    console.log(`\x1b[2m> ${title}\x1b[0m`);

    process.on("exit", code => {
        code
            ? console.error(`\x1b[31mTests failed (exit code ${code}).\x1b[0m`)
            : console.log(`\x1b[32mTests succeeded.\x1b[0m`);
    });

    const t0 = Date.now();

    try {
        await cb();
    } catch(err) {
        console.error(err);

        hasError = true;
    }

    console.debug(`\x1b[2mRan ${Math.round(Date.now() - t0)}ms.\x1b[0m`);

    hasError && (process.exitCode = 1);

    // The shared browser would keep the process alive
    !KEEPALIVE
        && await cleanupBrowsers();
}

global.runBrowser = async function(...args) {
    await acquireBrowserSlot();

    try {
        return await runBrowserInSlot(...args);
    } finally {
        releaseBrowserSlot();
    }
}


process.on("exit", cleanupBrowsers);
process.on("SIGINT", async () => {
    await cleanupBrowsers();

    process.exit(2);
});
process.on("SIGTERM", async () => {
    await cleanupBrowsers();

    process.exit(2);
});