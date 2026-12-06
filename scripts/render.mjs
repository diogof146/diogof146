import { readFileSync, writeFileSync, mkdirSync } from "node:fs"

const root = new URL("..", import.meta.url).pathname
const user = "diogof146"
const siteApi = "https://diogof146.com/api/terminal"
const viewsBadge = "https://komarev.com/ghpvc/?username=diogof146"
const stateUrl = "https://raw.githubusercontent.com/diogof146/diogof146/now/state.json"

// Every animation replays on this cycle, in seconds, instead of only playing once on load
const cycle = 16

// GitHub's own text and border colours, so everything sits on the page with no background
const themes = {
  light: {
    page: "#ffffff",
    fg: "#1f2328",
    muted: "#59636e",
    line: "#d1d9e0",
    accent: "#0077a8",
    dot: "#00aeef",
    palette: ["#0077a8", "#00aeef", "#0b3756", "#5fcff2", "#3d5a72", "#9ddff5"],
    other: "#c5ced6",
  },
  dark: {
    page: "#0d1117",
    fg: "#f0f6fc",
    muted: "#9198a1",
    line: "#3d444d",
    accent: "#00aeef",
    dot: "#00aeef",
    palette: ["#00aeef", "#bfeefc", "#0077a8", "#5fcff2", "#2f6f99", "#8fb8cc"],
    other: "#656c76",
  },
}

// Cards are cut into tiles of a fixed width that wrap like words: two halves or five fifths fill
// GitHub's 846px README column, and on a phone they stack instead of shrinking
const half = 415
const fifth = 164

const links = [
  { file: "site", text: "DIOGOF146.COM" },
  { file: "linkedin", text: "LINKEDIN" },
  { file: "itch", text: "ITCH.IO" },
  { file: "instagram", text: "INSTAGRAM" },
]

const featured = [
  {
    repo: "diogof146/nvim-config",
    text: "The editor setup I've used for almost everything since my first year, and the project that got me into all this.",
  },
  {
    repo: "diogof146/dotfiles",
    text: "The config for everything else on my Mac: shell, terminal shaders and every window manager I've gone through.",
  },
  {
    repo: "diogof146/portfolio",
    text: "My website, designed and built from scratch: WebGL shaders, scroll-driven motion and a working terminal.",
  },
  {
    repo: "diogof146/forsaken-elegy",
    text: "A single-player 3D action RPG with MMO-style raid mechanics, a story and fast-paced combat.",
  },
  {
    repo: "Wano-University/wano-university",
    text: "A campus platform for booking rooms, parking and meals, with live sensor dashboards and its own mini-language.",
  },
  {
    repo: "Cipher-Pol-UPT/StudyMatch",
    text: "Forms balanced student groups from attendance, grades and a personality test, for teachers to review.",
  },
]

const toolbox = [
  ["Backend", ["Java", "Spring Boot", "Spring Security", "PostgreSQL", "MySQL", "Node.js", "Express", "Python", "C"]],
  ["Frontend", ["React", "Next.js", "Tailwind CSS", "JavaScript", "HTML/CSS", "GSAP", "WebGL"]],
  ["Games", ["Unity", "C#", "Blender", "FXGL", "Pygame"]],
  ["Apps", ["Swift", "AppKit", "JavaFX"]],
  ["Tools", ["Git", "Linux", "Bash", "Docker", "Lua", "Neovim"]],
]

// Repos that are someone else's work, placeholders or this profile; they stay out of the language totals
const skipLanguages = [
  "diogof146/diogof146",
  "diogof146/porto-parking-prototype",
  "diogof146/QS-Worksheet4",
  "diogof146/QS-Worksheet4-Gradle",
]
const languageOwners = [user, "Farmers-Market-UPT", "Animal-Care-UPT", "Wano-University", "Cipher-Pol-UPT"]

const weatherNames = {
  clear: "Clear sky",
  partlyCloudy: "Partly cloudy",
  overcast: "Overcast",
  fog: "Fog",
  drizzle: "Drizzle",
  rain: "Rain",
  snow: "Snow",
  thunder: "Thunderstorm",
}

const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]

const metrics = JSON.parse(readFileSync(root + "assets/fonts/metrics.json", "utf8"))

function file64(path) {
  return readFileSync(root + path).toString("base64")
}

function fontFaces(names) {
  const faces = {
    mm400: ["Martian Mono", 400],
    mm600: ["Martian Mono", 600],
    ar400: ["Archivo", 400],
    ar600: ["Archivo", 600],
    ar800: ["Archivo Wide", 800],
  }
  let css = ""
  for (const name of names) {
    const [family, weight] = faces[name]
    css += `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${file64("assets/fonts/" + name + ".woff2")}) format("woff2")}`
  }
  return css
}

// GitHub sometimes shows the wrong theme's tile (a light theme picked as someone's dark theme).
// Outlining the text in this theme's page colour keeps it readable there, and the outline
// disappears into the page when the right tile is shown
function halo(t) {
  return `text{paint-order:stroke;stroke:${t.page};stroke-width:3px;stroke-linejoin:round}`
}

function escape(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

function textWidth(text, font, size) {
  let width = 0
  for (const char of text) {
    width += (metrics[font][char] || 0.5) * size
  }
  return width
}

// Mono text: every character is 0.7em wide plus the letter spacing
function monoWidth(text, size, spacing) {
  return text.length * (size * 0.7 + spacing)
}

// Splits text into lines no wider than maxWidth, with "..." if it runs past maxLines
function wrap(text, maxWidth, maxLines, measure) {
  const words = text.split(" ")
  const lines = []
  let current = ""
  for (const word of words) {
    const next = current === "" ? word : current + " " + word
    if (measure(next) <= maxWidth) {
      current = next
    } else {
      if (current !== "") lines.push(current)
      current = word
    }
  }
  if (current !== "") lines.push(current)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    let last = kept[maxLines - 1]
    while (last.length > 0 && measure(last + "...") > maxWidth) {
      last = last.slice(0, -1)
    }
    kept[maxLines - 1] = last.trimEnd() + "..."
    return kept
  }
  return lines
}

function formatNumber(n) {
  return n.toLocaleString("en-GB")
}

