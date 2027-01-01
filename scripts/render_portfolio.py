#!/usr/bin/env python3
"""Deterministic particle simulation for assets/portfolio.gif and assets/portfolio.svg.

Requires numpy and ffmpeg only (both available in GitHub Actions).
Phases: emergence (0-1.2s), bat emblem formation (1.2-2.8s), stabilization (2.8-3.5s),
PORTFOLIO reveal (3.5-4.5s), restrained blink (4.5-7.5s), vortex dissolution (7.5-9s).
"""
import math
import os
import shutil
import subprocess
import sys

INSTALL_HINT = (
    'Install the FFmpeg executable (not the ffmpeg-python wrapper):\n'
    '  Ubuntu/Debian: sudo apt-get update && sudo apt-get install -y ffmpeg\n'
    '  Arch Linux:    sudo pacman -S ffmpeg\n'
    '  macOS:         brew install ffmpeg\n'
    '  Windows:       winget install Gyan.FFmpeg\n'
    'Or set FFMPEG_PATH to the absolute path of a valid ffmpeg executable.'
)


def resolve_ffmpeg():
    """Resolve an absolute, executable FFmpeg path from FFMPEG_PATH or PATH."""
    custom = os.environ.get('FFMPEG_PATH', '').strip()
    if custom:
        candidate = os.path.abspath(custom)
        if not (os.path.isfile(candidate) and os.access(candidate, os.X_OK)):
            raise SystemExit(f'FFMPEG_PATH="{custom}" is not an executable FFmpeg file.\n{INSTALL_HINT}')
        return candidate
    found = shutil.which('ffmpeg')
    if not found:
        raise SystemExit(f'FFmpeg executable not found on PATH.\n{INSTALL_HINT}')
    return os.path.abspath(found)


def ffmpeg_error(action, stderr):
    detail = (stderr.decode('utf8', 'replace') if isinstance(stderr, bytes) else str(stderr or '')).strip()[-1200:]
    raise SystemExit(f'FFmpeg {action} failed.\n{detail or "No stderr reported."}\n{INSTALL_HINT}')
import numpy as np

W, H = 1000, 240
FPS, DURATION = 24, 9.0
FRAMES = int(FPS * DURATION)
SEED = 20270101
BG = np.array([9.0, 7.0, 10.0], dtype=np.float32)
RED = np.array([255.0, 55.0, 61.0], dtype=np.float32)
SCARLET = np.array([204.0, 16.0, 34.0], dtype=np.float32)
DEEP = np.array([122.0, 10.0, 24.0], dtype=np.float32)
WHITE = np.array([255.0, 241.0, 242.0], dtype=np.float32)
PALETTE = np.stack([RED, SCARLET, DEEP, WHITE])

# Right half of an original angular bat silhouette; mirrored for exact symmetry.
BAT_HALF = [
    (0, -34), (11, -62), (22, -36), (48, -24),
    (96, -56), (178, -76), (286, -68),
    (250, -18), (232, -30), (206, 4), (186, -10),
    (156, 26), (134, 8), (104, 42), (80, 22),
    (56, 52), (36, 30), (18, 56), (0, 40)
]
BAT_POLY = BAT_HALF + [(-x, y) for x, y in reversed(BAT_HALF[1:-1])]
CX, CY, SX, SY = 500.0, 96.0, 1.0, 1.0
RIBS = [((30, -20), (286, -68)), ((30, -20), (206, 4)),
        ((30, -20), (156, 26)), ((30, -20), (104, 42))]

LETTERS = {
    'P': [[(0, 1), (0, 0), (.72, 0), (.72, .48), (0, .48)]],
    'O': [[(.15, 0), (.85, 0), (1, .18), (1, .82), (.85, 1), (.15, 1), (0, .82), (0, .18), (.15, 0)]],
    'R': [[(0, 1), (0, 0), (.72, 0), (.72, .48), (0, .48)], [(.38, .48), (1, 1)]],
    'T': [[(0, 0), (1, 0)], [(.5, 0), (.5, 1)]],
    'F': [[(0, 1), (0, 0), (1, 0)], [(0, .48), (.72, .48)]],
    'L': [[(0, 0), (0, 1), (.92, 1)]],
    'I': [[(.14, 0), (.86, 0)], [(.5, 0), (.5, 1)], [(.14, 1), (.86, 1)]]
}


