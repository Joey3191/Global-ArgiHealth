# The narration text sent to ElevenLabs (eleven_v4), one take per language:
#   python3 tools/narr_prompt.py zh > audio/narr_prompt_zh.txt
# Delivery is a calm film documentary, not an advert. A tag holds until the next one, so a tag
# is set only where the delivery changes; [pause] / [long pause] give the film room to breathe
# at the turns. Lines are separated by a blank line, so the take keeps a silence between them
# (build_long.py splits the take on those silences).
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from long_script import LINES

TAGS = {
    0: '[calm documentary narration] [softly]',
    2: '[warmly]',
    3: '[storytelling]',
    5: '[curious]',
    6: '[softly] [slowly]',
    7: '[warmly]',
    8: '[amused]',
    9: '[warmly]',
    10: '[softly]',
    11: '[pause] [warmly]',
    14: '[brightly]',
    15: '[pause] [warmly]',
    16: '[softly]',
    17: '[warmly]',
    18: '[with quiet wonder]',
    20: '[pause] [amused]',
    21: '[softly]',
    22: '[proudly]',
    23: '[pause] [warmly]',
    25: '[slowly]',
    26: '[happy] [softly]',
    27: '[pause] [warmly]',
    28: '[curious]',
    29: '[softly]',
    30: '[happy]',
    31: '[warmly]',
    32: '[fondly]',
    33: '[pause] [softly]',
    34: '[tenderly]',
    35: '[pause] [thoughtfully]',
    36: '[slowly]',
    37: '[warmly]',
    38: '[softly]',
    39: '[pause] [proudly]',
    41: '[warmly]',
    42: '[pause] [solemnly] [slowly]',
    43: '[warmly]',
    44: '[softly]',
    45: '[slowly] [softly]',
    46: '[pause] [warmly]',
    47: '[pause] [happy]',
    48: '[delighted]',
    49: '[warmly]',
    50: '[long pause] [softly] [thoughtfully]',
    51: '[warmly]',
    52: '[gently]',
    53: '[warmly]',
    54: '[softly]',
    55: '[tenderly]',
    56: '[long pause] [slowly] [warmly]',
    57: '[proudly]',
    58: '[softly] [warmly]',
}


def prompt(lang):
    out = []
    for i, ln in enumerate(LINES):
        tag = TAGS.get(i)
        out.append((tag + ' ' if tag else '') + ln[lang])
    return '\n\n'.join(out)


if __name__ == '__main__':
    lang = sys.argv[1] if len(sys.argv) > 1 else 'zh'
    sys.stdout.write(prompt(lang) + '\n')
