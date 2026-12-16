def clamp(x, low, high):
    return min(max(x, low), high)


def minimum(x, y):
    return x if x < y else y


def maximum(x, y):
    return x if x > y else y


def clamp_min(x, low):
    return max(x, low)


def clamp_max(x, high):
    return min(x, high)


def argmax(x):
    return max(range(len(x)), key=lambda i: x[i])


def argmin(x):
    return min(range(len(x)), key=lambda i: x[i])


def argsort(x, descending=False):
    return sorted(range(len(x)), key=lambda i: x[i], reverse=descending)


def sort(x, descending=False):
    indices = argsort(x, descending)
    return gather(x, indices), indices


def topk(x, k):
    indices = argsort(x, descending=True)[:k]
    return [x[i] for i in indices], indices


def full(shape, value):
    if not shape:
        return value
    return [full(shape[1:], value) for _ in range(shape[0])]


def zeros(*shape):
    return full(shape, 0.0)


def ones(*shape):
    return full(shape, 1.0)


def full_like(x, value):
    if isinstance(x, list):
        return [full_like(v, value) for v in x]
    return value


def zeros_like(x):
    return full_like(x, 0.0)


def ones_like(x):
    return full_like(x, 1.0)


def arange(start, end=None, step=1):
    from math import ceil
    if end is None:
        start, end = 0, start
    return [start + i * step for i in range(ceil((end - start) / step))]


def linspace(start, end, steps):
    if steps == 1:
        return [start]
    return [start + (end - start) * i / (steps - 1) for i in range(steps)]


def reshape(x, *shape):
    it = iter(x)

    def build(dims):
        if not dims:
            return next(it)
        return [build(dims[1:]) for _ in range(dims[0])]

    return build(shape)


def eye(n, m=None):
    if m is None:
        m = n
    return [[float(i == j) for j in range(m)] for i in range(n)]


def diag(x):
    return [[v if i == j else 0.0 for j in range(len(x))]
            for i, v in enumerate(x)]


def mv(a, x):
    return [dot(row, x) for row in a]


def add(x, y):
    if isinstance(x, list):
        if isinstance(y, list):
            return [add(a, b) for a, b in zip(x, y)]
        return [add(a, y) for a in x]
    return x + y


def sub(x, y):
    if isinstance(x, list):
        if isinstance(y, list):
            return [sub(a, b) for a, b in zip(x, y)]
        return [sub(a, y) for a in x]
    return x - y


def mul(x, y):
    if isinstance(x, list):
        if isinstance(y, list):
            return [mul(a, b) for a, b in zip(x, y)]
        return [mul(a, y) for a in x]
    return x * y


def square(x):
    return mul(x, x)


def logaddexp(x, y):
    return logsumexp([x, y])


def solve(a, b):
    n = len(b)
    rows = [row + [v] for row, v in zip(a, b)]
    for i in range(n):
        pivot = max(range(i, n), key=lambda r: abs(rows[r][i]))
        rows[i], rows[pivot] = rows[pivot], rows[i]
        divisor = rows[i][i]
        if divisor == 0:
            raise ValueError("singular matrix")
        rows[i] = [v / divisor for v in rows[i]]
        for j in range(n):
            if i != j:
                rows[j] = sub(rows[j], mul(rows[i], rows[j][i]))
    return [row[-1] for row in rows]


def eigh(a):
    from math import atan2, cos, sin
    n = len(a)
    vectors = eye(n)
    pairs = [(i, j) for i in range(n) for j in range(i)]
    for _ in range(50 * len(pairs)):
        i, j = max(pairs, key=lambda pair: abs(a[pair[0]][pair[1]]))
        if abs(a[i][j]) < 1e-14:
            break
        angle = atan2(2 * a[i][j], a[i][i] - a[j][j]) / 2
        rotation = eye(n)
        rotation[i][i] = rotation[j][j] = cos(angle)
        rotation[i][j], rotation[j][i] = -sin(angle), sin(angle)
        a = matmul(transpose(rotation), matmul(a, rotation))
        vectors = matmul(vectors, rotation)
    order = sorted(range(n), key=lambda i: a[i][i])
    return [a[i][i] for i in order], [[r[i] for i in order] for r in vectors]


def eigvalsh(a):
    values, _ = eigh(a)
    return values


def svd(a):
    from math import sqrt
    eig, v = eigh(matmul(transpose(a), a))
    k = min(len(a), len(v))
    s = [sqrt(max(x, 0.0)) for x in eig[::-1][:k]]
    vh = transpose(v)[::-1][:k]
    columns = []
    for row, value in zip(vh, s):
        if value > 1e-12:
            u = [t / value for t in mv(a, row)]
        else:
            for u in eye(len(a)):
                for q in columns:
                    u = sub(u, mul(q, dot(q, u)))
                if vector_norm(u) > 1e-12:
                    u = normalize(u)
                    break
        columns.append(u)
    return transpose(columns), s, vh


def svdvals(a):
    from math import sqrt
    eig = eigvalsh(matmul(transpose(a), a))
    return [sqrt(max(x, 0.0)) for x in eig[::-1][:len(a)]]


def bernoulli(p):
    from random import random
    return float(random() < p)


