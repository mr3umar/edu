import hashlib

# Fixed, lightweight representation of empty pages, so that two blank
# pages always hash the same without reading anything.
EMPTY_PAGE_TOKEN = hashlib.sha256(b"").hexdigest()


def hash_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def scanned_page_token(doc, page) -> str:
    """Hash the page's raw embedded image bytes, not their pixels.

    Uses xref_stream (the literal stored stream bytes, only reversing
    generic container compression like Flate) rather than extract_image,
    which can decode+re-encode to PNG for formats it can't return as-is
    (e.g. CCITT-fax/JBIG2 scans) — expensive, and unnecessary here since
    we only need stable bytes to hash, not a viewable image.
    """
    xrefs = sorted({image[0] for image in page.get_images()})

    if not xrefs:
        return EMPTY_PAGE_TOKEN

    hasher = hashlib.sha256()

    for xref in xrefs:
        hasher.update(doc.xref_stream(xref))

    return hasher.hexdigest()


def page_content_token(doc, page, page_type: str, text: str) -> str:
    if page_type == "text":
        # Deliberately hashing fitz's raw text, not clean_text(): that
        # pipeline is still actively changing in this project, and any
        # future edit to it would silently shift every previously
        # computed token.
        return hash_text(text)

    if page_type == "scanned":
        return scanned_page_token(doc, page)

    return EMPTY_PAGE_TOKEN
