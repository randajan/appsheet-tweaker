import slib, { argv } from "@randajan/simple-lib";


slib(argv.isBuild, {
    lib:{
        minify:argv.isBuild,
        bundle:[
            "preact",
            "preact/hooks",
            "@preact/signals"
        ],
        loader:{
            ".js":"jsx",
            ".css":"text"
        },
        entries:[ "./index.js"],
        standalone:"tamperMonkey"
    },
    
})