function svgOpen(width, height, title, css) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<title>${escape(title)}</title>
<style>${css}</style>
`
}

// Keyframes for one animation inside the replay cycle: play, hold, then rewind just before the cycle restarts
function loopKeyframes(name, from, to, duration, easing) {
  const end = ((duration / cycle) * 100).toFixed(2)
  return `@keyframes ${name}{0%{${from};animation-timing-function:${easing}}${end}%{${to};animation-timing-function:linear}93%{${to};animation-timing-function:ease-in}100%{${from}}}`
}

function loopRule(selector, name, delay) {
  return `${selector}{animation:${name} ${cycle}s linear ${delay}s infinite both}`
}

// SMIL typing: a clip that widens one character at a time, then resets with the cycle
function typing(widths, start, perChar) {
  const total = (widths.length - 1) * perChar
  const keyTimes = []
  for (let i = 0; i < widths.length; i++) keyTimes.push(((i * perChar) / cycle).toFixed(4))
  keyTimes.push("0.93")
  return {
    width: `<animate attributeName="width" begin="${start}s" dur="${cycle}s" repeatCount="indefinite" calcMode="discrete" values="${widths.join(";")};0" keyTimes="${keyTimes.join(";")}"/>`,
    x: (offset) =>
      `<animate attributeName="x" begin="${start}s" dur="${cycle}s" repeatCount="indefinite" calcMode="discrete" values="${widths.map((w) => (Number(w) + offset).toFixed(1)).join(";")};${offset}" keyTimes="${keyTimes.join(";")}"/>`,
    total: total,
  }
}

function visibleBetween(start, from, to) {
  return `<animate attributeName="visibility" begin="${start}s" dur="${cycle}s" repeatCount="indefinite" calcMode="discrete" values="visible;hidden" keyTimes="${(from / cycle).toFixed(4)};${(to / cycle).toFixed(4)}"/>`
}

// The left half of the header: name, a typed line about me and the status
function intro(theme) {
  const t = themes[theme]
  const width = half
  const nameSize = Math.floor((width - 6) / (textWidth("FERREIRA", "ar800", 1) - 0.16))
  const nameTop = 44 + Math.round(nameSize * 0.72)
  const nameBottom = nameTop + Math.round(nameSize * 0.9)
  const leadSize = 20
  const text = "I build across the stack: web platforms, games, backend systems and my own tools."
  const lines = wrap(text, width - 12, 4, (s) => textWidth(s, "ar400", leadSize))
  const perChar = 0.035
  const begin = 0.9

  let clips = ""
  let lead = ""
  let at = 0
  let y = 0
  for (let i = 0; i < lines.length; i++) {
    y = nameBottom + 44 + i * 28
    const widths = [0]
    let x = 0
    for (const char of lines[i]) {
      x += textWidth(char, "ar400", leadSize)
      widths.push((Math.round(x * 10) / 10).toFixed(1))
    }
    const type = typing(widths, begin + at, perChar)
    clips += `<clipPath id="type${i}"><rect x="0" y="${y - 22}" width="0" height="30">${type.width}</rect></clipPath>`
    lead += `<text x="0" y="${y}" class="lead" clip-path="url(#type${i})">${escape(lines[i])}</text>`
    const last = i === lines.length - 1
    lead += `<rect class="cursor${last ? " blink" : ""}" x="4" y="${y - 17}" width="9" height="21" visibility="hidden">${type.x(4)}`
    lead += visibleBetween(begin + at, 0, last ? cycle * 0.93 : type.total)
    lead += `</rect>`
    at += type.total + 0.15
  }
  const statusDelay = begin + at + 0.2
  const statusY = y + 46
  const dotY = statusY - 4
  const height = statusY + 14

  const css = `${fontFaces(["mm400", "ar400", "ar800"])}${halo(t)}
.mono{font-family:"Martian Mono",monospace;font-size:12px;letter-spacing:.1em;fill:${t.muted}}
.name{font-family:"Archivo Wide",sans-serif;font-weight:800;font-size:${nameSize}px;letter-spacing:-${(nameSize * 0.02).toFixed(1)}px;fill:${t.fg}}
.lead{font-family:"Archivo",sans-serif;font-size:${leadSize}px;fill:${t.fg}}
.cursor{fill:${t.dot}}
.blink{animation:blink 1.1s steps(1) infinite}
.status{font-family:"Martian Mono",monospace;font-size:11px;letter-spacing:.06em;fill:${t.accent}}
.pulse{fill:${t.dot};transform-origin:10px ${dotY}px;animation:pulse 2s ease-in-out infinite}
.halo{fill:none;stroke:${t.dot};transform-origin:10px ${dotY}px;animation:halo 2s ease-out infinite}
@keyframes pulse{50%{transform:scale(.75)}}
@keyframes halo{from{opacity:.8;transform:scale(1)}to{opacity:0;transform:scale(2.1)}}
@keyframes blink{50%{opacity:0}}
${loopKeyframes("rise", "opacity:0;transform:translateY(16px)", "opacity:1;transform:none", 0.9, "cubic-bezier(.16,1,.3,1)")}
${loopKeyframes("fade", "opacity:0", "opacity:1", 1, "ease")}
${loopRule(".one", "rise", 0)}
${loopRule(".two", "rise", 0.12)}
${loopRule(".status", "fade", statusDelay.toFixed(2))}`

  const svg = `${svgOpen(width, height, "Diogo Ferreira", css)}<defs>
${clips}
</defs>
<text x="0" y="20" class="mono">DIOGO FERREIRA · PORTO, PT</text>
<text x="-3" y="${nameTop}" class="name one">DIOGO</text>
<text x="-3" y="${nameBottom}" class="name two">FERREIRA</text>
${lead}
<circle class="halo" cx="10" cy="${dotY}" r="4.5"/>
<circle class="pulse" cx="10" cy="${dotY}" r="4.5"/>
<text x="24" y="${statusY}" class="status">OPEN TO INTERNSHIPS, JUNIOR ROLES &amp; FREELANCE</text>
</svg>
`
  return { svg: svg, height: height }
}

// The right half of the header; it has no colours of its own, so one file serves both themes
function portrait(height) {
  const width = half
  const imageHeight = height - 8
  const imageWidth = Math.round((imageHeight * 312) / 419)
  const x = width - imageWidth
  const css = `${loopKeyframes("fade", "opacity:0", "opacity:1", 1, "ease")}
${loopRule(".me", "fade", 0.3)}`
  return `${svgOpen(width, height, "Diogo Ferreira", css)}<defs>
