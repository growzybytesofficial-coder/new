"""Package the current npm run build output as a Hostinger Node.js app."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
import re
import argparse

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--output", type=Path, default=root / "hostinger-final.zip")
output = parser.parse_args().output.resolve()
if output.suffix.lower() != ".zip":
    parser.error("Output must be a .zip file")
output.parent.mkdir(parents=True, exist_ok=True)
package = json.loads((root / "backend/package.json").read_text())
# Production serves prebuilt assets. Vite is imported only in development.
package["dependencies"].pop("vite", None)
lock = root / "scripts/hostinger-package-lock.json"
if json.loads(lock.read_text())["packages"][""]["dependencies"] != package["dependencies"]:
    raise RuntimeError("Refresh scripts/hostinger-package-lock.json for the production dependencies.")
package.update(name="itsaathi-store", main="server.js", scripts={"start": "node server.js"},
               engines={"node": ">=20.0.0"})
files = {name: root / name for name in ("server.js", "server-env.js", "backend/package.json")}
files["package-lock.json"] = lock
for folder, pattern in (("shared", "*.mjs"), ("backend/src", "*.js")):
    for source in (root / folder).rglob(pattern):
        if "seed" not in source.parts and not source.name.endswith(".test.js"):
            files[source.relative_to(root).as_posix()] = source

# Copy only the latest Vite outputs. Root dist may also contain older releases.
for workspace, prefix in (("frontend", "dist"), ("admin", "dist/admin")):
    build = root / workspace / "dist"
    html = (build / "index.html").read_text(encoding="utf8")
    if not re.search(r'src="[^"]+\.js"', html):
        raise RuntimeError("Missing Vite entry. Run npm run build first.")
    for source in build.rglob("*"):
        if source.is_file() and source.suffix in {".html", ".svg", ".js", ".css", ".jpg", ".jpeg", ".png", ".webp", ".woff2", ".webmanifest"}:
            name = prefix + "/" + source.relative_to(build).as_posix()
            if (root / name).read_bytes() != source.read_bytes():
                raise RuntimeError("Build mismatch. Run npm run build again.")
            files[name] = source

apk = "dist/downloads/IT-Saathi.apk"
files[apk] = root / apk
if not files[apk].is_file():
    raise RuntimeError("Build and sign the Android release with nuw/sign-release.ps1 first.")
temp = output.with_suffix(".zip.tmp")
with ZipFile(temp, "w", ZIP_DEFLATED) as archive:
    archive.writestr("package.json", json.dumps(package, indent=2))
    for name, source in sorted(files.items()):
        archive.write(source, name)
with ZipFile(temp) as archive:
    if archive.testzip():
        raise RuntimeError("Archive verification failed")
    manifest = json.loads(archive.read("dist/manifest.webmanifest"))
    for icon in manifest["icons"]:
        archive.getinfo("dist" + icon["src"])
    for folder in ("dist", "dist/admin"):
        html = archive.read(folder + "/index.html").decode()
        for asset in re.findall(r'(?:href|src)="(/[^"]+\.(?:js|css))"', html):
            archive.getinfo("dist" + asset)
temp.replace(output)
print(output, output.stat().st_size, "bytes")
