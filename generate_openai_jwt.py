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


def make_jwt(gemini_api_key: str) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {"gemini_api_key": gemini_api_key}

    header_part = b64url(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_part = b64url(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_part}.{payload_part}".encode("ascii")
    signature = hmac.new(gemini_api_key.encode("utf-8"), signing_input, hashlib.sha256).digest()

    return f"{header_part}.{payload_part}.{b64url(signature)}"


def main() -> int:
    if len(sys.argv) > 1:
        gemini_api_key = '14LbFZi_oCY2Q9Q16xxz1oK6C9s9WHwnFziApUjLjGmw'
    else:
        gemini_api_key = input("Nhập Gemini API key: ").strip()

    if not gemini_api_key:
        print("Gemini API key không được để trống.", file=sys.stderr)
        return 1

    print(make_jwt(gemini_api_key))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())