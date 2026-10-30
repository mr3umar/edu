# Makes the app's Arabic text font: IBM Plex Sans Arabic one size up (its
# glyphs 7% larger at the same point size: unitsPerEm 1000 -> 935, so Arabic
# text at 14.5 reads as 15.5), in its regular, medium and semibold weights:
# AppBodyArabic-Regular/-Medium/-SemiBold.ttf in apps/mobile/assets/fonts and
# apps/web/public/fonts, renamed "AppBody Arabic" as its licence (SIL OFL 1.1,
# Reserved Font Name "Plex") asks of a modified version; copyright and licence
# kept. docs/design-system.md, Type. Run from the repo's root with its
# packages installed: python3 apps/mobile/scripts/make-body-arabic-font.py
import struct, sys, os

PLEX = 'node_modules/@expo-google-fonts/ibm-plex-sans-arabic'
WEIGHTS = [('400Regular/IBMPlexSansArabic_400Regular.ttf', 'Regular'), ('500Medium/IBMPlexSansArabic_500Medium.ttf', 'Medium'), ('600SemiBold/IBMPlexSansArabic_600SemiBold.ttf', 'SemiBold')]
DIRS = ['apps/mobile/assets/fonts', 'apps/web/public/fonts']
UNITS_PER_EM = 935
RENAMES = [('IBM Plex Sans Arabic', 'AppBody Arabic'), ('IBMPlexSansArabic', 'AppBodyArabic')]
KEEP = {0, 7, 13, 14}  # copyright, trademark, licence and its URL, as they are

def checksum(data):
    data += b'\0' * (-len(data) % 4)
    return sum(struct.unpack('>%dI' % (len(data) // 4), data)) & 0xFFFFFFFF

def rename(table):
    fmt, count, start = struct.unpack('>HHH', table[:6])
    records, strings = [], b''
    for i in range(count):
        platform, encoding, language, name_id, length, offset = struct.unpack('>6H', table[6 + 12 * i:18 + 12 * i])
        raw = table[start + offset:start + offset + length]
        if name_id not in KEEP:
            codec = 'utf-16-be' if platform in (0, 3) else 'latin-1'
            text = raw.decode(codec)
            for old, new in RENAMES:
                text = text.replace(old, new)
            raw = text.encode(codec)
        records.append((platform, encoding, language, name_id, len(raw), len(strings)))
        strings += raw
    head = struct.pack('>HHH', 0, count, 6 + 12 * count)
    return head + b''.join(struct.pack('>6H', *r) for r in records) + strings

def make(src, outs):
    font = open(src, 'rb').read()
    sfnt, num_tables = struct.unpack('>IH', font[:6])
    tables = {}
    for i in range(num_tables):
        tag, _, offset, length = struct.unpack('>4sIII', font[12 + 16 * i:28 + 16 * i])
        tables[tag] = font[offset:offset + length]

    head = bytearray(tables[b'head'])
    struct.pack_into('>H', head, 18, UNITS_PER_EM)
    struct.pack_into('>I', head, 8, 0)  # checkSumAdjustment, set below
    tables[b'head'] = bytes(head)
    tables[b'name'] = rename(tables[b'name'])

    tags = sorted(tables)
    search = 2 ** (len(tags).bit_length() - 1)
    directory = struct.pack('>IHHHH', sfnt, len(tags), search * 16, search.bit_length() - 1, len(tags) * 16 - search * 16)
    offset = 12 + 16 * len(tags)
    body = b''
    for tag in tags:
        data = tables[tag]
        directory += struct.pack('>4sIII', tag, checksum(data), offset + len(body), len(data))
        body += data + b'\0' * (-len(data) % 4)
    out = bytearray(directory + body)
    head_at = 12 + 16 * len(tags) + sum(len(tables[t]) + (-len(tables[t]) % 4) for t in tags[:tags.index(b'head')])
    struct.pack_into('>I', out, head_at + 8, (0xB1B0AFBA - checksum(bytes(out))) & 0xFFFFFFFF)
    for path in outs:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, 'wb').write(out)
        print(path, len(out), 'bytes')


for file, weight in WEIGHTS:
    make(os.path.join(PLEX, file), [os.path.join(d, f'AppBodyArabic-{weight}.ttf') for d in DIRS])
