"""Sailor «البحّار» tokens: one source for the tokens board and the tidy pass.
UI colours are the app's tokens (packages/tokens/tokens.json); the world palette is the island kit's (gen_kit.py)."""

UI = {  # role: (light, dark)
    'bg': ('#F3F4F8', '#0F1012'), 'surface': ('#FFFFFF', '#1A1B1F'), 'surface-2': ('#F1F2F6', '#26282D'), 'surface-3': ('#ECEEF3', '#2A2C31'),
    'card-ring': ('#E6E8EF', 'transparent'), 'border-strong': ('#D3D6E0', '#34363C'),
    'text': ('#12141C', '#ECEDF0'), 'text-muted': ('#5B6072', '#A0A3AD'), 'text-faint': ('#646A7E', '#8E919B'),
    'primary': ('#263048', '#ECEDF0'),  # Sailor: a softer black, a deep sea-ink (user, 2026-11-15)
      'primary-foreground': ('#FFFFFF', '#0F1012'), 'accent': ('#5B2BD0', '#B7A8FF'), 'accent-tint': ('#EEEAFF', '#25213A'),
}
# Sailor's dark mode = night (user's call 2026-11-15, over the app's graphite): night-blue surfaces; overrides UI's dark values
NIGHT_UI = {'bg': '#0D1426', 'surface': '#16203A', 'surface-2': '#1E2A48', 'surface-3': '#24325A', 'card-ring': 'transparent', 'border-strong': '#2C3D66',
            'text': '#EEF1FA', 'text-muted': '#A9B6D6', 'text-faint': '#7F8DB0', 'primary': '#C9D3EA',  # moonlight, softer than white (user)
            'primary-foreground': '#0D1426',
            'accent': '#B7A8FF', 'accent-tint': '#262447'}
WORLD = {'sea': '#2E9BDA', 'sea2': '#2589C7', 'water': '#5CC3EE', 'waterHi': '#B5E8FA', 'sand': '#F4D58D', 'sandHi': '#FBE7B5',
         'grass': '#7ACB5A', 'grassSh': '#5DB048', 'coral': '#F07A5A', 'coralSh': '#C95C42', 'sun': '#FFC93D', 'wood': '#C98F55',
         'rope': '#6B4A2B', 'wall': '#FFF3DC', 'violet': '#8E78FF', 'gem': '#7C5CF0'}
# tint / ink pairs for UI on colour (light)
PAIRS = {'sunrise': ('#FFF1DA', '#5A3A12'), 'sea': ('#E3F4FC', '#0D3346'), 'warm': ('#FFF3DC', '#5A3A12'), 'grass': ('#DDF2C9', '#2F6B1F'),
         'violet': ('#EEEAFF', '#2E1A78'), 'live': ('#E2F6F3', '#0F766E'), 'warning': ('#FEF3E2', '#9A5800')}
TYPE = [('display', 28, 600, 'اسم الطفل، أرقام كبيرة'), ('section', 20, 600, 'عناوين الأقسام'), ('title', 17, 600, 'عناوين البطاقات'),
        ('body', 15, 400, 'النص والأزرار والروابط'), ('caption', 13, 400, 'أصغر حجم: التفاصيل وأسماء الأزرار')]
RADIUS = [('sm', 12, 'مربّعات صغيرة داخل البطاقات'), ('md', 16, 'كتل داخل البطاقات، أغلفة الكتب'), ('card', 24, 'كل البطاقات'),
          ('sheet', 32, 'الشريط والأوراق والصفحة'), ('full', 999, 'الأزرار والرقائق والأشرطة والدوائر')]
SHADOW = {'ring': '0 0 0 1px #E6E8EF',
          'sticker': '0 6px 14px -8px rgba(20,60,90,0.45)',
          'float': '0 16px 32px -14px rgba(20,60,90,0.45)'}
SPACE = [4, 8, 12, 16, 24]

# tidy maps (old value seen on the boards → token)
COLOUR_MAP = {'#F4F5FB': '#F3F4F8', '#E8E9F1': '#E6E8EF', '#ECEDF3': '#ECEEF3', '#F1F2F7': '#F1F2F6', '#DDE0EA': '#D3D6E0',
              '#4F5468': '#5B6072', '#555A6E': '#5B6072', '#3B3F52': '#5B6072', '#3B4256': '#5B6072', '#8A8FA3': '#646A7E',
              '#4A1FB0': '#5B2BD0', '#F4F1FF': '#EEEAFF', '#FFD66B': '#FFC93D', '#4A3500': '#5A3A12', '#FFF3D6': '#FFF3DC',
              '#8A4100': '#9A5800', '#FFEBD1': '#FEF3E2', '#DDF5F1': '#E2F6F3', '#0B5C54': '#0F766E', '#7FCF6A': '#7ACB5A', '#4FB477': '#5DB048',
              '#FFD9CC': '#DDF2C9', '#A3402A': '#2F6B1F'}  # the weekly goal tag turns green (user, 2026-11-15)
FONT_MAP = {11: 13, 11.5: 13, 12: 13, 12.5: 13, 14: 15, 16: 17, 18: 17, 21: 20, 22: 20}
# the weekly card's sunrise set (light, dark)
# goal tag: green (user, 2026-11-15)
# dark = the night sky (user's pick 2026-11-15, over graphite and deep sea): the card continues the sky above it, as sunrise does in light
SUNRISE = {'tint': ('#FFF1DA', '#1A2A4F'), 'tint-end': ('#FFE2CC', '#16223F'), 'ring': ('#F6DCC2', 'transparent'),
           'ink': ('#5A3A12', '#ECEDF0'), 'muted': ('#7A5A3A', '#A9B6D6'), 'faint': ('#A88A6A', '#8696BC'),
           'goal': (('#DDF2C9', '#2F6B1F'), ('#1F3A24', '#A6E08F')), 'star-off-edge': ('#F1D3B6', '#2C3D66')}
# deck buttons (light, dark): coloured button, white symbol
DECK = {'notes': ('#F07A5A', '#C95C42'), 'search': ('#2E9BDA', '#2589C7')}

# the main action's colours (light, night) and the progress fill at night (deeper sea, user 2026-11-15)
PRIMARY = ('#263048', '#C9D3EA'); NIGHT_PROGRESS = '#2E9BDA'

# book covers (in turn); the cover button: white, its symbol the soft navy on every cover (2026-11-16)
COVERS = ['#5CC3EE', '#7ACB5A', '#F07A5A', '#FFC93D']; COVER_INK = '#263048'
