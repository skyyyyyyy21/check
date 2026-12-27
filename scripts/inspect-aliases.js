const fs = require('fs')

const source = fs.readFileSync('dist/build/h5/assets/app-main.js', 'utf8')
const names = [...new Set(source.match(/index\$[A-Za-z0-9_]+/g) || [])]

for (const name of names) {
  const index = source.indexOf(`const ${name} =`)
  console.log(`--- ${name} ---`)
  console.log(
    source
      .slice(index, index + 280)
      .split('\n')
      .slice(0, 8)
      .join('\n')
  )
}
