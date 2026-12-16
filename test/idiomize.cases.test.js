// Cases by group: pages and expected outcomes in a directory of the group's name, named after the cases
export default {
    filters: [
        {
            name: "attribute",
            callbacks: [ "filters.attribute" ]
        },
        {
            name: "attribute.custom",
            callbacks: [ [ "filters.attribute", { attributeNames: [ "class", "tabindex" ] } ] ]
        },
        {
            name: "comment",
            callbacks: [ "filters.comment" ]
        },
        {
            name: "defaultAttribute",
            callbacks: [ "filters.defaultAttribute" ]
        },
        {
            name: "emptyAttribute",
            callbacks: [ "filters.emptyAttribute" ]
        },
        {
            name: "emptyImage",
            callbacks: [ "filters.emptyImage" ]
        },
        {
            name: "emptyImage.fromNormalizers",
            callbacks: [ "normalizers.svg", [ "normalizers.iconClass", { iconClassPrefixes: [ "fa" ] } ], "filters.emptyImage" ]
        },
        {
            name: "emptyImage.fromNormalizers.inPlace",
            source: "emptyImage.fromNormalizers",
            callbacks: [ "normalizers.svg", [ "normalizers.iconClass", { iconClassPrefixes: [ "fa" ] } ], "filters.emptyImage" ],
            inPlace: true
        },
        {
            name: "emptyNode",
            callbacks: [ "filters.emptyNode" ],
            verbatim: true
        },
        {
            name: "implicitRole",
            callbacks: [ "filters.implicitRole" ]
        },
        {
            name: "element",
            callbacks: [ "filters.element" ]
        },
        {
            name: "element.custom",
            callbacks: [ [ "filters.element", { tagNames: [ "ASIDE" ], selectors: [ ".ad", "[data-cookie-banner]" ] } ] ]
        },
        {
            name: "redundantAria",
            callbacks: [ "filters.redundantAria" ]
        },
        {
            name: "whitespace",
            callbacks: [ "filters.whitespace" ],
            verbatim: true
        },
        {
            name: "whitespace.collapse",
            callbacks: [ "filters.whitespace" ],
            verbatim: true
        },
        {
            name: "whitespace.fromNormalizers",
            callbacks: [ [ "normalizers.iconClass", { iconClassPrefixes: [ "fa" ] } ], "filters.whitespace" ],
            verbatim: true
        },
        {
            name: "whitespace.adjacent",
            callbacks: [ "filters.whitespace" ],
            verbatim: true
        }
    ],
    normalizers: [
        {
            name: "clickSignal",
            callbacks: [ "normalizers.clickSignal" ]
        },
        {
            name: "dataURL",
            callbacks: [ "normalizers.dataURL" ]
        },
        {
            name: "dataURL.short",
            callbacks: [ [ "normalizers.dataURL", { maxDataLength: 16 } ] ]
        },
        {
            name: "formState",
            callbacks: [ "normalizers.formState" ]
        },
        {
            name: "generatedText",
            callbacks: [ "normalizers.generatedText" ]
        },
        {
            name: "generatedText.withLabels",
            callbacks: [ "normalizers.generatedText", "normalizers.iconClass", "normalizers.textLabelAttribute" ]
        },
        {
            name: "iconClass",
            callbacks: [ [ "normalizers.iconClass", { iconClassPrefixes: [ "fa", "icon" ] } ] ]
        },
        {
            name: "iconClass.glyphsOff",
            callbacks: [ [ "normalizers.iconClass", { iconClassPrefixes: [ "fa", "icon" ], iconGlyphs: false } ] ]
        },
        {
            name: "imageSource",
            callbacks: [ "normalizers.imageSource" ]
        },
        {
            name: "svg",
            callbacks: [ "normalizers.svg" ]
        },
        {
            name: "textLabelAttribute",
            callbacks: [ "normalizers.textLabelAttribute" ]
        },
        {
            name: "url",
            callbacks: [ "normalizers.url" ]
        },
        {
            name: "wrapper",
            callbacks: [ "normalizers.wrapper" ]
        },
        {
            name: "wrapper.replacedChild",
            callbacks: [ "normalizers.wrapper", "normalizers.svg" ]
        }
    ],
    api: [
        {
            name: "expose"
        },
        {
            name: "pipeline",
            callbacks: [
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
            ]
        }
    ]
};