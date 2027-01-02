from __future__ import annotations

import argparse
import shutil
import stat
import sys
import unicodedata
import zipfile
from pathlib import Path, PurePosixPath
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    import rarfile

MAX_DEPTH = 64
MAX_PATH_BYTES = 4096
MAX_ZIP_RATIO = 200
MAX_ZIP_MEMORY = 512 * 1024**2
MAX_MEMBERS = 10_000
MAX_TOTAL_SIZE = 10 * 1024**3  # 10 GiB
MAX_FILE_SIZE = 2 * 1024**3  # 2 GiB
CHUNK_SIZE = 1024 * 1024  # 1 MiB


class ArchiveError(Exception):
    """Expected archive validation or extraction failure."""


def fail(message: str) -> None:
    raise ArchiveError(message)


def normalize_member_name(name: str) -> tuple[str, bool]:
    """Validate an archive member name and return (relative_path, is_dir)."""
    if not name or "\x00" in name:
        fail("Archive contains an empty or invalid member name")

    # Archive paths should use POSIX separators. Reject backslashes rather
    # than allowing different path interpretations on Windows and Linux.
    if "\\" in name:
        fail(f"Backslash in archive member path: {name!r}")

    if name.startswith("/"):
        fail(f"Absolute archive path is not allowed: {name!r}")

    is_dir = name.endswith("/")
    normalized = name[:-1] if is_dir else name

    if not normalized:
        fail(f"Invalid archive member path: {name!r}")

    path = PurePosixPath(normalized)

    if path.is_absolute() or path.anchor:
        fail(f"Absolute archive path is not allowed: {name!r}")

    parts = normalized.split("/")

    if any(part in ("", ".", "..") for part in parts):
        fail(f"Unsafe archive member path: {name!r}")

    # Reject Windows drive prefixes and alternate data stream syntax.
    if any(":" in part for part in parts):
        fail(f"Colon in archive member path is not allowed: {name!r}")

    return "/".join(parts), is_dir


def validate_zip_member(info: zipfile.ZipInfo) -> tuple[str, bool, int]:
    relative_path, is_dir = normalize_member_name(info.filename)

    if info.flag_bits & 0x1:
        fail(f"Encrypted ZIP members are not supported: {info.filename!r}")

    if info.file_size < 0:
        fail(f"Invalid ZIP member size: {info.filename!r}")

    unix_mode = info.external_attr >> 16
    file_type = stat.S_IFMT(unix_mode)

    # ZIP entries can encode Unix symlinks and special files in their
    # external attributes. Permit regular files, directories, or no type.
    if file_type == stat.S_IFLNK:
        fail(f"Symbolic links are not allowed: {info.filename!r}")

    if file_type not in (0, stat.S_IFREG, stat.S_IFDIR):
        fail(f"Special files are not allowed: {info.filename!r}")

    if file_type == stat.S_IFDIR:
        is_dir = True

    if is_dir and info.file_size != 0:
        fail(f"Directory entry has a non-zero size: {info.filename!r}")

    if not is_dir and file_type == stat.S_IFDIR:
        fail(f"Invalid ZIP directory entry: {info.filename!r}")

    return relative_path, is_dir, info.file_size


def validate_rar_member(info: rarfile.RarInfo) -> tuple[str, bool, int]:
    filename = info.filename

    if not isinstance(filename, str):
        fail("RAR member has an invalid filename")

    file_size = info.file_size

    if not isinstance(file_size, int) or isinstance(file_size, bool) or file_size < 0:
        fail(f"Invalid RAR member size: {filename!r}")

    relative_path, is_dir = normalize_member_name(filename)

    # RarInfo.is_symlink() is available in modern rarfile releases.
    # file_redir additionally describes RAR5 links and redirects.
    if info.is_symlink() or getattr(info, "file_redir", None) is not None:
        fail(f"Links and redirected entries are not allowed: {info.filename!r}")

    if info.is_dir():
        is_dir = True
    elif info.is_file():
        if is_dir:
            fail(f"Conflicting RAR member type: {info.filename!r}")
    else:
        fail(f"Unsupported RAR member type: {info.filename!r}")

    if is_dir and info.file_size != 0:
        fail(f"Directory entry has a non-zero size: {info.filename!r}")

    return relative_path, is_dir, info.file_size


def validate_upload_zip(archive: zipfile.ZipFile) -> None:
    # Include implicit directories in the output budget before creating paths.
    if len(archive.filelist) > MAX_MEMBERS:
        fail("Too many ZIP members")
    path_map: dict[str, str] = {}
    for info in archive.filelist:
        if info.orig_filename != info.filename:
            fail("Invalid ZIP name")
        relative, is_dir, size = validate_zip_member(info)
        if info.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED):
            fail("Unsupported ZIP compression")
        if not is_dir and size > MAX_ZIP_RATIO * info.compress_size:
            fail("ZIP compression ratio exceeds limit")
        parts = relative.split("/")
        if len(parts) > MAX_DEPTH or len(relative.encode()) > MAX_PATH_BYTES:
            fail("ZIP path exceeds limit")
        for index, part in enumerate(parts, 1):
            if any(ord(char) < 32 for char in part) or part.endswith((" ", ".")):
                fail("Invalid ZIP path component")
            prefix = "/".join(parts[:index])
            key = unicodedata.normalize("NFC", prefix).casefold()
            if path_map.setdefault(key, prefix) != prefix:
                fail("Conflicting ZIP directory names")
            if len(path_map) > MAX_MEMBERS:
                fail("Too many ZIP output nodes")