def point_in_poly(x, y, poly):
    inside = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi:
            inside = not inside
        j = i
    return inside


def distances_to_segments(x, y, segments):
    best = 1e9
    for (x1, y1), (x2, y2) in segments:
        dx, dy = x2 - x1, y2 - y1
        t = max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy + 1e-12)))
        d = math.hypot(x - (x1 + t * dx), y - (y1 + t * dy))
        if d < best:
            best = d
    return best


def build_targets(rng):
    segs = [(BAT_POLY[i], BAT_POLY[(i + 1) % len(BAT_POLY)]) for i in range(len(BAT_POLY))]
    rib_segs = [((a[0], a[1]), (b[0], b[1])) for a, b in RIBS] + [
        ((-a[0], a[1]), (-b[0], b[1])) for a, b in RIBS]
    bat = []
    # Edge particles for a crisp point-cloud silhouette.
    lengths = [math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in segs]
    total = sum(lengths)
    edge_n = 1250
    for i in range(edge_n):
        r = rng.uniform() * total
        acc = 0.0
        for (a, b), L in zip(segs, lengths):
            if acc + L >= r:
                t = (r - acc) / L
                x = a[0] + (b[0] - a[0]) * t + rng.normal(0, 1.1)
                y = a[1] + (b[1] - a[1]) * t + rng.normal(0, 1.1)
                bat.append((CX + x * SX, CY + y * SY, 2))
                break
            acc += L
    # Interior particles via rejection sampling.
    need = 2150
    got = 0
    while got < need:
        x = rng.uniform(-290, 290)
        y = rng.uniform(-80, 60)
        if point_in_poly(x, y, BAT_POLY):
            bat.append((CX + x * SX, CY + y * SY, 1))
            got += 1
    # Bright membrane-rib particles.
    for _ in range(260):
        (a, b) = rib_segs[rng.integers(0, len(rib_segs))]
        t = rng.uniform()
        x = a[0] + (b[0] - a[0]) * t + rng.normal(0, 1.0)
        y = a[1] + (b[1] - a[1]) * t + rng.normal(0, 1.0)
        bat.append((CX + x * SX, CY + y * SY, 3))
    bat = np.array(bat, dtype=np.float32)

    # PORTFOLIO particle typography from angular vector strokes.
    word = 'PORTFOLIO'
    gw, gh, gap = 42.0, 34.0, 24.0
    width = len(word) * gw + (len(word) - 1) * gap
    x0 = (W - width) / 2
    y0 = 178.0
    txt = []
    for idx, ch in enumerate(word):
        bx = x0 + idx * (gw + gap)
        strokes = LETTERS[ch]
        lens = [sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(s, s[1:])) for s in strokes]
        tot = sum(lens)
        for n in range(105):
            r = rng.uniform() * tot
            acc = 0.0
            for s, L in zip(strokes, lens):
                if acc + L >= r:
                    t = r - acc  # distance along the selected stroke
                    acc2 = 0.0
                    for a, b in zip(s, s[1:]):
                        seg = math.hypot(b[0] - a[0], b[1] - a[1])
                        if acc2 + seg >= t:
                            f = (t - acc2) / (seg + 1e-9)
                            px = bx + (a[0] + (b[0] - a[0]) * f) * gw + rng.normal(0, 1.35)
                            py = y0 + (a[1] + (b[1] - a[1]) * f) * gh + rng.normal(0, 1.35)
                            txt.append((px, py, idx))
                            break
                        acc2 += seg
                    break
                acc += L
    return bat, np.array(txt, dtype=np.float32)


def smooth(v):
    v = np.clip(v, 0.0, 1.0)
    return v * v * (3.0 - 2.0 * v)