<linearGradient id="fadeDown" x1="0" y1="0" x2="0" y2="1"><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="portraitMask"><rect x="${x}" y="0" width="${imageWidth}" height="${height}" fill="url(#fadeDown)"/></mask>
</defs>
<g class="me" mask="url(#portraitMask)"><image href="data:image/webp;base64,${file64("assets/portrait.webp")}" x="${x}" y="8" width="${imageWidth}" height="${imageHeight}"/></g>
</svg>
`
}

// A link as a button; the first one is filled so the website stands out
function linkChip(theme, text, primary) {
  const t = themes[theme]
  const size = 12
  const spacing = size * 0.08
  const pad = 16
  const arrow = 8
  const textEnd = pad + monoWidth(text, size, spacing) - spacing
  const width = Math.ceil(textEnd + 10 + arrow + pad)
  const height = 36
  const ink = primary ? (theme === "light" ? "#ffffff" : "#0d1117") : t.fg
  const frame = primary
    ? `<rect x="0" y="0" width="${width}" height="${height}" rx="6" fill="${t.accent}"/>`
    : `<rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="6" fill="none" stroke="${t.line}" stroke-width="1.5"/>`
  const ax = textEnd + 10
  const ay = height / 2 - arrow / 2
  const css = `${fontFaces(["mm400"])}${primary ? "" : halo(t)}
.link{font-family:"Martian Mono",monospace;font-size:${size}px;letter-spacing:${spacing}px;fill:${ink}}`
  return `${svgOpen(width, height, text, css)}${frame}
<text x="${pad}" y="${height / 2 + 4.5}" class="link">${escape(text)}</text>
<path d="M${ax} ${ay + arrow}L${ax + arrow} ${ay}M${ax + 2} ${ay}H${ax + arrow}V${ay + arrow - 2}" fill="none" stroke="${primary ? ink : t.accent}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`
}

// One group of the toolbox; all five share a height so they line up side by side
function toolGroup(theme, index) {
  const t = themes[theme]
  const [name, tools] = toolbox[index]
  const width = fifth
  const right = width - 14
  let longest = 0
  for (const group of toolbox) if (group[1].length > longest) longest = group[1].length
  const height = 50 + longest * 30
  const css = `${fontFaces(["mm400", "ar400"])}${halo(t)}
.label{font-family:"Martian Mono",monospace;font-size:11px;letter-spacing:.1em;fill:${t.muted}}
.count{font-family:"Martian Mono",monospace;font-size:11px;fill:${t.accent}}
.tool{font-family:"Archivo",sans-serif;font-size:16px;fill:${t.fg}}
${loopKeyframes("in", "opacity:0;transform:translateX(-8px)", "opacity:1;transform:none", 0.5, "cubic-bezier(.16,1,.3,1)")}
${loopKeyframes("rule", "transform:scaleX(0)", "transform:scaleX(1)", 0.8, "cubic-bezier(.16,1,.3,1)")}
.tool,.mark{animation:in ${cycle}s linear infinite both}
.rule{transform-origin:left;transform-box:fill-box;animation:rule ${cycle}s linear infinite both}`

  let body = `<text x="0" y="20" class="label">${name.toUpperCase()}</text>`
  body += `<text x="${right}" y="20" class="count" text-anchor="end">${String(tools.length).padStart(2, "0")}</text>`
  body += `<rect x="0" y="34" width="${right}" height="1.5" fill="${t.line}"/>`
  body += `<rect x="0" y="34" width="${right}" height="1.5" fill="${t.dot}" class="rule" style="animation-delay:${(index * 0.12).toFixed(2)}s"/>`
  for (let i = 0; i < tools.length; i++) {
    const y = 68 + i * 30
    const delay = (0.3 + index * 0.12 + i * 0.06).toFixed(2)
    body += `<rect x="0" y="${y - 9}" width="6" height="6" fill="${t.dot}" class="mark" style="animation-delay:${delay}s"/>`
    body += `<text x="16" y="${y}" class="tool" style="animation-delay:${delay}s">${escape(tools[i])}</text>`
  }
  return `${svgOpen(width, height, name, css)}${body}
</svg>
`
}

async function github(query, variables) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: "bearer " + process.env.GITHUB_TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify({ query: query, variables: variables }),
  })
  const body = await response.json()
  if (body.errors) throw new Error(JSON.stringify(body.errors))
  return body.data
}

