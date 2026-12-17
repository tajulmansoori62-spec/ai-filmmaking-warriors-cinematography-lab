#!/bin/bash
# Build the report twice: pass 1 finds figure numbers and heading pages, pass 2 writes them in.
set -e
cd "$(dirname "$0")"
SOFF=/root/.claude/skills/synced/24b696f3-7be2-46a1-82e7-edcb6844a9e4_3eb30286-ff78-494d-80b1-f50be4d836ab/docx/scripts/office/soffice.py
T=/tmp/claude-0/s/731457731831/scratchpad/rep
DOCX=../release/Cinematography-Lab-Project-Report.docx
for pass in 1 2 3; do
  node build-report.cjs
  zip -d $DOCX '*/' >/dev/null 2>&1 || true
  rm -rf $T && mkdir -p $T
  python3 $SOFF --headless --convert-to pdf --outdir $T $DOCX >/dev/null 2>&1
  python3 - "$T/Cinematography-Lab-Project-Report.pdf" <<'PY'
import json, subprocess, sys
pdf = sys.argv[1]
n = int([l for l in subprocess.run(['pdfinfo', pdf], capture_output=True, text=True).stdout.splitlines() if l.startswith('Pages')][0].split()[-1])
keys = json.load(open('keys.json'))
pages = [subprocess.run(['pdftotext', '-layout', '-f', str(i), '-l', str(i), pdf, '-'], capture_output=True, text=True).stdout for i in range(1, n + 1)]
toc = {}
for h in keys['heads']:
    for i, t in enumerate(pages):
        if any(line.strip() == h for line in t.splitlines()):
            toc[h] = i + 1; break
missing = [h for h in keys['heads'] if h not in toc]
json.dump({'fig': keys['fig'], 'tab': keys['tab'], 'toc': toc}, open('refs.json', 'w'))
print('pages', n, 'missing', missing)
PY
done
