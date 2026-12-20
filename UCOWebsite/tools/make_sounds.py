#!/usr/bin/env python3
"""Makes our own case opening sounds (no game files, no samples, nothing to download).

    python -I tools/make_sounds.py <output folder>

Every sound is calculated here, so the files are ours and can go into a public repository.
  own_unlock      the lock opens (0.45 s, the reel starts right after it)
  own_tick        one item passes the line in the middle of the reel
  own_win_0..5    the item you got, one per grade: Consumer, Industrial, Mil-Spec, Restricted, Classified, Covert / knife / gloves
  own_care        Care Package: the items are yours
Standard library only. The same input gives the same files (fixed random seed).
"""
import array
import math
import os
import random
import sys
import wave

RATE = 32000
TAU = 2 * math.pi


def silence(sec):
    return [0.0] * int(sec * RATE)


def add(out, at, snd, vol=1.0):
    i0 = int(at * RATE)
    for i, v in enumerate(snd):
        if i0 + i >= len(out):
            break
        out[i0 + i] += v * vol


def partials(freqs, sec, attack=0.002):
    """sum of sines, each (frequency, volume, seconds until it is down to 37 %)"""
    n = int(sec * RATE)
    out = [0.0] * n
    for f, vol, decay in freqs:
        if f >= RATE * 0.45:
            continue
        w, k, a, ph = TAU * f / RATE, math.exp(-1.0 / (decay * RATE)), vol, 0.0
        for i in range(n):
            out[i] += math.sin(ph) * a
            ph += w
            a *= k
    na = max(1, int(attack * RATE))
    for i in range(min(na, n)):
        out[i] *= i / na
    return out


def noise(rng, sec, lo, hi, decay, attack=0.0005):
    """noise between two frequencies (one-pole filters), falling off"""
    n = int(sec * RATE)
    a_hi, a_lo = 1 - math.exp(-TAU * hi / RATE), 1 - math.exp(-TAU * lo / RATE)
    y1 = y2 = z = 0.0
    out = []
    na = max(1, int(attack * RATE))
    for i in range(n):
        y1 += a_hi * (rng.uniform(-1, 1) - y1)
        y2 += a_hi * (y1 - y2)
        z += a_lo * (y2 - z)
        out.append((y2 - z) * math.exp(-i / (decay * RATE)) * min(1.0, i / na))
    return out


def bell(f, sec, bright=1.0):
    """soft glass bell"""
    return partials([(f, 1.0, sec * .42), (f * 1.003, .5, sec * .40), (f * 2.0, .38 * bright, sec * .25),
                     (f * 3.01, .20 * bright, sec * .15), (f * 5.43, .10 * bright, sec * .07)], sec)


def pad(freqs, sec, rise):
    """slow warm chord under the bells"""
    n = int(sec * RATE)
    out = [0.0] * n
    for f in freqs:
        for det, vol in ((0.997, .5), (1.0, .6), (1.004, .5)):
            w, w2 = TAU * f * det / RATE, TAU * f * det * 2 / RATE
            for i in range(n):
                out[i] += vol * (math.sin(w * i) + .25 * math.sin(w2 * i))
    nr = int(rise * RATE)
    for i in range(n):
        t = i / n
        out[i] *= min(1.0, i / nr) * (1 - t) ** 1.6 / len(freqs)
    return out


def boom(f0, f1, sec):
    """low hit that falls in pitch"""
    n, ph, out = int(sec * RATE), 0.0, []
    for i in range(n):
        t = i / RATE
        ph += TAU * (f1 + (f0 - f1) * math.exp(-t * 18)) / RATE
        out.append(math.sin(ph) * math.exp(-t / (sec * .28)) * min(1.0, i / 60))
    return out


def rise(rng, sec, lo, hi):
    """air that opens up, leads into the hit"""
    n, y, z, out = int(sec * RATE), 0.0, 0.0, []
    for i in range(n):
        t = i / n
        a = 1 - math.exp(-TAU * (lo + (hi - lo) * t * t) / RATE)
        y += a * (rng.uniform(-1, 1) - y)
        z += 0.02 * (y - z)
        out.append((y - z) * t ** 2.2)
    return out


def room(dry, wet, size=1.0, fb=0.78):
    """small room (4 combs + 2 all-pass filters)"""
    n, acc = len(dry), [0.0] * len(dry)
    for ms in (29.7, 37.1, 41.1, 43.7):
        d = int(ms * size * RATE / 1000)
        buf, p, lp = [0.0] * d, 0, 0.0
        for i in range(n):
            y = buf[p]
            lp += 0.45 * (y - lp)
            buf[p] = dry[i] + lp * fb
            p = (p + 1) % d
            acc[i] += y * 0.25
    for ms in (5.0, 1.7):
        d = int(ms * RATE / 1000)
        buf, p = [0.0] * d, 0
        for i in range(n):
            b = buf[p]
            y = b - 0.6 * acc[i]
            buf[p] = acc[i] + 0.6 * y
            p = (p + 1) % d
            acc[i] = y
    return [a + b * wet for a, b in zip(dry, acc)]


def finish(x, peak, fade=0.15):
    m = max(abs(v) for v in x) or 1.0
    x = [math.tanh(v / m * 1.25) for v in x]   # takes the hard tops off
    m = max(abs(v) for v in x)
    nf = min(len(x), int(fade * RATE))
    for i in range(nf):
        x[-1 - i] *= i / nf
    return [v / m * peak for v in x]


