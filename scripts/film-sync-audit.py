# Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
"""Measure lexical STT differences and chapter onsets; do not infer visual clicks."""
from pathlib import Path
import json
import re

root = Path(__file__).resolve().parents[1]
script = json.loads((root / 'film/script.json').read_text())
timeline = json.loads((root / 'film/timeline.json').read_text())
transcription = json.loads((root / 'film/FINAL_MIX_TRANSCRIPTION.json').read_text())

def tokens(text):
    return re.findall(r'[a-z0-9]+', text.lower())

expected = []
beats = []
for scene, timing in zip(script['scenes'], timeline['scenes']):
    scene_start_index = len(expected)
    beat_offset = 0
    for number, beat in enumerate(scene['beats'], 1):
        beats.append({'scene': scene['id'], 'beat': number,
                      'event': beat['event'], 'expectedWords': beat['text'],
                      'expectedIndex': scene_start_index + beat_offset,
                      'sceneCutSeconds': timing['startSeconds']})
        beat_offset += len(tokens(beat['text']))
    expected.extend(tokens(scene['narration']))

heard = []
word_times = []
for word in transcription['words']:
    for token in tokens(word['text']):
        heard.append(token)
        word_times.append({'start': word['start'], 'end': word['end'], 'sourceText': word['text']})

# Conventional Levenshtein WER, case/punctuation normalized only.
n, m = len(expected), len(heard)
cost = [[0] * (m + 1) for _ in range(n + 1)]
for i in range(n + 1):
    cost[i][0] = i
for j in range(m + 1):
    cost[0][j] = j
for i in range(1, n + 1):
    for j in range(1, m + 1):
        cost[i][j] = min(cost[i - 1][j] + 1, cost[i][j - 1] + 1,
                         cost[i - 1][j - 1] + (expected[i - 1] != heard[j - 1]))

alignment = {}
changes = []
i, j = n, m
while i or j:
    if i and j and cost[i][j] == cost[i - 1][j - 1] + (expected[i - 1] != heard[j - 1]):
        alignment[i - 1] = j - 1
        if expected[i - 1] != heard[j - 1]:
            changes.append({'kind': 'substitution', 'expected': expected[i - 1], 'heard': heard[j - 1]})
        i, j = i - 1, j - 1
    elif i and cost[i][j] == cost[i - 1][j] + 1:
        changes.append({'kind': 'deletion', 'expected': expected[i - 1]})
        i -= 1
    else:
        changes.append({'kind': 'insertion', 'heard': heard[j - 1]})
        j -= 1

for beat in beats:
    at = alignment.get(beat['expectedIndex'])
    beat['actualFirstWordSeconds'] = word_times[at]['start'] if at is not None else None
    beat['actualFirstWord'] = heard[at] if at is not None else None
    beat['chapterOffsetMs'] = round((beat['actualFirstWordSeconds'] - beat['sceneCutSeconds']) * 1000) if beat['beat'] == 1 and at is not None else None
    beat['chapterOnsetStatus'] = ('pass' if abs(beat['chapterOffsetMs']) <= 200 else 'fail') if beat['chapterOffsetMs'] is not None else 'not_applicable'
    beat['visualActionStatus'] = 'UNMEASURED: no word-aligned click/bullet/highlight recording'

wer = cost[n][m] / n
report = {'status': 'draft_sync_not_accepted', 'source': 'Native Manus final-mix word transcription; no source timing offsets applied',
          'normalization': 'Lowercase ASCII alphanumeric tokens; punctuation removed, no spelling/number/brand equivalence substitutions',
          'referenceWords': n, 'recognizedWords': m, 'editDistance': cost[n][m], 'wordErrorRate': wer,
          'rawWerUnderFivePercent': wer < .05,
          'interpretation': 'STT collapses the spoken phone digits into one numeric token and recognizes Paati/catalog/My Design Nexus. These lexical differences can overstate audible narration errors; no score was silently normalized to force a pass.',
          'changes': list(reversed(changes)), 'beats': beats,
          'limitations': ['Native word timestamps have not been independently hand-aligned', 'All click/bullet/highlight visual offsets remain unmeasured', 'Full feature coverage and per-frame badge/OCR gates remain open']}
(root / 'film/SYNC_MEASUREMENTS.json').write_text(json.dumps(report, indent=2) + '\n')
lines = ['<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->',
         '# Patti final-mix sync audit — draft, not accepted', '',
         f'Native Manus STT was run on the actual final 1080p mix. Raw lexical WER is **{wer:.2%}** ({cost[n][m]} edits / {n} reference tokens). Normalization removes case/punctuation only; it does not equate spoken digit words with the single recognized phone-number token, catalogue/catalog, or brand spellings. These STT differences are not proof that narration omitted those spoken words.', '',
         'Chapter offsets compare the actual aligned STT first word with the measured scene cut. Native timestamps may themselves be imperfect. A failing offset is not hidden. Second-beat scene times are reference context, not invented visual cue times. Word-aligned bullet/click/highlight timings are still unmeasured, so this report cannot pass the full production sync gate.', '',
         '| Scene / beat | Intended event | Scene cut (s) | STT first word (s) | Chapter offset (ms) | Chapter onset / action status |',
         '|---|---|---:|---:|---:|---|']
for beat in beats:
    actual = f"{beat['actualFirstWordSeconds']:.3f}" if beat['actualFirstWordSeconds'] is not None else 'Not aligned'
    offset = str(beat['chapterOffsetMs']) if beat['chapterOffsetMs'] is not None else '—'
    lines.append(f"| {beat['scene']} / {beat['beat']} | {beat['event']} | {beat['sceneCutSeconds']:.3f} | {actual} | {offset} | {beat['chapterOnsetStatus']} / visual action unmeasured |")
lines.extend(['', 'Evidence: `FINAL_MIX_TRANSCRIPTION.json`, `SYNC_MEASUREMENTS.json`, `timeline.json`, `script.json`. Reproduce with `python3 scripts/film-sync-audit.py`. The film remains `draft:true`, `syncPassed:false`, and unpublished.', ''])
(root / 'film/SYNC_REPORT.md').write_text('\n'.join(lines))
print(f'Raw lexical WER {wer:.2%}; chapter onsets:', [(b['scene'], b['chapterOffsetMs'], b['chapterOnsetStatus']) for b in beats if b['beat'] == 1])
