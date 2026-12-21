"""Offline release check. Run from a trusted checkout, Python 3.10+."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
ATT = ROOT / "attachments"


def verify():
    seen = set()
    for line in (ROOT / "ARCHIVE.sha256").read_text(encoding="utf-8").splitlines():
        expected, name = line.split("  ", 1)
        path = (ROOT / name).resolve()
        if ROOT not in path.parents or path in seen:
            raise ValueError(name)
        seen.add(path)
        data = path.read_bytes()
        if ATT not in path.parents:
            data = data.replace(b"\r\n", b"\n")
        if hashlib.sha256(data).hexdigest() != expected:
            raise ValueError("Checksum mismatch: " + name)
    print("Files verified:", len(seen), flush=True)
    for name, count in [("KATALOG_210", 210), ("WLASCIWOSCI_100", 100)]:
        rows = json.loads((ROOT / (name + ".json")).read_text(encoding="utf-8"))
        if [int(row["id"]) for row in rows] != list(range(1, count + 1)):
            raise ValueError(name)
    links = 0
    for row in rows:
        if row["example_test"]:
            f, n = row["example_test"].split("#L")
            path = (ROOT / f).resolve()
            if path not in seen or int(n) < 1:
                raise ValueError(f)
            line = path.read_text(encoding="utf-8").splitlines()[int(n) - 1]
            if not line.strip().startswith("def test_"):
                raise ValueError(row)
            links += 1
    print("Test references:", links, flush=True)


def run(*args):
    subprocess.run([sys.executable, "-B", *args], cwd=ROOT, check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--restore", action="store_true", help="also recover large PDFs")
    parser.add_argument("--tests", action="store_true", help="also run reference tests")
    args = parser.parse_args()
    verify()
    run("attachments/V69/restore_inventory.py", "--check")
    if args.restore:
        run("attachments/restore.py")
        run("attachments/V69/restore_inventory.py")
    if args.tests:
        run("-m", "unittest", "discover", "-s", "attachments/code")
        run("attachments/code/SI_Lambda_V69_reference.py")
        run("A127_A140/test_antysfera.py")
        run("A127_A140/lambda_demo.py")
