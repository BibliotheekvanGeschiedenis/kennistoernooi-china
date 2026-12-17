#!/bin/sh
cd "$(dirname "$0")"
OUT=../index.html
{
echo '<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kennistoernooi China 1842–2001</title><style>'
cat style.css
echo '</style></head><body><div id="app"></div><noscript>Open dit bestand in Chrome, Edge of Firefox (niet in het voorbeeldvenster van Teams).</noscript>'
echo '<script>/*! PeerJS 1.5.5 | MIT License | https://peerjs.com */'
sed 's#//\# sourceMappingURL=peerjs.min.js.map##' peerjs.min.js
echo '</script><script>'
cat questions.js game.js
echo '</script></body></html>'
} > $OUT
ls -la $OUT
