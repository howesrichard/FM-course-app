"""A stand-in for scipy.optimize.brentq, used only inside the objects app.

instrument_classes.py finds a bond's yield from its price with
scipy.optimize.brentq. SciPy is a large download in a browser, so the app
supplies this small root finder under the same name instead. It is the same
method (Brent's), written in plain Python. In the Codespace the notebooks use
the real SciPy.
"""


def brentq(f, a, b, args=(), xtol=2e-12, rtol=8.881784197001252e-16, maxiter=100):
    """Return x between a and b with f(x) = 0. f(a) and f(b) must have opposite signs."""
    fa = f(a, *args)
    fb = f(b, *args)
    if fa == 0:
        return a
    if fb == 0:
        return b
    if (fa > 0) == (fb > 0):
        raise ValueError("f(a) and f(b) must have different signs")
    c, fc = a, fa
    d = e = b - a
    for _ in range(maxiter):
        if (fb > 0) == (fc > 0):
            c, fc = a, fa
            d = e = b - a
        if abs(fc) < abs(fb):
            a, b, c = b, c, b
            fa, fb, fc = fb, fc, fb
        tolerance = 2 * rtol * abs(b) + xtol / 2
        middle = (c - b) / 2
        if abs(middle) <= tolerance or fb == 0:
            return b
        if abs(e) >= tolerance and abs(fa) > abs(fb):
            s = fb / fa
            if a == c:
                # Secant step
                p = 2 * middle * s
                q = 1 - s
            else:
                # Inverse quadratic interpolation
                q = fa / fc
                r = fb / fc
                p = s * (2 * middle * q * (q - r) - (b - a) * (r - 1))
                q = (q - 1) * (r - 1) * (s - 1)
            if p > 0:
                q = -q
            p = abs(p)
            if 2 * p < min(3 * middle * q - abs(tolerance * q), abs(e * q)):
                e = d
                d = p / q
            else:
                d = e = middle
        else:
            d = e = middle
        a, fa = b, fb
        if abs(d) > tolerance:
            b = b + d
        else:
            b = b + (tolerance if middle > 0 else -tolerance)
        fb = f(b, *args)
    raise RuntimeError(f"no root found after {maxiter} steps")
