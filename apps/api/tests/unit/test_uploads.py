import io

import pytest
from fastapi import HTTPException, status
from starlette.datastructures import Headers, UploadFile

from src.infra import uploads
from src.infra.settings import settings

PDF_TYPES = {"application/pdf": ".pdf"}


def make_upload(
    content: bytes = b"%PDF-1.4",
    *,
    filename: str | None = "tep.pdf",
    content_type: str | None = "application/pdf",
) -> UploadFile:
    headers = Headers({"content-type": content_type}) if content_type else Headers()
    return UploadFile(file=io.BytesIO(content), filename=filename, headers=headers)


@pytest.fixture
def media_root(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))
    return tmp_path


def test_upload_directory_creates_subdir(media_root):
    directory = uploads.upload_directory("avatars")
    assert directory == media_root / "avatars"
    assert directory.is_dir()


def test_upload_path_accepts_file_directly_inside_subdir(media_root):
    directory = uploads.upload_directory("avatars")
    file_path = directory / "a.png"
    file_path.write_bytes(b"x")

    assert uploads.upload_path("/media/avatars/a.png", "avatars") == file_path


@pytest.mark.parametrize(
    "url",
    [
        "/media/avatars/../secret.png",
        "/media/avatars/../../etc/passwd",
        "/media/avatars/sub/a.png",
        "/media/other/a.png",
        "/media/avatars/",
        "/media/avatars//etc/passwd",
    ],
)
def test_upload_path_rejects_traversal_and_foreign_urls(media_root, url):
    uploads.upload_directory("avatars")
    assert uploads.upload_path(url, "avatars") is None


def test_delete_upload_ignores_missing_and_foreign(media_root):
    assert uploads.delete_upload(None, "avatars") is None
    assert uploads.delete_upload("https://example.com/a.png", "avatars") is None
    assert uploads.delete_upload("/media/avatars/missing.png", "avatars") is None

    directory = uploads.upload_directory("avatars")
    file_path = directory / "a.png"
    file_path.write_bytes(b"x")
    uploads.delete_upload("/media/avatars/a.png", "avatars")
    assert not file_path.exists()


async def test_save_upload_writes_allowed_file(media_root):
    url, size, original_name = await uploads.save_upload(
        make_upload(b"%PDF-1.4 data"),
        "attachments",
        PDF_TYPES,
        100,
        type_error="Sai loại",
        size_error="Quá lớn",
    )

    assert original_name == "tep.pdf"
    assert size == len(b"%PDF-1.4 data")
    assert url.startswith("/media/attachments/")
    assert url.endswith(".pdf")
    stored = media_root / "attachments" / url.rsplit("/", 1)[1]
    assert stored.read_bytes() == b"%PDF-1.4 data"


async def test_save_upload_rejects_disallowed_type(media_root):
    with pytest.raises(HTTPException) as error:
        await uploads.save_upload(
            make_upload(content_type="application/x-msdownload"),
            "attachments",
            PDF_TYPES,
            100,
            type_error="Sai loại",
            size_error="Quá lớn",
        )

    assert error.value.status_code == status.HTTP_415_UNSUPPORTED_MEDIA_TYPE
    assert error.value.detail == "Sai loại"


async def test_save_upload_rejects_oversized_file(media_root):
    with pytest.raises(HTTPException) as error:
        await uploads.save_upload(
            make_upload(b"1234"),
            "attachments",
            PDF_TYPES,
            3,
            type_error="Sai loại",
            size_error="Quá lớn",
        )

    assert error.value.status_code == status.HTTP_413_CONTENT_TOO_LARGE
    assert error.value.detail == "Quá lớn"


async def test_save_upload_sanitizes_original_name(media_root):
    _, _, original_name = await uploads.save_upload(
        make_upload(filename="folder/evil.pdf"),
        "attachments",
        PDF_TYPES,
        100,
        type_error="Sai loại",
        size_error="Quá lớn",
    )
    assert original_name == "evil.pdf"

    _, _, truncated = await uploads.save_upload(
        make_upload(filename="a" * 300 + ".pdf"),
        "attachments",
        PDF_TYPES,
        100,
        type_error="Sai loại",
        size_error="Quá lớn",
    )
    assert len(truncated) == 255

    _, _, fallback = await uploads.save_upload(
        make_upload(filename=""),
        "attachments",
        PDF_TYPES,
        100,
        type_error="Sai loại",
        size_error="Quá lớn",
    )
    assert fallback == "tệp đính kèm"
