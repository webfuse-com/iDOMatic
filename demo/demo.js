(() => {
	const DEFAULT_HTML_INPUT = `
<section id="menu" class="container" data-v-7f3a2b>
  <!-- Pizza menu -->
  <div>
    <div><h1 role="heading">Our Pizza</h1></div>
  </div>
  <ul role="list">
    <li>
      <svg viewBox="0 0 24 24"><title>Margherita</title><path d="M12 2 2 22h20z"/></svg>
      <h2>Margherita</h2>
      <p>
        Mozzarella,   tomatoes and basil.
      </p>
      <span aria-hidden="false"></span>
      <button type="submit" title="Add to order" onclick="add(1)"></button>
    </li>
    <li>
      <img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==" alt="Capricciosa" loading="lazy">
      <h2>Capricciosa</h2>
      <p>Ham, mushrooms,<br> artichokes and olives.</p>
      <span><i class="fa fa-star"></i> Bestseller</span>
      <div style="cursor: pointer">Details</div>
    </li>
  </ul>
  <img src="https://pixel.example.com/t.gif" width="1" height="1">
  <script>trackView("menu");</script>
</section>
		`.trim();
	// Appended to the input per callback: an example the callback applies to
	const CALLBACK_PRESETS = {
		"normalizers.formState": `
<label>Size <select><option>Small</option><option>Large</option></select></label>
<label>Spiciness <input type="range"></label>
		`,
		"normalizers.imageSource": `
<img srcset="https://example.com/funghi-1x.jpg 1x, https://example.com/funghi-2x.jpg 2x" alt="Funghi">
		`,
		"normalizers.generatedText": `
<style>.new::after { content: " (new)"; }</style>
<h2 class="new">Funghi</h2>
		`,
		"normalizers.svg": `
<svg viewBox="0 0 24 24" aria-label="Vegetarian"><circle cx="12" cy="12" r="10"/></svg>
		`,
		"normalizers.iconClass": `
<button type="button"><i class="fa fa-cart-shopping"></i></button>
		`,
		"normalizers.textLabelAttribute": `
<a href="#order" aria-label="Order now"></a>
		`,
		"normalizers.clickSignal": `
<span style="cursor: pointer">Show more</span>
		`,
		"normalizers.url": `
<a href="${new URL("menu.html", location.href).href}">Full menu</a>
		`,
		"normalizers.dataURL": `
<a href="data:text/plain;base64,UGl6emEgbWVudQ==" download="menu.txt">Download menu</a>
		`,
		"normalizers.wrapper": `
<div>
  <div><p>Open daily from 11:00.</p></div>
</div>
		`,
		"filters.element": `
<p>Order online.</p>
<noscript>Enable JavaScript to order.</noscript>
<template><li>Pizza</li></template>
<link rel="preload" href="font.woff2" as="font">
		`,
		"filters.attribute": `
<p style="color: tomato" data-reactid="7" onmouseover="hint()">Delivery in 30 minutes.</p>
		`,
		"filters.comment": `
<p>Prices on request.<!-- TODO: add prices --></p>
		`,
		"filters.emptyAttribute": `
<p class="" id="">Free delivery.</p>
		`,
		"filters.defaultAttribute": `
<form method="get"><input type="text" name="address"></form>
		`,
		"filters.implicitRole": `
<nav role="navigation"><a href="#menu" role="link">Menu</a></nav>
		`,
		"filters.redundantAria": `
<button type="button" aria-label="Order" aria-disabled="false">Order</button>
		`,
		"filters.emptyImage": `
<img class="lazy">
		`,
		"filters.emptyNode": `
<div></div>
<p>   </p>
		`,
		"filters.whitespace": `
<p>
  Crispy    crust,
      soft   center.
</p>
		`
	};
	// Recommended order: normalizers first, filters after; the wrapper unwraps what filters left, whitespace collapses last
	const PIPELINE = [
		"normalizers.formState",
		"normalizers.imageSource",
		"normalizers.generatedText",
		"normalizers.svg",
		"normalizers.iconClass",
		"normalizers.textLabelAttribute",
		"normalizers.clickSignal",
		"normalizers.url",
		"normalizers.dataURL",
		"filters.element",
		"filters.attribute",
		"filters.comment",
		"filters.emptyAttribute",
		"filters.defaultAttribute",
		"filters.implicitRole",
		"filters.redundantAria",
		"filters.emptyImage",
		"filters.emptyNode",
		"normalizers.wrapper",
		"filters.whitespace"
	];
	// Common icon font class prefixes (e.g., fa-star, bi-star, mdi-star)
	const ICON_CLASS_PREFIXES = [ "fa", "bi", "glyphicon", "icon", "la", "mdi", "ri", "ti" ];
	const MIN_PANEL_WIDTH_FRACTION = 0.2;
	// Styles apply, so callbacks can read computed styles; scripts do not run
	const SOURCE_FRAME_CONTENT_SECURITY_POLICY = "default-src 'none'; img-src * data: blob:; style-src * 'unsafe-inline'; font-src * data:";
	const OUTPUT_FRAME_CONTENT_SECURITY_POLICY = "default-src 'none'; img-src * data: blob:";
	const DEMO_ATTRIBUTE_NAME = "data-idomatic-demo";
	const DOCTYPE_PATTERN = /^\s*<!doctype[^>]*>/i;
	const DOCUMENT_PATTERN = /^\s*(<!doctype\b|<html\b)/i;
	const TOOLTIP_OFFSET = 5;
	const TOOLTIP_SHOW_TIMEOUT_MS = 200;
	const TOOLTIP_HIDE_TIMEOUT_MS = 150;
	const SCREEN_S_MEDIA_QUERY = "(max-width: 920px)";

	const textareaHTMLInput = document.querySelector("textarea[name='html-input']");
	const textareaHTMLOutput = document.querySelector("textarea[name='html-output']");
	const textareaA11yTreeOutput = document.querySelector("textarea[name='a11y-tree-output']");
	const outputTextareas = [
		textareaHTMLOutput,
		textareaA11yTreeOutput
	];
	const outputTabs = textareaHTMLOutput.closest(".tabs");
	const sourceFrame = document.querySelector("[data-frame='source']");
	const outputFrame = document.querySelector("[data-frame='output']");
	const panelContainer = document.querySelector("main");
	const panels = [ ...document.querySelectorAll(".panel") ];
	const resizers = [ ...document.querySelectorAll(".resizer") ];
	const tabs = [ ...document.querySelectorAll(".tabs") ];
	const metaElements = Object.fromEntries(
		[ ...document.querySelectorAll("[data-results] [data-key]") ]
			.map(element => [ element.dataset.key, element ])
	);
	const callbackPresetButtons = [ ...document.querySelectorAll("button[data-callback-preset]") ];
	const copyButtons = [ ...document.querySelectorAll("button[data-copy]") ];
	const clearButtons = [ ...document.querySelectorAll("button[data-clear]") ];
	const closeButtons = [ ...document.querySelectorAll("button[data-close]") ];
	const callbacksButtons = [ ...document.querySelectorAll("button[data-callbacks]") ];
	const tooltips = [ ...document.querySelectorAll(".tooltip") ];
	const callbackInputs = Object.fromEntries(
		[ ...document.querySelectorAll("form[name='idiomization-params'] input[data-callback]") ]
			.map(input => [ input.dataset.callback, input ])
	);

	const state = {
		sourceHTML: null,
		sourceLoad: null,
		originalSize: 0,
		updateCount: 0
	};


	function formatNumber(num) {
		return num.toLocaleString("en-US", {
			maximumFractionDigits: 2
		});
	}

	function formatBytes(bytes) {
		return (bytes >= 2**10)
			? `${formatNumber(bytes / 2**10)} kB`
			: `${formatNumber(bytes)} B`;
	}

	function isDocumentInput(htmlInput) {
		return DOCUMENT_PATTERN.test(htmlInput);
	}

	function getActiveCallbackPaths() {
		return PIPELINE
			.filter(path => callbackInputs[path]?.checked);
	}

	function getCallbackSettings(path) {
		switch(path) {
			case "normalizers.iconClass":
				return { iconClassPrefixes: ICON_CLASS_PREFIXES };
		}

		return null;
	}

	function getCallbacks() {
		return getActiveCallbackPaths()
			.map(path => {
				const [ group, name ] = path.split(".");
				const callback = idomatic[group][name];
				const settings = getCallbackSettings(path);

				return settings
					? callback.withSettings(settings)
					: callback;
			});
	}

	function createFrameDocument(html, contentSecurityPolicy) {
		const meta = `<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy}" ${DEMO_ATTRIBUTE_NAME}="csp">`;
		// After a doctype: before it, the document would render in quirks mode
		const doctype = html.match(DOCTYPE_PATTERN)?.[0] ?? "";

		return `${doctype}${meta}${html.slice(doctype.length)}`;
	}

	function loadSourceFrame(htmlInput) {
		if(htmlInput === state.sourceHTML) return state.sourceLoad;

		state.sourceHTML = htmlInput;
		state.sourceLoad = new Promise(resolve => {
			sourceFrame.addEventListener("load", resolve, {
				once: true
			});

			sourceFrame.srcdoc = createFrameDocument(htmlInput, SOURCE_FRAME_CONTENT_SECURITY_POLICY);
		});

		return state.sourceLoad;
	}

	function idiomizeSource(htmlInput) {
		const sourceDocument = sourceFrame.contentDocument;
		const isDocument = isDocumentInput(htmlInput);

		// A fragment is parsed into the body: idiomize (and serialise) the body's content only
		const result = idomatic.idiomize(
			isDocument ? sourceDocument : sourceDocument.body,
			getCallbacks()
		);

		if(!result) return "";

		result
			.querySelector?.(`[${DEMO_ATTRIBUTE_NAME}]`)
			?.remove();

		return (result.nodeType !== Node.ELEMENT_NODE)
			? result.textContent
			: isDocument
				? result.outerHTML
				: result.innerHTML;
	}

	function getAccessibilityTreeRepresentation(dom) {
		const tree = new AccessibilityTree(dom)
			.build()
			.toString({
				collapseEmptyProperties: true
			});

		const removeSource = ({
			source,
			children,
			...node
		}) => {
			return {
				...node,
				...(children ? { children: children.map(removeSource) } : {})
			};
		};

		return jsyaml.dump(removeSource(JSON.parse(tree)), {
			lineWidth: -1
		});
	}

	function parseOutput(htmlInput, htmlOutput) {
		const dom = new DOMParser().parseFromString(htmlOutput, "text/html");

		return isDocumentInput(htmlInput)
			? dom
			: dom.body;
	}

	function updateMeta(meta) {
		for(const [key, value] of Object.entries(meta)) {
			const span = metaElements[key];

			if(!span) continue;

			span.textContent = value;
		}
	}

	function updateSizeMeta() {
		const textarea = outputTabs.querySelector(".tabs-body > .active textarea");

		if(!textarea || !state.originalSize) return;

		const size = textarea.value.length;

		updateMeta({
			tokenEstimate: formatNumber(Math.round(size / 4)),
			sizeRatio: Math.round(size / state.originalSize * 100),
			originalSize: formatBytes(state.originalSize),
			snapshotSize: formatBytes(size)
		});
	}

	async function updateState() {
		const id = ++state.updateCount;
		const htmlInput = textareaHTMLInput.value;

		// Callbacks read the live DOM (e.g., computed styles): render the input first
		await loadSourceFrame(htmlInput);

		if(id != state.updateCount) return;

		let htmlOutput;

		const start = performance.now();
		try {
			htmlOutput = idiomizeSource(htmlInput);
		} catch(err) {
			outputTextareas.forEach(textarea => {
				textarea.value = err;

				textarea.classList.add("error");
			});

			console.error(err);

			return;
		}
		const duration = performance.now() - start;

		outputTextareas.forEach(textarea => {
			textarea.classList.remove("error");
		});

		textareaHTMLOutput.value = htmlOutput;
		textareaA11yTreeOutput.value = getAccessibilityTreeRepresentation(parseOutput(htmlInput, htmlOutput));
		outputFrame.srcdoc = createFrameDocument(htmlOutput, OUTPUT_FRAME_CONTENT_SECURITY_POLICY);

		state.originalSize = htmlInput.length;

		updateMeta({
			duration: formatNumber(Math.round(duration))
		});

		updateSizeMeta();
	}


	function setupTabs() {
		tabs
			.map(tabs => ({
				buttons: [ ...tabs.querySelectorAll(".tabs-header > button") ],
				tabViews: [ ...tabs.querySelectorAll(".tabs-body > *") ]
			}))
			.forEach(({ buttons, tabViews }) => {
				const activateTab = index => {
					buttons
						.forEach((button, i) => {
							button.classList.toggle("active", i == index);
						});
					tabViews
						.forEach((tabView, i) => {
							tabView.classList.toggle("active", i == index);
						});
				};

				buttons.forEach((button, i) => {
					button
						.addEventListener("click", () => {
							activateTab(i);
						});
				});

				activateTab(0);
			});
	}

	function setupSizeMeta() {
		outputTabs.querySelectorAll(".tabs-header > button")
			.forEach(button => {
				button.addEventListener("click", updateSizeMeta);
			});
	}

	function setupCopyButtons() {
		copyButtons
			.forEach(button => {
				const textarea = document.querySelector(`textarea[name='${button.dataset.copy}']`);
				const label = button.textContent;

				button
					.addEventListener("click", async () => {
						await navigator.clipboard.writeText(textarea.value);

						button.textContent = "Copied";

						setTimeout(() => {
							button.textContent = label;
						}, 1500);
					});
			});
	}

	function setupClearButtons() {
		clearButtons
			.forEach(button => {
				const textarea = document.querySelector(`textarea[name='${button.dataset.clear}']`);

				button
					.addEventListener("click", () => {
						textarea.value = "";

						textarea.focus();
						textarea.dispatchEvent(new Event("input"));
					});
			});
	}

	function setupCloseButtons() {
		closeButtons
			.forEach(button => {
				button
					.addEventListener("click", () => {
						button.parentElement.classList.add("hide");
				});
			});
	}

	function setupInputs() {
		Object.values(callbackInputs)
			.forEach(input => {
				input.addEventListener("change", updateState);
			});

		textareaHTMLInput.addEventListener("input", updateState);
	}

	function setupCallbacksButtons() {
		callbacksButtons
			.forEach(button => {
				button
					.addEventListener("click", () => {
						const checked = !!parseInt(button.dataset.callbacks);

						Object.values(callbackInputs)
							.forEach(input => {
								input.checked = checked;
							});

						updateState();
					});
			});
	}

	function appendHTML(html) {
		textareaHTMLInput.value = [ textareaHTMLInput.value.trimEnd(), html.trim() ]
			.filter(Boolean)
			.join("\n");

		updateState();
	}

	function setupCallbackPresets() {
		callbackPresetButtons
			.forEach(button => {
				const path = button.dataset.callbackPreset;

				button
					.addEventListener("click", () => {
						callbackInputs[path].checked = true;

						appendHTML(CALLBACK_PRESETS[path]);
					});
			});
	}

	function setupTooltips() {
		tooltips
			.forEach(tooltip => {
				const content = tooltip.querySelector(".tooltip-content");

				let timeout;

				const show = (delay = 0) => {
					clearTimeout(timeout);

					if(content.matches(":popover-open")) return;

					timeout = setTimeout(() => {
						const isScreenS = matchMedia(SCREEN_S_MEDIA_QUERY).matches;

						content.style.width = isScreenS
							? `${document.documentElement.clientWidth - 2 * TOOLTIP_OFFSET}px`
							: "";
						content.style.maxWidth = isScreenS
							? "none"
							: "";

						content.showPopover();

						const rect = tooltip.getBoundingClientRect();
						const top = Math.min(rect.top, innerHeight - TOOLTIP_OFFSET - content.offsetHeight);
						const left = isScreenS
							? TOOLTIP_OFFSET
							: (rect.right + TOOLTIP_OFFSET + content.offsetWidth > innerWidth)
								? rect.left - TOOLTIP_OFFSET - content.offsetWidth
								: rect.right + TOOLTIP_OFFSET;

						content.style.top = `${Math.max(TOOLTIP_OFFSET, top)}px`;
						content.style.left = `${Math.max(TOOLTIP_OFFSET, left)}px`;
					}, delay);
				};

				const hide = (delay = 0) => {
					clearTimeout(timeout);

					timeout = setTimeout(() => {
						content.matches(":popover-open")
							&& content.hidePopover();
					}, delay);
				};

				tooltip
					.addEventListener("pointerenter", e => {
						if(e.pointerType !== "mouse") return;

						show(TOOLTIP_SHOW_TIMEOUT_MS);
					});
				tooltip
					.addEventListener("pointerleave", e => {
						if(e.pointerType !== "mouse") return;

						hide(TOOLTIP_HIDE_TIMEOUT_MS);
					});
				tooltip
					.addEventListener("pointerup", e => {
						if(e.pointerType === "mouse" || content.contains(e.target)) return;

						content.matches(":popover-open")
							? hide()
							: show();
					});
				document
					.addEventListener("pointerdown", e => {
						if(e.pointerType === "mouse" || tooltip.contains(e.target)) return;

						hide();
					});
			});
	}

	function setupResizers() {
		let fractions = panels.map(() => 1 / panels.length);

		const applyLayout = () => {
			panelContainer.style.gridTemplateColumns = fractions
				.map(f => `minmax(0, ${f}fr)`)
				.join(" var(--space-s) ");
		};

		const stopResizing = (resizer, e) => {
			if(resizer.hasPointerCapture(e.pointerId)) {
				resizer.releasePointerCapture(e.pointerId);
			}

			document.body.classList.remove("resizing");
		};

		applyLayout();

		resizers
			.forEach((resizer, i) => {
				let startX, startA, startB;

				resizer
					.addEventListener("pointerdown", e => {
						resizer.setPointerCapture(e.pointerId);

						document.body.classList.add("resizing");

						startX = e.clientX;
						startA = fractions[i];
						startB = fractions[i + 1];
					});

				resizer
					.addEventListener("pointermove", e => {
						if(!resizer.hasPointerCapture(e.pointerId)) return;

						const style = getComputedStyle(panelContainer);
						const resizerTotal = resizers.reduce((sum, r) => sum + r.offsetWidth, 0);
						const available = panelContainer.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - resizerTotal;

						if(available <= 0) return;

						const delta = (e.clientX - startX) / available;
						const pair = startA + startB;
						const min = Math.min(MIN_PANEL_WIDTH_FRACTION, pair / 2);
						const a = Math.min(Math.max(startA + delta, min), pair - min);

						fractions[i] = a;
						fractions[i + 1] = pair - a;

						applyLayout();
					});

				resizer
					.addEventListener("pointerup", e => {
						stopResizing(resizer, e);
					});
				resizer
					.addEventListener("pointercancel", e => {
						stopResizing(resizer, e);
					});
			});
	}


	setupTabs();
	setupSizeMeta();
	setupCopyButtons();
	setupClearButtons();
	setupCloseButtons();
	setupInputs();
	setupCallbacksButtons();
	setupCallbackPresets();
	setupTooltips();
	setupResizers();

	textareaHTMLInput.value ||= DEFAULT_HTML_INPUT;

	updateState()
		.finally(() => {
			document.body
				.classList
				.add("ready");
		});
})();