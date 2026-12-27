/**
 * 将 Markdown 文档转换为格式化的 Word 文档。
 * 用法：node scripts/md-to-docx.js README.md 接口文档.docx
 * 保留脚本便于 README 更新后重新生成文档。
 */
const fs = require('fs')
const path = require('path')
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  HeadingLevel,
  AlignmentType,
  LevelFormat,
  BorderStyle,
  WidthType,
  ShadingType,
  TableOfContents,
  Header,
  Footer,
  PageNumber,
  PageBreak,
  ExternalHyperlink
} = require('docx')

const input = process.argv[2] || 'README.md'
const output = process.argv[3] || '接口文档.docx'
const md = fs.readFileSync(input, 'utf8')
const lines = md.split(/\r?\n/)

const FONT = 'Microsoft YaHei'
const PAGE_WIDTH = 11906
const PAGE_HEIGHT = 16838
const MARGIN = 1440
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2 // 9026 DXA

const border = { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' }
const borders = { top: border, bottom: border, left: border, right: border }
const cellMargins = { top: 80, bottom: 80, left: 120, right: 120 }

const numberingConfigs = [
  {
    reference: 'bullets',
    levels: [
      {
        level: 0,
        format: LevelFormat.BULLET,
        text: '•',
        alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } }
      }
    ]
  }
]
let numberedCounter = 0

function inlineRuns(text) {
  const runs = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|<https?:\/\/[^>]+>)/g
  let lastIndex = 0
  let match

  const pushText = (value) => {
    if (value) runs.push(new TextRun({ text: value, font: FONT }))
  }

  while ((match = pattern.exec(text)) !== null) {
    pushText(text.slice(lastIndex, match.index))
    const token = match[0]

    if (token.startsWith('**')) {
      runs.push(new TextRun({ text: token.slice(2, -2), bold: true, font: FONT }))
    } else if (token.startsWith('`')) {
      runs.push(new TextRun({ text: token.slice(1, -1), font: 'Consolas', color: 'C00000' }))
    } else if (token.startsWith('<')) {
      const url = token.slice(1, -1)
      runs.push(
        new ExternalHyperlink({
          children: [new TextRun({ text: url, style: 'Hyperlink', font: FONT })],
          link: url
        })
      )
    } else if (token.startsWith('[')) {
      const closeBracket = token.indexOf(']')
      const label = token.slice(1, closeBracket)
      const url = token.slice(closeBracket + 2, -1)
      runs.push(
        new ExternalHyperlink({
          children: [new TextRun({ text: label, style: 'Hyperlink', font: FONT })],
          link: url
        })
      )
    }
    lastIndex = match.index + token.length
  }
  pushText(text.slice(lastIndex))
  return runs.length ? runs : [new TextRun({ text: '', font: FONT })]
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line)
}

function isSpecialStart(line) {
  const t = line.trim()
  return (
    t.startsWith('```') ||
    /^#{1,6}\s/.test(t) ||
    t.startsWith('|') ||
    /^\s*[-*]\s+/.test(line) ||
    /^\s*\d+\.\s+/.test(line) ||
    /^>\s?/.test(t) ||
    /^\s*---+\s*$/.test(t)
  )
}

function headingLevel(hashCount) {
  return [
    HeadingLevel.HEADING_1,
    HeadingLevel.HEADING_2,
    HeadingLevel.HEADING_3,
    HeadingLevel.HEADING_4,
    HeadingLevel.HEADING_5,
    HeadingLevel.HEADING_6
  ][hashCount - 1]
}

function makeTable(tableLines) {
  const rows = tableLines.filter((line) => !isTableSeparator(line))
  const parsed = rows.map((line) =>
    line
      .split(/(?<!\\)\|/)
      .slice(1, -1)
      .map((cell) => cell.trim().replace(/\\\|/g, '|'))
  )
  if (parsed.length === 0) return null

  const colCount = Math.max(...parsed.map((row) => row.length))
  const base = Math.floor(CONTENT_WIDTH / colCount)
  const columnWidths = Array.from({ length: colCount }, (_, idx) =>
    idx === colCount - 1 ? CONTENT_WIDTH - base * (colCount - 1) : base
  )

  const tableRows = parsed.map(
    (row, rowIndex) =>
      new TableRow({
        tableHeader: rowIndex === 0,
        children: Array.from(
          { length: colCount },
          (_, colIndex) =>
            new TableCell({
              borders,
              width: { size: columnWidths[colIndex], type: WidthType.DXA },
              margins: cellMargins,
              shading: rowIndex === 0 ? { fill: 'D5E8F0', type: ShadingType.CLEAR } : undefined,
              children: [
                new Paragraph({
                  children: inlineRuns(row[colIndex] || ''),
                  spacing: { after: 0, line: 240 }
                })
              ]
            })
        )
      })
  )

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths,
    rows: tableRows
  })
}

const children = []
let firstHeadingIndex = lines.findIndex((line) => /^#\s/.test(line.trim()))
let titleText = '校园实验室设备预约小程序 · 前后端对接文档'

if (firstHeadingIndex >= 0) {
  titleText = lines[firstHeadingIndex].replace(/^#\s*/, '').trim()
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new TextRun({ text: titleText, bold: true, size: 36, font: FONT })]
    })
  )
  children.push(new TableOfContents('目录', { hyperlink: true, headingStyleRange: '1-5' }))
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: '提示：在 Word 中右键目录并选择“更新域”可刷新页码。',
          italics: true,
          size: 18,
          color: '808080',
          font: FONT
        })
      ]
    })
  )
  children.push(new Paragraph({ children: [new PageBreak()] }))
}

