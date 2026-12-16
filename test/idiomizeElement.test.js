import { join } from "path";

import "./test.js";


const TEST_NAME = "idiomizeElement";
// Run in the page, each on a fresh one: passed in by source, so self-contained
const CASES = [
    // Kept: undefined returned; in place by default
    {
        name: "inPlace",
        run: () => {
            const { idiomizeElement, normalizers } = window.idomatic;
            const button = document.querySelector(".in-place");
            const replacement = idiomizeElement(button, [ normalizers.textLabelAttribute ]);

            return {
                replacement: String(replacement),
                text: button.textContent
            };
        },
        expected: {
            replacement: "undefined",
            text: "In place"
        }
    },
    // Into a virtual element of one's own: the live one unchanged
    {
        name: "virtual",
        run: () => {
            const { idiomizeElement, normalizers } = window.idomatic;
            const live = document.querySelector(".live");
            const virtual = live.cloneNode(true);
            const replacement = idiomizeElement(live, [ normalizers.textLabelAttribute ], virtual);

            return {
                replacement: String(replacement),
                live: live.textContent,
                virtual: virtual.textContent
            };
        },
        expected: {
            replacement: "undefined",
            live: "",
            virtual: "Copy"
        }
    },
    // Replaced: returned, not applied
    {
        name: "replacement",
        run: () => {
            const { idiomizeElement, normalizers } = window.idomatic;
            const svg = document.querySelector(".replaced");
            const replacement = idiomizeElement(svg, [ normalizers.svg ]);

            return {
                replacement: replacement.outerHTML,
                isConnected: svg.isConnected
            };
        },
        expected: {
            replacement: "<img alt=\"Replaced\">",
            isConnected: true
        }
    },
    // Removed: null returned, not applied
    {
        name: "removal",
        run: () => {
            const { idiomizeElement } = window.idomatic;
            const span = document.querySelector(".removed");
            const replacement = idiomizeElement(span, [ () => null ]);

            return {
                replacement,
                isConnected: span.isConnected
            };
        },
        expected: {
            replacement: null,
            isConnected: true
        }
    },
    // In order; none after a replacement
    {
        name: "order",
        run: () => {
            const { idiomizeElement } = window.idomatic;
            const parent = document.querySelector(".parent");
            const calls = [];
            const recorder = name => () => { calls.push(name); };

            idiomizeElement(parent, [ recorder("first"), recorder("second") ]);
            idiomizeElement(parent, [ recorder("third"), () => null, recorder("skipped") ]);

            return calls;
        },
        expected: [ "first", "second", "third" ]
    },
    // The element only: no descendants
    {
        name: "elementOnly",
        run: () => {
            const { idiomizeElement } = window.idomatic;
            const visited = [];

            idiomizeElement(document.querySelector(".parent"), [ liveElement => { visited.push(liveElement.className); } ]);

            return visited;
        },
        expected: [ "parent" ]
    },
    // Without callbacks: kept
    {
        name: "noCallbacks",
        run: () => {
            const { idiomizeElement } = window.idomatic;

            return String(idiomizeElement(document.querySelector(".parent")));
        },
        expected: "undefined"
    },
    // With a callback compiled with custom settings: of the in-place page
    {
        name: "settings",
        source: "inPlace",
        run: () => {
            const { idiomizeElement, normalizers } = window.idomatic;
            const button = document.querySelector(".in-place");

            // 'title' only: the 'aria-label' disregarded
            idiomizeElement(button, [ normalizers.textLabelAttribute.withSettings({ labelAttributeNames: [ "title" ] }) ]);

            return button.textContent;
        },
        expected: ""
    },
    // Within a traversal of one's own, as of an embedding routine: element by element, in place, parents first
    {
        name: "traversal",
        run: () => {
            const { idiomizeElement, normalizers } = window.idomatic;
            const target = document.querySelector("#TARGET");
            const visited = [];
            const replacements = [];
            const callbacks = [
                liveElement => { visited.push(liveElement.tagName.toLowerCase()); },
                normalizers.svg,
                normalizers.formState,
                normalizers.textLabelAttribute,
                normalizers.wrapper
            ];
            const traverse = element => {
                const replacement = idiomizeElement(element, callbacks);

                // A descendant of its own (e.g., unwrapped): the walk continues in it, its replacement the element's
                if((replacement instanceof Element) && (replacement !== element) && element.contains(replacement)) {
                    const descendantReplacement = traverse(replacement);

                    return (descendantReplacement === undefined) ? replacement : descendantReplacement;
                }

                // Replaced or removed: its subtree not to be visited
                if(replacement !== undefined) return replacement;

                for(const child of [ ...element.children ]) {
                    const childReplacement = traverse(child);

                    (childReplacement !== undefined) && replacements.push([ child, childReplacement ]);
                }
            };

            traverse(target);

            // Applied once traversed: not to disturb it
            for(const [ element, replacement ] of replacements) {
                replacement ? element.replaceWith(replacement) : element.remove();
            }

            return {
                visited,
                images: [ ...target.querySelectorAll("img") ].map(image => image.alt),
                svgs: target.querySelectorAll("svg").length,
                value: target.querySelector(".typed").getAttribute("value"),
                label: target.querySelector("button").textContent,
                unwrapped: target.querySelector(".wrapped").parentElement === target
            };
        },
        expected: {
            visited: [ "div", "svg", "form", "input", "button", "i", "div", "p" ],
            images: [ "Logo" ],
            svgs: 0,
            value: "typed",
            label: "Close",
            unwrapped: true
        }
    }
];


test("idiomizeElement()", async () => {
    await Promise.all(
        CASES
            .map(async testCase => {
                const testFileURL = `file://${join(import.meta.dirname, TEST_NAME, `${testCase.source ?? testCase.name}.test.html`)}`;
                let result;

                try {
                    // Passed into the page by source
                    result = await runBrowser(testFileURL, testCase.run);
                } catch (err) {
                    // Fail the case, not the remaining ones still running
                    console.error(`\x1b[31m• '${testCase.name}': ${err?.message || String(err)}\x1b[0m`);

                    process.exitCode = 2;

                    return;
                }

                console.log(`\x1b[2m• '${testCase.name}'\x1b[0m`);

                assertEqual(
                    result,
                    testCase.expected,
                    // The outcome itself: no diff shown along with a message
                    `Invalid outcome ('${testCase.name}'): ${JSON.stringify(result)}, expected ${JSON.stringify(testCase.expected)}`
                );
            })
    );
});