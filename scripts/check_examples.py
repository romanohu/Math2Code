"""Run the published example pairs locally with PyTorch."""
import json
import subprocess

import torch


def run(example, mode, filename):
    lines = example[mode] + example["sample"]
    program = "\n".join(line["code"] for line in lines)
    outputs = []
    torch.manual_seed(0)
    exec(compile(program, f"{filename} ({mode})", "exec"), {"print": outputs.append})
    if not outputs:
        raise ValueError(f"{filename} — sample に print が必要です")
    return outputs


examples = json.loads(subprocess.check_output(["node", "scripts/check.mjs", "--examples"]))
for filename, example in examples.items():
    torch.testing.assert_close(
        run(example, "torch", filename),
        run(example, "scratch", filename),
        msg=lambda message: f"{filename}\n{message}",
    )
    print(f"✓ {filename}")

