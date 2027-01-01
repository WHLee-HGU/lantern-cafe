"""Render the selected course PDF pages locally, sealing every page before upload.
Run from the project root with a trusted Lecture Notes ZIP (Python + cryptography,
Node.js, Poppler). Never commit .run or place the inputs in docs.
"""
import base64, json, os, pathlib, subprocess, sys, tempfile, zipfile
from concurrent.futures import ThreadPoolExecutor
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

root = pathlib.Path(".run")
out = root / "lecture-pages"
out.mkdir(parents=True, exist_ok=True)
secrets = root / "slides-secret.json"
if not secrets.exists():
    with secrets.open("x") as f:
        json.dump({"ACADEMY_PAGES_KEY":base64.b64encode(os.urandom(32)).decode()}, f)
key = base64.b64decode(json.loads(secrets.read_text())["ACADEMY_PAGES_KEY"])
pages = json.loads(subprocess.check_output(["node","--input-type=module","-e",
    "import {referencePages} from './docs/academy/pages.js';console.log(JSON.stringify(referencePages))"]))

def render(unit):
    with zipfile.ZipFile(sys.argv[1]) as z:
        path, = [p for p in z.namelist() if pathlib.PurePosixPath(p).name.startswith(f"{unit:02} ") and p.endswith(".pdf")]
        src = z.read(path)
    with tempfile.TemporaryDirectory() as temp:
        subprocess.run(["pdftoppm","-f",str(min(pages[unit])),"-l",str(max(pages[unit])),
                        "-jpeg","-jpegopt","quality=86","-scale-to","1440","-",str(pathlib.Path(temp)/"p")],
                        input=src,check=True)
        files = {int(p.stem[2:]):p for p in pathlib.Path(temp).glob("p-*.jpg")}
        for page in pages[unit]:
            raw = files[page].read_bytes()
            assert raw[:2]==b"\xff\xd8" and raw[-2:]==b"\xff\xd9"
            name = f"{unit}-{page}.bin"
            target = out/name
            if target.exists():
                old = target.read_bytes()
                if AESGCM(key).decrypt(old[:12],old[12:],name.encode())==raw:
                    continue
            nonce = os.urandom(12)
            target.write_bytes(nonce+AESGCM(key).encrypt(nonce,raw,name.encode()))
    print(unit,len(pages[unit]),flush=True)

with ThreadPoolExecutor(4) as pool:
    list(pool.map(render,range(len(pages))))
assert set(p.name for p in out.iterdir())=={f"{u}-{p}.bin" for u,list_ in enumerate(pages) for p in list_}
print("Teaching pages packaged:",sum(map(len,pages)))
