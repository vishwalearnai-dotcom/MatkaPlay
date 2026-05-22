#!/usr/bin/env python3
import http.server
import socketserver
import urllib.request
import re
import json
from datetime import datetime, timedelta
import sys
import os

PORT = 8008
if len(sys.argv) > 1:
    try:
        PORT = int(sys.argv[1])
    except ValueError:
        pass

def clean_digits(td_content):
    text_content = re.sub(r'<[^>]+>', '', td_content)
    chars = re.findall(r'[\d*]', text_content)
    return "".join(chars)

def parse_date(date_str):
    date_str = date_str.strip()
    for fmt in ("%d/%m/%y", "%d/%m/%Y", "%d-%m-%y", "%d-%m-%Y"):
        try:
            return datetime.strptime(date_str, fmt)
        except ValueError:
            pass
    return None

def scrape_matka_results():
    markets = {
        "Kalyan": "https://satkarsattamatka.com/pannelchart/kalyan-panel-chart",
        "Main Bazar": "https://satkarsattamatka.com/pannelchart/mainbazar-panel-chart",
        "Milan Day": "https://satkarsattamatka.com/pannelchart/milanday-panel-chart",
        "Mahadevi": "https://tara567.com/mrecords/mahadevi-panel-chart"
    }

    headers = {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }

    results = {}
    for name, url in markets.items():
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=10) as response:
                html = response.read().decode('utf-8', errors='ignore')
                
            table_match = re.search(r'<table.*?>(.*?)</table>', html, re.DOTALL | re.IGNORECASE)
            if not table_match:
                print(f"No table found for market: {name}", file=sys.stderr)
                results[name] = []
                continue
                
            table_body = table_match.group(1)
            rows = re.findall(r'<tr.*?>(.*?)</tr>', table_body, re.DOTALL | re.IGNORECASE)
            
            records = []
            if name == "Mahadevi":
                for row in rows[1:]:
                    tds = re.findall(r'<td.*?>(.*?)</td>', row, re.DOTALL | re.IGNORECASE)
                    if len(tds) < 8:
                        continue
                        
                    date_range_td = re.sub(r'<[^>]+>', ' ', tds[0]).strip()
                    match = re.search(r'(\d{4})\s+(\d{2}-[a-zA-Z]{3})', date_range_td)
                    if not match:
                        continue
                        
                    year = match.group(1)
                    day_month = match.group(2)
                    start_date_str = f"{day_month}-{year}"
                    try:
                        start_date = datetime.strptime(start_date_str, "%d-%b-%Y")
                    except ValueError:
                        continue
                        
                    for day_idx in range(7):
                        cell_html = tds[day_idx + 1]
                        cell_text = re.sub(r'<[^>]+>', ' ', cell_html).strip()
                        clean = re.sub(r'\s+', ' ', cell_text)
                        
                        digits = re.findall(r'[\d*]', clean)
                        digit_str = "".join(digits)
                        
                        if not digit_str:
                            continue
                            
                        def calc_single(pana):
                            if not pana or len(pana) != 3 or '*' in pana:
                                return '0'
                            try:
                                s = sum(int(c) for c in pana)
                                return str(s % 10)
                            except ValueError:
                                return '0'
                                
                        if len(digit_str) == 8 and '*' not in digit_str:
                            open_pana = digit_str[0:3]
                            jodi = digit_str[3:5]
                            close_pana = digit_str[5:8]
                            open_single = calc_single(open_pana)
                            close_single = calc_single(close_pana)
                            is_partial = False
                        elif len(digit_str) >= 3:
                            open_pana = digit_str[0:3]
                            if len(digit_str) >= 4 and digit_str[3] != '*':
                                open_single = digit_str[3]
                            else:
                                open_single = calc_single(open_pana)
                            close_pana = ""
                            close_single = ""
                            jodi = open_single + "*"
                            is_partial = True
                        else:
                            continue
                            
                        date_of_draw = start_date + timedelta(days=day_idx)
                        records.append({
                            "date": date_of_draw.strftime("%Y-%m-%d"),
                            "openPana": open_pana,
                            "openSingle": open_single,
                            "closeSingle": close_single,
                            "closePana": close_pana,
                            "jodi": jodi,
                            "isPartial": is_partial
                        })
            else:
                for row in rows[1:]:
                    tds = re.findall(r'<td.*?>(.*?)</td>', row, re.DOTALL | re.IGNORECASE)
                    if len(tds) < 2:
                        continue
                        
                    date_range_td = tds[0]
                    date_range_td_clean = re.sub(r'<[^>]+>', ' ', date_range_td).strip()
                    dates_found = re.findall(r'\d{2}/\d{2}/\d{2,4}', date_range_td_clean)
                    if not dates_found:
                        continue
                        
                    start_date = parse_date(dates_found[0])
                    if not start_date:
                        continue
                        
                    day_tds = tds[1:]
                    for day_idx in range(6):
                        base_td_idx = day_idx * 3
                        if base_td_idx + 2 >= len(day_tds):
                            break
                            
                        open_pana = clean_digits(day_tds[base_td_idx])
                        jodi = clean_digits(day_tds[base_td_idx + 1])
                        close_pana = clean_digits(day_tds[base_td_idx + 2])
                        
                        if not open_pana or open_pana == '***' or not open_pana.strip():
                            continue
                            
                        def calc_single(pana):
                            if not pana or len(pana) != 3 or '*' in pana:
                                return '0'
                            try:
                                s = sum(int(c) for c in pana)
                                return str(s % 10)
                            except ValueError:
                                return '0'

                        if len(open_pana) == 3 and '*' not in open_pana:
                            # Check if close is incomplete
                            has_close = close_pana and len(close_pana) == 3 and '*' not in close_pana
                            
                            open_single = calc_single(open_pana)
                            
                            if has_close:
                                close_single = calc_single(close_pana)
                                if not jodi or len(jodi) < 2 or '*' in jodi:
                                    jodi = open_single + close_single
                                is_partial = False
                            else:
                                close_pana = ""
                                close_single = ""
                                if jodi and len(jodi) >= 1 and jodi[0].isdigit():
                                    open_single = jodi[0]
                                jodi = open_single + "*"
                                is_partial = True
                        else:
                            continue
                            
                        date_of_draw = start_date + timedelta(days=day_idx)
                        records.append({
                            "date": date_of_draw.strftime("%Y-%m-%d"),
                            "openPana": open_pana,
                            "openSingle": open_single,
                            "closeSingle": close_single,
                            "closePana": close_pana,
                            "jodi": jodi,
                            "isPartial": is_partial
                        })
                        
            records.sort(key=lambda r: r['date'], reverse=True)
            results[name] = records[:120]  # Store last 120 draws
            print(f"Scraped {len(records)} records for {name}.", file=sys.stderr)
        except Exception as e:
            print(f"Error scraping {name}: {e}", file=sys.stderr)
            results[name] = []
            
    return results

class MatkaHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith('/api/sync-results'):
            try:
                data = scrape_matka_results()
                
                # Check for mock_partial query parameter
                if '?' in self.path:
                    from urllib.parse import urlparse, parse_qs
                    query = parse_qs(urlparse(self.path).query)
                    if 'mock_partial' in query and query['mock_partial'][0].lower() == 'true':
                        from datetime import datetime
                        today_str = datetime.today().strftime('%Y-%m-%d')
                        # Remove today's complete Mahadevi draw
                        data['Mahadevi'] = [r for r in data['Mahadevi'] if r['date'] != today_str]
                        # Insert a partial draw for Mahadevi today
                        data['Mahadevi'].insert(0, {
                            "date": today_str,
                            "openPana": "379",
                            "openSingle": "9",
                            "closeSingle": "",
                            "closePana": "",
                            "jodi": "9*",
                            "isPartial": True
                        })
                
                response_data = {
                    "status": "success",
                    "data": data
                }
                response_json = json.dumps(response_data)
                
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Content-Length', str(len(response_json)))
                self.end_headers()
                self.wfile.write(response_json.encode('utf-8'))
            except Exception as e:
                response_data = {
                    "status": "error",
                    "message": str(e)
                }
                response_json = json.dumps(response_data)
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(response_json)))
                self.end_headers()
                self.wfile.write(response_json.encode('utf-8'))
        else:
            super().do_GET()

def run_server():
    # Make sure we serve from the directory of this file
    dir_path = os.path.dirname(os.path.abspath(__file__))
    os.chdir(dir_path)
    
    # Allow address reuse
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), MatkaHTTPRequestHandler) as httpd:
        print(f"MatkaPlay server running on port {PORT}...", file=sys.stderr)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server...", file=sys.stderr)
            httpd.server_close()

if __name__ == '__main__':
    run_server()
