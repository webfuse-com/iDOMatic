// Cases by group: pages and expected outcomes in a directory of the group's name, named after the cases
export default {
    // Filters
    filters: [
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
            name: "emptyNode",
            callbacks: [ "filters.emptyNode" ],
            verbatim: true
        },
        {
            name: "implicitRole",
            callbacks: [ "filters.implicitRole" ]
        },
        {
            name: "nonContent",
            callbacks: [ "filters.nonContent" ]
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
            name: "whitespace.adjacent",
            callbacks: [ "filters.whitespace" ],
            verbatim: true
        }
    ],
    // Normalizers
    normalizers: [
        {
            name: "clickSignal",
            callbacks: [ "normalizers.clickSignal" ]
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
    // API: without callbacks
    api: [
        {
            name: "expose"
        }
    ]
};