def make_particles():
    rng = np.random.default_rng(SEED)
    bat, txt = build_targets(rng)
    N = len(bat) + len(txt)
    tx = np.concatenate([bat[:, 0], txt[:, 0]]).astype(np.float32)
    ty = np.concatenate([bat[:, 1], txt[:, 1]]).astype(np.float32)
    kind = np.concatenate([np.zeros(len(bat), np.int32), np.ones(len(txt), np.int32)])
    role = np.concatenate([bat[:, 2], txt[:, 2]]).astype(np.int32)
    angle = rng.uniform(0, 2 * math.pi, N).astype(np.float32)
    radius = rng.uniform(220, 620, N).astype(np.float32)
    sx = CX + np.cos(angle) * radius
    sy = CY + np.sin(angle) * radius * 0.75
    # Text particles emerge from flowing ribbons beneath the panel.
    sx[kind == 1] = rng.uniform(-120, W + 120, int((kind == 1).sum()))
    sy[kind == 1] = rng.uniform(235, 330, int((kind == 1).sum()))
    z = rng.uniform(0.0, 1.0, N).astype(np.float32)
    twinkle = rng.uniform(0, 2 * math.pi, N).astype(np.float32)
    jitter = rng.uniform(0, 2 * math.pi, N).astype(np.float32)
    # Center-outward arrival for wings; left-to-right reveal for text.
    center_dist = np.abs(tx - CX) / 290.0
    bat_delay = rng.uniform(0, 0.14, N) + 0.18 * center_dist
    text_delay = 0.06 * role + rng.uniform(0, 0.12, N)
    delay = np.where(kind == 0, bat_delay, text_delay).astype(np.float32)
    # Color index: 0 crimson, 1 scarlet, 2 deep red, 3 bright white.
    ci = rng.choice(4, size=N, p=[.58, .24, .13, .05]).astype(np.int32)
    ci[role == 3] = 0
    edge_mask = (role == 2) & (kind == 0)
    ci[edge_mask] = np.where(rng.random(int(edge_mask.sum())) < .12, 3, 1)
    return dict(tx=tx, ty=ty, sx=sx, sy=sy, kind=kind, z=z, twinkle=twinkle,
                jitter=jitter, delay=delay, ci=ci, center_dist=center_dist, role=role, angle=angle)


def particle_positions(P, t, kind_mask):
    """Curved 3D-like trajectories with swirl; seamless endpoints at t=0 and t=9."""
    m = P['kind'] == kind_mask
    tx, ty = P['tx'][m], P['ty'][m]
    sx, sy = P['sx'][m], P['sy'][m]
    z, tw = P['z'][m], P['twinkle'][m]
    delay = P["delay"][m]
    center_dist = P["center_dist"][m]
    role = P["role"][m]
    jitter = P['jitter'][m]
    tw = tw.astype(np.float32)
    dx, dy = tx - CX, ty - 118.0
    dist = np.hypot(dx, dy) + 1e-3
    nx, ny = -dy / dist, dx / dist
    ang = P['angle'][m]
    swirl = (70 + 150 * z) * np.sin(ang * 5 + z * 4.5)

    if kind_mask == 0:  # Bat emblem
        if t < 1.2:
            u = smooth(t / 1.2 - delay * 0.45)
            # Curved inflow: spiral perpendicular to the line from start to target.
            mx = sx + (tx - sx) * u
            my = sy + (ty - sy) * u
            arc = np.sin(math.pi * u) * (0.55 + 0.45 * (1 - u))
            return mx + nx * swirl * arc, my + ny * swirl * arc, (0.45 + 0.55 * u) * (0.6 + 0.4 * z)
        if t < 2.8:
            settle = smooth((t - 1.2 - center_dist * 0.72 - delay * 0.5) / 0.62)
            arc = np.sin(math.pi * settle) * 26.0 * (0.4 + z)
            return tx + nx * arc, ty + ny * arc, 0.8 + 0.2 * settle
        if t < 7.5:
            breathe = np.sin(t * 1.6 + tw) * 0.55 + np.sin(t * 0.8 + jitter) * 0.35
            drift = np.maximum(0, 1.0 - (t - 2.8) / 4.7) * np.sin(t * 2.1 + jitter) * 2.2
            return tx + nx * (breathe + drift), ty + ny * (breathe + drift), np.ones_like(tx)
        u = smooth((t - 7.5 - delay * 0.4) / 1.35)
        arc = np.sin(math.pi * u) * (70 + 110 * z)
        return (tx + (sx - tx) * u + nx * arc,
                ty + (sy - ty) * u + ny * arc, 1.0 - u)
    else:  # PORTFOLIO typography
        if t < 3.5:
            return sx, sy, np.zeros_like(tx)
        if t < 4.5:
            u = smooth((t - 3.5 - delay * 0.42) / 0.72)
            bend = np.sin(math.pi * u) * (45 + 55 * z)
            return (sx + (tx - sx) * u + np.sin(tw + u * 5) * bend * 0.25,
                    sy + (ty - sy) * u - bend * 0.55, u)
        if t < 7.5:
            wobble = np.sin(t * 1.3 + tw) * 0.35
            return tx, ty + wobble, np.ones_like(tx)
        u = smooth((t - 7.5 - delay * 0.35) / 1.3)
        arc = np.sin(math.pi * u) * (55 + 95 * z)
        return (tx + (sx - tx) * u + np.sin(tw + u * 4) * arc * 0.3,
                ty + (sy - ty) * u + arc * 0.5, 1.0 - u)