def normal_(w, avg, std):
    from random import gauss
    for row in w:
        for j in range(len(row)):
            row[j] = gauss(avg, std)
    return w


def uniform_(w, low, high):
    from random import uniform
    for row in w:
        for j in range(len(row)):
            row[j] = uniform(low, high)
    return w


def flatten(x):
    if not isinstance(x, list):
        return [x]
    return [v for row in x for v in flatten(row)]


def one_hot(label, num_classes):
    return [int(i == label) for i in range(num_classes)]


def unique_consecutive(x, return_counts=False):
    values, counts = [], []
    for v in x:
        if not values or values[-1] != v:
            values.append(v)
            counts.append(0)
        counts[-1] += 1
    return (values, counts) if return_counts else values


def pad(x, padding, value=0):
    left, right = padding
    return [value] * left + x + [value] * right


def xlogy(x, y):
    from math import inf, log
    if x == 0:
        return 0.
    return x * (log(y) if y > 0 else -inf)


def entr(p):
    return -xlogy(p, p)


def logit(p):
    from math import log
    return log(p / (1 - p))


def sign(x):
    return (x > 0) - (x < 0)


def kl_div(log_q, p):
    from math import log
    return [v * (log(v) - lq) if v > 0 else 0. for v, lq in zip(p, log_q)]


def kl_divergence(log_p, log_q):
    from math import exp, inf
    return sum(exp(p) * (p - q) for p, q in zip(log_p, log_q) if p != -inf)


def log_probs(p):
    from math import log, inf
    if isinstance(p[0], list):
        return [log_probs(row) for row in p]
    return [log(v) if v > 0 else -inf for v in p]


def solve_triangular(lower, b):
    x = []
    for i, row in enumerate(lower):
        known = dot(row[:i], x)
        x.append((b[i] - known) / row[i])
    return x


def div(x, y):
    if isinstance(x, list):
        if isinstance(y, list):
            return [div(a, b) for a, b in zip(x, y)]
        return [div(v, y) for v in x]
    return x / y


def logsigmoid(x):
    return -logaddexp(0., -x)


def gather(row, indices):
    return [row[i] for i in indices]


def lerp(start, end, weight):
    return add(start, mul(sub(end, start), weight))


def addcmul(x, a, b, value=1.):
    return add(x, mul(mul(a, b), value))


def log_prob(log_p, action):
    return log_p[int(action)]


def cumprod(x):
    out = []
    product = 1.
    for v in x:
        product *= v
        out.append(product)
    return out


def addmm(x, a, b, beta=1., alpha=1.):
    return add(mul(x, beta), mul(matmul(a, b), alpha))


def bfloat16(x):
    from struct import pack, unpack
    if isinstance(x, list):
        return [bfloat16(v) for v in x]
    # 下位16ビットを最近接偶数丸めで落とす．
    bits, = unpack(">I", pack(">f", x))
    rounded = bits + 0x7fff + ((bits >> 16) & 1)
    return unpack(">f", pack(">I", rounded & 0xffff0000))[0]


def rsqrt(x):
    from math import sqrt
    return 1 / sqrt(x)


def neg(x):
    return mul(x, -1)


def randn_like(x):
    from random import gauss
    if isinstance(x, list):
        return [randn_like(v) for v in x]
    return gauss(0., 1.)


def addmv(x, a, v):
    return add(x, mv(a, v))


def chunk(x, chunks):
    size = (len(x) + chunks - 1) // chunks
    return [x[i:i + size] for i in range(0, len(x), size)]


def cholesky_solve(b, lower):
    y = solve_triangular(lower, b)
    x = zeros_like(y)
    upper = transpose(lower)
    for i in reversed(range(len(x))):
        known = dot(upper[i][i + 1:], x[i + 1:])
        x[i] = (y[i] - known) / upper[i][i]
    return x


def cholesky_inverse(lower):
    columns = [cholesky_solve(e, lower) for e in eye(len(lower))]
    return transpose(columns)


def addr(x, a, b):
    return add(x, outer(a, b))


def bincount(x, minlength=0):
    counts = [0] * max(minlength, max(x, default=-1) + 1)
    for index in x:
        counts[index] += 1
    return counts


def index_add(x, indices, values):
    out = x.copy()
    for i, v in zip(indices, values):
        out[i] = add(out[i], v)
    return out


def scatter(x, indices, values):
    out = x.copy()
    for i, v in zip(indices, values):
        out[i] = v
    return out


def unravel_index(index, shape):
    coords = []
    for size in reversed(shape):
        index, pos = divmod(index, size)
        coords.append(pos)
    return tuple(reversed(coords))


def std_mean(x, correction=0):
    return std(x, correction), mean(x)


def cat(parts):
    return [v for part in parts for v in part]


def where(condition, x, y):
    return [a if flag else b for flag, a, b in zip(condition, x, y)]


def masked_fill(x, mask, value):
    return where(mask, full_like(x, value), x)


def scatter_add_(out, indices, values):
    for i, v in zip(indices, values):
        out[i] += v
    return out


def cumsum(x):
    out = []
    total = 0
    for v in x:
        total += v
        out.append(total)
    return out
