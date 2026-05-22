const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'style.css');
const cssContent = fs.readFileSync(cssPath, 'utf-8');

let braces = 0;
let lineNum = 1;
let charNum = 0;

for (let i = 0; i < cssContent.length; i++) {
    const char = cssContent[i];
    charNum++;
    if (char === '\n') {
        lineNum++;
        charNum = 0;
    }

    if (char === '{') {
        braces++;
    } else if (char === '}') {
        braces--;
        if (braces < 0) {
            console.log(`Error: Extra closing brace '}' at line ${lineNum}, char ${charNum}`);
            break;
        }
    }
}

if (braces > 0) {
    console.log(`Error: Unclosed brace(s). Total open braces remaining: ${braces}`);
} else if (braces === 0) {
    console.log("Braces are balanced! CSS file format is structurally okay.");
}
