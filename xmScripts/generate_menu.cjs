//Hack to create a 'menu' of all available courses in this repo
// To be moved into tex4npm !
//
const fs = require('fs');
const path = require('path');

const root = 'dist';
const output = path.join(root, 'index.html');

function walk(dir) {
    let files = [];

    fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            files = files.concat(walk(fullPath));
        } else if (entry.isFile() && entry.name.endsWith('.html')) {
            files.push(fullPath);
        }
    });

    return files;
}

const result = [];

walk(root).sort().forEach(file => {
    // Do not include the generated index itself
    if (path.resolve(file) === path.resolve(output)) return;

    const html = fs.readFileSync(file, 'utf8');

    // Check for the description meta tag
    if (!/<meta\s+name=["']description["']\s+content=["']xourse["']\s*\/?>/i.test(html)) {
        return;
    }

    // Extract the contents of div.ximera-title
    const match = html.match(
        /<div\b[^>]*class=["'][^"']*\bximera-title\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i
    );

    if (!match) return;

    const relativePath = path.relative(root, file).split(path.sep).join('/');

    result.push(
        '<li><a href="' + relativePath + '">' +
        match[1].trim() +
        '</a></li>'
    );
});

fs.writeFileSync(output, 
    '<!DOCTYPE html>' + '\n'+
    '<html lang="en"><head><meta charset="utf-8">' + '\n'+
    '<title>Ximera Courses</title>' + '\n'+
    '</head><body>' + '\n'+
    '<ol>' + '\n'+
    result.join('\n') + '\n' +
    '</ol>' + '\n'+
    '</html>' + '\n'
    , 'utf8');

console.log('Generated ' + output);