def render_frame(P, t, bg):
    canvas = np.empty((H, W, 3), dtype=np.float32)
    canvas[:] = bg
    xb, yb, ab = particle_positions(P, t, 0)
    xt, yt, at = particle_positions(P, t, 1)

    # Smooth restrained blink for PORTFOLIO (4.5-7.5s), never below 0.45 intensity.
    blink = 1.0
    if 4.5 <= t < 7.5:
        pulse = 0.5 + 0.5 * math.cos(2 * math.pi * (t - 4.5) / 1.5)
        blink = 0.45 + 0.55 * (pulse ** 1.4)
    # Seamless dark fade at loop boundary.
    edge = smooth(t / 0.25) * smooth((DURATION - t) / 0.28)

    xs = np.concatenate([xb, xt])
    ys = np.concatenate([yb, yt])
    amp = np.concatenate([ab, at * blink]) * edge
    ci = P['ci']
    z = P['z']
    tw = P['twinkle']

    bright = np.clip((0.55 + 0.45 * z) * (0.82 + 0.18 * np.sin(t * 2.0 + tw)), 0.2, 1.25) * amp
    colors = PALETTE[ci]
    # Additive splat: center + 4 neighbors + soft bloom halo for larger particles.
    ix = np.rint(xs).astype(np.int32)
    iy = np.rint(ys).astype(np.int32)
    valid = (ix >= 3) & (ix < W - 3) & (iy >= 3) & (iy < H - 3) & (bright > 0.01)
    ix, iy, b, c = ix[valid], iy[valid], bright[valid], colors[valid]
    contrib = c * b[:, None]
    for ox, oy, w in [(0, 0, 1.0), (1, 0, .34), (-1, 0, .34), (0, 1, .34), (0, -1, .34)]:
        np.add.at(canvas, (iy + oy, ix + ox), contrib * w)
    halo = z[valid] > .72
    for ox, oy, w in [(2, 0, .14), (-2, 0, .14), (0, 2, .14), (0, -2, .14),
                      (1, 1, .12), (-1, 1, .12), (1, -1, .12), (-1, -1, .12)]:
        np.add.at(canvas, (iy[halo] + oy, ix[halo] + ox), contrib[halo] * w)

    # Static film grain lives in the background; no per-frame noise so GIF stays compact.
    out = np.clip(canvas, 0, 255).astype(np.uint8)
    return out


