from uuid import uuid4

from src.core.security import (
    create_token,
    decode_token,
    decrypt_secret,
    encrypt_secret,
)


def test_token_round_trip_and_invalid_token():
    user_id = uuid4()

    assert decode_token(create_token(user_id)) == user_id
    assert decode_token("not-a-token") is None


def test_encrypted_secret_round_trip():
    secret = "provider-api-key"
    encrypted = encrypt_secret(secret)

    assert encrypted != secret
    assert decrypt_secret(encrypted) == secret
