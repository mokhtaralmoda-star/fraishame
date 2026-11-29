import fs from 'node:fs';
import path from 'node:path';

const SNIPPET = `<!-- Snap Pixel Code -->
<script type='text/javascript'>
(function(e,t,n){if(e.snaptr)return;var a=e.snaptr=function()
{a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};
a.queue=[];var s='script';r=t.createElement(s);r.async=!0;
r.src=n;var u=t.getElementsByTagName(s)[0];
u.parentNode.insertBefore(r,u);})(window,document,
'https://sc-static.net/scevent.min.js');

snaptr('init', '3f98d0f2-74dc-423f-bf20-346becd2ff1f', {});

snaptr('track', 'PAGE_VIEW');

</script>
<!-- End Snap Pixel Code -->
`;

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!e.name.endsWith('.html')) continue;
    let s = fs.readFileSync(p, 'utf8');
    if (s.includes('snaptr')) continue;
    if (s.includes('</head>')) s = s.replace('</head>', SNIPPET + '</head>');
    else s = SNIPPET + s;
    fs.writeFileSync(p, s);
  }
}

walk('dist');
console.log('snap pixel injected');