def background():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - CX) / 420.0) ** 2 + ((yy - 100) / 150.0) ** 2)
    glow = np.exp(-r * r * 1.6) * 11.0
    bg = np.empty((H, W, 3), dtype=np.float32)
    bg[:] = BG
    bg[:, :, 0] += glow
    bg[:, :, 1] += glow * 0.12
    bg[:, :, 2] += glow * 0.18
    rng = np.random.default_rng(SEED + 97)
    grain = rng.uniform(-3.0, 3.0, (H, W, 1)).astype(np.float32)
    return np.clip(bg + grain, 0, 255)


def still_svg(P):
    """Static reduced-motion fallback: exact final particle point cloud."""
    xb, yb, ab = particle_positions(P, 3.2, 0)
    xt, yt, at = particle_positions(P, 5.0, 1)
    xs = np.concatenate([xb, xt])
    ys = np.concatenate([yb, yt])
    amp = np.concatenate([ab, at])
    ci = P['ci']
    z = P['z']
    cols = ['#ff373d', '#cc1022', '#7a0a18', '#fff1f2']
    parts = []
    for x, y, a, c, zz in zip(xs, ys, amp, ci, z):
        if a < .05:
            continue
        r = (.65 + zz * .95) * (.65 + .35 * a)
        parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.2f}" fill="{cols[c]}" opacity="{min(1,.55+.45*a):.2f}"/>')
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 240" width="1000" height="240" '
            'role="img"><title>PORTFOLIO — animated crimson particle bat emblem</title>'
            '<rect width="1000" height="240" fill="#09070a"/>'
            '<radialGradient id="pg"><stop stop-color="#53010b"/><stop offset="1" stop-color="#09070a" stop-opacity="0"/></radialGradient>'
            '<ellipse cx="500" cy="100" rx="420" ry="150" fill="url(#pg)" opacity=".3"/>'
            '<style>@media(prefers-reduced-motion:reduce){*{animation:none}}</style>'
            + ''.join(parts) + '</svg>')


def main():
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
    assets = os.path.join(root, 'assets')
    os.makedirs(assets, exist_ok=True)
    ffmpeg = resolve_ffmpeg()
    P = make_particles()
    bg = background()

    # Optional frame inspection mode: python3 render_portfolio.py --samples DIR
    if len(sys.argv) > 2 and sys.argv[1] == '--samples':
        os.makedirs(sys.argv[2], exist_ok=True)
        for t in [0.6, 1.8, 3.1, 4.2, 5.2, 6.2, 8.1]:
            frame = render_frame(P, t, bg)
            r = subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                                '-s', f'{W}x{H}', '-i', 'pipe:0', '-frames:v', '1',
                                os.path.join(sys.argv[2], f'f{t:.1f}.png')],
                               input=frame.tobytes(), stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            if r.returncode != 0:
                ffmpeg_error('sample frame rendering', r.stderr)
        print('Samples written to', sys.argv[2])
        return

    cmd = [ffmpeg, '-y', '-loglevel', 'error',
           '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', 'pipe:0',
           '-filter_complex', '[0:v]split[a][b];[a]palettegen=max_colors=24:stats_mode=diff[p];[b][p]paletteuse=dither=none',
           '-loop', '0', os.path.join(assets, 'portfolio.gif')]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    try:
        for i in range(FRAMES):
            proc.stdin.write(render_frame(P, i / FPS, bg).tobytes())
        proc.stdin.close()
        proc.stdin = None  # prevent communicate() from flushing an already closed pipe
    except (BrokenPipeError, OSError) as err:
        try:
            proc.stdin.close()
        except OSError:
            pass
        proc.stdin = None
        _, stderr = proc.communicate()
        ffmpeg_error(f'GIF encoding ({err})', stderr)
    _, stderr = proc.communicate()
    if proc.returncode != 0:
        ffmpeg_error('GIF encoding', stderr)
    with open(os.path.join(assets, 'portfolio.svg'), 'w') as f:
        f.write(still_svg(P))
    print(f'Rendered portfolio.gif ({FRAMES} frames, {FPS} fps) and portfolio.svg still fallback')


if __name__ == '__main__':
    main()
