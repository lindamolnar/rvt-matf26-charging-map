##Ovaj fajl preuzima podatke sa Open Charge Map servisa,
##prilagodjava ih nasoj aplikaciji i upisuje ih u DynamoDB.
import json
import os
import urllib.parse
import urllib.request
from decimal import Decimal, InvalidOperation

from functions.db import table
from functions.towns import town_from_address

OCM_URL = "https://api.openchargemap.io/v3/poi"

def fetch_chargers():
    """Downloads every charger in Serbia from Open Charge Map, as a list of dicts."""
    params = {
        "key": os.environ["OCM_API_KEY"],
        "countrycode": "RS",
        "maxresults": 10000,
        "compact": "true",
        "verbose": "false",
    }
    request = urllib.request.Request(
        OCM_URL + "?" + urllib.parse.urlencode(params),
        headers={"User-Agent": "ev-chargers-matf/1.0"},
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        return json.load(response)
    
# Obrađuje podatke o punjaču preuzete sa OCM API-ja i priprema ih za upis u DynamoDB bazu.
def to_item(charger):
    address = charger.get("AddressInfo") or {}

    try:
        latitude = Decimal(str(address.get("Latitude")))
        longitude = Decimal(str(address.get("Longitude")))
    except InvalidOperation:
        return None

    if not latitude.is_finite() or not longitude.is_finite():
        return None

    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        return None

    item = {
        "chargerId": str(charger["ID"]),
        "town": town_from_address(address),
        "townRaw": address.get("Town"),
        "title": address.get("Title"),
        "addressLine1": address.get("AddressLine1"),
        "postcode": address.get("Postcode"),
        "latitude": latitude,
        "longitude": longitude,
        "numberOfPoints": charger.get("NumberOfPoints"),
        "isRecentlyVerified": charger.get("IsRecentlyVerified"),
    }

    return {
        key: value
        for key, value in item.items()
        if value not in [None, ""]
    }
# Glavna Lambda funkcija koja preuzima podatke sa OCM API-ja, obrađuje ih i grupno upisuje u DynamoDB bazu.
def handler(event, context):
    chargers = fetch_chargers()
    items = []

    for charger in chargers:
        item = to_item(charger)
        if item is not None:
            items.append(item)

    with table.batch_writer() as batch:
        for item in items:
            batch.put_item(Item=item)

    print(f"Written {len(items)} chargers.")
    print(f"Skipped {len(chargers) - len(items)} chargers.")

    return {"written": len(items)}
