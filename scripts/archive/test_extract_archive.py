from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
from zipfile import ZIP_DEFLATED, ZipFile

from scripts.archive import extract_archive as extractor


class ArchiveLimitsTest(TestCase):
    def test_rejects_expansion_before_writing_files(self):
        with TemporaryDirectory() as directory:
            source = Path(directory) / "test.zip"
            output = Path(directory) / "extracted"
            with ZipFile(source, "w", ZIP_DEFLATED) as archive:
                archive.writestr("a", bytes(8192))
                archive.writestr("b", bytes(8192))
            for limit, cap in [("MAX_TOTAL_SIZE", 8192), ("MAX_FILE_SIZE", 4096),
                               ("MAX_MEMBERS", 1)]:
                with self.subTest(limit=limit), patch.object(extractor, limit, cap):
                    with self.assertRaises(extractor.ArchiveError):
                        extractor.extract_archive(source, output)
                    self.assertFalse(output.exists())
