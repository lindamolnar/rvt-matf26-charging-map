# Preuzima podatke o punjačima iz DynamoDB baze, primenjuje zadate filtere i vraća rezultate putem API-ja.
from boto3.dynamodb.conditions import Key, Attr

from functions.db import table
from functions.responses import json_response
from functions.towns import normalize_town


def handler(event, context):
        # Preuzimanje i normalizacija naziva grada
    params = event.get("queryStringParameters") or {}
    town = normalize_town(params.get("town"))
    verified_only = params.get("verified") == "true"

    if not town:
        return json_response(400, {
            "error": "Add ?town=<town name> to the address"
        })

    query_args = {
        "IndexName": "TownIndex",
        "KeyConditionExpression": Key("town").eq(town)
    }

    if verified_only:
        query_args["FilterExpression"] = (
            Attr("isRecentlyVerified").eq(True)
        )

    result = table.query(**query_args)
    # Pretraga punjača preko indeksa TownIndex
    print(f"Town {town!r} Counts: {result['Count']} "
          f"ScannedCount: {result['ScannedCount']}")

    return json_response(200, {
        "town": town,
        "count": result["Count"],
        "chargers": result["Items"]
    })
