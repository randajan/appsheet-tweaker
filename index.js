import slib, { argv } from "@randajan/simple-lib";


slib(argv.isBuild, {
    lib:{
        minify:argv.isBuild,
        loader:{
            ".js":"jsx",
            ".css":"text"
        },
        entries:[ "./index.js"],
        standalone:"tamperMonkey"
    },
    
})
