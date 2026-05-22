import urllib.request
import re
import sys

url = "https://tara567.com/mrecords/mahadevi-panel-chart"
headers = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
}

try:
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as response:
        html = response.read().decode('utf-8', errors='ignore')
    
    table_match = re.search(r'<table.*?>(.*?)</table>', html, re.DOTALL | re.IGNORECASE)
    if table_match:
        table_body = table_match.group(1)
        rows = re.findall(r'<tr.*?>(.*?)</tr>', table_body, re.DOTALL | re.IGNORECASE)
        print(f"Total rows found: {len(rows)}")
        # Print the last 3 rows
        for idx in range(max(0, len(rows)-3), len(rows)):
            row = rows[idx]
            tds = re.findall(r'<td.*?>(.*?)</td>', row, re.DOTALL | re.IGNORECASE)
            print(f"\n--- Row {idx} (td count: {len(tds)}) ---")
            for t_idx, td in enumerate(tds):
                clean_td = re.sub(r'<[^>]+>', ' ', td).strip()
                clean_td = re.sub(r'\s+', ' ', clean_td)
                print(f"  Col {t_idx}: {clean_td!r} (raw: {td!r})")
    else:
        print("No table found")
except Exception as e:
    print(f"Error: {e}")
