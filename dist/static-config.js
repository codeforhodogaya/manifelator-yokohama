/* MIT. Static Pages profile; identifiers and navigation are deliberately separate. */
(function(root){'use strict';
 const basePath='/manifelator-yokohama/';
 const config=Object.freeze({version:'0.35.1-static.1',sourceVersion:'0.35.0',basePath,canonicalURL:'https://codeforhodogaya.github.io/manifelator-yokohama/',serverFeatures:false,
 stoppedRoutes:Object.freeze(['registry','activity','dialogue','github','analysis','legal','maps','citizens']),
 appURL:path=>basePath+String(path).replace(/^\/+/,'')});
 root.ManifelatorStatic=config;if(typeof module==='object')module.exports=config;
})(typeof window==='undefined'?globalThis:window);