let i = 0
while (i < lines.length) {
  if (i === firstHeadingIndex) {
    i += 1
    continue
  }

  const line = lines[i]

  if (line.trim() === '') {
    i += 1
    continue
  }

  if (line.startsWith('```')) {
    i += 1
    const codeLines = []
    while (i < lines.length && !lines[i].startsWith('```')) {
      codeLines.push(lines[i])
      i += 1
    }
    i += 1
    codeLines.forEach((codeLine) =>
      children.push(
        new Paragraph({
          shading: { fill: 'F5F5F5', type: ShadingType.CLEAR },
          indent: { left: 360 },
          spacing: { after: 0, line: 240 },
          children: [new TextRun({ text: codeLine || ' ', font: 'Consolas', size: 19 })]
        })
      )
    )
    continue
  }

  const headingMatch = line.match(/^(#{1,6})\s+(.*)$/)
  if (headingMatch) {
    children.push(
      new Paragraph({
        heading: headingLevel(headingMatch[1].length),
        spacing: { before: 200, after: 120 },
        children: inlineRuns(headingMatch[2].trim())
      })
    )
    i += 1
    continue
  }

  if (line.trim().startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
    const tableLines = [line, lines[i + 1]]
    i += 2
    while (i < lines.length && lines[i].trim().startsWith('|')) {
      tableLines.push(lines[i])
      i += 1
    }
    const table = makeTable(tableLines)
    if (table) children.push(table)
    children.push(
      new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: '', font: FONT })] })
    )
    continue
  }

  if (/^\s*[-*]\s+/.test(line)) {
    while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
      const text = lines[i].replace(/^\s*[-*]\s+/, '').trim()
      children.push(
        new Paragraph({
          numbering: { reference: 'bullets', level: 0 },
          spacing: { after: 60 },
          children: inlineRuns(text)
        })
      )
      i += 1
    }
    continue
  }

  if (/^\s*\d+\.\s+/.test(line)) {
    numberedCounter += 1
    const reference = `numbered-${numberedCounter}`
    numberingConfigs.push({
      reference,
      levels: [
        {
          level: 0,
          format: LevelFormat.DECIMAL,
          text: '%1.',
          alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } }
        }
      ]
    })
    while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
      const text = lines[i].replace(/^\s*\d+\.\s+/, '').trim()
      children.push(
        new Paragraph({
          numbering: { reference, level: 0 },
          spacing: { after: 60 },
          children: inlineRuns(text)
        })
      )
      i += 1
    }
    continue
  }

  if (/^>\s?/.test(line.trim())) {
    const text = line.trim().replace(/^>\s?/, '')
    children.push(
      new Paragraph({
        indent: { left: 360 },
        border: { left: { style: BorderStyle.SINGLE, size: 12, color: '4472C4', space: 8 } },
        spacing: { after: 120 },
        children: inlineRuns(text)
      })
    )
    i += 1
    continue
  }

  if (/^\s*---+\s*$/.test(line)) {
    i += 1
    continue
  }

  const paragraphLines = [line.trim()]
  i += 1
  while (i < lines.length && lines[i].trim() !== '' && !isSpecialStart(lines[i])) {
    paragraphLines.push(lines[i].trim())
    i += 1
  }
  children.push(
    new Paragraph({
      spacing: { after: 120, line: 300 },
      children: inlineRuns(paragraphLines.join(' '))
    })
  )
}

const headingStyles = [1, 2, 3, 4, 5, 6].map((level) => ({
  id: `Heading${level}`,
  name: `Heading ${level}`,
  basedOn: 'Normal',
  next: 'Normal',
  quickFormat: true,
  run: {
    size: level === 1 ? 32 : level === 2 ? 28 : level === 3 ? 24 : 22,
    bold: true,
    font: FONT,
    color: level <= 2 ? '1F3864' : '000000'
  },
  paragraph: {
    spacing: { before: level === 1 ? 280 : 180, after: 120 },
    outlineLevel: level - 1
  }
}))

const doc = new Document({
  creator: 'CodeBuddy',
  title: titleText,
  description: '由 README.md 自动生成的接口对接文档',
  styles: {
    default: {
      document: {
        run: { font: FONT, size: 22 },
        paragraph: { spacing: { line: 300 } }
      }
    },
    paragraphStyles: headingStyles
  },
  numbering: { config: numberingConfigs },
  sections: [
    {
      properties: {
        page: {
          size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
          margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN }
        }
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun({
                  text: '校园实验室设备预约小程序 · 前后端对接文档',
                  size: 18,
                  color: '808080',
                  font: FONT
                })
              ]
            })
          ]
        })
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({ text: '第 ', size: 18, font: FONT }),
                new TextRun({ children: [PageNumber.CURRENT], size: 18, font: FONT }),
                new TextRun({ text: ' 页', size: 18, font: FONT })
              ]
            })
          ]
        })
      },
      children
    }
  ]
})

Packer.toBuffer(doc).then((buffer) => {
  const target = path.resolve(output)
  fs.writeFileSync(target, buffer)
  console.log(`已生成：${target}`)
})
