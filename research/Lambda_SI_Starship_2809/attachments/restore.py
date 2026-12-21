"""Verify the archive and reconstruct the two PDFs without overwriting files."""
from pathlib import Path
from hashlib import sha256
D = Path(__file__).resolve().parent

def entries(name):
    for line in (D / name).read_text(encoding="utf-8").splitlines():
        digest, relative = line.split("  ", 1)
        path = (D / relative).resolve()
        if D not in path.parents:
            raise ValueError(relative)
        yield path, digest

def check(data, digest, path):
    if sha256(data).hexdigest() != digest:
        raise ValueError(f"SHA-256 mismatch: {path}")

if __name__ == "__main__":
    for path, digest in entries("SHA256SUMS.txt"):
        check(path.read_bytes(), digest, path)
    for path, digest in entries("ORIGINALS.txt"):
        if path.exists():
            check(path.read_bytes(), digest, path)
        else:
            data = b"".join((D/"parts"/f"{path.name}.part{i:02d}").read_bytes()
                            for i in range(9))
            check(data, digest, path)
            with path.open("xb") as out:
                out.write(data)
        print("OK", path.name)
