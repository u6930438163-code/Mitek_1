"""Verify and recover the V69 inventory using only Python 3.10+."""
import argparse
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
BASE = HERE.parent


def load_pdf(row):
    chunks = []
    for name in row["files"]:
        path = (BASE / name).resolve()
        if BASE not in path.parents:
            raise ValueError(name)
        chunks.append(path.read_bytes())
    data = b"".join(chunks)
    if (len(data) != row["bytes"] or not data.startswith(b"%PDF-")
            or hashlib.sha256(data).hexdigest() != row["sha256"]):
        raise ValueError("Invalid source " + row["id"])
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify sources only")
    args = parser.parse_args()
    rows = json.loads((HERE / "manifest.json").read_text(encoding="utf-8"))
    if [r["id"] for r in rows] != [f"{i:02}" for i in range(1, 64)]:
        raise ValueError("Unexpected inventory numbering")
    out = HERE / "recovered"
    if not args.check:
        out.mkdir(exist_ok=True)
        if out.is_symlink():
            raise ValueError(out)
    for row in rows:
        data = load_pdf(row)
        name = row["title"]
        if Path(name).name != name or not name.endswith(".pdf"):
            raise ValueError(name)
        dest = out / name
        if not args.check:
            if dest.is_symlink():
                raise ValueError(dest)
            if dest.exists():
                if dest.read_bytes() != data:
                    raise FileExistsError(dest)
            else:
                with dest.open("xb") as file:
                    file.write(data)
        print("OK", row["id"], name)
    print("Verified", len(rows), "PDFs")


if __name__ == "__main__":
    main()
