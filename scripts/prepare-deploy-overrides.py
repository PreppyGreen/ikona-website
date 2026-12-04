#!/usr/bin/env python3
"""Build CloudFormation overrides without printing secret values.

Placeholder certificate and empty origin or basic-auth values in git are not
applied. A value supplied in the environment is used. Otherwise an existing
stack keeps its previous value. A new stack is refused until those values are
supplied outside git.
"""

import argparse
import json
import os
import stat
import sys

PRESERVE = {
    "CertificateArn": "IKONA_CERTIFICATE_ARN",
    "OriginSecret": "IKONA_ORIGIN_SECRET",
    "OriginSecretPrevious": "IKONA_ORIGIN_SECRET_PREVIOUS",
    "BasicAuthToken": "IKONA_BASIC_AUTH_TOKEN",
}
REQUIRED_FOR_CREATE = {"CertificateArn", "OriginSecret"}


def placeholder(key, value):
    if key == "CertificateArn":
        text = value.strip()
        return text == "" or "not-provisioned" in text or "000000000000" in text
    if key in ("OriginSecret", "OriginSecretPrevious", "BasicAuthToken"):
        return value == ""
    return False


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("parameter_file")
    parser.add_argument("--expect", required=True, choices=["uat", "live"])
    parser.add_argument("--stack-exists", action="store_true")
    parser.add_argument("--out", required=True)
    args = parser.parse_args()

    with open(args.parameter_file, encoding="utf-8") as handle:
        parameters = json.load(handle)

    overrides = []
    for item in parameters:
        key = item["ParameterKey"]
        value = item.get("ParameterValue", "")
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

    with open(args.out, "w", encoding="utf-8") as handle:
        json.dump(overrides, handle)
    os.chmod(args.out, stat.S_IRUSR | stat.S_IWUSR)
    return 0


if __name__ == "__main__":
    sys.exit(main())