def prepare_members(archive, archive_type: str):
    if archive_type == ".zip":
        raw_members = archive.infolist()
        validate_member = validate_zip_member
    else:
        raw_members = archive.infolist()
        validate_member = validate_rar_member

    if len(raw_members) > MAX_MEMBERS:
        fail(f"Archive has too many members: {len(raw_members)}")

    member_list = []
    seen_paths: dict[str, bool] = {}
    declared_total = 0

    for info in raw_members:
        relative_path, is_dir, file_size = validate_member(info)

        # Case-insensitive collision checks also prevent common Windows
        # filename collisions. This is intentionally conservative.
        collision_key = relative_path.casefold()

        if collision_key in seen_paths:
            fail(f"Duplicate or conflicting member path: {relative_path!r}")

        seen_paths[collision_key] = is_dir

        if file_size > MAX_FILE_SIZE:
            fail(f"Member exceeds the file size limit: {relative_path!r}")

        if not is_dir:
            declared_total += file_size

        if declared_total > MAX_TOTAL_SIZE:
            fail("Archive exceeds the total uncompressed size limit")

        member_list.append((info, relative_path, is_dir, file_size))

    # All entries are indexed. Checking ancestors catches either insertion order.
    for _, relative_path, _, _ in member_list:
        parts = relative_path.split("/")

        for index in range(1, len(parts)):
            parent_key = "/".join(parts[:index]).casefold()

            if seen_paths.get(parent_key) is False:
                fail(f"File is used as a parent directory: {relative_path!r}")

    return member_list


def extract_members(archive, member_list, output_dir: Path) -> None:
    output_root = output_dir.resolve()
    actual_total = 0

    for info, relative_path, is_dir, declared_size in member_list:
        target = output_dir.joinpath(*relative_path.split("/"))

        # Lexical validation is performed before joining; this additional
        # check protects against unexpected path interpretation.
        resolved_target = target.resolve(strict=False)

        if not resolved_target.is_relative_to(output_root):
            fail(f"Member escapes output directory: {relative_path!r}")

        if is_dir:
            target.mkdir(parents=True, exist_ok=True)
            continue

        target.parent.mkdir(parents=True, exist_ok=True)

        # Exclusive creation prevents overwriting an existing file.
        # The output directory must be empty before extraction begins.
        with archive.open(info, "r") as source, target.open("xb") as dest:
            actual_file_size = 0

            while True:
                chunk = source.read(CHUNK_SIZE)

                if not chunk:
                    break

                chunk_size = len(chunk)
                actual_file_size += chunk_size
                actual_total += chunk_size

                if actual_file_size > MAX_FILE_SIZE:
                    fail(f"Actual file size exceeds limit: {relative_path!r}")

                if actual_total > MAX_TOTAL_SIZE:
                    fail("Actual extracted size exceeds total limit")

                dest.write(chunk)

            if actual_file_size != declared_size:
                fail(
                    f"Size mismatch for {relative_path!r}: "
                    f"expected {declared_size}, got {actual_file_size}"
                )


def extract_archive(
    archive_path: Path, output_dir: Path, upload_zip: bool = False
) -> None:
    archive_path = archive_path.resolve(strict=True)
    output_dir = output_dir.resolve(strict=False)

    if not archive_path.is_file():
        fail("Archive path is not a regular file")

    if archive_path == output_dir or archive_path.is_relative_to(output_dir):
        fail("Archive must not be inside the extraction output directory")

    extension = ".zip" if upload_zip else archive_path.suffix.lower()

    if extension not in (".zip", ".rar"):
        fail(f"Unsupported archive type: {extension or 'unknown'}")

    if output_dir.exists():
        if output_dir.is_symlink() or not output_dir.is_dir():
            fail("Output path must be a regular directory")

        if any(output_dir.iterdir()):
            fail("Output directory must be empty")
    else:
        output_dir.mkdir(parents=True, exist_ok=False)

    try:
        if extension == ".zip":
            with zipfile.ZipFile(archive_path, "r") as archive:
                if upload_zip:
                    validate_upload_zip(archive)
                member_list = prepare_members(archive, extension)
                extract_members(archive, member_list, output_dir)
        else:
            import rarfile

            try:
                with rarfile.RarFile(archive_path, "r") as archive:
                    member_list = prepare_members(archive, extension)
                    extract_members(archive, member_list, output_dir)
            except rarfile.Error as error:
                raise ArchiveError(str(error)) from error

    except Exception:
        # The caller must provide a dedicated output directory.
        # Since it was empty before this run, remove partial output.
        shutil.rmtree(output_dir, ignore_errors=True)
        raise


def main() -> int:
    parser = argparse.ArgumentParser(description="Safely extract ZIP or RAR archives.")
    parser.add_argument("archive_path", type=Path)
    parser.add_argument("output_dir", type=Path)
    parser.add_argument("--max-bytes", type=int)
    parser.add_argument("--upload-zip", action="store_true")
    args = parser.parse_args()
    if args.upload_zip and sys.platform.startswith("linux"):
        # zipfile loads the central directory before member validation.
        import resource

        _, hard = resource.getrlimit(resource.RLIMIT_AS)
        limit = (
            MAX_ZIP_MEMORY
            if hard == resource.RLIM_INFINITY
            else min(hard, MAX_ZIP_MEMORY)
        )
        resource.setrlimit(resource.RLIMIT_AS, (limit, hard))
    global MAX_TOTAL_SIZE
    if args.max_bytes is not None:
        MAX_TOTAL_SIZE = min(MAX_TOTAL_SIZE, args.max_bytes)

    try:
        extract_archive(args.archive_path, args.output_dir, args.upload_zip)
        print('{"success": true}')
        return 0

    except (
        ArchiveError,
        zipfile.BadZipFile,
        ImportError,
        OSError,
        RuntimeError,
    ) as error:
        print(
            f"Archive extraction failed: {error}",
            file=sys.stderr,
        )
        return 1


if __name__ == "__main__":
    sys.exit(main())
