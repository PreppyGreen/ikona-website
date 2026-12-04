#!/usr/bin/env python3
"""Put development-store Shopify variables back after a stack update.

CloudFormation replaces the Lambda environment with the template variables.
Shopify credentials are not in the template. This restores only NUXT_SHOPIFY_*
keys captured before the update and prints the key names, never the values.
"""

import json
import os
import stat
import subprocess
import sys


def main():
    before_path, function_name, region = sys.argv[1:]
    with open(before_path, encoding="utf-8") as handle:
        before = json.load(handle)
    if not isinstance(before, dict):
        before = {}

    after_raw = subprocess.check_output(
        [
            "aws", "lambda", "get-function-configuration",
            "--function-name", function_name,
            "--region", region,
            "--query", "Environment.Variables",
            "--output", "json",
        ],
        text=True,
    )
    after = json.loads(after_raw) or {}
    merged = dict(after)
    restored = []
    for key, value in before.items():
        if key.startswith("NUXT_SHOPIFY_") and key not in after and value:
            merged[key] = value
            restored.append(key)

    if not restored:
        print("shopify-env: unchanged")
        return 0

    destination = "/tmp/ikona-merged-lambda-env.json"
    with open(destination, "w", encoding="utf-8") as handle:
        json.dump({"Variables": merged}, handle)
    os.chmod(destination, stat.S_IRUSR | stat.S_IWUSR)
    subprocess.check_call(
        [
            "aws", "lambda", "update-function-configuration",
            "--function-name", function_name,
            "--region", region,
            "--environment", f"file://{destination}",
        ],
        stdout=subprocess.DEVNULL,
    )
    print("shopify-env restored keys: " + ", ".join(sorted(restored)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