def click(rng, f, vol=1.0):
    """metal on metal, very short"""
    out = silence(.09)
    add(out, 0, noise(rng, .02, 1500, 9000, .003), 1.6 * vol)
    add(out, 0, partials([(f, .5, .012), (f * 1.52, .35, .010), (f * 2.37, .28, .007), (f * 3.86, .16, .005)], .09, .0004), vol)
    return out


def unlock():
    rng, out = random.Random(11), silence(.46)
    add(out, .000, click(rng, 1850), .55)                       # key in
    add(out, .065, click(rng, 2300), .45)
    add(out, .120, noise(rng, .09, 700, 4200, .05, .03), .55)   # key turns
    add(out, .215, click(rng, 1150), 1.0)                       # bolt
    add(out, .218, boom(210, 95, .20), .85)
    add(out, .222, noise(rng, .12, 250, 2200, .03), .8)
    return finish(room(out, .22, .6, .55), .72, .08)


def tick():
    rng, out = random.Random(5), silence(.12)
    add(out, 0, noise(rng, .012, 1800, 8000, .0022), 1.1)
    add(out, 0, partials([(1320, .7, .013), (2110, .35, .008), (3480, .16, .005)], .12, .0004), .8)
    add(out, 0, partials([(330, .5, .016)], .12, .001), .5)
    return finish(out, .55, .03)


# one scale for all grades (D major, open chords), so they belong together; a better grade = more notes, higher, longer, wider
D4, FS4, A4, B4, D5, E5, FS5, A5, B5, D6, E6, FS6, A6 = (293.66, 369.99, 440.0, 493.88, 587.33, 659.26, 739.99, 880.0, 987.77,
                                                        1174.66, 1318.51, 1479.98, 1760.0)


def win(grade):
    rng = random.Random(100 + grade)
    notes, gap, ring, sec, wet = [
        ([A4, D5], .085, .7, 1.1, .18),
        ([A4, D5, FS5], .080, .8, 1.3, .22),
        ([D5, FS5, A5], .080, 1.1, 1.9, .30),
        ([D5, FS5, A5, D6], .078, 1.4, 2.4, .36),
        ([D5, A5, D6, FS6, A6], .074, 1.7, 3.0, .42),
        ([D5, FS5, A5, D6, E6, FS6, A6], .070, 2.2, 4.2, .50),
    ][grade]
    out, hit = silence(sec), [0, 0, .05, .10, .22, .38][grade]
    if hit:
        add(out, 0, rise(rng, hit, 500, 3000 + 900 * grade), .18 + .05 * grade)
    add(out, hit, click(rng, 1500), .22)
    if grade >= 2:
        add(out, hit, boom(150, 52 + 4 * (5 - grade), .5 + .12 * grade), .45 + .13 * (grade - 2))
        add(out, hit, pad([D4, A4] + ([FS4] if grade >= 3 else []) + ([D5] if grade >= 4 else []), sec - hit, .06), .20 + .05 * (grade - 2))
    for i, f in enumerate(notes):
        add(out, hit + i * gap, bell(f, ring, .7 + .08 * grade), .42 * (1 - .05 * i))
    if grade >= 4:   # sparkle behind the last note
        t = hit + len(notes) * gap
        for i in range(7 if grade == 4 else 16):
            add(out, t + i * .075 + rng.uniform(0, .03), bell(rng.choice([D6, E6, FS6, A6]) * rng.choice([1, 2]), .5, .5), .10 * (1 - i / 20))
    if grade == 5:   # second chord, the big one
        t = hit + .72
        add(out, t, boom(120, 48, 1.1), .62)
        for f in (D5, A5, D6, FS6):
            add(out, t, bell(f, 2.4, 1.0), .34)
    return finish(room(out, wet, 1 + .12 * grade, .76 + .015 * grade), [.62, .64, .68, .70, .74, .80][grade], .35)


def care():
    rng, out = random.Random(77), silence(1.9)
    add(out, 0, noise(rng, .28, 300, 2600, .10, .08), .5)        # the cloth of the parachute
    add(out, .16, boom(170, 70, .4), .6)                         # the box lands
    add(out, .16, noise(rng, .1, 200, 1800, .03), .6)
    for i, f in enumerate((A4, D5, A5, FS5)):
        add(out, .32 + i * .09, bell(f, 1.1, .8), .42)
    return finish(room(out, .30, 1.1, .78), .68, .3)


def save(folder, name, x):
    path = os.path.join(folder, name + ".wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        a = array.array("h", (int(max(-1.0, min(1.0, v)) * 32767) for v in x))
        if sys.byteorder == "big":
            a.byteswap()
        w.writeframes(a.tobytes())
    n = RATE // 20
    loud = max(math.sqrt(sum(v * v for v in x[i:i + n]) / n) for i in range(0, max(1, len(x) - n), n))
    print(f"{name:12} {len(x) / RATE:5.2f} s  peak {max(map(abs, x)):.2f}  loudest 50 ms {loud:.3f}  {os.path.getsize(path) // 1024} KB")


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    os.makedirs(sys.argv[1], exist_ok=True)
    save(sys.argv[1], "own_unlock", unlock())
    save(sys.argv[1], "own_tick", tick())
    for g in range(6):
        save(sys.argv[1], f"own_win_{g}", win(g))
    save(sys.argv[1], "own_care", care())


if __name__ == "__main__":
    main()