async function githubData() {
  const main = await github(
    `query($login: String!) {
      user(login: $login) {
        id
        createdAt
        contributionsCollection {
          totalCommitContributions
          totalPullRequestContributions
          contributionCalendar { totalContributions weeks { contributionDays { contributionCount date } } }
          commitContributionsByRepository(maxRepositories: 100) { repository { nameWithOwner isPrivate } }
        }
      }
    }`,
    { login: user },
  )

  const repos = []
  for (const item of featured) {
    const [owner, name] = item.repo.split("/")
    const data = await github(
      `query($owner: String!, $name: String!) {
        repository(owner: $owner, name: $name) {
          stargazerCount
          languages(first: 10, orderBy: {field: SIZE, direction: DESC}) { totalSize edges { size node { name } } }
        }
      }`,
      { owner: owner, name: name },
    )
    repos.push(data.repository)
  }

  // contributionsCollection only covers one year at a time, so all-time means one query per year
  let allTime = 0
  const firstYear = new Date(main.user.createdAt).getUTCFullYear()
  const thisYear = new Date().getUTCFullYear()
  for (let year = firstYear; year <= thisYear; year++) {
    const data = await github(
      `query($login: String!, $from: DateTime!, $to: DateTime!) {
        user(login: $login) { contributionsCollection(from: $from, to: $to) { contributionCalendar { totalContributions } } }
      }`,
      { login: user, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` },
    )
    allTime += data.user.contributionsCollection.contributionCalendar.totalContributions
  }

  // Each owner is asked for its public repos directly. Asking for "repos I'm a member of" only works
  // with my own login, and the Action runs with the repo's token, which would leave the orgs out
  const languageRepos = []
  for (const owner of languageOwners) {
    const data = await github(
      `query($owner: String!) {
        repositoryOwner(login: $owner) {
          repositories(first: 100, isFork: false, privacy: PUBLIC) {
            nodes {
              nameWithOwner
              languages(first: 10, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name } } }
            }
          }
        }
      }`,
      { owner: owner },
    )
    for (const repo of data.repositoryOwner.repositories.nodes) languageRepos.push(repo)
  }

  return {
    user: main.user,
    repos: repos,
    languageRepos: languageRepos,
    allTime: allTime,
    commits: await commitHistory(main.user),
  }
}

// Every commit of mine from the past year, in every public repo GitHub credits me with commits in
async function commitHistory(profile) {
  const since = new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString()
  const commits = []
  for (const entry of profile.contributionsCollection.commitContributionsByRepository) {
    const repo = entry.repository
    if (repo.isPrivate || repo.nameWithOwner === user + "/" + user) continue
    const [owner, name] = repo.nameWithOwner.split("/")
    let after = null
    let more = true
    while (more) {
      const data = await github(
        `query($owner: String!, $name: String!, $author: ID!, $since: GitTimestamp!, $after: String) {
          repository(owner: $owner, name: $name) {
            defaultBranchRef { target { ... on Commit {
              history(first: 100, after: $after, author: {id: $author}, since: $since) {
                pageInfo { hasNextPage endCursor }
                nodes { oid committedDate messageHeadline }
              }
            } } }
          }
        }`,
        { owner: owner, name: name, author: profile.id, since: since, after: after },
      )
      const branch = data.repository.defaultBranchRef
      if (!branch) break
      const history = branch.target.history
      for (const node of history.nodes) {
        commits.push({ repo: name, oid: node.oid, date: node.committedDate, message: node.messageHeadline })
      }
      more = history.pageInfo.hasNextPage
      after = history.pageInfo.endCursor
    }
  }
  commits.sort((a, b) => (a.date < b.date ? 1 : -1))
  return commits
}

// The view counter only counts; it can't be styled. It's read here and drawn in the stats instead,
// minus every read this Action has made, so the Action's own visits don't inflate it
async function profileViews() {
  let fetches = 0
  const previous = await fetch(stateUrl)
  if (previous.ok) {
    const state = await previous.json()
    fetches = state.fetches
  }
  const response = await fetch(viewsBadge)
  const badge = await response.text()
  const numbers = badge.match(/>([\d,]+)</g)
  fetches += 1
  if (!numbers) return { views: null, fetches: fetches }
  const count = Number(numbers[numbers.length - 1].replace(/[>,<]/g, ""))
  return { views: Math.max(0, count - fetches), fetches: fetches }
}

// Languages get the page's blues by rank, so the same language is the same colour everywhere
function languageShares(repos) {
  const totals = {}
  for (const repo of repos) {
    if (skipLanguages.includes(repo.nameWithOwner)) continue
    for (const edge of repo.languages.edges) {
      totals[edge.node.name] = (totals[edge.node.name] || 0) + edge.size
    }
  }
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1])
  let sum = 0
  for (const entry of sorted) sum += entry[1]
  const top = []
  let rest = 0
  for (let i = 0; i < sorted.length; i++) {
    if (i < 6) {
      top.push({ name: sorted[i][0], share: sorted[i][1] / sum, rank: i })
    } else {
      rest += sorted[i][1]
    }
  }
  if (rest > 0) top.push({ name: "Other", share: rest / sum, rank: -1 })
  return top
}

function languageColour(name, ranking, t) {
  for (const language of ranking) {
    if (language.name === name && language.rank >= 0) return t.palette[language.rank]
  }
  return t.other
}

function longestStreak(days) {
  let longest = 0
  let run = 0
  for (const day of days) {
    if (day.contributionCount > 0) {
      run += 1
      if (run > longest) longest = run
    } else {
      run = 0
    }
  }
  return longest
}

function lisbonHour(date) {
  return Number(new Date(date).toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Lisbon" })) % 24
}

function timeAgo(date) {
  const minutes = Math.round((Date.now() - new Date(date).getTime()) / 60000)
  if (minutes < 60) return minutes + "m ago"
  const hours = Math.round(minutes / 60)
  if (hours < 48) return hours + "h ago"
  return Math.round(hours / 24) + "d ago"
}

// Rolling digits, like an odometer: each column scrolls through 0-9 twice and stops on its digit
function odometer(x, baseline, value, size, index) {
  const text = formatNumber(value)
  const step = size * 1.2
  const charWidth = size * 0.7 + 1
  let svg = `<clipPath id="odo${index}"><rect x="${x}" y="${baseline - size * 0.95}" width="${text.length * charWidth + 4}" height="${size * 1.2}"/></clipPath><g clip-path="url(#odo${index})">`
  let css = ""
  let cx = x
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (char < "0" || char > "9") {
      svg += `<text x="${cx}" y="${baseline}" class="num">${char}</text>`
    } else {
      const name = `roll${index}_${i}`
      let column = ""
      for (let k = 0; k < 20; k++) {
        column += `<text x="${cx}" y="${baseline + k * step}" class="num">${k % 10}</text>`
      }
      svg += `<g class="${name}">${column}</g>`
      const distance = -(10 + Number(char)) * step
      css += loopKeyframes(name, "transform:translateY(0)", `transform:translateY(${distance}px)`, 1.6 + i * 0.12, "cubic-bezier(.16,1,.3,1)")
      css += loopRule("." + name, name, (0.2 + index * 0.15).toFixed(2))
    }
    cx += charWidth
  }
  svg += `</g>`
  return { svg: svg, css: css }
}

// Catmull-Rom through the points, written as cubic Béziers
function smoothPath(points) {
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] || p2
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}

function contributionGraph(x, y, w, h, weeks, t) {
  // The current week is usually only a day or two in, which would read as a sudden drop
  const fullWeeks = []
  for (const week of weeks) {
    if (week.contributionDays.length === 7) fullWeeks.push(week)
  }
  const totals = []
  for (const week of fullWeeks) {
    let sum = 0
    for (const day of week.contributionDays) sum += day.contributionCount
    totals.push(sum)
  }
  let max = 1
  for (const total of totals) if (total > max) max = total

  // Square-root scale, so one huge week doesn't flatten the rest of the year
  const top = y + 30
  const points = []
  for (let i = 0; i < totals.length; i++) {
    points.push([x + (i / (totals.length - 1)) * w, top + h - Math.sqrt(totals[i] / max) * h])
  }
  let svg = `<text x="${x}" y="${y}" class="label">CONTRIBUTIONS PER WEEK, LAST 12 MONTHS</text>`
  for (let g = 0; g <= 4; g++) {
    svg += `<path d="M${x} ${(top + (g / 4) * h).toFixed(1)}H${x + w}" stroke="${t.line}" stroke-dasharray="2 5"/>`
  }
  const line = smoothPath(points)
  svg += `<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.dot}" stop-opacity=".35"/><stop offset="1" stop-color="${t.dot}" stop-opacity="0"/></linearGradient>`
  svg += `<clipPath id="reveal"><rect x="${x}" y="${top - 10}" width="${w}" height="${h + 20}" class="wipe"/></clipPath></defs>`
  svg += `<path d="${line}L${x + w} ${top + h}L${x} ${top + h}Z" fill="url(#area)" clip-path="url(#reveal)"/>`
  svg += `<path d="${line}" fill="none" stroke="${t.dot}" stroke-width="2.5" stroke-linejoin="round" pathLength="1" class="draw"/>`

  let lastMonth = -1
  for (let i = 0; i < fullWeeks.length; i++) {
    const month = new Date(fullWeeks[i].contributionDays[0].date).getUTCMonth()
    if (month !== lastMonth && i > 0) {
      svg += `<text x="${points[i][0].toFixed(1)}" y="${top + h + 26}" class="tick" text-anchor="middle">${months[month]}</text>`
    }
    lastMonth = month
  }

  let peak = 0
  for (let i = 0; i < totals.length; i++) if (totals[i] > totals[peak]) peak = i
  const [px, py] = points[peak]
  const flip = px > x + w - 160
  svg += `<g class="late"><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.5" fill="${t.dot}"/><text x="${(px + (flip ? -12 : 12)).toFixed(1)}" y="${(py + 5).toFixed(1)}" class="tick" text-anchor="${flip ? "end" : "start"}">BEST WEEK · ${totals[peak]}</text></g>`
  return svg
}

