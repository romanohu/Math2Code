"""Run the published scripts. Pass --scratch to use only the standard library."""
import json
import math
import random
import subprocess
import sys

scratch_only = "--scratch" in sys.argv
if not scratch_only:
    import torch


def run(example, mode, filename):
    sample = "scratchSample" if mode == "scratch" else "sample"
    lines = example[mode] + [{"code": ""}] + example[sample]
    program = "\n".join(line["code"] for line in lines)
    outputs = []
    if mode == "torch":
        torch.manual_seed(0)
    else:
        random.seed(0)
    exec(compile(program, f"{filename} ({mode})", "exec"), {"print": outputs.append})
    if not outputs:
        raise ValueError(f"{filename} — sample に print が必要")
    return plain(outputs)


def plain(value):
    if isinstance(value, (list, tuple)):
        return [plain(x) for x in value]
    return value.tolist() if hasattr(value, "tolist") else value


# Python and PyTorch use different random streams even with the same seed.
def check_random(filename, outputs):
    first = outputs[0]
    if filename == "nn/dropout.yaml":
        assert len(first) == 8 and all(x in (0, 2 * i) for i, x in enumerate(first, 1)), filename
    elif filename == "nn/stochastic-depth.yaml":
        assert len(first) == 4 and len(outputs) == 2, filename
        for i, row in enumerate(first):
            assert row in ([1, 1], [4 * i + 3, 4 * i + 5]), filename
            assert outputs[1][i] == [2 * i + 2, 2 * i + 3], filename
    elif filename in ("nn/kaiming.yaml", "nn/xavier.yaml"):
        assert len(first) == 2 and all(len(row) == 4 for row in first), filename
        values = [x for row in first for x in row]
        assert all(map(math.isfinite, values)) and len(set(values)) > 1, filename
        if filename == "nn/xavier.yaml":
            assert all(-1 <= x <= 1 for x in values), filename
    elif filename == "bandit/thompson-sampling.yaml":
        assert first in (0, 1, 2), filename
    elif filename == "generative/reparameterization.yaml":
        assert len(first) == 2 and all(map(math.isfinite, first)), filename
    else:
        return False
    return True


examples = json.loads(subprocess.check_output(["node", "scripts/check.mjs", "--examples"]))
for filename, example in examples.items():
    actual = run(example, "scratch", filename)
    randomized = check_random(filename, actual)
    if not scratch_only:
        expected = run(example, "torch", filename)
        if randomized:
            check_random(filename, expected)
        else:
            torch.testing.assert_close(
                actual, expected, rtol=1e-6, atol=1e-6,
                msg=lambda message: f"{filename}\n{message}",
            )
    print(f"✓ {filename}")

