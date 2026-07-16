"""
mapchart_pipeline.py — Part 1: Data Extraction Module
Handles: country name matching, free-text parsing, value extraction
"""

import json, re, sys, os
from pathlib import Path

# ── Load country ISO3 mapping ──────────────────────────────────
_COUNTRY_MAP_PATH = Path(__file__).parent / "country_iso3_map.json"
if _COUNTRY_MAP_PATH.exists():
    with open(_COUNTRY_MAP_PATH) as f:
        CM = json.load(f)
else:
    CM = {"name_to_iso3": {}, "path_to_iso3": {}, "iso3_to_name": {}, "all_iso3s": []}

NAME_TO_ISO3   = CM["name_to_iso3"]
PATH_TO_ISO3   = CM["path_to_iso3"]
ISO3_TO_NAME   = CM["iso3_to_name"]
ALL_ISO3S      = CM["all_iso3s"]

# ── Helper: fuzzy country → ISO3 ───────────────────────────────
def resolve_iso3(country_name: str) -> str | None:
    """Convert any common country name/path to ISO3 code."""
    key = country_name.strip().rstrip('.').strip()
    # Direct match
    low = key.lower()
    if low in NAME_TO_ISO3:
        return NAME_TO_ISO3[low]
    if low in PATH_TO_ISO3:
        return PATH_TO_ISO3[low]
    if key.upper() in ALL_ISO3S:
        return key.upper()
    # Try underscore version
    underscore = low.replace(' ', '_')
    if underscore in PATH_TO_ISO3:
        return PATH_TO_ISO3[underscore]
    # Try removing common prefixes
    for prefix in ['the ', 'republic of ', 'people\'s republic of ', 'democratic republic of ']:
        stripped = low.removeprefix(prefix)
        if stripped in NAME_TO_ISO3:
            return NAME_TO_ISO3[stripped]
        underscore = stripped.replace(' ', '_')
        if underscore in PATH_TO_ISO3:
            return PATH_TO_ISO3[underscore]
    return None


# ── Number parsing ─────────────────────────────────────────────
def parse_number(s: str) -> float | None:
    """Parse a number from string, handling K/M/B/T, commas, $, etc."""
    if not s or not isinstance(s, str):
        return None
    s = s.strip()
    # Remove currency symbols and common suffixes
    s = s.replace('$', '').replace('€', '').replace('£', '').replace('¥', '')
    s = s.replace(',', '').replace('%', '').replace('(', '').replace(')', '')
    s = s.replace('+', '').replace('~', '').replace('approx', '').strip()
    multiplier = 1
    if s.upper().endswith('T'): multiplier, s = 1_000_000_000_000, s[:-1]
    elif s.upper().endswith('B'): multiplier, s = 1_000_000_000, s[:-1]
    elif s.upper().endswith('M'): multiplier, s = 1_000_000, s[:-1]
    elif s.upper().endswith('K'): multiplier, s = 1_000, s[:-1]
    s = s.strip()
    try:
        return float(s) * multiplier
    except ValueError:
        return None


# ── Extract country-value pairs from free text ─────────────────
def extract_country_values(text: str) -> list[dict]:
    """
    Extract (country, value) pairs from free text.
    Supports multiple formats:
      - "USA: 25000, China: 18000"
      - "The United States has a GDP of $25,000..."
      - Tabular data with country names and numbers
    Returns list of {country, iso3, value, raw_value}
    """
    results = []
    seen = set()

    # Strategy 1: Look for "Country: Value" or "Country — Value" patterns
    patterns = [
        # Country: $1,234 or Country: 1234
        r'(?:^|[,;.\n])\s*([A-Za-z][A-Za-z\s\-]{2,60}?)\s*[:–—]+\s*([\$\€\£\¥]?[\d,]+\.?\d*\s*[KMBTkmbt%°]?)',
        # Country $1,234
        r'(?:^|[,;.\n])\s*([A-Za-z][A-Za-z\s\-]{2,60}?)\s+(?:\$|€|£|¥)?([\d,]+\.?\d*\s*[KMBTkmbt%°]?)',
        # Country has a value of $1234
        r'([A-Za-z][A-Za-z\s\-]{2,60}?)\s+(?:has|had|stands at|is|was|reaches?)\s+(?:about|around|approximately|approx\.?)?\s*[\$\€\£\¥]?([\d,]+\.?\d*[KMBTkmbt]?)',
        # (Country: value) in table form
        r'\|?\s*([A-Za-z][A-Za-z\s\-]{2,60}?)\s*\|?\s*[\$\€\£\¥]?([\d,]+\.?\d*\s*[KMBTkmbt%°]?)',
    ]

    for pattern in patterns:
        for match in re.finditer(pattern, text, re.MULTILINE):
            country_raw = match.group(1).strip()
            value_raw = match.group(2).strip()
            iso3 = resolve_iso3(country_raw)
            if not iso3:
                continue
            value = parse_number(value_raw)
            if value is None:
                continue
            key = (iso3, value)
            if key in seen:
                continue
            seen.add(key)
            results.append({
                "country": ISO3_TO_NAME.get(iso3, country_raw),
                "iso3": iso3,
                "value": value,
                "raw_value": value_raw
            })

    # If we found enough, return sorted
    if len(results) >= 10:
        results.sort(key=lambda x: x["value"], reverse=True)
        return results

    # Strategy 2: Line-by-line parsing (tabular format)
    lines = text.strip().split('\n')
    for line in lines:
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        # Try splitting on common delimiters
        for delim in ['\t', ',', '|', ';']:
            parts = [p.strip() for p in line.split(delim)]
            if len(parts) < 2:
                continue
            for i in range(len(parts) - 1):
                value = parse_number(parts[i+1])
                if value is not None:
                    iso3 = resolve_iso3(parts[i])
                    if iso3 and (iso3, value) not in seen:
                        seen.add((iso3, value))
                        results.append({
                            "country": ISO3_TO_NAME.get(iso3, parts[i]),
                            "iso3": iso3,
                            "value": value,
                            "raw_value": parts[i+1]
                        })
                    break

    results.sort(key=lambda x: x["value"], reverse=True)
    return results


# ── Test / standalone ──────────────────────────────────────────
if __name__ == "__main__":
    print(f"Loaded {len(ALL_ISO3S)} ISO3 codes")
    test = """
United States: $80,034
China: $12,614
Germany: $54,100
Japan: $42,000
India: $8,400
Brazil: $15,800
Nigeria: $5,000
South Africa: $14,000
"""
    data = extract_country_values(test)
    for d in data:
        print(f"  {d['country']:20s} ({d['iso3']})  →  {d['value']:>10,.0f}")