function languageList(x, y, w, languages, t) {
  let svg = `<text x="${x}" y="${y}" class="label">LANGUAGES, BY CODE</text>`
  svg += `<clipPath id="stack"><rect x="${x}" y="${y + 20}" width="${w}" height="10" rx="5"/></clipPath><g clip-path="url(#stack)">`
  let sx = x
  for (let i = 0; i < languages.length; i++) {
    const segment = languages[i].share * w
    const colour = languages[i].rank >= 0 ? t.palette[languages[i].rank] : t.other
    svg += `<rect x="${sx.toFixed(1)}" y="${y + 20}" width="${(segment + 0.5).toFixed(1)}" height="10" fill="${colour}" class="grow" style="animation-delay:${(0.5 + i * 0.08).toFixed(2)}s;transform-origin:${sx.toFixed(1)}px 0"/>`
    sx += segment
  }
  svg += `</g>`
  const track = w - 170 - 80
  for (let i = 0; i < languages.length; i++) {
    const ly = y + 66 + i * 30
    const colour = languages[i].rank >= 0 ? t.palette[languages[i].rank] : t.other
    const delay = (0.9 + i * 0.1).toFixed(2)
    svg += `<g class="appear" style="animation-delay:${delay}s">`
    svg += `<circle cx="${x + 5}" cy="${ly - 5}" r="5" fill="${colour}"/>`
    svg += `<text x="${x + 20}" y="${ly}" class="lang">${escape(languages[i].name)}</text>`
    svg += `<text x="${x + w}" y="${ly}" class="pct" text-anchor="end">${(languages[i].share * 100).toFixed(1)}%</text>`
    svg += `<rect x="${x + 170}" y="${ly - 7}" width="${track}" height="4" rx="2" fill="${t.line}"/>`
    svg += `</g>`
    const length = Math.max(2, track * (languages[i].share / languages[0].share))
    svg += `<rect x="${x + 170}" y="${ly - 7}" width="${length.toFixed(1)}" height="4" rx="2" fill="${colour}" class="grow" style="animation-delay:${delay}s;transform-origin:${x + 170}px 0"/>`
  }
  return svg
}

// A terminal that types `git log` and prints my latest commits
function gitLog(x, y, w, commits, t) {
  const size = 13
  const char = size * 0.7
  const entry = 44
  const shown = commits.slice(0, 5)
  const cmdY = y + 72
  const firstY = cmdY + 34
  const endY = firstY + shown.length * entry
  const height = endY - y + 18
  let svg = `<rect x="${x + 0.75}" y="${y + 0.75}" width="${w - 1.5}" height="${height - 1.5}" rx="10" fill="none" stroke="${t.line}" stroke-width="1.5"/>`
  for (let i = 0; i < 3; i++) svg += `<circle cx="${x + 22 + i * 18}" cy="${y + 20}" r="5.5" fill="${t.line}"/>`
  svg += `<text x="${x + w / 2}" y="${y + 25}" class="tick" text-anchor="middle">DIOGO@GITHUB: ~</text>`
  svg += `<path d="M${x} ${y + 40.5}H${x + w}" stroke="${t.line}" stroke-width="1.5"/>`

  const command = "git log -5"
  const start = 1.2
  const perChar = 0.06
  const widths = []
  for (let i = 0; i <= command.length; i++) widths.push((i * char).toFixed(1))
  const type = typing(widths, start, perChar)
  svg += `<text x="${x + 18}" y="${cmdY}" class="prompt">$</text>`
  svg += `<clipPath id="cmd"><rect x="${x + 18 + char * 2}" y="${cmdY - 17}" width="0" height="24">${type.width}</rect></clipPath>`
  svg += `<text x="${x + 18 + char * 2}" y="${cmdY}" class="term" clip-path="url(#cmd)">${command}</text>`

  // Each commit takes two lines: hash and message, then the repo and how long ago under it
  const outStart = start + type.total + 0.4
  const room = Math.floor((w - 36) / char) - 9
  for (let i = 0; i < shown.length; i++) {
    const ly = firstY + i * entry
    let message = shown[i].message
    if (message.length > room) message = message.slice(0, room - 3).trimEnd() + "..."
    svg += `<g class="pop" style="animation-delay:${(outStart + i * 0.12).toFixed(2)}s">`
    svg += `<text x="${x + 18}" y="${ly}" class="oid">${shown[i].oid.slice(0, 7)}</text>`
    svg += `<text x="${x + 18 + char * 9}" y="${ly}" class="term">${escape(message)}</text>`
    svg += `<text x="${x + 18 + char * 9}" y="${ly + 18}" class="meta">${escape(shown[i].repo + " · " + timeAgo(shown[i].date))}</text>`
    svg += `</g>`
  }
  const endAt = outStart + shown.length * 0.12 + 0.2
  svg += `<g class="pop" style="animation-delay:${endAt.toFixed(2)}s"><text x="${x + 18}" y="${endY}" class="prompt">$</text><rect x="${x + 18 + char * 2}" y="${endY - 14}" width="${char}" height="18" fill="${t.dot}" class="blink"/></g>`
  return { svg: svg, height: height }
}

