"""Adds the missing texts to src/niqqud/niqqud.json, using Dicta's diacritization model.

Existing entries are kept, so manual corrections in the file survive. Entries that are
no longer used are removed. Run from the project root:

    pip install onnxruntime "tokenizers<1" numpy
    python scripts/niqqud.py path/to/dicta-1.0.int8.onnx

The model is downloaded from
https://github.com/thewh1teagle/dicta-onnx/releases/tag/model-files-v1.0
"""

import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import onnxruntime
from tokenizers import Tokenizer

TARGET = Path('src/niqqud/niqqud.json')
TOKENIZER = 'dicta-il/dictabert-large-char-menaked'
# The model's classes, in order. The second one marks a vowel letter, which gets no mark.
NIQQUD = ['', '', '\u05BC', '\u05B0', '\u05B1', '\u05B2', '\u05B3', '\u05B4', '\u05B5', '\u05B6', '\u05B7',
          '\u05B8', '\u05B9', '\u05BA', '\u05BB', '\u05BC\u05B0', '\u05BC\u05B1', '\u05BC\u05B2', '\u05BC\u05B3',
          '\u05BC\u05B4', '\u05BC\u05B5', '\u05BC\u05B6', '\u05BC\u05B7', '\u05BC\u05B8', '\u05BC\u05B9',
          '\u05BC\u05BA', '\u05BC\u05BB', '\u05C7', '\u05BC\u05C7']
SHIN_DOTS = ['\u05C1', '\u05C2']
MARKS = re.compile('[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]')


def plain(text):
    return MARKS.sub('', text)


class Vocalizer:
    def __init__(self, model_path):
        self.tokenizer = Tokenizer.from_pretrained(TOKENIZER)
        self.session = onnxruntime.InferenceSession(model_path, providers=['CPUExecutionProvider'])

    def __call__(self, text):
        encoding = self.tokenizer.encode(text)
        ids = np.array([encoding.ids], dtype=np.int64)
        inputs = {
            'input_ids': ids,
            'attention_mask': np.ones_like(ids),
            'token_type_ids': np.zeros_like(ids),
        }
        names = {item.name for item in self.session.get_inputs()}
        niqqud_logits, shin_logits = self.session.run(
            ['nikud_logits', 'shin_logits'], {name: value for name, value in inputs.items() if name in names})
        marks = [''] * len(text)
        for index, (start, end) in enumerate(encoding.offsets):
            if end - start == 1 and '\u05D0' <= text[start] <= '\u05EA':
                shin = SHIN_DOTS[shin_logits[0][index].argmax()] if text[start] == 'ש' else ''
                marks[start] = shin + NIQQUD[niqqud_logits[0][index].argmax()]
        return ''.join(char + mark for char, mark in zip(text, marks))


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)

    output = subprocess.run(['node', 'scripts/niqqud-sources.mjs'], capture_output=True, check=True).stdout
    sources = json.loads(output.decode('utf-8'))
    existing = {plain(text): text for text in json.loads(TARGET.read_text('utf-8'))} if TARGET.exists() else {}
    missing = [text for text in sources if text not in existing]
    print(f'{len(sources)} texts, {len(missing)} to vocalize')

    vocalize = Vocalizer(sys.argv[1]) if missing else None
    for number, text in enumerate(missing, 1):
        # Line by line: the model often leaves the first letter after a line break unmarked.
        existing[text] = '\n'.join(vocalize(line) for line in text.split('\n'))
        if number % 100 == 0:
            print(f'{number}/{len(missing)}', flush=True)

    result = sorted((existing[text] for text in sources), key=plain)
    TARGET.write_text(json.dumps(result, ensure_ascii=False, indent=0) + '\n', 'utf-8', newline='\n')
    print(f'wrote {len(result)} texts to {TARGET}')


if __name__ == '__main__':
    main()
