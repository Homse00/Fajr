# Syntetiserar FAJR:s egna larmljud (originalverk, fria att använda). 22,05 kHz mono 16-bit WAV.
import numpy as np, wave, sys, os
SR = 22050
out = sys.argv[1]

def env(n, a=0.01, r=0.2):
    t = np.arange(n) / SR
    e = np.minimum(1, t / a) * np.exp(-t / r)
    return e

def tone(freq, dur, partials=((1, 1.0),), a=0.01, r=0.3, shape='sine'):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for mult, amp in partials:
        ph = 2 * np.pi * freq * mult * t
        s += amp * (np.sin(ph) if shape == 'sine' else np.tanh(3 * np.sin(ph)))
    return s * env(n, a, r)

def place(buf, sig, at):
    i = int(at * SR); j = min(len(buf), i + len(sig)); buf[i:j] += sig[: j - i]

def save(name, buf, fade=0.05):
    n = int(fade * SR); buf[:n] *= np.linspace(0, 1, n); buf[-n:] *= np.linspace(1, 0, n)
    buf = buf / (np.max(np.abs(buf)) + 1e-9) * 0.89
    data = (buf * 32767).astype('<i2')
    with wave.open(os.path.join(out, name), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())

L = 16.0
def blank(): return np.zeros(int(L * SR))

# Deep Wake: låga, varma pulser som växer i styrka.
b = blank()
for k in range(16):
    amp = 0.35 + 0.65 * k / 15
    place(b, amp * tone(110, 0.9, ((1, 1), (2, 0.5), (3, 0.25)), a=0.08, r=0.35), k * 1.0)
    place(b, amp * 0.6 * tone(165, 0.9, ((1, 1), (2, 0.3)), a=0.08, r=0.35), k * 1.0 + 0.5)
save('deep_wake.wav', b)

# Gentle Rise: mjuk stigande arpeggio (pentatonisk), som gradvis blir starkare.
b = blank(); notes = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99]
for k in range(32):
    f = notes[k % 6] * (1 if k < 16 else 2 ** 0)
    amp = 0.25 + 0.75 * k / 31
    place(b, amp * tone(f, 1.2, ((1, 1), (2, 0.2), (4, 0.05)), a=0.02, r=0.45), k * 0.5)
save('gentle_rise.wav', b)

# Strong Alarm: kraftfulla tvåtonspip.
b = blank()
for k in range(int(L / 0.5)):
    f = 988 if k % 2 == 0 else 784
    place(b, tone(f, 0.22, ((1, 1),), a=0.003, r=1.0, shape='square') * 0.9, k * 0.5)
save('strong_alarm.wav', b)

# Classic: klassisk väckarklocka, fyra korta pip och paus.
b = blank()
for g in range(int(L / 1.2)):
    for p in range(4):
        place(b, tone(2000, 0.07, ((1, 1),), a=0.002, r=1.0, shape='square') * 0.6, g * 1.2 + p * 0.13)
save('classic.wav', b)

# Fajr Bell: slagen klocka med oharmoniska deltoner som klingar ut.
b = blank(); bell = ((0.5, 0.6), (1, 1.0), (1.19, 0.5), (1.56, 0.35), (2.0, 0.3), (2.74, 0.2), (3.76, 0.12))
for k in range(int(L / 4.0)):
    place(b, tone(392, 4.0, bell, a=0.003, r=1.4), k * 4.0)
    place(b, 0.5 * tone(392 * 1.5, 3.0, bell, a=0.003, r=1.0), k * 4.0 + 1.6)
save('fajr_bell.wav', b)

# --- Fler ljud (lades till med datorappen) ---

# Soft Chimes: vindspel i pentatonisk skala som klingar ut länge.
b = blank(); chime = ((1, 1.0), (2.76, 0.35), (5.4, 0.12))
scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]
order = [0, 2, 4, 1, 3, 5, 2, 4, 0, 3, 5, 1, 4, 2, 5, 3]
for k in range(32):
    amp = 0.35 + 0.65 * k / 31
    place(b, amp * tone(scale[order[k % 16]], 2.5, chime, a=0.002, r=0.9), k * 0.5)
save('soft_chimes.wav', b)

# Sunrise Swell: en mjuk ton som glider uppåt och blir starkare, fyra gånger.
b = blank()
for k in range(4):
    n = int(3.6 * SR); t = np.arange(n) / SR
    f = 220 * 2 ** (t / 3.6)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * (t / 3.6) ** 1.5
    s *= np.minimum(1, (3.6 - t) / 0.15)
    place(b, (0.5 + 0.5 * k / 3) * s, k * 4.0)
save('sunrise_swell.wav', b)

# Digital: snabba trippelpip som en digital klocka.
b = blank()
for g in range(int(L / 1.0)):
    for p in range(3):
        place(b, tone(1568, 0.08, ((1, 1), (3, 0.2)), a=0.002, r=1.0) * 0.8, g * 1.0 + p * 0.12)
save('digital.wav', b)

# Morning Harp: plockade strängar i ett lugnt brutet ackord.
b = blank(); harp = ((1, 1.0), (2, 0.45), (3, 0.2), (4, 0.1))
chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 659.25, 523.25]
for k in range(32):
    amp = 0.3 + 0.7 * k / 31
    place(b, amp * tone(chord[k % 8], 1.8, harp, a=0.004, r=0.6), k * 0.5)
save('morning_harp.wav', b)

# Marimba: varma trätoner i en stigande slinga.
b = blank(); wood = ((1, 1.0), (4, 0.25), (10, 0.06))
melody = [392.0, 440.0, 523.25, 440.0, 587.33, 523.25, 659.25, 587.33]
for k in range(48):
    amp = 0.35 + 0.65 * k / 47
    place(b, amp * tone(melody[k % 8], 0.6, wood, a=0.003, r=0.18), k * (L / 48))
save('marimba.wav', b)