// Commits per hour of the day, as 24 bars that grow from the baseline
function hourChart(x, y, w, h, commits, t) {
  const counts = []
  for (let hour = 0; hour < 24; hour++) counts.push(0)
  for (const commit of commits) counts[lisbonHour(commit.date)] += 1
  let busiest = 0
  for (let hour = 0; hour < 24; hour++) if (counts[hour] > counts[busiest]) busiest = hour
  let night = 0
  for (let hour = 0; hour < 24; hour++) if (hour >= 20 || hour < 4) night += counts[hour]
  const nightShare = commits.length > 0 ? Math.round((night / commits.length) * 100) : 0

  const gap = 4
  const bar = (w - gap * 23) / 24
  const top = y + 30
  const base = top + h
  let svg = `<text x="${x}" y="${y}" class="label">COMMITS BY HOUR OF THE DAY</text>`
  svg += `<path d="M${x} ${base + 0.5}H${x + w}" stroke="${t.line}"/>`
  for (let hour = 0; hour < 24; hour++) {
    const bh = Math.max(2, (counts[hour] / counts[busiest]) * h)
    const bx = x + hour * (bar + gap)
    const colour = hour === busiest ? t.dot : t.accent
    const opacity = hour === busiest ? 1 : 0.45
    svg += `<rect x="${bx.toFixed(1)}" y="${(base - bh).toFixed(1)}" width="${bar.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${colour}" opacity="${opacity}" class="rise" style="animation-delay:${(0.8 + hour * 0.04).toFixed(2)}s;transform-origin:0 ${base}px"/>`
  }
  for (const hour of [0, 6, 12, 18]) {
    svg += `<text x="${(x + hour * (bar + gap)).toFixed(1)}" y="${base + 22}" class="tick">${String(hour).padStart(2, "0")}h</text>`
  }
  svg += `<text x="${x + w}" y="${base + 22}" class="tick" text-anchor="end">23h</text>`
  svg += `<text x="${x}" y="${base + 56}" class="caption">BUSIEST AT ${String(busiest).padStart(2, "0")}:00, LISBON TIME</text>`
  svg += `<text x="${x}" y="${base + 78}" class="caption">${nightShare}% OF PUBLIC COMMITS AFTER 8PM</text>`
  return svg
}

// The stats as nine tiles: five counters, then the graph and languages, then the git log and the hours
function statTiles(theme, data, views) {
  const t = themes[theme]
  const collection = data.user.contributionsCollection
  const weeks = collection.contributionCalendar.weeks
  const days = []
  for (const week of weeks) {
    for (const day of week.contributionDays) days.push(day)
  }

  const counters = [
    ["contributions", ["CONTRIBUTIONS", "ALL TIME"], data.allTime],
    ["commits", ["COMMITS", "PAST YEAR"], collection.totalCommitContributions],
    ["pulls", ["PULL REQUESTS", "PAST YEAR"], collection.totalPullRequestContributions],
    ["streak", ["LONGEST STREAK", "IN DAYS"], longestStreak(days)],
    ["views", ["PROFILE VIEWS", "ALL TIME"], views],
  ]

  const tiles = {}
  for (let i = 0; i < counters.length; i++) {
    const [file, lines, value] = counters[i]
    let body = `<text x="0" y="16" class="label">${lines[0]}</text><text x="0" y="32" class="label">${lines[1]}</text>`
    let extra = ""
    if (value === null) {
      body += `<text x="0" y="82" class="num">-</text>`
    } else {
      const odo = odometer(0, 82, value, 36, i)
      body += odo.svg
      extra = odo.css
    }
    tiles[file] = `${svgOpen(fifth, 96, lines.join(" "), statCss(t, extra))}${body}
</svg>
`
  }

  const pad = 16
  const inner = half - pad * 2
  tiles.graph = `${svgOpen(half, 296, "Contributions per week", statCss(t, ""))}${contributionGraph(pad, 24, inner, 200, weeks, t)}
</svg>
`
  tiles.languages = `${svgOpen(half, 296, "Languages", statCss(t, ""))}${languageList(pad, 24, inner, languageShares(data.languageRepos), t)}
</svg>
`
  const terminal = gitLog(pad, 4, inner, data.commits, t)
  const lowHeight = terminal.height + 8
  tiles.log = `${svgOpen(half, lowHeight, "Latest commits", statCss(t, ""))}${terminal.svg}
</svg>
`
  tiles.hours = `${svgOpen(half, lowHeight, "Commits by hour", statCss(t, ""))}${hourChart(pad, 24, inner, lowHeight - 24 - 30 - 88, data.commits, t)}
</svg>
`
  return tiles
}

function statCss(t, extra) {
  return `${fontFaces(["mm400", "mm600"])}${halo(t)}
text{font-family:"Martian Mono",monospace}
.label{font-size:11px;letter-spacing:.1em;fill:${t.muted}}
.num{font-size:36px;font-weight:600;fill:${t.fg}}
.tick{font-size:10px;letter-spacing:.08em;fill:${t.muted}}
.lang{font-size:13px;fill:${t.fg}}
.pct{font-size:12px;fill:${t.muted}}
.caption{font-size:11px;letter-spacing:.1em;fill:${t.accent}}
.prompt{font-size:13px;font-weight:600;fill:${t.dot}}
.term{font-size:13px;fill:${t.fg}}
.oid{font-size:13px;fill:${t.accent}}
.meta{font-size:11px;fill:${t.muted}}
.blink{animation:blink 1.1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
${loopKeyframes("draw", "stroke-dashoffset:1", "stroke-dashoffset:0", 2.4, "cubic-bezier(.45,0,.2,1)")}
${loopKeyframes("wipe", "transform:scaleX(0)", "transform:scaleX(1)", 2.4, "cubic-bezier(.45,0,.2,1)")}
${loopKeyframes("grow", "transform:scaleX(0)", "transform:scaleX(1)", 0.9, "cubic-bezier(.16,1,.3,1)")}
${loopKeyframes("rise", "transform:scaleY(0)", "transform:scaleY(1)", 0.7, "cubic-bezier(.16,1,.3,1)")}
${loopKeyframes("appear", "opacity:0", "opacity:1", 0.5, "ease")}
${loopKeyframes("pop", "opacity:0", "opacity:1", 0.25, "ease")}
.draw{stroke-dasharray:1}
${loopRule(".draw", "draw", 0.4)}
.wipe{transform-origin:0 0}
${loopRule(".wipe", "wipe", 0.4)}
${loopRule(".late", "appear", 2.6)}
.grow{animation:grow ${cycle}s linear infinite both}
.rise{animation:rise ${cycle}s linear infinite both}
.appear{animation:appear ${cycle}s linear infinite both}
.pop{animation:pop ${cycle}s linear infinite both}
${extra}`
}

