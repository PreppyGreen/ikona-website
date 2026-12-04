#!/usr/bin/env python3
"""Apply development-store Shopify settings to the UAT Lambda.

Values come from the job environment. They are not written to the build and
they are not printed. The function name must be the UAT function. Any other
store domain is refused. The live indexing switch is removed if it is present.
"""

import json
import os
import stat
import subprocess
import sys

FUNCTION = "uat-ikona-website"
REGION = "eu-west-2"
DEVELOPMENT_STORE = "ikona-development.myshopify.com"
SHOPIFY_KEYS = (
    "NUXT_SHOPIFY_STORE_DOMAIN",
    "NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN",
    "NUXT_SHOPIFY_ADMIN_CLIENT_ID",
    "NUXT_SHOPIFY_ADMIN_CLIENT_SECRET",
    "NUXT_SHOPIFY_CUSTOMER_CLIENT_ID",
    "NUXT_SHOPIFY_SESSION_KEY",
    "NUXT_SHOPIFY_TAXES_INCLUDED",
    "NUXT_SHOPIFY_LIVE_WRITE",
)


def require(name):
    value = os.environ.get(name, "").strip()
    if not value:
        print(f"Refusing to update UAT: {name} is not set.", file=sys.stderr)
        sys.exit(1)
    return value


def main():
    domain = require("NUXT_SHOPIFY_STORE_DOMAIN")
    if domain != DEVELOPMENT_STORE:
        print("Refusing to update UAT: Shopify domain is not the development store.", file=sys.stderr)
        return 1
    token = require("NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN")
    admin_id = require("NUXT_SHOPIFY_ADMIN_CLIENT_ID")
    admin_secret = require("NUXT_SHOPIFY_ADMIN_CLIENT_SECRET")
    customer_id = require("NUXT_SHOPIFY_CUSTOMER_CLIENT_ID")
    session_key = require("NUXT_SHOPIFY_SESSION_KEY")
    if len(session_key) < 32:
        print("Refusing to update UAT: NUXT_SHOPIFY_SESSION_KEY is shorter than 32 characters.", file=sys.stderr)
        return 1
    taxes = require("NUXT_SHOPIFY_TAXES_INCLUDED")
    live_write = require("NUXT_SHOPIFY_LIVE_WRITE")
    if live_write != "true":
        print("Refusing to update UAT: NUXT_SHOPIFY_LIVE_WRITE must be true for the development store.", file=sys.stderr)
        return 1
    if os.environ.get("NUXT_PUBLIC_INDEX_LIVE", "").strip() == "true":
        print("Refusing to update UAT: NUXT_PUBLIC_INDEX_LIVE must not be true.", file=sys.stderr)
        return 1

    current_raw = subprocess.check_output(
        [
            "aws", "lambda", "get-function-configuration",
            "--function-name", FUNCTION,
            "--region", REGION,
            "--query", "Environment.Variables",
            "--output", "json",
        ],
        text=True,
    )
    current = json.loads(current_raw) or {}
    if current.get("NUXT_PUBLIC_ENVIRONMENT") not in (None, "", "uat"):
        print("Refusing to update UAT: Lambda environment is not uat.", file=sys.stderr)
        return 1

    merged = dict(current)
    merged.pop("NUXT_PUBLIC_INDEX_LIVE", None)
    merged.update({
        "NUXT_SHOPIFY_STORE_DOMAIN": domain,
        "NUXT_SHOPIFY_STOREFRONT_PRIVATE_TOKEN": token,
        "NUXT_SHOPIFY_ADMIN_CLIENT_ID": admin_id,
        "NUXT_SHOPIFY_ADMIN_CLIENT_SECRET": admin_secret,
        "NUXT_SHOPIFY_CUSTOMER_CLIENT_ID": customer_id,
        "NUXT_SHOPIFY_SESSION_KEY": session_key,
        "NUXT_SHOPIFY_TAXES_INCLUDED": taxes,
        "NUXT_SHOPIFY_LIVE_WRITE": live_write,
    })
    unused = [key for key in SHOPIFY_KEYS if key not in merged]
    if unused:
        print("Refusing to update UAT: Shopify runtime settings are incomplete.", file=sys.stderr)
        return 1

    destination = "/tmp/ikona-uat-lambda-env.json"
    with open(destination, "w", encoding="utf-8") as handle:
        json.dump({"Variables": merged}, handle)
    os.chmod(destination, stat.S_IRUSR | stat.S_IWUSR)
    subprocess.check_call(
        [
            "aws", "lambda", "update-function-configuration",
            "--function-name", FUNCTION,
            "--region", REGION,
            "--environment", f"file://{destination}",
        ],
        stdout=subprocess.DEVNULL,
    )
    print("shopify-runtime: applied to uat-ikona-website")
    print("shopify-runtime: development store")
    print("shopify-runtime: index switch removed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
