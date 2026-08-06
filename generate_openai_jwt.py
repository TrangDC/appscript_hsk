"""Create a JWT that carries an OpenAI API key in the payload.

The token has no exp claim.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import sys


def b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def make_jwt(openai_key: str) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {"openai_key": openai_key}

    header_part = b64url(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_part = b64url(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_part}.{payload_part}".encode("ascii")
    signature = hmac.new(openai_key.encode("utf-8"), signing_input, hashlib.sha256).digest()

    return f"{header_part}.{payload_part}.{b64url(signature)}"


def main() -> int:
    if len(sys.argv) > 1:
        openai_key = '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'
    else:
        openai_key = input("Nhập OpenAI API key: ").strip()

    if not openai_key:
        print("OpenAI API key không được để trống.", file=sys.stderr)
        return 1

    print(make_jwt(openai_key))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())