function repoCard(theme, item, repo, ranking, index) {
  const t = themes[theme]
  const width = half
  const height = 190
  const pad = 22
  const [owner, name] = item.repo.split("/")

  let body = `<rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="10" fill="none" stroke="${t.line}" stroke-width="1.5"/>`
  body += `<text x="${pad}" y="34" class="owner">${escape(owner)} /</text>`
  if (repo.stargazerCount > 0) {
    body += `<text x="${width - pad}" y="34" class="owner" text-anchor="end">★ ${repo.stargazerCount}</text>`
  }
  body += `<text x="${pad}" y="62" class="name">${escape(name)}</text>`

  const lines = wrap(item.text, width - pad * 2, 3, (s) => textWidth(s, "ar400", 14))
  for (let i = 0; i < lines.length; i++) {
    body += `<text x="${pad}" y="${92 + i * 20}" class="desc">${escape(lines[i])}</text>`
  }

  // The repo's own language split, as one thin bar with the top three named under it
  const barY = height - 46
  const barW = width - pad * 2
  body += `<clipPath id="bar"><rect x="${pad}" y="${barY}" width="${barW}" height="5" rx="2.5"/></clipPath><g clip-path="url(#bar)"><rect x="${pad}" y="${barY}" width="${barW}" height="5" fill="${t.line}"/>`
  let bx = pad
  const total = repo.languages.totalSize || 1
  for (const edge of repo.languages.edges) {
    const w = (edge.size / total) * barW
    body += `<rect x="${bx.toFixed(1)}" y="${barY}" width="${(w + 0.5).toFixed(1)}" height="5" fill="${languageColour(edge.node.name, ranking, t)}" class="grow" style="transform-origin:${pad}px 0"/>`
    bx += w
  }
  body += `</g>`
  let lx = pad
  const named = []
  for (const edge of repo.languages.edges) {
    if (edge.size / total >= 0.01 && named.length < 3) named.push(edge)
  }
  for (const edge of named) {
    const share = ((edge.size / total) * 100).toFixed(1) + "%"
    const label = `${edge.node.name} ${share}`
    body += `<circle cx="${lx + 4}" cy="${barY + 24}" r="4" fill="${languageColour(edge.node.name, ranking, t)}"/>`
    body += `<text x="${lx + 14}" y="${barY + 28}" class="langs">${escape(label)}</text>`
    lx += 14 + monoWidth(label, 10, 0.6) + 16
  }

  const css = `${fontFaces(["mm400", "ar400", "ar600"])}${halo(t)}
.owner{font-family:"Archivo",sans-serif;font-size:14px;fill:${t.muted}}
.name{font-family:"Archivo",sans-serif;font-weight:600;font-size:22px;fill:${t.fg}}
.desc{font-family:"Archivo",sans-serif;font-size:14px;fill:${t.muted}}
.langs{font-family:"Martian Mono",monospace;font-size:10px;letter-spacing:.06em;fill:${t.muted}}
${loopKeyframes("grow", "transform:scaleX(0)", "transform:scaleX(1)", 1, "cubic-bezier(.16,1,.3,1)")}
${loopKeyframes("rise", "opacity:0;transform:translateY(8px)", "opacity:1;transform:none", 0.7, "cubic-bezier(.16,1,.3,1)")}
.grow{animation:grow ${cycle}s linear ${(0.5 + index * 0.1).toFixed(2)}s infinite both}
${loopRule(".name", "rise", (index * 0.1).toFixed(2))}`

  return `${svgOpen(width, height, item.repo, css)}${body}
</svg>
`
}

// Spotify serves the same cover in several sizes; these ids pick a smaller one
function smallerSpotify(url, size) {
  if (!url) return url
  if (size === "cover") return url.replace("ab67616d0000b273", "ab67616d00001e02")
  return url.replace("ab6761610000e5eb", "ab6761610000f178")
}

async function embed(url) {
  if (!url) return null
  const response = await fetch(url)
  if (!response.ok) return null
  const type = response.headers.get("content-type") || "image/jpeg"
  const bytes = Buffer.from(await response.arrayBuffer())
  return `data:${type};base64,${bytes.toString("base64")}`
}

function label(x, y, text) {
  return `<text x="${x}" y="${y}" class="label">${escape(text.toUpperCase())}</text>`
}

// One cell: a small label at the top, the title and one line under it at the bottom, the picture on the right
function mediaCell(x, y, w, h, options) {
  const pad = 24
  let svg = label(x + pad, y + pad + 8, options.label)
  let room = w - pad * 2
  if (options.image) {
    const iw = options.imageWidth
    const ih = options.imageHeight
    const ix = x + w - pad - iw
    const iy = y + (h - ih) / 2
    svg += `<clipPath id="${options.id}"><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="8"/></clipPath>`
    svg += `<image href="${options.image}" x="${ix}" y="${iy}" width="${iw}" height="${ih}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${options.id})"/>`
    room -= iw + 24
  }
  const titleLines = wrap(options.title, room, 2, (s) => textWidth(s, "ar600", 20))
  const bottom = y + h - pad
  let ty = bottom - 26 - (titleLines.length - 1) * 25
  for (const line of titleLines) {
    svg += `<text x="${x + pad}" y="${ty}" class="value">${escape(line)}</text>`
    ty += 25
  }
  if (options.sub) {
    const sub = wrap(options.sub.toUpperCase(), room, 1, (s) => monoWidth(s, 11, 1.1))
    svg += `<text x="${x + pad}" y="${bottom}" class="sub">${escape(sub[0])}</text>`
  }
  return svg
}

function can(x, y, t, full) {
  const fill = full ? t.dot : "none"
  const dash = full ? "" : ` stroke-dasharray="3 3"`
  return `<g transform="translate(${x} ${y})"><rect x="0" y="5" width="26" height="48" rx="5" fill="${fill}" stroke="${t.dot}" stroke-width="1.5"${dash}/><rect x="5" y="0" width="16" height="5" rx="2" fill="${fill}" stroke="${t.dot}" stroke-width="1.5"${dash}/></g>`
}

