"""Rebuild countries.js from the UN's World Population Prospects 2024.

    python3 tools/countries.py life_table.csv.gz > countries.js

Get the input file (149 MB) from:
https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_Life_Table_Abridged_Medium_2024-2100.csv.gz
"""
import collections
import csv
import gzip
import json
import sys

AGES = list(range(10, 101, 5))

# UN subregions grouped into the four regions Meta reports. Meta's 2022 annual report
# puts Russia and Turkey in Europe, and Africa, Latin America and the Middle East in
# Rest of World. Where Meta doesn't say, the UN subregion decides.
EUROPE = {"923", "924", "925", "926"}
ASIA_PACIFIC = {"5500", "906", "5501", "920", "927", "928", "954", "957"}
EXCEPTIONS = {"US": "us_canada", "CA": "us_canada", "TR": "europe", "CY": "europe", "IR": "rest"}


def region(code, parent):
    if code in EXCEPTIONS:
        return EXCEPTIONS[code]
    return "europe" if parent in EUROPE else "asia_pacific" if parent in ASIA_PACIFIC else "rest"


path = sys.argv[1]
opener = gzip.open if path.endswith(".gz") else open
regions, years = {}, collections.defaultdict(dict)
with opener(path, "rt", encoding="utf-8-sig", newline="") as file:
    for row in csv.DictReader(file):
        if row["LocTypeID"] != "4" or row["Time"] != "2024" or row["Sex"] != "Total":
            continue
        code, age = row["ISO2_code"], int(row["AgeGrpStart"])
        regions[code] = region(code, row["ParentID"])
        if age in AGES:
            years[code][age] = round(float(row["ex"]), 1)

print("// Made by tools/countries.py. Don't edit by hand.")
print("// Country code: [Meta region, years of life left at ages 10, 15, 20 ... 100].")
print("globalThis.OBIT_COUNTRIES = {")
for code in sorted(regions):
    left = [years[code][age] for age in AGES]
    print(f"  {code}: {json.dumps([regions[code], left], separators=(',', ':'))},")
print("};")
