// Only explicitly listed public runtime files enter the deployed output.
// Tests, workflows, package manifests, build source, and repository files stay out.
import {copyFileSync, lstatSync, mkdirSync, realpathSync, rmSync} from 'node:fs';
import {dirname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = realpathSync(dirname(fileURLToPath(import.meta.url)));
const output = resolve(root, 'dist');
const publicFiles = Object.freeze([
  "index.html",
  "favicon.svg",
  "manifest.webmanifest",
  "privacy.html",
  "terms.html",
  "legal.css",
  "install.js",
  "sw.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "images/rock.png",
  "images/paper.png",
  "images/scissors.png",
  "script/engine.mjs",
  "script/rock-paper.js",
  "styles/rock-paper.css",
  "rock papper scissor project/rock-paper-scissors.html",
  "rock papper scissor project/styles/rock-paper.css",
  "rock papper scissor project/script/rock-paper.js",
  "rock papper scissor project/images/rock.png",
  "rock papper scissor project/images/paper.png",
  "rock papper scissor project/images/scissors.png"
]);
if (process.argv.includes('--list')) {
  console.log(JSON.stringify(publicFiles));
} else {
  rmSync(output, {recursive:true,force:true});
  mkdirSync(output, {recursive:true});
  for (const file of publicFiles) {
    const source=resolve(root,file);
    const destination=resolve(output,file);
    if (!source.startsWith(root+sep) || !destination.startsWith(output+sep) ||
        realpathSync(source)!==source || !lstatSync(source).isFile()) {
      throw new Error('Invalid public file: '+file);
    }
    mkdirSync(dirname(destination), {recursive:true});
    copyFileSync(source,destination);
  }
  console.log('Public build: '+publicFiles.length+' allowlisted files.');
}