// The Right now card as six framed tiles, plus a line that says when it was last updated
function nowTiles(theme, data, images) {
  const t = themes[theme]
  const width = half
  const height = 170
  const pad = 24
  const css = `${fontFaces(["mm400", "ar600"])}${halo(t)}
.label{font-family:"Martian Mono",monospace;font-size:11px;letter-spacing:.1em;fill:${t.muted}}
.big{font-family:"Archivo",sans-serif;font-weight:600;font-size:34px;fill:${t.fg}}
.value{font-family:"Archivo",sans-serif;font-weight:600;font-size:20px;fill:${t.fg}}
.sub{font-family:"Martian Mono",monospace;font-size:11px;letter-spacing:.1em;fill:${t.accent}}
.artists{font-family:"Archivo",sans-serif;font-weight:600;font-size:15px;fill:${t.fg}}
.foot{font-family:"Martian Mono",monospace;font-size:10px;letter-spacing:.1em;fill:${t.muted}}`
  const frame = `<rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="10" fill="none" stroke="${t.line}" stroke-width="1.5"/>`
  const tiles = {}
  function tile(file, title, body) {
    tiles[file] = `${svgOpen(width, height, title, css)}${frame}
${body}
</svg>
`
  }

  if (data.listening) {
    tile("music", "Music", mediaCell(0, 0, width, height, {
      id: "cover",
      label: data.listening.playing ? "Was listening to" : "On repeat this month",
      title: data.listening.track.title,
      sub: data.listening.track.artist,
      image: images.listening,
      imageWidth: 110,
      imageHeight: 110,
    }))
  } else {
    tile("music", "Music", label(pad, pad + 8, "On repeat this month"))
  }

  if (data.mostPlayed) {
    tile("game", "Games", mediaCell(0, 0, width, height, {
      id: "game",
      label: "Most played on Steam",
      title: data.mostPlayed.title,
      sub: formatNumber(data.mostPlayed.hours) + " hours",
      image: images.mostPlayed,
      imageWidth: 132,
      imageHeight: 110,
    }))
  } else {
    tile("game", "Games", label(pad, pad + 8, "Most played on Steam"))
  }

  tile("reading", "Reading", mediaCell(0, 0, width, height, {
    id: "manga",
    label: "Reading",
    title: "One Piece",
    sub: "Eiichiro Oda",
    image: images.manga,
    imageWidth: 76,
    imageHeight: 110,
  }))

  let weather = label(pad, pad + 8, "Porto, PT")
  if (data.weather) {
    const kind = (weatherNames[data.weather.kind] || "") + (data.weather.isDay ? "" : " · night")
    weather += `<text x="${pad}" y="${height - pad - 26}" class="big">${escape(data.weather.temperature + "°C")}</text>`
    weather += `<text x="${pad}" y="${height - pad}" class="sub">${escape(kind.toUpperCase())}</text>`
  }
  tile("weather", "Weather in Porto", weather)

  let artists = label(pad, pad + 8, "Top artists, all-time")
  if (data.artists) {
    const shown = data.artists.slice(0, 5)
    const size = 52
    const gap = (width - pad * 2 - size * shown.length) / (shown.length - 1)
    for (let i = 0; i < shown.length; i++) {
      const ax = pad + i * (size + gap)
      const ay = height - pad - size
      artists += `<clipPath id="a${i}"><circle cx="${ax + size / 2}" cy="${ay + size / 2}" r="${size / 2}"/></clipPath>`
      if (images.artists[i]) {
        artists += `<image href="${images.artists[i]}" x="${ax}" y="${ay}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#a${i})"/>`
      }
    }
    artists += `<text x="${pad}" y="${pad + 42}" class="artists">${escape(shown.slice(0, 2).map((a) => a.name).join(", "))} + ${shown.length - 2} more</text>`
  }
  tile("artists", "Top artists", artists)

  let drinks = label(pad, pad + 8, "Energy drinks")
  drinks += `<text x="${pad}" y="${height - pad - 26}" class="big">≥ 2 a day</text>`
  drinks += `<text x="${pad}" y="${height - pad}" class="sub">FOR THE TASTE, DEFINITELY</text>`
  const cansX = width - pad - 98
  drinks += can(cansX, height / 2 - 26, t, true)
  drinks += can(cansX + 36, height / 2 - 26, t, true)
  drinks += can(cansX + 72, height / 2 - 26, t, false)
  tile("drinks", "Energy drinks", drinks)

  const updated = new Date().toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Lisbon",
  })
  tiles.updated = `${svgOpen(width, 28, "Updated", css)}<text x="2" y="18" class="foot">LIVE FROM DIOGOF146.COM · UPDATED ${escape(updated.toUpperCase())}</text>
</svg>
`
  return tiles
}

async function siteData() {
  const response = await fetch(siteApi)
  if (!response.ok) throw new Error("diogof146.com answered " + response.status)
  const data = await response.json()

  const images = {
    listening: data.listening ? await embed(smallerSpotify(data.listening.track.image, "cover")) : null,
    song: data.song ? await embed(smallerSpotify(data.song.image, "cover")) : null,
    mostPlayed: data.mostPlayed ? await embed(data.mostPlayed.image) : null,
    recent: data.recent ? await embed(data.recent.game.image) : null,
    manga: data.manga ? await embed(data.manga.cover) : null,
    artists: [],
  }
  if (data.artists) {
    for (const artist of data.artists.slice(0, 5)) {
      images.artists.push(await embed(smallerSpotify(artist.image, "artist")))
    }
  }
  return { data: data, images: images }
}

function repoFile(item, theme) {
  return `repo-${item.repo.split("/")[1].toLowerCase()}-${theme}.svg`
}

async function renderLive() {
  const site = await siteData()
  const gh = await githubData()
  const views = await profileViews()
  const ranking = languageShares(gh.languageRepos)
  mkdirSync(root + "dist", { recursive: true })
  writeFileSync(root + "dist/state.json", JSON.stringify({ fetches: views.fetches }))
  for (const theme of ["light", "dark"]) {
    const nowCells = nowTiles(theme, site.data, site.images)
    for (const name in nowCells) writeFileSync(root + `dist/now-${name}-${theme}.svg`, nowCells[name])
    const stats = statTiles(theme, gh, views.views)
    for (const name in stats) writeFileSync(root + `dist/stat-${name}-${theme}.svg`, stats[name])
    for (let i = 0; i < featured.length; i++) {
      writeFileSync(root + "dist/" + repoFile(featured[i], theme), repoCard(theme, featured[i], gh.repos[i], ranking, i))
    }
  }
}

function renderStatic() {
  let height = 0
  for (const theme of ["light", "dark"]) {
    const top = intro(theme)
    height = top.height
    writeFileSync(root + `assets/intro-${theme}.svg`, top.svg)
    for (let i = 0; i < links.length; i++) {
      writeFileSync(root + `assets/link-${links[i].file}-${theme}.svg`, linkChip(theme, links[i].text, i === 0))
    }
    for (let i = 0; i < toolbox.length; i++) {
      writeFileSync(root + `assets/toolbox-${toolbox[i][0].toLowerCase()}-${theme}.svg`, toolGroup(theme, i))
    }
  }
  writeFileSync(root + "assets/portrait.svg", portrait(height))
}

const task = process.argv[2]
if (task === "static") {
  renderStatic()
} else if (task === "live") {
  await renderLive()
} else {
  console.error("Usage: node scripts/render.mjs static|live")
  process.exit(1)
}
