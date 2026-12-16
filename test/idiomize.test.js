import { readFile, writeFile } from "fs/promises";
import { join } from "path";

import "./test.js";


const TEST_NAME = "idiomize";
const TESTS = [
    // Filters
    {
        name: "filters/emptyNode",
        callbacks: [ "filters.emptyNode" ],
        verbatim: true
    },
    {
        name: "filters/whitespace",
        callbacks: [ "filters.whitespace" ],
        verbatim: true
    },
    // Normalizers
    {
        name: "normalizers/clickSignal",
        callbacks: [ "normalizers.clickSignal" ]
    },
    {
        name: "normalizers/formState",
        callbacks: [ "normalizers.formState" ]
    },
    {
        name: "normalizers/generatedText",
        callbacks: [ "normalizers.generatedText" ]
    },
    {
        name: "normalizers/generatedText.withLabels",
        callbacks: [ "normalizers.generatedText", "normalizers.iconClass", "normalizers.textLabelAttribute" ]
    },
    {
        name: "normalizers/iconClass",
        callbacks: [ [ "normalizers.iconClass", { iconClassPrefixes: [ "fa", "icon" ] } ] ]
    },
    {
        name: "normalizers/iconClass.glyphsOff",
        callbacks: [ [ "normalizers.iconClass", { iconClassPrefixes: [ "fa", "icon" ], iconGlyphs: false } ] ]
    },
    {
        name: "normalizers/imageSource",
        callbacks: [ "normalizers.imageSource" ]
    },
    {
        name: "normalizers/svg",
        callbacks: [ "normalizers.svg" ]
    },
    {
        name: "normalizers/textLabelAttribute",
        callbacks: [ "normalizers.textLabelAttribute" ]
    },
    {
        name: "normalizers/url",
        callbacks: [ "normalizers.url" ]
    },
    // API: no callbacks
    {
        name: "api/expose"
    },
];


function formatHTML(html) {
    const indentation = " ".repeat(4);

    html = html.replace(/>\s+</g, "><").trim();

    const tokens = html.match(/<!--[\s\S]*?-->|<\/?[^>]+>|[^<]+/g) || [];
    const output = [];

    let indent = 0;

    for(let token of tokens) {
        token = token.trim();

        if(!token) continue;

        const isClosingTag = /^<\//.test(token);
        const isOpeningTag =
            /^<[^!/][^>]*>$/.test(token) &&
            !/\/>$/.test(token) &&
            !isClosingTag;
        const isVoidTag = /^<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)\b/i.test(token);
        const isInlinePair = /^<[^/!][^>]*>.*<\/[^>]+>$/.test(token);

        if(isClosingTag) {
            indent--;
        }

        output.push(indentation.repeat(Math.max(indent, 0)) + token);

        if(
            isOpeningTag &&
            !isVoidTag &&
            !isInlinePair
        ) {
            indent++;
        }
    }

    return output.join("\n");
}

function normalizeHTML(html) {
    return html
        .replace(/>\s+/g, '>')
        .replace(/\s+</g, '<')
        .replace(/\s+/g, ' ')
        .trim();
}


test("idiomize()", async () => {
    await Promise.all(
        TESTS
            .map(async reference => {
                const testFileURL = `file://${join(import.meta.dirname, TEST_NAME, `${reference.source ?? reference.name}.test.html`)}`;

                const returnValue = await runBrowser(testFileURL, async (callbackPaths, options, inPlace) => {
                    const TARGET_ELEMENT_KEY = "TARGET";

                    try {
                        const library = window.idomatic;

                        // Functions cannot be passed into the page: resolved by path within the library
                        // As path, or as [ path, settings ] for a callback compiled with custom settings
                        const callbacks = callbackPaths
                            .map(entry => {
                                const [ path, settings ] = Array.isArray(entry) ? entry : [ entry ];
                                const callback = path
                                    .split(".")
                                    .reduce((scope, key) => scope?.[key], library);

                                if(typeof callback !== "function") {
                                    throw new Error(`Unknown callback '${path}'`);
                                }

                                if(settings === undefined) return callback;

                                if(typeof callback.withSettings !== "function") {
                                    throw new Error(`Callback '${path}' takes no settings`);
                                }

                                return callback.withSettings(settings);
                            });

                        const dom = (
                            window[TARGET_ELEMENT_KEY]
                            ?? document.querySelector(`#${TARGET_ELEMENT_KEY}`)
                        )
                            ?? document;
                        const transformed = library.idiomize(
                            dom,
                            callbacks,
                            inPlace ? { ...options, virtualDOM: dom } : options
                        );

                        // Frame documents are transformed in place as well, yet not serialized along with the frame
                        const snapshot = element => {
                            const clone = element.cloneNode(true);
                            const cloneFrames = clone.querySelectorAll("iframe, frame");

                            element.querySelectorAll("iframe, frame")
                                .forEach((frame, index) => {
                                    frame.contentDocument?.documentElement
                                        && cloneFrames[index].appendChild(snapshot(frame.contentDocument.documentElement));
                                });

                            return clone;
                        };

                        const wrapper = document.createElement('div');

                        transformed
                            && wrapper.appendChild(inPlace ? snapshot(transformed) : transformed);

                        return {
                            result: wrapper.getHTML({
                                serializableShadowRoots: true
                            })
                        };
                    } catch (err) {
                        return {
                            error: err?.message || String(err)
                        };
                    }
                }, [ reference.callbacks ?? [], reference.options ?? {}, !!reference.inPlace ]);

                // Fail the case, not the remaining ones still running
                if (returnValue.error) {
                    console.error(`\x1b[31m• '${reference.name}': ${returnValue.error}\x1b[0m`);

                    process.exitCode = 2;

                    return;
                }

                console.log(`\x1b[2m• '${reference.name}' (${(reference.callbacks ?? []).map(entry => Array.isArray(entry) ? `${entry[0]} (custom)` : entry).join(", ") || "no callbacks"})\x1b[0m`);

                const actual = returnValue.result;

                await writeFile(
                    join(import.meta.dirname, TEST_NAME, `${reference.name}.actual.test.html`),
                    !reference.verbatim ? formatHTML(actual) : actual
                );

                const expected = (await readFile(
                    join(import.meta.dirname, TEST_NAME, `${reference.source ?? reference.name}.expected.test.html`))
                ).toString();

                assertEqual(
                    !reference.verbatim ? normalizeHTML(actual) : actual,
                    !reference.verbatim ? normalizeHTML(expected) : expected,
                    `Invalid transformed DOM ('${reference.name}')`
                );
            })
    );
});