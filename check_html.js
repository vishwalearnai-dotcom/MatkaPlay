const fs = require('fs');
const path = require('path');

// We can use native regex or a simple stack parser to check html tags
const htmlPath = path.join(__dirname, 'index.html');
const htmlContent = fs.readFileSync(htmlPath, 'utf-8');

// A very simple tags match validator
const tagRegex = /<\/?([a-zA-Z0-9\-]+)(?:\s+[^>]*)?>/g;
let match;
const stack = [];
const selfClosingTags = new Set([
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
    'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

let lineNum = 1;
let index = 0;

// Track line numbers
const lines = htmlContent.split('\n');
function getLineNumber(pos) {
    let currentPos = 0;
    for (let i = 0; i < lines.length; i++) {
        currentPos += lines[i].length + 1; // +1 for newline
        if (currentPos >= pos) {
            return i + 1;
        }
    }
    return lines.length;
}

while ((match = tagRegex.exec(htmlContent)) !== null) {
    const fullTag = match[0];
    const tagName = match[1].toLowerCase();
    const isClosing = fullTag.startsWith('</');
    const pos = match.index;
    const line = getLineNumber(pos);

    if (selfClosingTags.has(tagName) || fullTag.endsWith('/>')) {
        continue;
    }

    if (isClosing) {
        if (stack.length === 0) {
            console.log(`Error: Extra closing tag </${tagName}> at line ${line}`);
        } else {
            const lastTag = stack.pop();
            if (lastTag.name !== tagName) {
                console.log(`Error: Mismatched tags. Expected </${lastTag.name}> (opened at line ${lastTag.line}) but found </${tagName}> at line ${line}`);
            }
        }
    } else {
        stack.push({ name: tagName, line: line });
    }
}

if (stack.length > 0) {
    console.log(`Error: Unclosed tag(s) remaining at the end:`);
    stack.forEach(t => console.log(`  <${t.name}> opened at line ${t.line}`));
} else {
    console.log("HTML tags are fully balanced!");
}
