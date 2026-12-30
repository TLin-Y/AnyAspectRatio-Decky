"""Files that an older version of a mod, or a mod that left the catalog, still has in a game's folder.

Example: version 1 loads through dinput8.dll and version 2 through winmm.dll. With both there the mod runs twice.
What an older version installed is known from two places: the record that Apply keeps on this device, and the
catalog's retired_files (made from the repository's history) for files from before there was a record.
A file is only deleted while it is still exactly the installed one, so another tool's dinput8.dll stays.
"""

from collections.abc import Iterable, Mapping
from pathlib import Path

from installer import backups, game_folder
from scanner.mod_catalog import ModDefinition, mod_log_names
from utils import files, folders

# Per mod: each installed file with its checksum and, when it replaced a file of the game, where that one was kept.
InstalledFile = dict[str, str]
Records = Mapping[str, Mapping[str, InstalledFile]]


def record(mod: ModDefinition, game_path: str, kept: Iterable[str], previous: Mapping[str, InstalledFile]) -> dict[str, InstalledFile]:
    """What Apply just installed. Files the user chose to keep stay recorded as before."""
    root = game_folder.root(game_path)
    backup_of = {target: backup.relative_to(root).as_posix() for target, backup in backups.resolve_files(mod, root).items()}
    kept = set(kept)
    installed = {path: previous[path] for path in kept if path in previous}
    for path in (path for copy in (mod, *game_folder.mirrors(mod, root)) for path in copy.files):
        target = folders.resolve_inside(root, path)
        if path not in kept and target.is_file():
            installed[path] = {"sha256": files.sha256(target)}
            if target in backup_of:
                installed[path]["backup"] = backup_of[target]
    return installed


def is_installed(game_path: str, path: str, installed: Mapping[str, InstalledFile]) -> bool:
    """The file is still exactly the one Apply put there."""
    target = folders.resolve_inside(game_folder.root(game_path), path)
    return path in installed and target.is_file() and files.matches_sha256(target, installed[path]["sha256"])


def find(mod: ModDefinition, game_path: str, records: Records, gone: Iterable[str]) -> dict[Path, Path | None]:
    """The files to delete, each with the backup to put back instead. `gone` are the recorded mods the catalog no longer has."""
    root = game_folder.root(game_path)
    gone = set(gone)
    known = [(path, digest, "") for path, digests in mod.retired_files for digest in digests]
    in_use = {path.casefold() for copy in (mod, *game_folder.mirrors(mod, root)) for path in copy.files}
    for mod_id, installed in records.items():
        if mod_id == mod.mod_id or mod_id in gone:
            known += [(path, item["sha256"], item.get("backup", "")) for path, item in installed.items()]
        else:
            in_use |= {path.casefold() for path in installed}

    found: dict[Path, Path | None] = {}
    for path, digest, backup in known:
        if path.casefold() in in_use:
            continue
        target = folders.resolve_inside(root, path)
        if not target.is_file() or not files.matches_sha256(target, digest):
            continue
        original = folders.resolve_inside(root, backup) if backup else None
        if original is None or original.is_file():  # Without its backup the game would miss the file: leave it.
            found[target] = original
    return found


def delete(found: Mapping[Path, Path | None], game_path: str) -> list[str]:
    """Delete them, or put the game's own file back; returns the names of files that are in use."""
    root = game_folder.root(game_path)
    locked = []
    for target, original in found.items():
        try:
            if original is not None:
                files.move(original, target)
                continue
            files.delete(target)
            for log in mod_log_names([target.name]):
                files.delete(target.with_name(log))
        except OSError:
            locked.append(target.name)
    folders.remove_empty_parents(list(found), root)
    return locked
