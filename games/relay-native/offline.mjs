// Bundle the two local dictionaries for browsers that block fetch on file://.
import {readFileSync, writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'

const root = new URL('./game/', import.meta.url)
const read = name => readFileSync(new URL(name, root), 'utf8')
function replaceOnce(input, marker, value) {
  const parts = input.split(marker)
  if (parts.length !== 2) throw new Error('Expected one occurrence of ' + marker)
  return parts.join(value)
}
const source = replaceOnce(read('main.js'),
  "const l=await (await fetch('./i18n/'+lang+'.json')).json()",
  'const l=lang==="en"?' + read('i18n/en.json') + ':' + read('i18n/zh-CN.json'))
const {outputFiles} = await build({
  stdin: {contents:source, resolveDir:fileURLToPath(root)},
  bundle:true, write:false, format:'iife', minify:true
})
const html = replaceOnce(read('index.html'), '<link rel="stylesheet" href="console.css">',
  '<style>' + read('console.css') + '</style>')
const bundle = outputFiles[0].text.replaceAll('</script', '<\\/script')
writeFileSync(process.argv[2] || 'Relay09.html', replaceOnce(html,
  '<script type="module" src="main.js"></script>',
  '<script>/* ' + read('vendor/LICENSE') + ' */\n' + bundle + '</script>'))
