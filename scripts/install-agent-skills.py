#!/usr/bin/env python3
"""Install the pinned upstream skill bundles locally; never execute their code."""
import argparse
import hashlib
import json
import re
import shutil
import subprocess
import tarfile
import tempfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
LOCK = ROOT / "agent-skills.lock.json"
TARGETS = {"codex": ".agents/skills", "claude": ".claude/skills"}
HEX = re.compile(r"^[0-9a-f]{40}$")
NAME = re.compile(r"^[a-z0-9][a-z0-9-]*$")


def git(*args, cwd=None):
    return subprocess.run(["git", *args], cwd=cwd, check=True,
                          stdout=subprocess.PIPE).stdout


def load():
    lock = json.loads(LOCK.read_text(encoding="utf-8"))
    if lock["schema"] != 1:
        raise ValueError("Unsupported lock schema")
    seen = set()
    for source in lock["sources"]:
        if not re.fullmatch(r"[\w.-]+/[\w.-]+", source["repository"]):
            raise ValueError("Invalid GitHub repository")
        if not HEX.fullmatch(source["commit"]):
            raise ValueError("Expected a full commit SHA")
        for skill in source["skills"]:
            name, path = skill["name"], PurePosixPath(skill["path"])
            if not NAME.fullmatch(name) or name in seen:
                raise ValueError(f"Duplicate or invalid skill name: {name}")
            if path.is_absolute() or ".." in path.parts:
                raise ValueError(f"Unsafe source path: {path}")
            if not HEX.fullmatch(skill["skillBlob"]):
                raise ValueError(f"Invalid entrypoint blob for {name}")
            seen.add(name)
    if len(seen) != 18:
        raise ValueError(f"Expected 18 skills, got {len(seen)}")
    return lock["sources"]


def verify_entry(folder, skill):
    entry = folder / "SKILL.md"
    if not entry.is_file() or entry.is_symlink():
        raise ValueError(f"Missing regular SKILL.md: {folder}")
    data = entry.read_bytes()
    actual = hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()
    if actual != skill["skillBlob"]:
        raise ValueError(f"Entrypoint hash mismatch: {skill['name']}")
    if not re.search(rb"^name:\s*" + skill["name"].encode() + rb"\s*$",
                     data, re.MULTILINE):
        raise ValueError(f"Entrypoint name mismatch: {skill['name']}")


def unpack(archive, dest):
    # No external code is executed. Reject links and special files rather than
    # allowing a third-party archive to write outside the isolated staging area.
    dest.mkdir()
    with tarfile.open(archive, "r:") as tar:
        for member in tar:
            path = PurePosixPath(member.name)
            if path.is_absolute() or ".." in path.parts:
                raise ValueError(f"Unsafe archive path: {member.name}")
            out = dest.joinpath(*path.parts)
            if member.isdir():
                out.mkdir(parents=True, exist_ok=True)
            elif member.isfile():
                out.parent.mkdir(parents=True, exist_ok=True)
                with tar.extractfile(member) as src, out.open("xb") as dst:
                    shutil.copyfileobj(src, dst)
                out.chmod(0o755 if member.mode & 0o111 else 0o644)
            else:
                raise ValueError(f"Unsupported archive member: {member.name}")


def install(sources, target):
    target.mkdir(parents=True, exist_ok=True)
    if target.resolve() != target.absolute():
        raise ValueError("Refusing a symlinked target")
    skills = [skill for source in sources for skill in source["skills"]]
    for skill in skills:
        existing = target / skill["name"]
        if existing.exists() or existing.is_symlink():
            raise ValueError(f"Refusing to overwrite {existing}; use --check or move it explicitly")
    with tempfile.TemporaryDirectory(prefix=".skills-stage-", dir=target.parent) as temp:
        stage = Path(temp)
        for index, source in enumerate(sources):
            checkout = stage / f"repo-{index}"
            checkout.mkdir()
            git("init", "--quiet", cwd=checkout)
            git("-c", "protocol.file.allow=never", "fetch", "--quiet", "--depth=1",
                "https://github.com/" + source["repository"] + ".git",
                source["commit"], cwd=checkout)
            actual = git("rev-parse", "FETCH_HEAD", cwd=checkout).decode().strip()
            if actual != source["commit"]:
                raise ValueError(f"Unexpected fetched commit: {actual}")
            for skill in source["skills"]:
                ref = actual if skill["path"] == "." else actual + ":" + skill["path"]
                archive = stage / "bundle.tar"
                git("archive", "--format=tar", "--output=" + str(archive), ref, cwd=checkout)
                folder = stage / skill["name"]
                unpack(archive, folder)
                archive.unlink()
                verify_entry(folder, skill)
            shutil.rmtree(checkout)
        # All 18 bundles have been extracted and checked before publication.
        for skill in skills:
            dest = target / skill["name"]
            if dest.exists() or dest.is_symlink():
                raise ValueError(f"Target appeared during install: {dest}")
            (stage / skill["name"]).rename(dest)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--agent", choices=TARGETS, default="codex")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="Check installed entrypoint hashes")
    mode.add_argument("--list", action="store_true", help="Print pinned sources without network")
    args = parser.parse_args()
    sources = load()
    target = ROOT / TARGETS[args.agent]
    if args.list:
        for source in sources:
            for skill in source["skills"]:
                print(f"{skill['name']}: {source['repository']}@{source['commit']}:{skill['path']}")
        return
    if not args.check:
        install(sources, target)
    for source in sources:
        for skill in source["skills"]:
            verify_entry(target / skill["name"], skill)
    print(f"18/18 entrypoints verified in {target}")


if __name__ == "__main__":
    main()
