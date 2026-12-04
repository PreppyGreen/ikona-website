#!/usr/bin/env python3
"""Build CloudFormation overrides without printing secret values.

Placeholder certificate and empty origin values in git are not applied. A
value supplied in the environment is used. Otherwise an existing stack keeps
its previous value. A new stack is refused until those values are supplied
outside git.

UAT basic authentication stays enabled. The token is base64 of the CircleCI
username and password. This script never prints those values or the token.
"""

import argparse
import base64
import json
import os
import re
import stat
import sys

PRESERVE = {
    "CertificateArn": "IKONA_CERTIFICATE_ARN",
    "OriginSecret": "IKONA_ORIGIN_SECRET",
    "OriginSecretPrevious": "IKONA_ORIGIN_SECRET_PREVIOUS",
}
REQUIRED_FOR_CREATE = {"CertificateArn", "OriginSecret"}


def placeholder(key, value):
    if key == "CertificateArn":
        text = value.strip()
        return text == "" or "not-provisioned" in text or "000000000000" in text
    if key in ("OriginSecret", "OriginSecretPrevious"):
        return value == ""
    return False


def gate_token():
    username = os.environ.get("IKONA_BASIC_AUTH_USERNAME", "")
    password = os.environ.get("IKONA_BASIC_AUTH_PASSWORD", "")
    if username == "" or password == "":
        print(
            "Refusing to deploy: IKONA_BASIC_AUTH_USERNAME and IKONA_BASIC_AUTH_PASSWORD are required.",
            file=sys.stderr,
        )
        return None
    if username != username.strip() or password != password.strip():
        print(
            "Refusing to deploy: basic authentication credentials must not have surrounding space.",
            file=sys.stderr,
        )
        return None
    if any(char in username for char in (":", " ", "\r", "\n", "\t")):
        print(
            "Refusing to deploy: IKONA_BASIC_AUTH_USERNAME must not contain a colon or whitespace.",
            file=sys.stderr,
        )
        return None
    if any(char in password for char in ("\r", "\n", "\t")):
        print(
            "Refusing to deploy: IKONA_BASIC_AUTH_PASSWORD must be one line.",
            file=sys.stderr,
        )
        return None
    if len(password) < 16:
        print(
            "Refusing to deploy: IKONA_BASIC_AUTH_PASSWORD must be at least 16 characters.",
            file=sys.stderr,
        )
        return None
    if not username.isascii() or not password.isascii():
        print(
            "Refusing to deploy: basic authentication credentials must be ASCII.",
            file=sys.stderr,
        )
        return None
    if any(ord(char) < 33 or ord(char) > 126 for char in username):
        print(
            "Refusing to deploy: IKONA_BASIC_AUTH_USERNAME must be printable ASCII.",
            file=sys.stderr,
        )
        return None
    if any(ord(char) < 32 or ord(char) > 126 for char in password):
        print(
            "Refusing to deploy: IKONA_BASIC_AUTH_PASSWORD must be printable ASCII.",
            file=sys.stderr,
        )
        return None
    token = base64.b64encode(f"{username}:{password}".encode("ascii")).decode("ascii")
    if re.fullmatch(r"[A-Za-z0-9+/=]+", token) is None:
        print(
            "Refusing to deploy: the basic authentication token is not usable in the CloudFront function.",
            file=sys.stderr,
        )
        return None
    return token


def yaml_scalar(value):
    escaped = value.replace("\\", "\\\\").replace('"', '\\"')
    return f'"{escaped}"'


def write_overrides(path, overrides):
    lines = []
    for item in overrides:
        key = item["ParameterKey"]
        if re.fullmatch(r"[A-Za-z][A-Za-z0-9]*", key) is None:
            print("Refusing to deploy: a parameter name cannot be written safely.", file=sys.stderr)
            return False
        if item.get("UsePreviousValue") is True:
            lines.append(f"- ParameterKey={key},UsePreviousValue=true")
        else:
            lines.append(f"- {key}: {yaml_scalar(item.get('ParameterValue', ''))}")
    with open(path, "w", encoding="utf-8") as handle:
        handle.write("\n".join(lines) + "\n")
    os.chmod(path, stat.S_IRUSR | stat.S_IWUSR)
    return True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("parameter_file")
    parser.add_argument("--expect", required=True, choices=["uat"])
    parser.add_argument("--stack-exists", action="store_true")
    parser.add_argument("--out", required=True)
    args = parser.parse_args()

    with open(args.parameter_file, encoding="utf-8") as handle:
        parameters = json.load(handle)

    overrides = []
    for item in parameters:
        key = item["ParameterKey"]
        value = item.get("ParameterValue", "")
        if key == "BasicAuthToken":
            overrides.append({"ParameterKey": key, "ParameterValue": ""})
            continue
        if key in PRESERVE and placeholder(key, value):
            supplied = os.environ.get(PRESERVE[key], "")
            if supplied:
                overrides.append({"ParameterKey": key, "ParameterValue": supplied})
                print(f"{key}: environment")
            elif args.stack_exists:
                overrides.append({"ParameterKey": key, "UsePreviousValue": True})
                print(f"{key}: previous")
            elif key in REQUIRED_FOR_CREATE:
                print(
                    f"Refusing to create the stack: {key} is not supplied outside git.",
                    file=sys.stderr,
                )
                return 1
            else:
                overrides.append({"ParameterKey": key, "ParameterValue": value})
                print(f"{key}: file")
        else:
            overrides.append({"ParameterKey": key, "ParameterValue": value})
            print(f"{key}: file")

    environment = next(
        item["ParameterValue"]
        for item in overrides
        if item.get("ParameterKey") == "EnvironmentName"
    )
    if environment != args.expect:
        print(
            f"Refusing to deploy: parameter environment does not match {args.expect}.",
            file=sys.stderr,
        )
        return 1

    auth = next(
        item["ParameterValue"]
        for item in overrides
        if item.get("ParameterKey") == "EnableBasicAuth"
    )
    if auth != "true":
        print(
            "Refusing to deploy: UAT basic authentication must stay enabled.",
            file=sys.stderr,
        )
        return 1

    token = gate_token()
    if token is None:
        return 1
    for item in overrides:
        if item.get("ParameterKey") == "BasicAuthToken":
            item["ParameterValue"] = token
    print("BasicAuthToken: environment")

    if not write_overrides(args.out, overrides):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
