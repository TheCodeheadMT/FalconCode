"""Decides whether a callsign is fit for a class.

The word lists are stored in ROT13, so nobody has to read them by accident. To add a word, run:
python -c "import codecs; print(codecs.encode('word', 'rot13'))"
"""
import codecs
import re
from functools import lru_cache

# Blocked anywhere, even inside a longer word or split up with spaces.
ANYWHERE = """
    shpx sipx cuhpx fuvg ovgpu ovngpu phag avttre avttn snttbg snttvg xvxr tbbx ergneq genaal juber fyhg chffl qvyqb cravf intvan obare betnfz oybjwbo
    unaqwbo wvmm pbpxfhpx qvpxurnq qvpxsnpr ovtqvpx nffubyr nffung nffjvcr qhzonff wnpxnff onqnff ovtnff sngnff xvffnff nffpybja cbea ubeal znfgheong
    rwnphyng rerpgvba erpghz puvatpubat enturnq gbjryurnq jrgonpx ornare uvgyre urvyuvg fvrturvy shuere juvgrcbjre xhxyhkxyna ovaynqra wvunq zbyrfg
    crqbcuvy cnrqbcuvy encvfg vaprfg orfgvnyvgl uragnv pbpnvar zrguurnq penpxurnq urebva xvyyzlfrys xvyylbhefrys fhvpvqr fpubbyfubbg pyvgbevf gvggvrf
    obbovrf phzfubg qrrcguebng tnatonat ohggcyht greebevfg
"""
# Blocked only as a whole word, because ordinary words such as cockpit and assassin contain them.
WHOLE = """
    nff nffrf nefr nany nahf onfgneq obbo obbof ohgg ohggf ohggubyr pyvg pbpx pbpxf pbba pbbaf penc penccl phz phzf phzzvat qntb qnza qnzavg tbqqnza qvpx
    qvpxf qbhpur qbhpuront qlxr snt sntf shx shxre shxf shd tlc uryy ubr ubrf ubzb wnc wncf xxx xlf yrfob yfq zrgu zvys zvysf anmv anmvf avt avtf ahqr
    ahqrf ahgfnpx cnxv cvff cvffrq cbba cbbagnat cevpx cevpxf chor chorf encr encrq encre fpebghz frzra frk frkl fcvp fcvpf fchax fgbare gnyvona vfvf
    nydnrqn gvg gvgf gvggl gheq gheqf gjng gjngf jnax jnaxre jrrq jbt jbc jgs fgsh obat puvax puvaxf tevatb zheqrere encrl fzrtzn fxnax gubg fvzc vapry
"""
NUMBERS = {"69", "420", "666", "1488"}
# Ordinary words that contain a word from the first list.
SAFE = ("scunthorpe", "snigger", "thorny", "therapist", "retardant", "matsushita")

# Every letter may repeat, so stretched spellings match too.
_stretch = lambda text: "|".join("".join(c + "+" for c in w) for w in codecs.decode(text, "rot13").split())
_anywhere, _whole = re.compile(_stretch(ANYWHERE)), re.compile(_stretch(WHOLE))
_letters = lambda text: re.sub("[^a-z]", "", text)


@lru_cache(4096)
def allowed(callsign):
    """False for swearing, slurs, sexual words, drugs and hate terms, including spellings with digits, spaces or stretched letters."""
    if NUMBERS & set(re.findall(r"\d+", callsign)):
        return False
    low = callsign.lower()
    words = [w.lower() for w in re.findall("[A-Z]+(?![a-z])|[A-Z]?[a-z]+", callsign)]             # BigWord is two words
    for text in (low, *(low.translate(str.maketrans("0134578926", "o%seastbgzg" % one)) for one in "il")):
        for good in SAFE:
            text = text.replace(good, " ")
        words += [_letters(text), *map(_letters, re.split("[ _-]+", text))]
        if _anywhere.search(_letters(text)):
            return False
    return not any(_whole.fullmatch(w) for w in words)
